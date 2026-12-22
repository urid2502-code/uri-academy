import type { SqlJsStatic } from 'sql.js';
import { diagnose } from './diagnose';
import { completeFrom, hunks } from './guided';
import { javaEdits, reviewJava, type Java } from './java';
import { javascriptEdits, runJavascript } from './javascript';
import { reviewJavascript } from './review';
import type { Python } from './python';
import { runSql, sqlEdits, sqlReview } from './sql';
import type { AgentEvent, Edit, Finding, LabInput, RepairResult, RunReport } from './types';
import { applyEdit, lineAt } from './util';

export interface Runtimes {
  python: () => Promise<Python>;
  sql: () => Promise<SqlJsStatic>;
  java: () => Promise<Java>;
}

/** Search limits: up to three combined edits, following the few best partial fixes at each depth. */
const MAX_DEPTH = 3;
const BEAM = 4;
const BUDGET_MS = 20_000;
/** With a checked solution at hand, a long search only delays the answer. */
const GUIDED_BUDGET_MS = 6_000;
const COMPLETE_MS = 20_000;
/** Java versions are compiled together, because each compilation takes seconds. */
const JAVA_BATCH = 16;

interface Candidate {
  code: string;
  edits: Edit[];
  sources: string[];
  report: RunReport;
}

export class Engine {
  private runtimes: Runtimes;

  constructor(runtimes: Runtimes) {
    this.runtimes = runtimes;
  }

  async run(input: LabInput, quick = false): Promise<RunReport> {
    if (input.lang === 'python') return (await this.runtimes.python()).run(input.code, input.tests, quick);
    if (input.lang === 'sql') return runSql(await this.runtimes.sql(), input.code, input.tests, input.setup);
    if (input.lang === 'java') return (await this.runtimes.java()).run(input.code, input.tests);
    return runJavascript(input.code, input.tests, quick);
  }

  /** Reports for several versions of the code; null where a version could not run at all. */
  private async runMany(input: LabInput, codes: string[]): Promise<(RunReport | null)[]> {
    if (input.lang === 'java') return (await (await this.runtimes.java()).runAll(codes, input.tests, true)).map((item) => item.report);
    return Promise.all(codes.map((code) => this.run({ ...input, code }, true).catch(() => null)));
  }

  private async edits(input: LabInput, report: RunReport): Promise<Edit[]> {
    if (input.lang === 'python') return (await this.runtimes.python()).edits(input.code, report);
    if (input.lang === 'sql') return sqlEdits(await this.runtimes.sql(), input.code, report, input.setup);
    if (input.lang === 'java') return javaEdits(input.code, (await (await this.runtimes.java()).runAll([input.code], [], true))[0].errors);
    return javascriptEdits(input.code, report);
  }

  async review(input: LabInput): Promise<Finding[]> {
    try {
      if (input.lang === 'python') return (await this.runtimes.python()).review(input.code);
      if (input.lang === 'java') return reviewJava(input.code);
      return input.lang === 'sql' ? sqlReview(input.code) : reviewJavascript(input.code);
    } catch {
      // Unparseable code: the debugger has already reported it.
      return [];
    }
  }

