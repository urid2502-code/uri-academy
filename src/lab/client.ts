import type { AgentEvent, Finding, LabInput, LabLang, RepairResult, RunReport } from './types';
import type { WorkerMessage, WorkerRequest } from './worker';

const RUN_LIMIT_MS = 10_000;
/** The Java compiler itself runs in the browser and needs several seconds on a phone. */
const JAVA_LIMIT_MS = 60_000;
const runLimit = (lang: LabLang) => (lang === 'java' ? JAVA_LIMIT_MS : RUN_LIMIT_MS);
/** The repair search stops itself after 20 seconds and reports while it works. */
const SILENCE_LIMIT_MS = 60_000;

interface Pending {
  resolve: (value: never) => void;
  reject: (error: Error) => void;
  onEvent?: (event: AgentEvent) => void;
  limit: number;
  timer?: number;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

export class LabTimeout extends Error {}

function stop(error: Error) {
  worker?.terminate();
  worker = null;
  for (const item of pending.values()) {
    window.clearTimeout(item.timer);
    item.reject(error);
  }
  pending.clear();
}

function arm(item: Pending) {
  window.clearTimeout(item.timer);
  item.timer = window.setTimeout(() => stop(new LabTimeout('הקוד לא הסתיים בזמן ונעצר. בדוק אם יש לולאה או חישוב שלא נגמרים.')), item.limit);
}

function getWorker(): Worker {
  if (worker) return worker;
  const created = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  created.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
    const item = pending.get(data.id);
    if (!item) return;
    if (data.type === 'ready') return arm(item);
    if (data.type === 'event') {
      arm(item);
      item.onEvent?.(data.event);
      return;
    }
    window.clearTimeout(item.timer);
    pending.delete(data.id);
    if (data.type === 'done') item.resolve(data.value as never);
    else item.reject(new Error(data.message));
  };
  created.onerror = (event) => stop(new Error(event.message || 'סביבת ההרצה לא נטענה'));
  worker = created;
  return created;
}

type Request = { type: 'warm'; lang: LabLang } | { type: 'run' | 'repair' | 'review'; input: LabInput };

function call<T>(request: Request, limit: number, onEvent?: Pending['onEvent']): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve: resolve as Pending['resolve'], reject, onEvent, limit });
    getWorker().postMessage({ ...request, id, base: new URL('.', document.baseURI).href } as WorkerRequest);
  });
}

export const lab = {
  warm: (lang: LabLang) => call<null>({ type: 'warm', lang }, runLimit(lang)),
  run: (input: LabInput) => call<RunReport>({ type: 'run', input }, runLimit(input.lang)),
  review: (input: LabInput) => call<Finding[]>({ type: 'review', input }, runLimit(input.lang)),
  repair: (input: LabInput, onEvent: (event: AgentEvent) => void) => call<RepairResult>({ type: 'repair', input }, SILENCE_LIMIT_MS, onEvent),
  /** Ends the idle worker to free its memory; the next run starts a new one. */
  release: () => {
    if (!pending.size) stop(new LabTimeout('ההרצה נעצרה.'));
  },
  stop: () => stop(new LabTimeout('ההרצה נעצרה.')),
};
