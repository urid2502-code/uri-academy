import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'javascript', title: 'main.js' }, ...w });

export const systemDesignModules: Module[] = [
  {
    id: 'sd-basics', number: 1, stage: 1, icon: 'layout', tone: 'indigo',
    title: 'לחשוב על מערכת', short: 'דרישות ועומס', tagline: 'שאלות, מספרים וחלוקת עבודה בין שרתים.',
    why: 'בראיון ובעבודה בודקים איך אתה מגיע להחלטה. מספרים פשוטים ושאלות טובות שווים יותר משמות של טכנולוגיות.',
    outcomes: ['להפוך בקשה עמומה לדרישות', 'לאמוד בקשות לשנייה ואחסון', 'לחלק מפתחות בין שרתים', 'לממש LRU Cache'],
    lessons: [
      lesson({
        id: 'l1', title: 'דרישות והערכת עומס', summary: 'הופכים "תבנה לי צ׳אט" למספרים שאפשר לתכנן לפיהם.', minutes: 40, level: 'intermediate',
        intro: 'לפני שמתכננים מטבח שואלים כמה סועדים יש. "מסעדה" יכולה להיות 20 איש או 2,000. **System Design** מתחיל אותו דבר: מה המערכת עושה, לכמה אנשים, וכמה מהר. רק אז מציירים קופסאות.',
        steps: [
          ['דרישות', 'פונקציונליות: מה המשתמש עושה. לא פונקציונליות: זמינות, זמן תגובה, עקביות, עלות. אמור במפורש מה **לא** בונים.'],
          ['הערכה', 'ביום יש 86,400 שניות. עשרה מיליון בקשות ביום הן כ-116 לשנייה בממוצע, ובשיא נניח פי 3 עד 5. אחסון: גודל רשומה × כמות × שמירה × עותקים.'],
          ['החלטה', 'המספר משנה את התכנון. 100 כתיבות לשנייה נכנסות למסד אחד. 100,000 דורשות חלוקה או תור.'],
        ],
        tradeoff: 'עגל בכוונה. בראיון חשוב סדר הגודל וההנחה שאמרת בקול, לא הספרה השלישית.',
        code: `
const dailyUsers = 2_000_000;
const messagesPerUser = 20;
const perDay = dailyUsers * messagesPerUser;
const average = perDay / 86_400;

console.log('per day: ' + perDay);
console.log('average/s: ' + Math.round(average));
console.log('peak/s: ' + Math.round(average * 4));
console.log('GB/day: ' + (perDay * 500) / 1e9);`,
        notes: '40 מיליון הודעות ביום הן כ-463 לשנייה, ובשיא משוער פי 4 כ-1,850. בגודל 500 בתים זה 20GB ביום לפני עותקים ואינדקסים.',
        pitfalls: [
          ['מתחילים מ-Kafka', 'אי אפשר להסביר למה הוא שם.', 'בחרו כלי לפני בעיה.', 'קשר כל רכיב לדרישה או למספר.'],
          ['תכנון לפי ממוצע', 'המערכת נופלת בערב.', 'לא הביאו שיא בחשבון.', 'הכפל בפקטור שיא ואמור מהו.'],
        ],
        terms: [['QPS', 'מספר בקשות לשנייה.'], ['Peak Factor', 'פי כמה השיא גבוה מהממוצע.'], ['Functional Requirement', 'מה המערכת עושה.'], ['Non-Functional Requirement', 'כמה טוב: מהירות, זמינות, עלות.']],
        exercise: 'כתוב `estimate({ users, actions, peak, bytes, days, copies })`. החזר `{ avg, peak, gb }`: בקשות לשנייה בממוצע, בשיא (הממוצע **לפני עיגול** כפול `peak`), ואחסון ב-GB (`1e9`) לכל תקופת השמירה כולל עותקים. עגל כל ערך למעלה.',
        checks: ['86,400 שניות ביום', 'השיא מחושב לפני עיגול', 'עותקים וימים נכללים'],
        hints: ['`const perDay = users * actions`.', 'אחסון: `perDay * bytes * days * copies / 1e9`.', '`Math.ceil` רק בסוף.'],
        solution: 'עיגול מוקדם מגדיל את הטעות. לכן שומרים ממוצע מדויק ומעגלים רק את התוצאות.',
        lab: {
          lang: 'javascript',
          starter: `
function estimate({ users, actions, peak, bytes, days, copies }) {
  const avg = Math.ceil(users * actions / 24);
  return { avg, peak: avg * peak, gb: bytes };
}`,
          solution: `
function estimate({ users, actions, peak, bytes, days, copies }) {
  const perDay = users * actions;
  const avg = perDay / 86_400;
  return {
    avg: Math.ceil(avg),
    peak: Math.ceil(avg * peak),
    gb: Math.ceil((perDay * bytes * days * copies) / 1e9),
  };
}`,
          tests: [{ name: 'מערכת צ׳אט', expr: 'estimate({ users: 2000000, actions: 20, peak: 4, bytes: 500, days: 30, copies: 3 })', expect: { avg: 463, peak: 1852, gb: 1800 } }, { name: 'מערכת קטנה', expr: 'estimate({ users: 100, actions: 10, peak: 5, bytes: 1000, days: 365, copies: 1 })', expect: { avg: 1, peak: 1, gb: 1 } }],
        },
        quiz: [
          ['מה שואלים קודם?', ['איזה מסד', 'מה המשתמש עושה וכמה משתמשים יש', 'איזו שפה'], 1, 'הדרישות קובעות את הרכיבים.'],
          ['מיליון בקשות ביום הן בערך…', ['12 לשנייה', '1,000 לשנייה', '100,000 לשנייה'], 0, 'מיליון חלקי 86,400.'],
          ['איזו דרישה אינה פונקציונלית?', ['שליחת הודעה', 'מחיקת הודעה', 'תגובה תוך 200ms'], 2, 'היא אומרת כמה טוב, לא מה.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Consistent Hashing', summary: 'מוסיפים שרת בלי להזיז את כל הנתונים.', minutes: 50, level: 'advanced',
        intro: 'חילקת 1,000 תיקים בין 4 ארונות לפי "מספר התיק מודולו 4". קנית ארון חמישי, ועכשיו כמעט כל התיקים במקום הלא נכון. **Consistent Hashing** מסדר ארונות ותיקים על מעגל, ולכן ארון חדש לוקח רק מהשכן שלו.',
        steps: [
          ['הבעיה', 'ב-`hash % n`, שינוי של `n` מ-4 ל-5 מזיז בערך 80% מהמפתחות. ב-Cache זה אומר גל של פניות למסד.'],
          ['המעגל', 'לכל שרת מיקום על המעגל. מפתח שייך לשרת הראשון שנמצא במיקום שלו או אחריו, ואחרי הסוף חוזרים להתחלה.'],
          ['Virtual Nodes', 'נותנים לכל שרת הרבה מיקומים כדי שהחלוקה תהיה שווה, וכשהוא נופל העומס מתחלק בין כולם.'],
        ],
        tradeoff: 'זה לא פותר **Hot Key**: מפתח אחד של ידוען עדיין יושב על שרת אחד. שם צריך עותקים או Cache מקומי.',
        code: `
const keys = Array.from({ length: 1000 }, (_, i) => i * 7919);
const moved = keys.filter((key) => key % 4 !== key % 5).length;
console.log('moved with modulo: ' + moved + ' of 1000');`,
        notes: 'מעבר מ-4 ל-5 שרתים הזיז כ-800 מפתחות. במעגל, בממוצע, זז רק החלק של השרת החדש: כחמישית.',
        pitfalls: [
          ['מיקום אחד לכל שרת', 'שרת אחד מקבל חצי מהעומס.', 'הרווחים על המעגל אקראיים.', 'השתמש ב-Virtual Nodes.'],
          ['שכחת לחזור להתחלה', 'מפתח בסוף המעגל בלי שרת.', 'אין מיקום גדול ממנו.', 'אם לא נמצא, קח את הראשון.'],
        ],
        terms: [['Consistent Hashing', 'חלוקה שבה שינוי במספר השרתים מזיז מעט מפתחות.'], ['Virtual Node', 'מיקום נוסף של אותו שרת על המעגל.'], ['Shard', 'חלק מהנתונים שיושב על שרת אחד.'], ['Hot Key', 'מפתח שמקבל חלק חריג מהעומס.']],
        exercise: 'כתוב `serverFor(position, ring)`. `ring` הוא מערך לא ממוין של `{ at, server }`. החזר את השרת עם ה-`at` הקטן ביותר שגדול או שווה ל-`position`. אם אין כזה, חזור לתחילת המעגל. אל תשנה את `ring`.',
        checks: ['מיקום מדויק', 'חזרה להתחלה', 'הקלט לא משתנה'],
        hints: ['`[...ring].sort((a, b) => a.at - b.at)`.', '`find` ואז `?? sorted[0]`.'],
        solution: 'הוספת שרת במיקום 60 משנה רק מפתחות שבין השכן הקודם ל-60. מערכת אמיתית שומרת את המעגל ממוין ומחפשת בחיפוש בינארי.',
        lab: {
          lang: 'javascript',
          starter: `
function serverFor(position, ring) {
  return ring[position % ring.length].server;
}

const ring = Object.freeze([{ at: 80, server: 'C' }, { at: 20, server: 'A' }, { at: 50, server: 'B' }]);`,
          solution: `
function serverFor(position, ring) {
  const sorted = [...ring].sort((a, b) => a.at - b.at);
  const next = sorted.find((node) => node.at >= position) ?? sorted[0];
  return next.server;
}

const ring = Object.freeze([{ at: 80, server: 'C' }, { at: 20, server: 'A' }, { at: 50, server: 'B' }]);`,
          tests: [{ name: 'השרת הבא', expr: '[5, 20, 21, 79].map((p) => serverFor(p, ring))', expect: ['A', 'A', 'B', 'C'] }, { name: 'חזרה להתחלה', expr: 'serverFor(95, ring)', expect: 'A' }, { name: 'שרת חדש מזיז מעט', expr: "Array.from({ length: 100 }, (_, p) => p).filter((p) => serverFor(p, ring) !== serverFor(p, [...ring, { at: 60, server: 'D' }])).length", expect: 10 }],
        },
        quiz: [
          ['מה הבעיה ב-`hash % n`?', ['הוא איטי', 'שינוי `n` מזיז כמעט הכול', 'הוא לא עובד עם טקסט'], 1, 'כל מפתח מחושב מחדש.'],
          ['למה Virtual Nodes?', ['חלוקה שווה יותר', 'אבטחה', 'פחות קוד'], 0, 'הרבה מיקומים מאזנים את הרווחים.'],
          ['ידוען אחד מקבל חצי מהתעבורה. מה עוזר?', ['עוד מיקום במעגל', 'Hash אחר', 'עותקים של המפתח או Cache'], 2, 'מפתח יחיד תמיד נופל על שרת אחד.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'LRU Cache', summary: 'שאלת הראיון הקלאסית, וגם הדרך שבה Cache מחליט מה לזרוק.', minutes: 45, level: 'intermediate',
        intro: 'על שולחן קטן יש מקום לשלושה ספרים. כשמגיע רביעי, מחזירים למדף את זה שלא נגעת בו הכי הרבה זמן. זה **LRU**: Least Recently Used.',
        steps: [
          ['Get', 'קריאה היא שימוש, ולכן היא מעבירה את הפריט לסוף התור.'],
          ['Set', 'מכניסים או מעדכנים. אם עברנו את הקיבולת, זורקים את הראשון.'],
          ['המבנה', '`Map` ב-JavaScript שומר את סדר ההכנסה. מחיקה והכנסה מחדש מעבירות לסוף, ולכן שתי הפעולות ב-O(1). בשפות אחרות בונים Hash Map עם רשימה מקושרת דו-כיוונית.'],
        ],
        tradeoff: 'LRU נשבר בסריקה: מעבר חד-פעמי על מיליון פריטים מוציא את כל הפופולריים. לכן יש גם **LFU**, שסופר שימושים.',
        code: `
const map = new Map([['a', 1], ['b', 2], ['c', 3]]);
const value = map.get('a');
map.delete('a');
map.set('a', value);

console.log([...map.keys()].join(','));
console.log(map.keys().next().value);`,
        notes: 'אחרי השימוש ב-`a` הסדר הוא `b,c,a`, והראשון בתור לזריקה הוא `b`.',
        pitfalls: [
          ['קריאה שלא מעדכנת סדר', 'פריט פופולרי נזרק.', 'נבנה FIFO ולא LRU.', 'העבר לסוף גם ב-`get`.'],
          ['בדיקה לפי ערך', 'ערך `0` נחשב חסר.', '`if (map.get(key))`.', 'השתמש ב-`map.has(key)`.'],
        ],
        terms: [['LRU', 'זורקים את מה שלא היה בשימוש הכי הרבה זמן.'], ['LFU', 'זורקים את מה שהיה בשימוש הכי מעט פעמים.'], ['Eviction', 'הוצאת פריט כדי לפנות מקום.'], ['Hit Rate', 'אחוז הבקשות שנענו מה-Cache.']],
        exercise: 'השלם את `class LRU` עם `constructor(capacity)`, ‏`get(key)` שמחזיר את הערך או `undefined`, ו-`set(key, value)`. גם קריאה וגם עדכון נחשבים שימוש.',
        checks: ['קריאה מצילה מזריקה', 'עדכון לא מגדיל את הכמות', 'ערך 0 נשמר'],
        hints: ['ב-`get`: אם `has`, שלוף, מחק והכנס שוב.', 'ב-`set`: מחק קודם את המפתח ואז הכנס.', 'הישן ביותר: `this.items.keys().next().value`.'],
        solution: 'מחיקה לפני הכנסה גורמת גם לעדכון להיחשב שימוש, ומונעת בדיקה נפרדת.',
        lab: {
          lang: 'javascript',
          starter: `
class LRU {
  constructor(capacity) {
    this.capacity = capacity;
    this.items = new Map();
  }
  get(key) {
    return this.items.get(key);
  }
  set(key, value) {
    this.items.set(key, value);
  }
}

const play = (capacity, steps) => {
  const cache = new LRU(capacity);
  return steps.map(([key, value]) => (value === undefined ? cache.get(key) ?? null : (cache.set(key, value), 'set')));
};`,
          solution: `
class LRU {
  constructor(capacity) {
    this.capacity = capacity;
    this.items = new Map();
  }
  get(key) {
    if (!this.items.has(key)) return undefined;
    const value = this.items.get(key);
    this.items.delete(key);
    this.items.set(key, value);
    return value;
  }
  set(key, value) {
    this.items.delete(key);
    this.items.set(key, value);
    if (this.items.size > this.capacity) {
      this.items.delete(this.items.keys().next().value);
    }
  }
}

const play = (capacity, steps) => {
  const cache = new LRU(capacity);
  return steps.map(([key, value]) => (value === undefined ? cache.get(key) ?? null : (cache.set(key, value), 'set')));
};`,
          tests: [{ name: 'הישן נזרק', expr: "play(2, [['a', 1], ['b', 2], ['c', 3], ['a'], ['b']])", expect: ['set', 'set', 'set', null, 2] }, { name: 'קריאה מצילה', expr: "play(2, [['a', 1], ['b', 2], ['a'], ['c', 3], ['a'], ['b']])", expect: ['set', 'set', 1, 'set', 1, null] }, { name: 'עדכון הוא שימוש', expr: "play(2, [['a', 1], ['b', 2], ['a', 0], ['c', 3], ['a'], ['b']])", expect: ['set', 'set', 'set', 'set', 0, null] }],
        },
        quiz: [
          ['קיבולת 2: set a, set b, get a, set c. מי נזרק?', ['a', 'c', 'b'], 2, '`a` היה בשימוש אחרי `b`.'],
          ['מה הסיבוכיות של `get` כאן?', ['O(1)', 'O(n)', 'O(log n)'], 0, 'פעולות `Map` הן בזמן קבוע בממוצע.'],
          ['מה מזיק ל-LRU?', ['קריאות חוזרות', 'סריקה חד-פעמית של הכול', 'ערכים קטנים'], 1, 'היא דוחקת החוצה פריטים פופולריים.'],
        ],
      }),
    ],
  },
  {
    id: 'sd-reliable', number: 2, stage: 2, icon: 'radio', tone: 'orange',
    title: 'מערכת ששורדת תקלות', short: 'כשלים והיקף', tagline: 'Circuit Breaker, ‏Fan-out ופרויקט התראות.',
    why: 'במערכת גדולה תמיד משהו שבור. ההבדל בין Junior ל-Senior הוא מה שתוכנן לרגע הזה.',
    outcomes: ['לעצור תקלה לפני שהיא מתפשטת', 'לבחור בין Fan-out בכתיבה לקריאה', 'לתכנן התראות בלי כפילויות', 'להציג פשרות בראיון'],
    lessons: [
      lesson({
        id: 'l1', title: 'Circuit Breaker ו-Backpressure', summary: 'מפסיקים לפנות לשירות שנפל, ונותנים לו להתאושש.', minutes: 45, level: 'advanced',
        intro: 'כשיש קצר, המפסק בבית קופץ ומגן על שאר הבית. **Circuit Breaker** עושה אותו דבר: אחרי כמה כשלים הוא מחזיר שגיאה מיד, במקום לתת לכל בקשה לחכות 30 שניות לשירות שלא יענה.',
        steps: [
          ['Closed', 'הכול עובר. סופרים כשלים רצופים, והצלחה מאפסת.'],
          ['Open', 'אחרי סף של כשלים נכשלים מיד בלי לפנות. כך Threads וחיבורים לא נתפסים, והתקלה לא מתפשטת.'],
          ['Half-Open', 'אחרי זמן צינון נותנים לבקשה אחת לנסות. הצלחה סוגרת, וכישלון פותח שוב.'],
        ],
        tradeoff: 'Breaker עובד יחד עם Timeout, ‏Retry עם Jitter ותור מוגבל. Retry בלי גבול הופך תקלה קטנה להתקפה על עצמך. **Backpressure** אומר לשולח להאט, למשל עם `429`.',
        code: `
const attempts = 3;
const layers = 4;
console.log('one click becomes ' + attempts ** layers + ' calls');

const delays = [0, 1, 2, 3].map((n) => Math.min(1000, 100 * 2 ** n));
console.log(delays.join(', '));`,
        notes: 'ארבע שכבות שכל אחת מנסה 3 פעמים הופכות לחיצה אחת ל-81 פניות. לכן מנסים שוב בשכבה אחת בלבד. השורה השנייה היא המתנה שגדלה עד תקרה; במערכת אמיתית מוסיפים לה אקראיות.',
        pitfalls: [
          ['Retry בכל שכבה', 'העומס מוכפל בזמן תקלה.', 'כל שירות מנסה לבד.', 'בחר שכבה אחת וקבע תקציב.'],
          ['שגיאת קלט נספרת', 'משתמש אחד פותח את המפסק לכולם.', '`400` נחשב כשל של השירות.', 'ספור רק Timeouts ו-`5xx`.'],
        ],
        terms: [['Circuit Breaker', 'עוצר פניות לשירות שנכשל שוב ושוב.'], ['Backpressure', 'איתות לשולח להאט.'], ['Cascading Failure', 'תקלה אחת שמפילה שירותים נוספים.'], ['Jitter', 'אקראיות בהמתנה כדי שלא כולם ינסו יחד.']],
        exercise: 'כתוב `createBreaker(call, { failures, cooldown, now })` עם `async run()`. אחרי `failures` כשלים **רצופים** המפסק נפתח וזורק `Error("open")` בלי לקרוא ל-`call`. אחרי `cooldown` אלפיות שנייה (כולל) מותר ניסיון: הצלחה סוגרת, וכישלון פותח לעוד `cooldown`.',
        checks: ['פתוח לא קורא לשירות', 'הצלחה מאפסת', 'כישלון בניסיון פותח מיד'],
        hints: ['שמור `count` ו-`openedAt` (או `null`).', 'פתוח אם `openedAt !== null && now() - openedAt < cooldown`.', 'בכישלון: הגדל `count`, ואם הוא הגיע לסף עדכן `openedAt = now()`.'],
        solution: 'אחרי הצינון `count` עדיין בסף, ולכן כישלון אחד פותח שוב. במערכת עם מקביליות מגבילים גם את מספר הניסיונות ב-Half-Open.',
        lab: {
          lang: 'javascript',
          starter: `
function createBreaker(call, { failures, cooldown, now }) {
  return {
    async run() {
      return call();
    },
  };
}

let time = 0;
let calls = 0;
let healthy = false;
const service = async () => { calls++; if (!healthy) throw new Error('down'); return 'ok'; };
const make = () => createBreaker(service, { failures: 2, cooldown: 100, now: () => time });
const attempt = (breaker) => breaker.run().catch((e) => e.message);`,
          solution: `
function createBreaker(call, { failures, cooldown, now }) {
  let count = 0;
  let openedAt = null;
  return {
    async run() {
      if (openedAt !== null && now() - openedAt < cooldown) throw new Error('open');
      try {
        const result = await call();
        count = 0;
        openedAt = null;
        return result;
      } catch (error) {
        count++;
        if (count >= failures) openedAt = now();
        throw error;
      }
    },
  };
}

let time = 0;
let calls = 0;
let healthy = false;
const service = async () => { calls++; if (!healthy) throw new Error('down'); return 'ok'; };
const make = () => createBreaker(service, { failures: 2, cooldown: 100, now: () => time });
const attempt = (breaker) => breaker.run().catch((e) => e.message);`,
          tests: [{ name: 'נפתח אחרי שני כשלים', expr: 'await (async () => { const b = make(); return [await attempt(b), await attempt(b), await attempt(b), calls]; })()', expect: ['down', 'down', 'open', 2] }, { name: 'מתאושש אחרי צינון', expr: 'await (async () => { const b = make(); await attempt(b); await attempt(b); time = 100; healthy = true; return [await attempt(b), await attempt(b)]; })()', expect: ['ok', 'ok'] }, { name: 'ניסיון כושל פותח שוב', expr: 'await (async () => { const b = make(); await attempt(b); await attempt(b); time = 100; return [await attempt(b), await attempt(b)]; })()', expect: ['down', 'open'] }, { name: 'הצלחה מאפסת', expr: 'await (async () => { const b = make(); await attempt(b); healthy = true; await attempt(b); healthy = false; return [await attempt(b), await attempt(b), await attempt(b)]; })()', expect: ['down', 'down', 'open'] }],
        },
        quiz: [
          ['מה עושה מפסק פתוח?', ['נכשל מיד בלי לפנות', 'מנסה שוב מהר', 'מוחק את התור'], 0, 'כך משאבים לא נתפסים בהמתנה.'],
          ['3 ניסיונות ב-3 שכבות. כמה פניות מלחיצה אחת?', ['9', '27', '3'], 1, 'כל שכבה מכפילה פי 3.'],
          ['איזו שגיאה לא אמורה להיספר?', ['Timeout', '`503`', '`400`'], 2, 'הבקשה שגויה, השירות תקין.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'פיד חברתי: Fan-out', summary: 'מחשבים את הפיד בכתיבה או בקריאה?', minutes: 45, level: 'advanced',
        intro: 'עיתון אפשר לחלק לכל תיבת דואר בבוקר, או להניח בקיוסק ולתת לכל אחד לבוא לקחת. חלוקה מראש מהירה לקורא ויקרה לשולח. זו כל השאלה בתכנון **Feed**.',
        steps: [
          ['Fan-out on Write', 'פוסט חדש נכתב לתיבה של כל עוקב. קריאה מהירה מאוד, אבל פוסט של מי שיש לו 10 מיליון עוקבים הוא 10 מיליון כתיבות.'],
          ['Fan-out on Read', 'שומרים פוסט פעם אחת, ובקריאה ממזגים את האחרונים מכל מי שעוקבים אחריו. הכתיבה זולה, והקריאה איטית יותר.'],
          ['Hybrid', 'רוב המשתמשים בכתיבה, וחשבונות ענק בקריאה. שומרים בתיבה רק מזהים, ומתקנים מחיקות והרשאות בזמן הקריאה.'],
        ],
        tradeoff: 'בחר לפי היחס בין קריאות לכתיבות ולפי ההתפלגות של מספר העוקבים, לא לפי הממוצע שלה.',
        code: `
const followers = [120, 80, 10_000_000];
const LIMIT = 100_000;
for (const count of followers) {
  console.log(count + ' followers: ' + (count > LIMIT ? 'merge on read' : count + ' inbox writes'));
}`,
        notes: 'הסף הוא החלטה תפעולית שבודקים במדידה. חשבון אחד גדול שווה יותר כתיבות מכל שאר המערכת.',
        pitfalls: [
          ['כתיבה לכולם בתוך הבקשה', 'פרסום לוקח דקות.', 'העבודה סינכרונית.', 'שמור את הפוסט, החזר תשובה ושלח לתור.'],
          ['פוסט מחוק נשאר בפיד', 'משתמשים רואים תוכן שהוסר.', 'התיבה מכילה עותק.', 'שמור מזהים וסנן בקריאה.'],
        ],
        terms: [['Fan-out', 'הפצת אירוע אחד ליעדים רבים.'], ['Inbox', 'רשימה מוכנה מראש לכל משתמש.'], ['K-way Merge', 'מיזוג כמה רשימות ממוינות.'], ['Read-heavy', 'מערכת עם הרבה יותר קריאות מכתיבות.']],
        exercise: 'כתוב `buildFeed(inbox, bigAccounts, hidden, limit)`. `inbox` הוא מערך פוסטים, ו-`bigAccounts` מערך של מערכי פוסטים. כל פוסט הוא `{ id, at }`. מזג הכול, הסר כפילויות לפי `id` ומזהים שב-`hidden`, מיין מהחדש לישן (בתיקו לפי `id` מהגבוה), והחזר עד `limit` מזהים.',
        checks: ['סינון לפני חיתוך', 'בלי כפילויות', 'סדר יציב בתיקו'],
        hints: ['`[...inbox, ...bigAccounts.flat()]`.', '`new Map(posts.map((p) => [p.id, p]))` מסיר כפילויות.', 'קודם סנן, אחר כך `slice`.'],
        solution: 'אם חותכים לפני הסינון, פוסט מוסתר תופס מקום והעמוד יוצא קצר.',
        lab: {
          lang: 'javascript',
          starter: `
function buildFeed(inbox, bigAccounts, hidden, limit) {
  return inbox.slice(0, limit).map((post) => post.id);
}

const inbox = [{ id: 1, at: 10 }, { id: 4, at: 40 }];
const big = [[{ id: 3, at: 30 }, { id: 5, at: 40 }], [{ id: 4, at: 40 }]];`,
          solution: `
function buildFeed(inbox, bigAccounts, hidden, limit) {
  const unique = new Map([...inbox, ...bigAccounts.flat()].map((post) => [post.id, post]));
  return [...unique.values()]
    .filter((post) => !hidden.includes(post.id))
    .sort((a, b) => b.at - a.at || b.id - a.id)
    .slice(0, limit)
    .map((post) => post.id);
}

const inbox = [{ id: 1, at: 10 }, { id: 4, at: 40 }];
const big = [[{ id: 3, at: 30 }, { id: 5, at: 40 }], [{ id: 4, at: 40 }]];`,
          tests: [{ name: 'מיזוג וסדר', expr: 'buildFeed(inbox, big, [], 10)', expect: [5, 4, 3, 1] }, { name: 'מוסתר לא תופס מקום', expr: 'buildFeed(inbox, big, [5], 2)', expect: [4, 3] }, { name: 'ריק', expr: 'buildFeed([], [], [], 5)', expect: [] }],
        },
        quiz: [
          ['מתי עדיף Fan-out בקריאה?', ['למי שיש 50 עוקבים', 'לחשבון עם מיליוני עוקבים', 'תמיד'], 1, 'כך נמנעים ממיליוני כתיבות לפוסט.'],
          ['מה כדאי לשמור ב-Inbox?', ['את כל תוכן הפוסט', 'תמונות', 'מזהי פוסטים'], 2, 'כך מחיקה ועריכה נכונות גם בפיד.'],
          ['איפה מבצעים את ההפצה?', ['ב-Worker שקורא מתור', 'בתוך בקשת הפרסום', 'בדפדפן'], 0, 'המשתמש לא מחכה לה.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'פרויקט: שירות התראות', summary: 'מדרישות ועד שליחה בלי כפילויות, כמו בראיון של 45 דקות.', minutes: 60, level: 'advanced',
        intro: 'דואר רשום: צריך לשלוח, לדעת אם הגיע, לנסות שוב אם לא, ולא להעיר אף אחד ב-3 בלילה. **Notification Service** נראה פשוט, ומתחתיו יש תור, העדפות, ניסיונות חוזרים וכפילויות.',
        steps: [
          ['API ונתונים', '`POST /notifications` עם `Idempotency-Key` מחזיר `202`. הטבלאות: `notifications`, ‏`preferences`, ‏`deliveries` עם אילוץ ייחודי על התראה, משתמש וערוץ.'],
          ['זרימה', 'השירות שומר ב-Outbox, ‏Worker בודק העדפות ושעות שקט ושולח לתור נפרד לכל ערוץ. כך תקלה ב-SMS לא עוצרת Email.'],
          ['כשלים ומדידה', 'שגיאה זמנית: ניסיון חוזר. קבועה, כמו מספר לא קיים: עוצרים. אחרי התקרה: DLQ. מודדים זמן עד מסירה ואחוז כישלון לכל ספק.'],
        ],
        tradeoff: 'אין "בדיוק פעם אחת" מול ספק חיצוני. אם נפלנו אחרי השליחה ולפני הרישום, לא נדע. לכן שולחים לספק מפתח Idempotency, אם הוא תומך, ובוחרים מה גרוע יותר: כפילות או החמצה.',
        code: `
const sent = new Set();
function deliver(id, channel) {
  const key = id + ':' + channel;
  if (sent.has(key)) return 'duplicate';
  sent.add(key);
  return 'sent';
}
console.log(deliver('n1', 'email'), deliver('n1', 'email'), deliver('n1', 'sms'));`,
        notes: 'המפתח כולל ערוץ, ולכן Email ו-SMS הם שתי מסירות שונות. במערכת אמיתית הבדיקה היא אילוץ ייחודי במסד, לא `Set` בזיכרון.',
        pitfalls: [
          ['תור אחד לכל הערוצים', 'ספק SMS איטי מעכב הכול.', 'אין בידוד.', 'תור ו-Workers נפרדים לכל ערוץ.'],
          ['קוד אימות בשעות שקט', 'המשתמש לא מצליח להתחבר.', 'כל ההתראות קיבלו אותו כלל.', 'הגדר התראה דחופה שעוקפת שעות שקט.'],
        ],
        terms: [['Notification Service', 'שירות ששולח הודעות בכמה ערוצים.'], ['Quiet Hours', 'שעות שבהן לא מפריעים.'], ['Transient Error', 'שגיאה זמנית שניסיון חוזר יכול לפתור.'], ['Delivery Status', 'מצב המסירה בכל ערוץ.']],
        exercise: 'כתוב `nextStep({ urgent, optedOut, hour, attempts, error, maxAttempts })` שמחזירה: `"drop"` אם המשתמש ביטל ואין דחיפות, או אם `error` הוא `"permanent"`. `"dlq"` אם `attempts >= maxAttempts`. `"wait"` אם השעה בין 22 ל-7 (22 כולל, 7 לא) ואין דחיפות. אחרת `"send"`. בדוק לפי הסדר הזה.',
        checks: ['דחוף עוקף שעות שקט', 'טווח שחוצה חצות', 'שגיאה קבועה לא מנסים שוב'],
        hints: ['טווח שחוצה חצות: `hour >= 22 || hour < 7`.', 'כתוב את התנאים לפי הסדר, כל אחד עם `return`.'],
        solution: 'הסדר הוא החלטה עסקית: ביטול ושגיאה קבועה לפני הכול, כי אין טעם לחכות או לנסות. בראיון, אמור את הסדר בקול והסבר אותו.',
        lab: {
          lang: 'javascript',
          starter: `
function nextStep({ urgent, optedOut, hour, attempts, error, maxAttempts }) {
  if (hour >= 22 && hour < 7) return 'wait';
  return 'send';
}

const step = (more) => nextStep({ urgent: false, optedOut: false, hour: 12, attempts: 0, error: null, maxAttempts: 3, ...more });`,
          solution: `
function nextStep({ urgent, optedOut, hour, attempts, error, maxAttempts }) {
  if (optedOut && !urgent) return 'drop';
  if (error === 'permanent') return 'drop';
  if (attempts >= maxAttempts) return 'dlq';
  if (!urgent && (hour >= 22 || hour < 7)) return 'wait';
  return 'send';
}

const step = (more) => nextStep({ urgent: false, optedOut: false, hour: 12, attempts: 0, error: null, maxAttempts: 3, ...more });`,
          tests: [{ name: 'רגיל', expr: 'step({})', expect: 'send' }, { name: 'שעות שקט', expr: '[21, 22, 0, 6, 7].map((hour) => step({ hour }))', expect: ['send', 'wait', 'wait', 'wait', 'send'] }, { name: 'דחוף', expr: 'step({ urgent: true, hour: 3, optedOut: true })', expect: 'send' }, { name: 'ביטול ושגיאה קבועה', expr: "[step({ optedOut: true }), step({ error: 'permanent', attempts: 1 })]", expect: ['drop', 'drop'] }, { name: 'נגמרו הניסיונות', expr: "[step({ attempts: 2, error: 'transient' }), step({ attempts: 3, error: 'transient', hour: 23 })]", expect: ['send', 'dlq'] }],
        },
        quiz: [
          ['למה תור לכל ערוץ?', ['כדי שתקלה בערוץ אחד לא תעצור אחרים', 'כי Redis דורש', 'כדי לחסוך קוד'], 0, 'זה בידוד כשלים.'],
          ['מספר טלפון לא קיים. מה עושים?', ['מנסים עד שיצליח', 'שולחים לתור ראשי שוב', 'מפסיקים, כי זו שגיאה קבועה'], 2, 'ניסיון חוזר לא ישנה דבר.'],
          ['מה מחזיר ה-API אחרי ששמר את הבקשה בתור?', ['`404`', '`202`', '`500`'], 1, 'התקבל, ויטופל בהמשך.'],
        ],
      }),
    ],
  },
];
