import type { Lab } from '../lab/types';

/** Runnable exercises added to the existing Full Stack lessons, next to their written challenge. */
export const fullstackLabs: Record<string, Lab> = {
  'm2-l1': {
    lang: 'javascript',
    task: 'כתוב `shippingFee(total, isMember)`: חבר מועדון לא משלם. אחרת, מ-200 ומעלה המשלוח חינם, ומתחת לזה הוא עולה 25.',
    starter: 'function shippingFee(total, isMember) {\n  return 25;\n}\n\nconsole.log(shippingFee(120, false));',
    solution: 'function shippingFee(total, isMember) {\n  if (isMember || total >= 200) return 0;\n  return 25;\n}',
    tests: [{ name: 'מתחת לסף', expr: 'shippingFee(199, false)', expect: 25 }, { name: 'בדיוק בסף', expr: 'shippingFee(200, false)', expect: 0 }, { name: 'חבר מועדון', expr: 'shippingFee(10, true)', expect: 0 }],
    hints: ['חבר שני תנאים עם `||`.'],
  },
  'm2-l2': {
    lang: 'javascript',
    task: 'כתוב `async loadAll(ids, fetchItem)`: טען את כל הפריטים **במקביל** והחזר מערך לפי סדר ה-`ids`. פריט שנכשל יופיע כ-`null` ולא יפיל את השאר.',
    starter: "async function loadAll(ids, fetchItem) {\n  return ids.map((id) => fetchItem(id));\n}\n\nconst fetchItem = async (id) => {\n  if (id === 0) throw new Error('missing');\n  return 'item' + id;\n};\nlet active = 0;\nlet peak = 0;\nconst slow = async (id) => {\n  peak = Math.max(peak, ++active);\n  await new Promise((resolve) => setTimeout(resolve, 5));\n  active--;\n  return id;\n};",
    solution: "async function loadAll(ids, fetchItem) {\n  return Promise.all(ids.map((id) => fetchItem(id).catch(() => null)));\n}\n\nconst fetchItem = async (id) => {\n  if (id === 0) throw new Error('missing');\n  return 'item' + id;\n};\nlet active = 0;\nlet peak = 0;\nconst slow = async (id) => {\n  peak = Math.max(peak, ++active);\n  await new Promise((resolve) => setTimeout(resolve, 5));\n  active--;\n  return id;\n};",
    tests: [{ name: 'הסדר נשמר', expr: 'await loadAll([2, 1], fetchItem)', expect: ['item2', 'item1'] }, { name: 'כישלון אחד', expr: 'await loadAll([1, 0], fetchItem)', expect: ['item1', null] }, { name: 'במקביל', expr: 'await loadAll([1, 2, 3], slow).then(() => peak)', expect: 3 }],
    hints: ['`Promise.all` ממתין לכולם.', 'הוסף `.catch(() => null)` לכל Promise בנפרד.'],
  },
  'm4-l1': {
    lang: 'javascript',
    task: 'כתוב `run(middlewares, req)`, גרסה קטנה של Express. כל Middleware מקבל `(req, next)`. קרא לראשון; כשהוא קורא ל-`next()` עוברים לבא. החזר את מה שהראשון החזיר. אחרי האחרון, `next()` מחזיר `"404"`.',
    starter: "function run(middlewares, req) {\n  return '404';\n}\n\nconst auth = (req, next) => (req.user ? next() : '401');\nconst hello = (req) => 'hello ' + req.user;\nconst log = (req, next) => 'logged ' + next();",
    solution: "function run(middlewares, req) {\n  const step = (i) => (i < middlewares.length ? middlewares[i](req, () => step(i + 1)) : '404');\n  return step(0);\n}\n\nconst auth = (req, next) => (req.user ? next() : '401');\nconst hello = (req) => 'hello ' + req.user;\nconst log = (req, next) => 'logged ' + next();",
    tests: [{ name: 'עובר את כולם', expr: "run([log, auth, hello], { user: 'Dana' })", expect: 'logged hello Dana' }, { name: 'נעצר באמצע', expr: 'run([auth, hello], {})', expect: '401' }, { name: 'אין מטפל', expr: 'run([log], {})', expect: 'logged 404' }],
    hints: ['פונקציה פנימית `step(i)` שמריצה את Middleware מספר i.', 'ה-`next` של שלב i הוא `() => step(i + 1)`.'],
  },
  'm4-l3': {
    lang: 'javascript',
    task: 'כתוב `makeCharger(charge)` שמחזירה פונקציה `(key, amount)`. קריאה חוזרת עם אותו Idempotency Key מחזירה את התוצאה הראשונה **בלי לחייב שוב**, גם אם הסכום שונה.',
    starter: "function makeCharger(charge) {\n  return (key, amount) => charge(amount);\n}\n\nlet charged = [];\nconst pay = makeCharger((amount) => {\n  charged.push(amount);\n  return 'receipt-' + charged.length;\n});",
    solution: "function makeCharger(charge) {\n  const results = new Map();\n  return (key, amount) => {\n    if (!results.has(key)) results.set(key, charge(amount));\n    return results.get(key);\n  };\n}\n\nlet charged = [];\nconst pay = makeCharger((amount) => {\n  charged.push(amount);\n  return 'receipt-' + charged.length;\n});",
    tests: [{ name: 'לחיצה כפולה', expr: "[pay('k1', 50), pay('k1', 50), charged]", expect: ['receipt-1', 'receipt-1', [50]] }, { name: 'מפתחות שונים', expr: "[pay('a', 10), pay('b', 20), charged]", expect: ['receipt-1', 'receipt-2', [10, 20]] }],
    hints: ['שמור תוצאות ב-`Map` לפי המפתח.', 'ה-`Map` נוצר מחוץ לפונקציה המוחזרת.'],
  },
  'm7-l2': {
    lang: 'javascript',
    task: 'כתוב `backoff(attempt, base, max)`: זמן ההמתנה לפני ניסיון חיבור. ניסיון 0 ממתין `base`, וכל ניסיון מכפיל, עד תקרה של `max`. בלי Jitter, כדי שאפשר יהיה לבדוק.',
    starter: 'function backoff(attempt, base, max) {\n  return base * attempt;\n}',
    solution: 'function backoff(attempt, base, max) {\n  return Math.min(max, base * 2 ** attempt);\n}',
    tests: [{ name: 'ניסיון ראשון', expr: 'backoff(0, 500, 30000)', expect: 500 }, { name: 'הכפלה', expr: 'backoff(3, 500, 30000)', expect: 4000 }, { name: 'תקרה', expr: 'backoff(20, 500, 30000)', expect: 30000 }],
    hints: ['חזקה: `2 ** attempt`.', '`Math.min` נותן תקרה.'],
  },
  'm8-l2': {
    lang: 'javascript',
    task: 'כתוב `async consume(messages, handle, maxAttempts)`. נסה כל הודעה עד `maxAttempts` פעמים; אם כולן נכשלו העבר את ה-`id` שלה ל-DLQ והמשך לבאה. הודעה עם `id` שכבר טופל בהצלחה מדולגת. החזר `{ done, dlq }`.',
    starter: "async function consume(messages, handle, maxAttempts) {\n  const done = [];\n  const dlq = [];\n  return { done, dlq };\n}\n\nconst msg = (id) => ({ id });\nlet calls = 0;\nconst poison = async (m) => {\n  calls++;\n  if (m.id === 'bad') throw new Error('boom');\n};",
    solution: "async function consume(messages, handle, maxAttempts) {\n  const done = [];\n  const dlq = [];\n  for (const message of messages) {\n    if (done.includes(message.id)) continue;\n    for (let attempt = 1; attempt <= maxAttempts; attempt++) {\n      try {\n        await handle(message);\n        done.push(message.id);\n        break;\n      } catch {\n        if (attempt === maxAttempts) dlq.push(message.id);\n      }\n    }\n  }\n  return { done, dlq };\n}\n\nconst msg = (id) => ({ id });\nlet calls = 0;\nconst poison = async (m) => {\n  calls++;\n  if (m.id === 'bad') throw new Error('boom');\n};",
    tests: [{ name: 'Poison message לא תוקעת', expr: "await consume([msg('a'), msg('bad'), msg('b')], poison, 3)", expect: { done: ['a', 'b'], dlq: ['bad'] } }, { name: 'מסירה כפולה', expr: "await consume([msg('a'), msg('a')], poison, 3).then((r) => [r.done, calls])", expect: [['a'], 1] }, { name: 'מספר ניסיונות', expr: "await consume([msg('bad')], poison, 3).then(() => calls)", expect: 3 }],
    hints: ['לולאה חיצונית על הודעות ופנימית על ניסיונות.', 'אחרי הצלחה `break`.'],
  },
};
