export type LabLang = 'javascript' | 'python' | 'sql' | 'java';

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * JavaScript / Python / Java: `expr` is evaluated after the learner's code and compared with `expect`.
 * SQL: without `expr` the rows of the learner's last query are compared; with `expr`, that query runs afterwards.
 */
export interface LabTest {
  name: string;
  expr?: string;
  expect: Json;
  /** Extra SQL that runs after the lab setup, before the learner's code. */
  setup?: string;
}

export interface Lab {
  lang: LabLang;
  /** What to do, in Hebrew (inline markdown). */
  task: string;
  starter: string;
  solution: string;
  tests: LabTest[];
  hints?: string[];
  /** SQL only: schema and rows. */
  setup?: string;
}

export interface TestResult {
  name: string;
  passed: boolean;
  expected: string;
  actual?: string;
  error?: string;
}

export interface RunError {
  kind: string;
  message: string;
  line?: number;
}

export interface RunReport {
  /** A failure of the program itself, before any test. */
  error?: RunError;
  output: string;
  tests: TestResult[];
  passed: number;
  /** SQL result grid of the learner's last query. */
  table?: { columns: string[]; rows: (string | number | null)[][] };
}

export interface LabInput {
  lang: LabLang;
  code: string;
  tests: LabTest[];
  setup?: string;
  /** A checked solution of the exercise. The agents fall back to it, so a lab always ends with a correct answer. */
  solution?: string;
}

/** One text replacement in the learner's code. Offsets are UTF-16 indexes. */
export interface Edit {
  start: number;
  end: number;
  text: string;
  why: string;
}

export interface Finding {
  line?: number;
  title: string;
  detail: string;
}

export interface RepairResult {
  status: 'already-passing' | 'fixed' | 'improved' | 'not-found' | 'no-tests';
  code: string;
  edits: { line: number; before: string; after: string; why: string }[];
  tried: number;
  before: number;
  after: number;
  total: number;
  /** Parts were taken from the checked solution of the exercise. */
  guided?: boolean;
}

export type AgentEvent = { agent: 'tester' | 'debugger' | 'fixer' | 'reviewer'; text: string };
