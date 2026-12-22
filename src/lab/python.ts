import driver from './python-driver.py?raw';
import type { Edit, Finding, Json, LabTest, RunError, RunReport } from './types';
import { closest, lineRange, renameEdit, same } from './util';

/** The small part of Pyodide the driver needs. */
export interface PythonRuntime {
  runPython: (code: string) => unknown;
  globals: { get: (name: string) => (...args: string[]) => string };
}

const BUILTINS = ['print', 'len', 'range', 'sum', 'min', 'max', 'sorted', 'enumerate', 'zip', 'list', 'dict', 'set', 'tuple', 'str', 'int', 'float', 'bool', 'True', 'False', 'None', 'abs', 'round', 'any', 'all', 'map', 'filter', 'reversed', 'isinstance', 'ValueError', 'KeyError', 'TypeError'];
const METHODS = ['append', 'extend', 'insert', 'remove', 'pop', 'sort', 'reverse', 'index', 'count', 'copy', 'clear', 'get', 'items', 'keys', 'values', 'setdefault', 'update', 'add', 'discard', 'split', 'join', 'strip', 'lower', 'upper', 'replace', 'startswith', 'endswith', 'find', 'format', 'popleft', 'appendleft'];

const JS_ISMS: [RegExp, string, string][] = [
  [/\belse if\b/g, 'elif', 'ב-Python כותבים `elif` ולא `else if`'],
  [/\s*&&\s*/g, ' and ', 'ב-Python כותבים `and` ולא `&&`'],
  [/\s*\|\|\s*/g, ' or ', 'ב-Python כותבים `or` ולא `||`'],
  [/!(?=[\w(])/g, 'not ', 'ב-Python כותבים `not` ולא `!`'],
  [/!==/g, '!=', 'ב-Python משווים עם `!=`'],
  [/===/g, '==', 'ב-Python משווים עם `==`'],
  [/(\w+)\+\+/g, '$1 += 1', 'אין `++` ב-Python; כותבים `+= 1`'],
  [/(\w+)--/g, '$1 -= 1', 'אין `--` ב-Python; כותבים `-= 1`'],
  [/\btrue\b/g, 'True', 'ב-Python כותבים `True` באות גדולה'],
  [/\bfalse\b/g, 'False', 'ב-Python כותבים `False` באות גדולה'],
  [/\b(?:null|undefined)\b/g, 'None', 'הערך הריק ב-Python הוא `None`'],
  [/\b(?:const|let|var)\s+(?=\w+\s*=)/g, '', 'ב-Python אין מילת הצהרה למשתנה'],
  [/\bfunction\s+(?=\w+\s*\()/g, 'def ', 'ב-Python מגדירים פונקציה עם `def`'],
  [/\bconsole\.log\(/g, 'print(', 'ב-Python מדפיסים עם `print`'],
  [/([\w.]+)\.length\b/g, 'len($1)', 'ב-Python האורך הוא `len(x)`'],
  [/\.push\(/g, '.append(', 'ב-Python מוסיפים לרשימה עם `append`'],
];

export class Python {
  private runtime: PythonRuntime;

  constructor(runtime: PythonRuntime) {
    this.runtime = runtime;
    runtime.runPython(driver);
  }

  private call<T>(name: string, arg: string): T {
    return JSON.parse(this.runtime.globals.get(name)(arg)) as T;
  }

  run(code: string, tests: LabTest[], quick = false): RunReport {
    type Raw = { error: RunError | null; output: string; tests: { name: string; value: Json; shown?: string; error: string | null }[] };
    const raw = this.call<Raw>('run', JSON.stringify({ code, tests: tests.map((t) => ({ name: t.name, expr: t.expr ?? 'None' })), quick, limit: quick ? 60_000 : 1_000_000 }));
    const results = raw.tests.map((item, i) => ({
      name: item.name,
      expected: JSON.stringify(tests[i].expect),
      passed: !item.error && same(item.value, tests[i].expect),
      actual: item.shown,
      error: item.error ?? undefined,
    }));
    return { error: raw.error ?? undefined, output: raw.output, tests: results, passed: results.filter((r) => r.passed).length };
  }

  edits(code: string, report: RunReport): Edit[] {
    const dialect = JS_ISMS.flatMap(([re, to, why]) => {
      const text = code.replace(re, to);
      return text === code ? [] : [{ start: 0, end: code.length, text, why }];
    });
    const error = report.error;
    if (error && /^(Syntax|Indentation|Tab)Error$/.test(error.kind)) return [...dialect, ...syntaxEdits(code, error)];

    const likely: Edit[] = [];
    const names = this.call<string[]>('names_in', code);
    const errors = [error ? `${error.kind}: ${error.message}` : '', ...report.tests.map((t) => t.error ?? '')].join('\n');
    for (const [, name] of errors.matchAll(/name '(\w+)' is not defined/g)) {
      if (new RegExp(`\\b${name}\\b`).test(code)) {
        for (const to of closest(name, [...names, ...BUILTINS])) likely.push(renameEdit(code, name, to, `\`${name}\` לא מוגדר; הכוונה הייתה ל-\`${to}\``));
      } else {
        for (const from of closest(name, names)) likely.push(renameEdit(code, from, name, `הבדיקות קוראות ל-\`${name}\`, אבל בקוד השם הוא \`${from}\``));
      }
    }
    for (const [, name] of errors.matchAll(/has no attribute '(\w+)'/g)) {
      for (const to of closest(name, METHODS)) likely.push(renameEdit(code, name, to, `אין מתודה בשם \`${name}\`; הכוונה הייתה ל-\`${to}\``));
    }
    // Driver offsets count code points; JavaScript strings count UTF-16 units.
    const units = [0];
    for (const ch of code) units.push(units[units.length - 1] + ch.length);
    const structural = this.call<(Edit & { rank: number })[]>('edits', code).map(({ start, end, text, why }) => ({ start: units[start], end: units[end], text, why }));
    return [...likely, ...dialect, ...structural];
  }

  review(code: string): Finding[] {
    return this.call<Finding[]>('review', code);
  }
}

function syntaxEdits(code: string, error: RunError): Edit[] {
  const edits: Edit[] = [];
  const total = code.split('\n').length;
  for (const line of [error.line ?? 1, (error.line ?? 1) - 1]) {
    if (line < 1 || line > total) continue;
    const [start, end] = lineRange(code, line);
    const source = code.slice(start, end);
    const body = source.replace(/\s*#.*$/, '').trimEnd();
    const at = start + body.length;
    if (/^\s*(def|if|elif|else|for|while|class|try|except|finally|with)\b/.test(body) && !body.endsWith(':')) {
      edits.push({ start: at, end: at, text: ':', why: `חסרות נקודתיים בסוף שורה ${line}` });
      edits.push({ start: at, end: at, text: '):', why: `חסרים סוגר ונקודתיים בסוף שורה ${line}` });
      if (body.endsWith('{')) edits.push({ start, end: at, text: body.replace(/\s*\{$/, ':'), why: 'ב-Python פותחים בלוק בנקודתיים ולא בסוגר מסולסל' });
    }
    if (body.endsWith(':')) edits.push({ start: at - 1, end: at - 1, text: ')', why: `חסר סוגר בשורה ${line}` });
    for (const ch of [')', ']', '}', '"', "'"]) edits.push({ start: at, end: at, text: ch, why: `חסר \`${ch}\` בסוף שורה ${line}` });
    if (/[)\]};]$/.test(body)) edits.push({ start: at - 1, end: at, text: '', why: `תו מיותר בסוף שורה ${line}` });
    if (/^\s*(if|elif|while)\b/.test(body)) edits.push({ start, end: at, text: body.replace(/([^=!<>])=([^=])/, '$1==$2'), why: 'בתנאי משווים עם `==`; סימן `=` יחיד הוא השמה' });
    const print = /^(\s*)print\s+(?!\()(.+)$/.exec(body);
    if (print) edits.push({ start, end: at, text: `${print[1]}print(${print[2]})`, why: '`print` היא פונקציה ודורשת סוגריים' });
    const text = source.trimStart();
    const indent = source.length - text.length;
    for (const size of new Set([indent + 4, indent - 4, Math.round(indent / 4) * 4, indent + 2, indent - 1, indent + 1])) {
      if (size >= 0 && size !== indent) edits.push({ start, end: start + indent, text: ' '.repeat(size), why: `ההזחה בשורה ${line} לא תואמת לבלוק` });
    }
  }
  if (code.includes('\t')) edits.push({ start: 0, end: code.length, text: code.replace(/\t/g, '    '), why: 'ערבוב של Tab ורווחים; הכל הומר לרווחים' });
  return edits;
}
