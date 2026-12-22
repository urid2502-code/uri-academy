// Usage: node scripts/check-labs.mjs [javascript|python|sql] [repair|samples]
// `npm run check:labs` runs the three languages at the same time.
// Runs every lab for real (JavaScript, Python, SQL): the model solution must pass all tests and the starter must not.
// Also checks that the offline repair agent fixes a set of typical learner bugs.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadPyodide } from 'pyodide';
import { createServer } from 'vite';

if (!process.argv[2]) {
  const codes = await Promise.all(['javascript', 'python', 'sql'].map((name) => new Promise((resolve) => {
    spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit' }).on('exit', (code) => resolve(code ?? 1));
  })));
  process.exit(codes.some(Boolean) ? 1 : 0);
}

const require = createRequire(import.meta.url);
const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = (path) => server.ssrLoadModule(path);
const { Engine } = await load('/src/lab/engine.ts');
const { Python } = await load('/src/lab/python.ts');

let python;
let sql;
const engine = new Engine({
  python: () => (python ??= loadPyodide().then((runtime) => new Python(runtime))),
  sql: () => (sql ??= require('sql.js')()),
});

let failures = 0;
const fail = (text) => {
  failures++;
  console.error(`✗ ${text}`);
};

const [lang, mode] = process.argv.slice(2);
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
  // Lesson samples must run as well; `samples` prints what they output, to compare with the notes.
  const { academyLessons } = await load('/src/content/index.ts');
  for (const { key, lesson } of academyLessons.filter((item) => item.lesson.code[0]?.lang === lang && item.lesson.lab)) {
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
