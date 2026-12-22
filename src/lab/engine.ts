import type { SqlJsStatic } from 'sql.js';
import { diagnose } from './diagnose';
import { javascriptEdits, runJavascript } from './javascript';
import { reviewJavascript } from './review';
import type { Python } from './python';
import { runSql, sqlEdits, sqlReview } from './sql';
import type { AgentEvent, Edit, Finding, LabInput, RepairResult, RunReport } from './types';
import { applyEdit, lineAt } from './util';

export interface Runtimes {
  python: () => Promise<Python>;
  sql: () => Promise<SqlJsStatic>;
}

/** Search limits: up to three combined edits, following the few best partial fixes at each depth. */
const MAX_DEPTH = 3;
const BEAM = 4;
const BUDGET_MS = 20_000;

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
    return runJavascript(input.code, input.tests, quick);
  }

  private async edits(input: LabInput, report: RunReport): Promise<Edit[]> {
    if (input.lang === 'python') return (await this.runtimes.python()).edits(input.code, report);
    if (input.lang === 'sql') return sqlEdits(await this.runtimes.sql(), input.code, report, input.setup);
    return javascriptEdits(input.code, report);
  }

  async review(input: LabInput): Promise<Finding[]> {
    try {
      if (input.lang === 'python') return (await this.runtimes.python()).review(input.code);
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
    const started = Date.now();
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

    const score = (report: RunReport) => report.passed * 10 + (report.error ? 0 : 5);
    const seen = new Set([input.code]);
    let beam = [origin];
    let best = origin;
    let tried = 0;
    let reported = started;
    for (let depth = 1; depth <= MAX_DEPTH; depth++) {
      const next: Candidate[] = [];
      for (const parent of beam) {
        const parentInput = { ...input, code: parent.code };
        for (const edit of await this.edits(parentInput, parent.report)) {
          const code = applyEdit(parent.code, edit);
          if (seen.has(code)) continue;
          seen.add(code);
          if (Date.now() - started > BUDGET_MS) return result(best === origin ? 'not-found' : 'improved', best, tried);
          tried++;
          let report: RunReport;
          try {
            report = await this.run({ ...input, code }, true);
          } catch {
            continue;
          }
          const candidate: Candidate = { code, edits: [...parent.edits, edit], sources: [...parent.sources, parent.code], report };
          if (!report.error && report.passed === total) {
            // `quick` skips the plain run, so confirm the winner under the normal rules.
            const full = await this.run({ ...input, code });
            if (!full.error && full.passed === total) return result('fixed', { ...candidate, report: full }, tried);
          }
          if (score(report) > score(best.report)) best = candidate;
          if (score(report) >= score(parent.report)) next.push(candidate);
          if (Date.now() - reported > 1500) {
            reported = Date.now();
            emit({ agent: 'fixer', text: `נבדקו ${tried} גרסאות. הכי טוב עד עכשיו: ${best.report.passed}/${total}.` });
          }
        }
      }
      beam = next.sort((a, b) => score(b.report) - score(a.report)).slice(0, BEAM);
      if (!beam.length) break;
    }
    return result(best === origin ? 'not-found' : 'improved', best, tried);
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
