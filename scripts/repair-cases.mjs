// Typical learner bugs. Each must be repaired by the offline agent and confirmed by its tests.
const t = (name, expr, expect) => ({ name, expr, expect });
const people = `CREATE TABLE people(id INTEGER, name TEXT, city_id INTEGER, age INTEGER);
CREATE TABLE cities(id INTEGER, title TEXT);
INSERT INTO people VALUES (1,'Dana',1,30),(2,'Omer',NULL,41),(3,'Noa',2,25),(4,'Gil',1,30);
INSERT INTO cities VALUES (1,'Haifa'),(2,'Eilat');`;

export const repairCases = [
  { lang: 'javascript', title: 'off by one', code: 'function sum(list) {\n  let total = 0;\n  for (let i = 0; i <= list.length; i++) {\n    total += list[i];\n  }\n  return total;\n}', tests: [t('a', 'sum([1,2,3])', 6), t('b', 'sum([])', 0)] },
  { lang: 'javascript', title: 'missing return', code: 'function double(list) {\n  list.map((x) => x * 2);\n}', tests: [t('a', 'double([1,2])', [2, 4])] },
  { lang: 'javascript', title: 'early return in loop', code: 'function count(list, x) {\n  let n = 0;\n  for (const item of list) {\n    if (item === x) n++;\n    return n;\n  }\n}', tests: [t('a', 'count([1,2,1], 1)', 2), t('b', 'count([3], 1)', 0)] },
  { lang: 'javascript', title: 'infinite loop', code: 'function down(n) {\n  const out = [];\n  while (n > 0) {\n    out.push(n);\n    n++;\n  }\n  return out;\n}', tests: [t('a', 'down(3)', [3, 2, 1])] },
  { lang: 'javascript', title: 'text sort', code: 'const top = (list) => list.sort()[list.length - 1];', tests: [t('a', 'top([9, 10, 2])', 10)] },
  { lang: 'javascript', title: 'missing await', code: 'const get = async () => 5;\nasync function plus() {\n  const x = get();\n  return x + 1;\n}', tests: [t('a', 'await plus()', 6)] },
  { lang: 'javascript', title: 'unclosed brace', code: 'function f(x) {\n  if (x > 2) {\n    return "big";\n  }\n  return "small";\n', tests: [t('a', 'f(3)', 'big'), t('b', 'f(1)', 'small')] },
  { lang: 'javascript', title: 'typo and const', code: 'function add(list) {\n  const total = 0;\n  for (const x of list) total += x;\n  return totl;\n}', tests: [t('a', 'add([1,2])', 3)] },
  { lang: 'python', title: 'range end', code: 'def upto(n):\n    # סכום עד n\n    total = 0\n    for i in range(n):\n        total += i\n    return total', tests: [t('a', 'upto(4)', 10), t('b', 'upto(1)', 1)] },
  { lang: 'python', title: 'missing colon', code: 'def f(x)\n    return x + 1', tests: [t('a', 'f(1)', 2)] },
  { lang: 'python', title: 'JavaScript habits', code: 'def f(x):\n    if x > 1 && x < 5:\n        return true\n    return false', tests: [t('a', 'f(3)', true), t('b', 'f(9)', false)] },
  { lang: 'python', title: 'early return', code: 'def count(words):\n    out = {}\n    for w in words:\n        out[w] = out.get(w, 0) + 1\n        return out', tests: [t('a', 'count(["a","b","a"])', { a: 2, b: 1 })] },
  { lang: 'python', title: 'mutable default', code: 'def add(x, items=[]):\n    items.append(x)\n    return items', tests: [t('a', '[add(1), add(2)]', [[1], [2]])] },
  { lang: 'python', title: 'infinite loop', code: 'def digits(n):\n    c = 1\n    while n >= 10:\n        n = n * 10\n        c += 1\n    return c', tests: [t('a', 'digits(12345)', 5), t('b', 'digits(7)', 1)] },
  { lang: 'python', title: 'bare except hides an endless loop', code: 'def drain(items):\n    out = []\n    while items:\n        try:\n            out.append(items[0] * 2)\n            items = items[0:]\n        except:\n            pass\n    return out', tests: [t('a', 'drain([1, 2])', [2, 4])] },
  { lang: 'python', title: 'two bugs', code: 'def biggest(items):\n    best = items[1]\n    for x in items:\n        if x < best:\n            best = x\n    return best', tests: [t('a', 'biggest([4])', 4), t('b', 'biggest([1, 9, 3])', 9)] },
  { lang: 'sql', title: 'NULL comparison', setup: people, code: 'SELECT name FROM people WHERE city_id = NULL', tests: [{ name: 'a', expect: [['Omer']] }] },
  { lang: 'sql', title: 'inner join drops rows', setup: people, code: 'SELECT p.name, c.title FROM people p JOIN cities c ON c.id = p.city_id ORDER BY p.id', tests: [{ name: 'a', expect: [['Dana', 'Haifa'], ['Omer', null], ['Noa', 'Eilat'], ['Gil', 'Haifa']] }] },
  { lang: 'sql', title: 'column typo and direction', setup: people, code: 'SELECT nmae FROM people ORDER BY age LIMIT 1', tests: [{ name: 'a', expect: [['Omer']] }] },
  { lang: 'java', title: 'off by one', code: 'public class Main {\n  static int sum(int[] a) {\n    int total = 0;\n    for (int i = 0; i <= a.length; i++) {\n      total += a[i];\n    }\n    return total;\n  }\n}', tests: [t('a', 'sum(new int[]{1,2,3})', 6), t('b', 'sum(new int[0])', 0)] },
  { lang: 'java', title: 'missing semicolon', code: 'public class Main {\n  static int twice(int x) {\n    int y = x * 2\n    return y;\n  }\n}', tests: [t('a', 'twice(4)', 8)] },
  { lang: 'java', title: 'string identity', code: 'public class Main {\n  static boolean isAdmin(String role) {\n    return role == "admin";\n  }\n}', tests: [t('a', 'isAdmin(new StringBuilder("ad").append("min").toString())', true), t('b', 'isAdmin("user")', false)] },
  { lang: 'java', title: 'typo', code: 'public class Main {\n  static int count(List<String> words) {\n    int total = words.size();\n    return totl;\n  }\n}', tests: [t('a', 'count(List.of("a", "b"))', 2)] },
  { lang: 'java', title: 'infinite loop', code: 'public class Main {\n  static int down(int n) {\n    int steps = 0;\n    while (n > 0) {\n      n++;\n      steps++;\n    }\n    return steps;\n  }\n}', tests: [t('a', 'down(3)', 3)] },
  { lang: 'java', title: 'early return', code: 'public class Main {\n  static int max(int[] a) {\n    int best = a[0];\n    for (int x : a) {\n      if (x > best) best = x;\n      return best;\n    }\n  }\n}', tests: [t('a', 'max(new int[]{1, 9, 3})', 9)] },
];
