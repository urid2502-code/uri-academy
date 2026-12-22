import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'sql', title: 'query.sql' }, ...w });

export const sqlModelingModules: Module[] = [
  {
    id: 'sql-model', number: 4, stage: 3, icon: 'workflow', tone: 'violet',
    title: 'מידול, איכות וטעינה אינקרמנטלית', short: 'Data מקצועי', tagline: 'הרעיונות שעומדים מאחורי dbt, Airflow ומחסני נתונים.',
    why: 'כלים מתחלפים. מידול, בדיקות איכות וטעינה שאפשר להריץ שוב נשארים, והם מה שמבקשים במשרות Data Engineering.',
    outcomes: ['לתכנן Star Schema', 'לשמור היסטוריה עם SCD Type 2', 'לכתוב בדיקות איכות', 'לטעון רק מה שהשתנה, כולל נתונים מאוחרים'],
    lessons: [
      lesson({
        id: 'l1', title: 'Star Schema והיסטוריה (SCD)', summary: 'המחיר השתנה. כמה הוא היה ביום ההזמנה?', minutes: 50, level: 'advanced',
        intro: 'בקבלה מהמכולת כתוב המחיר של אותו יום, גם אם מחר הוא יעלה. במסד רגיל עדכון המחיר מוחק את הישן, ודוח של השנה שעברה משתנה פתאום. **SCD Type 2** שומר כל גרסה עם תאריכי תוקף.',
        steps: [
          ['Fact ו-Dimension', '**Fact** הוא אירוע שמודדים: מכירה, עם כמות וסכום. **Dimension** מתאר: מוצר, לקוח, תאריך. טבלת עובדות במרכז ותיאורים סביבה יוצרים **Star Schema**.'],
          ['Type 1 או 2', 'Type 1 דורס, ומתאים לתיקון שגיאת כתיב. Type 2 מוסיף שורה עם `valid_from` ו-`valid_to`, ומתאים כשהעבר חשוב.'],
          ['חיבור לפי זמן', '`sold_on >= valid_from AND sold_on < valid_to`. טווח חצי פתוח מונע יום ששייך לשתי גרסאות.'],
        ],
        tradeoff: 'שמור היסטוריה רק למה שמשפיע על דוחות. Type 2 לכל עמודה מנפח את הטבלה ומסבך כל שאילתה.',
        code: `
CREATE TABLE dim_demo (sku TEXT, price INTEGER, valid_from TEXT, valid_to TEXT);
INSERT INTO dim_demo VALUES ('tent', 400, '2026-01-01', '2026-03-01'), ('tent', 500, '2026-03-01', '9999-12-31');

SELECT price FROM dim_demo
WHERE sku = 'tent' AND '2026-03-01' >= valid_from AND '2026-03-01' < valid_to;`,
        notes: 'ביום השינוי מתקבלת בדיוק שורה אחת, 500. עם `BETWEEN` היו מתקבלות שתיים, והמכירה הייתה נספרת פעמיים. `9999-12-31` מסמן "עדיין בתוקף".',
        pitfalls: [
          ['`BETWEEN` על תאריכי תוקף', 'הכנסות כפולות ביום השינוי.', 'שני הקצוות כלולים.', 'טווח חצי פתוח.'],
          ['JOIN לפי מזהה בלבד', 'כל מכירה מוכפלת במספר הגרסאות.', 'חסר תנאי זמן.', 'הוסף את תנאי התוקף.'],
        ],
        terms: [['Star Schema', 'טבלת עובדות במרכז ותיאורים סביבה.'], ['Fact Table', 'טבלה של אירועים נמדדים.'], ['Dimension', 'טבלה שמתארת מי, מה ומתי.'], ['SCD Type 2', 'שמירת כל גרסה עם תאריכי תוקף.']],
        exercise: 'הטבלאות: `fact_sales(id, sku, qty, sold_on)` ו-`dim_product(sku, category, price, valid_from, valid_to)`. הצג `category` והכנסה (`qty * price`) לפי המחיר **והקטגוריה שהיו ביום המכירה**, מהגבוהה לנמוכה.',
        checks: ['מחיר ישן למכירה ישנה', 'יום השינוי נספר פעם אחת', 'קטגוריה היסטורית'],
        hints: ['`JOIN dim_product d ON d.sku = s.sku AND s.sold_on >= d.valid_from AND s.sold_on < d.valid_to`.', '`GROUP BY d.category`.'],
        solution: 'תנאי הזמן נמצא ב-`ON`, ולכן כל מכירה פוגשת גרסה אחת בלבד.',
        lab: {
          lang: 'sql',
          setup: "CREATE TABLE fact_sales (id INTEGER PRIMARY KEY, sku TEXT, qty INTEGER, sold_on TEXT);\nCREATE TABLE dim_product (sku TEXT, category TEXT, price INTEGER, valid_from TEXT, valid_to TEXT);\nINSERT INTO dim_product VALUES ('tent','camping',400,'2026-01-01','2026-03-01'),('tent','outdoor',500,'2026-03-01','9999-12-31'),('map','books',20,'2026-01-01','9999-12-31');\nINSERT INTO fact_sales VALUES (1,'tent',1,'2026-02-28'),(2,'tent',2,'2026-03-01'),(3,'map',5,'2026-03-02');",
          starter: 'SELECT d.category, SUM(s.qty * d.price) AS revenue\nFROM fact_sales s\nJOIN dim_product d ON d.sku = s.sku\nGROUP BY d.category\nORDER BY revenue DESC;',
          solution: 'SELECT d.category, SUM(s.qty * d.price) AS revenue\nFROM fact_sales s\nJOIN dim_product d\n  ON d.sku = s.sku\n  AND s.sold_on >= d.valid_from\n  AND s.sold_on < d.valid_to\nGROUP BY d.category\nORDER BY revenue DESC;',
          tests: [{ name: 'לפי הגרסה הנכונה', expect: [['outdoor', 1000], ['camping', 400], ['books', 100]] }, { name: 'שינוי עתידי לא משנה את העבר', setup: "UPDATE dim_product SET valid_to = '2026-06-01' WHERE price = 500; INSERT INTO dim_product VALUES ('tent','outdoor',900,'2026-06-01','9999-12-31');", expect: [['outdoor', 1000], ['camping', 400], ['books', 100]] }],
        },
        quiz: [
          ['מכירה היא…', ['Fact', 'Dimension', 'Index'], 0, 'זה אירוע שמודדים.'],
          ['למה טווח חצי פתוח?', ['הוא קצר לכתיבה', 'יום השינוי שייך לגרסה אחת', 'SQLite דורשת'], 1, 'עם שני קצוות כלולים היום נספר פעמיים.'],
          ['תיקנו שגיאת כתיב בשם מוצר. איזה SCD?', ['Type 2', 'שניהם', 'Type 1'], 2, 'אין ערך בשמירת הטעות.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'איכות נתונים ו-Data Contracts', summary: 'דוח שגוי מסוכן יותר מדוח שלא עלה.', minutes: 45, level: 'intermediate',
        intro: 'מפעל לא בודק עוגיות אחרי שהן בחנות. הוא עוצר את הפס כשהקמח מקולקל. **Data Quality Check** עוצר נתונים לפני שהם מגיעים לדוח, כי מנהל שראה מספר שגוי אחד מפסיק להאמין לכולם.',
        steps: [
          ['מה בודקים', 'ייחודיות של המפתח, ערכים חסרים, ערכים מותרים, קישור לטבלה אחרת, טריות וכמות. ב-**dbt** כותבים את אלה כבדיקות ליד המודל.'],
          ['איך כותבים', 'כל בדיקה היא שאילתה שמחזירה את השורות **הפגומות**. אפס שורות: עבר.'],
          ['Contract', 'הסכם עם מי ששולח: שמות, טיפוסים, משמעות וזמני הגעה. שינוי עמודה בלי הודעה הוא שבירת הסכם, כמו שינוי ב-API.'],
        ],
        tradeoff: 'לא כל כשל עוצר הכול. מפתח כפול עוצר; שלוש שורות בלי טלפון הן התראה. הגדר חומרה לכל בדיקה.',
        code: `
CREATE TABLE orders_demo (id INTEGER, status TEXT);
INSERT INTO orders_demo VALUES (1,'paid'),(1,'paid'),(2,'piad');

SELECT 'duplicate id' AS problem, id AS value FROM orders_demo GROUP BY id HAVING COUNT(*) > 1
UNION ALL
SELECT 'bad status', status FROM orders_demo WHERE status NOT IN ('paid', 'cancelled');`,
        notes: 'שתי בדיקות בשאילתה אחת: מזהה כפול, וסטטוס עם שגיאת הקלדה. שגיאה כזו הייתה נעלמת בשקט מכל דוח שמסנן `status = \'paid\'`.',
        pitfalls: [
          ['`NOT IN` מול NULL', 'שורות עם NULL לא נתפסות.', 'השוואה ל-NULL אינה אמת.', 'הוסף `OR status IS NULL`.'],
          ['התראות שאף אחד לא קורא', 'תקלה אמיתית מתפספסת.', 'יותר מדי רעש.', 'השאר רק בדיקות שמישהו יטפל בהן.'],
        ],
        terms: [['Data Contract', 'הסכם על מבנה, משמעות וזמני הגעה.'], ['Freshness', 'כמה עדכניים הנתונים.'], ['Referential Integrity', 'כל הפניה מצביעה על שורה קיימת.'], ['dbt', 'כלי להגדרת מודלים ובדיקות ב-SQL.']],
        exercise: 'הטבלאות: `shipments(id, order_id, status, kg)` ו-`orders(id)`. החזר שורה לכל בעיה שנמצאה, עם `problem` ומספר השורות הפגומות, ממוין לפי `problem`. הבעיות: `bad_status` – סטטוס NULL או שאינו `sent`/`delivered`; `bad_weight` – ‏`kg` חסר או לא חיובי; `orphan` – ‏`order_id` חסר או לא קיים ב-`orders`. בעיה עם 0 שורות לא מופיעה.',
        checks: ['NULL נחשב פגום', 'הזמנה לא קיימת', 'בעיה עם אפס לא מוצגת'],
        hints: ['חבר שלוש שאילתות ב-`UNION ALL`, כל אחת מחזירה שם בעיה לכל שורה פגומה.', '`NOT EXISTS (SELECT 1 FROM orders o WHERE o.id = s.order_id)` תופס גם NULL.', 'עטוף ב-CTE וספור עם `GROUP BY problem`.'],
        solution: 'שורה אחת יכולה להופיע בכמה בעיות, וזה נכון: כל אחת דורשת טיפול. הקיבוץ בחוץ מעלים בעיות עם אפס שורות.',
        lab: {
          lang: 'sql',
          setup: "CREATE TABLE orders (id INTEGER PRIMARY KEY);\nCREATE TABLE shipments (id INTEGER PRIMARY KEY, order_id INTEGER, status TEXT, kg REAL);\nINSERT INTO orders VALUES (1),(2);\nINSERT INTO shipments VALUES (1,1,'sent',2.5),(2,2,NULL,1),(3,9,'sent',0),(4,NULL,'lost',3);",
          starter: "SELECT 'bad_status' AS problem, COUNT(*) AS rows_found\nFROM shipments\nWHERE status NOT IN ('sent', 'delivered');",
          solution: "WITH problems AS (\n  SELECT 'bad_status' AS problem FROM shipments\n  WHERE status IS NULL OR status NOT IN ('sent', 'delivered')\n  UNION ALL\n  SELECT 'bad_weight' FROM shipments WHERE kg IS NULL OR kg <= 0\n  UNION ALL\n  SELECT 'orphan' FROM shipments s\n  WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.id = s.order_id)\n)\nSELECT problem, COUNT(*) AS rows_found\nFROM problems\nGROUP BY problem\nORDER BY problem;",
          tests: [{ name: 'כל הבעיות', expect: [['bad_status', 2], ['bad_weight', 1], ['orphan', 2]] }, { name: 'נתונים נקיים', setup: 'DELETE FROM shipments WHERE id > 1;', expect: [] }],
        },
        quiz: [
          ['מה מחזירה בדיקת איכות טובה?', ['מספר בין 0 ל-1', 'את כל הטבלה', 'את השורות הפגומות'], 2, 'כך מיד רואים מה לתקן.'],
          ['צוות אחר שינה שם עמודה בלי הודעה. מה חסר?', ['Data Contract', 'Index', 'עוד RAM'], 0, 'הסכם היה מחייב תיאום.'],
          ['למה `status NOT IN (...)` מפספס NULL?', ['באג ב-SQL', 'התוצאה אינה TRUE', 'NULL הוא 0'], 1, 'השוואה ל-NULL נותנת NULL.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'טעינה אינקרמנטלית ונתונים מאוחרים', summary: 'מעדכנים רק ימים שהשתנו, ומריצים שוב בלי נזק.', minutes: 50, level: 'advanced',
        intro: 'כדי לעדכן אלבום לא מדפיסים מחדש את כל התמונות. אבל אם חבר שלח היום תמונות משבוע שעבר, צריך לפתוח גם את הדף של אז. **Incremental Load** מעבד רק חדש, ו-**Late Data** הוא החבר שאיחר.',
        steps: [
          ['Watermark', 'שומרים עד איזה `loaded_at` כבר עיבדנו. בפעם הבאה קוראים רק מה שנקלט אחריו.'],
          ['ימים מושפעים', 'מהשורות החדשות מוצאים אילו **ימי אירוע** השתנו, ומחשבים אותם מחדש מכל המקור. כך אירוע מאוחר מתקן את היום הנכון.'],
          ['החלפה', 'ב-Transaction אחת: מוחקים את הימים האלה, מכניסים מחדש, ומעדכנים Watermark. הרצה חוזרת נותנת אותה תוצאה.'],
        ],
        tradeoff: '**Airflow** ודומיו מתזמנים, מנסים שוב ומריצים Backfill, אבל הם לא הופכים משימה לאידמפוטנטית. את זה אתה כותב. הגדר גם כמה זמן מחכים למאחרים.',
        code: `
CREATE TABLE src_demo (day TEXT, amount INTEGER, loaded_at INTEGER);
INSERT INTO src_demo VALUES ('2026-01-01',10,1),('2026-01-02',20,2),('2026-01-01',5,3);

SELECT DISTINCT day AS affected_day FROM src_demo WHERE loaded_at > 2;`,
        notes: 'ה-Watermark הוא 2. השורה החדשה היחידה שייכת ל-1 בינואר, ולכן רק היום הזה מחושב מחדש, מכל השורות שלו: 15.',
        pitfalls: [
          ['הוספת החדש לסכום הקיים', 'הרצה חוזרת מכפילה.', 'החישוב מצטבר.', 'חשב את היום מחדש והחלף.'],
          ['Watermark לפי זמן האירוע', 'נתונים מאוחרים נעלמים.', 'הם "ישנים" מהסימן.', 'השתמש בזמן הקליטה.'],
        ],
        terms: [['Incremental Load', 'עיבוד רק של מה שנוסף מאז הפעם הקודמת.'], ['Watermark', 'סימון עד היכן עובד.'], ['Late Data', 'נתון שהגיע אחרי הזמן שאליו הוא שייך.'], ['DAG', 'תרשים תלויות בין משימות.']],
        exercise: 'הטבלאות: `raw(day, amount, loaded_at)`, ‏`daily(day PRIMARY KEY, total)` ו-`state(watermark)` עם שורה אחת. כתוב טעינה: חשב מחדש ב-`daily` כל יום שיש לו שורה עם `loaded_at` גדול מה-Watermark, מכל שורות `raw` שלו, ואז עדכן את ה-Watermark ל-`loaded_at` הגבוה ביותר. הכול ב-Transaction.',
        checks: ['אירוע מאוחר מתקן יום ישן', 'יום שלא השתנה לא נוגעים בו', 'ה-Watermark מתקדם'],
        hints: ['`INSERT INTO daily SELECT day, SUM(amount) FROM raw WHERE day IN (SELECT day FROM raw WHERE loaded_at > (SELECT watermark FROM state)) GROUP BY day`.', 'הוסף `ON CONFLICT (day) DO UPDATE SET total = excluded.total`.', 'עדכן את ה-Watermark **אחרי** החישוב.'],
        solution: 'הסדר חשוב: אם מעדכנים את ה-Watermark קודם, שום יום לא נחשב חדש. ה-UPSERT מחליף סכום במקום להוסיף לו.',
        lab: {
          lang: 'sql',
          setup: "CREATE TABLE raw (day TEXT NOT NULL, amount INTEGER NOT NULL, loaded_at INTEGER NOT NULL);\nCREATE TABLE daily (day TEXT PRIMARY KEY, total INTEGER NOT NULL);\nCREATE TABLE state (watermark INTEGER NOT NULL);\nINSERT INTO raw VALUES ('2026-01-01',10,1),('2026-01-02',20,2),('2026-01-01',5,3),('2026-01-03',7,3);\nINSERT INTO daily VALUES ('2026-01-01',10),('2026-01-02',999);\nINSERT INTO state VALUES (2);",
          starter: "INSERT INTO daily\nSELECT day, SUM(amount) FROM raw\nWHERE day > '2026-01-02'\nGROUP BY day;",
          solution: 'BEGIN;\nINSERT INTO daily (day, total)\nSELECT day, SUM(amount)\nFROM raw\nWHERE day IN (SELECT day FROM raw WHERE loaded_at > (SELECT watermark FROM state))\nGROUP BY day\nON CONFLICT (day) DO UPDATE SET total = excluded.total;\nUPDATE state SET watermark = COALESCE((SELECT MAX(loaded_at) FROM raw), watermark);\nCOMMIT;',
          tests: [{ name: 'רק ימים מושפעים', expr: 'SELECT day, total FROM daily ORDER BY day;', expect: [['2026-01-01', 15], ['2026-01-02', 999], ['2026-01-03', 7]] }, { name: 'Watermark מתקדם', expr: 'SELECT watermark FROM state;', expect: [[3]] }, { name: 'אין חדש, אין שינוי', setup: 'UPDATE state SET watermark = 3;', expr: 'SELECT day, total FROM daily ORDER BY day;', expect: [['2026-01-01', 10], ['2026-01-02', 999]] }],
        },
        quiz: [
          ['לפי מה קובעים Watermark?', ['זמן האירוע', 'זמן הקליטה', 'שם הטבלה'], 1, 'כך גם אירוע מאוחר נקרא.'],
          ['הטעינה רצה פעמיים. מה התוצאה הרצויה?', ['אותה תוצאה', 'סכום כפול', 'שגיאה תמיד'], 0, 'זו אידמפוטנטיות.'],
          ['מה Airflow לא עושה בשבילך?', ['תזמון', 'ניסיון חוזר', 'להפוך משימה לבטוחה להרצה חוזרת'], 2, 'זה תלוי בשאילתה שכתבת.'],
        ],
      }),
    ],
  },
];
