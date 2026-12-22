import { CheckCircle2, Circle, Plus, X } from 'lucide-react';
import { useMemo } from 'react';
import { CodeLab } from '../components/CodeLab';
import { getTrack, TRACK_IDS } from '../content';
import { lessonLabs } from '../content/labs';
import { TRAVEL_DB } from '../content/sql';
import type { Json, Lab, LabLang, LabTest } from '../lab/types';
import { useProgress } from '../lib/progress-context';
import { href } from '../lib/router';

interface Row {
  expr: string;
  expect: string;
}

const LANGS: { id: LabLang; label: string }[] = [{ id: 'javascript', label: 'JavaScript' }, { id: 'python', label: 'Python' }, { id: 'java', label: 'Java' }, { id: 'sql', label: 'SQL' }];

/** The first example contains a bug on purpose, so the agents have something to show. */
const SAMPLES: Record<LabLang, { code: string; rows: Row[] }> = {
  javascript: { code: 'function average(numbers) {\n  let sum = 0;\n  for (let i = 0; i <= numbers.length; i++) {\n    sum += numbers[i];\n  }\n  return sum / numbers.length;\n}\n\nconsole.log(average([4, 8]));', rows: [{ expr: 'average([4, 8])', expect: '6' }] },
  python: { code: 'def average(numbers):\n    total = 0\n    for i in range(len(numbers) - 1):\n        total += numbers[i]\n    return total / len(numbers)\n\nprint(average([4, 8]))', rows: [{ expr: 'average([4, 8])', expect: '6' }] },
  java: { code: 'public class Main {\n  static double average(int[] numbers) {\n    int sum = 0;\n    for (int i = 0; i <= numbers.length; i++) {\n      sum += numbers[i];\n    }\n    return sum / (double) numbers.length;\n  }\n\n  public static void main(String[] args) {\n    System.out.println("Hello, Java");\n  }\n}', rows: [{ expr: 'average(new int[]{4, 8})', expect: '6' }] },
  sql: { code: "-- הטבלאות: customers, bookings\nSELECT name FROM customers WHERE country = NULL;", rows: [{ expr: '', expect: '[["Leo"]]' }] },
};

/** Expected values are JSON; anything else is taken as text, and Python spellings are accepted. */
function readExpected(text: string): Json {
  const value = text.trim();
  if (value === 'True') return true;
  if (value === 'False') return false;
  if (value === 'None') return null;
  try {
    return JSON.parse(value) as Json;
  } catch {
    return value.replace(/^'(.*)'$/s, '$1');
  }
}

function FreeLab({ lang }: { lang: LabLang }) {
  const { state, setNote } = useProgress();
  const codeKey = `lab:free:${lang}`;
  const rowsKey = `lab:free:${lang}:tests`;
  const code = state.notes[codeKey] ?? SAMPLES[lang].code;
  const savedRows = state.notes[rowsKey];
  const rows = useMemo<Row[]>(() => {
    try {
      return savedRows ? (JSON.parse(savedRows) as Row[]) : SAMPLES[lang].rows;
    } catch {
      return SAMPLES[lang].rows;
    }
  }, [savedRows, lang]);
  const lab = useMemo<Lab>(() => {
    const tests: LabTest[] = rows
      .filter((row) => row.expect.trim() && (lang === 'sql' || row.expr.trim()))
      .map((row, i) => ({ name: row.expr.trim() || `תוצאת השאילתה ${i + 1}`, expr: row.expr.trim() || undefined, expect: readExpected(row.expect) }));
    return { lang, task: '', starter: SAMPLES[lang].code, solution: '', tests, setup: lang === 'sql' ? TRAVEL_DB : undefined };
  }, [rows, lang]);
  const save = (next: Row[]) => setNote(rowsKey, JSON.stringify(next));
  const edit = (index: number, change: Partial<Row>) => save(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  return (
    <>
      <section className="free-tests" aria-labelledby="free-tests-title">
        <h2 id="free-tests-title">מה הקוד אמור להחזיר?</h2>
        <p>{lang === 'sql' ? 'כתוב את השורות הצפויות כ-JSON. אפשר להוסיף שאילתת בדיקה שרצה אחרי הקוד.' : 'כתוב קריאה לפונקציה שלך ואת התוצאה הנכונה. לפי זה הסוכנים יודעים אם התיקון נכון.'}</p>
        {rows.map((row, i) => (
          <div key={i} className="free-test">
            <input dir="ltr" value={row.expr} onChange={(e) => edit(i, { expr: e.target.value })} placeholder={lang === 'sql' ? 'SELECT … (לא חובה)' : 'average([4, 8])'} aria-label={`קריאה ${i + 1}`} spellCheck={false} autoCapitalize="off" />
            <span aria-hidden>=</span>
            <input dir="ltr" value={row.expect} onChange={(e) => edit(i, { expect: e.target.value })} placeholder="6" aria-label={`תוצאה צפויה ${i + 1}`} spellCheck={false} autoCapitalize="off" />
            <button onClick={() => save(rows.filter((_, n) => n !== i))} aria-label={`מחק בדיקה ${i + 1}`}><X className="h-4 w-4" /></button>
          </div>
        ))}
        <button className="lab-link inline-flex items-center gap-2" onClick={() => save([...rows, { expr: '', expect: '' }])}><Plus className="h-4 w-4" />הוסף בדיקה</button>
      </section>
      <CodeLab lab={lab} code={code} onChange={(next) => setNote(codeKey, next)} />
    </>
  );
}

export function LabPage({ id }: { id?: string }) {
  const { state } = useProgress();
  const lang = LANGS.find((item) => item.id === id)?.id ?? 'javascript';
  return (
    <div className="course-page lab-page">
      <header className="dashboard-heading">
        <h1>מעבדת הקוד</h1>
        <p>כתוב או הדבק קוד משלך, הרץ אותו, ותן לסוכנים לחפש את הטעות. הכל קורה במכשיר.</p>
      </header>
      <nav className="lab-langs" aria-label="שפת הקוד">
        {LANGS.map((item) => <a key={item.id} href={href.lab(item.id)} aria-current={item.id === lang ? 'page' : undefined}>{item.label}</a>)}
      </nav>
      <FreeLab key={lang} lang={lang} />
      <section className="mt-14" aria-labelledby="all-labs">
        <h2 id="all-labs" className="text-[20px] font-semibold text-fg">כל תרגילי הקוד</h2>
        <p className="mt-2 text-[14px] text-muted">{lessonLabs.filter((item) => state.labsPassed.includes(item.id)).length} מתוך {lessonLabs.length} נפתרו.</p>
        {TRACK_IDS.map((track) => {
          const labs = lessonLabs.filter((item) => getTrack(track).modules.includes(item.module));
          return labs.length > 0 && (
            <div key={track} className="mt-6">
              <h3 className="text-[15px] font-semibold text-fg">{getTrack(track).label}</h3>
              <ul className="lab-index">
                {labs.map((item) => (
                  <li key={item.id}><a href={href.lesson(item.module.id, item.lesson.id)}>{state.labsPassed.includes(item.id) ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="נפתר" /> : <Circle className="h-4 w-4 shrink-0 text-line-strong" aria-label="טרם נפתר" />}<span>{item.lesson.title}</span></a></li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
