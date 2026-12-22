import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'javascript', title: 'main.js' }, ...w });

export const seniorModules: Module[] = [
  {
    id: 'm11', number: 11, stage: 3, icon: 'workflow', tone: 'teal',
    title: 'מסירה בטוחה: CI/CD, Flags ו-Cache', short: 'CI/CD ופריסה', tagline: 'איך שינוי קטן מגיע ללקוחות מהר, ואיך חוזרים אחורה כשהוא שבור.',
    why: 'צוותים כותבים היום יותר קוד בעזרת סוכנים. מי שיודע לבדוק, לפרוס בהדרגה ולחזור אחורה הוא מי שסומכים עליו ב-Production.',
    outcomes: ['לתכנן Pipeline שעוצר שינוי שבור', 'להפריד בין Deploy ל-Release עם Feature Flag', 'לממש Cache-Aside עם TTL', 'למנוע Cache Stampede'],
    lessons: [
      lesson({
        id: 'l1', title: 'Pipeline של CI/CD', summary: 'מגדירים מה רץ אחרי מה, ומה לא רץ כשמשהו נכשל.', minutes: 40, level: 'intermediate',
        intro: 'לפני המראה עוברים על רשימת בדיקות. אם סעיף אחד נכשל, לא ממריאים, גם אם הטייס בטוח שהכול בסדר. **CI** הוא רשימת הבדיקות של הקוד: בכל שינוי רצות אותן בדיקות. **CD** הוא ההמשך: מה שעבר נפרס באותה דרך בכל פעם.',
        steps: [
          ['Verify', '`lint`, בדיקת טיפוסים ובדיקות אוטומטיות רצים במקביל. מתחילים מהמהיר, כדי לקבל תשובה תוך דקות.'],
          ['Build', 'בונים Artifact **אחד**, למשל Docker Image עם תגית של ה-Commit. אותו Artifact עובר ל-Staging ול-Production. בנייה מחדש לכל סביבה עלולה לתת תוצאה אחרת.'],
          ['Deploy', 'פורסים, בודקים בריאות ומדדים, ואם משהו נשבר חוזרים ל-Artifact הקודם. שינוי במסד מחלקים לשלבים: מוסיפים עמודה, מעבירים את הקוד, ורק אחר כך מוחקים את הישנה.'],
        ],
        tradeoff: 'Pipeline איטי גורם לאנשים לאסוף שינויים גדולים, ושינוי גדול קשה לבדוק ולבטל. קצר את הזמן לפני שמוסיפים עוד בדיקות.',
        sample: { lang: 'yaml', title: '.github/workflows/ci.yml' },
        code: `
name: ci
on: [push]
permissions:
  contents: read          # הרשאה מינימלית ל-Token
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm test
  deploy:
    needs: test           # לא רץ אם test נכשל
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - run: echo "deploy the tested artifact"`,
        notes: '`needs` יוצר תלות בין Jobs. `npm ci` מתקין בדיוק לפי ה-Lockfile. Node מריץ קובצי `.ts` על ידי הסרת הטיפוסים, בלי לבדוק אותם, ולכן `tsc --noEmit` עדיין נחוץ. `permissions` מצמצם את הנזק אם שלב זדוני רץ.',
        pitfalls: [
          ['בדיקה לא יציבה', 'מריצים שוב עד שירוק.', 'הבדיקה תלויה בזמן, ברשת או בסדר.', 'תקן את הגורם. Pipeline שלא מאמינים לו לא מגן.'],
          ['בנייה לכל סביבה', 'עבד ב-Staging ונשבר ב-Production.', 'שני Artifacts שונים.', 'בנה פעם אחת וקדם את אותו Artifact.'],
        ],
        terms: [['CI', 'בדיקה אוטומטית של כל שינוי בקוד.'], ['CD', 'פריסה אוטומטית ואחידה של מה שעבר בדיקה.'], ['Artifact', 'התוצר הבנוי שנפרס, למשל Docker Image.'], ['Rollback', 'חזרה לגרסה הקודמת.']],
        exercise: 'כתוב `runPipeline(jobs, outcomes)`. כל Job הוא `{ name, needs }`, והם מסודרים כך שתלות מופיעה קודם. החזר אובייקט משם לסטטוס: `"skipped"` אם תלות כלשהי לא הצליחה, אחרת `"success"` או `"failure"` לפי `outcomes[name]` (`true`/`false`).',
        checks: ['כישלון עוצר את מה שתלוי בו', 'דילוג ממשיך הלאה בשרשרת', 'Job שלא תלוי בכישלון ממשיך לרוץ'],
        hints: ['בדוק `needs.every((name) => status[name] === "success")`.', 'תלות שדולגה אינה הצלחה, ולכן הדילוג עובר הלאה מעצמו.'],
        solution: 'הסטטוס של תלות נבדק מול `success` ולא מול `failure`. כך גם `skipped` חוסם את ההמשך.',
        lab: {
          lang: 'javascript',
          starter: `
function runPipeline(jobs, outcomes) {
  const status = {};
  for (const job of jobs) {
    status[job.name] = outcomes[job.name] ? 'success' : 'failure';
  }
  return status;
}

const jobs = [
  { name: 'lint', needs: [] },
  { name: 'test', needs: [] },
  { name: 'build', needs: ['lint', 'test'] },
  { name: 'deploy', needs: ['build'] },
];`,
          solution: `
function runPipeline(jobs, outcomes) {
  const status = {};
  for (const job of jobs) {
    if (job.needs.every((name) => status[name] === 'success')) {
      status[job.name] = outcomes[job.name] ? 'success' : 'failure';
    } else {
      status[job.name] = 'skipped';
    }
  }
  return status;
}

const jobs = [
  { name: 'lint', needs: [] },
  { name: 'test', needs: [] },
  { name: 'build', needs: ['lint', 'test'] },
  { name: 'deploy', needs: ['build'] },
];`,
          tests: [{ name: 'הכול ירוק', expr: 'runPipeline(jobs, { lint: true, test: true, build: true, deploy: true })', expect: { lint: 'success', test: 'success', build: 'success', deploy: 'success' } }, { name: 'בדיקה נכשלה', expr: 'runPipeline(jobs, { lint: true, test: false, build: true, deploy: true })', expect: { lint: 'success', test: 'failure', build: 'skipped', deploy: 'skipped' } }],
        },
        quiz: [
          ['למה בונים Artifact אחד לכל הסביבות?', ['כדי לחסוך מקום', 'כדי לפרוס בדיוק את מה שנבדק', 'כי Docker דורש זאת'], 1, 'בנייה נוספת עלולה לתת תוצאה שונה מזו שנבדקה.'],
          ['מה עושה `npm ci`?', ['מתקין בדיוק לפי ה-Lockfile', 'מעדכן את כל התלויות', 'מריץ בדיקות'], 0, 'זה מה שהופך את ההתקנה לצפויה.'],
          ['Node מריץ `.ts` בלי שגיאה. מה זה אומר על הטיפוסים?', ['הם נבדקו', 'הם נבדקו חלקית', 'שום דבר, הם רק הוסרו'], 2, 'הרץ `tsc --noEmit` ב-CI.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Feature Flags ופריסה הדרגתית', summary: 'מפעילים יכולת ל-5% מהמשתמשים, ומכבים בלי פריסה.', minutes: 40, level: 'advanced',
        intro: 'מסעדה לא מחליפה את כל התפריט בבת אחת. היא מגישה מנה חדשה לכמה שולחנות ומקשיבה. **Feature Flag** עושה את זה לקוד: הקוד כבר ב-Production, אבל רק חלק מהמשתמשים רואים אותו. כך **Deploy** (הקוד על השרת) נפרד מ-**Release** (המשתמש רואה).',
        steps: [
          ['Bucket קבוע', 'מחשבים Hash ממזהה המשתמש ומשם ה-Flag ומקבלים מספר 0–99. אותו משתמש תמיד באותו מקום, ולכן המסך לא מתחלף לו בכל רענון.'],
          ['הרחבה', 'עולים מ-1% ל-10% ול-100% ובודקים בכל שלב שגיאות וזמני תגובה, גם מול מי שלא קיבל את השינוי.'],
          ['כיבוי וניקוי', 'Kill Switch מכבה מיד. אחרי 100% מוחקים את ה-Flag ואת הקוד הישן.'],
        ],
        tradeoff: 'כל Flag מכפיל את מספר המצבים שצריך לבדוק. לכל Flag צריך בעלים ותאריך מחיקה.',
        code: `
function bucket(text) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 1000003;
  return hash % 100;
}

console.log(bucket('new-cart:user-1'), bucket('new-cart:user-1'));

let enabled = 0;
for (let i = 0; i < 10000; i++) if (bucket('new-cart:user-' + i) < 10) enabled++;
console.log(enabled + ' of 10000');`,
        notes: 'שתי הקריאות הראשונות מחזירות אותו מספר. מתוך 10,000 משתמשים, בערך עשירית מקבלים את היכולת. שם ה-Flag נכנס ל-Hash, אחרת אותם משתמשים היו מקבלים ראשונים כל ניסוי.',
        pitfalls: [
          ['`Math.random()` בכל בקשה', 'היכולת מופיעה ונעלמת.', 'הבחירה לא נשמרת למשתמש.', 'Hash קבוע ממזהה המשתמש.'],
          ['Flag שלא נמחק', 'אף אחד לא זוכר מה קורה כשהוא כבוי.', 'אין תאריך סיום.', 'פתח משימת מחיקה ביום היצירה.'],
        ],
        terms: [['Feature Flag', 'מתג שקובע מי מקבל יכולת, בלי פריסה.'], ['Canary', 'חשיפת גרסה לחלק קטן מהתעבורה.'], ['Kill Switch', 'כיבוי מיידי של יכולת.'], ['Bucket', 'מספר קבוע שמייצג את מקום המשתמש בחלוקה.']],
        exercise: 'השלם את `isEnabled(flag, userId)`. הסדר: `flag.killed` מכבה לכולם. מי שב-`flag.allow` מקבל תמיד. אחרת, המשתמש מקבל אם ה-Bucket של `flag.name + ":" + userId` קטן מ-`flag.percent`.',
        checks: ['כיבוי מנצח הכול', 'רשימה מותרת מקבלת גם ב-0%', '100% נותן לכולם'],
        hints: ['כתוב את התנאים לפי הסדר שבמשימה, וכל אחד מחזיר מיד.', '`bucket` מחזיר 0–99, ולכן `<` ולא `<=`.'],
        solution: 'עם `<=` גם 0% היה מפעיל את היכולת לאחד ממאה משתמשים.',
        lab: {
          lang: 'javascript',
          starter: `
function bucket(text) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 1000003;
  return hash % 100;
}

function isEnabled(flag, userId) {
  return Math.random() * 100 < flag.percent;
}

const flag = (percent, more = {}) => ({ name: 'cart', percent, allow: [], killed: false, ...more });
const count = (f) => Array.from({ length: 1000 }, (_, i) => isEnabled(f, 'u' + i)).filter(Boolean).length;`,
          solution: `
function bucket(text) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 1000003;
  return hash % 100;
}

function isEnabled(flag, userId) {
  if (flag.killed) return false;
  if (flag.allow.includes(userId)) return true;
  return bucket(flag.name + ':' + userId) < flag.percent;
}

const flag = (percent, more = {}) => ({ name: 'cart', percent, allow: [], killed: false, ...more });
const count = (f) => Array.from({ length: 1000 }, (_, i) => isEnabled(f, 'u' + i)).filter(Boolean).length;`,
          tests: [{ name: 'קצוות', expr: '[count(flag(0)), count(flag(100))]', expect: [0, 1000] }, { name: 'אותו משתמש, אותה תשובה', expr: "new Set(Array.from({ length: 50 }, () => isEnabled(flag(50), 'u7'))).size", expect: 1 }, { name: 'רשימה מותרת', expr: "isEnabled(flag(0, { allow: ['dana'] }), 'dana')", expect: true }, { name: 'כיבוי מנצח', expr: "isEnabled(flag(100, { allow: ['dana'], killed: true }), 'dana')", expect: false }, { name: 'לפי ה-Bucket', expr: "Array.from({ length: 200 }, (_, i) => 'u' + i).every((id) => isEnabled(flag(30), id) === (bucket('cart:' + id) < 30))", expect: true }],
        },
        quiz: [
          ['מה ההבדל בין Deploy ל-Release?', ['אין הבדל', 'Deploy מביא קוד לשרת, Release חושף אותו למשתמשים', 'Release קורה רק במובייל'], 1, 'Flag מפריד בין השניים.'],
          ['למה שם ה-Flag נכנס ל-Hash?', ['כדי שלא אותם משתמשים יקבלו ראשונים כל שינוי', 'בשביל אבטחה', 'כדי שהמספר יהיה ארוך'], 0, 'כל Flag מקבל חלוקה משלו.'],
          ['היכולת ב-100% כבר חודש. מה עושים?', ['משאירים ליתר ביטחון', 'מורידים ל-99%', 'מוחקים את ה-Flag ואת הקוד הישן'], 2, 'Flag ישן הוא מצב נוסף שאף אחד לא בודק.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'Cache בצד השרת', summary: 'Cache-Aside עם TTL, ומה קורה כשאלף בקשות מפספסות יחד.', minutes: 45, level: 'advanced',
        intro: 'מוכר שנשאל עשר פעמים בשעה כמה עולה כרטיס, רושם את המחיר על פתק במקום לרדת למחסן בכל פעם. הפתק הוא **Cache**. שתי שאלות חשובות: מתי הפתק ישן מדי, ומה קורה כשהוא נזרק ועשרה לקוחות שואלים באותה שנייה.',
        steps: [
          ['Cache-Aside', 'קוראים מה-Cache. אם חסר, קוראים מהמסד ושומרים עם **TTL**. Redis הוא הבחירה הנפוצה כשיש כמה שרתים.'],
          ['Invalidation', 'אחרי כתיבה למסד מוחקים את המפתח, והקריאה הבאה תטען מחדש. ה-TTL הוא רשת ביטחון למחיקה שנכשלה.'],
          ['Stampede', 'מפתח פופולרי פג, ואלף בקשות פונות יחד למסד. **Single Flight** נותן לבקשה אחת לטעון, והשאר מחכות לאותה תוצאה.'],
        ],
        tradeoff: 'Cache מוסיף מקום שני שבו הנתון יכול להיות שגוי. לפני שמוסיפים אותו, בדוק אם חסר Index.',
        code: `
const cache = new Map();
let dbCalls = 0;
const load = async (id) => { dbCalls++; return 'product ' + id; };

async function get(id) {
  if (cache.has(id)) return cache.get(id);
  const value = await load(id);
  cache.set(id, value);
  return value;
}

await Promise.all([get(1), get(1), get(1)]);
console.log('db calls: ' + dbCalls);`,
        notes: 'שלוש קריאות במקביל יוצרות שלוש פניות למסד, אף שיש Cache. כולן בדקו לפני שהראשונה סיימה. זה Stampede בקטן.',
        pitfalls: [
          ['מפתח בלי מזהה המשתמש', 'משתמש רואה נתונים של אחר.', 'נתון אישי נשמר במפתח משותף.', 'כלול במפתח כל מה שמשפיע על התשובה, גם Tenant ושפה.'],
          ['שמירת שגיאה', 'תקלה של שנייה נמשכת שעה.', 'Promise שנכשל נשאר ב-Cache.', 'מחק את המפתח בכישלון.'],
        ],
        terms: [['Cache-Aside', 'האפליקציה בודקת Cache, ובחסר טוענת ושומרת.'], ['TTL', 'משך הזמן שבו ערך נחשב תקף.'], ['Cache Stampede', 'הרבה בקשות טוענות יחד מפתח שפג.'], ['Single Flight', 'איחוד טעינות מקבילות של אותו מפתח לאחת.']],
        exercise: 'כתוב `createCache(load, ttl, now)` עם `get(key)`. ערך תקף עד `ttl` אלפיות שנייה מרגע תחילת הטעינה (לא כולל). קריאות מקבילות לאותו מפתח חולקות טעינה אחת. טעינה שנכשלה לא נשמרת.',
        checks: ['קריאות מקבילות טוענות פעם אחת', 'ערך שפג נטען שוב', 'אחרי שגיאה מנסים שוב'],
        hints: ['שמור ב-Map את ה-**Promise** ולא את הערך.', 'שמור לידו `expires: now() + ttl`.', 'ב-`promise.catch` מחק את המפתח.'],
        solution: 'שמירת ה-Promise עצמו פותרת גם את ה-Cache וגם את ה-Single Flight. המחיקה ב-`catch` בודקת שזו עדיין אותה טעינה.',
        lab: {
          lang: 'javascript',
          starter: `
function createCache(load, ttl, now) {
  const values = new Map();
  return {
    async get(key) {
      if (!values.has(key)) values.set(key, await load(key));
      return values.get(key);
    },
  };
}

let time = 0;
let calls = 0;
const now = () => time;
const loader = async (key) => key + ++calls;
const flaky = async () => { if (++calls === 1) throw new Error('down'); return 'ok'; };`,
          solution: `
function createCache(load, ttl, now) {
  const entries = new Map();
  return {
    get(key) {
      const saved = entries.get(key);
      if (saved && now() < saved.expires) return saved.promise;
      const entry = { promise: load(key), expires: now() + ttl };
      entries.set(key, entry);
      entry.promise.catch(() => {
        if (entries.get(key) === entry) entries.delete(key);
      });
      return entry.promise;
    },
  };
}

let time = 0;
let calls = 0;
const now = () => time;
const loader = async (key) => key + ++calls;
const flaky = async () => { if (++calls === 1) throw new Error('down'); return 'ok'; };`,
          tests: [{ name: 'Single Flight', expr: "await (async () => { const c = createCache(loader, 100, now); return Promise.all([c.get('a'), c.get('a'), c.get('b')]); })()", expect: ['a1', 'a1', 'b2'] }, { name: 'TTL', expr: "await (async () => { const c = createCache(loader, 100, now); const out = [await c.get('a')]; time = 99; out.push(await c.get('a')); time = 100; out.push(await c.get('a')); return out; })()", expect: ['a1', 'a1', 'a2'] }, { name: 'שגיאה לא נשמרת', expr: "await (async () => { const c = createCache(flaky, 100, now); const first = await c.get('a').catch((e) => e.message); return [first, await c.get('a')]; })()", expect: ['down', 'ok'] }],
        },
        quiz: [
          ['מה עושים ב-Cache אחרי עדכון במסד?', ['מוחקים את המפתח', 'כלום', 'מכבים את Redis'], 0, 'הקריאה הבאה תטען ערך עדכני.'],
          ['מה פותר Single Flight?', ['נתונים ישנים', 'סיסמאות חלשות', 'אלף טעינות של אותו מפתח בו-זמנית'], 2, 'כולן מחכות לטעינה אחת.'],
          ['השאילתה איטית. מה בודקים לפני שמוסיפים Cache?', ['גודל המסך', 'תוכנית ביצוע ו-Index', 'גרסת React'], 1, 'Index פותר בלי להוסיף מקום שבו הנתון מתיישן.'],
        ],
      }),
    ],
  },
  {
    id: 'm12', number: 12, stage: 3, icon: 'server', tone: 'rose',
    title: 'אבטחת אפליקציות', short: 'אבטחה', tagline: 'הרשאות, CSRF, SSRF וסקירת קוד שסוכן כתב.',
    why: 'Broken Access Control הוא הסיכון הראשון ב-OWASP Top 10 לשנת 2025. קוד שנראה תקין ועובר בדיקות יכול עדיין לתת לכל משתמש גישה לכול.',
    outcomes: ['להפריד Authentication מ-Authorization', 'לחסום CSRF ו-SSRF', 'לזהות Mass Assignment', 'לסקור קוד של סוכן בעין של תוקף'],
    lessons: [
      lesson({
        id: 'l1', title: 'תפקידים, OAuth ו-CSRF', summary: 'מי אתה, מה מותר לך, והאם באמת אתה שלחת את הבקשה.', minutes: 45, level: 'advanced',
        intro: 'במלון, הדרכון בקבלה מוכיח מי אתה (**Authentication**), והכרטיס קובע אילו דלתות נפתחות (**Authorization**). יש גם שאלה שלישית: מישהו שתחב לך פתק "תפתח את הכספת" בלי ששמת לב. זה **CSRF**: אתר זר גורם לדפדפן שלך לשלוח בקשה עם ה-Cookie שלך.',
        steps: [
          ['OAuth ו-OIDC', '"התחבר עם…" הוא **OIDC**, שכבת זהות מעל **OAuth 2**. משתמשים ב-Authorization Code עם **PKCE**, בודקים `state`, `nonce`, חתימה, `iss` ו-`aud`. אל תכתוב את זה לבד; השתמש בספרייה מוכרת.'],
          ['RBAC', 'לכל פעולה רשימת תפקידים. ברירת המחדל היא סירוב. בנוסף בודקים **בעלות**: תפקיד `editor` לא נותן גישה למסמך של לקוח אחר.'],
          ['CSRF', 'Cookie עם `SameSite=Lax`, `HttpOnly` ו-`Secure`, ובנוסף בדיקת `Origin` או CSRF Token בכל בקשה שמשנה נתונים. `GET` לא משנה כלום.'],
        ],
        tradeoff: 'בדיקת הרשאה בדפדפן היא נוחות, לא הגנה. השרת בודק כל בקשה מחדש.',
        code: `
const rules = {
  'invoice:read': ['viewer', 'admin'],
  'invoice:delete': ['admin'],
};
const can = (role, action) => (Object.hasOwn(rules, action) ? rules[action].includes(role) : false);

console.log(can('viewer', 'invoice:read'));
console.log(can('viewer', 'invoice:delete'));
console.log(can('admin', 'invoice:typo'));`,
        notes: 'פעולה שלא מופיעה ברשימה מחזירה `false`, גם למנהל. כך שם שהוקלד לא נכון חוסם ולא פותח.',
        pitfalls: [
          ['בדיקת תפקיד בלי בעלות', 'עורך משנה מסמך של ארגון אחר.', 'נבדק רק מה מותר, לא על מה.', 'הוסף את ה-Tenant לשאילתה עצמה.'],
          ['סומכים על CORS', 'טופס מאתר זר עדיין נשלח.', 'CORS מגביל קריאת תשובה, לא כל שליחה.', 'בדוק `Origin` או Token.'],
        ],
        terms: [['RBAC', 'הרשאות לפי תפקיד.'], ['OIDC', 'שכבת זהות מעל OAuth 2.'], ['PKCE', 'הגנה על קוד ההתחברות מפני גניבה.'], ['CSRF', 'בקשה שאתר זר גורם לדפדפן לשלוח בשמך.']],
        exercise: 'כתוב `authorize(request, session, rules)` שמחזירה Status: בלי `session` – `401`. בקשה שאינה `GET` עם `origin` שונה מ-`"https://app.example"` – `403`. פעולה לא מוכרת או תפקיד שלא ברשימה – `403`. אחרת `200`.',
        checks: ['פעולה לא מוכרת נחסמת', 'Origin זר נחסם', 'Origin חסר נחסם בשינוי'],
        hints: ['הסדר: זהות, מקור, הרשאה.', '`Object.hasOwn(rules, request.action)` לפני הגישה.'],
        solution: 'ברירת המחדל היא סירוב: רק מי שעבר את שלוש הבדיקות מקבל 200.',
        lab: {
          lang: 'javascript',
          starter: `
function authorize(request, session, rules) {
  if (!session) return 401;
  return 200;
}

const rules = { read: ['viewer', 'admin'], remove: ['admin'] };
const req = (method, action, origin) => ({ method, action, origin });
const app = 'https://app.example';`,
          solution: `
function authorize(request, session, rules) {
  if (!session) return 401;
  if (request.method !== 'GET' && request.origin !== 'https://app.example') return 403;
  if (!Object.hasOwn(rules, request.action)) return 403;
  if (!rules[request.action].includes(session.role)) return 403;
  return 200;
}

const rules = { read: ['viewer', 'admin'], remove: ['admin'] };
const req = (method, action, origin) => ({ method, action, origin });
const app = 'https://app.example';`,
          tests: [{ name: 'לא מחובר', expr: "authorize(req('GET', 'read'), null, rules)", expect: 401 }, { name: 'קריאה מותרת', expr: "authorize(req('GET', 'read'), { role: 'viewer' }, rules)", expect: 200 }, { name: 'תפקיד חלש', expr: "authorize(req('POST', 'remove', app), { role: 'viewer' }, rules)", expect: 403 }, { name: 'מנהל', expr: "authorize(req('POST', 'remove', app), { role: 'admin' }, rules)", expect: 200 }, { name: 'CSRF', expr: "[authorize(req('POST', 'remove', 'https://evil.example'), { role: 'admin' }, rules), authorize(req('POST', 'remove'), { role: 'admin' }, rules)]", expect: [403, 403] }, { name: 'פעולה לא מוכרת', expr: "authorize(req('GET', 'constructor'), { role: 'admin' }, rules)", expect: 403 }],
        },
        quiz: [
          ['משתמש מחובר מנסה למחוק הזמנה של אחר. מה נכשל אם זה מצליח?', ['Authentication', 'Authorization', 'הצפנה'], 1, 'ידענו מי הוא, ולא בדקנו מה מותר לו.'],
          ['מה מוסיף OIDC ל-OAuth 2?', ['זהות המשתמש', 'מהירות', 'הצפנת מסד'], 0, 'ID Token מספר מי התחבר.'],
          ['איזו הגנה מתאימה ל-CSRF?', ['הסתרת הכפתור', 'JSON במקום XML', '`SameSite` ובדיקת Origin או Token'], 2, 'כך בקשה מאתר זר נעצרת.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'SSRF: כשהשרת שלך גולש בשביל התוקף', summary: 'חוסמים כתובות פנימיות כשהמשתמש נותן URL.', minutes: 40, level: 'advanced',
        intro: 'אתה מבקש מהשליח להביא חבילה מכתובת כלשהי, והכתובת היא הכספת במשרד שלך. לשליח יש מפתח. **SSRF** הוא בדיוק זה: אפשרות כמו "ייבא תמונה מ-URL" גורמת לשרת לפנות לשירות פנימי שהתוקף לא מגיע אליו לבד.',
        steps: [
          ['זיהוי', 'כל מקום שבו השרת פונה לכתובת מהמשתמש: ייבוא תמונה, Webhook, תצוגה מקדימה של קישור, וגם כלי `fetch` של סוכן AI.'],
          ['Allowlist', 'מתירים רק `https`, רק שרתים מוכרים, ובלי שם משתמש או Port חריג. מפרקים עם `URL` ומשווים את `hostname` המלא.'],
          ['שכבות נוספות', 'חוסמים הפניות (Redirect) או בודקים כל אחת. מוודאים שה-IP שאליו מתחברים אינו פנימי, כי DNS יכול להשתנות אחרי הבדיקה. מגבילים גם את הרשת של השרת עצמו.'],
        ],
        tradeoff: 'רשימת חסימה תמיד תפספס כתיב אחר של `127.0.0.1`. אם חייבים לאפשר כל כתובת, הפרד את זה לשירות בלי גישה לרשת הפנימית.',
        code: `
const tricky = [
  'https://images.example.com.evil.net/a.png',
  'https://images.example.com@evil.net/a.png',
  'http://2130706433/admin',
];
for (const text of tricky) {
  const url = new URL(text);
  console.log(url.hostname + ' | includes: ' + text.includes('images.example.com'));
}`,
        notes: 'בשתי הכתובות הראשונות `includes` אומר `true`, אבל השרת האמיתי הוא של התוקף. המספר בשלישית הוא `127.0.0.1` בכתיב אחר, ו-`URL` חושף אותו.',
        pitfalls: [
          ['בדיקה עם `includes` או `startsWith`', 'כתובת מתחפשת עוברת.', 'משווים טקסט ולא מבנה.', 'פרק עם `URL` והשווה `hostname`.'],
          ['בדיקה רק של הכתובת הראשונה', 'Redirect מוביל פנימה.', 'ה-Client עוקב אחרי הפניות לבד.', 'כבה מעקב, או בדוק כל תחנה.'],
        ],
        terms: [['SSRF', 'גורמים לשרת לשלוח בקשה ליעד שהתוקף בחר.'], ['Allowlist', 'רשימה של מה שמותר; כל השאר נחסם.'], ['DNS Rebinding', 'שם שמחזיר כתובת אחרת אחרי הבדיקה.'], ['Egress', 'תעבורה שיוצאת מהשרת.']],
        exercise: 'כתוב `isSafeUrl(text, hosts)`. החזר `true` רק אם הכתובת תקינה, הפרוטוקול `https:`, ה-`hostname` נמצא ב-`hosts`, אין שם משתמש או סיסמה, ואין Port מיוחד.',
        checks: ['טקסט פגום מחזיר false ולא זורק', 'תת-דומיין מתחזה נחסם', 'http נחסם'],
        hints: ['`new URL(text)` בתוך `try`.', '`url.port` הוא טקסט ריק כשזה ה-Port הרגיל.', '`url.username` ו-`url.password`.'],
        solution: 'כל תנאי מצמצם. הפירוק נעשה פעם אחת עם אותו מפרש שמשמש את הבקשה.',
        lab: {
          lang: 'javascript',
          starter: `
function isSafeUrl(text, hosts) {
  return hosts.some((host) => text.includes(host));
}

const hosts = ['images.example.com'];`,
          solution: `
function isSafeUrl(text, hosts) {
  let url;
  try {
    url = new URL(text);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (url.username || url.password || url.port) return false;
  return hosts.includes(url.hostname);
}

const hosts = ['images.example.com'];`,
          tests: [{ name: 'כתובת תקינה', expr: "isSafeUrl('https://images.example.com/a.png', hosts)", expect: true }, { name: 'התחזות', expr: "['https://images.example.com.evil.net/', 'https://images.example.com@evil.net/', 'https://evil.net/?x=images.example.com'].map((u) => isSafeUrl(u, hosts))", expect: [false, false, false] }, { name: 'פרוטוקול ו-Port', expr: "['http://images.example.com/', 'https://images.example.com:8443/'].map((u) => isSafeUrl(u, hosts))", expect: [false, false] }, { name: 'שם משתמש בכתובת', expr: "isSafeUrl('https://a:b@images.example.com/', hosts)", expect: false }, { name: 'טקסט פגום', expr: "isSafeUrl('images.example.com', hosts)", expect: false }],
        },
        quiz: [
          ['איפה SSRF סביר?', ['בעמוד סטטי', 'בתצוגה מקדימה של קישור', 'בקובץ CSS'], 1, 'השרת פונה לכתובת שהמשתמש נתן.'],
          ['למה Allowlist עדיפה על רשימת חסימה?', ['היא קצרה יותר', 'היא מהירה יותר', 'יש אינסוף דרכים לכתוב כתובת אסורה'], 2, 'מתירים את הידוע ולא מנסים לנחש כל עקיפה.'],
          ['מה בודקים בנוסף לכתובת?', ['הפניות ואת ה-IP שאליו מתחברים', 'את צבע הכפתור', 'את גודל ה-JSON'], 0, 'Redirect ו-DNS יכולים להוביל פנימה.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'סקירת קוד: הסוכן כתב, אתה בודק', summary: 'מוצאים שלוש פרצות בקוד שנראה תקין ועובר את הבדיקה הראשית.', minutes: 45, level: 'advanced',
        intro: 'עורך טוב לא רק מחפש שגיאות כתיב. הוא שואל אם הסיפור נכון. קוד של סוכן כמעט תמיד **נראה** טוב: שמות ברורים, מבנה נקי ובדיקה שעוברת. לכן קוראים אותו לפי שאלות קבועות ולא לפי הרושם.',
        steps: [
          ['קלט', 'אילו שדות נכנסים, ומי בחר אותם? `{ ...user, ...body }` נותן לתוקף לשלוח `role: "admin"`. זה **Mass Assignment**.'],
          ['גבול', 'מי מותר לו? איפה נבדקת בעלות? מה קורה כשהשורה לא קיימת?'],
          ['פלט ותלויות', 'מה חוזר ללקוח או נכתב ל-Log? `passwordHash` ו-Token לא יוצאים. חבילה חדשה: האם היא קיימת, מוכרת ומתוחזקת? סוכן יכול להמציא שם, ותוקף יכול לרשום אותו. npm 12 חוסם סקריפטי התקנה של תלויות שלא אושרו; אל תאשר בלי לבדוק. סודות לא נכנסים ל-Git.'],
        ],
        tradeoff: 'סקור שינויים קטנים. ב-Diff של 800 שורות אף אחד לא מוצא את השורה המסוכנת. בקש מהסוכן לפצל.',
        code: `
const body = JSON.parse('{"name":"Dana","role":"admin"}');
const user = { id: 7, name: 'D', role: 'viewer' };

console.log(JSON.stringify({ ...user, ...body }));

const { name } = body;
console.log(JSON.stringify({ ...user, name }));`,
        notes: 'בשורה הראשונה המשתמשת הפכה את עצמה למנהלת. בשנייה נלקח רק השדה שמותר לשנות.',
        pitfalls: [
          ['הבדיקה של הסוכן עוברת', 'הבאג מגיע ל-Production.', 'הסוכן בדק רק את המסלול הטוב.', 'הוסף מקרה של משתמש אחר, שדה עודף ורשומה חסרה.'],
          ['סוד בקוד', 'מפתח נחשף ב-Git.', 'הועתק לדוגמה.', 'החלף את המפתח; מחיקת השורה לא מספיקה, כי ההיסטוריה נשמרת.'],
        ],
        terms: [['Mass Assignment', 'עדכון שדות שהלקוח לא היה אמור לשלוט בהם.'], ['Supply Chain', 'כל הקוד והכלים שהפרויקט תלוי בהם.'], ['Least Privilege', 'נותנים רק את ההרשאה הנחוצה.'], ['Code Review', 'קריאת שינוי לפני מיזוג.']],
        exercise: 'סוכן כתב את `updateProfile(db, session, id, body)`, והבדיקה הראשונה עוברת. תקן שלוש פרצות: משתמש יכול לעדכן רק את עצמו (אחרת, או אם הרשומה חסרה, `{ status: 404 }`); רק `name` ו-`city` ניתנים לשינוי; `passwordHash` לא חוזר בתשובה.',
        checks: ['אי אפשר להפוך למנהל', 'אי אפשר לעדכן משתמש אחר', 'ה-Hash לא דולף'],
        hints: ['בדוק `session.userId !== id` לפני הכול.', 'עבור על `["name", "city"]` והעתק רק אם `Object.hasOwn(body, field)`.', '`const { passwordHash, ...safe } = user`.'],
        solution: 'הקלט עובר דרך רשימה מותרת, והפלט נבנה בלי השדה הרגיש. שתי הרשימות מפורשות, ולכן שדה חדש בטבלה לא נחשף מעצמו.',
        lab: {
          lang: 'javascript',
          starter: `
function updateProfile(db, session, id, body) {
  const user = db[id];
  Object.assign(user, body);
  return { status: 200, body: user };
}

const makeDb = () => ({ 7: { id: 7, name: 'Dana', city: 'Haifa', role: 'viewer', passwordHash: 'x1' }, 8: { id: 8, name: 'Omer', city: 'Eilat', role: 'admin', passwordHash: 'x2' } });
const me = { userId: 7 };`,
          solution: `
function updateProfile(db, session, id, body) {
  const user = db[id];
  if (session.userId !== id || !user) return { status: 404 };
  for (const field of ['name', 'city']) {
    if (Object.hasOwn(body, field)) user[field] = body[field];
  }
  const { passwordHash, ...safe } = user;
  return { status: 200, body: safe };
}

const makeDb = () => ({ 7: { id: 7, name: 'Dana', city: 'Haifa', role: 'viewer', passwordHash: 'x1' }, 8: { id: 8, name: 'Omer', city: 'Eilat', role: 'admin', passwordHash: 'x2' } });
const me = { userId: 7 };`,
          tests: [{ name: 'עדכון שם', expr: "updateProfile(makeDb(), me, 7, { name: 'Dan' }).body.name", expect: 'Dan' }, { name: 'תפקיד לא משתנה', expr: "updateProfile(makeDb(), me, 7, { role: 'admin', city: 'Yafo' }).body", expect: { id: 7, name: 'Dana', city: 'Yafo', role: 'viewer' } }, { name: 'משתמש אחר', expr: "(() => { const db = makeDb(); return [updateProfile(db, me, 8, { name: 'X' }), db[8].name]; })()", expect: [{ status: 404 }, 'Omer'] }, { name: 'רשומה חסרה', expr: 'updateProfile({}, me, 7, {})', expect: { status: 404 } }],
        },
        quiz: [
          ['מה הסכנה ב-`Object.assign(user, body)`?', ['איטיות', 'הלקוח קובע גם שדות כמו `role`', 'שגיאת תחביר'], 1, 'זה Mass Assignment.'],
          ['סוכן הוסיף חבילה שלא הכרת. מה ראשון?', ['לבדוק שהיא קיימת, מוכרת ומתוחזקת', 'למזג', 'למחוק את ה-Lockfile'], 0, 'שם מומצא יכול להיות מלכודת של תוקף.'],
          ['מפתח API נכנס ל-Commit. מה עושים?', ['מוחקים את השורה', 'הופכים את המאגר לפרטי', 'מחליפים את המפתח'], 2, 'הוא נשאר בהיסטוריה, ולכן הוא שרוף.'],
        ],
      }),
    ],
  },
  {
    id: 'm13', number: 13, stage: 3, icon: 'database', tone: 'amber',
    title: 'ביצועי נתונים וענן', short: 'נתונים וענן', tagline: 'N+1, עימוד שלא מאט, Isolation והרשאות מצומצמות ב-AWS.',
    why: 'רוב האיטיות באפליקציה מגיעה מהמסד, ורוב הנזק בענן מגיע מהרשאה רחבה מדי.',
    outcomes: ['לזהות ולתקן N+1', 'לכתוב Keyset Pagination', 'להסביר Isolation ו-Deadlock', 'לקרוא מדיניות IAM ותוכנית Terraform'],
    lessons: [
      lesson({
        id: 'l1', title: 'N+1 ו-Connection Pool', summary: 'הופכים 101 שאילתות ל-2.', minutes: 40, level: 'intermediate',
        intro: 'אתה צריך עשרה מוצרים מהסופר. אפשר לנסוע עשר פעמים, ואפשר לנסוע פעם אחת עם רשימה. **N+1** הוא עשר הנסיעות: שאילתה אחת לרשימה, ועוד אחת לכל פריט. במחשב שלך, עם שלוש שורות, זה נראה מהיר.',
        steps: [
          ['זיהוי', 'מונים שאילתות לכל בקשה ב-Log או ב-Trace. אותה שאילתה שחוזרת עם מזהה אחר היא הסימן. ORM מסתיר את זה מאחורי `order.user`.'],
          ['Batch', '`WHERE id = ANY($1)` עם כל המזהים, ואז חיבור בזיכרון עם `Map`. לפעמים `JOIN` פשוט יותר.'],
          ['Pool', 'חיבור ל-PostgreSQL יקר, ולכן שומרים מאגר קטן. בקשה שמחזיקה חיבור בזמן קריאה ל-API חיצוני חוסמת אחרים. 20 שרתים כפול 20 חיבורים הם 400, אולי יותר ממה שהמסד מרשה.'],
        ],
        tradeoff: 'Pool גדול יותר לא תמיד מהיר יותר. כשהמסד עמוס, עוד חיבורים רק מאריכים את התור.',
        code: `
let queries = 0;
const users = { 1: 'Dana', 2: 'Omer' };
const userById = async (id) => { queries++; return users[id]; };

const orders = [{ id: 10, userId: 1 }, { id: 11, userId: 2 }, { id: 12, userId: 1 }];
for (const order of orders) console.log(order.id + ' ' + await userById(order.userId));
console.log('queries: ' + queries);`,
        notes: 'שלוש הזמנות יצרו שלוש שאילתות, אף ששתיים מהן לאותה משתמשת. עם 100 הזמנות יהיו 100.',
        pitfalls: [
          ['`await` בתוך לולאה', 'העמוד איטי ככל שיש יותר נתונים.', 'שאילתה לכל שורה.', 'אסוף מזהים ושלוף פעם אחת.'],
          ['`Promise.all` על שאילתות', 'ה-Pool נגמר.', 'N שאילתות עדיין N, רק במקביל.', 'צמצם את המספר, לא רק את ההמתנה.'],
        ],
        terms: [['N+1', 'שאילתה לרשימה ועוד שאילתה לכל פריט.'], ['Batching', 'איחוד הרבה בקשות לבקשה אחת.'], ['Connection Pool', 'מאגר חיבורים פתוחים לשימוש חוזר.'], ['ORM', 'ספרייה שממפה טבלאות לאובייקטים.']],
        exercise: 'כתוב `async withUsers(orders, findUsers)`. `findUsers(ids)` היא שאילתה אחת שמחזירה `[{ id, name }]` **בסדר לא ידוע**. החזר את ההזמנות עם `userName`, או `null` אם המשתמש חסר. קרא לה פעם אחת, עם מזהים בלי כפילויות.',
        checks: ['שאילתה אחת', 'מזהים ייחודיים', 'משתמש חסר לא מפיל'],
        hints: ['`[...new Set(orders.map((o) => o.userId))]`.', 'בנה `Map` ממזהה לשם.', '`names.get(id) ?? null`.'],
        solution: 'ה-`Map` נותן חיפוש מהיר ולא תלוי בסדר שבו המסד החזיר את השורות.',
        lab: {
          lang: 'javascript',
          starter: `
async function withUsers(orders, findUsers) {
  const result = [];
  for (const order of orders) {
    const [user] = await findUsers([order.userId]);
    result.push({ ...order, userName: user.name });
  }
  return result;
}

const log = [];
const table = [{ id: 2, name: 'Omer' }, { id: 1, name: 'Dana' }];
const findUsers = async (ids) => { log.push(ids); return table.filter((u) => ids.includes(u.id)); };
const orders = [{ id: 10, userId: 1 }, { id: 11, userId: 2 }, { id: 12, userId: 1 }];`,
          solution: `
async function withUsers(orders, findUsers) {
  const ids = [...new Set(orders.map((order) => order.userId))];
  const users = await findUsers(ids);
  const names = new Map(users.map((user) => [user.id, user.name]));
  return orders.map((order) => ({ ...order, userName: names.get(order.userId) ?? null }));
}

const log = [];
const table = [{ id: 2, name: 'Omer' }, { id: 1, name: 'Dana' }];
const findUsers = async (ids) => { log.push(ids); return table.filter((u) => ids.includes(u.id)); };
const orders = [{ id: 10, userId: 1 }, { id: 11, userId: 2 }, { id: 12, userId: 1 }];`,
          tests: [{ name: 'שמות נכונים', expr: '(await withUsers(orders, findUsers)).map((o) => o.userName)', expect: ['Dana', 'Omer', 'Dana'] }, { name: 'שאילתה אחת', expr: '(await withUsers(orders, findUsers), log)', expect: [[1, 2]] }, { name: 'משתמש חסר', expr: 'await withUsers([{ id: 1, userId: 99 }], findUsers)', expect: [{ id: 1, userId: 99, userName: null }] }],
        },
        quiz: [
          ['100 הזמנות עם N+1. כמה שאילתות?', ['101', '2', '100 בדיוק'], 0, 'אחת לרשימה ועוד אחת לכל הזמנה.'],
          ['למה לא לפתוח 1,000 חיבורים?', ['TypeScript מגביל', 'הם מתחרים על אותם משאבים והתור מתארך', 'זה דורש React'], 1, 'למסד יש מספר ליבות מוגבל.'],
          ['איך מוצאים N+1?', ['קוראים CSS', 'מודדים צבעים', 'סופרים שאילתות לכל בקשה'], 2, 'שאילתה שחוזרת היא הסימן.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Keyset Pagination, Isolation ו-Deadlock', summary: 'עמוד 1,000 מהיר כמו עמוד 1, ושתי עסקאות לא נתקעות.', minutes: 45, level: 'advanced',
        intro: '`OFFSET 100000` דומה לקריאת ספר מההתחלה בכל פעם כדי להגיע לעמוד שעצרת בו. **Keyset** הוא סימנייה: "המשך אחרי ההזמנה הזו". עם Index מתאים המסד קופץ ישר לשם.',
        steps: [
          ['Keyset', 'ממיינים לפי עמודה ועוד מזהה ייחודי, ושולחים את שניהם מהשורה האחרונה: `WHERE (created_at, id) < (?, ?)`. בלי המזהה, שורות עם אותו תאריך נעלמות.'],
          ['Isolation', 'ב-PostgreSQL ברירת המחדל היא **Read Committed**: כל פקודה רואה מה שכבר אושר. קריאה ואז כתיבה לפיה עלולה להתבסס על ערך ישן. הפתרונות: עדכון אטומי, `SELECT ... FOR UPDATE`, או `SERIALIZABLE` עם ניסיון חוזר.'],
          ['Deadlock', 'עסקה א נעלה את 1 ומחכה ל-2, ועסקה ב להפך. המסד מבטל אחת. נועלים תמיד באותו סדר, מקצרים עסקאות ומנסים שוב.'],
        ],
        tradeoff: 'Keyset לא מאפשר לקפוץ לעמוד 57. לרשימה נגללת הוא עדיף; לטבלת ניהול קטנה `OFFSET` מספיק.',
        sample: { lang: 'sql', title: 'keyset.sql' },
        code: `
CREATE TABLE feed_demo (id INTEGER PRIMARY KEY, created_at TEXT, title TEXT);
CREATE INDEX feed_order ON feed_demo (created_at DESC, id DESC);
INSERT INTO feed_demo VALUES (1,'2026-01-01','a'),(2,'2026-01-02','b'),(3,'2026-01-02','c'),(4,'2026-01-03','d');

SELECT id, title FROM feed_demo
WHERE (created_at, id) < ('2026-01-02', 3)
ORDER BY created_at DESC, id DESC
LIMIT 2;`,
        notes: 'השורה האחרונה שראינו היא 3. העמוד הבא מחזיר את 2, שיש לה אותו תאריך, ואחריה את 1. השוואה של שתי עמודות יחד עובדת גם ב-PostgreSQL וגם ב-SQLite.',
        pitfalls: [
          ['Keyset לפי תאריך בלבד', 'שורות חסרות בין עמודים.', 'כמה שורות עם אותו תאריך.', 'הוסף מזהה ייחודי למיון ולתנאי.'],
          ['קריאה ואז כתיבה', 'שני עדכונים, אחד נעלם.', 'שניהם קראו ערך ישן.', '`UPDATE ... SET qty = qty - 1 WHERE qty > 0`.'],
        ],
        terms: [['Keyset Pagination', 'עימוד לפי הערך האחרון שנראה.'], ['Isolation Level', 'מה עסקה רואה משינויים של אחרות.'], ['Deadlock', 'שתי עסקאות שמחכות זו לזו.'], ['Lost Update', 'עדכון שנדרס כי הסתמכו על ערך ישן.']],
        exercise: 'בטבלה `posts(id, created_at, title)` הצג את העמוד הבא: `id` ו-`title` של **3** הפוסטים שאחרי הפוסט האחרון שנראה, `created_at = "2026-03-02"` ו-`id = 5`. מיון מהחדש לישן, ובתאריך זהה לפי `id` מהגבוה לנמוך.',
        checks: ['פוסטים מאותו תאריך לא הולכים לאיבוד', 'הפוסט האחרון לא חוזר', 'שלוש שורות'],
        hints: ['`WHERE (created_at, id) < (\'2026-03-02\', 5)`.', 'המיון חייב להתאים לתנאי: שתי העמודות `DESC`.'],
        solution: 'השוואת הזוג אומרת: תאריך קודם, או אותו תאריך עם מזהה קטן יותר.',
        lab: {
          lang: 'sql',
          setup: "CREATE TABLE posts (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, title TEXT NOT NULL);\nINSERT INTO posts VALUES (1,'2026-03-01','a'),(2,'2026-03-01','b'),(3,'2026-03-02','c'),(4,'2026-03-02','d'),(5,'2026-03-02','e'),(6,'2026-03-03','f'),(7,'2026-02-01','g');",
          starter: "SELECT id, title FROM posts\nWHERE created_at < '2026-03-02'\nORDER BY created_at DESC\nLIMIT 3;",
          solution: "SELECT id, title FROM posts\nWHERE (created_at, id) < ('2026-03-02', 5)\nORDER BY created_at DESC, id DESC\nLIMIT 3;",
          tests: [{ name: 'העמוד הבא', expect: [[4, 'd'], [3, 'c'], [2, 'b']] }, { name: 'פוסט חדש לא מזיז את העמוד', setup: "INSERT INTO posts VALUES (8,'2026-03-09','new');", expect: [[4, 'd'], [3, 'c'], [2, 'b']] }],
        },
        quiz: [
          ['למה `OFFSET` גדול איטי?', ['המסד עובר על כל השורות שמדלגים עליהן', 'הוא נועל את הטבלה', 'הוא מוחק Index'], 0, 'הוא קורא אותן וזורק.'],
          ['איך מקטינים סיכוי ל-Deadlock?', ['עסקאות ארוכות', 'נועלים תמיד באותו סדר', 'מוסיפים CSS'], 1, 'כך לא נוצר מעגל המתנה.'],
          ['מה ברירת המחדל ב-PostgreSQL?', ['Serializable', 'Read Uncommitted', 'Read Committed'], 2, 'כל פקודה רואה את מה שאושר עד תחילתה.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'AWS בסיסי, IAM ו-Terraform', summary: 'מכירים את אבני הבניין ומוצאים הרשאה רחבה מדי.', minutes: 45, level: 'advanced',
        intro: 'לעובד ניקיון לא נותנים מפתח לכל הבניין, אלא לקומה שלו. ב-AWS המפתח הזה הוא **IAM Policy**. הענן עצמו הוא אוסף חלקים מוכנים, ו-**Terraform** הוא השרטוט שלהם בקובץ שאפשר לסקור ב-Git.',
        steps: [
          ['אבני הבניין', '**VPC** רשת פרטית, **ECS/EKS** או **Lambda** להרצה, **RDS** ל-PostgreSQL, **S3** לקבצים, **SQS** לתור, **CloudWatch** ללוגים. המסד יושב ב-Subnet פרטי, בלי כתובת ציבורית.'],
          ['IAM', 'כל שירות מקבל **Role** עם פעולות ומשאבים מדויקים. `"*"` בשניהם הוא מפתח לכול. עדיף Role זמני על Access Key קבוע.'],
          ['IaC', '`terraform plan` מראה מה ישתנה, ורק אחרי סקירה `apply`. שים לב ל-`destroy` ו-`replace` על מסד נתונים. ה-State מכיל לפעמים סודות, ולכן שומרים אותו מוצפן ועם נעילה.'],
        ],
        tradeoff: 'התחל משירות מנוהל. Kubernetes שווה את המחיר כשיש כמה צוותים והרבה שירותים, לא בשביל אפליקציה אחת.',
        sample: { lang: 'json', title: 'policy.json' },
        code: `
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::shop-uploads/*"
    }
  ]
}`,
        notes: 'השירות יכול לקרוא ולכתוב קבצים ב-Bucket אחד. הוא לא יכול למחוק, לרשום את הרשימה או לגעת ב-Bucket אחר.',
        pitfalls: [
          ['`"Action": "*"`', 'שירות שנפרץ מוחק הכול.', 'הרחיבו הרשאה כדי "שיעבוד".', 'בדוק ב-Log איזו פעולה נדחתה והוסף רק אותה.'],
          ['שינוי ידני ב-Console', 'ה-Terraform מבטל אותו בהרצה הבאה.', 'שני מקורות אמת.', 'שנה רק בקוד.'],
        ],
        terms: [['IAM', 'מערכת הזהויות וההרשאות של AWS.'], ['IaC', 'הגדרת תשתית בקבצים שנשמרים ב-Git.'], ['VPC', 'רשת פרטית בענן.'], ['Terraform Plan', 'תצוגה של מה ישתנה לפני ביצוע.']],
        exercise: 'כתוב `riskyStatements(policy)` שמחזירה את המיקומים (מ-0) של משפטי `Allow` מסוכנים. משפט מסוכן אם `Resource` הוא `"*"`, או שיש פעולה שהיא `"*"` או שמסתיימת ב-`":*"`. ‏`Action` ו-`Resource` יכולים להיות טקסט או מערך. `Deny` אף פעם לא מסוכן.',
        checks: ['טקסט ומערך', '`s3:*` נתפס', 'Deny לא נספר'],
        hints: ['`[].concat(value)` הופך טקסט או מערך למערך.', '`action === "*" || action.endsWith(":*")`.'],
        solution: 'הנרמול למערך בהתחלה חוסך שני מסלולי קוד. נתיב כמו `bucket/*` אינו `"*"` ולכן מותר.',
        lab: {
          lang: 'javascript',
          starter: `
function riskyStatements(policy) {
  return policy.Statement.flatMap((s, i) => (s.Action === '*' ? [i] : []));
}

const allow = (Action, Resource) => ({ Effect: 'Allow', Action, Resource });
const bucket = 'arn:aws:s3:::shop/*';`,
          solution: `
function riskyStatements(policy) {
  return policy.Statement.flatMap((s, i) => {
    if (s.Effect !== 'Allow') return [];
    const wideAction = [].concat(s.Action).some((action) => action === '*' || action.endsWith(':*'));
    const wideResource = [].concat(s.Resource).includes('*');
    return wideAction || wideResource ? [i] : [];
  });
}

const allow = (Action, Resource) => ({ Effect: 'Allow', Action, Resource });
const bucket = 'arn:aws:s3:::shop/*';`,
          tests: [{ name: 'הרשאה מצומצמת', expr: "riskyStatements({ Statement: [allow(['s3:GetObject'], bucket)] })", expect: [] }, { name: 'פעולות רחבות', expr: "riskyStatements({ Statement: [allow('*', bucket), allow(['s3:GetObject', 's3:*'], bucket), allow('s3:GetObject', bucket)] })", expect: [0, 1] }, { name: 'כל המשאבים', expr: "riskyStatements({ Statement: [allow('s3:GetObject', '*'), allow('s3:GetObject', [bucket, '*'])] })", expect: [0, 1] }, { name: 'Deny', expr: "riskyStatements({ Statement: [{ Effect: 'Deny', Action: '*', Resource: '*' }] })", expect: [] }],
        },
        quiz: [
          ['איפה שמים RDS?', ['ב-Subnet פרטי', 'עם כתובת ציבורית', 'ב-S3'], 0, 'רק שירותי האפליקציה ניגשים אליו.'],
          ['`terraform plan` מציג replace על המסד. מה עושים?', ['מריצים apply', 'עוצרים ומבררים, כי זה מוחק ויוצר מחדש', 'מתעלמים'], 1, 'ההחלפה עלולה למחוק נתונים.'],
          ['מה עדיף לשירות שרץ ב-AWS?', ['Access Key בקוד', 'סיסמת Root', 'IAM Role זמני'], 2, 'אין סוד קבוע שאפשר לגנוב.'],
        ],
      }),
    ],
  },
];
