import type { Lab } from '../lab/types';

const SHOP = `CREATE TABLE users(id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders(id INTEGER PRIMARY KEY, user_id INTEGER, total INTEGER, status TEXT, created_at TEXT);
INSERT INTO users VALUES (1,'Dana','Haifa'),(2,'Omer','Eilat'),(3,'Noa','Haifa');
INSERT INTO orders VALUES (1,1,120,'paid','2026-01-03'),(2,1,80,'cancelled','2026-01-04'),(3,2,300,'paid','2026-01-05'),(4,1,50,'paid','2026-02-01');`;

const js = (task: string, starter: string, solution: string, tests: Lab['tests'], hints: string[]): Lab => ({ lang: 'javascript', task, starter: starter.trim(), solution: solution.trim(), tests, hints });
const sql = (task: string, starter: string, solution: string, tests: Lab['tests'], hints: string[], setup = SHOP): Lab => ({ lang: 'sql', task, starter: starter.trim(), solution: solution.trim(), tests, hints, setup });

/** A runnable exercise for every Full Stack lesson that had only a written challenge. */
export const fullstackLabs2: Record<string, Lab> = {
  'm1-l1': js(
    'כתוב `parseUrl(url)` שמפרקת כתובת בלי הספרייה המובנית, ומחזירה `{ protocol, host, path }`. אם אין נתיב, `path` הוא `"/"`.',
    `
function parseUrl(url) {
  const parts = url.split('://');
  return { protocol: parts[0], host: parts[1], path: '/' };
}

console.log(parseUrl('https://shop.co.il/cart/items'));`,
    `
function parseUrl(url) {
  const [protocol, rest] = url.split('://');
  const slash = rest.indexOf('/');
  if (slash === -1) return { protocol, host: rest, path: '/' };
  return { protocol, host: rest.slice(0, slash), path: rest.slice(slash) };
}`,
    [{ name: 'נתיב עמוק', expr: "parseUrl('https://shop.co.il/cart/items')", expect: { protocol: 'https', host: 'shop.co.il', path: '/cart/items' } }, { name: 'בלי נתיב', expr: "parseUrl('http://example.com')", expect: { protocol: 'http', host: 'example.com', path: '/' } }],
    ['מצא את ה-`/` הראשון אחרי שם השרת עם `indexOf`.', '`indexOf` מחזיר ‎-1 כשאין `/`.'],
  ),
  'm1-l2': js(
    'כתוב `statusFor(result)` שבוחרת Status Code: הצלחה `200`, יצירה `201`, קלט לא תקין `400`, לא מחובר `401`, אין הרשאה `403`, לא נמצא `404`, וכל דבר אחר `500`. הקלט הוא `{ ok, created, error }`, ו-`error` הוא `"invalid"`, `"anonymous"`, `"forbidden"` או `"missing"`.',
    `
function statusFor(result) {
  if (result.ok) return 200;
  return 500;
}`,
    `
function statusFor(result) {
  if (result.ok) return result.created ? 201 : 200;
  const codes = { invalid: 400, anonymous: 401, forbidden: 403, missing: 404 };
  return codes[result.error] ?? 500;
}`,
    [{ name: 'קריאה', expr: 'statusFor({ ok: true })', expect: 200 }, { name: 'יצירה', expr: 'statusFor({ ok: true, created: true })', expect: 201 }, { name: 'שגיאות צפויות', expr: "['invalid', 'anonymous', 'forbidden', 'missing'].map((error) => statusFor({ error }))", expect: [400, 401, 403, 404] }, { name: 'תקלה לא מוכרת', expr: "statusFor({ error: 'db down' })", expect: 500 }],
    ['אובייקט מיפוי קצר יותר משרשרת `if`.', '`??` נותן ברירת מחדל כשהמפתח לא נמצא.'],
  ),
  'm1-l3': js(
    'כתוב `escapeHtml(text)` כדי שטקסט של משתמש יוצג כטקסט ולא ירוץ כקוד (XSS). החלף `&`, `<`, `>`, `"` ב-`&amp;`, `&lt;`, `&gt;`, `&quot;`.',
    `
function escapeHtml(text) {
  return text.replace('<', '&lt;');
}

console.log(escapeHtml('<b>hi</b>'));`,
    `
function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}`,
    [{ name: 'תגית', expr: "escapeHtml('<b>hi</b>')", expect: '&lt;b&gt;hi&lt;/b&gt;' }, { name: 'הסדר חשוב', expr: "escapeHtml('a < b & c')", expect: 'a &lt; b &amp; c' }, { name: 'מרכאות', expr: `escapeHtml('say "hi"')`, expect: 'say &quot;hi&quot;' }],
    ['`replace` עם טקסט מחליף רק מופע אחד.', 'התחל מ-`&`, אחרת תחליף גם את ה-`&` של `&lt;`.'],
  ),
  'm2-l3': js(
    'TypeScript נעלם בזמן ריצה, ולכן קלט חיצוני בודקים בקוד. כתוב `parseUser(input)`: החזר `{ ok: true, value: { name, age } }` כש-`name` הוא טקסט לא ריק ו-`age` מספר שלם מ-0 ומעלה. אחרת החזר `{ ok: false, errors: [...] }` עם שמות השדות השגויים.',
    `
function parseUser(input) {
  return { ok: true, value: input };
}`,
    `
function parseUser(input) {
  const errors = [];
  if (typeof input?.name !== 'string' || input.name.trim() === '') errors.push('name');
  if (!Number.isInteger(input?.age) || input.age < 0) errors.push('age');
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { name: input.name, age: input.age } };
}`,
    [{ name: 'תקין, ושדה מיותר נזרק', expr: "parseUser({ name: 'Dana', age: 30, admin: true })", expect: { ok: true, value: { name: 'Dana', age: 30 } } }, { name: 'גיל כטקסט', expr: "parseUser({ name: 'Dana', age: '30' })", expect: { ok: false, errors: ['age'] } }, { name: 'null', expr: 'parseUser(null)', expect: { ok: false, errors: ['name', 'age'] } }],
    ['`Number.isInteger` מחזיר `false` גם לטקסט.', 'בנה אובייקט חדש ואל תחזיר את `input`: כך שדות לא צפויים לא נכנסים.', '`input?.name` לא נופל על `null`.'],
  ),
  'm3-l1': js(
    'כתוב `isCompatible(range, version)`, כמו npm. טווח `^1.4.2` מתיר את אותו Major ומעלה, `~1.4.2` את אותו Major ו-Minor ומעלה, ובלי סימן נדרש שוויון. הגרסאות כאן מתחילות מ-1.',
    `
function isCompatible(range, version) {
  return range.slice(1) === version;
}`,
    `
function isCompatible(range, version) {
  const [major, minor, patch] = version.split('.').map(Number);
  const [a, b, c] = range.replace(/^[\\^~]/, '').split('.').map(Number);
  if (range[0] === '^') return major === a && (minor > b || (minor === b && patch >= c));
  if (range[0] === '~') return major === a && minor === b && patch >= c;
  return range === version;
}`,
    [{ name: 'Minor חדש', expr: "isCompatible('^1.4.2', '1.10.0')", expect: true }, { name: 'Major חדש', expr: "isCompatible('^1.4.2', '2.0.0')", expect: false }, { name: 'ישן מדי', expr: "isCompatible('^1.4.2', '1.4.1')", expect: false }, { name: 'טילדה', expr: "[isCompatible('~1.4.2', '1.4.9'), isCompatible('~1.4.2', '1.5.0')]", expect: [true, false] }, { name: 'מדויק', expr: "[isCompatible('1.4.2', '1.4.2'), isCompatible('1.4.2', '1.4.3')]", expect: [true, false] }],
    ['פצל לפי נקודה והמר למספרים: כטקסט, `"10"` קטן מ-`"4"`.', 'ב-`^`: Minor גדול יותר מספיק; אם הוא שווה, בודקים Patch.'],
  ),
  'm3-l2': js(
    'כתוב `merge(base, ours, theirs)`, מיזוג משולש פשוט של Git לשורה אחת. אם רק צד אחד שינה, קח אותו. אם שניהם שינו לאותו דבר, קח אותו. אחרת החזר `"CONFLICT"`.',
    `
function merge(base, ours, theirs) {
  return theirs;
}`,
    `
function merge(base, ours, theirs) {
  if (ours === theirs) return ours;
  if (ours === base) return theirs;
  if (theirs === base) return ours;
  return 'CONFLICT';
}`,
    [{ name: 'רק הם שינו', expr: "merge('a', 'a', 'b')", expect: 'b' }, { name: 'רק אנחנו שינינו', expr: "merge('a', 'c', 'a')", expect: 'c' }, { name: 'שינוי זהה', expr: "merge('a', 'b', 'b')", expect: 'b' }, { name: 'התנגשות', expr: "merge('a', 'b', 'c')", expect: 'CONFLICT' }],
    ['השווה כל צד ל-`base` כדי לדעת מי שינה.'],
  ),
  'm3-l3': js(
    'בדיקה טובה תופסת באג. כתוב `suite(add)` שמקבלת מימוש של `applyDiscount(price, percent)` ומחזירה `true` רק אם הוא נכון. מימוש נכון: מחיר אחרי הנחה, מעוגל לשלם, ואף פעם לא שלילי. הבדיקה צריכה לאשר את התקין ולפסול את שלושת השבורים.',
    `
function suite(applyDiscount) {
  return applyDiscount(100, 10) === 90;
}

const good = (price, percent) => Math.max(0, Math.round(price * (1 - percent / 100)));
const noRound = (price, percent) => Math.max(0, price * (1 - percent / 100));
const negative = (price, percent) => Math.round(price * (1 - percent / 100));
const fixed = (price, percent) => price - percent;`,
    `
function suite(applyDiscount) {
  const cases = [
    [100, 10, 90],
    [200, 10, 180],
    [99, 10, 89],
    [100, 150, 0],
  ];
  return cases.every(([price, percent, expected]) => applyDiscount(price, percent) === expected);
}

const good = (price, percent) => Math.max(0, Math.round(price * (1 - percent / 100)));
const noRound = (price, percent) => Math.max(0, price * (1 - percent / 100));
const negative = (price, percent) => Math.round(price * (1 - percent / 100));
const fixed = (price, percent) => price - percent;`,
    [{ name: 'מאשר מימוש תקין', expr: 'suite(good)', expect: true }, { name: 'תופס חוסר עיגול', expr: 'suite(noRound)', expect: false }, { name: 'תופס מחיר שלילי', expr: 'suite(negative)', expect: false }, { name: 'תופס חיסור במקום אחוז', expr: 'suite(fixed)', expect: false }],
    ['כתוב טבלת מקרים: קלט ותוצאה צפויה.', 'מחיר 100 לא מבדיל בין 10 אחוז ל-10 שקלים. בחר מחיר אחר.', 'הנחה של 150% בודקת את הגבול התחתון.'],
  ),
  'm4-l2': js(
    'כתוב `getOrder(orders, user, id)` שמחזירה `{ status, body }`. בלי משתמש: `401`. הזמנה שלא קיימת **או ששייכת לאחר**: `404`, כדי לא לגלות שהיא קיימת. מנהל (`role: "admin"`) רואה הכול. הצלחה: `200` וההזמנה. בשגיאה `body` הוא `null`.',
    `
function getOrder(orders, user, id) {
  const order = orders.find((item) => item.id === id);
  return { status: 200, body: order };
}

const orders = [{ id: 1, userId: 7 }, { id: 2, userId: 8 }];`,
    `
function getOrder(orders, user, id) {
  if (!user) return { status: 401, body: null };
  const order = orders.find((item) => item.id === id);
  const allowed = order && (order.userId === user.id || user.role === 'admin');
  if (!allowed) return { status: 404, body: null };
  return { status: 200, body: order };
}

const orders = [{ id: 1, userId: 7 }, { id: 2, userId: 8 }];`,
    [{ name: 'ההזמנה שלי', expr: 'getOrder(orders, { id: 7 }, 1)', expect: { status: 200, body: { id: 1, userId: 7 } } }, { name: 'של משתמש אחר (IDOR)', expr: 'getOrder(orders, { id: 7 }, 2)', expect: { status: 404, body: null } }, { name: 'לא מחובר', expr: 'getOrder(orders, null, 1)', expect: { status: 401, body: null } }, { name: 'מנהל', expr: "getOrder(orders, { id: 1, role: 'admin' }, 2).status", expect: 200 }, { name: 'לא קיימת', expr: 'getOrder(orders, { id: 7 }, 99)', expect: { status: 404, body: null } }],
    ['בדוק זהות לפני שמחפשים נתונים.', 'החזר אותה תשובה בדיוק ל״לא קיים״ ול״לא שלך״.'],
  ),
  'm5-l1': sql(
    'הוסף משתמשת `Gil` מ-`Eilat` עם `id` 4, ואז הצג `name` של כל מי שגר ב-`Eilat`, לפי סדר אלפביתי.',
    `
SELECT name FROM users;`,
    `
INSERT INTO users (id, name, city) VALUES (4, 'Gil', 'Eilat');
SELECT name FROM users WHERE city = 'Eilat' ORDER BY name;`,
    [{ name: 'תושבי אילת', expect: [['Gil'], ['Omer']] }, { name: 'השורה נשמרה', expr: 'SELECT id, name, city FROM users WHERE id = 4', expect: [[4, 'Gil', 'Eilat']] }],
    ['`INSERT INTO users (id, name, city) VALUES (…)`.', 'שתי פקודות מופרדות בנקודה-פסיק.'],
  ),
  'm5-l2': sql(
    'הצג לכל משתמש את השם ואת סכום ההזמנות ששולמו (`paid`), מהגבוה לנמוך. גם מי שלא קנה צריך להופיע, עם `0`.',
    `
SELECT u.name, SUM(o.total)
FROM users u
JOIN orders o ON o.user_id = u.id
GROUP BY u.id;`,
    `
SELECT u.name, COALESCE(SUM(o.total), 0) AS paid
FROM users u
LEFT JOIN orders o ON o.user_id = u.id AND o.status = 'paid'
GROUP BY u.id
ORDER BY paid DESC;`,
    [{ name: 'כולם, כולל אפס', expect: [['Omer', 300], ['Dana', 170], ['Noa', 0]] }],
    ['`LEFT JOIN` שומר גם משתמש בלי הזמנות.', 'תנאי על `orders` ב-`WHERE` יעיף את Noa. שים אותו ב-`ON`.', '`COALESCE(…, 0)` הופך `NULL` לאפס.'],
  ),
  'm5-l3': sql(
    'השאילתה `WHERE user_id = ? AND created_at >= ?` סורקת את כל הטבלה. צור אינדקס מורכב בשם `orders_user_date` שמתאים לה: קודם העמודה שבודקים בה שוויון, ואז עמודת הטווח.',
    `
CREATE INDEX orders_user_date ON orders(status);`,
    `
CREATE INDEX orders_user_date ON orders(user_id, created_at);`,
    [{ name: 'סדר העמודות', expr: "SELECT name FROM pragma_index_info('orders_user_date') ORDER BY seqno", expect: [['user_id'], ['created_at']] }, { name: 'התוצאה לא השתנתה', expr: "SELECT id FROM orders WHERE user_id = 1 AND created_at >= '2026-01-04' ORDER BY id", expect: [[2], [4]] }],
    ['שוויון לפני טווח: כך האינדקס מצמצם משני הכיוונים.'],
  ),
  'm6-l1': js(
    'Component הוא פונקציה מ-Props למבנה מסך. כתוב `CartList({ items })` עם העוזר `h(tag, props, ...children)`: `ul` ובו `li` לכל פריט, עם `key` שהוא ה-`id` ותוכן `name`. כשהסל ריק, החזר `p` עם הטקסט `Cart is empty`.',
    `
const h = (tag, props, ...children) => ({ tag, props: props ?? {}, children: children.flat() });

function CartList({ items }) {
  return h('ul', null, items.map((item, index) => h('li', { key: index }, item.name)));
}`,
    `
const h = (tag, props, ...children) => ({ tag, props: props ?? {}, children: children.flat() });

function CartList({ items }) {
  if (items.length === 0) return h('p', null, 'Cart is empty');
  return h('ul', null, items.map((item) => h('li', { key: item.id }, item.name)));
}`,
    [{ name: 'רשימה', expr: "CartList({ items: [{ id: 'a1', name: 'Tent' }, { id: 'b2', name: 'Map' }] })", expect: { tag: 'ul', props: {}, children: [{ tag: 'li', props: { key: 'a1' }, children: ['Tent'] }, { tag: 'li', props: { key: 'b2' }, children: ['Map'] }] } }, { name: 'מצב ריק', expr: 'CartList({ items: [] })', expect: { tag: 'p', props: {}, children: ['Cart is empty'] } }],
    ['טפל במצב הריק לפני הרשימה.', '`index` כ-`key` נשבר כשמוחקים מהאמצע. השתמש ב-`id`.'],
  ),
  'm6-l2': js(
    'כתוב Reducer: `cart(state, action)`. `add` מוסיף `{ id, qty: 1 }` או מגדיל `qty` ב-1, ו-`remove` מוריד את הפריט. **אסור לשנות את ה-state הקיים**: React מזהה שינוי לפי הפניה חדשה.',
    `
function cart(state, action) {
  if (action.type === 'add') state.push({ id: action.id, qty: 1 });
  return state;
}

const frozen = Object.freeze([Object.freeze({ id: 'a', qty: 1 })]);`,
    `
function cart(state, action) {
  if (action.type === 'add') {
    if (state.some((item) => item.id === action.id)) {
      return state.map((item) => (item.id === action.id ? { ...item, qty: item.qty + 1 } : item));
    }
    return [...state, { id: action.id, qty: 1 }];
  }
  if (action.type === 'remove') return state.filter((item) => item.id !== action.id);
  return state;
}

const frozen = Object.freeze([Object.freeze({ id: 'a', qty: 1 })]);`,
    [{ name: 'פריט חדש', expr: "cart(frozen, { type: 'add', id: 'b' })", expect: [{ id: 'a', qty: 1 }, { id: 'b', qty: 1 }] }, { name: 'הגדלת כמות', expr: "cart(frozen, { type: 'add', id: 'a' })", expect: [{ id: 'a', qty: 2 }] }, { name: 'הסרה', expr: "cart(frozen, { type: 'remove', id: 'a' })", expect: [] }, { name: 'פעולה לא מוכרת', expr: "cart(frozen, { type: 'x' }) === frozen", expect: true }],
    ['`[...state, item]` במקום `push`.', '`map` עם `{ ...item, qty: item.qty + 1 }` לעדכון פריט אחד.'],
  ),
  'm6-l3': js(
    'כתוב `async toggleLike(store, id, save)`, Optimistic Update: עדכן מיד את `store.liked[id]` להפך ממה שהיה, ואז חכה ל-`save(id, value)`. אם השמירה נכשלת, החזר את הערך הקודם. החזר `true` בהצלחה ו-`false` בכישלון.',
    `
async function toggleLike(store, id, save) {
  await save(id, !store.liked[id]);
  store.liked[id] = !store.liked[id];
  return true;
}

const store = { liked: { a: false } };
const seen = [];
const works = async (id) => { seen.push(store.liked[id]); };
const fails = async () => { throw new Error('offline'); };`,
    `
async function toggleLike(store, id, save) {
  const before = store.liked[id];
  store.liked[id] = !before;
  try {
    await save(id, !before);
    return true;
  } catch {
    store.liked[id] = before;
    return false;
  }
}

const store = { liked: { a: false } };
const seen = [];
const works = async (id) => { seen.push(store.liked[id]); };
const fails = async () => { throw new Error('offline'); };`,
    [{ name: 'המסך מתעדכן לפני השרת', expr: "[await toggleLike(store, 'a', works), seen, store.liked.a]", expect: [true, [true], true] }, { name: 'כישלון מחזיר אחורה', expr: "[await toggleLike(store, 'a', fails), store.liked.a]", expect: [false, false] }],
    ['שמור את הערך הקודם לפני השינוי.', 'עטוף את `await save` ב-`try/catch`.'],
  ),
  'm7-l1': js(
    'כתוב `chooseTransport({ direction, everySeconds })`. שני הכיוונים (`"both"`): `"websocket"`. רק מהשרת ללקוח: עדכון כל 30 שניות או לאט יותר הוא `"polling"`, ומהיר יותר הוא `"sse"`.',
    `
function chooseTransport({ direction, everySeconds }) {
  return 'websocket';
}`,
    `
function chooseTransport({ direction, everySeconds }) {
  if (direction === 'both') return 'websocket';
  return everySeconds >= 30 ? 'polling' : 'sse';
}`,
    [{ name: "צ'אט", expr: "chooseTransport({ direction: 'both', everySeconds: 1 })", expect: 'websocket' }, { name: 'מחירים חיים', expr: "chooseTransport({ direction: 'server', everySeconds: 1 })", expect: 'sse' }, { name: 'בדיוק 30', expr: "chooseTransport({ direction: 'server', everySeconds: 30 })", expect: 'polling' }],
    ['בדוק קודם אם הלקוח צריך לשלוח.'],
  ),
  'm7-l3': js(
    'כתוב `createBus(servers)`, מודל של Redis Pub/Sub. `publish(room, message)` מגיע לכל השרתים, וכל שרת מוסיף ל-`inbox` של כל לקוח שלו שנמצא בחדר. כל לקוח מקבל את ההודעה פעם אחת.',
    `
function createBus(servers) {
  return {
    publish(room, message) {
      for (const client of servers[0].clients) client.inbox.push(message);
    },
  };
}

const client = (room) => ({ room, inbox: [] });
const servers = [{ clients: [client('tlv'), client('eilat')] }, { clients: [client('tlv')] }];
const inboxes = () => servers.map((server) => server.clients.map((c) => c.inbox));`,
    `
function createBus(servers) {
  return {
    publish(room, message) {
      for (const server of servers) {
        for (const client of server.clients) {
          if (client.room === room) client.inbox.push(message);
        }
      }
    },
  };
}

const client = (room) => ({ room, inbox: [] });
const servers = [{ clients: [client('tlv'), client('eilat')] }, { clients: [client('tlv')] }];
const inboxes = () => servers.map((server) => server.clients.map((c) => c.inbox));`,
    [{ name: 'גם בשרת השני', expr: "(createBus(servers).publish('tlv', 'hi'), inboxes())", expect: [[['hi'], []], [['hi']]] }, { name: 'חדר ריק', expr: "(createBus(servers).publish('nowhere', 'hi'), inboxes())", expect: [[[], []], [[]]] }],
    ['לולאה על השרתים, ובתוכה לולאה על הלקוחות.', 'סנן לפי `client.room`.'],
  ),
  'm8-l1': js(
    'ב-Kafka הסדר נשמר רק בתוך Partition. כתוב `partitionFor(key, count)`: סכום קודי התווים של המפתח, מודולו `count`. אחר כך כתוב `route(events, count)` שמחזירה מערך של `count` מערכים עם ה-`id` של האירועים, לפי `event.key`.',
    `
function partitionFor(key, count) {
  return 0;
}

function route(events, count) {
  return events.map((event) => [event.id]);
}

const events = [{ id: 1, key: 'a' }, { id: 2, key: 'b' }, { id: 3, key: 'a' }];`,
    `
function partitionFor(key, count) {
  let sum = 0;
  for (const char of key) sum += char.charCodeAt(0);
  return sum % count;
}

function route(events, count) {
  const partitions = Array.from({ length: count }, () => []);
  for (const event of events) partitions[partitionFor(event.key, count)].push(event.id);
  return partitions;
}

const events = [{ id: 1, key: 'a' }, { id: 2, key: 'b' }, { id: 3, key: 'a' }];`,
    [{ name: 'חישוב', expr: "[partitionFor('a', 2), partitionFor('b', 2), partitionFor('ab', 10)]", expect: [1, 0, 5] }, { name: 'אותו מפתח, אותו סדר', expr: 'route(events, 2)', expect: [[2], [1, 3]] }],
    ['`charCodeAt(0)` של `a` הוא 97.', '`Array.from({ length: count }, () => [])` יוצר מערכים נפרדים.'],
  ),
  'm8-l3': sql(
    'Outbox: ההזמנה והאירוע נשמרים **באותה Transaction**. הוסף הזמנה 10 למשתמש 3 בסך 90 בסטטוס `paid` ובתאריך `2026-03-01`, ובאותה עסקה שורה ב-`outbox` עם `event` בערך `order.paid` ו-`order_id` 10.',
    `
INSERT INTO orders VALUES (10, 3, 90, 'paid', '2026-03-01');`,
    `
BEGIN;
INSERT INTO orders VALUES (10, 3, 90, 'paid', '2026-03-01');
INSERT INTO outbox (event, order_id) VALUES ('order.paid', 10);
COMMIT;`,
    [{ name: 'ההזמנה נשמרה', expr: 'SELECT user_id, total, status FROM orders WHERE id = 10', expect: [[3, 90, 'paid']] }, { name: 'האירוע ממתין לשליחה', expr: 'SELECT event, order_id, sent FROM outbox', expect: [['order.paid', 10, 0]] }],
    ['`BEGIN;` בהתחלה ו-`COMMIT;` בסוף.'],
    `${SHOP}\nCREATE TABLE outbox(id INTEGER PRIMARY KEY, event TEXT NOT NULL, order_id INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0);`,
  ),
  'm9-l1': js(
    'כתוב `costUsd(usage, price)`: עלות קריאה למודל. המחירים הם **למיליון Tokens**: `price.input`, `price.output` ו-`price.cached`. מתוך `usage.input`, החלק `usage.cached` מחויב במחיר המוזל.',
    `
function costUsd(usage, price) {
  return usage.input * price.input + usage.output * price.output;
}

const price = { input: 2, output: 10, cached: 0.2 };`,
    `
function costUsd(usage, price) {
  const cached = usage.cached ?? 0;
  const fresh = usage.input - cached;
  return (fresh * price.input + cached * price.cached + usage.output * price.output) / 1_000_000;
}

const price = { input: 2, output: 10, cached: 0.2 };`,
    [{ name: 'בלי Cache', expr: 'costUsd({ input: 1000000, output: 100000 }, price)', expect: 3 }, { name: 'עם Cache', expr: 'costUsd({ input: 1000000, cached: 500000, output: 0 }, price)', expect: 1.1 }],
    ['חלק במיליון בסוף.', 'הפחת את `cached` מ-`input`, אחרת תחייב פעמיים.'],
  ),
  'm9-l2': js(
    'כתוב `runTool(call, tools)`: קריאת כלי ממודל היא קלט לא מהימן. כלי לא מוכר: `{ error: "unknown tool" }`. `call.arguments` שאינו JSON תקין: `{ error: "invalid arguments" }`. כלי שנכשל: `{ error: <ההודעה> }`. אחרת `{ result }`.',
    `
function runTool(call, tools) {
  return { result: tools[call.name](JSON.parse(call.arguments)) };
}

const tools = { add: ({ a, b }) => a + b, boom: () => { throw new Error('db down'); } };`,
    `
function runTool(call, tools) {
  if (!Object.hasOwn(tools, call.name)) return { error: 'unknown tool' };
  let args;
  try {
    args = JSON.parse(call.arguments);
  } catch {
    return { error: 'invalid arguments' };
  }
  try {
    return { result: tools[call.name](args) };
  } catch (error) {
    return { error: error.message };
  }
}

const tools = { add: ({ a, b }) => a + b, boom: () => { throw new Error('db down'); } };`,
    [{ name: 'הצלחה', expr: `runTool({ name: 'add', arguments: '{"a":2,"b":3}' }, tools)`, expect: { result: 5 } }, { name: 'כלי מומצא', expr: "runTool({ name: 'toString', arguments: '{}' }, tools)", expect: { error: 'unknown tool' } }, { name: 'JSON שבור', expr: "runTool({ name: 'add', arguments: '{a:' }, tools)", expect: { error: 'invalid arguments' } }, { name: 'כלי שנפל', expr: "runTool({ name: 'boom', arguments: '{}' }, tools)", expect: { error: 'db down' } }],
    ['`tools["toString"]` קיים בכל אובייקט. בדוק עם `Object.hasOwn`.', 'שני `try` נפרדים: אחד לפענוח ואחד להרצה.'],
  ),
  'm9-l3': js(
    'כתוב `decide(action, limits)` לסוכן שמבצע פעולות. `read`: `"allow"`. `refund` עד `limits.auto` כולל: `"allow"`; מעל זה ועד `limits.max` כולל: `"ask"` (אדם מאשר); מעל זה: `"deny"`. כל סוג אחר: `"deny"`.',
    `
function decide(action, limits) {
  return 'allow';
}

const limits = { auto: 50, max: 500 };`,
    `
function decide(action, limits) {
  if (action.type === 'read') return 'allow';
  if (action.type !== 'refund') return 'deny';
  if (!(action.amount >= 0) || action.amount > limits.max) return 'deny';
  return action.amount <= limits.auto ? 'allow' : 'ask';
}

const limits = { auto: 50, max: 500 };`,
    [{ name: 'קריאה', expr: "decide({ type: 'read' }, limits)", expect: 'allow' }, { name: 'גבולות ההחזר', expr: "[50, 51, 500, 501].map((amount) => decide({ type: 'refund', amount }, limits))", expect: ['allow', 'ask', 'ask', 'deny'] }, { name: 'פעולה לא מוכרת', expr: "decide({ type: 'delete_user' }, limits)", expect: 'deny' }, { name: 'סכום חסר או שלילי', expr: "[decide({ type: 'refund' }, limits), decide({ type: 'refund', amount: -5 }, limits)]", expect: ['deny', 'deny'] }],
    ['ברירת המחדל היא `deny`.', 'השוואה עם `undefined` תמיד `false`, ולכן `!(amount >= 0)` תופס גם סכום חסר.'],
  ),
  'm10-l1': js(
    'Docker בונה שכבות: שורה שהשתנתה מבטלת את ה-Cache שלה **ושל כל מה שאחריה**. כתוב `rebuilt(steps, changed)`: `steps` הוא מערך של `{ run, uses }`, ו-`changed` רשימת קבצים. החזר את ה-`run` של כל השלבים שייבנו מחדש.',
    `
function rebuilt(steps, changed) {
  return steps.filter((step) => step.uses.some((file) => changed.includes(file))).map((step) => step.run);
}

const steps = [
  { run: 'COPY package.json', uses: ['package.json'] },
  { run: 'npm ci', uses: [] },
  { run: 'COPY src', uses: ['src'] },
  { run: 'npm run build', uses: [] },
];`,
    `
function rebuilt(steps, changed) {
  const first = steps.findIndex((step) => step.uses.some((file) => changed.includes(file)));
  return first === -1 ? [] : steps.slice(first).map((step) => step.run);
}

const steps = [
  { run: 'COPY package.json', uses: ['package.json'] },
  { run: 'npm ci', uses: [] },
  { run: 'COPY src', uses: ['src'] },
  { run: 'npm run build', uses: [] },
];`,
    [{ name: 'שינוי בקוד בלבד', expr: "rebuilt(steps, ['src'])", expect: ['COPY src', 'npm run build'] }, { name: 'תלות חדשה', expr: "rebuilt(steps, ['package.json']).length", expect: 4 }, { name: 'אין שינוי', expr: "rebuilt(steps, ['README.md'])", expect: [] }],
    ['מצא את השלב הראשון שנפגע עם `findIndex`.', '`slice(first)` מחזיר ממנו והלאה.'],
  ),
  'm10-l2': js(
    'כתוב `desiredReplicas(current, cpu, target, min, max)`, הנוסחה של HPA ב-Kubernetes: `ceil(current * cpu / target)`, ותמיד בין `min` ל-`max`.',
    `
function desiredReplicas(current, cpu, target, min, max) {
  return Math.floor(current * cpu / target);
}`,
    `
function desiredReplicas(current, cpu, target, min, max) {
  const wanted = Math.ceil((current * cpu) / target);
  return Math.min(max, Math.max(min, wanted));
}`,
    [{ name: 'עומס גבוה', expr: 'desiredReplicas(3, 90, 60, 2, 10)', expect: 5 }, { name: 'תקרה', expr: 'desiredReplicas(8, 100, 50, 2, 10)', expect: 10 }, { name: 'רצפה', expr: 'desiredReplicas(4, 5, 50, 2, 10)', expect: 2 }],
    ['עיגול למעלה: חצי שרת לא קיים.', '`Math.max(min, …)` ואז `Math.min(max, …)`.'],
  ),
  'm10-l3': js(
    'כתוב `errorBudget(total, failed, slo)`. `slo` באחוזים, למשל 99.9. החזר `{ allowed, left }`: כמה בקשות מותר להפסיד (מעוגל למטה) וכמה נשארו. `left` שלילי אומר שחרגנו.',
    `
function errorBudget(total, failed, slo) {
  return { allowed: total * slo, left: failed };
}`,
    `
function errorBudget(total, failed, slo) {
  const allowed = Math.floor((total * Math.round((100 - slo) * 1000)) / 100_000);
  return { allowed, left: allowed - failed };
}`,
    [{ name: 'SLO של 99.9', expr: 'errorBudget(1000000, 400, 99.9)', expect: { allowed: 1000, left: 600 } }, { name: 'חריגה', expr: 'errorBudget(10000, 150, 99)', expect: { allowed: 100, left: -50 } }],
    ['מותר להפסיד `100 - slo` אחוזים.', '`100 - 99.9` לא מדויק בבינארי. עגל לאלפיות אחוז לפני החישוב.'],
  ),
};
