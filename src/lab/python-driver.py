# Runs inside Pyodide. Every entry point takes and returns JSON text.
import ast, builtins, contextlib, io, json, sys, time, traceback

FILE = "<academy>"


class StepLimit(BaseException):
    """BaseException, so a learner's `except Exception` cannot swallow it."""


def _plain(value):
    if value is None or isinstance(value, (bool, int, str)):
        return value
    if isinstance(value, float):
        return value if value == value and abs(value) != float("inf") else f"<<{value}>>"
    if isinstance(value, (list, tuple)):
        return [_plain(item) for item in value]
    if isinstance(value, (set, frozenset)):
        return sorted((_plain(item) for item in value), key=repr)
    if isinstance(value, dict):
        return {str(key): _plain(item) for key, item in value.items()}
    return f"<<{value!r}>>"


def _compile(source):
    """A bare `except:` would swallow StepLimit, and Python stops tracing after it, so every try lets it through first."""
    tree = ast.parse(source, FILE)
    for node in ast.walk(tree):
        if isinstance(node, ast.Try) and node.handlers:
            guard = ast.ExceptHandler(type=ast.Name("__StepLimit__", ast.Load()), name=None, body=[ast.Raise()])
            node.handlers.insert(0, ast.fix_missing_locations(ast.copy_location(guard, node.handlers[0])))
    return compile(tree, FILE, "exec")


def _limited(limit, seconds, work):
    steps = 0
    deadline = time.monotonic() + seconds

    def trace(frame, event, arg):
        nonlocal steps
        if frame.f_code.co_filename != FILE:
            return None
        steps += 1
        # One step can be slow by itself (huge integers), so time is checked as well.
        if steps > limit or (steps % 128 == 0 and time.monotonic() > deadline):
            raise StepLimit("יותר מדי צעדים: כנראה לולאה אינסופית")
        return trace

    sys.settrace(trace)
    try:
        return work()
    finally:
        sys.settrace(None)


def _error(exc):
    line = getattr(exc, "lineno", None) if isinstance(exc, SyntaxError) else None
    if line is None:
        for frame in traceback.extract_tb(exc.__traceback__):
            if frame.filename == FILE:
                line = frame.lineno
    message = exc.msg if isinstance(exc, SyntaxError) else str(exc)
    return {"kind": type(exc).__name__, "message": message, "line": line}


def _no_input(prompt=""):
    raise RuntimeError("input() לא זמין כאן; העבר ערכים כארגומנטים לפונקציה")


def _fresh(code):
    space = {"__name__": "__main__", "input": _no_input, "__StepLimit__": StepLimit}
    exec(code, space)
    return space


def run(payload):
    data = json.loads(payload)
    tests, limit = data["tests"], data["limit"]
    seconds = 0.25 if data["quick"] else 4
    failed = lambda error: [
        {"name": t["name"], "passed": False, "value": None, "error": f"{error['kind']}: {error['message']}"} for t in tests
    ]
    try:
        code = _compile(data["code"])
    except (SyntaxError, ValueError) as exc:
        error = _error(exc)
        return json.dumps({"error": error, "output": "", "tests": failed(error)})

    out = io.StringIO()
    if not data["quick"] or not tests:
        try:
            with contextlib.redirect_stdout(out):
                _limited(limit, seconds, lambda: _fresh(code))
        except BaseException as exc:
            error = _error(exc)
            return json.dumps({"error": error, "output": out.getvalue()[:20000], "tests": failed(error)})

    results = []
    for test in tests:
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                value = _limited(limit, seconds, lambda: eval(compile(test["expr"], "<test>", "eval"), _fresh(code)))
                plain = _plain(value)
            results.append({"name": test["name"], "value": plain, "shown": repr(value)[:400], "error": None})
        except BaseException as exc:
            error = _error(exc)
            results.append({"name": test["name"], "value": None, "error": f"{error['kind']}: {error['message']}", "line": error["line"]})
    return json.dumps({"error": None, "output": out.getvalue()[:20000], "tests": results})


