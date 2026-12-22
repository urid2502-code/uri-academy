import { lab } from './client';
import type { AgentEvent, LabInput, RepairResult, RunReport } from './types';

/**
 * Optional helper: a language model served by Ollama on the same computer.
 * The address is fixed to localhost on purpose, so the learner's code never leaves the machine.
 */
const OLLAMA = 'http://localhost:11434';
const ATTEMPTS = 3;

export async function listModels(): Promise<string[]> {
  const response = await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`Ollama החזיר ${response.status}`);
  const data = (await response.json()) as { models?: { name: string }[] };
  return (data.models ?? []).map((m) => m.name);
}

function describe(report: RunReport): string {
  if (report.error) return `The program fails: ${report.error.kind}: ${report.error.message}`;
  return report.tests
    .filter((t) => !t.passed)
    .map((t) => `- ${t.name}: expected ${t.expected}, got ${t.error ?? t.actual}`)
    .join('\n');
}

const extractCode = (text: string) => (/```[\w-]*\n([\s\S]*?)```/.exec(text)?.[1] ?? text).trimEnd();

/** Ask, run the tests, feed the failures back. Only the tests decide whether the answer is accepted. */
export async function repairWithModel(input: LabInput, task: string, model: string, emit: (event: AgentEvent) => void): Promise<RepairResult> {
  const total = input.tests.length;
  const base = await lab.run(input);
  let report = base;
  let code = input.code;
  let best = { code: input.code, passed: base.passed };
  if (!base.error && base.passed === total) {
    return { status: total ? 'already-passing' : 'no-tests', code, edits: [], tried: 0, before: base.passed, after: base.passed, total };
  }
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    emit({ agent: 'fixer', text: `${model}: ניסיון ${attempt} מתוך ${ATTEMPTS}. במחשב נייד זה יכול לקחת דקה או יותר.` });
    const prompt = [
      `Fix this ${input.lang} code. Change as little as possible and keep the function names.`,
      task && `Task (Hebrew): ${task}`,
      input.setup && `Database schema:\n${input.setup}`,
      `Code:\n\`\`\`${input.lang}\n${code}\n\`\`\``,
      `Problems:\n${describe(report)}`,
      'Reply with the complete corrected code in one code block and nothing else.',
    ].filter(Boolean).join('\n\n');
    const response = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, options: { temperature: 0.2 }, messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(300_000),
    });
    if (!response.ok) throw new Error(`Ollama החזיר ${response.status}`);
    code = extractCode(((await response.json()) as { message: { content: string } }).message.content);
    report = await lab.run({ ...input, code });
    emit({ agent: 'tester', text: report.error ? `ההצעה לא רצה: ${report.error.message}` : `ההצעה עוברת ${report.passed} מתוך ${total} בדיקות.` });
    const passed = !report.error && report.passed === total;
    if (passed || (!report.error && report.passed > best.passed)) best = { code, passed: report.passed };
    if (passed) return finish('fixed', attempt);
  }
  return finish(best.code === input.code ? 'not-found' : 'improved', ATTEMPTS);

  function finish(status: RepairResult['status'], tried: number): RepairResult {
    const edits = best.code === input.code ? [] : [{ line: 1, before: input.code, after: best.code, why: `הצעה של ${model}` }];
    return { status, code: best.code, edits, tried, before: base.passed, after: best.passed, total };
  }
}
