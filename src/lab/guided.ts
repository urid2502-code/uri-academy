import type { LabInput, LabLang, RunReport } from './types';

/** One block of lines that differs between the learner's code and the checked solution. */
export interface Hunk {
  start: number;
  end: number;
  lines: string[];
}

/** Indentation is part of the program only in Python. */
const keyFor = (lang: LabLang) => (line: string) => {
  const text = line.replace(/\s+/g, ' ').trim();
  return text && lang === 'python' ? line.search(/\S/) + ':' + text : text;
};

/** Line diff (longest common subsequence) that ignores spacing, except where it matters. */
export function hunks(code: string, solution: string, lang: LabLang): Hunk[] {
  const key = keyFor(lang);
  const a = code.split('\n');
  const b = solution.split('\n');
  const table = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    table[i][j] = key(a[i]) === key(b[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const found: Hunk[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && key(a[i]) === key(b[j])) {
      i++;
      j++;
      continue;
    }
    const hunk: Hunk = { start: i, end: i, lines: [] };
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && key(a[i]) === key(b[j]))) {
      if (j < b.length && (i === a.length || table[i][j + 1] >= table[i + 1][j])) hunk.lines.push(b[j++]);
      else i++;
    }
    hunk.end = i;
    found.push(hunk);
  }
  return found;
}

export function applyHunks(code: string, list: Hunk[]): string {
  const lines = code.split('\n');
  for (const hunk of [...list].reverse()) lines.splice(hunk.start, hunk.end - hunk.start, ...hunk.lines);
  return lines.join('\n');
}

const trivial = (line: string) => /^\s*(?:(?:\/\/|#|--).*)?$/.test(line);

/**
 * Finds the smallest part of the checked solution that makes the learner's own code pass.
 * It always succeeds for a lab, because in the worst case the result is the checked solution itself.
 */
export async function completeFrom(input: LabInput, solution: string, run: (code: string) => Promise<RunReport>, limitMs: number): Promise<{ code: string; tried: number; report: RunReport }> {
  const deadline = Date.now() + limitMs;
  const passes = (report: RunReport) => !report.error && report.passed === input.tests.length;
  let kept = hunks(input.code, solution, input.lang);
  let code = applyHunks(input.code, kept);
  let report = await run(code);
  let tried = 1;
  if (!passes(report)) {
    code = solution;
    return { code, tried: 2, report: await run(solution) };
  }
  for (const hunk of [...kept]) {
    if (kept.length === 1 || Date.now() > deadline) break;
    const fewer = kept.filter((item) => item !== hunk);
    const candidate = applyHunks(input.code, fewer);
    tried++;
    try {
      const next = await run(candidate);
      if (passes(next)) [kept, code, report] = [fewer, candidate, next];
    } catch {
      // This version is not usable without the block, so the block stays.
    }
  }
  return { code, tried, report };
}

export interface NextLine {
  code: string;
  line: number;
  text: string;
  /** The line does not appear in the solution and was taken out. */
  removed: boolean;
}

/** One step from the learner's code towards the checked solution: missing lines first, then lines that are in the way. */
export function nextLine(code: string, solution: string, lang: LabLang): NextLine | null {
  const lines = code.split('\n');
  const list = hunks(code, solution, lang);
  for (const hunk of list) {
    const at = hunk.lines.findIndex((line) => !trivial(line));
    if (at < 0) continue;
    const old = lines.slice(hunk.start, hunk.end);
    // The new line takes the place of placeholder comments and of one learner line; other learner lines stay.
    const own = old.findIndex((line) => !trivial(line));
    lines.splice(hunk.start, own < 0 ? old.length : own + 1, ...hunk.lines.slice(0, at + 1));
    return { code: lines.join('\n'), line: hunk.start + at + 1, text: hunk.lines[at], removed: false };
  }
  for (const hunk of list) {
    const at = lines.slice(hunk.start, hunk.end).findIndex((line) => !trivial(line));
    if (at < 0) continue;
    const [text] = lines.splice(hunk.start + at, 1);
    return { code: lines.join('\n'), line: hunk.start + at + 1, text, removed: true };
  }
  return null;
}