# `**` is never proposed: repeated powers can build a number so large that one step never returns.
FLIPS = {
    ast.Lt: ("<", ["<=", ">", ">="]), ast.LtE: ("<=", ["<", ">=", ">"]), ast.Gt: (">", [">=", "<", "<="]), ast.GtE: (">=", [">", "<=", "<"]),
    ast.Eq: ("==", ["!="]), ast.NotEq: ("!=", ["=="]), ast.In: ("in", ["not in"]), ast.NotIn: ("not in", ["in"]),
    ast.Is: ("is", ["==", "is not"]), ast.IsNot: ("is not", ["!=", "is"]),
    ast.Add: ("+", ["-", "*"]), ast.Sub: ("-", ["+"]), ast.Mult: ("*", ["//", "+", "/"]), ast.Div: ("/", ["//", "*"]),
    ast.FloorDiv: ("//", ["/", "%"]), ast.Mod: ("%", ["//"]), ast.Pow: ("**", ["*"]),
}
SWAPS = {
    "max": ["min"], "min": ["max"], "append": ["extend"], "extend": ["append"], "sum": ["len"], "any": ["all"], "all": ["any"],
    "keys": ["values", "items"], "values": ["keys", "items"], "items": ["keys", "values"], "pop": ["popleft"], "popleft": ["pop"],
    "heappush": ["heappushpop"], "lower": ["upper"], "upper": ["lower"], "startswith": ["endswith"], "endswith": ["startswith"],
}


