import { ArrowLeft, Award, CheckCircle2, Clock3, LoaderCircle, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CodeLab } from '../components/CodeLab';
import { Inline } from '../components/Markdown';
import { getTrack, type TrackId } from '../content';
import { examTasks } from '../content/exams';
import { createAttempt, examMinutes, examQuestionCount, gradeAttempt, questionPool, resolveAttempt } from '../lib/exam';
import { useProgress, type ExamAttempt, type ExamResult } from '../lib/progress-context';
import { href } from '../lib/router';
import { lab } from '../lab/client';

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

function Timer({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [left, setLeft] = useState(() => endsAt - Date.now());
  const ended = useRef(false);
  useEffect(() => {
    const tick = () => {
      setLeft(endsAt - Date.now());
      if (Date.now() >= endsAt && !ended.current) {
        ended.current = true;
        onEnd();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [endsAt, onEnd]);
  return <span role="timer" className={`tabular inline-flex items-center gap-2 ${left < 300_000 ? 'text-rose-500' : ''}`}><Clock3 className="h-4 w-4" />{clock(left)}</span>;
}

function Result({ track, result, onRestart }: { track: TrackId; result: ExamResult; onRestart: () => void }) {
  const pool = useMemo(() => new Map(questionPool(track).map((item) => [`${item.key}:${item.index}`, item])), [track]);
  return (
    <>
      <section className={`exam-result ${result.passed ? 'is-passed' : ''}`} role="status">
        {result.passed ? <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-500" /> : <XCircle className="h-8 w-8 shrink-0 text-amber-500" />}
        <div className="min-w-0 flex-1">
          <h2>{result.passed ? 'עברת את המבחן' : 'עוד לא. הנה מה לחזק'}</h2>
          <p>{result.score} מתוך {result.total} שאלות{result.tasksTotal ? ` · ${result.tasksPassed} מתוך ${result.tasksTotal} משימות קוד` : ''}</p>
        </div>
        {result.passed && <a className="btn-ice" href={href.certificate(track)}><Award className="h-4 w-4" />לתעודה</a>}
        <button className="btn-secondary lab-button" onClick={onRestart}>מבחן חדש</button>
      </section>
      {result.failedTasks.length > 0 && <p className="mt-6 text-[15px] text-muted">משימות שלא עברו: {examTasks[track].filter((t) => result.failedTasks.includes(t.id)).map((t) => t.title).join(', ')}.</p>}
      {result.wrong.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[20px] font-semibold text-fg">שאלות לחזרה</h2>
          <ol className="exam-review">
            {result.wrong.map(({ key, index, chosen }) => {
              const item = pool.get(`${key}:${index}`);
              if (!item) return null;
              const at = key.lastIndexOf('-');
              return (
                <li key={`${key}:${index}`}>
                  <h3><Inline text={item.question.q} /></h3>
                  <p>{chosen === null ? 'לא ענית.' : <>ענית: <Inline text={item.question.options[chosen]} /></>}</p>
                  <p><strong>התשובה: <Inline text={item.question.options[item.question.answer]} /></strong> – <Inline text={item.question.explanation} /></p>
                  <a className="course-text-link" href={href.lesson(key.slice(0, at), key.slice(at + 1))}>לשיעור: {item.lesson.title}<ArrowLeft className="h-3.5 w-3.5" /></a>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}

function Running({ track, attempt }: { track: TrackId; attempt: ExamAttempt }) {
  const { updateExam } = useProgress();
  const [grading, setGrading] = useState(false);
  const items = resolveAttempt(track, attempt);
  const tasks = examTasks[track];
  const answered = attempt.answers.filter((a) => a !== null).length;
  const latest = useRef(attempt);
  useEffect(() => {
    latest.current = attempt;
  });

  const change = (update: (attempt: ExamAttempt) => ExamAttempt) => updateExam(track, (record) => (record.attempt ? { ...record, attempt: update(record.attempt) } : record));

  const submit = useCallback(async () => {
    setGrading(true);
    const failed: string[] = [];
    for (const task of examTasks[track]) {
      try {
        const report = await lab.run({ lang: task.lab.lang, code: latest.current.code[task.id], tests: task.lab.tests, setup: task.lab.setup });
        if (report.error || report.passed < task.lab.tests.length) failed.push(task.id);
      } catch {
        // A program that never ends is a failed task, not a failed exam page.
        failed.push(task.id);
      }
    }
    const result = gradeAttempt(track, latest.current, failed);
    updateExam(track, (record) => {
      const best = record.certificate;
      return { last: result, certificate: result.passed && (!best || result.score / result.total > best.score / best.total) ? result : best };
    });
    document.getElementById('main-scroll')?.scrollTo({ top: 0 });
  }, [track, updateExam]);

  if (!items) {
    return <p className="mt-8 text-[15px] text-muted">תוכן הקורס השתנה מאז שהמבחן התחיל. <button className="lab-link" onClick={() => updateExam(track, (record) => ({ ...record, attempt: createAttempt(track) }))}>התחל מבחן חדש</button></p>;
  }

  return (
    <>
      <div className="exam-bar">
        <Timer endsAt={attempt.startedAt + examMinutes(track) * 60_000} onEnd={submit} />
        <span className="tabular">{answered}/{items.length} תשובות</span>
      </div>
      <fieldset disabled={grading} className="min-w-0">
        <ol className="exam-questions">
          {items.map((item, i) => (
            <li key={`${item.key}:${item.index}`}>
              <fieldset>
                <legend><span className="tabular text-faint">{i + 1}.</span> <Inline text={item.question.q} /></legend>
                {item.order.map((option, shown) => (
                  <label key={option} className={attempt.answers[i] === shown ? 'is-chosen' : ''}>
                    <input type="radio" name={`q${i}`} checked={attempt.answers[i] === shown} onChange={() => change((a) => ({ ...a, answers: a.answers.map((v, n) => (n === i ? shown : v)) }))} />
                    <span className="min-w-0"><Inline text={item.question.options[option]} /></span>
                  </label>
                ))}
              </fieldset>
            </li>
          ))}
        </ol>
        {tasks.map((task, i) => (
          <section key={task.id} className="mt-10 border-t border-line pt-7">
            <h2 className="text-[20px] font-semibold text-fg">משימת קוד {i + 1}: {task.title}</h2>
            <p className="my-4 text-[15.5px] leading-8 text-muted"><Inline text={task.lab.task} /></p>
            <CodeLab lab={task.lab} agents={false} code={attempt.code[task.id]} onChange={(code) => change((a) => ({ ...a, code: { ...a.code, [task.id]: code } }))} />
          </section>
        ))}
      </fieldset>
      <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-line pt-7">
        <button className="btn-ice" disabled={grading} onClick={() => (answered === items.length || window.confirm(`נשארו ${items.length - answered} שאלות בלי תשובה. להגיש בכל זאת?`)) && void submit()}>
          {grading && <LoaderCircle className="h-4 w-4 animate-spin" />}{grading ? 'בודק…' : 'הגש את המבחן'}
        </button>
        <span className="text-[13px] text-faint">התשובות נשמרות. אפשר לסגור ולחזור, אבל השעון ממשיך.</span>
      </div>
    </>
  );
}

export function Exam({ track }: { track: TrackId }) {
  const { state, updateExam } = useProgress();
  const record = state.exams[track];
  const { label, lessons } = getTrack(track);
  const done = lessons.filter(({ key }) => state.completed.includes(key)).length;
  const tasks = examTasks[track].length;
  const start = () => updateExam(track, (r) => ({ ...r, attempt: createAttempt(track) }));

  return (
    <div className="course-page exam-page">
      <nav className="course-breadcrumb" aria-label="מיקום"><a href={href.certifications()}>הסמכות</a><ArrowLeft className="h-3 w-3" /><span>{label}</span></nav>
      <header className="dashboard-heading"><h1>מבחן הסמכה: {label}</h1></header>
      {record?.attempt ? <Running key={record.attempt.startedAt} track={track} attempt={record.attempt} />
        : record?.last ? <Result track={track} result={record.last} onRestart={start} />
        : (
          <section className="exam-intro">
            <ul>
              <li>{examQuestionCount(track)} שאלות{tasks ? ` ו-${tasks} משימות קוד` : ''}, {examMinutes(track)} דקות.</li>
              <li>לעבור: 80% מהשאלות{tasks ? ' וכל משימות הקוד' : ''}.</li>
              {tasks > 0 && <li>סוכני התיקון כבויים במבחן. אפשר להריץ בדיקות כמה שרוצים.</li>}
              <li>השאלות מתערבבות בכל ניסיון, ואין הגבלה על מספר הניסיונות.</li>
            </ul>
            {done < lessons.length && <p>השלמת {done} מתוך {lessons.length} שיעורים. אפשר לגשת גם עכשיו, כדי לגלות מה חסר.</p>}
            <button className="btn-ice" onClick={start}>התחל מבחן</button>
          </section>
        )}
    </div>
  );
}
