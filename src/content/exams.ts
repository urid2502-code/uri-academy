import type { Lab } from '../lab/types';
import type { TrackId } from './index';
import { TRAVEL_DB } from './sql';

export const EXAM_QUESTIONS = 20;
export const EXAM_PASS = 0.8;

export interface ExamTask {
  id: string;
  title: string;
  lab: Lab;
}

/** Coding tasks that appear only in the certification exam. Java has none: the browser cannot compile Java. */
export const examTasks: Record<TrackId, ExamTask[]> = {
  fullstack: [
    {
      id: 'retry', title: 'Retry עם תקרה',
      lab: {
        lang: 'javascript',
        task: 'כתוב `async retry(fn, attempts)`. קרא ל-`await fn()` עד `attempts` פעמים והחזר את התוצאה הראשונה שהצליחה. אם כל הניסיונות נכשלו, זרוק את השגיאה **האחרונה**. אל תקרא ל-`fn` אחרי הצלחה.',
        starter: "async function retry(fn, attempts) {\n  return fn();\n}\n\n// עוזר לבדיקות: נכשל n פעמים ואז מצליח\nconst flaky = (n) => {\n  let calls = 0;\n  return async () => {\n    calls++;\n    if (calls <= n) throw new Error('fail ' + calls);\n    return 'ok after ' + calls;\n  };\n};\nconst outcome = async (promise) => promise.catch((e) => e.message);",
        solution: "async function retry(fn, attempts) {\n  let last;\n  for (let i = 0; i < attempts; i++) {\n    try {\n      return await fn();\n    } catch (error) {\n      last = error;\n    }\n  }\n  throw last;\n}\n\nconst flaky = (n) => {\n  let calls = 0;\n  return async () => {\n    calls++;\n    if (calls <= n) throw new Error('fail ' + calls);\n    return 'ok after ' + calls;\n  };\n};\nconst outcome = async (promise) => promise.catch((e) => e.message);",
        tests: [{ name: 'הצלחה מיידית', expr: 'await outcome(retry(flaky(0), 3))', expect: 'ok after 1' }, { name: 'הצלחה בניסיון האחרון', expr: 'await outcome(retry(flaky(2), 3))', expect: 'ok after 3' }, { name: 'כישלון מוחלט', expr: 'await outcome(retry(flaky(9), 3))', expect: 'fail 3' }],
      },
    },
    {
      id: 'paginate', title: 'עימוד בטוח',
      lab: {
        lang: 'javascript',
        task: 'כתוב `paginate(items, page, size)`, כשהעמוד הראשון הוא 1. החזר `{ items, page, pages }`. עמוד קטן מ-1 הופך ל-1, וגדול מהאחרון הופך לאחרון. רשימה ריקה היא עמוד אחד ריק.',
        starter: 'function paginate(items, page, size) {\n  return { items: items.slice(page * size, page * size + size), page, pages: items.length / size };\n}',
        solution: 'function paginate(items, page, size) {\n  const pages = Math.max(1, Math.ceil(items.length / size));\n  const current = Math.min(Math.max(1, page), pages);\n  const start = (current - 1) * size;\n  return { items: items.slice(start, start + size), page: current, pages };\n}',
        tests: [{ name: 'עמוד ראשון', expr: 'paginate([1, 2, 3, 4, 5], 1, 2)', expect: { items: [1, 2], page: 1, pages: 3 } }, { name: 'מעבר לסוף', expr: 'paginate([1, 2, 3, 4, 5], 9, 2)', expect: { items: [5], page: 3, pages: 3 } }, { name: 'רשימה ריקה', expr: 'paginate([], 1, 10)', expect: { items: [], page: 1, pages: 1 } }, { name: 'עמוד שלילי', expr: 'paginate([7], -4, 2)', expect: { items: [7], page: 1, pages: 1 } }],
      },
    },
  ],
  java: [],
  'python-data': [
    {
      id: 'budget', title: 'חריגות מתקציב',
      lab: {
        lang: 'python',
        task: 'כתוב `over_budget(expenses, limits)`. `expenses` היא רשימת זוגות `(category, amount)`, ו-`limits` מילון מקטגוריה לתקרה. החזר מילון של הקטגוריות שחרגו ובכמה. קטגוריה בלי תקרה לא נבדקת.',
        starter: 'def over_budget(expenses, limits):\n    return {}',
        solution: 'def over_budget(expenses, limits):\n    totals = {}\n    for category, amount in expenses:\n        totals[category] = totals.get(category, 0) + amount\n    return {c: total - limits[c] for c, total in totals.items() if c in limits and total > limits[c]}',
        tests: [{ name: 'חריגה מצטברת', expr: 'over_budget([("food", 60), ("food", 50), ("bus", 5)], {"food": 100, "bus": 20})', expect: { food: 10 } }, { name: 'בדיוק בתקרה', expr: 'over_budget([("food", 100)], {"food": 100})', expect: {} }, { name: 'בלי תקרה', expr: 'over_budget([("gift", 500)], {"food": 1})', expect: {} }],
      },
    },
    {
      id: 'streak', title: 'הרצף הארוך ביותר',
      lab: {
        lang: 'python',
        task: 'כתוב `longest_streak(days)`: אורך הרצף הארוך ביותר של מספרי ימים עוקבים. הקלט לא ממוין ויכול לכלול כפילויות.',
        starter: 'def longest_streak(days):\n    best = 0\n    return best',
        solution: 'def longest_streak(days):\n    known = set(days)\n    best = 0\n    for day in known:\n        if day - 1 in known:\n            continue\n        length = 1\n        while day + length in known:\n            length += 1\n        best = max(best, length)\n    return best',
        tests: [{ name: 'לא ממוין', expr: 'longest_streak([10, 3, 1, 2, 11])', expect: 3 }, { name: 'כפילויות', expr: 'longest_streak([5, 5, 6])', expect: 2 }, { name: 'ריק', expr: 'longest_streak([])', expect: 0 }],
      },
    },
  ],
  algorithms: [
    {
      id: 'merge', title: 'מיזוג טווחים',
      lab: {
        lang: 'javascript',
        task: 'כתוב `mergeRanges(ranges)`. כל טווח הוא `[start, end]`. מזג טווחים חופפים או נוגעים (`[1,3]` ו-`[3,5]`) והחזר לפי סדר ההתחלה. הקלט לא ממוין, ואסור לשנות אותו.',
        starter: 'function mergeRanges(ranges) {\n  return ranges;\n}',
        solution: 'function mergeRanges(ranges) {\n  const out = [];\n  for (const [start, end] of [...ranges].sort((a, b) => a[0] - b[0])) {\n    const last = out[out.length - 1];\n    if (last && start <= last[1]) last[1] = Math.max(last[1], end);\n    else out.push([start, end]);\n  }\n  return out;\n}',
        tests: [{ name: 'חפיפה ולא ממוין', expr: 'mergeRanges([[8, 10], [1, 3], [2, 6]])', expect: [[1, 6], [8, 10]] }, { name: 'נגיעה', expr: 'mergeRanges([[1, 3], [3, 5]])', expect: [[1, 5]] }, { name: 'טווח מוכל', expr: 'mergeRanges([[1, 9], [2, 3]])', expect: [[1, 9]] }, { name: 'המקור לא משתנה', expr: '(() => { const r = [[2, 3], [1, 2]]; mergeRanges(r); return r; })()', expect: [[2, 3], [1, 2]] }],
      },
    },
    {
      id: 'islands', title: 'ספירת איים',
      lab: {
        lang: 'javascript',
        task: 'כתוב `countIslands(grid)`. הרשת מורכבת מ-1 (יבשה) ו-0 (מים). אי הוא קבוצת תאי יבשה שמחוברים למעלה, למטה, ימינה או שמאלה. החזר את מספר האיים.',
        starter: 'function countIslands(grid) {\n  let count = 0;\n  return count;\n}',
        solution: 'function countIslands(grid) {\n  const seen = new Set();\n  let count = 0;\n  const visit = (row, col) => {\n    const key = row + "," + col;\n    if (grid[row]?.[col] !== 1 || seen.has(key)) return false;\n    seen.add(key);\n    visit(row + 1, col);\n    visit(row - 1, col);\n    visit(row, col + 1);\n    visit(row, col - 1);\n    return true;\n  };\n  for (let row = 0; row < grid.length; row++) {\n    for (let col = 0; col < grid[row].length; col++) if (visit(row, col)) count++;\n  }\n  return count;\n}',
        tests: [{ name: 'שני איים', expr: 'countIslands([[1, 1, 0], [0, 1, 0], [0, 0, 1]])', expect: 2 }, { name: 'אלכסון לא מחבר', expr: 'countIslands([[1, 0], [0, 1]])', expect: 2 }, { name: 'רק מים', expr: 'countIslands([[0, 0]])', expect: 0 }, { name: 'ריק', expr: 'countIslands([])', expect: 0 }],
      },
    },
  ],
  'data-engineering': [
    {
      id: 'top-city', title: 'העיר המובילה בכל חודש',
      lab: {
        lang: 'sql', setup: TRAVEL_DB,
        task: 'מהזמנות `paid` בלבד, הצג לכל חודש את העיר עם ההכנסה הגבוהה ביותר: `month` (למשל `2026-01`, עם `substr(booked_on, 1, 7)`), `city`, `revenue`. בתיקו בחר לפי שם העיר בסדר א"ב. מיין לפי חודש. הטבלאות: `customers(id, name, country)` ו-`bookings(id, customer_id, city, nights, price, booked_on, status)`.',
        starter: 'SELECT substr(booked_on, 1, 7) AS month, city, SUM(price) AS revenue\nFROM bookings\nGROUP BY month, city;',
        solution: "WITH totals AS (\n  SELECT substr(booked_on, 1, 7) AS month, city, SUM(price) AS revenue\n  FROM bookings\n  WHERE status = 'paid'\n  GROUP BY substr(booked_on, 1, 7), city\n), ranked AS (\n  SELECT month, city, revenue, ROW_NUMBER() OVER (PARTITION BY month ORDER BY revenue DESC, city) AS rn\n  FROM totals\n)\nSELECT month, city, revenue FROM ranked WHERE rn = 1 ORDER BY month;",
        tests: [{ name: 'נתוני התרגול', expect: [['2026-01', 'Lisbon', 300], ['2026-02', 'Tokyo', 1400], ['2026-03', 'Tokyo', 1000]] }, { name: 'תיקו וביטול', setup: "INSERT INTO bookings VALUES (7,1,'Athens',1,300,'2026-01-09','paid'),(8,1,'Oslo',1,9000,'2026-03-09','cancelled');", expect: [['2026-01', 'Athens', 300], ['2026-02', 'Tokyo', 1400], ['2026-03', 'Tokyo', 1000]] }],
      },
    },
    {
      id: 'inactive', title: 'לקוחות בלי הזמנה פעילה',
      lab: {
        lang: 'sql', setup: TRAVEL_DB,
        task: 'הצג `name` של לקוחות שאין להם אף הזמנה `paid` ב-`Tokyo`, לפי שם. גם לקוח בלי הזמנות בכלל נכלל. הטבלאות: `customers(id, name, country)` ו-`bookings(id, customer_id, city, nights, price, booked_on, status)`.',
        starter: "SELECT c.name\nFROM customers c\nJOIN bookings b ON b.customer_id = c.id\nWHERE b.city <> 'Tokyo';",
        solution: "SELECT c.name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM bookings b\n  WHERE b.customer_id = c.id AND b.city = 'Tokyo' AND b.status = 'paid'\n)\nORDER BY c.name;",
        tests: [{ name: 'נתוני התרגול', expect: [['Leo'], ['Omer']] }, { name: 'ביטול והזמנה בלי לקוח', setup: "INSERT INTO bookings VALUES (7,2,'Tokyo',1,5,'2026-04-01','cancelled'),(8,NULL,'Tokyo',1,5,'2026-04-01','paid');", expect: [['Leo'], ['Omer']] }],
      },
    },
  ],
  'ai-engineering': [
    {
      id: 'router', title: 'ניתוב לפי ביטחון',
      lab: {
        lang: 'javascript',
        task: 'כתוב `async route(message, classify, handlers)`. המסווג `await classify(message)` מחזיר `{ intent, confidence }`. אם הביטחון קטן מ-0.7, או שאין handler עצמי בשם הזה, או שהמסווג זרק שגיאה – החזר `"human"`. אחרת החזר את `await handlers[intent](message)`.',
        starter: "async function route(message, classify, handlers) {\n  const { intent } = await classify(message);\n  return handlers[intent](message);\n}\n\nconst handlers = { refund: async (m) => 'refund:' + m };\nconst says = (intent, confidence) => async () => ({ intent, confidence });\nconst broken = async () => {\n  throw new Error('offline');\n};",
        solution: "async function route(message, classify, handlers) {\n  let result;\n  try {\n    result = await classify(message);\n  } catch {\n    return 'human';\n  }\n  if (result.confidence < 0.7 || !Object.hasOwn(handlers, result.intent)) return 'human';\n  return handlers[result.intent](message);\n}\n\nconst handlers = { refund: async (m) => 'refund:' + m };\nconst says = (intent, confidence) => async () => ({ intent, confidence });\nconst broken = async () => {\n  throw new Error('offline');\n};",
        tests: [{ name: 'ביטחון בדיוק בסף', expr: "await route('x', says('refund', 0.7), handlers)", expect: 'refund:x' }, { name: 'ביטחון נמוך', expr: "await route('x', says('refund', 0.4), handlers)", expect: 'human' }, { name: 'כוונה לא מוכרת', expr: "await route('x', says('toString', 0.99), handlers)", expect: 'human' }, { name: 'המסווג נפל', expr: "await route('x', broken, handlers)", expect: 'human' }],
      },
    },
    {
      id: 'recall', title: 'מדידת Recall@K',
      lab: {
        lang: 'javascript',
        task: 'כתוב `recallAtK(cases, k)`. כל מקרה הוא `{ relevant, retrieved }`: מזהי הקטעים הנכונים, והתוצאות לפי סדר. לכל מקרה חשב איזה חלק מה-`relevant` נמצא ב-k התוצאות הראשונות, והחזר ממוצע. דלג על מקרים בלי `relevant`; אם לא נשאר אף מקרה החזר `null`.',
        starter: 'function recallAtK(cases, k) {\n  let hits = 0;\n  for (const c of cases) if (c.retrieved.includes(c.relevant[0])) hits++;\n  return hits / cases.length;\n}',
        solution: 'function recallAtK(cases, k) {\n  const usable = cases.filter((c) => c.relevant.length > 0);\n  if (!usable.length) return null;\n  const scores = usable.map((c) => {\n    const top = new Set(c.retrieved.slice(0, k));\n    return c.relevant.filter((id) => top.has(id)).length / c.relevant.length;\n  });\n  return scores.reduce((sum, x) => sum + x, 0) / scores.length;\n}',
        tests: [{ name: 'חלק מהמקורות', expr: "recallAtK([{ relevant: ['a', 'b'], retrieved: ['a', 'x', 'b'] }], 2)", expect: 0.5 }, { name: 'ממוצע', expr: "recallAtK([{ relevant: ['a'], retrieved: ['a'] }, { relevant: ['b'], retrieved: ['x', 'b'] }], 1)", expect: 0.5 }, { name: 'דילוג על מקרה ריק', expr: "recallAtK([{ relevant: [], retrieved: ['a'] }, { relevant: ['b'], retrieved: ['b'] }], 1)", expect: 1 }, { name: 'אין מקרים', expr: 'recallAtK([], 3)', expect: null }],
      },
    },
  ],
};