def edits(code):
    """Candidate edits as {start, end, text, why, rank}; offsets are code-point indexes."""
    tree = ast.parse(code)
    lines = code.splitlines(keepends=True)
    starts = [0]
    for line in lines:
        starts.append(starts[-1] + len(line))

    def offset(line, col):
        # ast columns are UTF-8 byte offsets, which differ from characters on Hebrew lines.
        return starts[line - 1] + len(lines[line - 1].encode()[:col].decode(errors="ignore")) if line <= len(lines) else len(code)

    begin = lambda n: offset(n.lineno, n.col_offset)
    finish = lambda n: offset(n.end_lineno, n.end_col_offset)
    src = lambda n: code[begin(n):finish(n)]
    found = []

    def add(rank, start, end, text, why):
        found.append({"rank": rank, "start": start, "end": end, "text": text, "why": why})

    def swap(rank, node, text, why):
        add(rank, begin(node), finish(node), text, why)

    def operator(left, right, op, rank):
        if type(op) not in FLIPS:
            return
        old, new = FLIPS[type(op)]
        at = code.find(old, finish(left), begin(right))
        if at < 0:
            return
        for text in new:
            add(rank, at, at + len(old), text, f"האופרטור צריך להיות `{text}` ולא `{old}`")

    names = sorted({n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and not hasattr(builtins, n.id)}
                   | {n.arg for n in ast.walk(tree) if isinstance(n, ast.arg)})[:12]

    for node in ast.walk(tree):
        if isinstance(node, ast.Compare):
            left = node.left
            for op, right in zip(node.ops, node.comparators):
                operator(left, right, op, 0)
                if isinstance(op, (ast.Lt, ast.LtE, ast.Gt, ast.GtE)):
                    for delta in (" - 1", " + 1"):
                        add(1, finish(right), finish(right), delta, f"גבול ההשוואה זז באחד: `{src(right)}{delta}`")
                left = right
        elif isinstance(node, ast.BinOp):
            operator(node.left, node.right, node.op, 1)
            if isinstance(node.op, (ast.Sub, ast.Div, ast.FloorDiv)):
                old = FLIPS[type(node.op)][0]
                swap(1, node, f"{src(node.right)} {old} {src(node.left)}", "סדר האיברים בחישוב הפוך")
        elif isinstance(node, ast.BoolOp):
            old, new = ("and", "or") if isinstance(node.op, ast.And) else ("or", "and")
            for a, b in zip(node.values, node.values[1:]):
                at = code.find(old, finish(a), begin(b))
                if at >= 0:
                    add(0, at, at + len(old), new, f"צריך `{new}` במקום `{old}`")
            for value in node.values:
                swap(2, node, src(value), "חלק מהתנאי מיותר")
        elif isinstance(node, ast.Constant):
            if isinstance(node.value, bool):
                swap(0, node, str(not node.value), f"הערך הבוליאני הפוך: צריך `{not node.value}`")
            elif isinstance(node.value, int):
                for value in dict.fromkeys((node.value + 1, node.value - 1, 0, 1)):
                    if value != node.value:
                        swap(1, node, str(value), f"המספר {node.value} צריך להיות {value}")
                if node.value == 0:
                    for value in ('float("inf")', 'float("-inf")'):
                        swap(2, node, value, f"ערך ההתחלה צריך להיות `{value}`, כדי שכל ערך אמיתי יחליף אותו")
        elif isinstance(node, ast.AugAssign):
            for old, new in (("+=", ["-=", "=", "*="]), ("-=", ["+=", "="]), ("*=", ["+=", "="])):
                at = code.find(old, finish(node.target), begin(node.value))
                if at >= 0:
                    for text in new:
                        add(1, at, at + 2, text, f"ההשמה צריכה להיות `{text}` ולא `{old}`")
        elif isinstance(node, ast.Assign) and len(node.targets) == 1:
            at = code.find("=", finish(node.targets[0]), begin(node.value))
            for text in ("+=", "-="):
                add(1, at, at + 1, text, f"צריך לצבור ערך עם `{text}` ולא לדרוס אותו עם `=`")
        elif isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
            swap(1, node, src(node.operand), "`not` הופך את התנאי")
        elif isinstance(node, (ast.If, ast.While)):
            swap(1, node.test, f"not ({src(node.test)})", "התנאי הפוך")
        elif isinstance(node, ast.Call):
            name = node.func.attr if isinstance(node.func, ast.Attribute) else getattr(node.func, "id", "")
            for text in SWAPS.get(name, []):
                at = finish(node.func) - len(name)
                add(1, at, at + len(name), text, f"הפעולה המתאימה כאן היא `{text}` ולא `{name}`")
            if name == "range" and node.args:
                stop = node.args[0] if len(node.args) == 1 else node.args[1]
                shift = stop if isinstance(stop, ast.BinOp) and isinstance(stop.op, (ast.Add, ast.Sub)) and isinstance(stop.right, ast.Constant) and stop.right.value == 1 else None
                if shift:
                    add(0, finish(shift.left), finish(shift), "", f"`range` לא כולל את הסוף; הגבול צריך להיות `{src(shift.left)}`")
                for delta in (" + 1", " - 1"):
                    # "n - 1 + 1" is what removing the "- 1" already does.
                    if shift and isinstance(shift.op, ast.Sub) == (delta == " + 1"):
                        continue
                    add(0, finish(stop), finish(stop), delta, f"`range` לא כולל את הסוף; הגבול צריך להיות `{src(stop)}{delta}`")
                if len(node.args) == 1:
                    add(1, begin(stop), begin(stop), "1, ", "הטווח צריך להתחיל מ-1")
            if name in ("sorted", "sort") and not any(k.arg == "reverse" for k in node.keywords):
                add(1, finish(node) - 1, finish(node) - 1, ", reverse=True" if node.args or node.keywords else "reverse=True", "המיון צריך להיות מהגדול לקטן")
            if len(node.args) == 2 and not node.keywords:
                a, b = node.args
                add(2, begin(a), finish(b), f"{src(b)}, {src(a)}", "סדר הארגומנטים הפוך")
        elif isinstance(node, ast.Subscript) and not isinstance(node.slice, (ast.Slice, ast.Tuple)):
            for delta in (" - 1", " + 1"):
                add(1, finish(node.slice), finish(node.slice), delta, f"האינדקס זז באחד: `{src(node.slice)}{delta}`")
        elif isinstance(node, ast.Return) and node.value is not None:
            for delta in (" + 1", " - 1"):
                add(2, finish(node.value), finish(node.value), delta, "הערך המוחזר זז באחד")
        elif isinstance(node, ast.Break):
            swap(1, node, "continue", "`break` יוצא מהלולאה; כאן צריך רק לדלג עם `continue`")
        elif isinstance(node, ast.Continue):
            swap(1, node, "break", "כאן צריך לעצור את הלולאה עם `break`")
        elif isinstance(node, ast.Expr) and not isinstance(node.value, ast.Constant):
            add(1, begin(node), begin(node), "return ", "חסר `return`: הערך מחושב אבל לא מוחזר")
            swap(2, node, "pass", "השורה הזו מיותרת")
        elif isinstance(node, ast.Name) and node.id in names:
            for name in names:
                if name != node.id:
                    swap(2, node, name, f"כאן צריך את `{name}` ולא את `{node.id}`")

        if isinstance(node, ast.FunctionDef):
            for index, default in enumerate(node.args.defaults):
                arg = node.args.args[len(node.args.args) - len(node.args.defaults) + index]
                if isinstance(default, (ast.List, ast.Dict)) and not node.body[0].lineno == node.lineno:
                    first = node.body[0]
                    indent = " " * first.col_offset
                    text = code[begin(node):begin(default)] + "None" + code[finish(default):begin(first)]
                    text += f"if {arg.arg} is None:\n{indent}    {arg.arg} = {src(default)}\n{indent}"
                    add(0, begin(node), begin(first), text, f"ערך ברירת מחדל משתנה ({src(default)}) נוצר פעם אחת ומשותף לכל הקריאות; משתמשים ב-`None`")
            if not any(isinstance(n, ast.Return) and n.value for n in ast.walk(node)):
                indent = " " * node.body[0].col_offset
                for name in dict.fromkeys(t.id for s in node.body if isinstance(s, (ast.Assign, ast.AnnAssign)) for t in (s.targets if isinstance(s, ast.Assign) else [s.target]) if isinstance(t, ast.Name)):
                    add(0, finish(node), finish(node), f"\n{indent}return {name}", f"הפונקציה לא מחזירה ערך; חסר `return {name}`")
            for loop in (n for n in node.body if isinstance(n, (ast.For, ast.While))):
                last = loop.body[-1]
                if isinstance(last, ast.Return) and len(loop.body) > 1:
                    # Same line, dedented: it now runs after the loop has finished.
                    line_start = starts[last.lineno - 1]
                    add(0, line_start, begin(last), " " * loop.col_offset, "ה-`return` נמצא בתוך הלולאה ועוצר אותה בסיבוב הראשון; צריך להזיז אותו החוצה")
    found.sort(key=lambda item: item["rank"])
    return json.dumps(found)


