/** Java code compiled next to the learner's: prints each result as JSON after a marker, and stops endless loops. */
/** Not \u0001 or \u0002: javac uses those inside string concatenation recipes. */
export const RESULT_MARK = '\u001e';

export const HELPERS = `
final class J {
  static int steps;
  static void step() { if (++steps > 20_000_000) throw new StepLimit(); }
  static boolean stepping() { step(); return true; }
  static final class StepLimit extends Error { StepLimit() { super("StepLimit"); } }
  interface Body { Object run() throws Throwable; }
  interface Action { void run() throws Throwable; }
  static String thrown(Action action) { return thrown((Body) () -> { action.run(); return null; }); }
  /** For tests of failures: the simple name of what was thrown, or "none". */
  static String thrown(Body body) {
    try { body.run(); return "none"; } catch (StepLimit e) { throw e; } catch (Throwable e) { return e.getClass().getSimpleName(); }
  }
  static String text(String s) {
    StringBuilder out = new StringBuilder("\\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '"' || c == '\\\\') out.append('\\\\').append(c);
      else if (c < 32) { String h = Integer.toHexString(c); out.append("\\\\u").append("0000".substring(h.length())).append(h); }
      else out.append(c);
    }
    return out.append('"').toString();
  }
  static String json(Object v) {
    if (v == null) return "null";
    if (v instanceof Boolean || v instanceof Integer || v instanceof Long || v instanceof Short || v instanceof Byte) return v.toString();
    if (v instanceof Double || v instanceof Float) { double d = ((Number) v).doubleValue(); return Double.isNaN(d) || Double.isInfinite(d) ? text("" + d) : "" + d; }
    if (v instanceof java.util.Optional<?> o) return json(o.orElse(null));
    java.util.List<Object> items = null;
    if (v instanceof int[] a) { items = new java.util.ArrayList<>(); for (int x : a) items.add(x); }
    else if (v instanceof long[] a) { items = new java.util.ArrayList<>(); for (long x : a) items.add(x); }
    else if (v instanceof double[] a) { items = new java.util.ArrayList<>(); for (double x : a) items.add(x); }
    else if (v instanceof boolean[] a) { items = new java.util.ArrayList<>(); for (boolean x : a) items.add(x); }
    else if (v instanceof char[] a) { items = new java.util.ArrayList<>(); for (char x : a) items.add(x); }
    else if (v instanceof Object[] a) items = java.util.Arrays.asList(a);
    else if (v instanceof java.util.Collection<?> c) items = new java.util.ArrayList<>(c);
    if (items != null) {
      StringBuilder out = new StringBuilder("[");
      for (int i = 0; i < items.size(); i++) out.append(i == 0 ? "" : ",").append(json(items.get(i)));
      return out.append("]").toString();
    }
    if (v instanceof java.util.Map<?, ?> m) {
      StringBuilder out = new StringBuilder("{");
      for (java.util.Map.Entry<?, ?> e : m.entrySet()) out.append(out.length() == 1 ? "" : ",").append(text(String.valueOf(e.getKey()))).append(":").append(json(e.getValue()));
      return out.append("}").toString();
    }
    return text(v.toString());
  }
}
`;
