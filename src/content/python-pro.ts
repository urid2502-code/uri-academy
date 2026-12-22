import type { Module } from '../types';
import { workshop } from './workshop';

const lesson = (w: Parameters<typeof workshop>[0]) => workshop({ sample: { lang: 'python', title: 'main.py' }, ...w });

export const pythonProModules: Module[] = [
  {
    id: 'py-pro', number: 4, stage: 3, icon: 'terminal', tone: 'amber',
    title: 'Python לעבודה: בדיקות, טיפוסים וסקירה', short: 'Python לצוות', tagline: 'קוד שאנשים אחרים יכולים לסמוך עליו ולשנות.',
    why: 'סקריפט שעבד אצלך הוא התחלה. בצוות מצפים לבדיקות, לטיפוסים ולאימות קלט, וגם שתזהה את הבאג בקוד שסוכן כתב.',
    outcomes: ['לכתוב בדיקה שתופסת באג', 'להשתמש ב-Type Hints', 'לאמת קלט חיצוני בגבול המערכת', 'למצוא מלכודות Python בקוד של אחר'],
    lessons: [
      lesson({
        id: 'l1', title: 'בדיקות שתופסות באגים', summary: 'בדיקה טובה עוברת על קוד נכון ונכשלת על קוד שבור.', minutes: 45, level: 'intermediate',
        intro: 'גלאי עשן שלא מצפצף אף פעם נראה מצוין, עד השריפה. כדי לדעת שהוא עובד, מדליקים גפרור. גם **Test** צריך להוכיח שהוא יודע להיכשל: מקלקלים את הקוד בכוונה ובודקים שהוא נתפס.',
        steps: [
          ['מבנה', 'Arrange, Act, Assert: מכינים, מפעילים, בודקים. ב-**pytest** כותבים `assert add(1, 2) == 3`; ב-`unittest` המובנה משתמשים ב-`self.assertEqual`.'],
          ['מקרים', 'מקרה רגיל, שני צדי הגבול, ריק, ושגיאה צפויה. ב-pytest טבלת מקרים נכתבת עם `@pytest.mark.parametrize`.'],
          ['תלויות', 'זמן, רשת ואקראיות מגיעים כפרמטר, וכך הבדיקה מהירה וקבועה. לפחות בדיקה אחת מריצים מול המסד האמיתי, כי תחליף לא מגלה שגיאת SQL.'],
        ],
        tradeoff: 'אחוז כיסוי אומר אילו שורות רצו, לא אם מישהו בדק את התוצאה. שינוי מכוון בקוד הוא מבחן טוב יותר לבדיקות.',
        code: `
import unittest

def shipping(total):
    return 0 if total >= 200 else 30

class ShippingTest(unittest.TestCase):
    def test_boundary(self):
        self.assertEqual(shipping(199), 30)
        self.assertEqual(shipping(200), 0)

suite = unittest.defaultTestLoader.loadTestsFromTestCase(ShippingTest)
result = unittest.TestResult()
suite.run(result)
print("ran", result.testsRun, "failures", len(result.failures))`,
        notes: 'הבדיקה נוגעת בשני צדי הגבול. החלף `>=` ב-`>` והרץ שוב: יופיע כישלון אחד. זו ההוכחה שהבדיקה שווה משהו.',
        pitfalls: [
          ['בדיקה שמעתיקה את הקוד', 'הבאג קיים בשניהם.', 'התוצאה הצפויה חושבה באותה נוסחה.', 'כתוב ערך שחישבת ביד.'],
          ['`datetime.now()` בתוך הפונקציה', 'הבדיקה נכשלת בחצות.', 'הזמן הוא תלות נסתרת.', 'קבל אותו כפרמטר.'],
        ],
        terms: [['pytest', 'ספריית הבדיקות הנפוצה ב-Python.'], ['Assertion', 'טענה שחייבת להתקיים.'], ['Mutation Testing', 'קלקול מכוון של קוד כדי לבדוק את הבדיקות.'], ['Fixture', 'הכנה משותפת לבדיקות.']],
        exercise: 'כתוב `suite(discount)` שמקבלת מימוש ומחזירה `True` רק אם הוא נכון. הכלל: מגיל 65 ומעלה, או מתחת ל-18, המחיר הוא חצי (`price / 2`); מחיר שלילי זורק `ValueError`. הבדיקות יריצו אותה על מימוש תקין ועל ארבעה שבורים.',
        checks: ['מאשר את התקין', 'בודק את שני הגבולות', 'בודק שגיאה'],
        hints: ['כתוב רשימה של `(age, price, expected)` עם הגילאים 17, 18, 64, 65.', 'לבדיקת שגיאה: `try`, קריאה עם מחיר שלילי, ואז `return False` אם לא נזרקה.', 'תפוס רק `ValueError`.'],
        solution: 'ארבעת הגילאים סביב הגבולות תופסים כל החלפה של `>=` ב-`>` או `<` ב-`<=`.',
        lab: {
          lang: 'python',
          starter: `
def suite(discount):
    return discount(70, 100) == 50

def good(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age >= 65 or age < 18 else price

def wrong_senior(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age > 65 or age < 18 else price

def wrong_child(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age >= 65 or age <= 18 else price

def no_child(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age >= 65 else price

def no_error(age, price):
    return price / 2 if age >= 65 or age < 18 else price`,
          solution: `
def suite(discount):
    cases = [(17, 100, 50), (18, 100, 100), (64, 100, 100), (65, 100, 50)]
    if any(discount(age, price) != expected for age, price, expected in cases):
        return False
    try:
        discount(30, -1)
    except ValueError:
        return True
    return False

def good(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age >= 65 or age < 18 else price

def wrong_senior(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age > 65 or age < 18 else price

def wrong_child(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age >= 65 or age <= 18 else price

def no_child(age, price):
    if price < 0:
        raise ValueError("price")
    return price / 2 if age >= 65 else price

def no_error(age, price):
    return price / 2 if age >= 65 or age < 18 else price`,
          tests: [{ name: 'מאשר מימוש תקין', expr: 'suite(good)', expect: true }, { name: 'תופס טעות בגיל 65', expr: 'suite(wrong_senior)', expect: false }, { name: 'תופס טעות בגיל 18', expr: 'suite(wrong_child)', expect: false }, { name: 'תופס כלל חסר', expr: 'suite(no_child)', expect: false }, { name: 'תופס שגיאה חסרה', expr: 'suite(no_error)', expect: false }],
        },
        quiz: [
          ['איך יודעים שבדיקה שווה משהו?', ['היא ארוכה', 'היא נכשלת כשמקלקלים את הקוד', 'הכיסוי הוא 100%'], 1, 'בדיקה שתמיד עוברת לא מגנה.'],
          ['הכלל הוא "מגיל 65". אילו גילאים בודקים?', ['64 ו-65', '70 בלבד', '30 ו-90'], 0, 'הטעויות נמצאות בגבול.'],
          ['פונקציה קוראת לשעה הנוכחית. מה עושים?', ['לא בודקים', 'מריצים רק בבוקר', 'מעבירים את הזמן כפרמטר'], 2, 'כך הבדיקה קבועה.'],
        ],
      }),
      lesson({
        id: 'l2', title: 'Type Hints ואימות קלט', summary: 'טיפוסים לקוד שלך, ואימות למה שמגיע מבחוץ.', minutes: 45, level: 'intermediate',
        intro: 'תווית על קופסה אומרת "ספרים", אבל לא מונעת ממישהו להכניס צלחות. **Type Hint** הוא תווית: הוא עוזר לעורך ולכלי בדיקה, ו-Python עצמה מתעלמת ממנו בזמן ריצה. לכן בכניסה לבית, כשמגיע משלוח מבחוץ, פותחים ובודקים.',
        steps: [
          ['כתיבה', '`def total(prices: list[float]) -> float`. ערך שיכול להיות חסר: `str | None`. למבנה קבוע השתמש ב-`dataclass` או ב-`TypedDict`.'],
          ['בדיקה', '**mypy** או **pyright** רצים ב-CI ומוצאים למשל שלא טיפלת ב-`None`.'],
          ['גבול', 'JSON, טופס ופלט של מודל שפה נבדקים בזמן ריצה. **Pydantic** היא הספרייה הנפוצה לכך. אחרי הגבול הקוד הפנימי סומך על הטיפוסים.'],
        ],
        tradeoff: 'אמת פעם אחת, בגבול. בדיקות חוזרות בכל פונקציה מסתירות את הלוגיקה.',
        code: `
def double(x: int) -> int:
    return x * 2

print(double("ab"))
print(isinstance(True, int))`,
        notes: 'השורה הראשונה מדפיסה `abab` בלי שגיאה: הטיפוס לא נאכף. השנייה מדפיסה `True`: ב-Python `bool` הוא סוג של `int`, ולכן אימות מספרים צריך לדחות אותו במפורש.',
        pitfalls: [
          ['`Any` בכל מקום', 'הבודק שותק והבאג עובר.', 'כיבו את הבדיקה.', 'השתמש ב-`object` או בטיפוס מדויק.'],
          ['סומכים על Type Hint מול JSON', 'טקסט במקום מספר נכנס למסד.', 'אין אכיפה בזמן ריצה.', 'אמת בגבול.'],
        ],
        terms: [['Type Hint', 'סימון טיפוס שכלים בודקים לפני ריצה.'], ['mypy', 'בודק טיפוסים סטטי ל-Python.'], ['Pydantic', 'ספרייה לאימות והמרה של קלט.'], ['Boundary', 'המקום שבו מידע חיצוני נכנס למערכת.']],
        exercise: 'כתוב `parse_booking(data)`, שמחזירה `Booking` תקין או זורקת `ValueError` עם שמות השדות השגויים, ממוינים ומופרדים בפסיק. `city`: טקסט לא ריק אחרי הסרת רווחים (נשמר בלי הרווחים). `nights`: מספר שלם מ-1 ומעלה, לא `bool`. `note`: טקסט או `None`, וחסר נחשב `None`.',
        checks: ['כל השגיאות יחד', 'True אינו מספר לילות', 'שדה חסר לא מפיל'],
        hints: ['השתמש ב-`data.get("city")`.', '`type(nights) is int` דוחה `bool`.', 'אסוף שמות ל-`errors`, ובסוף `raise ValueError(",".join(sorted(errors)))`.'],
        solution: 'איסוף כל השגיאות חוסך למשתמש תיקון אחת-אחת. בפרויקט אמיתי Pydantic כותבת את רוב הקוד הזה בשבילך.',
        lab: {
          lang: 'python',
          starter: `
from dataclasses import dataclass

@dataclass
class Booking:
    city: str
    nights: int
    note: str | None = None

def parse_booking(data: dict) -> Booking:
    return Booking(data["city"], data["nights"], data["note"])

def attempt(data):
    try:
        b = parse_booking(data)
        return [b.city, b.nights, b.note]
    except ValueError as error:
        return "error: " + str(error)`,
          solution: `
from dataclasses import dataclass

@dataclass
class Booking:
    city: str
    nights: int
    note: str | None = None

def parse_booking(data: dict) -> Booking:
    city, nights, note = data.get("city"), data.get("nights"), data.get("note")
    errors = []
    if not isinstance(city, str) or not city.strip():
        errors.append("city")
    if type(nights) is not int or nights < 1:
        errors.append("nights")
    if note is not None and not isinstance(note, str):
        errors.append("note")
    if errors:
        raise ValueError(",".join(sorted(errors)))
    return Booking(city.strip(), nights, note)

def attempt(data):
    try:
        b = parse_booking(data)
        return [b.city, b.nights, b.note]
    except ValueError as error:
        return "error: " + str(error)`,
          tests: [{ name: 'תקין', expr: 'attempt({"city": " Rome ", "nights": 3})', expect: ['Rome', 3, null] }, { name: 'כל השגיאות', expr: 'attempt({"city": " ", "nights": "3", "note": 5})', expect: 'error: city,nights,note' }, { name: 'bool אינו מספר', expr: 'attempt({"city": "Rome", "nights": True})', expect: 'error: nights' }, { name: 'שדות חסרים', expr: 'attempt({})', expect: 'error: city,nights' }],
        },
        quiz: [
          ['מה עושה Python עם Type Hint בזמן ריצה?', ['אוכפת וזורקת', 'ממירה את הערך', 'כמעט כלום, הוא לא נאכף'], 2, 'הכלים החיצוניים בודקים אותו.'],
          ['איפה מאמתים קלט?', ['בגבול, פעם אחת', 'בכל פונקציה', 'רק בדפדפן'], 0, 'אחרי הגבול סומכים על הטיפוסים.'],
          ['מה הטיפוס של ערך שיכול לחסור?', ['`str`', '`str | None`', '`Any`'], 1, 'כך הבודק מכריח אותך לטפל ב-`None`.'],
        ],
      }),
      lesson({
        id: 'l3', title: 'סקירה: מלכודות Python בקוד של סוכן', summary: 'הקוד נקי, הבדיקה עוברת, ויש בו שלושה באגים.', minutes: 45, level: 'advanced',
        intro: 'מחברת אחת שמסתובבת בין כל האורחים במלון תמלא בהזמנות של כולם. זה בדיוק מה שקורה עם `def add(item, cart=[])`: ברירת המחדל נוצרת פעם אחת ומשותפת לכל הקריאות. זו מלכודת שקוד שנוצר אוטומטית מעתיק לא פעם מדוגמאות ישנות.',
        steps: [
          ['ברירת מחדל משתנה', '`cart=[]` משותף. כתוב `cart=None` וצור רשימה בפנים.'],
          ['שינוי קלט', 'רשימה שמגיעה כפרמטר היא אותו אובייקט של הקורא. `sort()` משנה אותה; `sorted()` יוצרת חדשה.'],
          ['`except` רחב', '`except: pass` מעלים גם שגיאת הקלדה. תפוס רק את מה שאתה יודע לטפל בו, ורשום את השאר ב-Log.'],
        ],
        tradeoff: 'קרא קוד לפי שאלות: מה קורה בקריאה השנייה? מה קורה לקלט? מה קורה כשנכשלים? אחר כך כתוב בדיקה לכל תשובה שלא אהבת.',
        code: `
def add(item, cart=[]):
    cart.append(item)
    return cart

print(add("map"))
print(add("tent"))`,
        notes: 'השורה השנייה מדפיסה `[\'map\', \'tent\']`. הקריאה השנייה קיבלה את הסל של הראשונה. בדיקה שקוראת לפונקציה פעם אחת לא תגלה את זה.',
        pitfalls: [
          ['`except: pass`', 'נתונים חסרים בלי שום סימן.', 'השגיאה נבלעה.', 'תפוס סוג מסוים ורשום.'],
          ['השוואה ל-`None` עם `==`', 'התנהגות מוזרה עם אובייקטים מיוחדים.', '`==` ניתן לשינוי.', '`is None`.'],
        ],
        terms: [['Mutable Default', 'ברירת מחדל משתנה שמשותפת לכל הקריאות.'], ['Aliasing', 'שני שמות לאותו אובייקט.'], ['Bare Except', 'תפיסה של כל שגיאה בלי הבחנה.'], ['Side Effect', 'שינוי שקורה מחוץ לערך המוחזר.']],
        exercise: 'סוכן כתב את `top_scores(rows, limit, skipped=[])`: היא מקבלת שורות `"name:score"` ומחזירה `(top, skipped)`: זוגות `(name, score)` מהגבוה לנמוך, ורשימת השורות הפגומות. תקן שלושה באגים: `skipped` נשמר בין קריאות; הקלט `rows` משתנה; ו-`except` רחב מסתיר הכול. שורה פגומה היא כזו ש-`int` או הפיצול נכשלים בה (`ValueError`); כל שגיאה אחרת צריכה לצאת החוצה.',
        checks: ['קריאה שנייה מתחילה נקייה', 'הקלט לא משתנה', 'שגיאה לא צפויה לא נבלעת'],
        hints: ['צור `skipped = []` בתוך הפונקציה.', 'עבור עם `for row in rows` במקום `rows.pop()`.', '`except ValueError:` בלבד.'],
        solution: 'שלושת הבאגים לא נראים בקריאה אחת עם קלט תקין. לכן הבדיקות כאן קוראות פעמיים, בודקות את הקלט אחרי הקריאה ושולחות ערך מסוג לא צפוי.',
        lab: {
          lang: 'python',
          starter: `
def top_scores(rows, limit, skipped=[]):
    pairs = []
    while rows:
        row = rows.pop(0)
        try:
            name, score = row.split(":")
            pairs.append((name, int(score)))
        except:
            skipped.append(row)
    pairs.sort(key=lambda pair: -pair[1])
    return pairs[:limit], skipped

def twice():
    top_scores(["bad"], 1)
    return top_scores(["dana:5"], 1)

def keeps_input():
    rows = ["dana:5", "omer:9"]
    top_scores(rows, 1)
    return rows

def unexpected():
    try:
        return top_scores([None], 1)
    except AttributeError:
        return "raised"`,
          solution: `
def top_scores(rows, limit):
    pairs, skipped = [], []
    for row in rows:
        try:
            name, score = row.split(":")
            pairs.append((name, int(score)))
        except ValueError:
            skipped.append(row)
    pairs.sort(key=lambda pair: -pair[1])
    return pairs[:limit], skipped

def twice():
    top_scores(["bad"], 1)
    return top_scores(["dana:5"], 1)

def keeps_input():
    rows = ["dana:5", "omer:9"]
    top_scores(rows, 1)
    return rows

def unexpected():
    try:
        return top_scores([None], 1)
    except AttributeError:
        return "raised"`,
          tests: [{ name: 'מיון ושורות פגומות', expr: 'top_scores(["dana:5", "x", "omer:9", "noa:z"], 1)', expect: [[['omer', 9]], ['x', 'noa:z']] }, { name: 'קריאה שנייה נקייה', expr: 'twice()', expect: [[['dana', 5]], []] }, { name: 'הקלט לא משתנה', expr: 'keeps_input()', expect: ['dana:5', 'omer:9'] }, { name: 'שגיאה לא צפויה יוצאת', expr: 'unexpected()', expect: 'raised' }],
        },
        quiz: [
          ['מתי נוצרת הרשימה ב-`def f(x=[])`?', ['בכל קריאה', 'פעם אחת, כשמגדירים את הפונקציה', 'כשקוראים ל-append'], 1, 'לכן היא משותפת.'],
          ['מה ההבדל בין `sort` ל-`sorted`?', ['`sort` משנה את הרשימה עצמה', 'אין הבדל', '`sorted` איטית פי 10'], 0, '`sorted` מחזירה רשימה חדשה.'],
          ['מה הבעיה ב-`except: pass`?', ['היא איטית', 'היא לא חוקית', 'היא מסתירה גם באגים'], 2, 'תפוס רק שגיאה שאתה יודע לטפל בה.'],
        ],
      }),
    ],
  },
];
