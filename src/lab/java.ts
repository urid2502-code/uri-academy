import { HELPERS, RESULT_MARK } from './java-harness';
import type { Edit, Finding, Json, LabTest, RunError, RunReport, TestResult } from './types';
import { closest, lineAt, lineRange, renameEdit, same } from './util';

/** The parts of the TeaVM module (OpenJDK's javac plus a WebAssembly generator) that are used here. */
interface Diagnostic {
  type: 'javac' | 'teavm';
  severity: string;
  fileName?: string;
  lineNumber: number;
  message: string;
  startPosition?: number;
}
interface Compiler {
  addSourceFile(path: string, content: string): void;
  clearSourceFiles(): void;
  clearOutputFiles(): void;
  setSdk(content: Int8Array): void;
  setTeaVMClasslib(content: Int8Array): void;
  onDiagnostic(listener: (diagnostic: Diagnostic) => void): unknown;
  compile(): boolean;
  generateWebAssembly(options: { outputName: string; mainClass: string }): Promise<boolean> | boolean;
  getWebAssemblyOutputFile(path: string): Int8Array;
}
type ConsoleImports = { teavmConsole: { putcharStdout(code: number): void; putcharStderr(code: number): void } };
export type TeaLoad = (source: BufferSource, options?: { installImports(imports: ConsoleImports): void }) => Promise<{ exports: Record<string, unknown> }>;
export interface JavaFiles {
  load: TeaLoad;
  compiler: ArrayBuffer;
  sdk: ArrayBuffer;
  classlib: ArrayBuffer;
}

const IMPORTS = ['java.util.*', 'java.util.function.*', 'java.util.stream.*', 'java.time.*', 'java.math.*'].map((name) => `import ${name}; `).join('');
const OUTPUT_LIMIT = 20_000;

