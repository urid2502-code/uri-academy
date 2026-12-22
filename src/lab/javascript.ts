import { parse, type Node } from 'acorn';
import { ancestor, simple } from 'acorn-walk';
import type { Edit, Json, LabTest, RunError, RunReport, TestResult } from './types';
import { closest, lineAt, renameEdit, same } from './util';

/** Quick runs are the repair agent's candidates: many of them, so each gets a small allowance. */
const LIMITS = { normal: { steps: 2_000_000, ms: 3000 }, quick: { steps: 50_000, ms: 250 } };
const TEST_TIMEOUT_MS = 1500;
const GUARD = '__academyStep';

class StepLimitError extends Error {
  name = 'StepLimit';
}

type AnyNode = Node & Record<string, unknown> & { [key: string]: never };
// Acorn's node union is awkward to narrow for generic traversal; the mutators read a few known fields.
// oxlint-disable-next-line typescript/no-explicit-any
type N = AnyNode & any;

const parseJs = (code: string) =>
  parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true });

/** Adds a step counter to every loop and function body, so an infinite loop ends with an error and not a frozen tab. */
function guard(code: string): string {
  const inserts: [number, string][] = [];
  const body = (node: N) => {
    if (node.type === 'BlockStatement') inserts.push([node.start + 1, `${GUARD}();`]);
    else inserts.push([node.start, `{${GUARD}();`], [node.end, '}']);
  };
  const loop = (node: N) => body(node.body);
  const fn = (node: N) => {
    if (node.body.type === 'BlockStatement' && !node.body.body[0]?.directive) body(node.body);
  };
  simple(parseJs(code), {
    ForStatement: loop, ForInStatement: loop, ForOfStatement: loop, WhileStatement: loop, DoWhileStatement: loop,
    FunctionDeclaration: fn, FunctionExpression: fn, ArrowFunctionExpression: fn,
  } as never);
  return inserts
    .map((item, order) => ({ at: item[0], text: item[1], order }))
    .sort((a, b) => b.at - a.at || b.order - a.order)
    .reduce((out, { at, text }) => out.slice(0, at) + text + out.slice(at), code);
}

