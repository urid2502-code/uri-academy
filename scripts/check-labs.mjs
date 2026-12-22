// Usage: node scripts/check-labs.mjs [javascript|python|sql|java] [repair|samples|complete [shard/of]]
// `npm run check:labs` runs all languages at the same time.
// Runs every lab for real (JavaScript, Python, SQL, Java): the model solution must pass all tests and the starter must not.
// `complete` proves that the agents finish every lesson lab from its starter and from an empty editor.
// Also checks that the offline repair agent fixes a set of typical learner bugs.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPyodide } from 'pyodide';
import { createServer } from 'vite';

if (!process.argv[2]) {
  const codes = await Promise.all(['javascript', 'python', 'sql', 'java'].map((name) => new Promise((resolve) => {
    spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit' }).on('exit', (code) => resolve(code ?? 1));
  })));
  process.exit(codes.some(Boolean) ? 1 : 0);
}

const require = createRequire(import.meta.url);
const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = (path) => server.ssrLoadModule(path);
const { Engine } = await load('/src/lab/engine.ts');
const { Python } = await load('/src/lab/python.ts');
const { Java } = await load('/src/lab/java.ts');
const TEAVM = new URL('../node_modules/@live-codes/java-wasm/dist/teavm/', import.meta.url);
const teavm = (name) => { const file = readFileSync(new URL(name, TEAVM)); return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength); };

let python;
let sql;
let java;
const engine = new Engine({
  python: () => (python ??= loadPyodide().then((runtime) => new Python(runtime))),
  sql: () => (sql ??= require('sql.js')()),
  java: () => (java ??= import(new URL('compiler.wasm-runtime.js', TEAVM)).then(({ load: loadWasm }) => Java.start({ load: loadWasm, compiler: teavm('compiler.wasm'), sdk: teavm('compile-classlib-teavm.bin'), classlib: teavm('runtime-classlib-teavm.bin') }))),
});

let failures = 0;
const fail = (text) => {
  failures++;
  console.error(`✗ ${text}`);
};

const [lang, mode, shard = '1/1'] = process.argv.slice(2);
if (mode === 'complete') {
  // Learner code may leave a rejected promise behind; a browser worker only logs it.
  process.on('unhandledRejection', () => {});
  const { nextLine } = await load('/src/lab/guided.ts');
  const [part, of] = shard.split('/').map(Number);
  const labs = (await load('/src/content/labs.ts')).allLabs.filter(({ id, lab }) => lab.lang === lang && !id.startsWith('exam:')).filter((_, i) => i % of === part - 1);
  let slowest = 0;
  for (const { id, lab } of labs) {
    const input = { lang, tests: lab.tests, setup: lab.setup, solution: lab.solution };
    for (const [from, code] of [['starter', lab.starter], ['empty', '']]) {
      const started = Date.now();
      const result = await engine.repair({ ...input, code }, () => {});
      slowest = Math.max(slowest, Date.now() - started);
      const again = await engine.run({ ...input, code: result.code });
      if (result.status !== 'fixed' || again.error || again.passed !== lab.tests.length) fail(`${id}: agents did not complete it from ${from}: ${result.status}`);
      let current = code;
      let steps = 0;
      for (let next; (next = nextLine(current, lab.solution, lang)) && steps < 200; steps++) current = next.code;
      const report = await engine.run({ ...input, code: current });
      if (steps === 200 || report.error || report.passed !== lab.tests.length) fail(`${id}: "next line" from ${from} ended after ${steps} steps with ${report.error?.message ?? report.passed}`);
    }
  }
  console.log(`${lang} ${shard}: ${labs.length} labs completed by the agents, slowest ${slowest}ms`);
  await server.close();
  process.exit(failures ? 1 : 0);
}
if (mode !== 'repair') {
  const allLabs = (await load('/src/content/labs.ts')).allLabs.filter((item) => item.lab.lang === lang);
  for (const { id, lab } of allLabs) {
    const input = { lang: lab.lang, tests: lab.tests, setup: lab.setup };
    const solved = await engine.run({ ...input, code: lab.solution });
    if (solved.error || solved.passed !== lab.tests.length) {
      fail(`${id}: solution ${solved.passed}/${lab.tests.length} ${solved.error?.message ?? ''}`);
      for (const t of solved.tests.filter((item) => !item.passed)) console.error(`    ${t.name}: expected ${t.expected}, got ${t.actual ?? t.error}`);
    }
    const starter = await engine.run({ ...input, code: lab.starter });
    if (starter.passed === lab.tests.length) fail(`${id}: starter already passes`);
  }
  console.log(`${allLabs.length} labs checked`);
  // Lesson samples must run as well, except PostgreSQL, HTTP server and Spring code that the browser cannot run; `samples` prints what they output, to compare with the notes.
  const { academyLessons } = await load('/src/content/index.ts');
  for (const { key, lesson } of academyLessons.filter((item) => item.lesson.code[0]?.lang === lang && item.lesson.lab && !/^(m\d|m10|java)-/.test(item.key))) {
    const report = await engine.run({ lang, code: lesson.code[0].code, tests: [], setup: lesson.lab.setup });
    if (report.error) fail(`${key}: sample failed, ${report.error.message}`);
    if (mode === 'samples') console.log(`-- ${key}\n${report.output || JSON.stringify(report.table)}`);
  }
}

const { repairCases } = await import('./repair-cases.mjs');
for (const item of repairCases.filter((entry) => entry.lang === lang)) {
  const started = Date.now();
  const result = await engine.repair(item, () => {});
  const line = `${item.lang} · ${item.title}: ${result.status}, ${result.before}→${result.after}/${result.total}, ${result.tried} candidates, ${Date.now() - started}ms`;
  if (result.status !== 'fixed') fail(line);
  else console.log(`✓ ${line}${result.edits.map((e) => `\n    ${e.line}: ${e.before.trim()} → ${e.after.trim()}`).join('')}`);
}
// Asking for the impossible must end with an honest "not found".
const hopeless = await engine.repair({ lang: 'javascript', code: 'function f(x) { return x; }', tests: [{ name: 'a', expr: 'f("ab")', expect: 'zebra' }] }, () => {});
if (hopeless.status !== 'not-found') fail(`hopeless case reported ${hopeless.status}`);

await server.close();
console.log(failures ? `${failures} failures` : 'all good');
process.exit(failures ? 1 : 0);
