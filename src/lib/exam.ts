import { getTrack, type TrackId } from '../content';
import { EXAM_PASS, EXAM_QUESTIONS, examTasks } from '../content/exams';
import type { ExamAttempt, ExamResult } from './progress-context';

const MINUTES_PER_QUESTION = 1.25;
const MINUTES_PER_TASK = 15;

export const questionPool = (track: TrackId) =>
  getTrack(track).lessons.flatMap(({ key, lesson }) => lesson.quiz.map((question, index) => ({ key, index, question, lesson })));

export const examQuestionCount = (track: TrackId) => Math.min(EXAM_QUESTIONS, questionPool(track).length);
export const examMinutes = (track: TrackId) => Math.round(examQuestionCount(track) * MINUTES_PER_QUESTION + examTasks[track].length * MINUTES_PER_TASK);

function shuffle<T>(items: T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function createAttempt(track: TrackId): ExamAttempt {
  const questions = shuffle(questionPool(track))
    .slice(0, examQuestionCount(track))
    .map(({ key, index, question }) => ({ key, index, order: shuffle(question.options.map((_, i) => i)) }));
  return {
    startedAt: Date.now(),
    questions,
    answers: questions.map(() => null),
    code: Object.fromEntries(examTasks[track].map((task) => [task.id, task.lab.starter])),
  };
}

/** Joins a saved attempt with the current content; null when the content has changed since it started. */
export function resolveAttempt(track: TrackId, attempt: ExamAttempt) {
  const pool = new Map(questionPool(track).map((item) => [`${item.key}:${item.index}`, item]));
  const items = attempt.questions.map(({ key, index, order }) => {
    const found = pool.get(`${key}:${index}`);
    return found && found.question.options.length === order.length ? { ...found, order } : null;
  });
  return items.every((item) => item !== null) ? items : null;
}

export function gradeAttempt(track: TrackId, attempt: ExamAttempt, failedTasks: string[]): ExamResult {
  const items = resolveAttempt(track, attempt) ?? [];
  const wrong = items.flatMap((item, i) => {
    const answer = attempt.answers[i];
    const chosen = answer === null ? null : item.order[answer];
    return chosen === item.question.answer ? [] : [{ key: item.key, index: item.index, chosen }];
  });
  const total = items.length;
  const score = total - wrong.length;
  const tasksTotal = examTasks[track].length;
  return {
    at: new Date().toISOString(),
    score, total, tasksTotal, failedTasks, wrong,
    tasksPassed: tasksTotal - failedTasks.length,
    passed: total > 0 && score / total >= EXAM_PASS && failedTasks.length === 0,
  };
}