function show(value: unknown, depth = 0): string {
  if (typeof value === 'string') return depth ? JSON.stringify(value) : value;
  if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`;
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Map) return `Map ${show([...value], depth + 1)}`;
  if (value instanceof Set) return `Set ${show([...value], depth + 1)}`;
  if (value instanceof Promise) return 'Promise (חסר await?)';
  if (depth > 4) return '…';
  if (Array.isArray(value)) return `[${value.map((item) => show(item, depth + 1)).join(', ')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).map(([k, v]) => `${k}: ${show(v, depth + 1)}`).join(', ')}}`;
  return String(value);
}

/** undefined / NaN / functions become markers that never equal a JSON expectation. */
function toJson(value: unknown): Json {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : `<<${value}>>`;
  if (value instanceof Map) return [...value].map(toJson);
  if (value instanceof Set) return [...value].map(toJson);
  if (Array.isArray(value)) return Array.from(value, toJson);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toJson(v)]));
  return `<<${String(value)}>>`;
}

export function parseErrorOf(code: string): RunError | null {
  try {
    parseJs(code);
    return null;
  } catch (error) {
    const e = error as SyntaxError & { loc?: { line: number } };
    return { kind: 'SyntaxError', message: e.message.replace(/ \(\d+:\d+\)$/, ''), line: e.loc?.line };
  }
}

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...args: string[]) => (...args: unknown[]) => Promise<unknown>;

async function evaluate(guarded: string, expr: string | null, log: string[], quick: boolean): Promise<unknown> {
  let steps = 0;
  const limit = quick ? LIMITS.quick : LIMITS.normal;
  const deadline = Date.now() + limit.ms;
  const tick = () => {
    // A step can be slow by itself (unshift on a huge array), so time is checked as well.
    if (++steps > limit.steps || (steps % 256 === 0 && Date.now() > deadline)) throw new StepLimitError('יותר מדי צעדים: כנראה לולאה אינסופית');
  };
  const write = (...args: unknown[]) => {
    if (log.length < 200) log.push(args.map((item) => show(item)).join(' '));
  };
  const consoleLike = { log: write, info: write, warn: write, error: write, debug: write, table: write };
  const run = new AsyncFunction('console', GUARD, `"use strict";${guarded}\n${expr === null ? '' : `;return (${expr}\n);`}`);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new StepLimitError('הקוד לא הסתיים בזמן: ייתכן ש-Promise לא נפתר')), quick ? 300 : TEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([run(consoleLike, tick), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function toRunError(error: unknown): RunError {
  if (!(error instanceof Error)) return { kind: 'Error', message: show(error) };
  // V8 and SpiderMonkey both expose generated-code positions; the wrapper adds lines, so derive it from the parser only.
  return { kind: error.name, message: error.message };
}

export async function runJavascript(code: string, tests: LabTest[], quick = false): Promise<RunReport> {
  const syntax = parseErrorOf(code);
  const failAll = (error: RunError): RunReport => ({
    error, output: '', passed: 0,
    tests: tests.map((t) => ({ name: t.name, passed: false, expected: show(t.expect, 1), error: `${error.kind}: ${error.message}` })),
  });
  if (syntax) return failAll(syntax);
  const guarded = guard(code);
  const log: string[] = [];
  if (!quick || !tests.length) {
    try {
      await evaluate(guarded, null, log, quick);
    } catch (error) {
      return { ...failAll(toRunError(error)), output: log.join('\n') };
    }
  }
  const results: TestResult[] = [];
  for (const test of tests) {
    const base = { name: test.name, expected: show(test.expect, 1) };
    try {
      const value = await evaluate(guarded, test.expr ?? 'undefined', [], quick);
      results.push({ ...base, passed: same(toJson(value), test.expect), actual: show(value, 1) });
    } catch (error) {
      const e = toRunError(error);
      results.push({ ...base, passed: false, error: `${e.kind}: ${e.message}` });
    }
  }
  return { output: log.join('\n'), tests: results, passed: results.filter((r) => r.passed).length };
}

const GLOBALS = ['console', 'Math', 'Object', 'Array', 'String', 'Number', 'Map', 'Set', 'JSON', 'Promise', 'undefined', 'Infinity', 'parseInt', 'parseFloat', 'Boolean', 'Date', 'Error'];
const METHODS = ['length', 'push', 'pop', 'shift', 'unshift', 'slice', 'splice', 'map', 'filter', 'reduce', 'find', 'findIndex', 'includes', 'indexOf', 'forEach', 'some', 'every', 'sort', 'reverse', 'join', 'concat', 'split', 'toLowerCase', 'toUpperCase', 'trim', 'startsWith', 'endsWith', 'replace', 'replaceAll', 'has', 'get', 'set', 'add', 'delete', 'keys', 'values', 'entries', 'size', 'at', 'flat', 'flatMap', 'floor', 'ceil', 'round', 'max', 'min', 'abs', 'log'];

const PYTHONISMS: [RegExp, string, string][] = [
  [/\belif\b/g, 'else if', '`elif` היא מילה של Python; ב-JavaScript כותבים `else if`'],
  [/\bdef\s+(?=\w+\s*\()/g, 'function ', '`def` היא מילה של Python; ב-JavaScript כותבים `function`'],
  [/\bNone\b/g, 'null', '`None` הוא הערך הריק של Python; ב-JavaScript זה `null`'],
  [/\bTrue\b/g, 'true', 'ב-JavaScript `true` נכתב באות קטנה'],
  [/\bFalse\b/g, 'false', 'ב-JavaScript `false` נכתב באות קטנה'],
  [/\blen\(\s*([\w.]+)\s*\)/g, '$1.length', '`len()` שייכת ל-Python; ב-JavaScript משתמשים ב-`.length`'],
  [/\bprint\(/g, 'console.log(', '`print` שייכת ל-Python; ב-JavaScript כותבים `console.log`'],
  [/\s+and\s+/g, ' && ', 'ב-JavaScript האופרטור הוא `&&`'],
  [/\s+or\s+/g, ' || ', 'ב-JavaScript האופרטור הוא `||`'],
  [/\.append\(/g, '.push(', '`append` שייכת ל-Python; ב-JavaScript מוסיפים עם `push`'],
];

function dialectEdits(code: string): Edit[] {
  return PYTHONISMS.flatMap(([re, to, why]) => {
    const text = code.replace(re, to);
    return text === code ? [] : [{ start: 0, end: code.length, text, why }];
  });
}

function syntaxEdits(code: string): Edit[] {
  const edits = dialectEdits(code);
  const stack: string[] = [];
  const close: Record<string, string> = { '{': '}', '(': ')', '[': ']' };
  const bare = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[\s\S]|[^`\\])*`/g, (m) => ' '.repeat(m.length));
  for (const ch of bare) {
    if (close[ch]) stack.push(ch);
    else if (stack.length && ch === close[stack[stack.length - 1]]) stack.pop();
  }
  if (stack.length) {
    const tail = stack.reverse().map((ch) => close[ch]).join('');
    edits.push({ start: code.length, end: code.length, text: `\n${tail}`, why: `חסר סוגר: הוספתי \`${tail}\` בסוף` });
  }
  const error = parseErrorOf(code);
  if (error?.line) {
    for (const line of [error.line, error.line - 1]) {
      if (line < 1) continue;
      const lines = code.split('\n');
      const start = lines.slice(0, line - 1).reduce((sum, item) => sum + item.length + 1, 0);
      const source = lines[line - 1];
      const end = start + source.length;
      const at = start + source.trimEnd().length;
      for (const ch of [')', '}', ']', '{', ',', ' {', "'", '"', '`']) edits.push({ start: at, end: at, text: ch, why: `חסר \`${ch.trim()}\` בסוף שורה ${line}` });
      const trimmed = source.trimEnd();
      if (/[;{]$/.test(trimmed)) for (const ch of [')', ']']) edits.push({ start: at - 1, end: at - 1, text: `${ch}${trimmed.endsWith('{') ? ' ' : ''}`, why: `חסר סוגר \`${ch}\` בשורה ${line}` });
      if (/[)}\]]$/.test(trimmed)) edits.push({ start: at - 1, end: at, text: '', why: `סוגר מיותר בשורה ${line}` });
      const assign = /\b(if|while)\s*\(([^=!<>]*[^=!<>\s])\s*=\s*([^=].*)$/.exec(source);
      if (assign) edits.push({ start, end, text: source.replace(/([^=!<>])=([^=>])/, '$1===$2'), why: 'בתנאי משווים עם `===`; סימן `=` יחיד הוא השמה' });
    }
  }
  return edits;
}

