import type { Lab } from '../lab/types';

const main = (body: string) => `public class Main {\n${body.replace(/^\n+|\s+$/g, '')}\n}`;
const java = (task: string, starter: string, solution: string, tests: Lab['tests'], hints: string[]): Lab => ({ lang: 'java', task, starter: main(starter), solution: main(solution), tests, hints });

/** Runnable exercises for the Java lessons. Java is compiled and run inside the browser. */
export const javaLabs: Record<string, Lab> = {
  'java-basics-l1': java(
    'השלם את `greeting(args)`: בלי פרמטרים, או כשהראשון ריק או רווחים בלבד, החזר `Hello, learner!`. אחרת ברך את השם אחרי הסרת רווחים מהקצוות.',
    `
  static String greeting(String[] args) {
    return "Hello, " + args[0] + "!";
  }

  public static void main(String[] args) {
    System.out.println(greeting(new String[] {"Ada"}));
  }`,
    `
  static String greeting(String[] args) {
    if (args.length == 0 || args[0].isBlank()) {
      return "Hello, learner!";
    }
    return "Hello, " + args[0].strip() + "!";
  }

  public static void main(String[] args) {
    System.out.println(greeting(new String[] {"Ada"}));
  }`,
    [{ name: 'שם', expr: 'greeting(new String[] {" Ada "})', expect: 'Hello, Ada!' }, { name: 'בלי פרמטרים', expr: 'greeting(new String[0])', expect: 'Hello, learner!' }, { name: 'רווחים', expr: 'greeting(new String[] {"  "})', expect: 'Hello, learner!' }],
    ['בדוק `args.length == 0` לפני הגישה ל-`args[0]`.', '`isBlank()` נכון גם לרווחים.'],
  ),
  'java-basics-l2': java(
    'כתוב `total(unitCents, quantity)` באגורות: מ-5000 ומעלה יש 10% הנחה, ומתחת ל-3000 (לפני הנחה) נוסף משלוח של 400. כמות קטנה מ-1 זורקת `IllegalArgumentException`.',
    `
  static long total(long unitCents, int quantity) {
    long subtotal = unitCents * quantity;
    return subtotal;
  }`,
    `
  static long total(long unitCents, int quantity) {
    if (quantity < 1) {
      throw new IllegalArgumentException("quantity");
    }
    long subtotal = unitCents * quantity;
    long discount = subtotal >= 5_000 ? subtotal / 10 : 0;
    long shipping = subtotal < 3_000 ? 400 : 0;
    return subtotal - discount + shipping;
  }`,
    [{ name: 'גבולות המשלוח', expr: 'new long[] {total(2_999, 1), total(3_000, 1)}', expect: [3399, 3000] }, { name: 'גבול ההנחה', expr: 'new long[] {total(4_999, 1), total(5_000, 1)}', expect: [4999, 4500] }, { name: 'כמות אפס', expr: 'J.thrown(() -> total(100, 0))', expect: 'IllegalArgumentException' }],
    ['`throw new IllegalArgumentException("quantity");`', 'חשב הנחה ומשלוח מה-`subtotal`, ורק בסוף חבר.'],
  ),
  'java-basics-l3': java(
    'כתוב `longestStreak(values, limit)`: אורך הרצף הארוך ביותר של ערכים **רצופים** שגדולים מ-`limit`.',
    `
  static int longestStreak(int[] values, int limit) {
    int count = 0;
    for (int value : values) {
      if (value > limit) {
        count++;
      }
    }
    return count;
  }`,
    `
  static int longestStreak(int[] values, int limit) {
    int best = 0;
    int current = 0;
    for (int value : values) {
      current = value > limit ? current + 1 : 0;
      best = Math.max(best, current);
    }
    return best;
  }`,
    [{ name: 'שני רצפים', expr: 'longestStreak(new int[] {5, 9, 9, 1, 9}, 4)', expect: 3 }, { name: 'הרצף בסוף', expr: 'longestStreak(new int[] {1, 9, 1, 9, 9}, 4)', expect: 2 }, { name: 'מערך ריק', expr: 'longestStreak(new int[0], 4)', expect: 0 }],
    ['שני משתנים: הרצף הנוכחי והטוב ביותר.', 'ערך שלא עובר את הסף מאפס את הנוכחי.'],
  ),
  'java-modeling-l1': java(
    'השלם את ה-Record `Money`. הבנאי דוחה סכום שלילי עם `IllegalArgumentException`, ו-`plus` מחזיר `Money` **חדש**. מטבעות שונים: `IllegalArgumentException`.',
    `
  record Money(long cents, String currency) {
    Money plus(Money other) {
      return this;
    }
  }`,
    `
  record Money(long cents, String currency) {
    Money {
      if (cents < 0) {
        throw new IllegalArgumentException("negative");
      }
    }

    Money plus(Money other) {
      if (!currency.equals(other.currency)) {
        throw new IllegalArgumentException("currency");
      }
      return new Money(cents + other.cents, currency);
    }
  }`,
    [{ name: 'חיבור', expr: 'new Money(150, "ILS").plus(new Money(50, "ILS"))', expect: 'Money[cents=200, currency=ILS]' }, { name: 'סכום שלילי', expr: 'J.thrown(() -> new Money(-1, "ILS"))', expect: 'IllegalArgumentException' }, { name: 'מטבע שונה', expr: 'J.thrown(() -> new Money(1, "ILS").plus(new Money(1, "USD")))', expect: 'IllegalArgumentException' }],
    ['בנאי קומפקטי נכתב `Money { … }` בלי סוגריים עגולים.', 'השווה טקסט עם `equals`, לא עם `==`.'],
  ),
  'java-modeling-l2': java(
    'כתוב `byLength(words)`: מפה מאורך המילה לרשימת המילים בלי כפילויות, לפי סדר ההופעה. המפתחות ממוינים מהקטן לגדול.',
    `
  static Map<Integer, List<String>> byLength(List<String> words) {
    Map<Integer, List<String>> groups = new HashMap<>();
    return groups;
  }`,
    `
  static Map<Integer, List<String>> byLength(List<String> words) {
    Map<Integer, List<String>> groups = new TreeMap<>();
    for (String word : words) {
      List<String> group = groups.computeIfAbsent(word.length(), key -> new ArrayList<>());
      if (!group.contains(word)) {
        group.add(word);
      }
    }
    return groups;
  }`,
    [{ name: 'קיבוץ וכפילויות', expr: 'byLength(List.of("sea", "map", "go", "sea"))', expect: { 2: ['go'], 3: ['sea', 'map'] } }, { name: 'סדר המפתחות', expr: 'new ArrayList<>(byLength(List.of("aaaaaaaaaaaaaaaaaaaa", "bbb", "c")).keySet())', expect: [1, 3, 20] }, { name: 'ריק', expr: 'byLength(List.of()).size()', expect: 0 }],
    ['`TreeMap` שומר מפתחות ממוינים.', '`computeIfAbsent` יוצר את הרשימה בפעם הראשונה.'],
  ),
  'java-modeling-l3': java(
    'הלוגיקה תלויה בממשק ולא במסד הנתונים. השלם את `Library.borrow(id)`: ספר לא קיים מחזיר `"missing"`, מושאל מחזיר `"taken"`, ופנוי נשמר כמושאל ומחזיר `"ok"`.',
    `
  interface Books {
    Boolean isTaken(String id);
    void setTaken(String id, boolean taken);
  }

  static class MemoryBooks implements Books {
    private final Map<String, Boolean> taken = new HashMap<>(Map.of("b1", false, "b2", true));
    public Boolean isTaken(String id) { return taken.get(id); }
    public void setTaken(String id, boolean value) { taken.put(id, value); }
  }

  static class Library {
    private final Books books;
    Library(Books books) { this.books = books; }

    String borrow(String id) {
      return "ok";
    }
  }`,
    `
  interface Books {
    Boolean isTaken(String id);
    void setTaken(String id, boolean taken);
  }

  static class MemoryBooks implements Books {
    private final Map<String, Boolean> taken = new HashMap<>(Map.of("b1", false, "b2", true));
    public Boolean isTaken(String id) { return taken.get(id); }
    public void setTaken(String id, boolean value) { taken.put(id, value); }
  }

  static class Library {
    private final Books books;
    Library(Books books) { this.books = books; }

    String borrow(String id) {
      Boolean taken = books.isTaken(id);
      if (taken == null) {
        return "missing";
      }
      if (taken) {
        return "taken";
      }
      books.setTaken(id, true);
      return "ok";
    }
  }`,
    [{ name: 'פנוי', expr: 'new Library(new MemoryBooks()).borrow("b1")', expect: 'ok' }, { name: 'מושאל', expr: 'new Library(new MemoryBooks()).borrow("b2")', expect: 'taken' }, { name: 'לא קיים', expr: 'new Library(new MemoryBooks()).borrow("zz")', expect: 'missing' }, { name: 'ההשאלה נשמרת', expr: 'Stream.of(new Library(new MemoryBooks())).map(l -> l.borrow("b1") + l.borrow("b1")).toList()', expect: ['oktaken'] }],
    ['`Boolean` יכול להיות `null`. בדוק את זה ראשון.', 'קרא ל-`books.setTaken(id, true)` לפני החזרת `ok`.'],
  ),
  'java-quality-l1': java(
    'כתוב `parseLines(lines)`: כל שורה היא `name,quantity`. החזר מפה של השורות התקינות לפי הסדר. שורה בלי שני חלקים, או עם כמות שאינה מספר, מדולגת. אל תתפוס `Exception` כללי.',
    `
  static Map<String, Integer> parseLines(List<String> lines) {
    Map<String, Integer> result = new LinkedHashMap<>();
    for (String line : lines) {
      String[] parts = line.split(",");
      result.put(parts[0], Integer.parseInt(parts[1]));
    }
    return result;
  }`,
    `
  static Map<String, Integer> parseLines(List<String> lines) {
    Map<String, Integer> result = new LinkedHashMap<>();
    for (String line : lines) {
      String[] parts = line.split(",");
      if (parts.length != 2) {
        continue;
      }
      try {
        result.put(parts[0].strip(), Integer.parseInt(parts[1].strip()));
      } catch (NumberFormatException e) {
        System.err.println("skipped: " + line);
      }
    }
    return result;
  }`,
    [{ name: 'תקין', expr: 'parseLines(List.of("tent, 2", "map,1"))', expect: { tent: 2, map: 1 } }, { name: 'שורות פגומות', expr: 'parseLines(List.of("tent", "map,x", "rope,3"))', expect: { rope: 3 } }],
    ['בדוק `parts.length` לפני `parts[1]`.', '`catch (NumberFormatException e)` תופס רק את הכישלון הצפוי.', '`strip()` מסיר רווחים מהקצוות.'],
  ),
  'java-quality-l2': java(
    'כתוב עם Streams את `topCities(orders, limit)`: שמות הערים לפי סך ההזמנות מהגבוה לנמוך, ובשוויון לפי האלף-בית. החזר עד `limit` ערים.',
    `
  record Order(String city, long cents) {}

  static List<String> topCities(List<Order> orders, int limit) {
    return orders.stream().map(Order::city).limit(limit).toList();
  }

  static final List<Order> ORDERS = List.of(new Order("Haifa", 50), new Order("Eilat", 70), new Order("Haifa", 40), new Order("Acre", 70));`,
    `
  record Order(String city, long cents) {}

  static List<String> topCities(List<Order> orders, int limit) {
    Map<String, Long> totals = orders.stream()
        .collect(Collectors.groupingBy(Order::city, Collectors.summingLong(Order::cents)));
    return totals.entrySet().stream()
        .sorted(Map.Entry.<String, Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
        .limit(limit)
        .map(Map.Entry::getKey)
        .toList();
  }

  static final List<Order> ORDERS = List.of(new Order("Haifa", 50), new Order("Eilat", 70), new Order("Haifa", 40), new Order("Acre", 70));`,
    [{ name: 'סכום לפי עיר', expr: 'topCities(ORDERS, 1)', expect: ['Haifa'] }, { name: 'שוויון לפי אלף-בית', expr: 'topCities(ORDERS, 9)', expect: ['Haifa', 'Acre', 'Eilat'] }, { name: 'ריק', expr: 'topCities(List.of(), 3)', expect: [] }],
    ['`Collectors.groupingBy(Order::city, Collectors.summingLong(Order::cents))`.', 'מיין את `entrySet()` לפי ערך, הפוך, ואז לפי מפתח.'],
  ),
  'java-quality-l3': java(
    'קוד שקורא ל-`LocalDate.now()` קשה לבדיקה, ולכן התאריך מגיע כפרמטר. כתוב `fee(due, today)`: אין קנס עד 2 ימי חסד כולל. אחריהם 50 אגורות לכל יום איחור **מהיום הראשון**, ועד 1000.',
    `
  static long fee(LocalDate due, LocalDate today) {
    return today.isAfter(due) ? 50 : 0;
  }`,
    `
  static long fee(LocalDate due, LocalDate today) {
    long late = today.toEpochDay() - due.toEpochDay();
    if (late <= 2) {
      return 0;
    }
    return Math.min(1_000, late * 50);
  }`,
    [{ name: 'גבול ימי החסד', expr: 'new long[] {fee(LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 12)), fee(LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 13))}', expect: [0, 150] }, { name: 'מעבר חודש', expr: 'fee(LocalDate.of(2026, 1, 30), LocalDate.of(2026, 2, 4))', expect: 250 }, { name: 'תקרה', expr: 'fee(LocalDate.of(2025, 1, 1), LocalDate.of(2026, 1, 1))', expect: 1000 }, { name: 'החזרה מוקדמת', expr: 'fee(LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 1))', expect: 0 }],
    ['`toEpochDay()` הופך תאריך למספר ימים.', 'חישוב לפי `getDayOfMonth` נשבר במעבר חודש.'],
  ),
  'java-backend-l1': java(
    'שני לקוחות יכולים לקנות את הכרטיס האחרון. כתוב `reserve(stock, id)` אטומי עם `computeIfPresent`: אם נשאר מלאי, הורד אחד והחזר `true`. אחרת החזר `false` בלי לרדת מתחת לאפס.',
    `
  static boolean reserve(Map<String, Integer> stock, String id) {
    stock.put(id, stock.get(id) - 1);
    return true;
  }

  static String demo(int left, int buyers) {
    Map<String, Integer> stock = new HashMap<>(Map.of("a", left));
    int sold = 0;
    for (int i = 0; i < buyers; i++) {
      if (reserve(stock, "a")) {
        sold++;
      }
    }
    return sold + " sold, " + stock.get("a") + " left";
  }`,
    `
  static boolean reserve(Map<String, Integer> stock, String id) {
    boolean[] reserved = {false};
    stock.computeIfPresent(id, (key, left) -> {
      if (left > 0) {
        reserved[0] = true;
        return left - 1;
      }
      return left;
    });
    return reserved[0];
  }

  static String demo(int left, int buyers) {
    Map<String, Integer> stock = new HashMap<>(Map.of("a", left));
    int sold = 0;
    for (int i = 0; i < buyers; i++) {
      if (reserve(stock, "a")) {
        sold++;
      }
    }
    return sold + " sold, " + stock.get("a") + " left";
  }`,
    [{ name: 'יותר קונים ממלאי', expr: 'demo(2, 5)', expect: '2 sold, 0 left' }, { name: 'מספיק לכולם', expr: 'demo(5, 2)', expect: '2 sold, 3 left' }, { name: 'מוצר לא קיים', expr: 'reserve(new HashMap<>(), "zz")', expect: false }],
    ['ב-`ConcurrentHashMap`, כל מה שבתוך `computeIfPresent` קורה כפעולה אחת.', 'Lambda לא יכולה לשנות משתנה מקומי, אבל יכולה לשנות תא במערך `boolean[]`.'],
  ),
  'java-backend-l2': java(
    'כתוב `handle(method, path)`, נתב HTTP קטן שמחזיר `"<status> <body>"`. `GET /health`: `200 ok`. `GET /books/{id}` עם מספר: `200 book <id>`, ועם מזהה לא מספרי: `400 bad id`. נתיב מוכר עם Method אחר: `405 method`. כל השאר: `404 not found`.',
    `
  static String handle(String method, String path) {
    if (path.equals("/health")) {
      return "200 ok";
    }
    return "404 not found";
  }`,
    `
  static String handle(String method, String path) {
    boolean health = path.equals("/health");
    boolean book = path.startsWith("/books/");
    if (!health && !book) {
      return "404 not found";
    }
    if (!method.equals("GET")) {
      return "405 method";
    }
    if (health) {
      return "200 ok";
    }
    String id = path.substring("/books/".length());
    return id.matches("[0-9]+") ? "200 book " + id : "400 bad id";
  }`,
    [{ name: 'בריאות', expr: 'handle("GET", "/health")', expect: '200 ok' }, { name: 'ספר', expr: 'handle("GET", "/books/42")', expect: '200 book 42' }, { name: 'מזהה פגום', expr: 'handle("GET", "/books/x1")', expect: '400 bad id' }, { name: 'Method שגוי', expr: 'handle("POST", "/health")', expect: '405 method' }, { name: 'לא קיים', expr: 'handle("POST", "/users")', expect: '404 not found' }],
    ['קודם זהה את הנתיב, אחר כך את ה-Method.', '`id.matches("[0-9]+")` בודק ספרות בלבד.'],
  ),
  'java-backend-l3': java(
    'השלם את `Loans.borrow(user, book, today)`: ספר מושאל מחזיר `"taken"`; משתמש עם 3 השאלות מחזיר `"limit"`; אחרת ההשאלה נשמרת ומוחזר תאריך ההחזרה, 14 יום קדימה. `giveBack(book)` משחרר את הספר.',
    `
  static class Loans {
    private final Map<String, String> holder = new HashMap<>();

    String borrow(String user, String book, LocalDate today) {
      holder.put(book, user);
      return today.toString();
    }

    void giveBack(String book) {
    }
  }

  static List<String> scenario(String... steps) {
    Loans loans = new Loans();
    List<String> log = new ArrayList<>();
    for (String step : steps) {
      String[] p = step.split(" ");
      if (p[0].equals("back")) loans.giveBack(p[1]);
      else log.add(loans.borrow(p[0], p[1], LocalDate.of(2026, 1, 25)));
    }
    return log;
  }`,
    `
  static class Loans {
    private final Map<String, String> holder = new HashMap<>();

    String borrow(String user, String book, LocalDate today) {
      if (holder.containsKey(book)) {
        return "taken";
      }
      long active = holder.values().stream().filter(user::equals).count();
      if (active >= 3) {
        return "limit";
      }
      holder.put(book, user);
      return today.plusDays(14).toString();
    }

    void giveBack(String book) {
      holder.remove(book);
    }
  }

  static List<String> scenario(String... steps) {
    Loans loans = new Loans();
    List<String> log = new ArrayList<>();
    for (String step : steps) {
      String[] p = step.split(" ");
      if (p[0].equals("back")) loans.giveBack(p[1]);
      else log.add(loans.borrow(p[0], p[1], LocalDate.of(2026, 1, 25)));
    }
    return log;
  }`,
    [{ name: 'השאלה וספר תפוס', expr: 'scenario("dana b1", "omer b1")', expect: ['2026-02-08', 'taken'] }, { name: 'מכסה', expr: 'scenario("dana b1", "dana b2", "dana b3", "dana b4").get(3)', expect: 'limit' }, { name: 'החזרה משחררת', expr: 'scenario("dana b1", "back b1", "omer b1").get(1)', expect: '2026-02-08' }],
    ['`holder` ממפה ספר למשתמש.', 'ספור כמה ערכים במפה שווים ל-`user`.', '`giveBack` הוא `holder.remove(book)`.'],
  ),
};
