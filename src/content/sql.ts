import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'sql', title: 'query.sql' }, ...w });

/** Shared practice database: a small travel agency. */
export const TRAVEL_DB = `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, country TEXT);
CREATE TABLE bookings (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), city TEXT NOT NULL, nights INTEGER NOT NULL, price INTEGER NOT NULL, booked_on TEXT NOT NULL, status TEXT NOT NULL);
INSERT INTO customers VALUES (1,'Dana','IL'),(2,'Omer','IL'),(3,'Mia','DE'),(4,'Leo',NULL);
INSERT INTO bookings VALUES
 (1,1,'Lisbon',3,300,'2026-01-05','paid'),
 (2,1,'Tokyo',7,1400,'2026-02-10','paid'),
 (3,2,'Lisbon',2,200,'2026-02-11','cancelled'),
 (4,3,'Rome',4,520,'2026-02-20','paid'),
 (5,3,'Tokyo',5,1000,'2026-03-01','paid'),
 (6,2,'Rome',1,130,'2026-03-02','paid');`;

const TABLES = 'הטבלאות: `customers(id, name, country)` ו-`bookings(id, customer_id, city, nights, price, booked_on, status)`.';

export const sqlModules: Module[] = [
  {
    id: 'sql-basics', number: 1, stage: 1, icon: 'database', tone: 'sky',
    title: 'לשאול שאלות עם SQL', short: 'SELECT, GROUP BY, JOIN', tagline: 'סינון, צבירה וחיבור טבלאות על מסד נתונים שרץ בדפדפן.',
    why: 'SQL היא השפה המשותפת למפתחים, לאנליסטים ולמוצר. כמעט כל שאלה עסקית מתחילה בה.',
    outcomes: ['לסנן ולמיין שורות', 'לצבור לפי קבוצה ולסנן את התוצאה', 'לבחור בין JOIN ל-LEFT JOIN', 'להימנע מכפילות בסכומים'],
    lessons: [
      lesson({
        id: 'l1', title: 'SELECT, WHERE ו-ORDER BY', summary: 'בוחרים עמודות, מסננים שורות וקובעים סדר.', minutes: 30, level: 'basic',
        intro: 'במקום להסביר למחשב **איך** לחפש, ב-SQL אומרים **מה** רוצים: "ערים, מהזמנות ששולמו, היקרות קודם". כמו הזמנה במסעדה: אומרים מה לאכול ולא איך לבשל. המסד מחליט איך להביא את התשובה. ' + TABLES,
        steps: [
          ['FROM ו-WHERE', 'המסד מתחיל מהטבלה ב-`FROM`, ומשאיר רק שורות שמקיימות את `WHERE`. טקסט כותבים בגרש יחיד: `status = \'paid\'`.'],
          ['SELECT', 'רק אחרי הסינון נבחרות העמודות. אפשר לחשב: `price / nights AS per_night`. ב-SQLite וב-PostgreSQL חלוקת שלמים מחזירה שלם; הכפל ב-1.0 כדי לקבל שבר.'],
          ['ORDER BY ו-LIMIT', 'בלי `ORDER BY` אין סדר מובטח, גם אם נראה שיש. הוסף עמודה שנייה למיון כדי שגם בתיקו הסדר יהיה קבוע.'],
        ],
        tradeoff: 'סדר הכתיבה הוא SELECT-FROM-WHERE, אבל סדר הביצוע הוא FROM-WHERE-SELECT-ORDER. לכן אי אפשר להשתמש ב-`WHERE` בשם שהוגדר ב-`SELECT`. ההרצה כאן היא ב-SQLite; כמעט כל מה שבקורס זהה ב-PostgreSQL, והבדלים מצוינים.',
        code: `
SELECT city, nights, price, price * 1.0 / nights AS per_night
FROM bookings
WHERE status = 'paid' AND nights >= 3
ORDER BY per_night DESC, id
LIMIT 3;`,
        notes: 'שתי ההזמנות ל-Tokyo עולות 200 ללילה, ולכן `id` קובע ביניהן. אחריהן Rome עם 130. ההזמנה שבוטלה לא נכללת.',
        pitfalls: [
          ['LIMIT בלי ORDER BY', 'כל הרצה עלולה להחזיר שורות אחרות.', 'למסד אין סדר טבעי.', 'הוסף מיון מפורש ועמודה ייחודית.'],
          ['AND ו-OR מעורבבים', 'חוזרות שורות לא צפויות.', '`AND` קודם ל-`OR`.', 'שים סוגריים סביב ה-`OR`.'],
        ],
        terms: [['Query', 'שאלה למסד הנתונים.'], ['WHERE', 'תנאי שמסנן שורות.'], ['Alias', 'שם זמני לעמודה או לטבלה, עם `AS`.'], ['LIMIT', 'הגבלת מספר השורות בתוצאה.']],
        exercise: 'הצג `city` ו-`price` של הזמנות **ששולמו** במחיר של 500 ומעלה, מהיקרה לזולה. ' + TABLES,
        checks: ['רק status בערך paid', 'המחיר 500 עצמו נכלל', 'מיון יורד'],
        hints: ['שני תנאים מחברים עם `AND`.', 'מיון יורד: `ORDER BY price DESC`.'],
        solution: '`>=` כולל את הסף עצמו.',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: 'SELECT city, price\nFROM bookings;',
          solution: "SELECT city, price\nFROM bookings\nWHERE status = 'paid' AND price >= 500\nORDER BY price DESC;",
          tests: [{ name: 'התוצאה על נתוני התרגול', expect: [['Tokyo', 1400], ['Tokyo', 1000], ['Rome', 520]] }, { name: 'הסף כלול, ביטולים לא', setup: "INSERT INTO bookings VALUES (7,1,'Oslo',1,500,'2026-04-01','paid'),(8,1,'Cairo',1,900,'2026-04-01','cancelled');", expect: [['Tokyo', 1400], ['Tokyo', 1000], ['Rome', 520], ['Oslo', 500]] }],
        },
        quiz: [
          ['מה מתבצע קודם?', ['`SELECT`', '`WHERE`', '`ORDER BY`'], 1, 'קודם מסננים, אחר כך בוחרים וממיינים.'],
          ['מה הסדר של שורות בלי `ORDER BY`?', ['לפי id', 'לפי זמן הכנסה', 'לא מובטח'], 2, 'גם אם נראה קבוע, הוא עלול להשתנות.'],
          ['מה יחזיר `7 / 2` ב-SQLite וב-PostgreSQL?', ['3', '3.5', 'שגיאה'], 0, 'חלוקת שלמים מחזירה שלם.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'GROUP BY ו-HAVING', summary: 'הופכים שורות רבות לשורת סיכום אחת לכל קבוצה.', minutes: 35, level: 'basic',
        intro: 'בסוף טיול ממיינים קבלות לערימות: אוכל, לינה, תחבורה, ומסכמים כל ערימה. `GROUP BY` יוצר ערימות, ופונקציות צבירה כמו `SUM` ו-`COUNT` נותנות מספר אחד לכל ערימה.',
        steps: [
          ['קבוצות', '`GROUP BY city` יוצר קבוצה לכל עיר. כל עמודה ב-`SELECT` חייבת להיות עמודת קיבוץ או בתוך פונקציית צבירה. SQLite לא תמיד תתריע; PostgreSQL תזרוק שגיאה.'],
          ['COUNT', '`COUNT(*)` סופר שורות. `COUNT(col)` סופר רק ערכים שאינם NULL. `COUNT(DISTINCT col)` סופר ערכים שונים.'],
          ['HAVING', '`WHERE` מסנן שורות לפני הקיבוץ, `HAVING` מסנן קבוצות אחריו. תנאי על `SUM` או `COUNT` שייך ל-`HAVING`.'],
        ],
        tradeoff: 'סנן ב-`WHERE` כל מה שאפשר: פחות שורות מגיעות לקיבוץ. השאר ל-`HAVING` רק תנאים על תוצאת הצבירה.',
        code: `
SELECT city, COUNT(*) AS trips, SUM(price) AS revenue
FROM bookings
WHERE status = 'paid'
GROUP BY city
HAVING SUM(price) >= 500
ORDER BY revenue DESC;`,
        notes: 'Tokyo מובילה עם 2400 משתי הזמנות, ואחריה Rome עם 650. Lisbon סיכמה 300 ולכן נפלה ב-`HAVING`. ההזמנה המבוטלת ירדה כבר ב-`WHERE`.',
        pitfalls: [
          ['צבירה ב-WHERE', '`misuse of aggregate`.', 'בזמן `WHERE` עוד אין קבוצות.', 'העבר את התנאי ל-`HAVING`.'],
          ['COUNT(*) אחרי LEFT JOIN', 'לקוח בלי הזמנות מקבל 1.', 'נספרת גם השורה הריקה.', 'ספור עמודה מהטבלה הימנית: `COUNT(b.id)`.'],
        ],
        terms: [['GROUP BY', 'חלוקת השורות לקבוצות לפי ערך.'], ['Aggregate Function', 'פונקציה שמסכמת כמה שורות לערך אחד.'], ['HAVING', 'סינון של קבוצות אחרי הצבירה.'], ['DISTINCT', 'ערכים שונים בלבד.']],
        exercise: 'לכל `customer_id` הצג כמה **ערים שונות** הוא הזמין וסך הלילות, בכל הסטטוסים. הצג רק לקוחות עם לפחות 2 ערים שונות, לפי `customer_id`.',
        checks: ['עיר שחוזרת נספרת פעם אחת', 'הסינון על התוצאה המצטברת', 'שלוש עמודות: customer_id, cities, nights'],
        hints: ['`COUNT(DISTINCT city)`.', 'התנאי על הספירה שייך ל-`HAVING`.'],
        solution: 'בלי `DISTINCT` לקוח שחזר לאותה עיר היה עובר את הסף בטעות.',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: 'SELECT customer_id, COUNT(city), SUM(nights)\nFROM bookings\nGROUP BY customer_id;',
          solution: 'SELECT customer_id, COUNT(DISTINCT city) AS cities, SUM(nights) AS nights\nFROM bookings\nGROUP BY customer_id\nHAVING COUNT(DISTINCT city) >= 2\nORDER BY customer_id;',
          tests: [{ name: 'נתוני התרגול', expect: [[1, 2, 10], [2, 2, 3], [3, 2, 9]] }, { name: 'אותה עיר פעמיים לא מספיקה', setup: "INSERT INTO bookings VALUES (7,4,'Oslo',1,90,'2026-04-01','paid'),(8,4,'Oslo',2,90,'2026-04-02','paid');", expect: [[1, 2, 10], [2, 2, 3], [3, 2, 9]] }],
        },
        quiz: [
          ['איפה כותבים `SUM(price) > 100`?', ['`WHERE`', '`SELECT` בלבד', '`HAVING`'], 2, 'התנאי הוא על קבוצה.'],
          ['מה סופר `COUNT(country)`?', ['שורות שבהן country אינו NULL', 'את כל השורות', 'מדינות שונות'], 0, 'NULL לא נספר.'],
          ['למה לסנן ב-WHERE כשאפשר?', ['התחביר קצר יותר', 'פחות שורות נכנסות לקיבוץ', 'HAVING לא נתמך'], 1, 'הסינון המוקדם חוסך עבודה.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'JOIN ו-LEFT JOIN', summary: 'מחברים טבלאות בלי לאבד שורות ובלי לשכפל סכומים.', minutes: 40, level: 'intermediate',
        intro: 'ברשימה אחת שמות הנוסעים, בשנייה המזוודות עם מספר נוסע. `JOIN` מצמיד מזוודה לבעליה לפי המספר. ומה עם נוסע בלי מזוודה? `JOIN` רגיל ישמיט אותו. `LEFT JOIN` ישאיר אותו, עם NULL במקום המזוודה.',
        steps: [
          ['ON', 'התנאי שמחבר: `ON b.customer_id = c.id`. בלעדיו כל שורה מתחברת לכל שורה, וזו בדרך כלל טעות.'],
          ['INNER מול LEFT', '`JOIN` משאיר רק התאמות. `LEFT JOIN` שומר את כל השורות משמאל. שאל: האם מי שאין לו התאמה צריך להופיע?'],
          ['כפילות', 'לקוח עם שלוש הזמנות יופיע שלוש פעמים. אם מחברים טבלה נוספת של "רבים", הסכומים מוכפלים. צבור כל טבלה לבד לפני החיבור.'],
        ],
        tradeoff: 'תנאי על הטבלה הימנית שנכתב ב-`WHERE` הופך `LEFT JOIN` ל-`JOIN` רגיל, כי NULL לא עובר אותו. שים אותו ב-`ON`.',
        code: `
SELECT c.name, COUNT(b.id) AS paid_trips
FROM customers c
LEFT JOIN bookings b ON b.customer_id = c.id AND b.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;`,
        notes: 'Leo מופיע עם 0. אם התנאי על `status` היה ב-`WHERE`, הוא היה נעלם. `COUNT(b.id)` ולא `COUNT(*)`: כך השורה הריקה לא נספרת.',
        pitfalls: [
          ['LEFT JOIN שלא עובד', 'לקוחות בלי הזמנות נעלמו.', 'תנאי על הטבלה הימנית ב-`WHERE`.', 'העבר אותו ל-`ON`.'],
          ['סכום מוכפל', 'ההכנסה גבוהה מהמציאות.', 'חיבור לשתי טבלאות "רבים".', 'צבור כל אחת ב-CTE וחבר אחר כך.'],
        ],
        terms: [['JOIN', 'חיבור שורות משתי טבלאות לפי תנאי.'], ['LEFT JOIN', 'חיבור ששומר את כל השורות מהטבלה השמאלית.'], ['Foreign Key', 'עמודה שמצביעה לשורה בטבלה אחרת.'], ['Cartesian Product', 'כל שורה עם כל שורה; תוצאה של JOIN בלי תנאי.']],
        exercise: 'הצג לכל לקוח `name` ואת סך התשלומים שלו על הזמנות `paid`. לקוח בלי הזמנות יקבל 0. מיין לפי הסכום מהגבוה לנמוך, ואז לפי שם.',
        checks: ['כל הלקוחות מופיעים', 'ביטולים לא נספרים', 'NULL מוחלף ב-0'],
        hints: ['`COALESCE(SUM(b.price), 0)`.', 'התנאי על `status` שייך ל-`ON`.'],
        solution: '`SUM` על קבוצה בלי ערכים מחזיר NULL, ולכן נדרש `COALESCE`.',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: "SELECT c.name, SUM(b.price)\nFROM customers c\nJOIN bookings b ON b.customer_id = c.id\nWHERE b.status = 'paid'\nGROUP BY c.id;",
          solution: "SELECT c.name, COALESCE(SUM(b.price), 0) AS total\nFROM customers c\nLEFT JOIN bookings b ON b.customer_id = c.id AND b.status = 'paid'\nGROUP BY c.id, c.name\nORDER BY total DESC, c.name;",
          tests: [{ name: 'כל הלקוחות', expect: [['Dana', 1700], ['Mia', 1520], ['Omer', 130], ['Leo', 0]] }, { name: 'לקוח עם ביטול בלבד', setup: "INSERT INTO customers VALUES (5,'Ada','UK'); INSERT INTO bookings VALUES (7,5,'Oslo',1,999,'2026-04-01','cancelled');", expect: [['Dana', 1700], ['Mia', 1520], ['Omer', 130], ['Ada', 0], ['Leo', 0]] }],
        },
        quiz: [
          ['מה קורה ב-JOIN ללקוח בלי הזמנות?', ['הוא לא מופיע', 'מופיע עם NULL', 'שגיאה'], 0, 'JOIN רגיל משאיר רק התאמות.'],
          ['איפה שמים תנאי על הטבלה הימנית ב-LEFT JOIN?', ['ב-`WHERE`', 'ב-`ON`', 'ב-`HAVING`'], 1, 'ב-WHERE הוא מסלק את שורות ה-NULL.'],
          ['למה סכום גדל אחרי JOIN נוסף?', ['המסד מעגל', 'נוסף מיון', 'שורות שוכפלו'], 2, 'כל התאמה נוספת יוצרת עוד שורה.'],
        ],
      }),
    ],
  },
  {
    id: 'sql-analytics', number: 2, stage: 2, icon: 'workflow', tone: 'teal',
    title: 'SQL לאנליטיקה', short: 'CTE, חלונות ו-NULL', tagline: 'שאילתות קריאות, דירוג, השוואה לשורה קודמת וטיפול בערכים חסרים.',
    why: 'שאלות כמו "ההזמנה האחרונה של כל לקוח" או "שינוי מחודש לחודש" מופיעות בכל מוצר ובכל ראיון.',
    outcomes: ['לפרק שאילתה לשלבים עם CTE', 'לדרג בתוך קבוצה', 'לחשב סכום מצטבר והפרש', 'לצפות את ההתנהגות של NULL'],
    lessons: [
      lesson({
        id: 'l1', title: 'CTE: שאילתה בשלבים', summary: 'נותנים שם לכל שלב ובונים שאלה מורכבת מחלקים פשוטים.', minutes: 35, level: 'intermediate',
        intro: 'מתכון טוב לא אומר "ערבב את מה שהתקבל מהאפייה של מה שהתקבל מהלישה". הוא נותן שמות: בצק, מלית. **CTE** (המילה `WITH`) נותן שם לתוצאת ביניים, וכך קוראים את השאילתה מלמעלה למטה.',
        steps: [
          ['WITH', '`WITH totals AS (SELECT ...)` מגדיר טבלה זמנית לשאילתה אחת בלבד. אפשר להגדיר כמה, מופרדות בפסיק, וכל אחת יכולה להשתמש בקודמות.'],
          ['Subquery', 'תת-שאילתה שמחזירה ערך אחד יכולה להופיע בתנאי: `price > (SELECT AVG(price) FROM bookings)`.'],
          ['EXISTS', '"לקוחות שיש להם לפחות הזמנה אחת" נכתב עם `EXISTS`. הוא עוצר בהתאמה הראשונה ולא משכפל שורות כמו JOIN.'],
        ],
        tradeoff: 'בנה שלב אחרי שלב והרץ כל CTE לבד. ב-PostgreSQL חדש CTE פשוט משולב בשאילתה, ולכן קריאות לא עולה בביצועים. אם שלב כבד נחוץ בכמה שאילתות, שקול View או טבלה.',
        code: `
WITH totals AS (
  SELECT customer_id, SUM(price) AS total
  FROM bookings
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT c.name, t.total
FROM totals t
JOIN customers c ON c.id = t.customer_id
WHERE t.total > (SELECT AVG(total) FROM totals)
ORDER BY t.total DESC;`,
        notes: 'הממוצע של הסכומים הוא כ-1117, ולכן נשארים Dana ו-Mia. `totals` משמש פעמיים בלי לכתוב את הצבירה שוב.',
        pitfalls: [
          ['NOT IN עם NULL', 'השאילתה מחזירה אפס שורות.', 'ערך NULL אחד בתת-השאילתה הופך את התנאי ללא ידוע.', 'השתמש ב-`NOT EXISTS`.'],
          ['תת-שאילתה עם כמה שורות', 'שגיאה ב-PostgreSQL, תוצאה מקרית ב-SQLite.', '`=` מצפה לערך יחיד.', 'השתמש ב-`IN` או בצבירה.'],
        ],
        terms: [['CTE', 'תוצאת ביניים עם שם, שמוגדרת ב-`WITH`.'], ['Subquery', 'שאילתה בתוך שאילתה.'], ['EXISTS', 'בדיקה אם יש לפחות שורה מתאימה אחת.'], ['View', 'שאילתה שמורה שמתנהגת כמו טבלה.']],
        exercise: 'הצג את `city` והמחיר הממוצע ללילה (סך `price` חלקי סך `nights`, הזמנות `paid` בלבד) רק לערים שהממוצע שלהן **נמוך** מהממוצע הכללי ללילה. מיין לפי עיר.',
        checks: ['ממוצע משוקלל: סכום חלקי סכום', 'החישוב הכללי על אותן הזמנות', 'תוצאה עשרונית'],
        hints: ['שים את הזמנות ה-paid ב-CTE אחד והשתמש בו פעמיים.', 'הכפל ב-1.0 לפני החלוקה.'],
        solution: 'אותו CTE מזין את שני החישובים, ולכן הסינון לא יכול להיות שונה ביניהם.',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: "WITH paid AS (\n  SELECT * FROM bookings WHERE status = 'paid'\n)\nSELECT city, AVG(price)\nFROM paid\nGROUP BY city;",
          solution: "WITH paid AS (\n  SELECT city, nights, price FROM bookings WHERE status = 'paid'\n)\nSELECT city, SUM(price) * 1.0 / SUM(nights) AS per_night\nFROM paid\nGROUP BY city\nHAVING SUM(price) * 1.0 / SUM(nights) < (SELECT SUM(price) * 1.0 / SUM(nights) FROM paid)\nORDER BY city;",
          tests: [{ name: 'נתוני התרגול', expect: [['Lisbon', 100], ['Rome', 130]] }, { name: 'עיר יקרה לא נכללת', setup: "INSERT INTO bookings VALUES (7,1,'Oslo',1,900,'2026-04-01','paid');", expect: [['Lisbon', 100], ['Rome', 130], ['Tokyo', 200]] }],
        },
        quiz: [
          ['כמה זמן חי CTE?', ['עד סוף החיבור', 'שאילתה אחת', 'לתמיד'], 1, 'הוא קיים רק בשאילתה שהגדירה אותו.'],
          ['מה עדיף על `NOT IN (SELECT ...)`?', ['`NOT EXISTS`', '`LIMIT`', '`DISTINCT`'], 0, 'הוא לא נשבר בגלל NULL.'],
          ['למה EXISTS ולא JOIN לבדיקת קיום?', ['JOIN לא תומך בתנאי', 'EXISTS ממיין', 'EXISTS לא משכפל שורות'], 2, 'JOIN מחזיר שורה לכל התאמה.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Window Functions', summary: 'מחשבים על קבוצה בלי לאבד את השורות עצמן.', minutes: 45, level: 'advanced',
        intro: '`GROUP BY` מועך קבוצה לשורה אחת. לפעמים רוצים את שתיהן: את ההזמנה עצמה וגם את הדירוג שלה אצל הלקוח. **Window Function** היא כמו לשבת בתור ולשאול "איזה מספר אני?": אתה נשאר בתור, ורק מקבל מידע עליו.',
        steps: [
          ['OVER', '`PARTITION BY` מחלק לקבוצות, `ORDER BY` קובע סדר בתוך כל אחת. `SUM(price) OVER (PARTITION BY customer_id ORDER BY booked_on, id)` הוא סכום מצטבר.'],
          ['דירוג', '`ROW_NUMBER` נותן מספר ייחודי גם בתיקו. `RANK` נותן מספר זהה ומדלג (1,1,3). `DENSE_RANK` לא מדלג (1,1,2).'],
          ['LAG', '`LAG(price)` מביא ערך מהשורה הקודמת, ו-`LEAD` מהבאה. בשורה הראשונה מתקבל NULL. כך מחשבים שינוי מתקופה לתקופה.'],
        ],
        tradeoff: 'חלון מחושב אחרי `WHERE`, ולכן אי אפשר לסנן לפיו ישירות. עוטפים ב-CTE ומסננים בחוץ. הוסף תמיד עמודה ייחודית ל-`ORDER BY`, אחרת התוצאה בתיקו מקרית.',
        code: `
SELECT customer_id, city, price,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY price DESC, id) AS place,
  SUM(price) OVER (PARTITION BY customer_id ORDER BY booked_on, id) AS running,
  price - LAG(price) OVER (PARTITION BY customer_id ORDER BY booked_on, id) AS change
FROM bookings
WHERE status = 'paid'
ORDER BY customer_id, booked_on, id;`,
        notes: 'כל חמש ההזמנות ששולמו נשארות. אצל Dana השינוי בשורה השנייה הוא 1100, ובראשונה NULL. לכל חלון סדר משלו: הדירוג לפי מחיר, הסכום לפי תאריך.',
        pitfalls: [
          ['חלון ב-WHERE', 'שגיאה.', 'החלון עוד לא חושב בשלב הזה.', 'עטוף ב-CTE וסנן בחוץ.'],
          ['סכום מצטבר קופץ', 'שתי שורות מאותו יום מקבלות אותו סכום.', 'ברירת המחדל כוללת את כל השורות בתיקו.', 'הוסף `id` ל-`ORDER BY`.'],
        ],
        terms: [['Window Function', 'חישוב על קבוצת שורות בלי לאחד אותן.'], ['PARTITION BY', 'חלוקה לקבוצות בתוך החלון.'], ['ROW_NUMBER', 'מספור רץ וייחודי בתוך קבוצה.'], ['LAG', 'ערך מהשורה הקודמת.']],
        exercise: 'הצג לכל לקוח שיש לו הזמנות את ההזמנה **האחרונה** שלו (לפי `booked_on`, ובתיקו לפי `id` הגבוה), בכל סטטוס: `customer_id`, `city`, `booked_on`. מיין לפי לקוח.',
        checks: ['שורה אחת לכל לקוח', 'בתיקו נבחר ה-id הגבוה', 'סינון מחוץ ל-CTE'],
        hints: ['`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY booked_on DESC, id DESC)`.', 'סנן `WHERE rn = 1` בשאילתה החיצונית.'],
        solution: 'התבנית הזו, שנקראת latest per group, מחזירה שורה שלמה. `MAX(booked_on)` לבדו נותן רק תאריך.',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: 'WITH ranked AS (\n  SELECT customer_id, city, booked_on,\n    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY booked_on) AS rn\n  FROM bookings\n)\nSELECT customer_id, city, booked_on\nFROM ranked\nORDER BY customer_id;',
          solution: 'WITH ranked AS (\n  SELECT customer_id, city, booked_on,\n    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY booked_on DESC, id DESC) AS rn\n  FROM bookings\n)\nSELECT customer_id, city, booked_on\nFROM ranked\nWHERE rn = 1\nORDER BY customer_id;',
          tests: [{ name: 'ההזמנה האחרונה', expect: [[1, 'Tokyo', '2026-02-10'], [2, 'Rome', '2026-03-02'], [3, 'Tokyo', '2026-03-01']] }, { name: 'תיקו בתאריך', setup: "INSERT INTO bookings VALUES (7,1,'Oslo',1,90,'2026-02-10','paid');", expect: [[1, 'Oslo', '2026-02-10'], [2, 'Rome', '2026-03-02'], [3, 'Tokyo', '2026-03-01']] }],
        },
        quiz: [
          ['מה ההבדל בין חלון ל-GROUP BY?', ['חלון שומר את השורות', 'חלון מהיר יותר תמיד', 'אין הבדל'], 0, 'כל שורה נשארת ומקבלת ערך נוסף.'],
          ['אילו ערכים נותן RANK לתיקו במקום הראשון, ואז הבא?', ['1, 2, 3', '1, 1, 2', '1, 1, 3'], 2, 'RANK מדלג; DENSE_RANK לא.'],
          ['איך מסננים לפי תוצאת חלון?', ['ב-`WHERE` באותה שאילתה', 'בשאילתה חיצונית', 'ב-`GROUP BY`'], 1, 'החלון מחושב אחרי WHERE.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'NULL ו-CASE', summary: 'מבינים לוגיקה של "לא ידוע" ובונים קטגוריות בתוך השאילתה.', minutes: 35, level: 'intermediate',
        intro: 'שאלת נוסע לאן הוא טס והוא לא ענה. האם הוא טס ליעד אחר מ-Rome? אי אפשר לדעת. **NULL** הוא "לא ידוע", לא אפס ולא טקסט ריק. לכן כל השוואה אליו מחזירה לא-ידוע, ו-`WHERE` משאיר רק שורות שבהן התשובה היא כן.',
        steps: [
          ['IS NULL', '`country = NULL` אף פעם לא נכון. כותבים `IS NULL` או `IS NOT NULL`. גם `country <> \'IL\'` משמיט שורות עם NULL.'],
          ['COALESCE', '`COALESCE(country, \'unknown\')` מחזיר את הערך הראשון שאינו NULL. השתמש בו בתצוגה, ולא כדי להסתיר נתון חסר שחשוב לדעת עליו.'],
          ['CASE', '`CASE WHEN ... THEN ... ELSE ... END` הוא if בתוך שאילתה. בתוך `SUM` הוא סופר לפי תנאי: `SUM(CASE WHEN status = \'paid\' THEN 1 ELSE 0 END)`.'],
        ],
        tradeoff: '`AVG` מתעלם מ-NULL. ממוצע דירוגים של [5, NULL] הוא 5, לא 2.5. לפעמים זה נכון ולפעמים לא; החלט במפורש.',
        code: `
SELECT COALESCE(country, 'unknown') AS country, COUNT(*) AS customers
FROM customers
GROUP BY COALESCE(country, 'unknown')
ORDER BY customers DESC, country;

SELECT city,
  SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid,
  SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
FROM bookings
GROUP BY city
ORDER BY city;`,
        notes: 'השאילתה השנייה היא Pivot: ערכים של עמודה הופכים לעמודות. ל-Lisbon הזמנה אחת ששולמה ואחת שבוטלה. המעבדה מציגה את התוצאה של השאילתה האחרונה.',
        pitfalls: [
          ['שורות נעלמות', '`country <> \'IL\'` לא מחזיר את Leo.', 'השוואה ל-NULL אינה אמת.', 'הוסף `OR country IS NULL`.'],
          ['CASE בלי ELSE', 'ערכים ריקים בתוצאה.', 'בלי `ELSE` מתקבל NULL.', 'כתוב `ELSE` מפורש.'],
        ],
        terms: [['NULL', 'ערך לא ידוע או חסר.'], ['COALESCE', 'הערך הראשון שאינו NULL.'], ['CASE', 'ביטוי תנאי בתוך שאילתה.'], ['Three-valued Logic', 'לוגיקה עם אמת, שקר ולא-ידוע.']],
        exercise: 'סווג כל לקוח לפי מדינה: `local` עבור IL, ‏`abroad` לכל מדינה אחרת ו-`unknown` כשאין מדינה. החזר `segment` ומספר לקוחות, לפי `segment`.',
        checks: ['NULL מקבל unknown', 'אין שורה בלי סיווג', 'מיון לפי segment'],
        hints: ['בדוק `country IS NULL` ראשון ב-`CASE`.', 'אפשר לסווג ב-CTE ואז לקבץ.'],
        solution: 'הסיווג ב-CTE נכתב פעם אחת, והקיבוץ משתמש בשם. בדיקת NULL ראשונה מונעת נפילה ל-ELSE.',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: "SELECT CASE WHEN country = 'IL' THEN 'local' ELSE 'abroad' END AS segment, COUNT(*)\nFROM customers\nGROUP BY segment\nORDER BY segment;",
          solution: "WITH tagged AS (\n  SELECT CASE\n    WHEN country IS NULL THEN 'unknown'\n    WHEN country = 'IL' THEN 'local'\n    ELSE 'abroad'\n  END AS segment\n  FROM customers\n)\nSELECT segment, COUNT(*) AS customers\nFROM tagged\nGROUP BY segment\nORDER BY segment;",
          tests: [{ name: 'נתוני התרגול', expect: [['abroad', 1], ['local', 2], ['unknown', 1]] }, { name: 'עוד לקוחות', setup: "INSERT INTO customers VALUES (5,'Ada','UK'),(6,'Eli',NULL);", expect: [['abroad', 2], ['local', 2], ['unknown', 2]] }],
        },
        quiz: [
          ['מה מחזיר `NULL = NULL`?', ['אמת', 'לא ידוע (NULL)', 'שקר'], 1, 'שני ערכים לא ידועים לא בהכרח שווים.'],
          ['מה הממוצע לפי AVG של 4, NULL, 8?', ['6', '4', 'NULL'], 0, 'NULL לא נספר, ולכן 12 חלקי 2.'],
          ['מה מחזיר CASE בלי התאמה ובלי ELSE?', ['0', 'שגיאה', 'NULL'], 2, 'לכן כדאי ELSE מפורש.'],
        ],
      }),
    ],
  },
  {
    id: 'sql-engineering', number: 3, stage: 3, icon: 'server', tone: 'amber',
    title: 'Data Engineering', short: 'סכמה, אמינות ו-Pipeline', tagline: 'אילוצים, טעינה שאפשר להריץ שוב ופרויקט מסכם.',
    why: 'נתונים שגויים נכנסים בשקט. סכמה טובה ו-Pipeline שאפשר להריץ שוב מגנים על כל מי שמסתמך עליהם.',
    outcomes: ['להגדיר אילוצים שמונעים נתון פגום', 'לכתוב UPSERT אידמפוטנטי', 'להתאים Index לשאילתה', 'לבנות דוח יומי שמתקן את עצמו'],
    lessons: [
      lesson({
        id: 'l1', title: 'סכמה ואילוצים', summary: 'נותנים למסד לאכוף כללים, גם כשהקוד טועה.', minutes: 40, level: 'intermediate',
        intro: 'תבנית של ביצים לא מאפשרת להכניס תפוז. סכמה טובה עובדת כך: מחיר שלילי או הזמנה בלי לקוח פשוט לא נכנסים. הקוד משתנה ויש כמה שירותים שכותבים, אבל האילוץ במסד תופס את כולם.',
        steps: [
          ['טבלה לכל ישות', 'שמור כל עובדה במקום אחד. שם הלקוח נמצא ב-`customers` בלבד, וההזמנה מצביעה אליו. אחרת שינוי שם דורש עדכון של מאות שורות.'],
          ['Constraints', '`NOT NULL`, ‏`UNIQUE`, ‏`CHECK (price >= 0)` ו-`REFERENCES`. ב-SQLite צריך להפעיל Foreign Keys עם `PRAGMA foreign_keys = ON`; במעבדה זה כבר דלוק. ב-PostgreSQL הם תמיד פעילים.'],
          ['רבים לרבים', 'סטודנטים וקורסים? טבלת קשר עם שני מפתחות זרים ו-`PRIMARY KEY (student_id, course_id)` שמונע הרשמה כפולה.'],
        ],
        tradeoff: 'כסף שומרים ביחידות שלמות (אגורות) או ב-`NUMERIC`, לא ב-`FLOAT`. זמן שומרים ב-UTC. שתי ההחלטות זולות עכשיו ויקרות לתיקון אחר כך.',
        code: `
CREATE TABLE seats (
  flight TEXT NOT NULL,
  seat TEXT NOT NULL,
  passenger TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  PRIMARY KEY (flight, seat)
);
INSERT INTO seats VALUES ('LY1', '12A', 'Dana', 45000), ('LY1', '12B', 'Omer', 45000);
SELECT flight, COUNT(*) AS taken, SUM(price_cents) / 100 AS revenue FROM seats GROUP BY flight;`,
        notes: 'המפתח המשולב אומר: אותו מושב באותה טיסה פעם אחת בלבד. שתי בקשות שמגיעות יחד לא יצליחו שתיהן, גם אם שתיהן בדקו קודם שהמושב פנוי.',
        pitfalls: [
          ['בדיקה רק בקוד', 'שני נוסעים באותו מושב.', 'שתי בקשות בדקו לפני שאחת כתבה.', 'הוסף `UNIQUE` במסד וטפל בשגיאה.'],
          ['רשימה בתוך עמודה', 'אי אפשר לחפש או לסכם.', 'נשמר `"a,b,c"` בשדה אחד.', 'צור טבלת קשר.'],
        ],
        terms: [['Constraint', 'כלל שהמסד אוכף על כל כתיבה.'], ['Primary Key', 'מזהה ייחודי לשורה.'], ['CHECK', 'תנאי שערך חייב לקיים.'], ['Normalization', 'שמירת כל עובדה במקום אחד.']],
        exercise: 'צור טבלה `reviews` עם העמודות `customer_id`, `city`, `stars`. כללים: `customer_id` חייב להתקיים ב-`customers`, ‏`city` חובה, `stars` שלם בין 1 ל-5, ולקוח מדרג כל עיר פעם אחת.',
        checks: ['נתון תקין נכנס', 'דירוג מחוץ לטווח נדחה', 'דירוג כפול נדחה', 'לקוח לא קיים נדחה'],
        hints: ['`CHECK (stars BETWEEN 1 AND 5)`.', '`PRIMARY KEY (customer_id, city)`.', 'הבדיקות משתמשות ב-`INSERT OR IGNORE`, שמדלג על כפילות, NULL ו-CHECK.'],
        solution: 'המפתח המשולב הוא גם הזהות של השורה וגם הכלל "פעם אחת לכל עיר".',
        lab: {
          lang: 'sql', setup: TRAVEL_DB,
          starter: 'CREATE TABLE reviews (\n  customer_id INTEGER,\n  city TEXT,\n  stars INTEGER\n);',
          solution: 'CREATE TABLE reviews (\n  customer_id INTEGER NOT NULL REFERENCES customers(id),\n  city TEXT NOT NULL,\n  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),\n  PRIMARY KEY (customer_id, city)\n);',
          tests: [
            { name: 'נתון תקין', expr: "INSERT INTO reviews VALUES (1,'Rome',5); SELECT customer_id, city, stars FROM reviews;", expect: [[1, 'Rome', 5]] },
            { name: 'טווח הכוכבים', expr: "INSERT OR IGNORE INTO reviews VALUES (1,'Rome',0),(1,'Oslo',6),(1,'Lima',1); SELECT city FROM reviews;", expect: [['Lima']] },
            { name: 'פעם אחת לכל עיר', expr: "INSERT OR IGNORE INTO reviews VALUES (1,'Rome',5),(1,'Rome',2),(2,'Rome',3); SELECT customer_id, stars FROM reviews ORDER BY customer_id;", expect: [[1, 5], [2, 3]] },
            { name: 'עיר חובה', expr: 'INSERT OR IGNORE INTO reviews VALUES (1,NULL,5); SELECT COUNT(*) FROM reviews;', expect: [[0]] },
            { name: 'מפתח זר מוגדר', expr: "SELECT \"table\", \"from\", \"to\" FROM pragma_foreign_key_list('reviews');", expect: [['customers', 'customer_id', 'id']] },
          ],
        },
        quiz: [
          ['למה לאכוף ייחודיות גם במסד?', ['כדי לחסוך קוד', 'שתי בקשות מקבילות יכולות לעבור בדיקה בקוד', 'זה מהיר יותר להקליד'], 1, 'רק המסד רואה את שתי הכתיבות.'],
          ['איך מייצגים קשר רבים-לרבים?', ['טבלת קשר', 'רשימה מופרדת בפסיקים', 'עמודה נוספת לכל ערך'], 0, 'שורה אחת לכל זוג.'],
          ['איפה לא לשמור כסף?', ['`INTEGER` באגורות', '`NUMERIC`', '`FLOAT`'], 2, 'ייצוג בינארי מקורב יוצר שגיאות עיגול.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Transactions, UPSERT ואינדקסים', summary: 'כותבים כך שהרצה חוזרת לא מזיקה, וקוראים בלי לסרוק הכל.', minutes: 45, level: 'advanced',
        intro: 'לחצת "הזמן" והאינטרנט נפל. לחצת שוב. האם שילמת פעמיים? פעולה **אידמפוטנטית** נותנת אותה תוצאה גם אם רצה כמה פעמים, כמו כפתור מעלית. בעולם של ניסיונות חוזרים זה ההבדל בין באג נדיר לחיוב כפול.',
        steps: [
          ['Transaction', '`BEGIN` ... `COMMIT`: או שהכל נשמר או כלום. העברת כסף היא שתי כתיבות; אם השנייה נכשלת חייבים לבטל את הראשונה.'],
          ['UPSERT', '`INSERT ... ON CONFLICT (key) DO UPDATE SET x = excluded.x` מכניס או מעדכן. `excluded` הוא הערך שניסית להכניס. התחביר זהה ב-SQLite וב-PostgreSQL.'],
          ['Index', 'אינדקס הוא כמו מפתח בסוף ספר. `CREATE INDEX ON t (customer_id, booked_on)` עוזר לסינון לפי לקוח, ולסינון לפי לקוח ותאריך, אבל לא לתאריך לבד.'],
        ],
        tradeoff: 'כל אינדקס מאט כתיבה ותופס מקום. הוסף אותו בגלל שאילתה אמיתית, ובדוק עם `EXPLAIN` לפני ואחרי. SQLite משתמשת ב-`EXPLAIN QUERY PLAN`.',
        code: `
CREATE INDEX idx_bookings_customer ON bookings (customer_id, booked_on);

EXPLAIN QUERY PLAN
SELECT city FROM bookings WHERE customer_id = 1 AND booked_on >= '2026-02-01';`,
        notes: 'בתוכנית מופיע `SEARCH ... USING INDEX`. מחק את שורת ה-`CREATE INDEX` והרץ שוב: יופיע `SCAN`, כלומר מעבר על כל הטבלה.',
        pitfalls: [
          ['UPDATE שמוסיף בכל הרצה', 'המונה גדל בכל ניסיון חוזר.', '`total = total + x` אינו אידמפוטנטי.', 'שמור את הערך המלא, או זכור מזהה של אירוע שטופל.'],
          ['פונקציה על עמודה', 'האינדקס לא בשימוש.', '`WHERE lower(email) = ...` מסתיר את הערך המקורי.', 'צור אינדקס על הביטוי.'],
        ],
        terms: [['Transaction', 'קבוצת פעולות שמצליחה או מתבטלת כולה.'], ['Idempotent', 'הרצה חוזרת נותנת אותה תוצאה.'], ['UPSERT', 'הכנסה, או עדכון אם המפתח קיים.'], ['Index', 'מבנה עזר שמאיץ חיפוש.']],
        exercise: 'הטבלה `stock(sku PRIMARY KEY, qty, updated_on)` כבר קיימת, וב-`feed(sku, qty, sent_on)` הגיע עדכון. כתוב פקודה שמכניסה מוצרים חדשים ומעדכנת קיימים, אבל **רק אם העדכון חדש יותר** ממה ששמור.',
        checks: ['מוצר חדש נכנס', 'עדכון ישן לא דורס חדש', 'הרצה שנייה לא משנה דבר'],
        hints: ['`INSERT INTO stock SELECT ... FROM feed WHERE true ON CONFLICT (sku) DO UPDATE SET ...`. ה-`WHERE true` נדרש ב-SQLite כדי שהתחביר יהיה חד-משמעי.', 'בסוף אפשר להוסיף `WHERE excluded.updated_on > stock.updated_on`.'],
        solution: 'התנאי על התאריך הופך את הטעינה לבטוחה גם כשהודעות מגיעות בסדר הפוך.',
        lab: {
          lang: 'sql',
          setup: TRAVEL_DB + "\nCREATE TABLE stock (sku TEXT PRIMARY KEY, qty INTEGER NOT NULL, updated_on TEXT NOT NULL);\nCREATE TABLE feed (sku TEXT NOT NULL, qty INTEGER NOT NULL, sent_on TEXT NOT NULL);\nINSERT INTO stock VALUES ('bag',5,'2026-01-10'),('hat',8,'2026-01-20');\nINSERT INTO feed VALUES ('bag',3,'2026-01-15'),('hat',1,'2026-01-01'),('map',9,'2026-01-15');",
          starter: 'INSERT OR IGNORE INTO stock\nSELECT sku, qty, sent_on FROM feed;',
          solution: 'INSERT INTO stock (sku, qty, updated_on)\nSELECT sku, qty, sent_on FROM feed WHERE true\nON CONFLICT (sku) DO UPDATE SET qty = excluded.qty, updated_on = excluded.updated_on\nWHERE excluded.updated_on > stock.updated_on;',
          tests: [{ name: 'חדש נכנס, ישן לא דורס', expr: 'SELECT sku, qty, updated_on FROM stock ORDER BY sku;', expect: [['bag', 3, '2026-01-15'], ['hat', 8, '2026-01-20'], ['map', 9, '2026-01-15']] }, { name: 'feed ריק לא משנה דבר', setup: 'DELETE FROM feed;', expr: 'SELECT sku, qty FROM stock ORDER BY sku;', expect: [['bag', 5], ['hat', 8]] }],
        },
        quiz: [
          ['איזו פעולה אידמפוטנטית?', ['`qty = qty + 1`', '`INSERT` בלי מפתח', '`qty = 5`'], 2, 'גם אחרי עשר הרצות הערך הוא 5.'],
          ['אינדקס על `(customer_id, booked_on)` לא יעזור לסינון לפי…', ['booked_on בלבד', 'customer_id בלבד', 'שתי העמודות'], 0, 'צריך להתחיל מהעמודה הראשונה.'],
          ['מהו `excluded`?', ['השורה הישנה', 'השורה שניסינו להכניס', 'שורות שנמחקו'], 1, 'כך ניגשים לערך החדש בעדכון.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'פרויקט: Pipeline הכנסות יומי', summary: 'מאירועים גולמיים עם כפילויות ואיחורים לדוח שאפשר להריץ שוב.', minutes: 60, level: 'advanced',
        intro: 'אירועי תשלום מגיעים כמו מזוודות אחרי טיסה עמוסה: חלק פעמיים, חלק מאוחר, וחלק בלי תווית. ה-Pipeline צריך להוציא דוח יומי נכון, גם אם יריצו אותו שוב מחר עם אותם נתונים ועוד קצת.',
        steps: [
          ['Raw', 'שומרים את האירועים כמו שהגיעו ולא מתקנים אותם. אם נמצא באג בחישוב, אפשר לחשב הכל מחדש מהמקור.'],
          ['Clean', 'מסירים כפילויות לפי מזהה אירוע, ומסננים שורות פסולות. אם אותו מזהה הגיע פעמיים, לוקחים את הגרסה האחרונה שנקלטה.'],
          ['Aggregate', 'מקבצים לפי **זמן האירוע**, לא לפי זמן הקליטה. אירוע שאיחר מתקן את היום שאליו הוא שייך.'],
        ],
        tradeoff: 'הגדר Grain לפני שכותבים: "שורה אחת לכל יום ומטבע". בהיקף גדול מחשבים מחדש רק ימים שהגיעו אליהם אירועים חדשים, ומחליפים אותם ב-Transaction אחת.',
        code: `
CREATE TABLE events_demo (event_id TEXT, amount INTEGER, event_day TEXT, loaded_at INTEGER);
INSERT INTO events_demo VALUES
 ('a', 100, '2026-01-01', 1), ('a', 100, '2026-01-01', 2),
 ('b', 50, '2026-01-02', 2), ('c', 70, '2026-01-01', 3), ('d', NULL, '2026-01-02', 3);

SELECT 'raw rows' AS metric, COUNT(*) AS value FROM events_demo
UNION ALL SELECT 'duplicates', COUNT(*) - COUNT(DISTINCT event_id) FROM events_demo
UNION ALL SELECT 'missing amount', SUM(amount IS NULL) FROM events_demo;`,
        notes: 'זו בדיקת איכות לפני החישוב: 5 שורות, כפילות אחת וסכום חסר אחד. אירוע `c` נקלט אחרון אבל שייך ל-1 בינואר. `SUM(amount IS NULL)` עובד ב-SQLite; ב-PostgreSQL כתוב `COUNT(*) FILTER (WHERE amount IS NULL)`.',
        pitfalls: [
          ['קיבוץ לפי זמן קליטה', 'תקלת רשת מזיזה הכנסות ליום אחר.', 'השתמשו ב-`loaded_at`.', 'קבץ לפי זמן האירוע וחשב מחדש ימים שהושפעו.'],
          ['DISTINCT להסרת כפילויות', 'אירוע מתוקן נספר פעמיים.', 'השורות לא זהות לגמרי.', 'השתמש ב-`ROW_NUMBER` לפי מזהה.'],
        ],
        terms: [['ETL', 'שליפה, עיבוד וטעינה של נתונים.'], ['Grain', 'מה מייצגת שורה אחת בטבלה.'], ['Backfill', 'חישוב מחדש של תקופה שעברה.'], ['Event Time', 'הזמן שבו האירוע קרה, להבדיל מזמן הקליטה.']],
        exercise: 'החזר דוח: `event_day`, מספר אירועים והכנסה. כללים: מכל `event_id` השתמש רק בגרסה עם ה-`loaded_at` הגבוה; אם הסכום בגרסה הזו הוא NULL, האירוע נפסל. מיין לפי יום.',
        checks: ['כפילות נספרת פעם אחת', 'הגרסה האחרונה מנצחת', 'סכום חסר נפסל', 'אירוע מאוחר משויך ליום הנכון'],
        hints: ['CTE עם `ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY loaded_at DESC)`.', 'סנן `rn = 1 AND amount IS NOT NULL` מחוץ ל-CTE, לא בתוכו.'],
        solution: 'סינון ה-NULL אחרי הדירוג חשוב: בתוך ה-CTE הוא היה מחזיר לחיים גרסה ישנה של אירוע שבוטל.',
        lab: {
          lang: 'sql',
          setup: "CREATE TABLE raw_events (event_id TEXT, amount INTEGER, event_day TEXT, loaded_at INTEGER);\nINSERT INTO raw_events VALUES ('a',100,'2026-01-01',1),('a',120,'2026-01-01',4),('b',50,'2026-01-02',2),('c',70,'2026-01-01',9),('d',30,'2026-01-02',3),('d',NULL,'2026-01-02',5);",
          starter: 'SELECT event_day, COUNT(*), SUM(amount)\nFROM raw_events\nGROUP BY event_day;',
          solution: 'WITH versions AS (\n  SELECT event_id, amount, event_day,\n    ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY loaded_at DESC) AS rn\n  FROM raw_events\n)\nSELECT event_day, COUNT(*) AS events, SUM(amount) AS revenue\nFROM versions\nWHERE rn = 1 AND amount IS NOT NULL\nGROUP BY event_day\nORDER BY event_day;',
          tests: [{ name: 'דוח נקי', expect: [['2026-01-01', 2, 190], ['2026-01-02', 1, 50]] }, { name: 'טעינה כפולה לא משנה', setup: 'INSERT INTO raw_events SELECT event_id, amount, event_day, loaded_at + 100 FROM raw_events;', expect: [['2026-01-01', 2, 190], ['2026-01-02', 1, 50]] }, { name: 'אירוע מאוחר', setup: "INSERT INTO raw_events VALUES ('z',10,'2026-01-02',500);", expect: [['2026-01-01', 2, 190], ['2026-01-02', 2, 60]] }],
        },
        quiz: [
          ['לפי איזה זמן מקבצים הכנסה יומית?', ['זמן הקליטה', 'זמן האירוע', 'זמן הרצת הדוח'], 1, 'איחור בקליטה לא משנה מתי שולם.'],
          ['למה לשמור נתונים גולמיים?', ['אפשר לחשב מחדש אחרי תיקון', 'הם קטנים יותר', 'הם נקיים יותר'], 0, 'בלי המקור אין Backfill אמין.'],
          ['מה הוא Grain?', ['גודל הקובץ', 'מהירות הטעינה', 'מה מייצגת שורה אחת'], 2, 'קובעים אותו לפני שכותבים את השאילתה.'],
        ],
      }),
    ],
  },
];