const FLIPS: Record<string, string[]> = {
  '<': ['<=', '>', '>='], '<=': ['<', '>=', '>'], '>': ['>=', '<', '<='], '>=': ['>', '<=', '<'],
  '==': ['===', '!=='], '===': ['!=='], '!=': ['!==', '==='], '!==': ['==='],
  '+': ['-', '*'], '-': ['+'], '*': ['+', '/'], '/': ['*', '%'], '%': ['/'], '**': ['*'],
};

/** Small, explainable edits. Ordered by how often they are the real mistake. */
export function javascriptEdits(code: string, report: RunReport): Edit[] {
  if (parseErrorOf(code)) return syntaxEdits(code);
  const ast = parseJs(code);
  const likely: Edit[] = [];
  const common: Edit[] = [];
  const rare: Edit[] = [];
  const src = (node: N) => code.slice(node.start, node.end);
  const replace = (list: Edit[], node: N, text: string, why: string) => list.push({ start: node.start, end: node.end, text, why });

  const names = new Set<string>();
  simple(ast, {
    VariablePattern: (node: N) => { names.add(node.name); },
    Function: (node: N) => { if (node.id) names.add(node.id.name); },
  } as never);

  const errors = [report.error?.message ?? '', ...report.tests.map((t) => t.error ?? '')].join('\n');
  for (const [, name] of errors.matchAll(/([\w$]+) is not defined/g)) {
    // A test may call a function the learner named differently.
    const used = new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$&')}(?![\\w$])`).test(code);
    const pool = [...names, ...GLOBALS];
    if (used) for (const to of closest(name, pool)) likely.push(renameEdit(code, name, to, `\`${name}\` לא מוגדר; הכוונה הייתה ל-\`${to}\``));
    else for (const from of closest(name, names)) likely.push(renameEdit(code, from, name, `הבדיקות קוראות ל-\`${name}\`, אבל בקוד השם הוא \`${from}\``));
  }
  for (const [, name] of errors.matchAll(/([\w$]+) is not a function/g)) {
    for (const to of closest(name, METHODS)) likely.push(renameEdit(code, name, to, `אין מתודה בשם \`${name}\`; הכוונה הייתה ל-\`${to}\``));
  }
  if (/constant variable|read-only|const/i.test(errors)) {
    for (const m of code.matchAll(/\bconst\b/g)) likely.push({ start: m.index, end: m.index + 5, text: 'let', why: 'המשתנה משתנה בהמשך, ולכן צריך `let` ולא `const`' });
  }
  likely.push(...dialectEdits(code));

  ancestor(ast, {
    BinaryExpression(node: N) {
      const gap = code.slice(node.left.end, node.right.start);
      const at = node.left.end + gap.indexOf(node.operator);
      for (const op of FLIPS[node.operator] ?? []) {
        (/[<>=]/.test(op) ? likely : common).push({ start: at, end: at + node.operator.length, text: op, why: `האופרטור צריך להיות \`${op}\` ולא \`${node.operator}\`` });
      }
      if (/^[<>]=?$/.test(node.operator)) {
        for (const delta of [' - 1', ' + 1']) common.push({ start: node.right.end, end: node.right.end, text: delta, why: `גבול ההשוואה זז באחד: \`${src(node.right)}${delta}\`` });
      }
      if (node.operator === '/') {
        replace(common, node, `Math.floor(${src(node)})`, 'צריך חלוקה שלמה, ולכן `Math.floor`');
        replace(common, node, `Math.ceil(${src(node)})`, 'צריך לעגל כלפי מעלה, ולכן `Math.ceil`');
      }
      if (node.operator === '-' || node.operator === '/') replace(common, node, `${src(node.right)} ${node.operator} ${src(node.left)}`, 'סדר האיברים בחישוב הפוך');
      if (node.operator === '%' || node.operator === '*') return;
    },
    LogicalExpression(node: N) {
      const gap = code.slice(node.left.end, node.right.start);
      const at = node.left.end + gap.indexOf(node.operator);
      for (const op of { '&&': ['||'], '||': ['&&', '??'], '??': ['||'] }[node.operator as string] ?? []) {
        likely.push({ start: at, end: at + 2, text: op, why: `צריך \`${op}\` במקום \`${node.operator}\`` });
      }
      replace(rare, node, src(node.left), 'חלק מהתנאי מיותר');
      replace(rare, node, src(node.right), 'חלק מהתנאי מיותר');
    },
    Literal(node: N) {
      if (typeof node.value === 'number') {
        for (const value of new Set([node.value + 1, node.value - 1, 0, 1])) {
          if (value !== node.value) replace(common, node, value < 0 ? `(${value})` : String(value), `המספר ${node.raw} צריך להיות ${value}`);
        }
        if (node.value === 0) for (const value of ['Infinity', '-Infinity']) replace(rare, node, value, `ערך ההתחלה צריך להיות \`${value}\`, כדי שכל ערך אמיתי יחליף אותו`);
      }
      if (typeof node.value === 'boolean') replace(likely, node, String(!node.value), `הערך הבוליאני הפוך: צריך \`${!node.value}\``);
    },
    AssignmentExpression(node: N) {
      const gap = code.slice(node.left.end, node.right.start);
      const at = node.left.end + gap.indexOf(node.operator);
      for (const op of { '=': ['+=', '-='], '+=': ['=', '-=', '*='], '-=': ['+=', '='], '*=': ['+=', '='] }[node.operator as string] ?? []) {
        common.push({ start: at, end: at + node.operator.length, text: op, why: `ההשמה צריכה להיות \`${op}\` ולא \`${node.operator}\`` });
      }
    },
    UpdateExpression(node: N) {
      const op = node.operator === '++' ? '--' : '++';
      replace(common, node, src(node).replace(node.operator, op), `המונה צריך לזוז בכיוון ההפוך (\`${op}\`)`);
    },
    UnaryExpression(node: N) {
      if (node.operator === '!') replace(common, node, src(node.argument), 'השלילה `!` הופכת את התנאי');
    },
    IfStatement(node: N) {
      replace(common, node.test, `!(${src(node.test)})`, 'התנאי הפוך');
    },
    WhileStatement(node: N) {
      replace(rare, node.test, `!(${src(node.test)})`, 'תנאי הלולאה הפוך');
    },
    CallExpression(node: N, _state: unknown, ancestors: N[]) {
      const callee = node.callee;
      const method = callee.type === 'MemberExpression' && !callee.computed ? callee.property.name : '';
      if ((method === 'sort' || method === 'toSorted') && !node.arguments.length) {
        replace(likely, node, `${src(callee)}((a, b) => a - b)`, '`sort()` בלי פונקציית השוואה ממיין כטקסט: 10 מגיע לפני 9');
      }
      const swap: Record<string, string[]> = {
        max: ['min'], min: ['max'], floor: ['ceil', 'round'], ceil: ['floor'], round: ['floor', 'ceil'], push: ['unshift'], pop: ['shift'], shift: ['pop'],
        some: ['every'], every: ['some'], map: ['filter'], filter: ['map'], find: ['filter'], forEach: ['map'], slice: ['splice'], indexOf: ['lastIndexOf'],
        all: ['allSettled'], race: ['all'], keys: ['values', 'entries'], values: ['keys', 'entries'], has: ['get'],
      };
      for (const to of swap[method] ?? []) common.push({ start: callee.property.start, end: callee.property.end, text: to, why: `המתודה המתאימה כאן היא \`${to}\` ולא \`${method}\`` });
      if (node.arguments.length === 2) {
        const [a, b] = node.arguments;
        rare.push({ start: a.start, end: b.end, text: `${src(b)}, ${src(a)}`, why: 'סדר הארגומנטים הפוך' });
      }
      const fn = ancestors.slice(0, -1).findLast((item: N) => /Function/.test(item.type));
      if (fn?.async && ancestors.at(-2)?.type !== 'AwaitExpression') common.push({ start: node.start, end: node.start, text: 'await ', why: 'חסר `await`: בלי המתנה מקבלים Promise ולא תוצאה' });
      if (method === 'sort' && node.arguments.length) replace(rare, callee.object, `[...${src(callee.object)}]`, '`sort` משנה את המערך המקורי; ממיינים עותק');
    },
    MemberExpression(node: N) {
      if (!node.computed) return;
      for (const delta of [' - 1', ' + 1']) common.push({ start: node.property.end, end: node.property.end, text: delta, why: `האינדקס זז באחד: \`${src(node.property)}${delta}\`` });
    },
    ExpressionStatement(node: N, _state: unknown, ancestors: N[]) {
      if (!node.directive && node.expression.type !== 'AssignmentExpression' && node.expression.type !== 'UpdateExpression') {
        common.push({ start: node.start, end: node.start, text: 'return ', why: 'חסר `return`: הערך מחושב אבל לא מוחזר' });
      }
      if (ancestors.length > 2) replace(rare, node, '', 'השורה הזו מיותרת');
    },
    ReturnStatement(node: N, _state: unknown, ancestors: N[]) {
      if (node.argument) {
        for (const delta of [' + 1', ' - 1']) rare.push({ start: node.argument.end, end: node.argument.end, text: delta, why: 'הערך המוחזר זז באחד' });
      }
      // `return` inside a loop ends it on the first iteration.
      const fnIndex = ancestors.findLastIndex((item: N) => /Function/.test(item.type));
      const loop = ancestors.slice(fnIndex + 1).find((item: N) => /^(For|While|DoWhile)/.test(item.type));
      if (loop) {
        const line = src(node);
        const moved = code.slice(0, node.start) + code.slice(node.end, loop.end) + `\n  ${line}` + code.slice(loop.end);
        likely.push({ start: 0, end: code.length, text: moved, why: 'ה-`return` נמצא בתוך הלולאה ועוצר אותה בסיבוב הראשון; צריך להחזיר אחרי הלולאה' });
      }
    },
    BreakStatement(node: N) { replace(common, node, 'continue;', '`break` יוצא מהלולאה; כאן צריך רק לדלג עם `continue`'); },
    ContinueStatement(node: N) { replace(common, node, 'break;', 'כאן צריך לעצור את הלולאה עם `break`'); },
    Function(node: N) {
      if (node.body.type !== 'BlockStatement') return;
      const inner: N[] = node.body.body;
      if (inner.some((item) => item.type === 'ReturnStatement')) return;
      const locals = inner.flatMap((item) => (item.type === 'VariableDeclaration' ? item.declarations.map((d: N) => d.id.name).filter(Boolean) : []));
      for (const name of locals) likely.push({ start: node.body.end - 1, end: node.body.end - 1, text: `  return ${name};\n`, why: `הפונקציה לא מחזירה ערך; חסר \`return ${name}\`` });
    },
    Identifier(node: N, _state: unknown, ancestors: N[]) {
      const parent = ancestors.at(-2);
      if (parent?.type === 'CallExpression' && parent.callee === node) return;
      for (const name of [...names].slice(0, 12)) if (name !== node.name) rare.push({ start: node.start, end: node.end, text: name, why: `כאן צריך את \`${name}\` ולא את \`${node.name}\`` });
    },
  } as never);
  return [...likely, ...common, ...rare];
}

export function javascriptLineOf(code: string, message: string): number | undefined {
  const name = /([\w$]+) is not (?:defined|a function)/.exec(message)?.[1];
  const at = name ? code.search(new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$&')}(?![\\w$])`)) : -1;
  return at < 0 ? undefined : lineAt(code, at);
}