  /**
   * Generate-and-validate repair: propose small edits, run the tests on each, keep only what the tests confirm.
   * There is no language model here, so it works with no network and never claims an unverified fix.
   */
  async repair(input: LabInput, emit: (event: AgentEvent) => void): Promise<RepairResult> {
    const base = await this.run(input);
    const total = input.tests.length;
    const result = (status: RepairResult['status'], best: Candidate, tried: number): RepairResult => ({
      status, code: best.code, tried, before: base.passed, after: best.report.passed, total,
      edits: best.edits.map((edit, i) => describe(best.sources[i], edit)),
    });
    const origin: Candidate = { code: input.code, edits: [], sources: [], report: base };

    emit({ agent: 'tester', text: base.error ? `הקוד לא רץ: ${base.error.message}` : total ? `${base.passed} מתוך ${total} בדיקות עברו.` : 'הקוד רץ. אין בדיקות להשוות אליהן.' });
    if (!base.error && total === base.passed) {
      return result(total ? 'already-passing' : 'no-tests', origin, 0);
    }
    emit({ agent: 'debugger', text: diagnose(input.lang, base) });
    emit({ agent: 'fixer', text: 'מייצר תיקונים קטנים ובודק כל אחד מהם מול הבדיקות…' });

    const found = await this.search(input, base, input.solution ? GUIDED_BUDGET_MS : BUDGET_MS, emit);
    if (found.fixed || !input.solution) return result(found.fixed ? 'fixed' : found.best.edits.length ? 'improved' : 'not-found', found.best, found.tried);

    emit({ agent: 'fixer', text: 'תיקון קטן לא מספיק. משלים מהפתרון הבדוק של התרגיל רק את מה שחסר בקוד שלך…' });
    const { code, tried, report } = await completeFrom(input, input.solution, (version) => this.run({ ...input, code: version }), COMPLETE_MS);
    return {
      status: !report.error && report.passed === total ? 'fixed' : 'not-found',
      code, tried: found.tried + tried, before: base.passed, after: report.passed, total, guided: true,
      edits: hunks(input.code, code, input.lang).map((hunk) => ({ line: hunk.start + 1, before: input.code.split('\n').slice(hunk.start, hunk.end).join('\n'), after: hunk.lines.join('\n'), why: hunk.end > hunk.start ? 'החלק הזה מחליף את הקוד הקיים' : 'החלק הזה היה חסר' })),
    };
  }

  /** Beam search over small edits. */
  private async search(input: LabInput, base: RunReport, budget: number, emit: (event: AgentEvent) => void): Promise<{ best: Candidate; tried: number; fixed: boolean }> {
    const started = Date.now();
    const total = input.tests.length;
    const origin: Candidate = { code: input.code, edits: [], sources: [], report: base };
    const score = (report: RunReport) => report.passed * 10 + (report.error ? 0 : 5);
    const seen = new Set([input.code]);
    const batch = input.lang === 'java' ? JAVA_BATCH : 1;
    let beam = [origin];
    let best = origin;
    let tried = 0;
    let reported = started;
    for (let depth = 1; depth <= MAX_DEPTH; depth++) {
      const next: Candidate[] = [];
      for (const parent of beam) {
        const fresh: { code: string; edit: Edit }[] = [];
        for (const edit of await this.edits({ ...input, code: parent.code }, parent.report)) {
          const code = applyEdit(parent.code, edit);
          if (!seen.has(code)) fresh.push({ code, edit });
          seen.add(code);
        }
        for (let at = 0; at < fresh.length; at += batch) {
          if (Date.now() - started > budget) return { best, tried, fixed: false };
          const group = fresh.slice(at, at + batch);
          tried += group.length;
          const reports = await this.runMany(input, group.map((item) => item.code));
          for (const [i, { code, edit }] of group.entries()) {
            const report = reports[i];
            if (!report) continue;
            const candidate: Candidate = { code, edits: [...parent.edits, edit], sources: [...parent.sources, parent.code], report };
            if (!report.error && report.passed === total) {
              // Quick runs skip the plain run, so confirm the winner under the normal rules.
              const full = await this.run({ ...input, code });
              if (!full.error && full.passed === total) return { best: { ...candidate, report: full }, tried, fixed: true };
            }
            if (score(report) > score(best.report)) best = candidate;
            if (score(report) >= score(parent.report)) next.push(candidate);
          }
          if (Date.now() - reported > 1500) {
            reported = Date.now();
            emit({ agent: 'fixer', text: `נבדקו ${tried} גרסאות. הכי טוב עד עכשיו: ${best.report.passed}/${total}.` });
          }
        }
      }
      beam = next.sort((a, b) => score(b.report) - score(a.report)).slice(0, BEAM);
      if (!beam.length) break;
    }
    return { best, tried, fixed: false };
  }
}

/** Shows only the lines an edit really changed. */
function describe(source: string, edit: Edit): RepairResult['edits'][number] {
  const after = applyEdit(source, edit).split('\n');
  const before = source.split('\n');
  let head = 0;
  while (head < before.length && head < after.length && before[head] === after[head]) head++;
  let tail = 0;
  while (tail < before.length - head && tail < after.length - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  return {
    line: edit.end - edit.start === source.length ? head + 1 : Math.max(head + 1, lineAt(source, edit.start)),
    before: before.slice(head, before.length - tail).join('\n'),
    after: after.slice(head, after.length - tail).join('\n'),
    why: edit.why,
  };
}
