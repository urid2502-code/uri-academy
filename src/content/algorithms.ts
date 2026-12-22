import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'javascript', title: 'main.js' }, ...w });

export const algorithmsModules: Module[] = [
  {
    id: 'algo-basics', number: 1, stage: 1, icon: 'code', tone: 'indigo',
    title: 'Big-O ו-Hash Maps', short: 'יעילות וחיפוש', tagline: 'להעריך עלות של קוד ולהחליף סריקות חוזרות במפה.',
    why: 'רוב שאלות הקוד בראיון מתחילות בפתרון איטי. מי שמסביר למה הוא איטי כבר בחצי הדרך.',
    outcomes: ['לזהות O(1), O(n), O(n log n) ו-O(n²)', 'לפתור בעיות זוגות עם Map', 'לקבץ לפי חתימה', 'להשתמש ב-Stack לבעיות קינון'],
    lessons: [
      lesson({
        id: 'l1', title: 'Big-O ובעיית Two Sum', summary: 'מתחילים מפתרון פשוט, מודדים אותו ומחליפים לולאה פנימית במפה.', minutes: 35, level: 'basic',
        intro: 'אתה מחפש במטוס את מי שיושב ליד חבר שלך. אפשר לשאול כל נוסע על כל נוסע אחר, ואפשר להסתכל פעם אחת ברשימת המושבים. **Big-O** מתאר איך העבודה גדלה כשהמטוס גדל: פי 10 נוסעים הם פי 10 עבודה, או פי 100?',
        steps: [
          ['לספור צעדים', 'לולאה אחת על n איברים היא O(n). לולאה בתוך לולאה היא O(n²): עבור 100,000 איברים אלה עשרה מיליארד צעדים. מתעלמים מקבועים כי מה שמכריע בקלט גדול הוא קצב הגידול.'],
          ['פתרון בסיס', 'ב-Two Sum מחפשים שני מספרים שסכומם `target`. הפתרון הפשוט בודק כל זוג. כתוב אותו קודם: הוא נכון, ואפשר להשוות אליו.'],
          ['Map', 'לכל מספר יודעים בדיוק מה חסר: `target - x`. אם שומרים במפה את מה שכבר ראינו, הבדיקה היא O(1) וכל הפתרון O(n).'],
        ],
        tradeoff: 'המפה עולה O(n) זיכרון. בראיון אמור זאת במפורש: "קניתי זמן בזיכרון". אם הרשימה כבר ממוינת אפשר להסתפק בשני מצביעים, בלי זיכרון נוסף.',
        code: String.raw`
function twoSumSlow(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) return [i, j];
    }
  }
  return null;
}

let steps = 0;
for (let i = 0; i < 1000; i++) for (let j = i + 1; j < 1000; j++) steps++;

console.log(twoSumSlow([4, 9, 1, 7], 8));
console.log('pairs for n=1000:', steps);`,
        notes: 'הפלט הוא `[2, 3]` ו-499500 זוגות. `j` מתחיל מ-`i + 1` כדי לא לחבר איבר לעצמו ולא לבדוק אותו זוג פעמיים. זה חצי מהעבודה, ועדיין O(n²).',
        pitfalls: [
          ['שימוש באותו איבר פעמיים', 'עבור `[3]` ו-6 מתקבל `[0, 0]`.', 'הערך נכנס למפה לפני הבדיקה.', 'בדוק קודם, הוסף אחר כך.'],
          ['O(n²) מוסתר', 'הקוד נראה כמו לולאה אחת אבל איטי.', '`includes` או `indexOf` בתוך לולאה סורקים את כל המערך.', 'השתמש ב-`Set` או ב-`Map`.'],
        ],
        terms: [['Big-O', 'קצב הגידול של העבודה ביחס לגודל הקלט.'], ['Hash Map', 'מבנה ששולף ערך לפי מפתח ב-O(1) בממוצע.'], ['Brute Force', 'פתרון שבודק את כל האפשרויות.'], ['Space Complexity', 'כמה זיכרון נוסף הפתרון דורש.']],
        exercise: 'כתוב `twoSum(nums, target)` ב-O(n) עם `Map`. החזר את שני האינדקסים, הקטן קודם, או `null` אם אין זוג.',
        checks: ['לא משתמש באותו איבר פעמיים', 'עובד עם ערכים כפולים', 'מחזיר null כשאין'],
        hints: ['המפה: ערך → אינדקס.', 'לכל איבר בדוק `seen.has(target - nums[i])`.', 'הוסף למפה רק אחרי הבדיקה.'],
        solution: 'הבדיקה לפני ההוספה מבטיחה שני איברים שונים. האינדקס מהמפה תמיד קטן יותר, כי הוא נוסף קודם.',
        lab: {
          lang: 'javascript',
          starter: 'function twoSum(nums, target) {\n  const seen = new Map();\n  // לכל מספר: האם מה שחסר כבר נמצא במפה?\n  return null;\n}\n\nconsole.log(twoSum([4, 9, 1, 7], 8));',
          solution: 'function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const missing = target - nums[i];\n    if (seen.has(missing)) return [seen.get(missing), i];\n    seen.set(nums[i], i);\n  }\n  return null;\n}',
          tests: [{ name: 'זוג רגיל', expr: 'twoSum([4, 9, 1, 7], 8)', expect: [2, 3] }, { name: 'ערכים כפולים', expr: 'twoSum([3, 3], 6)', expect: [0, 1] }, { name: 'איבר יחיד לא נספר פעמיים', expr: 'twoSum([3], 6)', expect: null }, { name: 'קלט גדול', expr: 'twoSum(Array.from({ length: 50000 }, (_, i) => i), 99997)', expect: [49998, 49999] }],
        },
        quiz: [
          ['מה הסיבוכיות של `includes` בתוך לולאה על אותו מערך?', ['O(n)', 'O(log n)', 'O(n²)'], 2, '`includes` סורק את המערך בכל סיבוב.'],
          ['מה המחיר של פתרון המפה?', ['O(n) זיכרון', 'הוא דורש מיון', 'הוא עובד רק על מספרים חיוביים'], 0, 'במקרה הגרוע כל האיברים נשמרים.'],
          ['למה מתעלמים מקבועים?', ['הם תמיד שווים 1', 'בקלט גדול קצב הגידול מכריע', 'כי אי אפשר למדוד אותם'], 1, 'O(2n) ו-O(n) גדלים באותו קצב.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'קיבוץ לפי חתימה', summary: 'מוצאים ערך שזהה לכל חברי הקבוצה, ומשתמשים בו כמפתח.', minutes: 35, level: 'basic',
        intro: 'בכביסה מזווגים גרביים לפי דוגמה, לא על ידי השוואת כל גרב לכל גרב. הדוגמה היא ה**חתימה**. באלגוריתמים עושים אותו דבר: מחשבים לכל פריט מפתח שזהה רק לפריטים מאותה קבוצה.',
        steps: [
          ['לבחור חתימה', 'שתי מילים הן אנגרמה אם יש להן אותן אותיות. לכן האותיות ממוינות הן חתימה: `listen` ו-`silent` נותנות שתיהן `eilnst`.'],
          ['לקבץ', 'עוברים פעם אחת, מחשבים חתימה ומוסיפים לרשימה שלה במפה.'],
          ['לחשב עלות', 'n מילים באורך k: מיון כל מילה הוא O(k log k), ובסך הכל O(n · k log k). ספירת אותיות במקום מיון נותנת O(n · k).'],
        ],
        tradeoff: 'חתימה חייבת להיות חד-משמעית. אם מחברים מספרים בלי מפריד, `1` ו-`23` נראים כמו `12` ו-`3`. הוסף מפריד שלא יכול להופיע בנתונים.',
        code: String.raw`
const counts = new Map();
for (const letter of 'banana') {
  counts.set(letter, (counts.get(letter) ?? 0) + 1);
}
console.log([...counts]);

const signature = (word) => [...word].sort().join('');
console.log(signature('listen'), signature('silent'));`,
        notes: '`??` נותן ברירת מחדל רק ל-`null` ו-`undefined`. `[...word]` הופך מחרוזת למערך תווים, כי למחרוזת אין `sort`.',
        pitfalls: [
          ['Array כמפתח ב-Map', 'כל פריט מקבל קבוצה משלו.', 'מערכים מושווים לפי זהות ולא לפי תוכן.', 'המר למחרוזת עם `join`.'],
          ['|| במקום ??', 'ערך 0 מוחלף בטעות.', '`||` מחליף כל ערך falsy.', 'השתמש ב-`??` לברירת מחדל.'],
        ],
        terms: [['Signature', 'ערך שזהה לכל הפריטים שצריכים להיות יחד.'], ['Anagram', 'מילה שנוצרת מאותן אותיות בסדר אחר.'], ['Frequency Map', 'מפה שסופרת כמה פעמים כל ערך מופיע.'], ['Nullish Coalescing', 'האופרטור `??`: ברירת מחדל רק כשאין ערך.']],
        exercise: 'כתוב `groupAnagrams(words)` שמחזירה מערך של קבוצות, לפי סדר ההופעה הראשונה. בתוך כל קבוצה שמור על סדר המילים המקורי.',
        checks: ['מילים עם אותן אותיות באותה קבוצה', 'מילה בודדת היא קבוצה של אחת', 'הסדר נשמר'],
        hints: ['Map זוכר את סדר ההכנסה.', 'בסוף: `return [...groups.values()]`.'],
        solution: '`Map` שומר על סדר ההכנסה, ולכן לא צריך למיין את הקבוצות.',
        lab: {
          lang: 'javascript',
          starter: 'function groupAnagrams(words) {\n  const groups = new Map();\n  return [...groups.values()];\n}',
          solution: "function groupAnagrams(words) {\n  const groups = new Map();\n  for (const word of words) {\n    const key = [...word].sort().join('');\n    if (!groups.has(key)) groups.set(key, []);\n    groups.get(key).push(word);\n  }\n  return [...groups.values()];\n}",
          tests: [{ name: 'שתי קבוצות ובודדת', expr: "groupAnagrams(['tea', 'tan', 'eat', 'nat', 'bat'])", expect: [['tea', 'eat'], ['tan', 'nat'], ['bat']] }, { name: 'כמות אותיות שונה', expr: "groupAnagrams(['aab', 'ab'])", expect: [['aab'], ['ab']] }, { name: 'ריק', expr: 'groupAnagrams([])', expect: [] }],
        },
        quiz: [
          ['מה חתימה טובה לאנגרמות?', ['אורך המילה', 'האותיות אחרי מיון', 'האות הראשונה'], 1, 'רק היא זהה אם ורק אם האותיות זהות.'],
          ['למה מערך לא מתאים כמפתח ב-Map?', ['הוא מושווה לפי זהות', 'הוא גדול מדי', 'Map מקבל רק מספרים'], 0, 'שני מערכים עם אותו תוכן הם מפתחות שונים.'],
          ['מה נותן `0 ?? 5`?', ['5', '`undefined`', '0'], 2, '0 הוא ערך קיים, ולכן לא מוחלף.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'Stack וסוגריים מאוזנים', summary: 'פותרים בעיות של קינון עם מבנה "אחרון נכנס, ראשון יוצא".', minutes: 30, level: 'basic',
        intro: 'במגש צלחות לוקחים תמיד את העליונה. **Stack** עובד כך: מה שנכנס אחרון יוצא ראשון. זה מתאים בדיוק לקינון: הסוגר האחרון שנפתח חייב להיות הראשון שנסגר. העורך שלך, כפתור Undo והקריאות לפונקציות עובדים כך.',
        steps: [
          ['push ו-pop', 'ב-JavaScript מערך הוא Stack: `push` מוסיף לסוף ו-`pop` מוציא מהסוף. שתיהן O(1).'],
          ['התאמה', 'פותח: דוחפים את הסוגר שמצפים לו. סוגר: מוציאים ומשווים. אם לא תואם, הקלט לא תקין.'],
          ['בסוף', 'גם אם הכל תאם, מחסנית לא ריקה אומרת שנשאר סוגר פתוח.'],
        ],
        tradeoff: 'ספירת פתיחות וסגירות לא מספיקה: `([)]` מאוזן במספרים אבל לא תקין. כשסדר הקינון חשוב צריך Stack.',
        code: String.raw`
const history = [];
let text = '';
function type(part) {
  history.push(text);
  text += part;
}
function undo() {
  text = history.pop() ?? text;
}
type('Hello');
type(' world');
undo();
console.log(text);
undo();
undo();
console.log(JSON.stringify(text));`,
        notes: 'כל פעולה שומרת את המצב הקודם. `undo` על היסטוריה ריקה לא קורס: `pop` מחזיר `undefined` ו-`??` משאיר את הטקסט.',
        pitfalls: [
          ['שכחת הבדיקה בסוף', '`((` מוחזר כתקין.', 'לא נבדק שהמחסנית ריקה.', 'החזר `stack.length === 0`.'],
          ['pop מ-Stack ריק', '`)` ראשון מתקבל או קורס.', 'לא טופל סוגר בלי פותח.', 'השווה את תוצאת `pop`, שהיא `undefined` כשאין.'],
        ],
        terms: [['Stack', 'מבנה שבו האחרון שנכנס יוצא ראשון.'], ['LIFO', 'Last In, First Out.'], ['Push / Pop', 'הוספה לראש המחסנית והוצאה ממנו.'], ['Call Stack', 'המחסנית שבה המחשב זוכר אילו פונקציות פתוחות.']],
        exercise: 'כתוב `isBalanced(text)` שבודקת `()`, `[]` ו-`{}`. תווים אחרים לא משפיעים.',
        checks: ['קינון תקין', 'סדר שגוי נדחה', 'פותח בלי סוגר נדחה', 'סוגר בלי פותח נדחה'],
        hints: ["מפה `{ '(': ')', '[': ']', '{': '}' }` תעזור.", 'בפותח דחוף את הסוגר המתאים; בסוגר השווה ל-`pop()`.'],
        solution: 'המחסנית מחזיקה את הסוגרים שמצפים להם, ולכן ההשוואה ישירה.',
        lab: {
          lang: 'javascript',
          starter: "function isBalanced(text) {\n  const pairs = { '(': ')', '[': ']', '{': '}' };\n  const stack = [];\n  return true;\n}",
          solution: "function isBalanced(text) {\n  const pairs = { '(': ')', '[': ']', '{': '}' };\n  const closers = Object.values(pairs);\n  const stack = [];\n  for (const ch of text) {\n    if (pairs[ch]) stack.push(pairs[ch]);\n    else if (closers.includes(ch) && stack.pop() !== ch) return false;\n  }\n  return stack.length === 0;\n}",
          tests: [{ name: 'קינון תקין', expr: "isBalanced('fn(a[0], { b: 1 })')", expect: true }, { name: 'סדר שגוי', expr: "isBalanced('([)]')", expect: false }, { name: 'נשאר פתוח', expr: "isBalanced('((')", expect: false }, { name: 'סוגר ראשון', expr: "isBalanced(')(')", expect: false }],
        },
        quiz: [
          ['מה יוצא ראשון אחרי push של 1, 2, 3?', ['3', '1', '2'], 0, 'האחרון שנכנס יוצא ראשון.'],
          ['למה ספירה לא מספיקה?', ['היא איטית', 'היא לא תומכת במחרוזות', 'היא לא בודקת את סדר הסגירה'], 2, '`([)]` עובר ספירה אבל לא תקין.'],
          ['מה הסיבוכיות של הבדיקה?', ['O(n²)', 'O(n)', 'O(1)'], 1, 'כל תו נדחף ומוצא לכל היותר פעם אחת.'],
        ],
      }),
    ],
  },
  {
    id: 'algo-patterns', number: 2, stage: 2, icon: 'workflow', tone: 'violet',
    title: 'תבניות על מערכים', short: 'מצביעים וחלונות', tagline: 'Two Pointers, Sliding Window ו-Binary Search.',
    why: 'שלוש תבניות מכסות חלק גדול משאלות המערכים, וכל אחת מורידה סדר גודל בזמן הריצה.',
    outcomes: ['לזהות מתי שני מצביעים מספיקים', 'לנסח Invariant לחלון', 'לכתוב Binary Search בלי טעות גבול', 'לבדוק קלט ריק, יחיד וגבולות'],
    lessons: [
      lesson({
        id: 'l1', title: 'Two Pointers', summary: 'שני מצביעים שמתקדמים זה לקראת זה חוסכים לולאה שלמה.', minutes: 35, level: 'intermediate',
        intro: 'שני חברים מחפשים זה את זה ברחוב ארוך. אם כל אחד הולך מקצה אחר, הם נפגשים אחרי מעבר אחד. ברשימה ממוינת, מצביע בהתחלה ומצביע בסוף עושים אותו דבר: כל צעד פוסל בוודאות חלק מהאפשרויות.',
        steps: [
          ['תנאי מוקדם', 'התבנית נשענת על סדר. בסכום זוגות הרשימה חייבת להיות ממוינת. אם אינה, מיון עולה O(n log n).'],
          ['החלטה', 'הסכום קטן מדי? רק הזזת השמאלי תגדיל אותו. גדול מדי? רק הזזת הימני תקטין. אין צעד שמפספס פתרון.'],
          ['עצירה', 'ממשיכים כל עוד `left < right`. כל סיבוב מזיז מצביע אחד, ולכן לכל היותר n צעדים.'],
        ],
        tradeoff: 'לעומת Map: אין זיכרון נוסף, אבל נדרש סדר. אם צריך להחזיר אינדקסים מהמערך המקורי, מיון הורס אותם, ואז Map מתאים יותר.',
        code: String.raw`
function isPalindrome(text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  let left = 0;
  let right = clean.length - 1;
  while (left < right) {
    if (clean[left] !== clean[right]) return false;
    left++;
    right--;
  }
  return true;
}
console.log(isPalindrome('Never odd or even'), isPalindrome('flight'));`,
        notes: 'הפלט הוא `true false`. כשהאורך אי-זוגי המצביעים נפגשים באמצע, ואין צורך להשוות תו לעצמו. מחרוזת ריקה מחזירה `true`, והלולאה כלל לא רצה.',
        pitfalls: [
          ['קלט לא ממוין', 'זוג קיים לא נמצא.', 'ההחלטה איזה מצביע להזיז תלויה בסדר.', 'מיין עותק או בחר ב-Map.'],
          ['לולאה אינסופית', 'הקוד נתקע.', 'יש מסלול שבו אף מצביע לא זז.', 'ודא שכל ענף מזיז מצביע או מחזיר.'],
        ],
        terms: [['Two Pointers', 'שני אינדקסים שמתקדמים לפי כלל.'], ['Invariant', 'טענה שנשארת נכונה בכל סיבוב.'], ['In-place', 'פתרון בלי מבנה נתונים נוסף שגדל עם הקלט.'], ['Palindrome', 'טקסט שנקרא זהה משני הכיוונים.']],
        exercise: 'כתוב `maxArea(heights)`: כל מספר הוא גובה של קיר. בחר שני קירות שמחזיקים הכי הרבה מים. השטח הוא המרחק ביניהם כפול הגובה של הנמוך.',
        checks: ['פתרון ב-O(n)', 'שני קירות בלבד', 'פחות משני קירות מחזיר 0'],
        hints: ['התחל משני הקצוות: הרוחב הגדול ביותר.', 'הזז את המצביע של הקיר הנמוך. הזזת הגבוה לא יכולה לשפר.'],
        solution: 'כשמצמצמים את הרוחב, רק קיר נמוך שמתחלף בגבוה יותר יכול להגדיל את השטח. לכן הזזת הנמוך לא מפספסת פתרון.',
        lab: {
          lang: 'javascript',
          starter: 'function maxArea(heights) {\n  let left = 0;\n  let right = heights.length - 1;\n  let best = 0;\n  return best;\n}',
          solution: 'function maxArea(heights) {\n  let left = 0;\n  let right = heights.length - 1;\n  let best = 0;\n  while (left < right) {\n    const area = (right - left) * Math.min(heights[left], heights[right]);\n    best = Math.max(best, area);\n    if (heights[left] < heights[right]) left++;\n    else right--;\n  }\n  return best;\n}',
          tests: [{ name: 'דוגמה מלאה', expr: 'maxArea([1, 8, 6, 2, 5, 4, 8, 3, 7])', expect: 49 }, { name: 'שני קירות', expr: 'maxArea([4, 9])', expect: 4 }, { name: 'קיר אחד', expr: 'maxArea([5])', expect: 0 }, { name: 'הקצוות לא הכי טובים', expr: 'maxArea([1, 10, 10, 1])', expect: 10 }],
        },
        quiz: [
          ['מה הזיכרון הנוסף של Two Pointers?', ['O(n)', 'O(1)', 'O(log n)'], 1, 'רק שני אינדקסים.'],
          ['הסכום קטן מהיעד ברשימה ממוינת. מה מזיזים?', ['את הימני שמאלה', 'את שניהם', 'את השמאלי ימינה'], 2, 'רק כך הסכום יכול לגדול.'],
          ['מתי עדיף Map?', ['כשצריך אינדקסים ממערך לא ממוין', 'כשהרשימה ממוינת', 'כשאין זיכרון'], 0, 'מיון היה משנה את האינדקסים.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Sliding Window', summary: 'מחזיקים קטע רציף ומעדכנים אותו במקום לחשב מחדש.', minutes: 40, level: 'intermediate',
        intro: 'מחלון המטוס רואים בכל רגע רק קטע מהנוף. כשהמטוס מתקדם, משהו חדש נכנס מצד אחד ומשהו יוצא מהשני. **Sliding Window** עושה כך לבעיות של "הקטע הרציף הטוב ביותר": לא מחשבים מחדש, רק מוסיפים את הנכנס ומורידים את היוצא.',
        steps: [
          ['Invariant', 'נסח במילים מה נכון לחלון: "אין בו תו שחוזר". כתוב את המשפט לפני הקוד.'],
          ['הרחבה', 'הקצה הימני מתקדם תמיד צעד אחד ומכניס איבר.'],
          ['כיווץ', 'כל עוד הכלל מופר, הקצה השמאלי מתקדם ומוציא איברים. אחרי הכיווץ החלון תקין, וזה הזמן לעדכן את התוצאה.'],
        ],
        tradeoff: 'הלולאה הפנימית לא הופכת את זה ל-O(n²): כל איבר נכנס פעם אחת ויוצא לכל היותר פעם אחת, ולכן O(n). זו שאלת המשך נפוצה בראיון.',
        code: String.raw`
function bestWeek(sales, days) {
  let sum = 0;
  let best = -Infinity;
  for (let i = 0; i < sales.length; i++) {
    sum += sales[i];
    if (i >= days) sum -= sales[i - days];
    if (i >= days - 1) best = Math.max(best, sum);
  }
  return best;
}
console.log(bestWeek([5, 1, 9, 2, 8, 3], 3));`,
        notes: 'הפלט הוא 19 (9+2+8). `best` מתחיל מ-`-Infinity` ולא מ-0, אחרת רשימה של ערכים שליליים בלבד הייתה מחזירה 0.',
        pitfalls: [
          ['if במקום while בכיווץ', 'החלון נשאר לא תקין.', 'לפעמים צריך להוציא כמה איברים.', 'כווץ בלולאת `while` עד שהכלל מתקיים.'],
          ['עדכון לפני הכיווץ', 'מתקבלת תשובה ארוכה מדי.', 'נמדד חלון שמפר את הכלל.', 'עדכן את התוצאה רק אחרי הכיווץ.'],
        ],
        terms: [['Sliding Window', 'קטע רציף ששני קצותיו מתקדמים.'], ['Subarray', 'קטע רציף מתוך מערך.'], ['Amortized', 'עלות ממוצעת לפעולה לאורך כל הריצה.'], ['Invariant', 'הכלל שהחלון חייב לקיים.']],
        exercise: 'כתוב `longestUnique(text)`: אורך הקטע הרציף הארוך ביותר בלי תו שחוזר.',
        checks: ['`abcabcbb` נותן 3', 'מחרוזת ריקה נותנת 0', 'הקצה השמאלי לא חוזר אחורה (`abba`)'],
        hints: ['החזק `Set` של תווי החלון.', '`while (seen.has(ch)) seen.delete(text[left++])`.', 'רק אחר כך הוסף ומדוד.'],
        solution: 'כל תו נכנס ל-`Set` ויוצא ממנו לכל היותר פעם אחת, ולכן הזמן O(n).',
        lab: {
          lang: 'javascript',
          starter: 'function longestUnique(text) {\n  const seen = new Set();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < text.length; right++) {\n    seen.add(text[right]);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}',
          solution: 'function longestUnique(text) {\n  const seen = new Set();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < text.length; right++) {\n    while (seen.has(text[right])) {\n      seen.delete(text[left]);\n      left++;\n    }\n    seen.add(text[right]);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}',
          tests: [{ name: 'abcabcbb', expr: "longestUnique('abcabcbb')", expect: 3 }, { name: 'תו שחוזר', expr: "longestUnique('bbbb')", expect: 1 }, { name: 'abba', expr: "longestUnique('abba')", expect: 2 }, { name: 'ריק', expr: "longestUnique('')", expect: 0 }],
        },
        quiz: [
          ['למה החלון הוא O(n) למרות לולאה פנימית?', ['כל איבר נכנס ויוצא לכל היותר פעם אחת', 'הלולאה הפנימית לא רצה', 'Set מאיץ את הלולאה'], 0, 'סך כל הצעדים חסום ב-2n.'],
          ['מתי מעדכנים את התוצאה?', ['לפני ההרחבה', 'אחרי שהחלון שוב תקין', 'רק בסוף'], 1, 'אחרת מודדים חלון שמפר את הכלל.'],
          ['לאיזו בעיה התבנית מתאימה?', ['כל תת-קבוצה', 'מיון', 'קטע רציף'], 2, 'החלון מייצג איברים סמוכים.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'Binary Search', summary: 'חוצים את טווח החיפוש בכל צעד, ושומרים על גבולות מדויקים.', minutes: 40, level: 'intermediate',
        intro: 'במשחק ניחוש מספר בין 1 ל-100 מנחשים 50, לא 1. כל תשובה פוסלת חצי, ושבעה ניחושים מספיקים. עבור מיליארד איברים מספיקים כ-30 צעדים. החוכמה היא לא הרעיון אלא הגבולות.',
        steps: [
          ['טווח', 'החלט מה הטווח כולל. כאן `low` ו-`high` כלולים שניהם, ולכן מתחילים ב-`high = length - 1` וממשיכים כל עוד `low <= high`.'],
          ['אמצע', '`Math.floor((low + high) / 2)`. אחרי ההשוואה ממשיכים עם `mid + 1` או `mid - 1`: האמצע כבר נבדק. בלי זה תיתכן לולאה אינסופית.'],
          ['מיקום הכנסה', 'אם לא נמצא, `low` הוא בדיוק המקום שבו הערך היה נכנס. זה הבסיס לחיפוש "הראשון שגדול או שווה".'],
        ],
        tradeoff: 'Binary Search לא מוגבל למערך. אפשר לחפש כל תשובה מונוטונית: "מה הקיבולת הקטנה ביותר שמספיקה?" אם 10 מספיק, גם 11 מספיק.',
        code: String.raw`
function search(sorted, target) {
  let low = 0;
  let high = sorted.length - 1;
  let steps = 0;
  while (low <= high) {
    steps++;
    const mid = Math.floor((low + high) / 2);
    if (sorted[mid] === target) return { index: mid, steps };
    if (sorted[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return { index: -1, steps };
}
const list = Array.from({ length: 1000000 }, (_, i) => i * 2);
console.log(search(list, 777776), search(list, 5));`,
        notes: 'שני החיפושים מסתיימים בכ-20 צעדים על מיליון איברים, כי 2 בחזקת 20 הוא כמיליון. גם הודעה על "לא נמצא" מהירה.',
        pitfalls: [
          ['low < high במקום <=', 'האיבר האחרון שנותר לא נבדק.', 'הטווח כולל את שני הקצוות.', 'השתמש ב-`<=` עם גבולות כלולים.'],
          ['high = mid', 'לולאה אינסופית כשנשאר איבר אחד.', 'הטווח לא קטן.', 'עם גבולות כלולים כתוב `mid - 1`.'],
        ],
        terms: [['Binary Search', 'חיפוש שחוצה את הטווח בכל צעד.'], ['O(log n)', 'מספר הצעדים גדל באחד כשהקלט מוכפל.'], ['Lower Bound', 'המיקום הראשון שערכו לפחות היעד.'], ['Monotonic', 'משתנה רק בכיוון אחד.']],
        exercise: 'כתוב `lowerBound(sorted, target)`: האינדקס הראשון שערכו **גדול או שווה** ל-`target`. אם אין כזה, החזר את אורך המערך.',
        checks: ['מחזיר את המופע הראשון מבין כפולים', 'ערך חסר מחזיר מקום הכנסה', 'גדול מכולם מחזיר את האורך'],
        hints: ['כשהאמצע מספיק גדול, אל תעצור: ייתכן שיש קודם.', 'בסוף `low` הוא התשובה.'],
        solution: 'גם כשהערך שווה ממשיכים שמאלה, ולכן `low` נעצר על המופע הראשון.',
        lab: {
          lang: 'javascript',
          starter: 'function lowerBound(sorted, target) {\n  let low = 0;\n  let high = sorted.length - 1;\n  while (low < high) {\n    const mid = Math.floor((low + high) / 2);\n    if (sorted[mid] <= target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return low;\n}',
          solution: 'function lowerBound(sorted, target) {\n  let low = 0;\n  let high = sorted.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (sorted[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return low;\n}',
          tests: [{ name: 'כפולים', expr: 'lowerBound([1, 3, 3, 3, 7], 3)', expect: 1 }, { name: 'חסר', expr: 'lowerBound([1, 3, 7], 5)', expect: 2 }, { name: 'גדול מכולם', expr: 'lowerBound([1, 3], 9)', expect: 2 }, { name: 'קטן מכולם', expr: 'lowerBound([4, 5], 1)', expect: 0 }, { name: 'ריק', expr: 'lowerBound([], 1)', expect: 0 }],
        },
        quiz: [
          ['כמה צעדים בערך ל-1,000,000 איברים?', ['1000', '500000', '20'], 2, 'log₂ של מיליון הוא כ-20.'],
          ['מה חייב להתקיים?', ['הסדר מונוטוני', 'אין כפולים', 'האורך זוגי'], 0, 'בלי סדר אי אפשר לפסול חצי.'],
          ['למה כותבים `mid + 1`?', ['כדי לדלג על כפולים', 'האמצע כבר נבדק, והטווח חייב לקטון', 'בגלל העיגול בלבד'], 1, 'אחרת הלולאה עלולה לא להסתיים.'],
        ],
      }),
    ],
  },
  {
    id: 'algo-advanced', number: 3, stage: 3, icon: 'server', tone: 'rose',
    title: 'עצים, גרפים ותכנון דינמי', short: 'רקורסיה וגרפים', tagline: 'DFS, BFS ו-Dynamic Programming עם הסבר לכל החלטה.',
    why: 'אלה הנושאים שמפחידים מועמדים, אבל רובם וריאציות על שלוש תבניות קבועות.',
    outcomes: ['לכתוב רקורסיה עם תנאי בסיס נכון', 'למצוא מסלול קצר ביותר ב-BFS', 'להגדיר מצב ומעבר ב-DP', 'להעריך עומק מחסנית וזיכרון'],
    lessons: [
      lesson({
        id: 'l1', title: 'עצים ורקורסיה', summary: 'פותרים עץ שלם על ידי אמון בפתרון של תתי-העצים.', minutes: 40, level: 'intermediate',
        intro: 'רוצים לדעת כמה דורות יש במשפחה? שאל כל ילד כמה דורות יש מתחתיו, קח את הגדול והוסף אחד. כל ילד עושה אותו דבר. זו **Recursion**: פונקציה שפותרת בעיה קטנה יותר מאותו סוג, עד מקרה שהתשובה בו ידועה.',
        steps: [
          ['Base case', 'מתי התשובה ידועה בלי חישוב? לעץ ריק יש גובה 0. כתוב את התנאי הזה ראשון.'],
          ['צעד רקורסיבי', 'הנח שהקריאה על הילדים מחזירה תשובה נכונה, ורק חבר: `1 + Math.max(left, right)`. אל תנסה לעקוב בראש אחרי כל הרמות.'],
          ['עומק', 'כל קריאה פתוחה תופסת מקום ב-Call Stack. בעץ מאוזן העומק O(log n), ובעץ שנראה כמו רשימה O(n) – ואז עדיפה לולאה עם Stack מפורש.'],
        ],
        tradeoff: 'שאל מה כל צומת צריך לקבל ומה הוא צריך להחזיר. אם המידע זורם מלמעלה, העבר אותו כפרמטר; אם מלמטה, החזר אותו.',
        code: String.raw`
const tree = {
  value: 8,
  left: { value: 3, left: { value: 1 }, right: { value: 6 } },
  right: { value: 10 },
};

function height(node) {
  if (!node) return 0;
  return 1 + Math.max(height(node.left), height(node.right));
}
function inOrder(node) {
  if (!node) return [];
  return [...inOrder(node.left), node.value, ...inOrder(node.right)];
}
console.log(height(tree), inOrder(tree));`,
        notes: 'הפלט הוא 3 ו-`[1, 3, 6, 8, 10]`. מעבר In-order על Binary Search Tree נותן ערכים ממוינים, כי כל מה שקטן נמצא משמאל.',
        pitfalls: [
          ['בדיקת ילדים בלבד', 'עץ פסול מתקבל כ-BST.', 'צומת עמוק מפר גבול של אב רחוק.', 'העבר טווח מותר לאורך הרקורסיה.'],
          ['חסר Base case', '`Maximum call stack size exceeded`.', 'הקריאה ממשיכה על `undefined`.', 'טפל בצומת ריק בשורה הראשונה.'],
        ],
        terms: [['Recursion', 'פונקציה שקוראת לעצמה על בעיה קטנה יותר.'], ['Base case', 'המקרה שבו הרקורסיה נעצרת.'], ['Binary Search Tree', 'עץ שבו הקטנים משמאל והגדולים מימין.'], ['DFS', 'מעבר לעומק: מסיימים ענף לפני שעוברים לבא.']],
        exercise: 'כתוב `isBST(node, min, max)` שמחזירה האם העץ הוא Binary Search Tree תקין. ערכים שווים אינם מותרים. עץ ריק תקין.',
        checks: ['צומת עמוק שמפר גבול רחוק נתפס', 'ערך כפול נדחה', 'עץ ריק תקין'],
        hints: ['ברירות מחדל: `min = -Infinity, max = Infinity`.', 'בירידה שמאלה הגבול העליון הוא ערך הצומת.'],
        solution: 'הטווח מצטמצם בכל ירידה, ולכן כל צומת נבדק מול כל אבותיו ולא רק מול ההורה.',
        lab: {
          lang: 'javascript',
          starter: 'function isBST(node, min = -Infinity, max = Infinity) {\n  if (!node) return true;\n  // בדוק את הערך מול הטווח, ואז את שני הילדים\n  return false;\n}',
          solution: 'function isBST(node, min = -Infinity, max = Infinity) {\n  if (!node) return true;\n  if (node.value <= min || node.value >= max) return false;\n  return isBST(node.left, min, node.value) && isBST(node.right, node.value, max);\n}',
          tests: [{ name: 'עץ תקין', expr: 'isBST({ value: 8, left: { value: 3 }, right: { value: 10 } })', expect: true }, { name: 'הפרה עמוקה', expr: 'isBST({ value: 8, left: { value: 3, right: { value: 9 } }, right: { value: 10 } })', expect: false }, { name: 'ערך כפול', expr: 'isBST({ value: 5, right: { value: 5 } })', expect: false }, { name: 'ריק', expr: 'isBST(null)', expect: true }],
        },
        quiz: [
          ['מה כותבים ראשון ברקורסיה?', ['את הצעד הרקורסיבי', 'את תנאי הבסיס', 'הדפסה'], 1, 'בלעדיו אין עצירה.'],
          ['מה נותן In-order על BST?', ['ערכים ממוינים', 'את השורש ראשון', 'סדר רמות'], 0, 'שמאל, צומת, ימין.'],
          ['מה הסיכון בעץ שנראה כמו רשימה?', ['כפילויות', 'תשובה לא נכונה', 'עומק מחסנית O(n)'], 2, 'כל צומת מוסיף קריאה פתוחה.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'גרפים ו-BFS', summary: 'מוצאים את מספר הקפיצות הקטן ביותר בין שתי נקודות.', minutes: 45, level: 'advanced',
        intro: 'זרוק אבן למים, והגלים מתפשטים במעגלים: קודם כל מה שבמרחק 1, אחר כך 2. **BFS** מתפשט בגרף באותה צורה. לכן הפעם הראשונה שהוא מגיע ליעד היא בהכרח הדרך עם הכי מעט קפיצות. ככה מוצאים כמה טיסות המשך צריך.',
        steps: [
          ['ייצוג', 'Adjacency List: מפה מצומת לרשימת השכנים. טיסות הן גרף: ערים הן צמתים וטיסות ישירות הן קשתות.'],
          ['Queue', 'מוציאים מההתחלה ומוסיפים שכנים לסוף. כך כל המרחק 1 מטופל לפני מרחק 2. עם Stack במקום Queue מתקבל DFS, והמסלול כבר לא מובטח להיות קצר.'],
          ['visited', 'מסמנים צומת **כשמכניסים** אותו לתור, לא כשמוציאים. אחרת אותו צומת נכנס כמה פעמים.'],
        ],
        tradeoff: 'BFS נותן מינימום קפיצות. אם לקשתות יש מחיר או זמן שונים צריך Dijkstra. `queue.shift()` הוא O(n) במערך גדול; אינדקס קריאה מתקדם פותר זאת.',
        code: String.raw`
const flights = {
  TLV: ['ATH', 'FRA'],
  ATH: ['TLV', 'LIS'],
  FRA: ['BKK', 'GRU'],
  LIS: ['GRU'],
  BKK: ['SYD'],
  GRU: [],
  SYD: [],
};

function reachable(graph, start) {
  const visited = new Set([start]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const next of graph[queue[i]] ?? []) {
      if (visited.has(next)) continue;
      visited.add(next);
      queue.push(next);
    }
  }
  return queue;
}
console.log(reachable(flights, 'TLV'));`,
        notes: 'התוצאה מסודרת לפי מרחק: TLV, אחר כך ATH ו-FRA, ואז היתר. האינדקס `i` משמש ראש התור, בלי `shift`. הטיסה חזרה מ-ATH ל-TLV לא יוצרת לולאה בזכות `visited`.',
        pitfalls: [
          ['סימון מאוחר', 'התור מתנפח.', 'צומת סומן רק ביציאה מהתור.', 'סמן ברגע ההכנסה.'],
          ['DFS למסלול קצר', 'מוחזר מסלול ארוך מדי.', 'DFS מחזיר את הראשון שמצא, לא את הקצר.', 'השתמש ב-BFS כשכל הקשתות שוות.'],
        ],
        terms: [['Graph', 'צמתים וקשתות ביניהם.'], ['BFS', 'מעבר לפי מרחק: קודם הקרובים.'], ['Queue', 'מבנה שבו הראשון שנכנס יוצא ראשון.'], ['Adjacency List', 'מפה מכל צומת לשכניו.']],
        exercise: 'כתוב `minFlights(graph, from, to)`: מספר הטיסות הקטן ביותר בין שתי ערים. אותה עיר מחזירה 0, ואם אין מסלול החזר ‎-1.',
        checks: ['מסלול קצר נבחר גם כשיש ארוך', 'מעגל לא תוקע את הקוד', 'אין מסלול מחזיר -1'],
        hints: ['שמור בתור זוגות `[city, distance]`.', 'בדוק אם הגעת ליעד כשמוציאים מהתור.'],
        solution: 'המרחק נשמר לצד כל עיר. ההוצאה לפי סדר הכניסה מבטיחה שהמרחק הראשון ליעד הוא הקטן ביותר.',
        lab: {
          lang: 'javascript',
          starter: 'function minFlights(graph, from, to) {\n  const visited = new Set([from]);\n  const queue = [[from, 0]];\n  return -1;\n}\n\nconst flights = { TLV: [\'ATH\', \'FRA\'], ATH: [\'TLV\', \'LIS\'], FRA: [\'GRU\'], LIS: [\'GRU\'], GRU: [] };',
          solution: 'function minFlights(graph, from, to) {\n  const visited = new Set([from]);\n  const queue = [[from, 0]];\n  for (let i = 0; i < queue.length; i++) {\n    const [city, distance] = queue[i];\n    if (city === to) return distance;\n    for (const next of graph[city] ?? []) {\n      if (visited.has(next)) continue;\n      visited.add(next);\n      queue.push([next, distance + 1]);\n    }\n  }\n  return -1;\n}\n\nconst flights = { TLV: [\'ATH\', \'FRA\'], ATH: [\'TLV\', \'LIS\'], FRA: [\'GRU\'], LIS: [\'GRU\'], GRU: [] };',
          tests: [{ name: 'המסלול הקצר', expr: "minFlights(flights, 'TLV', 'GRU')", expect: 2 }, { name: 'אותה עיר', expr: "minFlights(flights, 'TLV', 'TLV')", expect: 0 }, { name: 'אין מסלול', expr: "minFlights(flights, 'GRU', 'TLV')", expect: -1 }, { name: 'מעגל', expr: "minFlights({ A: ['B'], B: ['A'] }, 'A', 'C')", expect: -1 }],
        },
        quiz: [
          ['למה BFS מוצא מסלול קצר ביותר?', ['הוא בודק את כל המסלולים', 'הוא ממיין את הקשתות', 'הוא מתקדם לפי מרחק'], 2, 'כל מרחק k מטופל לפני k+1.'],
          ['מתי מסמנים visited?', ['בהכנסה לתור', 'בסוף הריצה', 'ביציאה מהתור'], 0, 'כך כל צומת נכנס פעם אחת.'],
          ['לקשתות יש מחירים שונים. מה מתאים?', ['BFS רגיל', 'Dijkstra', 'DFS'], 1, 'BFS סופר קפיצות ולא מחיר.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'Dynamic Programming', summary: 'שומרים תשובות לבעיות קטנות ובונים מהן את הגדולה.', minutes: 50, level: 'advanced',
        intro: 'שואלים אותך כמה זה 1+1+1+1+1, ואתה עונה 5. "ועוד 1?" אתה עונה מיד 6, כי זכרת. **Dynamic Programming** הוא בדיוק זה: לא לחשב שוב מה שכבר ידוע. הקושי הוא לא בקוד אלא בניסוח: מה צריך לזכור?',
        steps: [
          ['State', 'השלם את המשפט: "`dp[i]` הוא…". במטבעות: `dp[a]` הוא מספר המטבעות הקטן ביותר לסכום `a`. אם המשפט לא ברור, הקוד לא יעבוד.'],
          ['Transition', 'איך מגיעים למצב ממצבים קטנים? המטבע האחרון היה `c`, ולכן `dp[a] = 1 + dp[a - c]`, על המטבע הטוב ביותר.'],
          ['Base ו-Order', '`dp[0] = 0`, וכל השאר `Infinity`, כלומר "עוד לא אפשרי". ממלאים מהקטן לגדול, כך שכל מה שצריך כבר מחושב.'],
        ],
        tradeoff: 'למה לא תמיד לקחת את המטבע הגדול? עם מטבעות 1, 3, 4 וסכום 6, הגישה ה-Greedy נותנת 4+1+1, אבל 3+3 טוב יותר. דוגמה נגדית אחת מספיקה כדי לפסול Greedy.',
        code: String.raw`
let calls = 0;
function slow(n) {
  calls++;
  return n < 2 ? n : slow(n - 1) + slow(n - 2);
}
function fast(n) {
  const dp = [0, 1];
  for (let i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];
  return dp[n];
}
console.log(slow(20), 'calls:', calls);
console.log(fast(20), fast(50));`,
        notes: 'שתי הגרסאות מחזירות 6765, אבל הרקורסיה הפשוטה דורשת 21891 קריאות. הטבלה עושה 19 צעדים. כאן אפשר לשמור רק שני ערכים אחרונים ולרדת ל-O(1) זיכרון.',
        pitfalls: [
          ['0 בתור "לא אפשרי"', 'התשובה תמיד 0 או קטנה מדי.', '0 הוא תשובה חוקית ולכן מנצח ב-`Math.min`.', 'אתחל ב-`Infinity` והמר ל-‎-1 בסוף.'],
          ['Greedy בלי הוכחה', 'נכון ברוב הדוגמאות ונכשל בבדיקה נסתרת.', 'בחירה מקומית לא תמיד אופטימלית.', 'חפש דוגמה נגדית קטנה.'],
        ],
        terms: [['Dynamic Programming', 'פתרון שמשתמש שוב בתשובות לתתי-בעיות.'], ['State', 'המידע שמגדיר תת-בעיה.'], ['Memoization', 'שמירת תוצאות של פונקציה רקורסיבית.'], ['Greedy', 'בחירה בטוב ביותר כרגע, בלי לחזור אחורה.']],
        exercise: 'כתוב `coinChange(coins, amount)`: מספר המטבעות הקטן ביותר לסכום, או ‎-1 אם אי אפשר. אפשר להשתמש בכל מטבע שוב ושוב.',
        checks: ['מקרה שבו Greedy נכשל', 'סכום 0 דורש 0 מטבעות', 'סכום בלתי אפשרי מחזיר -1'],
        hints: ['`const dp = Array(amount + 1).fill(Infinity)` ואז `dp[0] = 0`.', 'לכל סכום ולכל מטבע שקטן או שווה לו עדכן מינימום.', 'בסוף בדוק אם נשאר `Infinity`.'],
        solution: '`Infinity + 1` נשאר `Infinity`, ולכן אין צורך בבדיקה מיוחדת לסכומים שאי אפשר להגיע אליהם. הזמן O(amount × coins).',
        lab: {
          lang: 'javascript',
          starter: 'function coinChange(coins, amount) {\n  let count = 0;\n  for (const coin of [...coins].sort((a, b) => b - a)) {\n    count += Math.floor(amount / coin);\n    amount %= coin;\n  }\n  return amount === 0 ? count : -1;\n}',
          solution: 'function coinChange(coins, amount) {\n  const dp = Array(amount + 1).fill(Infinity);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const coin of coins) {\n      if (coin <= a) dp[a] = Math.min(dp[a], dp[a - coin] + 1);\n    }\n  }\n  return dp[amount] === Infinity ? -1 : dp[amount];\n}',
          tests: [{ name: 'Greedy נכשל', expr: 'coinChange([1, 3, 4], 6)', expect: 2 }, { name: 'סכום 0', expr: 'coinChange([5], 0)', expect: 0 }, { name: 'בלתי אפשרי', expr: 'coinChange([2], 3)', expect: -1 }, { name: 'סכום גדול', expr: 'coinChange([1, 7, 10], 14)', expect: 2 }],
        },
        quiz: [
          ['מה מגדירים ראשון ב-DP?', ['מה המשמעות של `dp[i]`', 'את גודל הטבלה', 'את לולאת המילוי'], 0, 'המעבר והבסיס נגזרים מהמשמעות.'],
          ['למה לאתחל ב-Infinity?', ['לחסוך זיכרון', 'לייצג מצב שעוד לא אפשרי', 'JavaScript דורשת זאת'], 1, 'כל תשובה אמיתית תהיה קטנה ממנו.'],
          ['איך פוסלים גישת Greedy?', ['בהרצה על קלט גדול', 'במדידת זמן', 'בדוגמה נגדית אחת'], 2, 'מספיק מקרה אחד שבו היא לא אופטימלית.'],
        ],
      }),
    ],
  },
];
