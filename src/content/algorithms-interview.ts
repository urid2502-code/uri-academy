import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'javascript', title: 'main.js' }, ...w });

export const algorithmsInterviewModules: Module[] = [
  {
    id: 'algo-interview', number: 4, stage: 3, icon: 'terminal', tone: 'emerald',
    title: 'תבניות לראיון', short: 'Heap, ‏Backtracking', tagline: 'שלוש תבניות שמשלימות את רוב שאלות הראיון.',
    why: 'שאלות על K הגדולים, על כל הצירופים ועל סדר תלויות חוזרות בראיונות, וגם בתורים, בתמחור וב-Build Systems.',
    outcomes: ['לממש Heap', 'לכתוב Backtracking עם גיזום', 'למיין לפי תלויות ולזהות מעגל', 'להסביר סיבוכיות בקול'],
    lessons: [
      lesson({
        id: 'l1', title: 'Heap ו-Top K', summary: 'מחזיקים רק את K הטובים, בלי למיין הכול.', minutes: 50, level: 'advanced',
        intro: 'שופט בתחרות עם מיליון מתמודדים ופודיום של שלושה לא ממיין את כולם. הוא משווה כל אחד לחלש שעל הפודיום. **Heap** הוא פודיום כזה: הקטן ביותר תמיד למעלה, וקל להחליף אותו.',
        steps: [
          ['המבנה', 'עץ בינארי בתוך מערך. הילדים של `i` נמצאים ב-`2i+1` וב-`2i+2`, וההורה ב-`(i-1) >> 1`. כל הורה קטן או שווה לילדיו.'],
          ['Push ו-Pop', '`push` מוסיף בסוף ומבעבע למעלה. `pop` לוקח את הראש, שם את האחרון במקומו ומחליק למטה, תמיד אל הילד הקטן. שניהם O(log n).'],
          ['Top K', 'שומרים Min-Heap בגודל K. אם חדש גדול מהראש, מחליפים. סך הכול O(n log k) ורק K איברים בזיכרון.'],
        ],
        tradeoff: 'ל-JavaScript אין Heap מובנה. בראיון שאל אם צריך לממש. ל-n קטן `sort` ו-`slice` קריאים יותר.',
        code: `
const heap = [2, 5, 3, 9, 6];
const parent = (i) => (i - 1) >> 1;
for (let i = 1; i < heap.length; i++) {
  console.log(heap[parent(i)] + ' <= ' + heap[i] + ' ' + (heap[parent(i)] <= heap[i]));
}`,
        notes: 'המערך אינו ממוין, אבל כל הורה קטן מילדיו. זה מספיק כדי שהקטן ביותר יהיה ראשון.',
        pitfalls: [
          ['החלקה לילד השמאלי תמיד', 'הסדר נשבר אחרי `pop`.', 'לא בחרו את הקטן מהשניים.', 'השווה בין שני הילדים.'],
          ['Max-Heap ל-K הגדולים', 'צריך להחזיק את כל n.', 'הראש הוא הגדול ולא החלש.', 'Min-Heap בגודל K.'],
        ],
        terms: [['Heap', 'עץ שבו ההורה קטן מילדיו, שמור במערך.'], ['Priority Queue', 'תור שמוציא לפי עדיפות.'], ['Top K', 'מציאת K הערכים הגדולים.'], ['Sift Down', 'הורדת איבר למקומו.']],
        exercise: 'השלם את `pop()` במחלקה `MinHeap`, ואז כתוב `topK(numbers, k)` שמחזירה את K הגדולים **מהקטן לגדול**, עם Heap שלא עובר K איברים. אם יש פחות מ-K, החזר את כולם.',
        checks: ['pop מחזיר לפי סדר', 'Heap ריק מחזיר undefined', 'כפילויות נשמרות'],
        hints: ['אם נשאר איבר אחד, `this.items.pop()` מספיק.', 'בלולאה: מצא את `smallest` מבין `i`, השמאלי והימני. אם זה `i`, עצור.', '`topK`: ‏`push`, ואם הגודל עבר K אז `pop`.'],
        solution: 'בסוף מוציאים מה-Heap אחד-אחד, והסדר יוצא מהקטן לגדול מעצמו.',
        lab: {
          lang: 'javascript',
          starter: `
class MinHeap {
  constructor() { this.items = []; }
  push(value) {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0 && a[(i - 1) >> 1] > a[i]) {
      const p = (i - 1) >> 1;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    return this.items.shift();
  }
}

function topK(numbers, k) {
  return [];
}

const drain = (values) => {
  const heap = new MinHeap();
  values.forEach((v) => heap.push(v));
  return values.map(() => heap.pop());
};`,
          solution: `
class MinHeap {
  constructor() { this.items = []; }
  push(value) {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0 && a[(i - 1) >> 1] > a[i]) {
      const p = (i - 1) >> 1;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.items;
    if (a.length <= 1) return a.pop();
    const top = a[0];
    a[0] = a.pop();
    let i = 0;
    while (true) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (left < a.length && a[left] < a[smallest]) smallest = left;
      if (right < a.length && a[right] < a[smallest]) smallest = right;
      if (smallest === i) return top;
      [a[i], a[smallest]] = [a[smallest], a[i]];
      i = smallest;
    }
  }
}

function topK(numbers, k) {
  const heap = new MinHeap();
  for (const number of numbers) {
    heap.push(number);
    if (heap.items.length > k) heap.pop();
  }
  const result = [];
  while (heap.items.length > 0) result.push(heap.pop());
  return result;
}

const drain = (values) => {
  const heap = new MinHeap();
  values.forEach((v) => heap.push(v));
  return values.map(() => heap.pop());
};`,
          tests: [{ name: 'יציאה ממוינת', expr: 'drain([5, 1, 9, 3, 7, 2, 8])', expect: [1, 2, 3, 5, 7, 8, 9] }, { name: 'ריק', expr: 'new MinHeap().pop() === undefined', expect: true }, { name: 'שלושה גדולים', expr: 'topK([4, 9, 1, 7, 9, 3], 3)', expect: [7, 9, 9] }, { name: 'פחות מ-K', expr: 'topK([2, 1], 5)', expect: [1, 2] }],
        },
        quiz: [
          ['מה הסיבוכיות של Top K עם Heap?', ['O(n²)', 'O(n log k)', 'O(k)'], 1, 'n הכנסות, כל אחת log k.'],
          ['איזה Heap ל-K הגדולים?', ['Min-Heap', 'Max-Heap', 'לא משנה'], 0, 'הראש הוא המועמד להחלפה.'],
          ['ב-`pop`, לאיזה ילד מחליקים?', ['השמאלי', 'הימני', 'הקטן מהשניים'], 2, 'אחרת ההורה החדש גדול מאחיו.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Backtracking', summary: 'מנסים, חוזרים צעד אחורה, ומוותרים מוקדם על כיוון אבוד.', minutes: 45, level: 'advanced',
        intro: 'במבוך הולכים עד קיר, חוזרים לצומת האחרון ומנסים פנייה אחרת. **Backtracking** הוא בדיוק זה: בוחרים, ממשיכים ברקורסיה, מבטלים את הבחירה ומנסים את הבאה.',
        steps: [
          ['בחירה', 'בכל צעד מוסיפים אפשרות אחת לפתרון החלקי.'],
          ['המשך וביטול', 'קוראים לפונקציה שוב, ואחריה `pop()` מחזיר את המצב. בלי הביטול הענפים מתערבבים.'],
          ['גיזום', 'אם הסכום כבר עבר את היעד, אין טעם להמשיך. כשהקלט ממוין אפשר לעצור את כל הלולאה.'],
        ],
        tradeoff: 'מספר הצירופים גדל מעריכית. אמור את זה בקול, והסבר איזה גיזום הוספת. אם צריך רק **כמה** צירופים יש, Dynamic Programming מתאים יותר.',
        code: `
const out = [];
function subsets(items, start, path) {
  out.push('{' + path.join('') + '}');
  for (let i = start; i < items.length; i++) {
    path.push(items[i]);
    subsets(items, i + 1, path);
    path.pop();
  }
}
subsets(['a', 'b', 'c'], 0, []);
console.log(out.join(' '));`,
        notes: 'שמונה תתי-קבוצות: 2 בחזקת 3. `start` מונע לקבל גם `ab` וגם `ba`.',
        pitfalls: [
          ['שמירת אותו מערך', 'כל התוצאות ריקות בסוף.', '`out.push(path)` שומר הפניה.', '`out.push([...path])`.'],
          ['התחלה מ-0 בכל רמה', 'אותו צירוף בסדרים שונים.', 'אין `start`.', 'המשך מהמיקום הנוכחי.'],
        ],
        terms: [['Backtracking', 'חיפוש שמבטל בחירה וממשיך.'], ['Pruning', 'ויתור מוקדם על ענף אבוד.'], ['State Space', 'כל המצבים האפשריים.'], ['Combination', 'בחירה שבה הסדר לא חשוב.']],
        exercise: 'כתוב `combinations(prices, target)`: כל הצירופים של מחירים שסכומם בדיוק `target`. כל מחיר (חיובי, בלי כפילויות) ניתן לשימוש חוזר. בכל צירוף המחירים בסדר עולה, והצירופים מסודרים לפי המחיר הראשון, אחר כך השני וכן הלאה.',
        checks: ['שימוש חוזר', 'בלי כפילויות', 'אין פתרון מחזיר ריק'],
        hints: ['מיין עותק של המחירים מהקטן לגדול.', 'בקריאה הרקורסיבית העבר `i` ולא `i + 1`, כי מותר לחזור.', 'אם המחיר גדול ממה שנשאר, `break`.'],
        solution: 'המיון עושה שני דברים: מסדר את התוצאות ומאפשר לעצור את הלולאה כשמחיר חורג.',
        lab: {
          lang: 'javascript',
          starter: `
function combinations(prices, target) {
  const result = [];
  const path = [];
  function search(start, left) {
    if (left === 0) {
      result.push(path);
      return;
    }
  }
  search(0, target);
  return result;
}`,
          solution: `
function combinations(prices, target) {
  const sorted = [...prices].sort((a, b) => a - b);
  const result = [];
  const path = [];
  function search(start, left) {
    if (left === 0) {
      result.push([...path]);
      return;
    }
    for (let i = start; i < sorted.length; i++) {
      if (sorted[i] > left) break;
      path.push(sorted[i]);
      search(i, left - sorted[i]);
      path.pop();
    }
  }
  search(0, target);
  return result;
}`,
          tests: [{ name: 'דוגמה קלאסית', expr: 'combinations([7, 3, 2, 6], 7)', expect: [[2, 2, 3], [7]] }, { name: 'שימוש חוזר', expr: 'combinations([5, 2], 10)', expect: [[2, 2, 2, 2, 2], [5, 5]] }, { name: 'אין פתרון', expr: 'combinations([4, 6], 5)', expect: [] }],
        },
        quiz: [
          ['למה צריך `path.pop()`?', ['כדי לחסוך זיכרון', 'הוא מחזיר את המצב לפני הניסיון הבא', 'הוא ממיין'], 1, 'אחרת הבחירה נשארת בענף הבא.'],
          ['למה `[...path]`?', ['כי `path` ממשיך להשתנות', 'זה מהיר יותר', 'זה ממיין'], 0, 'שומרים צילום של הרגע.'],
          ['כמה תתי-קבוצות ל-10 איברים?', ['100', '20', '1,024'], 2, '2 בחזקת 10.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'Topological Sort', summary: 'סדר ביצוע לפי תלויות, וזיהוי מעגל.', minutes: 45, level: 'advanced',
        intro: 'גרביים לפני נעליים. לכל משימה יש מה שקודם לה, וצריך סדר שמכבד את כולם. כך עובדים `npm`, ‏CI ו-Airflow. אם נעליים דורשות גרביים וגרביים דורשות נעליים, אין סדר: זה **Cycle**.',
        steps: [
          ['In-degree', 'סופרים לכל משימה כמה תלויות פתוחות יש לה.'],
          ['Queue', 'מתחילים מכל מי שיש לו 0. כשמשימה מסתיימת, מורידים 1 מכל מי שמחכה לה. מי שהגיע ל-0 נכנס לתור. זה **Kahn\'s Algorithm**.'],
          ['Cycle', 'אם סיימנו פחות משימות ממה שיש, השאר מחכות זו לזו.'],
        ],
        tradeoff: 'הסיבוכיות O(V + E). אפשר גם ב-DFS, אבל כאן קל יותר להריץ במקביל: כל מי שבתור באותו רגע יכול לרוץ יחד.',
        code: `
const needs = { shoes: ['socks', 'pants'], pants: [], socks: [], jacket: ['pants'] };
const ready = Object.keys(needs).filter((task) => needs[task].length === 0);
console.log('can start now: ' + ready.join(', '));`,
        notes: 'שתי משימות יכולות להתחיל מיד, ובמקביל. אחרי ש-`pants` מסתיימת, `jacket` משתחררת.',
        pitfalls: [
          ['כיוון הפוך', 'הנעליים לפני הגרביים.', 'בלבלו "תלוי ב" עם "משחרר את".', 'בנה מפה ממשימה אל מי שמחכה לה.'],
          ['התעלמות ממעגל', 'רשימה חלקית שנראית תקינה.', 'לא השוו אורכים.', 'בדוק שכל המשימות יצאו.'],
        ],
        terms: [['Topological Sort', 'סדר שבו כל תלות מופיעה קודם.'], ['DAG', 'גרף מכוון בלי מעגלים.'], ['In-degree', 'מספר החצים שנכנסים לצומת.'], ['Cycle', 'שרשרת תלויות שחוזרת להתחלה.']],
        exercise: 'כתוב `order(needs)`. `needs` ממפה משימה לרשימת המשימות שחייבות לבוא לפניה, וכל משימה מופיעה כמפתח. החזר סדר תקין, או `null` אם יש מעגל. כשכמה משימות מוכנות, קח קודם את זו שהייתה מוכנה ראשונה; בין משימות שמוכנות באותו רגע, לפי סדר המפתחות.',
        checks: ['תלויות קודם', 'מעגל מחזיר null', 'סדר קבוע'],
        hints: ['`open[task] = needs[task].length`.', 'עבור על התור עם `for (const task of queue)`; מותר להוסיף אליו תוך כדי.', 'לכל משימה אחרת שדורשת את `task`, הורד 1 ואם הגיע ל-0 הוסף.'],
        solution: 'הגרסה הזו עוברת על כל המשימות לכל משימה, וזה O(V²). בראיון ציין שמפה הפוכה של "מי מחכה לי" מורידה את זה ל-O(V + E).',
        lab: {
          lang: 'javascript',
          starter: `
function order(needs) {
  return Object.keys(needs);
}`,
          solution: `
function order(needs) {
  const tasks = Object.keys(needs);
  const open = Object.fromEntries(tasks.map((task) => [task, needs[task].length]));
  const queue = tasks.filter((task) => open[task] === 0);
  for (const done of queue) {
    for (const task of tasks) {
      if (needs[task].includes(done) && --open[task] === 0) queue.push(task);
    }
  }
  return queue.length === tasks.length ? queue : null;
}`,
          tests: [{ name: 'שרשרת הפוכה', expr: "order({ deploy: ['build'], build: ['test'], test: [] })", expect: ['test', 'build', 'deploy'] }, { name: 'שתי תלויות', expr: "order({ shoes: ['socks', 'pants'], pants: [], socks: [], jacket: ['pants'] })", expect: ['pants', 'socks', 'jacket', 'shoes'] }, { name: 'מעגל', expr: "order({ a: ['b'], b: ['a'], c: [] })", expect: null }, { name: 'ריק', expr: 'order({})', expect: [] }],
        },
        quiz: [
          ['מתי אין סדר טופולוגי?', ['כשיש יותר מ-100 משימות', 'כשמשימה בלי תלויות', 'כשיש מעגל'], 2, 'אף משימה במעגל לא יכולה להתחיל.'],
          ['מה מכניסים לתור בהתחלה?', ['משימות בלי תלויות פתוחות', 'את כולן', 'את האחרונה'], 0, 'רק הן יכולות להתחיל.'],
          ['איפה משתמשים בזה?', ['בחיפוש טקסט', 'ב-Build וב-CI', 'בהצפנה'], 1, 'שם משימות תלויות זו בזו.'],
        ],
      }),
    ],
  },
];
