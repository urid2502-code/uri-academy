import type { SqlJsStatic } from 'sql.js';
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { Engine } from './engine';
import { Python, type PythonRuntime } from './python';
import type { AgentEvent, LabInput } from './types';

export type WorkerRequest =
  | { id: number; type: 'warm'; lang: LabInput['lang']; base: string }
  | { id: number; type: 'run' | 'repair' | 'review'; input: LabInput; base: string };

export type WorkerMessage =
  | { id: number; type: 'ready' }
  | { id: number; type: 'event'; event: AgentEvent }
  | { id: number; type: 'done'; value: unknown }
  | { id: number; type: 'failed'; message: string };

let base = '';
let python: Promise<Python> | undefined;
let sql: Promise<SqlJsStatic> | undefined;

const engine = new Engine({
  python: () =>
    (python ??= (async () => {
      const indexURL = new URL('pyodide/', base).href;
      const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as { loadPyodide: (options: { indexURL: string }) => Promise<PythonRuntime> };
      return new Python(await loadPyodide({ indexURL }));
    })()),
  sql: () => (sql ??= initSqlJs({ locateFile: () => new URL(sqlWasmUrl, self.location.href).href })),
});

const post = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  base = data.base;
  const { id } = data;
  const lang = data.type === 'warm' ? data.lang : data.input.lang;
  try {
    // Loading a runtime is slow but harmless; the caller's time limit starts only at `ready`.
    await engine.run({ lang, code: '', tests: [] });
    post({ id, type: 'ready' });
    let value: unknown = null;
    if (data.type === 'run') value = await engine.run(data.input);
    if (data.type === 'review') value = await engine.review(data.input);
    if (data.type === 'repair') value = await engine.repair(data.input, (event) => post({ id, type: 'event', event }));
    post({ id, type: 'done', value });
  } catch (error) {
    python = undefined;
    sql = undefined;
    post({ id, type: 'failed', message: error instanceof Error ? error.message : String(error) });
  }
};
