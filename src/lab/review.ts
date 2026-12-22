import { parse } from 'acorn';
import { full } from 'acorn-walk';
import type { Finding } from './types';

export function reviewJavascript(code: string): Finding[] {
  const found: Finding[] = [];
  const ast = parse(code, { ecmaVersion: 'latest', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true, locations: true });
  const isLoop = (type: string) => /^(For|While|DoWhile)/.test(type);
  // oxlint-disable-next-line typescript/no-explicit-any
  full(ast, (raw: any) => {
    const line: number = raw.loc.start.line;
    const add = (title: string, detail: string) => found.push({ line, title, detail });
    if (raw.type === 'VariableDeclaration' && raw.kind === 'var') add('var', 'השתמש ב-`const`, או ב-`let` אם הערך משתנה. ל-`var` אין תחום של בלוק.');
    if (raw.type === 'BinaryExpression' && /^[!=]=$/.test(raw.operator)) add(`השוואה עם ${raw.operator}`, `\`${raw.operator}\` ממיר טיפוסים בשקט. השתמש ב-\`${raw.operator}=\`.`);
    if (raw.type === 'CatchClause' && !raw.body.body.length) add('catch ריק', 'השגיאה נבלעת ואיש לא יידע. טפל בה, רשום אותה או זרוק מחדש.');
    if (/Function/.test(raw.type) && raw.loc.end.line - line > 30) add('פונקציה ארוכה', 'יותר מ-30 שורות. פצל לפעולות קטנות עם שם ברור.');
    if (isLoop(raw.type)) {
      let nested = false;
      let awaits = false;
      full(raw.body, (inner) => {
        if (isLoop(inner.type)) nested = true;
        if (inner.type === 'AwaitExpression') awaits = true;
      });
      if (nested) add('לולאה בתוך לולאה', 'ייתכן שזמן הריצה הוא O(n²). בדוק אם Map או Set חוסכים את המעבר הפנימי.');
      if (awaits) add('await בתוך לולאה', 'הפעולות רצות אחת אחרי השנייה. אם אינן תלויות זו בזו שקול `Promise.all`.');
    }
  });
  return found;
}
