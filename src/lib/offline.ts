import { useSyncExternalStore } from 'react';

export type OfflineState =
  | { phase: 'checking' | 'unsupported' | 'development' | 'error' }
  | { phase: 'downloading'; done: number; total: number }
  | { phase: 'ready'; update: boolean };

let state: OfflineState = { phase: 'checking' };
let registration: ServiceWorkerRegistration | undefined;
const listeners = new Set<() => void>();

function set(next: OfflineState) {
  state = next;
  for (const listener of listeners) listener();
}

/** Asks the active worker to restore and count its files, because a browser may evict them when space runs out. */
async function verify(active: ServiceWorker) {
  const channel = new MessageChannel();
  const { done, total } = await new Promise<{ done: number; total: number }>((resolve, reject) => {
    channel.port1.onmessage = ({ data }) => resolve(data);
    window.setTimeout(() => reject(new Error('no answer')), 120_000);
    active.postMessage({ type: 'verify' }, [channel.port2]);
  });
  if (done < total) return set({ phase: 'error' });
  set({ phase: 'ready', update: !!registration?.waiting });
  // Asks the browser not to clear the academy when the device is low on space.
  void navigator.storage?.persist?.();
}

async function start() {
  registration = await navigator.serviceWorker.register('./sw.js');
  const watch = (worker: ServiceWorker | null) =>
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration?.active) set({ phase: 'error' });
      if (worker.state === 'activated') verify(worker).catch(() => set({ phase: 'error' }));
      if (worker.state === 'installed' && registration?.active) set({ phase: 'ready', update: true });
    });
  registration.addEventListener('updatefound', () => watch(registration!.installing));
  if (registration.active) await verify(registration.active);
  else watch(registration.installing ?? registration.waiting);
}

export function startOffline() {
  if (import.meta.env.DEV) return set({ phase: 'development' });
  if (!('serviceWorker' in navigator)) return set({ phase: 'unsupported' });
  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    // Once a version is active, a newer one downloads in the background without changing the "ready" state.
    if (data?.type === 'offline-progress' && !registration?.active) set({ phase: 'downloading', done: data.done, total: data.total });
  });
  start().catch(() => set({ phase: 'error' }));
}

export function applyUpdate() {
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  registration?.waiting?.postMessage({ type: 'activate-update' });
}

export const useOffline = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
