import type { LabLang, RunReport } from './types';

const RULES: [RegExp, string][] = [
  [/StepLimit|יותר מדי צעדים/, 'הלולאה לא נעצרת. בדוק שהתנאי משתנה בכל סיבוב, ושהמונה מתקדם לכיוון הנכון.'],
  [/לא הסתיים בזמן/, 'הקוד מחכה ל-Promise שלא נפתר. בדוק שכל מסלול קורא ל-resolve או ל-reject.'],
  [/Maximum call stack|RecursionError|recursion depth/, 'רקורסיה בלי עצירה. בדוק את תנאי הבסיס, ושכל קריאה מקטינה את הבעיה.'],
  [/IndentationError|unexpected indent|unindent/, 'ההזחה לא עקבית. ב-Python ההזחה קובעת מה שייך לבלוק: 4 רווחים לכל רמה.'],
  [/expected ':'/, 'חסרות נקודתיים בסוף שורת `if`, `for`, `def` או `while`.'],
  [/was never closed|Unexpected token|Unexpected end|SyntaxError|syntax error/i, 'שגיאת תחביר: המחשב לא הצליח לקרוא את הקוד. חפש סוגר, פסיק או מרכאות חסרים בשורה המסומנת או בשורה שלפניה.'],
  [/is not defined|name '\w+' is not/, 'נעשה שימוש בשם שלא הוגדר. בדוק איות, אותיות גדולות וקטנות, והאם המשתנה נוצר לפני השימוש.'],
  [/of undefined|of null|NoneType/, 'ניגשת לשדה של ערך ריק. בדוק מה קורה כשהחיפוש לא מוצא תוצאה או כשחסר `return`.'],
  [/is not a function|not callable|has no attribute/, 'הפעולה לא קיימת על הערך הזה. בדוק את שם המתודה ואת סוג הערך.'],
  [/IndexError|out of range/, 'גישה מעבר לסוף הרשימה. האינדקס האחרון הוא האורך פחות 1.'],
  [/KeyError/, 'המפתח לא קיים במילון. `dict.get(key, default)` מחזיר ברירת מחדל במקום שגיאה.'],
  [/constant variable|read-only/, 'ניסית לשנות משתנה שהוגדר עם `const`.'],
  [/unsupported operand|can only concatenate|TypeError/, 'סוגי הערכים לא מתאימים לפעולה. בדוק אם מספר הגיע כטקסט.'],
  [/ZeroDivision/, 'חלוקה באפס. טפל בקלט ריק לפני החישוב.'],
  [/no such column/, 'העמודה לא קיימת. בדוק איות ואת הטבלה שממנה היא מגיעה.'],
  [/no such table/, 'הטבלה לא קיימת. השווה לרשימת הטבלאות בתרגיל.'],
  [/ambiguous column/, 'העמודה קיימת בשתי טבלאות. כתוב את שם הטבלה לפניה.'],
  [/misuse of aggregate/, 'פונקציית צבירה לא יכולה להופיע ב-WHERE. סנן אחרי הצבירה עם HAVING.'],
];

export function explainError(text: string): string | undefined {
  return RULES.find(([re]) => re.test(text))?.[1];
}

/** Turns a failing run into one actionable Hebrew sentence. */
export function diagnose(lang: LabLang, report: RunReport): string {
  if (report.error) {
    const where = report.error.line ? `שורה ${report.error.line}: ` : '';
    return where + (explainError(`${report.error.kind}: ${report.error.message}`) ?? report.error.message);
  }
  const failed = report.tests.filter((t) => !t.passed);
  const first = failed[0];
  if (!first) return 'לא נמצאה תקלה.';
  if (first.error) return `"${first.name}": ${explainError(first.error) ?? first.error}`;
  const actual = first.actual ?? '';
  if (/^(undefined|None)$/.test(actual)) return `"${first.name}": הפונקציה לא החזירה ערך. חסר \`return\`, או שיש מסלול בלי \`return\`.`;
  if (actual.startsWith('Promise')) return `"${first.name}": חזר Promise ולא תוצאה. חסר \`await\`.`;
  if (lang === 'sql') return `"${first.name}": השאילתה רצה אבל השורות שונות מהצפוי. בדוק JOIN, סינון, סדר ומספר העמודות.`;
  const a = Number(actual);
  const b = Number(first.expected);
  if (actual !== '' && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) === 1) return `"${first.name}": התוצאה שגויה בדיוק באחד. חשד לטעות גבול: \`<\` מול \`<=\`, או אינדקס התחלה.`;
  return `"${first.name}": ציפינו ל-${first.expected} וקיבלנו ${actual}.${report.passed ? ` ${report.passed} בדיקות אחרות עוברות, ולכן כנראה מדובר במקרה קצה.` : ''}`;
}
