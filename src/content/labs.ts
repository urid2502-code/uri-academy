import type { Lab } from '../lab/types';
import { academyLessons } from './index';
import { examTasks } from './exams';

/** Every runnable exercise, used by the lab page and by scripts/check-labs.mjs. */
export const lessonLabs = academyLessons.flatMap(({ module, lesson, key }) => (lesson.lab ? [{ id: key, module, lesson, lab: lesson.lab }] : []));

export const allLabs: { id: string; lab: Lab }[] = [
  ...lessonLabs.map(({ id, lab }) => ({ id, lab })),
  ...Object.entries(examTasks).flatMap(([track, tasks]) => tasks.map((task) => ({ id: `exam:${track}:${task.id}`, lab: task.lab }))),
];
