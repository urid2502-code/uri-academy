import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'python', title: 'main.py' }, ...w });

export const pythonModules: Module[] = [
  {
    id: 'py-basics', number: 1, stage: 1, icon: 'code', tone: 'sky',
    title: 'Python מהיסוד', short: 'יסודות השפה', tagline: 'ערכים, פונקציות, רשימות ומילונים – עם קוד שרץ בדפדפן.',
    why: 'Python היא שפת ברירת המחדל לאוטומציה, לנתונים ול-AI, וקל לקרוא אותה גם בלי רקע.',
    outcomes: ['לכתוב פונקציה שמחזירה ערך', 'לעבד רשימות עם לולאה ו-Comprehension', 'לספור ולקבץ עם dict', 'לקרוא הודעת שגיאה ולמצוא את השורה'],
    lessons: [
      lesson({
        id: 'l1', title: 'ערכים, פונקציות והזחה', summary: 'כותבים פונקציה ראשונה ומבינים איך Python קובעת מה שייך לבלוק.', minutes: 30, level: 'basic',
        intro: 'פונקציה דומה לדלפק בשדה התעופה: מוסרים פרטים, משהו קורה מאחור, ומקבלים כרטיס. מה שמוסרים נקרא **Parameter**, ומה שחוזר נקרא **Return value**. ב-Python אין סוגריים מסולסלים: ההזחה מהשוליים קובעת אילו שורות שייכות לפונקציה.',
        steps: [
          ['Variable וסוגים', 'כותבים `price = 120` בלי להצהיר על סוג. לערך עצמו יש סוג: `int`, `float`, `str` או `bool`. `"5" + 5` נכשל, כי Python לא ממירה טקסט למספר בשקט. ממירים במפורש עם `int("5")`.'],
          ['Function', 'פותחים ב-`def`, שם, פרמטרים ונקודתיים. השורות המוזחות הן הגוף. בלי `return` הפונקציה מחזירה `None`, גם אם חישבה את התשובה הנכונה.'],
          ['תנאים', '`if`, `elif` ו-`else` נבדקים מלמעלה למטה, והראשון שמתקיים מנצח. לכן מתחילים מהמקרה הצר ביותר.'],
        ],
        tradeoff: 'הפרד בין חישוב להדפסה. פונקציה שמחזירה ערך אפשר לבדוק ולחבר לאחרות; פונקציה שרק מדפיסה היא סוף הדרך.',
        code: String.raw`
def baggage_fee(weight_kg):
    if weight_kg <= 8:
        return 0
    if weight_kg <= 23:
        return 35
    return 35 + (weight_kg - 23) * 10

for weight in [7, 20, 25]:
    print(f"{weight} kg -> {baggage_fee(weight)}$")`,
        notes: 'הפלט הוא 0, אחר כך 35 ואחר כך 55. האות `f` לפני המחרוזת מאפשרת לשלב ערכים בתוך `{}`. אחרי `return` הפונקציה מסתיימת, ולכן אין צורך ב-`else`.',
        pitfalls: [
          ['שכחת return', 'התוצאה היא `None`.', 'הפונקציה חישבה או הדפיסה, אבל לא החזירה.', 'הוסף `return` לכל מסלול.'],
          ['הזחה לא עקבית', '`IndentationError` לפני שהקוד רץ.', 'ערבוב של Tab ורווחים, או שורה שזזה.', 'השתמש ב-4 רווחים לכל רמה.'],
        ],
        terms: [['Function', 'קטע קוד עם שם שמקבל ערכים ומחזיר תוצאה.'], ['Indentation', 'הרווח בתחילת השורה, שקובע ב-Python מה שייך לבלוק.'], ['None', 'הערך שמייצג "אין ערך".'], ['f-string', 'מחרוזת שמשלבת ערכים בתוך סוגריים מסולסלים.']],
        exercise: 'כתוב `trip_cost(days, daily, flight)` שמחזירה את עלות הטיול: ימים כפול תקציב יומי, ועוד הטיסה. לטיול של 30 יום ומעלה יש 10% הנחה על החלק היומי בלבד.',
        checks: ['טיול של 10 ימים בלי הנחה', 'בדיוק 30 יום מקבלים הנחה', 'ההנחה לא חלה על הטיסה'],
        hints: ['חשב קודם את החלק היומי במשתנה נפרד.', 'הסף כולל את 30, ולכן `>=`.', 'הכפלה ב-0.9 נותנת 10% הנחה.'],
        solution: 'החלק היומי מחושב בנפרד, ולכן ההנחה לא נוגעת בטיסה.',
        lab: {
          lang: 'python',
          starter: 'def trip_cost(days, daily, flight):\n    # כתוב כאן את החישוב\n    return 0\n\nprint(trip_cost(10, 200, 3000))',
          solution: 'def trip_cost(days, daily, flight):\n    stay = days * daily\n    if days >= 30:\n        stay = stay * 0.9\n    return stay + flight',
          tests: [{ name: '10 ימים, בלי הנחה', expr: 'trip_cost(10, 200, 3000)', expect: 5000 }, { name: 'בדיוק 30 יום', expr: 'trip_cost(30, 100, 1000)', expect: 3700 }, { name: '29 ימים, רגע לפני הסף', expr: 'trip_cost(29, 100, 0)', expect: 2900 }],
        },
        quiz: [
          ['מה מחזירה פונקציה בלי `return`?', ['0', '`None`', 'שגיאה'], 1, 'Python מחזירה `None` כשאין `return`.'],
          ['מה קובע אילו שורות שייכות לפונקציה?', ['סוגריים מסולסלים', 'שורה ריקה', 'ההזחה'], 2, 'שורות מוזחות תחת `def` שייכות לגוף.'],
          ['מה קורה ב-`"5" + 5`?', ['`TypeError`', '`10`', '`"55"`'], 0, 'אין המרה אוטומטית בין טקסט למספר.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'רשימות, לולאות ו-Comprehension', summary: 'עוברים על נתונים, מסננים ובונים רשימה חדשה בלי לשנות את המקור.', minutes: 35, level: 'basic',
        intro: 'מסוע המזוודות מביא פריט אחרי פריט, ואתה מחליט אילו להרים. לולאת `for` עושה אותו דבר לרשימה. **List Comprehension** היא דרך קצרה לכתוב "קח מכל מה שעבר רק את מה שמתאים, ובנה ממנו רשימה חדשה".',
        steps: [
          ['List ואינדקסים', 'האיבר הראשון הוא `items[0]`, והאחרון `items[-1]`. חיתוך `items[1:3]` כולל את 1 ולא את 3. גישה מעבר לסוף זורקת `IndexError`.'],
          ['for', '`for name in names` נותן את הערך עצמו. כשצריך גם מיקום משתמשים ב-`enumerate(names)`. `range(5)` נותן 0 עד 4: הסוף לא כלול.'],
          ['Comprehension', '`[x * 2 for x in nums if x > 0]` נקרא מהאמצע: עבור כל x, אם הוא חיובי, קח את x כפול 2. התוצאה היא רשימה חדשה.'],
        ],
        tradeoff: 'Comprehension מתאים לסינון והמרה פשוטים. אם צריך שני תנאים מסובכים או טיפול בשגיאות, לולאה רגילה קריאה יותר.',
        code: String.raw`
temps = [31, 18, 25, 40, 12]

hot = [t for t in temps if t >= 25]
print(hot)

for day, temp in enumerate(temps, start=1):
    if temp == max(temps):
        print(f"day {day} is the hottest")

print(sorted(temps)[:2], temps)`,
        notes: 'הפלט: `[31, 25, 40]`, אחר כך יום 4, ואחר כך שני הנמוכים והרשימה המקורית. `sorted` מחזירה רשימה חדשה; `temps.sort()` משנה את הרשימה עצמה ומחזירה `None`.',
        pitfalls: [
          ['items = items.sort()', 'הרשימה הופכת ל-`None`.', '`sort` משנה במקום ולא מחזירה.', 'השתמש ב-`sorted(items)`.'],
          ['מחיקה תוך כדי מעבר', 'חלק מהאיברים מדולגים.', 'הרשימה מתקצרת בזמן שהלולאה מתקדמת.', 'בנה רשימה חדשה עם Comprehension.'],
        ],
        terms: [['List', 'אוסף מסודר שאפשר לשנות.'], ['Index', 'מיקום ברשימה, מתחיל מ-0.'], ['List Comprehension', 'ביטוי קצר שבונה רשימה מלולאה ומתנאי.'], ['enumerate', 'פונקציה שנותנת מיקום וערך יחד.']],
        exercise: 'כתוב `long_flights(flights, hours)`. כל טיסה היא זוג `(city, duration)`. החזר את שמות הערים שמשך הטיסה אליהן **גדול** מ-`hours`, ממוינים לפי א"ב.',
        checks: ['מחזיר שמות בלבד', 'משך ששווה לסף לא נכלל', 'רשימה ריקה מחזירה רשימה ריקה'],
        hints: ['אפשר לפרק זוג בתוך הלולאה: `for city, duration in flights`.', 'עטוף את התוצאה ב-`sorted(...)`.'],
        solution: '`sorted` מקבלת כל אוסף ומחזירה רשימה חדשה, ולכן אפשר להעביר לה את הביטוי ישירות.',
        lab: {
          lang: 'python',
          starter: 'def long_flights(flights, hours):\n    return []\n\nprint(long_flights([("Tokyo", 12), ("Athens", 2)], 5))',
          solution: 'def long_flights(flights, hours):\n    return sorted(city for city, duration in flights if duration > hours)',
          tests: [{ name: 'סינון ומיון', expr: 'long_flights([("Tokyo", 12), ("Athens", 2), ("Bangkok", 11)], 5)', expect: ['Bangkok', 'Tokyo'] }, { name: 'ערך ששווה לסף', expr: 'long_flights([("Rome", 5)], 5)', expect: [] }, { name: 'רשימה ריקה', expr: 'long_flights([], 1)', expect: [] }],
        },
        quiz: [
          ['מה נותן `list(range(1, 4))`?', ['`[1, 2, 3]`', '`[1, 2, 3, 4]`', '`[0, 1, 2, 3]`'], 0, 'ההתחלה כלולה והסוף לא.'],
          ['מה מחזירה `nums.sort()`?', ['רשימה ממוינת', 'את המקסימום', '`None`'], 2, 'היא ממיינת במקום. `sorted` מחזירה רשימה חדשה.'],
          ['מה הוא `items[-1]`?', ['שגיאה', 'האיבר האחרון', 'האיבר הראשון'], 1, 'אינדקס שלילי סופר מהסוף.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'dict: ספירה, חיפוש וקיבוץ', summary: 'מחליפים חיפוש חוזר ברשימה במילון עם גישה לפי מפתח.', minutes: 35, level: 'basic',
        intro: 'בספר טלפונים לא קוראים מההתחלה: קופצים לשם ורואים את המספר. `dict` עובד כך: לכל **Key** יש **Value**, והגישה מהירה גם כשיש מיליון רשומות. רוב הבעיות של "כמה פעמים" ו"קבץ לפי" נפתרות איתו.',
        steps: [
          ['גישה בטוחה', '`d["x"]` זורק `KeyError` אם המפתח חסר. `d.get("x", 0)` מחזיר ברירת מחדל. בחר בראשון כשמפתח חסר הוא באג, ובשני כשזה מצב רגיל.'],
          ['ספירה', 'התבנית `counts[word] = counts.get(word, 0) + 1` עובדת לכל ספירה. `collections.Counter` עושה אותו דבר במוכן.'],
          ['קיבוץ', '`groups.setdefault(key, []).append(item)` יוצר רשימה ריקה בפעם הראשונה ומוסיף אליה בכל פעם.'],
        ],
        tradeoff: 'חיפוש `x in list` עובר על כל הרשימה: O(n). `x in dict` ו-`x in set` הם O(1) בממוצע. אם בודקים שייכות בתוך לולאה, המר קודם ל-`set`.',
        code: String.raw`
expenses = [("food", 40), ("hostel", 90), ("food", 25), ("bus", 12)]

totals = {}
for category, amount in expenses:
    totals[category] = totals.get(category, 0) + amount

print(totals)
top = max(totals, key=totals.get)
print(top, totals[top])`,
        notes: 'הפלט: `{\'food\': 65, \'hostel\': 90, \'bus\': 12}` ואז `hostel 90`. `max` על מילון עובר על המפתחות, ו-`key=totals.get` אומר לו להשוות לפי הערך.',
        pitfalls: [
          ['KeyError בפעם הראשונה', 'הספירה קורסת על המילה הראשונה.', '`counts[word] += 1` קורא ערך שעוד לא קיים.', 'השתמש ב-`get(word, 0)` או ב-`Counter`.'],
          ['list בתור Key', '`TypeError: unhashable type`.', 'מפתח חייב להיות ערך שלא משתנה.', 'המר ל-`tuple`.'],
        ],
        terms: [['dict', 'אוסף של זוגות מפתח וערך.'], ['Key', 'השם שלפיו שולפים ערך. חייב להיות בלתי משתנה.'], ['KeyError', 'שגיאה על מפתח שלא קיים.'], ['Counter', 'מילון מוכן לספירה מהספרייה הסטנדרטית.']],
        exercise: 'כתוב `group_by_country(stops)`. כל עצירה היא זוג `(city, country)`. החזר מילון ממדינה לרשימת הערים, לפי סדר ההופעה ובלי כפילויות.',
        checks: ['עיר שחוזרת מופיעה פעם אחת', 'הסדר נשמר', 'קלט ריק מחזיר `{}`'],
        hints: ['`setdefault(country, [])` מחזיר את הרשימה של המדינה.', 'לפני `append` בדוק `if city not in cities`.'],
        solution: '`setdefault` מחזיר את הרשימה הקיימת או את החדשה, ולכן אפשר לשמור אותה במשתנה ולבדוק כפילות.',
        lab: {
          lang: 'python',
          starter: 'def group_by_country(stops):\n    groups = {}\n    # עבור על העצירות ומלא את groups\n    return groups',
          solution: 'def group_by_country(stops):\n    groups = {}\n    for city, country in stops:\n        cities = groups.setdefault(country, [])\n        if city not in cities:\n            cities.append(city)\n    return groups',
          tests: [{ name: 'קיבוץ לפי מדינה', expr: 'group_by_country([("Lima", "Peru"), ("Cusco", "Peru"), ("Quito", "Ecuador")])', expect: { Peru: ['Lima', 'Cusco'], Ecuador: ['Quito'] } }, { name: 'בלי כפילויות', expr: 'group_by_country([("Lima", "Peru"), ("Lima", "Peru")])', expect: { Peru: ['Lima'] } }, { name: 'קלט ריק', expr: 'group_by_country([])', expect: {} }],
        },
        quiz: [
          ['מה מחזיר `{"a": 1}.get("b", 7)`?', ['`None`', '`KeyError`', '`7`'], 2, 'הפרמטר השני הוא ברירת המחדל.'],
          ['מה מהבאים יכול להיות Key?', ['`[1, 2]`', '`(1, 2)`', '`{"x": 1}`'], 1, '`tuple` לא משתנה ולכן מותר.'],
          ['למה לבדוק שייכות ב-`set` ולא ב-`list`?', ['החיפוש לא עובר על כל האיברים', 'הוא שומר סדר', 'הוא מאפשר כפילויות'], 0, 'החיפוש ב-set הוא O(1) בממוצע.'],
        ],
      }),
    ],
  },
  {
    id: 'py-solid', number: 2, stage: 2, icon: 'workflow', tone: 'teal',
    title: 'קוד Python אמין', short: 'קבצים, שגיאות ומודלים', tagline: 'קריאת CSV, טיפול בשגיאות ומודל נתונים שלא מקבל ערכים פגומים.',
    why: 'נתונים אמיתיים מגיעים חסרים ושבורים. קוד אמין מדווח מה לא תקין וממשיך לעבוד.',
    outcomes: ['לפרק CSV בעזרת הספרייה הסטנדרטית', 'לבחור בין שגיאה לברירת מחדל', 'להגדיר dataclass עם כללים', 'להפריד קלט, לוגיקה ופלט'],
    lessons: [
      lesson({
        id: 'l1', title: 'טקסט ו-CSV', summary: 'הופכים שורות טקסט לרשומות עם טיפוסים נכונים.', minutes: 35, level: 'basic',
        intro: 'קובץ CSV נראה כמו טבלה, אבל המחשב רואה רק טקסט ופסיקים. כמו פקיד שממלא טפסים מכתב יד: צריך להחליט איפה נגמר כל שדה, ולהמיר "250" למספר 250.',
        steps: [
          ['פירוק', '`line.split(",")` עובד עד שמגיע ערך כמו `"Paris, France"`. מודול `csv` מכיר מרכאות ולכן בטוח יותר.'],
          ['DictReader', '`csv.DictReader` קורא את שורת הכותרת ומחזיר כל שורה כמילון. כל הערכים הם `str`, גם מספרים.'],
          ['המרה', 'המר טיפוסים במקום אחד, מיד אחרי הקריאה. שאר הקוד יקבל `int` ו-`float` ולא יצטרך לנחש.'],
        ],
        tradeoff: 'קובץ אמיתי פותחים עם `with open(path, encoding="utf-8", newline="") as f`. ה-`with` סוגר את הקובץ גם אם יש שגיאה באמצע, וקידוד מפורש מונע ג׳יבריש בעברית.',
        code: String.raw`
import csv, io

text = '''city,nights,price
Lisbon,3,80.5
"Paris, France",2,140'''

rows = list(csv.DictReader(io.StringIO(text)))
trips = [{"city": r["city"], "nights": int(r["nights"]), "price": float(r["price"])} for r in rows]

print(trips[1]["city"])
print(sum(t["nights"] * t["price"] for t in trips))`,
        notes: '`io.StringIO` גורם למחרוזת להתנהג כמו קובץ, וכך אפשר לתרגל בלי דיסק. הפלט הוא `Paris, France` ואז `521.5`. עם `split` השורה השנייה הייתה מתפרקת לארבעה שדות.',
        pitfalls: [
          ['חיבור טקסטים', '`"3" + "2"` נותן `"32"`.', 'הערכים מ-CSV לא הומרו.', 'המר ל-`int` או `float` בכניסה.'],
          ['split על פסיק', 'עמודות זזות בחלק מהשורות.', 'ערך עם פסיק בתוך מרכאות.', 'השתמש במודול `csv`.'],
        ],
        terms: [['CSV', 'קובץ טקסט שבו ערכים מופרדים בפסיקים.'], ['DictReader', 'קורא CSV ומחזיר מילון לכל שורה.'], ['Encoding', 'הדרך שבה תווים נשמרים כבתים, למשל UTF-8.'], ['Context Manager', 'אובייקט שעובד עם `with` ומנקה אחריו.']],
        exercise: 'כתוב `total_nights(text)` שמקבלת CSV עם הכותרת `city,nights` ומחזירה מילון מעיר לסך הלילות בה.',
        checks: ['עיר שמופיעה פעמיים מסוכמת', 'שם עיר עם פסיק במרכאות נשמר שלם', 'הלילות הם מספרים'],
        hints: ['השתמש ב-`csv.DictReader(io.StringIO(text))`.', 'זכור להמיר עם `int(...)`.'],
        solution: 'ההמרה ל-`int` נעשית בנקודה אחת, והצבירה היא אותה תבנית `get` מהשיעור הקודם.',
        lab: {
          lang: 'python',
          starter: 'import csv, io\n\ndef total_nights(text):\n    totals = {}\n    return totals',
          solution: 'import csv, io\n\ndef total_nights(text):\n    totals = {}\n    for row in csv.DictReader(io.StringIO(text)):\n        totals[row["city"]] = totals.get(row["city"], 0) + int(row["nights"])\n    return totals',
          tests: [{ name: 'סיכום לפי עיר', expr: 'total_nights("city,nights\\nRome,2\\nOslo,1\\nRome,3")', expect: { Rome: 5, Oslo: 1 } }, { name: 'פסיק בתוך מרכאות', expr: 'total_nights(\'city,nights\\n"Paris, France",4\')', expect: { 'Paris, France': 4 } }, { name: 'רק כותרת', expr: 'total_nights("city,nights")', expect: {} }],
        },
        quiz: [
          ['איזה סוג מחזיר DictReader לעמודת מספרים?', ['`int`', '`str`', '`float`'], 1, 'CSV הוא טקסט, ולכן ההמרה באחריותך.'],
          ['למה לכתוב `with open(...)`?', ['הקובץ נסגר גם בשגיאה', 'הקריאה מהירה יותר', 'הוא ממיר מספרים'], 0, 'ה-Context Manager דואג לסגירה.'],
          ['מה הבעיה ב-`split(",")`?', ['הוא איטי', 'הוא מוחק רווחים', 'הוא מפרק גם פסיק שבתוך מרכאות'], 2, 'מודול csv מטפל במרכאות.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'שגיאות: לזרוק, לתפוס, להמשיך', summary: 'מפרידים בין קלט פגום לבין באג, ומחזירים דיווח שימושי.', minutes: 35, level: 'intermediate',
        intro: 'כשנורית נדלקת בקוקפיט, הטייס לא מכסה אותה במדבקה. `except: pass` הוא מדבקה כזו: התוכנית ממשיכה, ואיש לא יודע שמשהו נשבר. טיפול טוב בשגיאות אומר מה קרה, איפה, ומה הוחלט לעשות.',
        steps: [
          ['raise', 'כשהקלט מפר כלל, זרוק `ValueError("nights must be positive")`. הודעה טובה כוללת את הערך ואת הכלל.'],
          ['except ממוקד', 'תפוס רק את מה שאתה יודע לטפל בו: `except ValueError`. השאר יעלה הלאה ויחשוף את הבאג.'],
          ['איסוף שגיאות', 'בעיבוד של אלף שורות אין סיבה לעצור על הראשונה. אסוף את התקינות לרשימה אחת ואת השגויות לשנייה, עם מספר שורה.'],
        ],
        tradeoff: 'שמור את גוף ה-`try` קצר. אם יש בו עשר שורות, קשה לדעת מי מהן זרקה, ואתה עלול לתפוס באג אמיתי.',
        code: String.raw`
def parse_age(text):
    age = int(text)
    if not 0 <= age <= 120:
        raise ValueError(f"age out of range: {age}")
    return age

for value in ["31", "abc", "300"]:
    try:
        print(parse_age(value))
    except ValueError as error:
        print("rejected:", error)`,
        notes: '`int("abc")` זורקת `ValueError` בעצמה, ולכן אותו `except` מטפל בשני המקרים. שים לב שההודעה כוללת את הערך שנדחה.',
        pitfalls: [
          ['except ריק', 'התוכנית "עובדת" אבל חסרים נתונים.', 'כל השגיאות נבלעו, כולל שגיאת כתיב.', 'ציין סוג שגיאה ותעד.'],
          ['החזרת -1 במקום שגיאה', 'הממוצע יוצא שלילי.', 'ערך מיוחד נכנס לחישוב כאילו הוא אמיתי.', 'זרוק שגיאה או החזר `None` ובדוק אותו.'],
        ],
        terms: [['Exception', 'אובייקט שמייצג תקלה ועוצר את המסלול הרגיל.'], ['raise', 'זריקה יזומה של שגיאה.'], ['ValueError', 'הסוג נכון אבל הערך לא מתאים.'], ['Traceback', 'רשימת הקריאות שהובילה לשגיאה. קוראים מלמטה.']],
        exercise: 'כתוב `clean_prices(values)` שמקבלת רשימת טקסטים ומחזירה זוג: רשימת מחירים תקינים כ-`float`, ורשימת האינדקסים שנדחו. מחיר שלילי נדחה גם הוא.',
        checks: ['טקסט שאינו מספר נדחה', 'מחיר שלילי נדחה', 'אפס הוא מחיר תקין'],
        hints: ['`enumerate` נותן את האינדקס.', 'בתוך ה-`try` המר, ואם שלילי זרוק `ValueError`.', 'החזר `good, bad`.'],
        solution: 'זריקת `ValueError` על מחיר שלילי מאחדת את שני סוגי הדחייה למסלול אחד.',
        lab: {
          lang: 'python',
          starter: 'def clean_prices(values):\n    good = []\n    bad = []\n    for value in values:\n        good.append(float(value))\n    return good, bad',
          solution: 'def clean_prices(values):\n    good = []\n    bad = []\n    for index, value in enumerate(values):\n        try:\n            price = float(value)\n            if price < 0:\n                raise ValueError(f"negative price: {price}")\n            good.append(price)\n        except ValueError:\n            bad.append(index)\n    return good, bad',
          tests: [{ name: 'ערבוב של תקין ושגוי', expr: 'clean_prices(["10", "abc", "2.5"])', expect: [[10, 2.5], [1]] }, { name: 'שלילי נדחה', expr: 'clean_prices(["-1", "3"])', expect: [[3], [0]] }, { name: 'אפס תקין', expr: 'clean_prices(["0"])', expect: [[0], []] }],
        },
        quiz: [
          ['איזה `except` עדיף כאן?', ['`except:`', '`except Exception: pass`', '`except ValueError:`'], 2, 'תופסים רק את מה שיודעים לטפל בו.'],
          ['מאיפה מתחילים לקרוא Traceback?', ['מהשורה האחרונה', 'מהשורה הראשונה', 'מהאמצע'], 0, 'השורה האחרונה כוללת את סוג השגיאה וההודעה.'],
          ['למה לא להחזיר ‎-1 על קלט שגוי?', ['זה איטי', 'הערך עלול להיכנס לחישוב', 'Python לא מאפשרת'], 1, 'ערך מיוחד נראה כמו נתון אמיתי.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'Classes ו-dataclass', summary: 'מגדירים מודל ששומר על הכללים שלו ומרכז התנהגות.', minutes: 40, level: 'intermediate',
        intro: 'דרכון מרכז שם, מספר ותוקף, ויש לו כלל: אי אפשר להנפיק אותו בלי שם. **Class** מגדירה תבנית כזו: אילו נתונים שייכים יחד, ומה מותר לעשות איתם. `dataclass` חוסכת את הקוד החוזר.',
        steps: [
          ['dataclass', '`@dataclass` יוצרת בנאי, הדפסה והשוואה לפי השדות. עם `frozen=True` אי אפשר לשנות את האובייקט אחרי יצירה.'],
          ['Invariant', '`__post_init__` רצה מיד אחרי היצירה. זה המקום לבדוק כללים, כך שאובייקט לא תקין פשוט לא נוצר.'],
          ['Method', 'פונקציה בתוך המחלקה מקבלת את האובייקט בשם `self`. שים בה התנהגות שתלויה בנתונים של האובייקט.'],
        ],
        tradeoff: 'לא כל דבר צריך Class. אם יש רק פונקציה אחת בלי מצב, השאר אותה פונקציה. Class מצדיקה את עצמה כשכמה פעולות חולקות אותם נתונים וכללים.',
        code: String.raw`
from dataclasses import dataclass

@dataclass(frozen=True)
class Booking:
    guest: str
    nights: int
    price: float

    def __post_init__(self):
        if self.nights < 1:
            raise ValueError("nights must be at least 1")

    def total(self):
        return self.nights * self.price

b = Booking("Noa", 3, 50)
print(b, b.total())
print(b == Booking("Noa", 3, 50))`,
        notes: 'ההדפסה מציגה את כל השדות, וההשוואה מחזירה `True` כי הערכים זהים. במחלקה רגילה בלי `dataclass` ההשוואה הייתה `False`, כי אלה שני אובייקטים שונים בזיכרון.',
        pitfalls: [
          ['רשימה משותפת', 'פריט שהוסף לאובייקט אחד מופיע בכולם.', 'ברירת מחדל `[]` נוצרת פעם אחת.', 'השתמש ב-`field(default_factory=list)`.'],
          ['שכחת self', '`TypeError` על מספר הארגומנטים.', 'המתודה הוגדרה בלי `self`.', 'הוסף `self` כפרמטר ראשון.'],
        ],
        terms: [['Class', 'תבנית ליצירת אובייקטים עם נתונים והתנהגות.'], ['dataclass', 'קיצור שמייצר בנאי, הדפסה והשוואה.'], ['self', 'האובייקט שעליו המתודה פועלת.'], ['Invariant', 'כלל שתמיד נכון לגבי אובייקט תקין.']],
        exercise: 'הגדר מחלקה `Wallet` עם `balance` התחלתי 0, ומתודות `deposit(amount)` ו-`spend(amount)`. סכום שאינו חיובי, או הוצאה מעבר ליתרה, זורקים `ValueError` ולא משנים את היתרה.',
        checks: ['הפקדה והוצאה מעדכנות יתרה', 'חריגה זורקת ValueError', 'אפשר להוציא בדיוק את כל היתרה'],
        hints: ['אתחל ב-`__init__`: `self.balance = 0`.', 'בצע את הבדיקות לפני השינוי.'],
        solution: 'הבדיקה לפני השינוי מבטיחה שהיתרה לא תהיה שלילית גם לרגע.',
        lab: {
          lang: 'python',
          starter: 'class Wallet:\n    def __init__(self):\n        self.balance = 0\n\n    def deposit(self, amount):\n        pass\n\n    def spend(self, amount):\n        pass\n\n\n# פונקציית עזר לבדיקות, אין צורך לשנות\ndef play(*steps):\n    wallet = Wallet()\n    for name, amount in steps:\n        try:\n            getattr(wallet, name)(amount)\n        except ValueError:\n            return "ValueError", wallet.balance\n    return "ok", wallet.balance',
          solution: 'class Wallet:\n    def __init__(self):\n        self.balance = 0\n\n    def deposit(self, amount):\n        if amount <= 0:\n            raise ValueError("amount must be positive")\n        self.balance += amount\n\n    def spend(self, amount):\n        if amount <= 0 or amount > self.balance:\n            raise ValueError("invalid amount")\n        self.balance -= amount\n\n\ndef play(*steps):\n    wallet = Wallet()\n    for name, amount in steps:\n        try:\n            getattr(wallet, name)(amount)\n        except ValueError:\n            return "ValueError", wallet.balance\n    return "ok", wallet.balance',
          tests: [{ name: 'הפקדה והוצאה', expr: 'play(("deposit", 100), ("spend", 30))', expect: ['ok', 70] }, { name: 'הוצאת כל היתרה', expr: 'play(("deposit", 50), ("spend", 50))', expect: ['ok', 0] }, { name: 'חריגה מהיתרה', expr: 'play(("deposit", 10), ("spend", 11))', expect: ['ValueError', 10] }, { name: 'הפקדה שלילית', expr: 'play(("deposit", -5))', expect: ['ValueError', 0] }],
        },
        quiz: [
          ['מתי רצה `__post_init__`?', ['לפני היצירה', 'מיד אחרי שהשדות הוצבו', 'כשהאובייקט נמחק'], 1, 'לכן היא מתאימה לבדיקת כללים.'],
          ['מה עושה `frozen=True`?', ['מונע שינוי שדות אחרי יצירה', 'מאיץ את הקוד', 'שומר לקובץ'], 0, 'ניסיון לשנות שדה יזרוק שגיאה.'],
          ['איך מגדירים רשימה כברירת מחדל ב-dataclass?', ['`items: list = []`', '`items = list`', '`field(default_factory=list)`'], 2, 'כל אובייקט מקבל רשימה חדשה.'],
        ],
      }),
    ],
  },
  {
    id: 'py-data', number: 3, stage: 3, icon: 'database', tone: 'emerald',
    title: 'ניתוח נתונים', short: 'סטטיסטיקה ודוחות', tagline: 'מדדים, עיבוד בזרימה ופרויקט מסכם: דוח עיכובי טיסות.',
    why: 'היכולת לענות על שאלה מנתונים גולמיים, ולהסביר את מגבלות התשובה, נדרשת כמעט בכל תפקיד.',
    outcomes: ['לבחור בין ממוצע, חציון ואחוזון', 'לעבד נתונים בלי לטעון הכל לזיכרון', 'להפריד ניקוי, חישוב ודוח', 'לדווח על גודל המדגם ועל מה שנפסל'],
    lessons: [
      lesson({
        id: 'l1', title: 'ממוצע, חציון ואחוזונים', summary: 'בוחרים מדד שלא מטעה כשיש ערכים קיצוניים.', minutes: 35, level: 'intermediate',
        intro: 'תשעה חברים מרוויחים 10,000 ומיליונר נכנס לחדר. הממוצע קופץ, אבל אף אחד לא התעשר. **Median** (חציון) הוא הערך שבאמצע אחרי מיון, והוא כמעט לא זז. לכן בזמני תגובה ובעיכובים מדווחים חציון ו-p95, לא רק ממוצע.',
        steps: [
          ['Mean', 'סכום חלקי כמות. רגיש לכל ערך, ולכן מתאים כשאין קיצוניים או כשהסכום הכולל חשוב.'],
          ['Median', 'ממיינים ולוקחים את האמצע. כשיש כמות זוגית, ממוצע של שני האמצעיים. `statistics.median` עושה זאת.'],
          ['Percentile', 'p95 הוא ערך ש-95% מהמדידות קטנות ממנו או שוות לו. הוא מתאר את החוויה של מי שסבל, שהממוצע מסתיר. בשיטת nearest-rank לוקחים את המיקום `ceil(p / 100 * n)`.'],
        ],
        tradeoff: 'תמיד דווח על n. p95 של 8 מדידות הוא פשוט המקסימום, ולא מסקנה על המערכת.',
        code: String.raw`
import math, statistics

delays = [2, 3, 3, 4, 5, 5, 6, 7, 8, 240]

def percentile(values, p):
    ordered = sorted(values)
    rank = math.ceil(p / 100 * len(ordered))
    return ordered[max(rank, 1) - 1]

print("mean  ", statistics.mean(delays))
print("median", statistics.median(delays))
print("p90   ", percentile(delays, 90))`,
        notes: 'הממוצע הוא 28.3 אף שתשע מתוך עשר טיסות איחרו פחות מעשר דקות. החציון הוא 5.0 ו-p90 הוא 8. ה-`- 1` בסוף ממיר דירוג שמתחיל מ-1 לאינדקס שמתחיל מ-0.',
        pitfalls: [
          ['שכחת מיון', 'החציון משתנה כשמשנים את סדר הקלט.', 'נלקח האיבר האמצעי של רשימה לא ממוינת.', 'השתמש ב-`sorted` או ב-`statistics.median`.'],
          ['ממוצע של ממוצעים', 'התוצאה הכוללת שגויה.', 'קבוצה קטנה קיבלה משקל של קבוצה גדולה.', 'צבור סכום וכמות, וחלק פעם אחת.'],
        ],
        terms: [['Mean', 'ממוצע: סכום חלקי כמות.'], ['Median', 'הערך האמצעי אחרי מיון.'], ['Percentile', 'הערך שאחוז נתון מהמדידות לא עולה עליו.'], ['Outlier', 'ערך קיצוני שרחוק מהשאר.']],
        exercise: 'כתוב `median(values)` בלי `statistics`. עבור רשימה ריקה החזר `None`, ואל תשנה את הרשימה שהתקבלה.',
        checks: ['כמות אי-זוגית', 'כמות זוגית מחזירה ממוצע של שני האמצעיים', 'רשימה ריקה מחזירה None', 'המקור לא משתנה'],
        hints: ['`middle = len(ordered) // 2`.', 'בכמות זוגית האמצעיים הם `middle - 1` ו-`middle`.'],
        solution: '`sorted` יוצרת עותק, ולכן הרשימה המקורית נשארת כפי שהייתה.',
        lab: {
          lang: 'python',
          starter: 'def median(values):\n    middle = len(values) // 2\n    return values[middle]',
          solution: 'def median(values):\n    if not values:\n        return None\n    ordered = sorted(values)\n    middle = len(ordered) // 2\n    if len(ordered) % 2 == 1:\n        return ordered[middle]\n    return (ordered[middle - 1] + ordered[middle]) / 2',
          tests: [{ name: 'אי-זוגי', expr: 'median([9, 1, 5])', expect: 5 }, { name: 'זוגי', expr: 'median([4, 1, 3, 2])', expect: 2.5 }, { name: 'ריק', expr: 'median([])', expect: null }, { name: 'המקור לא משתנה', expr: '(lambda x: (median(x), x)[1])([3, 1, 2])', expect: [3, 1, 2] }],
        },
        quiz: [
          ['איזה מדד מושפע הכי מעט מערך קיצוני אחד?', ['ממוצע', 'מקסימום', 'חציון'], 2, 'החציון תלוי בסדר ולא בגודל הקיצוניים.'],
          ['מה אומר p95 = 300ms?', ['95% מהבקשות לא חרגו מ-300ms', 'הממוצע הוא 300ms', '5% מהבקשות נכשלו'], 0, 'חמשת האחוזים הנותרים היו איטיים יותר.'],
          ['איך מאחדים ממוצעים של שתי קבוצות?', ['ממוצע של שני הממוצעים', 'סכום כולל חלקי כמות כוללת', 'לוקחים את הגבוה'], 1, 'כך כל מדידה מקבלת אותו משקל.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Generators: עיבוד בזרימה', summary: 'מעבדים קובץ גדול שורה אחר שורה, בלי לטעון אותו לזיכרון.', minutes: 35, level: 'intermediate',
        intro: 'כדי לשתות ממעיין לא צריך להעביר את כל המים לבקבוק. **Generator** מוסר ערך אחד בכל פעם, רק כשמבקשים. כך אפשר לעבד קובץ של 50GB במחשב עם 8GB זיכרון.',
        steps: [
          ['yield', 'פונקציה עם `yield` לא רצה מיד. כל בקשה לערך מריצה אותה עד ה-`yield` הבא, ואז היא נעצרת וזוכרת איפה הייתה.'],
          ['Pipeline', 'מחברים שלבים: קריאה, ניקוי, סינון. כל שלב מקבל Generator ומחזיר Generator, וערך אחד זורם בכל פעם.'],
          ['חד-פעמי', 'אחרי שעברת על Generator הוא ריק. אם צריך לעבור פעמיים, המר ל-`list` או צור אותו מחדש.'],
        ],
        tradeoff: 'Generator חוסך זיכרון, לא זמן. כשהנתונים קטנים וצריך למיין או לעבור כמה פעמים, רשימה פשוטה יותר.',
        code: String.raw`
def read_lines():
    for i in range(1, 6):
        print("reading", i)
        yield f"{i},{i * 10}"

def amounts(lines):
    for line in lines:
        yield int(line.split(",")[1])

stream = amounts(read_lines())
print("nothing read yet")
print(next(stream))
print(sum(stream))
print(list(stream))`,
        notes: 'הודעת `nothing read yet` מודפסת לפני הקריאה הראשונה. `next` מושך 10, `sum` צורך את השאר ומחזיר 140, והרשימה האחרונה ריקה כי הזרם נגמר.',
        pitfalls: [
          ['מעבר שני ריק', 'הסיכום השני הוא 0.', 'ה-Generator כבר נוצל.', 'שמור `list` או צור Generator חדש.'],
          ['חלון אחרון חסר', 'חסרים נתונים בסוף הקובץ.', 'החבילה האחרונה קטנה מהגודל המלא ולא נפלטה.', 'אחרי הלולאה פלוט את מה שנשאר.'],
        ],
        terms: [['Generator', 'פונקציה שמייצרת ערכים אחד אחד לפי דרישה.'], ['yield', 'מוסר ערך ומשהה את הפונקציה.'], ['Lazy Evaluation', 'חישוב רק כשהערך נדרש.'], ['Batch', 'קבוצת רשומות שמעובדות יחד.']],
        exercise: 'כתוב Generator בשם `batches(items, size)` שמוסר רשימות באורך `size`. החבילה האחרונה יכולה להיות קצרה יותר, אבל אף פעם לא ריקה.',
        checks: ['חלוקה עם שארית', 'חלוקה בדיוק', 'עובד גם על Generator, לא רק על רשימה'],
        hints: ['צבור ברשימה `batch` ופלוט כשהאורך הגיע ל-`size`.', 'אחרי הפליטה צור רשימה חדשה.', 'בסוף: `if batch: yield batch`.'],
        solution: 'הקוד לא משתמש ב-`len(items)` או בחיתוך, ולכן עובד גם על זרם שאורכו לא ידוע.',
        lab: {
          lang: 'python',
          starter: 'def batches(items, size):\n    batch = []\n    for item in items:\n        batch.append(item)\n    yield batch',
          solution: 'def batches(items, size):\n    batch = []\n    for item in items:\n        batch.append(item)\n        if len(batch) == size:\n            yield batch\n            batch = []\n    if batch:\n        yield batch',
          tests: [{ name: 'עם שארית', expr: 'list(batches([1, 2, 3, 4, 5], 2))', expect: [[1, 2], [3, 4], [5]] }, { name: 'בדיוק', expr: 'list(batches([1, 2, 3, 4], 2))', expect: [[1, 2], [3, 4]] }, { name: 'ריק', expr: 'list(batches([], 3))', expect: [] }, { name: 'קלט זורם', expr: 'list(batches((x for x in range(3)), 2))', expect: [[0, 1], [2]] }],
        },
        quiz: [
          ['מתי רץ הקוד שבתוך Generator?', ['כשקוראים לפונקציה', 'כשמבקשים ממנו ערך', 'בטעינת הקובץ'], 1, 'הקריאה לפונקציה רק יוצרת את ה-Generator.'],
          ['מה יקרה במעבר שני על אותו Generator?', ['יתחיל מחדש', 'תיזרק שגיאה', 'לא יתקבלו ערכים'], 2, 'הוא חד-פעמי.'],
          ['מתי עדיפה רשימה?', ['כשצריך למיין ולעבור כמה פעמים', 'כשהקובץ ענק', 'כשצריך רק סכום'], 0, 'מיון דורש ממילא את כל הערכים.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'פרויקט: דוח עיכובי טיסות', summary: 'מנתונים גולמיים ומלוכלכים לדוח שאפשר לסמוך עליו.', minutes: 55, level: 'advanced',
        intro: 'עכשיו מחברים הכל. קיבלת קובץ עיכובים מחברת תעופה: יש בו שורות חסרות, מספרים שגויים וחברות עם טיסה אחת. דוח טוב עונה על השאלה, ואומר גם כמה שורות נפסלו ועל כמה טיסות הוא מתבסס.',
        steps: [
          ['Clean', 'פונקציה אחת מקבלת טקסט ומחזירה רשומות תקינות ומספר פסולות. שאר הקוד מניח שהנתונים נקיים.'],
          ['Aggregate', 'קבץ לפי חברה, וחשב חציון וכמות. שמור את n לצד כל מדד.'],
          ['Report', 'מיין לפי המדד, ובתיקו לפי שם, כדי שאותו קלט ייתן תמיד אותו דוח. סמן קבוצות קטנות מדי.'],
        ],
        tradeoff: 'כל שלב הוא פונקציה טהורה: אותו קלט, אותו פלט. כך אפשר לבדוק כל שלב לבד, ולהריץ מחדש את כל הדוח בלי לערוך דבר ביד.',
        code: String.raw`
import csv, io, statistics

RAW = '''airline,delay
Blue,10
Blue,30
Red,5
Red,oops
Red,7
Gray,90'''

def clean(text):
    good, rejected = [], 0
    for row in csv.DictReader(io.StringIO(text)):
        try:
            good.append((row["airline"], int(row["delay"])))
        except (ValueError, TypeError):
            rejected += 1
    return good, rejected

rows, rejected = clean(RAW)
groups = {}
for airline, delay in rows:
    groups.setdefault(airline, []).append(delay)

for airline, delays in sorted(groups.items(), key=lambda kv: (statistics.median(kv[1]), kv[0])):
    note = " (small sample)" if len(delays) < 2 else ""
    print(f"{airline}: median {statistics.median(delays)}, n={len(delays)}{note}")
print("rejected rows:", rejected)`,
        notes: 'מפתח המיון הוא זוג: קודם החציון, ואז השם. `TypeError` נתפס כי שורה קצרה נותנת `None` בעמודה החסרה, ו-`int(None)` זורק אותו. הדוח מציין שורה אחת שנפסלה.',
        pitfalls: [
          ['פסילה בשקט', 'הדוח נראה תקין, אבל חסרה חצי מהתנועה.', 'שורות נזרקו בלי לספור אותן.', 'החזר ודווח את מספר הפסולות.'],
          ['מסקנה ממדגם קטן', 'חברה עם טיסה אחת מוכתרת כגרועה.', 'n לא הוצג.', 'הצב סף מינימלי וסמן קבוצות קטנות.'],
        ],
        terms: [['Pipeline', 'רצף שלבי עיבוד שבו הפלט של אחד הוא הקלט של הבא.'], ['Pure Function', 'פונקציה שתלויה רק בקלט ולא משנה דבר מבחוץ.'], ['Sample Size', 'מספר התצפיות שעליהן מבוסס המדד.'], ['Reproducibility', 'אותו קלט נותן שוב אותו דוח.']],
        exercise: 'כתוב `delay_report(text, min_flights)` שמחזירה מילון עם `rejected` (מספר השורות שנפסלו) ו-`airlines`: רשימת `[name, median, n]` רק לחברות עם לפחות `min_flights` טיסות תקינות, מהחציון הגבוה לנמוך ובתיקו לפי שם.',
        checks: ['שורות לא תקינות נספרות', 'קבוצות קטנות מסוננות', 'מיון מהגבוה לנמוך, תיקו לפי שם'],
        hints: ['התחל מ-`clean` שבדוגמה.', 'מיון יורד לפי מספר ועולה לפי שם: `key=lambda r: (-r[1], r[0])`.'],
        solution: 'הסימן השלילי הופך רק את סדר החציון, ולכן השם עדיין ממוין מ-A ל-Z.',
        lab: {
          lang: 'python',
          starter: 'import csv, io, statistics\n\ndef delay_report(text, min_flights):\n    return {"rejected": 0, "airlines": []}',
          solution: 'import csv, io, statistics\n\ndef delay_report(text, min_flights):\n    groups, rejected = {}, 0\n    for row in csv.DictReader(io.StringIO(text)):\n        try:\n            groups.setdefault(row["airline"], []).append(int(row["delay"]))\n        except (ValueError, TypeError):\n            rejected += 1\n    airlines = [[name, statistics.median(d), len(d)] for name, d in groups.items() if d and len(d) >= min_flights]\n    airlines.sort(key=lambda r: (-r[1], r[0]))\n    return {"rejected": rejected, "airlines": airlines}',
          tests: [{ name: 'דוח מלא', expr: 'delay_report("airline,delay\\nBlue,10\\nBlue,30\\nRed,5\\nRed,oops\\nRed,7\\nGray,90", 2)', expect: { rejected: 1, airlines: [['Blue', 20, 2], ['Red', 6, 2]] } }, { name: 'תיקו לפי שם', expr: 'delay_report("airline,delay\\nZed,4\\nAce,4", 1)["airlines"]', expect: [['Ace', 4, 1], ['Zed', 4, 1]] }, { name: 'שורה קצרה נפסלת', expr: 'delay_report("airline,delay\\nBlue", 1)', expect: { rejected: 1, airlines: [] } }],
        },
        quiz: [
          ['למה לדווח על שורות שנפסלו?', ['כדי להאריך את הדוח', 'כי בלי זה לא יודעים שחסרים נתונים', 'Python דורשת זאת'], 1, 'פסילה שקטה מסתירה בעיית איכות.'],
          ['למה להוסיף שם למפתח המיון?', ['סדר קבוע גם בתיקו', 'המיון מהיר יותר', 'כדי לסנן כפילויות'], 0, 'כך הדוח ניתן לשחזור.'],
          ['איפה כדאי להמיר טיפוסים?', ['בכל חישוב מחדש', 'בהדפסת הדוח', 'בשלב הניקוי, פעם אחת'], 2, 'שאר השלבים מקבלים נתונים נקיים.'],
        ],
      }),
    ],
  },
];
