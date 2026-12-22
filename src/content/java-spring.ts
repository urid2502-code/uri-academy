import type { Module } from '../types';
import { workshop } from './workshop';

export const javaSpringModules: Module[] = [
  {
    id: 'java-spring', number: 5, stage: 3, icon: 'server', tone: 'emerald',
    title: 'Spring Boot לעבודה', short: 'Spring Boot', tagline: 'REST, מסד נתונים ובדיקות, כמו בשירות Java אמיתי.',
    why: 'רוב שירותי ה-Java בתעשייה רצים על Spring Boot. מי שמבין מה קורה מתחת לאנוטציות מתקן תקלות, ולא רק מעתיק.',
    outcomes: ['לקרוא Controller, Service ו-Repository', 'לאמת קלט ולהחזיר שגיאות ברורות', 'להבין Transaction ונעילה אופטימית', 'לכתוב בדיקת JUnit ולסקור קוד של סוכן'],
    lessons: [
      workshop({
        id: 'l1', title: 'Controller, ‏Service ואימות קלט', summary: 'מה עושות האנוטציות, ומה נשאר באחריותך.', minutes: 50, level: 'advanced',
        intro: 'במסעדה המלצר לוקח הזמנה, הטבח מבשל והמחסנאי מביא חומרים. אף אחד לא עושה הכול. ב-**Spring Boot** אלה `@RestController`, ‏`@Service` ו-`@Repository`, ו-Spring הוא המנהל שמחבר ביניהם.',
        steps: [
          ['Dependency Injection', 'Spring יוצר את האובייקטים ומעביר אותם בבנאי. כתוב שדות `final` ובנאי; כך אפשר לבדוק את המחלקה בלי Spring.'],
          ['Controller', '`@PostMapping` מחבר נתיב לפונקציה, ו-`@RequestBody` הופך JSON ל-Record. `@Valid` מפעיל את הכללים: `@NotBlank`, ‏`@Min`.'],
          ['שגיאות', '`@RestControllerAdvice` אחד הופך חריגות לתשובות: אימות ל-`400`, לא נמצא ל-`404`. לא מחזירים Stack Trace.'],
        ],
        tradeoff: 'שמור את הכללים העסקיים ב-Service וב-Records, לא ב-Controller. אותו כלל צריך לעבוד גם כשהקריאה מגיעה מתור.',
        sample: { lang: 'java', title: 'BookingController.java' },
        code: `
record CreateBooking(@NotBlank String city, @Min(1) int nights) {}

@RestController
@RequestMapping("/bookings")
class BookingController {
  private final BookingService service;

  BookingController(BookingService service) {
    this.service = service;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  Booking create(@Valid @RequestBody CreateBooking body) {
    return service.create(body.city(), body.nights());
  }
}`,
        notes: 'הקוד הזה דורש פרויקט Spring, ולכן הוא לקריאה. בתרגיל תכתוב בעצמך את מה ש-`@Valid` עושה מאחורי הקלעים, ב-Java רגילה שרצה בטלפון.',
        pitfalls: [
          ['שכחת `@Valid`', 'קלט ריק נשמר.', 'האנוטציות בתוך ה-Record לא הופעלו.', 'הוסף `@Valid` וכתוב בדיקה לקלט פגום.'],
          ['`@Autowired` על שדה', 'קשה לבדוק, והתלות נסתרת.', 'אין בנאי.', 'הזרקה דרך הבנאי.'],
        ],
        terms: [['Spring Boot', 'מסגרת לבניית שירותי Java עם הגדרות מוכנות.'], ['Dependency Injection', 'אובייקט מקבל את התלויות שלו מבחוץ.'], ['Bean', 'אובייקט ש-Spring יוצר ומנהל.'], ['Bean Validation', 'כללי אימות באנוטציות.']],
        exercise: 'כתוב `validate(city, nights)` שמחזירה מפה ממוינת של שדה להודעה, כמו תשובת `400`. ‏`city` ריק, רווחים או `null`: ‏`"must not be blank"`. ‏`city` ארוך מ-50: ‏`"too long"`. ‏`nights` קטן מ-1: ‏`"must be at least 1"`. קלט תקין מחזיר מפה ריקה.',
        checks: ['כל השגיאות יחד', 'null לא מפיל', 'גבול של 50'],
        hints: ['בדוק `city == null || city.isBlank()` בסדר הזה.', 'השתמש ב-`TreeMap` לסדר קבוע.', '`else if` לאורך, כדי שלא יידרס.'],
        solution: 'החזרת כל השגיאות בבת אחת היא מה שלקוח API מצפה לו. ב-Spring החריגה `MethodArgumentNotValidException` מכילה אותן.',
        lab: {
          lang: 'java',
          starter: `
public class Main {
  static Map<String, String> validate(String city, int nights) {
    Map<String, String> errors = new TreeMap<>();
    if (city.isEmpty()) {
      errors.put("city", "must not be blank");
    }
    return errors;
  }
}`,
          solution: `
public class Main {
  static Map<String, String> validate(String city, int nights) {
    Map<String, String> errors = new TreeMap<>();
    if (city == null || city.isBlank()) {
      errors.put("city", "must not be blank");
    } else if (city.length() > 50) {
      errors.put("city", "too long");
    }
    if (nights < 1) {
      errors.put("nights", "must be at least 1");
    }
    return errors;
  }
}`,
          tests: [{ name: 'תקין', expr: 'validate("Rome", 1)', expect: {} }, { name: 'שתי שגיאות', expr: 'validate("  ", 0)', expect: { city: 'must not be blank', nights: 'must be at least 1' } }, { name: 'null', expr: 'validate(null, 2)', expect: { city: 'must not be blank' } }, { name: 'גבול האורך', expr: 'List.of(validate("a".repeat(50), 1).size(), validate("a".repeat(51), 1).size())', expect: [0, 1] }],
        },
        quiz: [
          ['מה עושה `@Valid`?', ['שומר במסד', 'מפעיל את כללי האימות על הקלט', 'יוצר Bean'], 1, 'בלעדיו האנוטציות רק כתובות שם.'],
          ['איפה שמים כלל עסקי?', ['ב-Service או במודל', 'ב-Controller', 'ב-HTML'], 0, 'כך הוא פועל מכל נקודת כניסה.'],
          ['למה הזרקה בבנאי?', ['היא קצרה יותר', 'Java דורשת', 'קל לבדוק והתלות גלויה'], 2, 'אפשר ליצור את המחלקה עם `new` בבדיקה.'],
        ],
      }),
      workshop({
        id: 'l2', title: 'JPA, ‏Transactions ונעילה אופטימית', summary: 'שני אנשים ערכו אותה הזמנה. מי דרס את מי?', minutes: 50, level: 'advanced',
        intro: 'שני עובדים פתחו את אותו טופס. הראשון שמר, והשני שמר חמש דקות אחריו ומחק בלי לדעת את השינוי. **Optimistic Locking** רושם מספר גרסה על הטופס: אם הגרסה השתנתה מאז שפתחת, השמירה נדחית.',
        steps: [
          ['Entity ו-Repository', '`@Entity` ממפה מחלקה לטבלה, ו-`JpaRepository` נותן `findById` ו-`save`. JPA עוקב אחרי שינויים ושומר אותם בסוף ה-Transaction.'],
          ['`@Transactional`', 'כל הפונקציה מצליחה או מתבטלת. ביטול אוטומטי קורה על `RuntimeException`, לא על חריגה Checked. קריאה מתוך אותה מחלקה עוקפת את ה-Proxy, ואז אין Transaction.'],
          ['`@Version`', 'JPA מוסיף `WHERE id = ? AND version = ?`. אפס שורות עודכנו? נזרקת `OptimisticLockException`, והלקוח מקבל `409`.'],
        ],
        tradeoff: 'קשר עצל (`LAZY`) בתוך לולאה הוא N+1. השתמש ב-`JOIN FETCH` כשצריך את הנתונים, והדלק Log של SQL בפיתוח כדי לראות מה באמת רץ.',
        sample: { lang: 'java', title: 'BookingService.java' },
        code: `
@Entity
class Booking {
  @Id @GeneratedValue Long id;
  String city;
  @Version long version;
}

@Service
class BookingService {
  private final BookingRepository bookings;

  BookingService(BookingRepository bookings) {
    this.bookings = bookings;
  }

  @Transactional
  void move(long id, String city) {
    Booking booking = bookings.findById(id).orElseThrow();
    booking.city = city;
  }
}`,
        notes: 'אין `save` ב-`move`: ה-Entity מנוהל, והשינוי נכתב בסוף ה-Transaction. `@Version` מגן על עריכות מקבילות. קוד לקריאה; התרגיל מממש את אותו רעיון ב-Java רגילה.',
        pitfalls: [
          ['`@Transactional` על פונקציה פרטית', 'אין Rollback.', 'ה-Proxy לא יכול לעטוף אותה.', 'פונקציה ציבורית שנקראת ממחלקה אחרת.'],
          ['החזרת Entity כ-JSON', 'שדות פנימיים דולפים, או שגיאת Lazy.', 'המודל של המסד הפך ל-API.', 'החזר Record נפרד.'],
        ],
        terms: [['JPA', 'תקן Java למיפוי אובייקטים לטבלאות.'], ['Hibernate', 'המימוש הנפוץ של JPA.'], ['Optimistic Locking', 'דחיית שמירה אם הגרסה השתנתה.'], ['Proxy', 'עטיפה ש-Spring יוצר סביב המחלקה.']],
        exercise: 'השלם את `Store.save(id, city, version)`. אם ה-`id` חסר, זרוק `NoSuchElementException`. אם `version` שונה מהשמורה, זרוק `IllegalStateException`. אחרת שמור עם גרסה גדולה ב-1 והחזר את ה-`Booking` החדש.',
        checks: ['הגרסה עולה', 'שמירה ישנה נדחית', 'שמירה שנדחתה לא משנה דבר'],
        hints: ['`Booking current = rows.get(id);` ובדוק `null`.', 'השווה `current.version() != version`.', 'Record לא משתנה: צור `new Booking(id, city, version + 1)`.'],
        solution: 'במסד אמיתי ההשוואה והכתיבה קורות בפקודת `UPDATE` אחת. שתי פעולות נפרדות היו מחזירות את מרוץ התהליכים.',
        lab: {
          lang: 'java',
          starter: `
public class Main {
  record Booking(long id, String city, long version) {}

  static class Store {
    private final Map<Long, Booking> rows = new HashMap<>(Map.of(1L, new Booking(1, "Rome", 0)));

    Booking find(long id) {
      return rows.get(id);
    }

    Booking save(long id, String city, long version) {
      Booking next = new Booking(id, city, version);
      rows.put(id, next);
      return next;
    }
  }

  static String race() {
    Store store = new Store();
    long seenByBoth = store.find(1).version();
    store.save(1, "Paris", seenByBoth);
    String second = J.thrown(() -> store.save(1, "Oslo", seenByBoth));
    return second + " " + store.find(1).city();
  }
}`,
          solution: `
public class Main {
  record Booking(long id, String city, long version) {}

  static class Store {
    private final Map<Long, Booking> rows = new HashMap<>(Map.of(1L, new Booking(1, "Rome", 0)));

    Booking find(long id) {
      return rows.get(id);
    }

    Booking save(long id, String city, long version) {
      Booking current = rows.get(id);
      if (current == null) {
        throw new NoSuchElementException("booking");
      }
      if (current.version() != version) {
        throw new IllegalStateException("stale");
      }
      Booking next = new Booking(id, city, version + 1);
      rows.put(id, next);
      return next;
    }
  }

  static String race() {
    Store store = new Store();
    long seenByBoth = store.find(1).version();
    store.save(1, "Paris", seenByBoth);
    String second = J.thrown(() -> store.save(1, "Oslo", seenByBoth));
    return second + " " + store.find(1).city();
  }
}`,
          tests: [{ name: 'שמירה רגילה', expr: 'new Store().save(1, "Paris", 0)', expect: 'Booking[id=1, city=Paris, version=1]' }, { name: 'השני נדחה והראשון נשמר', expr: 'race()', expect: 'IllegalStateException Paris' }, { name: 'לא קיים', expr: 'J.thrown(() -> new Store().save(9, "X", 0))', expect: 'NoSuchElementException' }],
        },
        quiz: [
          ['מה מחזיר API כשהגרסה ישנה?', ['`409`', '`200`', '`401`'], 0, 'יש התנגשות עם המצב הנוכחי.'],
          ['על איזו חריגה `@Transactional` מבטל כברירת מחדל?', ['Checked', 'שום חריגה', '`RuntimeException`'], 2, 'ל-Checked צריך `rollbackFor`.'],
          ['איך מונעים N+1 ב-JPA?', ['מוסיפים `@Version`', '`JOIN FETCH` כשצריך את הקשר', 'מכבים Log'], 1, 'הכול מגיע בשאילתה אחת.'],
        ],
      }),
      workshop({
        id: 'l3', title: 'JUnit וסקירת קוד של סוכן', summary: 'שלושה באגי Java קלאסיים שמסתתרים מאחורי קוד נקי.', minutes: 50, level: 'advanced',
        intro: 'שני עותקים של אותו ספר הם שני חפצים עם אותו תוכן. ב-Java, ‏`==` שואל אם זה אותו חפץ, ו-`equals` שואל על התוכן. לפעמים `==` מצליח במקרה, ולכן הבאג עובר בדיקה קטנה ומתגלה אצל לקוח.',
        steps: [
          ['JUnit', '`@Test` מסמן בדיקה, `assertEquals(expected, actual)` משווה, ו-`assertThrows` בודק חריגה. `@ParameterizedTest` מריץ טבלת מקרים.'],
          ['Mock או אמיתי', '**Mockito** מחליף תלות חיצונית. למסד עדיף **Testcontainers**, שמריץ PostgreSQL אמיתי ב-Docker, כי Mock לא מגלה שאילתה שגויה.'],
          ['מה מחפשים בסקירה', '`==` על `String` או `Integer`, ‏`get` ממפה בלי טיפול ב-`null`, כסף ב-`double`, ושינוי אוסף שהגיע כפרמטר.'],
        ],
        tradeoff: 'בדיקת Service עם `new` רצה באלפיות שנייה. `@SpringBootTest` מעלה את כל המערכת, ולכן שמור אותה למעט מסלולים חשובים.',
        sample: { lang: 'java', title: 'FeeTest.java' },
        code: `
class FeeTest {
  @ParameterizedTest
  @CsvSource({"2, 0", "3, 150", "40, 1000"})
  void feeByLateDays(long days, long expected) {
    assertEquals(expected, Fee.forLateDays(days));
  }

  @Test
  void rejectsNegativeDays() {
    assertThrows(IllegalArgumentException.class, () -> Fee.forLateDays(-1));
  }
}`,
        notes: 'שלושה מקרים בטבלה: בתוך החסד, מיד אחריו ובתקרה. קוד לקריאה: JUnit דורש פרויקט במחשב. במעבדה כאן הבדיקות כבר כתובות ורצות עליך.',
        pitfalls: [
          ['`==` על `Integer`', 'עובד עד 127 ונשבר ב-128.', 'Java שומרת מראש אובייקטים קטנים.', '`equals`, או `int`.'],
          ['Mock לכל דבר', 'הבדיקות עוברות והשירות נופל.', 'נבדקו ההנחות ולא הקוד.', 'בדיקת אינטגרציה מול מסד אמיתי.'],
        ],
        terms: [['JUnit', 'ספריית הבדיקות הנפוצה ב-Java.'], ['Mockito', 'ספרייה ליצירת תחליפים לתלויות.'], ['Testcontainers', 'הרצת שירותים אמיתיים ב-Docker בזמן בדיקה.'], ['Integer Cache', 'אובייקטים מוכנים לערכים קטנים.']],
        exercise: 'סוכן כתב את `refund(orders, city)`: סכום באגורות של הזמנות מהעיר, כולל 10% עמלה שמנוכה מהסכום הכולל (חלוקה שלמה). תקן שלושה באגים: השוואת טקסט ב-`==`; עיר `null` בהזמנה מפילה או נספרת לא נכון; והעמלה מחושבת ב-`double` לכל הזמנה בנפרד ומאבדת אגורות. החזר `total - total / 10`.',
        checks: ['טקסט שנוצר בזמן ריצה', 'עיר חסרה', 'חישוב על הסכום הכולל'],
        hints: ['`city.equals(order.city())` בטוח גם כשהעיר בהזמנה היא `null`.', 'צבור `long total` בלבד.', 'חשב עמלה פעם אחת, בסוף.'],
        solution: 'הסדר `city.equals(order.city())` מטפל ב-`null` בלי תנאי נוסף. עיגול פעם אחת בסוף מונע טעות שגדלה עם מספר ההזמנות.',
        lab: {
          lang: 'java',
          starter: `
public class Main {
  record Order(String city, long cents) {}

  static long refund(List<Order> orders, String city) {
    long total = 0;
    for (Order order : orders) {
      if (order.city() == city) {
        total += (long) (order.cents() * 0.9);
      }
    }
    return total;
  }

  // טקסט חדש בזיכרון, כמו שמגיע ממסד או מ-JSON
  static String fresh(String text) {
    return new StringBuilder(text).toString();
  }
}`,
          solution: `
public class Main {
  record Order(String city, long cents) {}

  static long refund(List<Order> orders, String city) {
    long total = 0;
    for (Order order : orders) {
      if (city.equals(order.city())) {
        total += order.cents();
      }
    }
    return total - total / 10;
  }

  // טקסט חדש בזיכרון, כמו שמגיע ממסד או מ-JSON
  static String fresh(String text) {
    return new StringBuilder(text).toString();
  }
}`,
          tests: [{ name: 'טקסט מהמסד', expr: 'refund(List.of(new Order(fresh("Rome"), 1000), new Order("Oslo", 500)), "Rome")', expect: 900 }, { name: 'עיר חסרה', expr: 'refund(List.of(new Order(null, 700), new Order(fresh("Rome"), 100)), "Rome")', expect: 90 }, { name: 'אגורות לא נעלמות', expr: 'refund(List.of(new Order("Rome", 15), new Order("Rome", 15)), "Rome")', expect: 27 }],
        },
        quiz: [
          ['`Integer a = 1000, b = 1000`. מה `a == b`?', ['תמיד true', 'בדרך כלל false', 'שגיאת קומפילציה'], 1, 'אלה שני אובייקטים שונים.'],
          ['איך בודקים שאילתת SQL?', ['Mock ל-Repository', 'קריאה בעין', 'מול PostgreSQL אמיתי, למשל Testcontainers'], 2, 'רק המסד מוכיח שהיא עובדת.'],
          ['איך כותבים השוואה שלא נופלת על `null` בצד ימין?', ['`city.equals(x)` כש-`city` אינו null', '`x.equals(city)`', '`x == city`'], 0, '`equals` עם ארגומנט `null` מחזיר `false`.'],
        ],
      }),
    ],
  },
];