def names_in(code):
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return "[]"
    out = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name)} | {n.arg for n in ast.walk(tree) if isinstance(n, ast.arg)}
    out |= {n.name for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.ClassDef))}
    return json.dumps(sorted(out))


def review(code):
    found = []
    for node in ast.walk(ast.parse(code)):
        def add(title, detail):
            found.append({"line": node.lineno, "title": title, "detail": detail})
        if isinstance(node, ast.ExceptHandler) and node.type is None:
            add("except ללא סוג", "תופס גם שגיאות תכנות. ציין את סוג השגיאה שאתה יודע לטפל בה.")
        if isinstance(node, ast.FunctionDef):
            if any(isinstance(d, (ast.List, ast.Dict, ast.Set)) for d in node.args.defaults):
                add("ברירת מחדל משתנה", "הרשימה או המילון נוצרים פעם אחת ומשותפים לכל הקריאות. השתמש ב-None.")
            if node.end_lineno - node.lineno > 30:
                add("פונקציה ארוכה", "יותר מ-30 שורות. פצל לפעולות קטנות עם שם ברור.")
        if isinstance(node, ast.Compare) and any(isinstance(o, (ast.Eq, ast.NotEq)) and isinstance(c, ast.Constant) and c.value is None for o, c in zip(node.ops, node.comparators)):
            add("השוואה ל-None", "משתמשים ב-`is None` או `is not None`.")
        if isinstance(node, (ast.For, ast.While)):
            if any(isinstance(inner, (ast.For, ast.While)) for child in node.body for inner in ast.walk(child)):
                add("לולאה בתוך לולאה", "ייתכן שזמן הריצה הוא O(n²). בדוק אם dict או set חוסכים את המעבר הפנימי.")
            if isinstance(node, ast.For) and isinstance(node.iter, ast.Call) and getattr(node.iter.func, "id", "") == "range" and len(node.iter.args) == 1 and isinstance(node.iter.args[0], ast.Call) and getattr(node.iter.args[0].func, "id", "") == "len":
                add("range(len(...))", "אם צריך רק את הערך עבור עליו ישירות; אם צריך גם מיקום השתמש ב-`enumerate`.")
    return json.dumps(found)