/** Same length as the source, with comments and literals blanked, so that code can be searched with plain patterns. */
export function mask(code: string): string {
  return code.replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"""[\s\S]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/g, (part) => part.replace(/[^\n]/g, ' '));
}

interface Unit {
  text: string;
  /** Maps an offset in `text` back to the learner's code. */
  origin: (offset: number) => number;
}

/** Wraps the learner's file in class C<n>, so several versions compile together and cannot collide. */
function wrap(code: string, tests: LabTest[], n: number): Unit {
  const clean = mask(code);
  const inserts: { at: number; text: string }[] = [];
  let depth = 0;
  let bodyStart = 0;
  for (const match of clean.matchAll(/[{}]|^\s*(?:import|package)\s[^;]*;|\b(?:class|for|while)\b/gm)) {
    const token = match[0];
    const at = match.index;
    if (token === '{') depth++;
    else if (token === '}') depth--;
    else if (token === 'class') {
      if (depth === 0) inserts.push({ at, text: 'static ' });
    } else if (token === 'for' || token === 'while') {
      const open = clean.indexOf('(', at);
      let level = 0;
      let close = open;
      for (; close >= 0 && close < clean.length; close++) {
        if (clean[close] === '(') level++;
        if (clean[close] === ')' && --level === 0) break;
      }
      const body = clean.slice(close + 1).search(/\S/) + close + 1;
      if (clean[body] === '{') inserts.push({ at: body + 1, text: 'J.step();' });
      else if (token === 'while' && !/^\s*true\s*$/.test(clean.slice(open + 1, close))) inserts.push({ at: open + 1, text: 'J.stepping() && (' }, { at: close, text: ')' });
    } else if (depth === 0) bodyStart = at + token.length;
  }
  const canExtend = /\bclass\s+Main\b/.test(clean) && !/\bfinal\s+class\s+Main\b|\bMain\s*\([^)]*\)\s*(?:throws[^{]*)?\{|\babstract\s+class\s+Main\b/.test(clean);
  const mainMethod = /\bstatic\s+(?:public\s+)?void\s+main\s*\(([^)]*)\)/.exec(clean);
  inserts.unshift({ at: 0, text: IMPORTS });
  inserts.push({ at: bodyStart, text: ` class C${n} { ` });
  const rank = (item: string) => (item === IMPORTS ? 0 : item.startsWith(' class C') ? 1 : 2);
  const ordered = inserts.map((item, i) => ({ ...item, i })).sort((a, b) => a.at - b.at || rank(a.text) - rank(b.text) || a.i - b.i);
  let text = '';
  let last = 0;
  const marks: { out: number; at: number }[] = [];
  for (const item of ordered) {
    text += code.slice(last, item.at) + item.text;
    last = item.at;
    marks.push({ out: text.length, at: item.at });
  }
  text += code.slice(last);
  // A package line would put the file outside the shared harness.
  text = text.replace(/^(\s*(?:import [^;]*; )*\s*)package\s[^;]*;/, (all, head: string) => head + ' '.repeat(all.length - head.length));
  text += `\n static class T${canExtend ? ' extends Main' : ''} { static Object t(int i) throws Throwable { switch (i) {`;
  if (mainMethod) text += ` case -1: Main.main(${mainMethod[1].trim() ? 'new String[0]' : ''}); return null;`;
  text += tests.map((test, i) => `\n case ${i}: return (${test.expr ?? 'null'});`).join('');
  text += '\n default: return null; } } } }';
  return {
    text,
    origin: (offset) => {
      let mark = marks[0];
      for (const item of marks) if (item.out <= offset) mark = item;
      return Math.max(0, Math.min(code.length, mark.at + Math.max(0, offset - mark.out)));
    },
  };
}

interface Located extends RunError {
  at?: number;
}
interface Version {
  report: RunReport;
  errors: Located[];
}

const show = (value: Json, depth = 0): string => (typeof value === 'string' && !depth ? value : JSON.stringify(value));

/** WebAssembly traps have browser-specific texts; learners should see the Java names. */
function trapError(message: string): RunError {
  if (/call stack|recursion|stack overflow/i.test(message)) return { kind: 'StackOverflowError', message: 'רקורסיה בלי עצירה' };
  if (/array.*(?:bounds|range)|out of bounds/i.test(message)) return { kind: 'ArrayIndexOutOfBoundsException', message: 'גישה לאיבר שלא קיים במערך' };
  if (/null/i.test(message)) return { kind: 'NullPointerException', message: 'הפעלת מתודה או שדה על null' };
  if (/cast/i.test(message)) return { kind: 'ClassCastException', message };
  return { kind: 'RuntimeError', message };
}

export class Java {
  private compiler: Compiler;
  private load: TeaLoad;
  private diagnostics: Diagnostic[] = [];

  private constructor(compiler: Compiler, load: TeaLoad) {
    this.compiler = compiler;
    this.load = load;
    compiler.onDiagnostic((item) => this.diagnostics.push({ type: item.type, severity: item.severity, fileName: item.fileName, lineNumber: item.lineNumber, message: item.message, startPosition: item.type === 'javac' ? item.startPosition : undefined }));
  }

  static async start(files: JavaFiles): Promise<Java> {
    const module = await files.load(files.compiler);
    const compiler = (module.exports.createCompiler as () => Compiler)();
    compiler.setSdk(new Int8Array(files.sdk));
    compiler.setTeaVMClasslib(new Int8Array(files.classlib));
    return new Java(compiler, files.load);
  }

  async run(code: string, tests: LabTest[]): Promise<RunReport> {
    if (!code.trim()) return { output: '', tests: [], passed: 0 };
    return (await this.runAll([code], tests, false))[0].report;
  }

  /** Compiles all versions into one module: generating WebAssembly is the slow part, and it is shared. */
  async runAll(codes: string[], tests: LabTest[], quick: boolean): Promise<Version[]> {
    const units = codes.map((code, i) => wrap(code, tests, i));
    const errors: Located[][] = codes.map(() => []);
    let alive = codes.map((_, i) => i);
    let compiled = false;
    // javac stops at the first bad file, so broken versions are dropped and the rest is compiled again.
    while (alive.length && !compiled) {
      this.diagnostics = [];
      this.compiler.clearSourceFiles();
      this.compiler.clearOutputFiles();
      for (const i of alive) this.compiler.addSourceFile(`C${i}.java`, units[i].text);
      this.compiler.addSourceFile('J.java', HELPERS);
      this.compiler.addSourceFile('H.java', `public class H { public static void main(String[] a) throws Throwable { J.steps = 0; int i = Integer.parseInt(a[1]); Object v = null;
 try { switch (a[0]) { ${alive.map((i) => `case "${i}": v = C${i}.T.t(i); break;`).join(' ')} } System.out.print("${RESULT_MARK}+" + J.json(v)); }
 catch (Throwable e) { System.out.print("${RESULT_MARK}-" + e.getClass().getSimpleName() + ": " + e.getMessage()); } } }`);
      compiled = this.compiler.compile();
      if (compiled) break;
      const bad = new Set<number>();
      for (const item of this.diagnostics) {
        const i = Number(/C(\d+)\.java/.exec(item.fileName ?? '')?.[1] ?? NaN);
        if (item.severity !== 'error' || Number.isNaN(i)) continue;
        bad.add(i);
        const at = item.startPosition === undefined ? undefined : units[i].origin(item.startPosition);
        const line = item.lineNumber <= codes[i].split('\n').length ? item.lineNumber : undefined;
        errors[i].push({ kind: 'CompileError', message: item.message.replace(/\bC\d+\.(?:T\b)?/g, '').replace(/java\.(?:lang|util)\./g, '').trim(), line, at: line ? at : undefined });
      }
      if (!bad.size) throw new Error(this.diagnostics.map((item) => item.message).join('\n') || 'javac stopped');
      alive = alive.filter((i) => !bad.has(i));
    }
    const failed = (error: RunError, output = ''): RunReport => ({
      error, output, passed: 0, tests: tests.map((test) => ({ name: test.name, passed: false, expected: show(test.expect, 1), error: `${error.kind}: ${error.message}` })),
    });
    const results: Version[] = codes.map((_, i) => ({ errors: errors[i], report: failed(errors[i][0] ?? { kind: 'CompileError', message: '' }) }));
    if (!alive.length) return results;
    this.diagnostics = [];
    const generated = await this.compiler.generateWebAssembly({ outputName: 'app', mainClass: 'H' });
    const unsupported = this.diagnostics.find((item) => item.severity === 'error');
    if (!generated || unsupported) {
      // One unsupported library call would hide the results of every other version.
      if (alive.length > 1) return Promise.all(codes.map((_, i) => (errors[i].length ? results[i] : null))).then(async (list) => {
        for (const i of alive) list[i] = (await this.runAll([codes[i]], tests, quick))[0];
        return list as Version[];
      });
      results[alive[0]].report = failed({ kind: 'Unsupported', message: `הפעולה אינה נתמכת בדפדפן: ${unsupported?.message ?? ''}` });
      return results;
    }
    const wasm = this.compiler.getWebAssemblyOutputFile('app.wasm').slice();
    for (const i of alive) results[i].report = await this.execute(wasm, i, tests, quick, /\bvoid\s+main\s*\(/.test(mask(codes[i])), failed);
    return results;
  }

  private async execute(wasm: Int8Array, version: number, tests: LabTest[], quick: boolean, hasMain: boolean, failed: (error: RunError, output?: string) => RunReport): Promise<RunReport> {
    // Every call gets a fresh program, so static fields never leak from one test to the next.
    const call = async (index: number): Promise<{ output: string; value?: Json; error?: RunError }> => {
      let text = '';
      const put = (code: number) => {
        if (text.length < OUTPUT_LIMIT) text += String.fromCharCode(code);
      };
      const program = await this.load(wasm as Int8Array<ArrayBuffer>, { installImports: (imports) => { imports.teavmConsole.putcharStdout = put; imports.teavmConsole.putcharStderr = put; } });
      try {
        await (program.exports.main as (args: string[]) => Promise<void>)([String(version), String(index)]);
      } catch (error) {
        return { output: text, error: trapError(error instanceof Error ? error.message : String(error)) };
      }
      const cut = text.lastIndexOf(RESULT_MARK);
      const output = cut < 0 ? text : text.slice(0, cut);
      const answer = text.slice(cut + 1);
      if (answer.startsWith('+')) return { output, value: JSON.parse(answer.slice(1)) as Json };
      const [, kind, message] = /^-([^:]*): ([\s\S]*)$/.exec(answer) ?? [];
      if (kind === 'StepLimit') return { output, error: { kind, message: 'יותר מדי צעדים: כנראה לולאה אינסופית' } };
      return { output, error: { kind: kind || 'Error', message: message === 'null' ? '' : message ?? '' } };
    };
    let output = '';
    if (hasMain && (!quick || !tests.length)) {
      const first = await call(-1);
      if (first.error) return failed(first.error, first.output);
      output = first.output.trimEnd();
    }
    const list: TestResult[] = [];
    for (const [i, test] of tests.entries()) {
      const { value, error } = await call(i);
      const base = { name: test.name, expected: show(test.expect, 1) };
      list.push(error ? { ...base, passed: false, error: `${error.kind}: ${error.message}` } : { ...base, passed: same(value ?? null, test.expect), actual: show(value ?? null, 1) });
    }
    return { output, tests: list, passed: list.filter((item) => item.passed).length };
  }
}

const LIBRARY = ['length', 'size', 'get', 'getOrDefault', 'put', 'add', 'remove', 'contains', 'containsKey', 'isEmpty', 'isBlank', 'charAt', 'substring', 'toLowerCase', 'toUpperCase', 'equals', 'merge', 'computeIfAbsent', 'stream', 'filter', 'map', 'mapToInt', 'sum', 'count', 'toList', 'collect', 'System', 'String', 'Integer', 'Math', 'List', 'Map', 'ArrayList', 'HashMap', 'println', 'append', 'toString', 'isBefore', 'isAfter', 'plusDays'];

/** Small, typical corrections. The tests decide which of them is right. */
export function javaEdits(code: string, errors: Located[]): Edit[] {
  const found: (Edit & { rank: number })[] = [];
  const clean = mask(code);
  const add = (rank: number, start: number, end: number, text: string, why: string) => found.push({ rank, start, end, text, why });
  for (const error of errors) {
    const at = error.at ?? code.length;
    const missing = /^'?([;)\]}{(])'? expected/.exec(error.message)?.[1];
    if (missing) {
      const [, end] = lineRange(code, lineAt(code, at));
      add(0, at, at, missing, `חסר \`${missing}\``);
      add(1, end, end, missing, `חסר \`${missing}\` בסוף השורה`);
    }
    if (/reached end of file/.test(error.message)) for (const text of ['\n}', '\n  }\n}']) add(0, code.length, code.length, text, 'חסר סוגר מסולסל שסוגר את הבלוק');
    const symbol = /symbol:\s+(?:variable|method|class)\s+(\w+)/.exec(error.message)?.[1];
    if (symbol) for (const name of closest(symbol, [...(clean.match(/[A-Za-z_]\w*/g) ?? []).filter((word) => word !== symbol), ...LIBRARY])) found.push({ rank: 0, ...renameEdit(code, symbol, name, `השם \`${symbol}\` לא קיים; כנראה הכוונה ל-\`${name}\``) });
    const lossy = /possible lossy conversion from \w+ to (\w+)/.exec(error.message)?.[1];
    if (lossy) add(0, at, at, `(${lossy}) `, `צריך המרה מפורשת ל-\`${lossy}\``);
    if (/cannot assign a value to final variable/.test(error.message)) for (const m of clean.matchAll(/\bfinal\s+/g)) add(1, m.index, m.index + m[0].length, '', '`final` מונע שינוי של המשתנה');
    if (/String cannot be converted to int/.test(error.message)) add(1, at, at, 'Integer.parseInt(', 'צריך להמיר טקסט למספר');
  }
  // A return that sits inside a loop ends it on the first round.
  for (const m of clean.matchAll(/\n([ \t]*return[^;{}]*;)([ \t]*\n[ \t]*\})/g)) {
    const start = m.index + 1;
    const end = m.index + m[0].length;
    const stop = start + m[1].length;
    add(0, start, end, `${code.slice(stop, end).replace(/^[ \t]*\n/, '')}\n${code.slice(start, stop)}`, 'ה-`return` בתוך הלולאה עוצר אותה בסיבוב הראשון');
  }

  if (errors.length) return found.sort((a, b) => a.rank - b.rank);

  const operand = String.raw`[\w.]+(?:\([^()]*\))?`;
  for (const m of clean.matchAll(new RegExp(`(${operand})\\s*(==|!=)\\s*(${operand}| +(?=[;)&|?]))`, 'g'))) {
    const left = m[1];
    const right = code.slice(m.index, m.index + m[0].length).split(m[2])[1].trim();
    if (/^\d|^null$|^true$|^false$/.test(right) || /^\d/.test(left)) continue;
    add(right.startsWith('"') ? 0 : 2, m.index, m.index + m[0].length, `${m[2] === '!=' ? '!' : ''}${left}.equals(${right})`, 'השוואת אובייקטים וטקסט נעשית עם `equals`; `==` משווה הפניות');
  }
  const swaps: [RegExp, string[], number, string][] = [
    [/<=(?!=)/g, ['<'], 0, 'גבול הלולאה או התנאי'], [/>=(?!=)/g, ['>'], 0, 'גבול התנאי'],
    [/(?<=\s)<(?=\s)/g, ['<=', '>'], 0, 'גבול או כיוון התנאי'], [/(?<=\s)>(?=\s)/g, ['>=', '<'], 0, 'גבול או כיוון התנאי'],
    [/&&/g, ['||'], 1, 'חיבור התנאים'], [/\|\|/g, ['&&'], 1, 'חיבור התנאים'],
    [/==/g, ['!='], 2, 'ההשוואה הפוכה'], [/!=/g, ['=='], 2, 'ההשוואה הפוכה'],
    [/\+\+/g, ['--'], 1, 'כיוון המונה'], [/--/g, ['++'], 1, 'כיוון המונה'],
    [/(?<=\s)\+(?=\s)/g, ['-'], 2, 'פעולת החשבון'], [/(?<=\s)-(?=\s)/g, ['+'], 2, 'פעולת החשבון'],
    [/(?<=\s)\*(?=\s)/g, ['/'], 3, 'פעולת החשבון'], [/(?<=\s)\/(?=\s)/g, ['*', '/ (double)'], 1, 'חלוקה בין שלמים חותכת את השבר'], [/(?<=\s)%(?=\s)/g, ['/'], 3, 'פעולת החשבון'],
    [/\+=/g, ['-='], 2, 'פעולת החשבון'], [/-=/g, ['+='], 2, 'פעולת החשבון'],
    [/\btrue\b/g, ['false'], 2, 'הערך הבוליאני הפוך'], [/\bfalse\b/g, ['true'], 2, 'הערך הבוליאני הפוך'],
    [/\bMath\.max\b/g, ['Math.min'], 1, 'מקסימום מול מינימום'], [/\bMath\.min\b/g, ['Math.max'], 1, 'מקסימום מול מינימום'],
    [/\bisBefore\b/g, ['isAfter'], 1, 'כיוון ההשוואה בין תאריכים'], [/\bisAfter\b/g, ['isBefore'], 1, 'כיוון ההשוואה בין תאריכים'],
    [/\banyMatch\b/g, ['allMatch', 'noneMatch'], 1, 'סוג הבדיקה'], [/\ballMatch\b/g, ['anyMatch'], 1, 'סוג הבדיקה'],
    [/\bHashMap\b/g, ['TreeMap', 'LinkedHashMap'], 1, 'סדר המפתחות במפה'], [/\bHashSet\b/g, ['TreeSet', 'LinkedHashSet'], 1, 'סדר האיברים בקבוצה'],
    [/(?<=[ (])int(?= \w+ =)/g, ['long', 'double'], 2, 'טווח או דיוק הטיפוס'],
  ];
  for (const [pattern, texts, rank, why] of swaps) for (const m of clean.matchAll(pattern)) for (const text of texts) {
    if (text !== m[0]) add(rank, m.index, m.index + m[0].length, text, `${why}: \`${m[0].trim()}\` ← \`${text}\``);
  }
  for (const m of clean.matchAll(/(?<![\w.])\d+(?![\w.])/g)) for (const delta of [-1, 1]) {
    const value = Number(m[0]) + delta;
    if (value >= 0 && Number(m[0]) < 1000) add(1, m.index, m.index + m[0].length, String(value), `המספר ${m[0]} צריך להיות ${value}`);
  }
  for (const m of clean.matchAll(/\.length\b(?!\()|\.length\(\)|\.size\(\)/g)) for (const text of [' - 1', ' + 1']) add(1, m.index + m[0].length, m.index + m[0].length, text, `הגבול צריך להיות האורך${text}`);
  return found.sort((a, b) => a.rank - b.rank);
}

export function reviewJava(code: string): Finding[] {
  const clean = mask(code);
  const rules: [RegExp, string, string][] = [
    [/catch\s*\([^)]*\)\s*\{\s*\}/g, 'catch ריק', 'השגיאה נבלעת ואיש לא יידע. טפל בה או זרוק מחדש.'],
    [/catch\s*\(\s*(?:Exception|Throwable)\b/g, 'catch רחב', 'תופס גם באגים. ציין את סוג השגיאה שאתה יודע לטפל בה.'],
    [/(?<![\w.])(?:double|float)\s+\w*(?:price|total|cents|amount|balance)\w*/gi, 'כסף ב-double', 'ערכים בינאריים מאבדים דיוק. שמור אגורות ב-`long`, או השתמש ב-`BigDecimal`.'],
    [/\b(?:ArrayList|HashMap|HashSet)(?:<[^>]*>)?\s+\w+\s*=/g, 'טיפוס קונקרטי', 'הצהר על הממשק (`List`, `Map`, `Set`), כדי שאפשר יהיה להחליף מימוש.'],
    [/\.get\(\)\s*;/g, 'Optional.get', 'אם זהו `Optional`, `get()` נכשל כשאין ערך. שקול `orElse` או `orElseThrow`.'],
  ];
  return rules.flatMap(([pattern, title, detail]) => [...clean.matchAll(pattern)].map((m) => ({ line: lineAt(code, m.index), title, detail })));
}
