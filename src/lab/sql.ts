import type { Database, SqlJsStatic } from 'sql.js';
import type { Edit, Finding, Json, LabTest, RunError, RunReport, TestResult } from './types';
import { closest, renameEdit, same } from './util';

const cell = (value: unknown) => (value instanceof Uint8Array ? '[BLOB]' : (value as string | number | null));

function toError(error: unknown): RunError {
  return { kind: 'SQLError', message: error instanceof Error ? error.message : String(error) };
}

function lastTable(db: Database, sql: string): RunReport['table'] {
  const result = db.exec(sql).at(-1);
  return result && { columns: result.columns, rows: result.values.map((row) => row.map(cell)) };
}

/** Each run gets a new in-memory database, so nothing leaks between attempts. */
export function runSql(SQL: SqlJsStatic, code: string, tests: LabTest[], setup = ''): RunReport {
  const open = (extra = '') => {
    const db = new SQL.Database();
    db.exec(`PRAGMA foreign_keys = ON;${setup};${extra}`);
    return db;
  };
  let table: RunReport['table'];
  let error: RunError | undefined;
  const db = open();
  try {
    table = lastTable(db, code);
  } catch (e) {
    error = toError(e);
  } finally {
    db.close();
  }
  const results: TestResult[] = tests.map((test) => {
    const base = { name: test.name, expected: JSON.stringify(test.expect) };
    if (error) return { ...base, passed: false, error: error.message };
    const testDb = open(test.setup);
    try {
      let rows = lastTable(testDb, code)?.rows ?? [];
      if (test.expr) rows = lastTable(testDb, test.expr)?.rows ?? [];
      return { ...base, passed: same(rows as Json, test.expect), actual: JSON.stringify(rows) };
    } catch (e) {
      return { ...base, passed: false, error: toError(e).message };
    } finally {
      testDb.close();
    }
  });
  return { error, output: '', table, tests: results, passed: results.filter((r) => r.passed).length };
}

const KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'HAVING', 'LIMIT', 'JOIN', 'LEFT', 'INNER', 'DISTINCT', 'COUNT', 'INSERT', 'UPDATE', 'DELETE', 'VALUES', 'OVER', 'PARTITION', 'BETWEEN', 'WITH', 'COALESCE', 'SUM', 'AVG', 'MAX', 'MIN'];
const SWAPS: [RegExp, string[], string][] = [
  [/(?:=|IS)\s*NULL\b/gi, ['IS NULL'], 'השוואה ל-NULL לא מחזירה אמת; כותבים `IS NULL`'],
  [/(?:!=|<>)\s*NULL\b/gi, ['IS NOT NULL'], 'השוואה ל-NULL לא מחזירה אמת; כותבים `IS NOT NULL`'],
  [/\bIS\s+NOT\s+NULL\b/gi, ['IS NULL'], 'התנאי על NULL הפוך'],
  [/(?<!LEFT\s)(?<!LEFT\s{2})(?:\bINNER\s+)?\bJOIN\b/gi, ['LEFT JOIN'], '`JOIN` רגיל משמיט שורות בלי התאמה; `LEFT JOIN` שומר אותן'],
  [/\bLEFT\s+JOIN\b/gi, ['JOIN'], '`LEFT JOIN` מוסיף שורות בלי התאמה; כאן צריך `JOIN`'],
  [/\bWHERE\b/gi, ['HAVING'], 'סינון של תוצאת צבירה נעשה ב-`HAVING`'],
  [/\bHAVING\b/gi, ['WHERE'], 'סינון של שורות לפני הצבירה נעשה ב-`WHERE`'],
  [/\bAND\b/gi, ['OR'], 'צריך `OR` במקום `AND`'],
  [/\bOR\b/gi, ['AND'], 'צריך `AND` במקום `OR`'],
  [/\bDESC\b/gi, ['ASC'], 'כיוון המיון הפוך'],
  [/\bASC\b/gi, ['DESC'], 'כיוון המיון הפוך'],
  [/\bSELECT\b(?!\s+DISTINCT)/gi, ['SELECT DISTINCT'], 'יש שורות כפולות; `DISTINCT` מסיר אותן'],
  [/\bCOUNT\s*\(\s*(?!DISTINCT)([^()]+?)\s*\)/gi, ['COUNT(*)', 'COUNT(DISTINCT $1)', 'SUM($1)'], 'פונקציית הצבירה סופרת את הדבר הלא נכון'],
  [/\b(SUM|AVG|MIN|MAX)(?=\s*\()/gi, ['SUM', 'AVG', 'MIN', 'MAX', 'COUNT'], 'פונקציית הצבירה לא מתאימה לשאלה'],
  [/\b(ROW_NUMBER|RANK|DENSE_RANK)(?=\s*\()/gi, ['ROW_NUMBER', 'RANK', 'DENSE_RANK'], 'פונקציית הדירוג מטפלת אחרת בתיקו'],
  [/\bUNION\b(?!\s+ALL)/gi, ['UNION ALL'], '`UNION` מסיר כפילויות; `UNION ALL` שומר אותן'],
  [/\bUNION\s+ALL\b/gi, ['UNION'], '`UNION ALL` שומר כפילויות; כאן צריך `UNION`'],
  [/<=/g, ['<', '>='], 'גבול ההשוואה שגוי'],
  [/>=/g, ['>', '<='], 'גבול ההשוואה שגוי'],
  [/<(?![=>])/g, ['<=', '>'], 'גבול ההשוואה שגוי'],
  [/(?<!<)>(?!=)/g, ['>=', '<'], 'גבול ההשוואה שגוי'],
  [/\b\d+\b/g, ['+1', '-1'], 'המספר זז באחד'],
];

/** Blanks comments and strings, so keywords inside them are never edited. */
const mask = (code: string) => code.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'/g, (m) => ' '.repeat(m.length));

export function sqlEdits(SQL: SqlJsStatic, code: string, report: RunReport, setup = ''): Edit[] {
  const edits: Edit[] = [];
  const masked = mask(code);
  const message = report.error?.message ?? '';
  const missing = /no such (?:column|table|function): "?(?:\w+\.)?(\w+)/.exec(message)?.[1];
  if (missing) {
    const db = new SQL.Database();
    db.exec(setup);
    const tables = (db.exec("SELECT name FROM sqlite_master WHERE type = 'table'")[0]?.values ?? []).map(([name]) => String(name));
    const columns = tables.flatMap((name) => (db.exec(`PRAGMA table_info("${name}")`)[0]?.values ?? []).map((row) => String(row[1])));
    db.close();
    for (const to of closest(missing, [...tables, ...columns, ...KEYWORDS])) edits.push(renameEdit(code, missing, to, `אין שם כזה במסד: \`${missing}\`. הכוונה הייתה ל-\`${to}\``));
  }
  if (report.error) {
    for (const word of new Set(masked.match(/\b[A-Za-z]{3,}\b/g) ?? [])) {
      if (KEYWORDS.includes(word.toUpperCase())) continue;
      for (const to of closest(word.toUpperCase(), KEYWORDS, 1)) edits.push(renameEdit(code, word, to, `שגיאת כתיב במילת מפתח: \`${to}\``));
    }
    for (const m of masked.matchAll(/,\s*(?=(?:FROM|WHERE|GROUP|ORDER|\))\b|\))/gi)) edits.push({ start: m.index, end: m.index + 1, text: '', why: 'פסיק מיותר לפני החלק הבא של השאילתה' });
    const end = code.replace(/[\s;]+$/, '').length;
    edits.push({ start: end, end, text: ')', why: 'חסר סוגר בסוף השאילתה' });
    for (const m of masked.matchAll(/\b(GROUP|ORDER|PARTITION)\s+(?!BY\b)/gi)) edits.push({ start: m.index, end: m.index + m[0].length, text: `${m[1]} BY `, why: `חסר \`BY\` אחרי \`${m[1]}\`` });
    for (const m of masked.matchAll(/([\w)])(\s+)(?=[\w.]+(?:\s*,|\s+FROM\b))/gi)) edits.push({ start: m.index + 1, end: m.index + 1, text: ',', why: 'חסר פסיק בין העמודות' });
  }
  const recursive = /\bRECURSIVE\b/i.test(masked);
  for (const [re, options, why] of SWAPS) {
    // Changing the stop condition of a recursive query can make it endless, and SQLite cannot be interrupted here.
    if (recursive && /^(?:<|>|\(\?<!<\)>|\\bUNION|\\bWHERE|\\b(?:AND|OR)|\\b\\d)/.test(re.source)) continue;
    for (const m of masked.matchAll(re)) {
      for (const option of options) {
        const text = /^[+-]1$/.test(option) ? String(Number(m[0]) + Number(option)) : option.replace('$1', m[1] ?? '');
        if (text.toUpperCase() !== m[0].toUpperCase()) edits.push({ start: m.index, end: m.index + m[0].length, text, why: `${why} (\`${text}\`)` });
      }
    }
  }
  for (const m of masked.matchAll(/\bORDER\s+BY\s+[\w.()*]+\b(?!\s*(?:DESC|ASC)\b)(?![\w.(])/gi)) {
    const at = m.index + m[0].length;
    edits.push({ start: at, end: at, text: ' DESC', why: 'המיון צריך להיות מהגדול לקטן' });
  }
  return edits;
}

export function sqlReview(code: string): Finding[] {
  const masked = mask(code);
  const lineOf = (index: number) => masked.slice(0, index).split('\n').length;
  const rules: [RegExp, string, string][] = [
    [/SELECT\s+\*/i, 'SELECT *', 'ציין עמודות בשמן: פחות נתונים עוברים, ושינוי בטבלה לא ישבור את הקוד.'],
    [/\b(?:UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b(?![\s\S]*\bWHERE\b)/i, 'שינוי בלי WHERE', 'הפקודה משנה את כל השורות בטבלה.'],
    [/\bLIMIT\b(?![\s\S]*\bORDER\s+BY\b)(?<!ORDER\s+BY[\s\S]*)/i, 'LIMIT בלי ORDER BY', 'בלי מיון אין הבטחה אילו שורות יחזרו.'],
    [/\bNOT\s+IN\s*\(\s*SELECT\b/i, 'NOT IN על תת-שאילתה', 'אם יש NULL אחד בתוצאה הפנימית לא יחזרו שורות. `NOT EXISTS` בטוח יותר.'],
  ];
  return rules.flatMap(([re, title, detail]) => {
    const m = re.exec(masked);
    return m ? [{ line: lineOf(m.index), title, detail }] : [];
  });
}
