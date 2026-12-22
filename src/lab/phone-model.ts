import { useSyncExternalStore } from 'react';
import { lab } from './client';

/**
 * A small code model that runs inside the browser, on the device itself. After one download it needs no network.
 * It only suggests: the tests decide, because a model of this size is often wrong.
 */
export const PHONE_MODEL = {
  name: 'Qwen2.5-Coder 0.5B',
  bytes: 491_400_064,
  // Pinned to one commit, so the file can never change under a cached name.
  url: 'https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF/resolve/ebb2015119c907b064c512bf053e945850b5875f/qwen2.5-coder-0.5b-instruct-q4_k_m.gguf',
};
const ENGINE_CACHE = 'uri-academy-model';
const VERSION = '4.1.0';
/** Set while the model loads. A browser that kills the page for lack of memory reports nothing, so the flag stays behind. */
const LOADING_FLAG = 'uri-academy:model-loading';

type Wllama = import('@wllama/wllama').Wllama;
export type PhoneModelState =
  | { phase: 'checking' | 'absent' | 'saved' | 'loading' | 'loaded' }
  | { phase: 'downloading'; ratio: number }
  | { phase: 'crashed' }
  | { phase: 'error'; message: string };

let state: PhoneModelState = { phase: 'checking' };
let runtime: Promise<Wllama> | undefined;
let download: AbortController | undefined;
const listeners = new Set<() => void>();
const set = (next: PhoneModelState) => {
  state = next;
  for (const listener of listeners) listener();
};
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const engineUrls = () => ['wllama', 'wllama-compat'].map((name) => new URL(`llm/${name}-${VERSION}.wasm`, document.baseURI).href);

function engine(): Promise<Wllama> {
  return (runtime ??= import('@wllama/wllama').then(({ Wllama, LoggerWithoutDebug }) => {
    const [main, compat] = engineUrls();
    const created = new Wllama({ default: main }, { allowOffline: true, suppressNativeLog: true, logger: LoggerWithoutDebug });
    // Safari needs the second build. Without this line it would be fetched from a public CDN.
    created.setCompat({ wasm: compat });
    return created;
  }));
}

const isSaved = async () => (await (await engine()).modelManager.getModels()).some((item) => item.url === PHONE_MODEL.url && item.size === PHONE_MODEL.bytes);

let checked = false;
async function check() {
  checked = true;
  try {
    const saved = await isSaved();
    if (saved && localStorage.getItem(LOADING_FLAG)) return set({ phase: 'crashed' });
    set({ phase: saved ? 'saved' : 'absent' });
  } catch (error) {
    set({ phase: 'error', message: message(error) });
  }
}

export const phoneModel = {
  async download() {
    download = new AbortController();
    set({ phase: 'downloading', ratio: 0 });
    try {
      // Both builds of the engine: which one a browser needs can change with an update during the trip.
      const cache = await caches.open(ENGINE_CACHE);
      for (const url of engineUrls()) if (!(await cache.match(url))) await cache.add(url);
      let shown = 0;
      await (await engine()).modelManager.downloadModel(PHONE_MODEL.url, {
        signal: download.signal,
        progressCallback: ({ loaded, total }) => {
          const ratio = total ? loaded / total : 0;
          if (ratio - shown > 0.005) set({ phase: 'downloading', ratio: (shown = ratio) });
        },
      });
      void navigator.storage?.persist?.();
      set(await isSaved() ? { phase: 'saved' } : { phase: 'error', message: 'הקובץ לא נשמר. ודא שיש לפחות 1GB פנוי.' });
    } catch (error) {
      set(download.signal.aborted ? { phase: 'absent' } : { phase: 'error', message: message(error) });
    }
  },
  cancel: () => download?.abort(),
  retry: () => {
    localStorage.removeItem(LOADING_FLAG);
    return check();
  },
  async remove() {
    await phoneModel.unload();
    for (const item of await (await engine()).modelManager.getModels()) await item.remove();
    await caches.delete(ENGINE_CACHE);
    localStorage.removeItem(LOADING_FLAG);
    set({ phase: 'absent' });
  },
  /** Frees several hundred megabytes. */
  async unload() {
    const current = runtime;
    runtime = undefined;
    if (state.phase === 'loaded') set({ phase: 'saved' });
    if (current) await (await current).exit().catch(() => {});
  },
  async ask(prompt: string, signal: AbortSignal, onText: (text: string) => void): Promise<string> {
    const instance = await engine();
    if (!instance.isModelLoaded()) {
      // Python, SQL and Java hold memory in the worker, and a phone allows one page only so much.
      lab.release();
      set({ phase: 'loading' });
      localStorage.setItem(LOADING_FLAG, '1');
      try {
        await instance.loadModelFromUrl(PHONE_MODEL.url, { n_ctx: 2048, n_batch: 128, n_gpu_layers: 0 });
      } catch (error) {
        runtime = undefined;
        set({ phase: 'saved' });
        throw error;
      } finally {
        localStorage.removeItem(LOADING_FLAG);
      }
      set({ phase: 'loaded' });
    }
    let text = '';
    const enough = new AbortController();
    const stream = await instance.createChatCompletion({ messages: [{ role: 'user', content: prompt }], max_tokens: 500, temperature: 0, stream: true, abortSignal: AbortSignal.any([signal, enough.signal]) });
    try {
      for await (const chunk of stream) {
        text += chunk.choices[0]?.delta?.content ?? '';
        onText(text);
        // The answer is one code block; whatever follows it is not used.
        if (/```[\w-]*\n[\s\S]*?\n```/.test(text)) enough.abort();
      }
    } catch (error) {
      if (!enough.signal.aborted) throw error;
    }
    return text;
  },
};

export const usePhoneModel = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    if (!checked) void check();
    return () => listeners.delete(listener);
  }, () => state);
