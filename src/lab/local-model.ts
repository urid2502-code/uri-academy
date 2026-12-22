import { lab } from './client';
import { hunks } from './guided';
import type { AgentEvent, LabInput, RepairResult, RunReport } from './types';

/**
 * A language model proposes, the tests decide. The model runs on the device (phone-model.ts)
 * or in Ollama on the same computer; the learner's code goes nowhere else.
 */
export interface Provider {
  name: string;
  attempts: number;
  ask(prompt: string, signal: AbortSignal, onText: (text: string) => void): Promise<string>;
}

// Fixed to localhost on purpose, so the learner's code never leaves the machine.
const OLLAMA = 'http://localhost:11434';

export async function listModels(): Promise<string[]> {
  const response = await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`Ollama החזיר ${response.status}`);
  const data = (await response.json()) as { models?: { name: string }[] };
  return (data.models ?? []).map((m) => m.name);
}

export const ollama = (model: string): Provider => ({
  name: model,
  attempts: 3,
  async ask(prompt, signal) {
    const response = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, options: { temperature: 0.2 }, messages: [{ role: 'user', content: prompt }] }),
      signal,
    });
    if (!response.ok) throw new Error(`Ollama החזיר ${response.status}`);
    return ((await response.json()) as { message: { content: string } }).message.content;
  },
});

const extractCode = (text: string) => (/```[\w-]*\n([\s\S]*?)(?:```|$)/.exec(text)?.[1] ?? text).trimEnd();

/** Small models handle short English far better than Hebrew, so the tests carry the task. */
function promptFor(input: LabInput, code: string, report: RunReport): string {
  const failing = report.error
    ? [`It fails: ${report.error.kind}: ${report.error.message}${report.error.line ? ` (line ${report.error.line})` : ''}`]
    : report.tests.flatMap((t, i) => (t.passed ? [] : [`- ${input.tests[i].expr ?? 'the query result'} should be ${JSON.stringify(input.tests[i].expect)} but is ${t.error ?? t.actual}`]));
  const required = input.tests.map((t) => `- ${t.expr ?? 'the query result'} == ${JSON.stringify(t.expect)}`);
  return [
    `Fix and complete this ${input.lang} code. Keep the names.`,
    input.setup && `Database:\n${input.setup.slice(0, 1500)}`,
    `\`\`\`${input.lang}\n${code}\n\`\`\``,
    required.length > 0 && `It must satisfy:\n${required.join('\n')}`,
    failing.length > 0 && `Now:\n${failing.join('\n')}`,
    'Reply only with the complete corrected code in one code block.',
  ].filter(Boolean).join('\n\n');
}

export async function repairWithModel(input: LabInput, provider: Provider, signal: AbortSignal, emit: (event: AgentEvent) => void): Promise<RepairResult> {
  const total = input.tests.length;
  const base = await lab.run(input);
  let report = base;
  let code = input.code;
  let best = { code: input.code, passed: base.error ? -1 : base.passed };
  const finish = (status: RepairResult['status'], tried: number): RepairResult => ({
    status, code: best.code, tried, before: base.passed, after: Math.max(0, best.passed), total,
    edits: hunks(input.code, best.code, input.lang).map((hunk) => ({
      line: hunk.start + 1, before: input.code.split('\n').slice(hunk.start, hunk.end).join('\n'), after: hunk.lines.join('\n'), why: `הצעה של ${provider.name}`,
    })),
  });
  if (!base.error && total && base.passed === total) return finish('already-passing', 0);
  for (let attempt = 1; attempt <= provider.attempts; attempt++) {
    const label = `${provider.name}, ניסיון ${attempt} מתוך ${provider.attempts}`;
    emit({ agent: 'fixer', text: `${label}: קורא את הקוד…` });
    let shown = 0;
    const answer = await provider.ask(promptFor(input, code, report), signal, (text) => {
      if (Date.now() - shown < 400) return;
      shown = Date.now();
      emit({ agent: 'fixer', text: `${label}: כותב, ${text.split('\n').length} שורות עד עכשיו…` });
    });
    signal.throwIfAborted();
    const next = extractCode(answer);
    if (!next || next === code) break;
    code = next;
    report = await lab.run({ ...input, code }).catch((error: Error): RunReport => ({ error: { kind: 'Error', message: error.message }, output: '', tests: [], passed: 0 }));
    emit({ agent: 'tester', text: report.error ? `ההצעה לא רצה: ${report.error.message}` : total ? `ההצעה עוברת ${report.passed} מתוך ${total} בדיקות.` : 'ההצעה רצה בלי שגיאה.' });
    if (!report.error && report.passed > best.passed) best = { code, passed: report.passed };
    if (!report.error && report.passed === total) return finish(total ? 'fixed' : 'no-tests', attempt);
  }
  return finish(best.code === input.code ? 'not-found' : 'improved', provider.attempts);
}
