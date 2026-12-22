import type { Edit, Json } from './types';

export const lineAt = (code: string, offset: number) => code.slice(0, offset).split('\n').length;

export const applyEdit = (code: string, edit: Edit) => code.slice(0, edit.start) + edit.text + code.slice(edit.end);

/** Offset range of a 1-based line, without its line break. */
export function lineRange(code: string, line: number): [number, number] {
  const lines = code.split('\n');
  const start = lines.slice(0, line - 1).reduce((sum, item) => sum + item.length + 1, 0);
  return [start, start + (lines[line - 1]?.length ?? 0)];
}

export function same(a: Json, b: Json): boolean {
  if (typeof a === 'number' && typeof b === 'number') return a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => same(item, b[i]));
  const x = a as Record<string, Json>;
  const y = b as Record<string, Json>;
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((key) => Object.hasOwn(y, key) && same(x[key], y[key]));
}

/** Damerau-Levenshtein (adjacent swaps count as one): used for "did you mean" corrections. */
export function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

export function closest(name: string, candidates: Iterable<string>, max = 3): string[] {
  const limit = Math.max(1, Math.floor(name.length / 3));
  return [...new Set(candidates)]
    .filter((item) => item !== name)
    .map((item) => ({ item, d: item.toLowerCase() === name.toLowerCase() ? 0 : distance(name.toLowerCase(), item.toLowerCase()) }))
    .filter(({ d }) => d <= limit)
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map(({ item }) => item);
}

/** Replaces whole-word occurrences, returned as one edit covering the entire file. */
export function renameEdit(code: string, from: string, to: string, why: string): Edit {
  const re = new RegExp(`(?<![\\w$])${from.replace(/[$]/g, '\\$&')}(?![\\w$])`, 'g');
  return { start: 0, end: code.length, text: code.replace(re, () => to), why };
}
