import { Bug, Check, CheckCheck, ClipboardCheck, FlaskConical, LoaderCircle, TextCursorInput, Undo2, Wrench } from 'lucide-react';
import { useRef, useState } from 'react';
import { lab as runner } from '../lab/client';
import { nextLine } from '../lab/guided';
import { listModels, ollama, repairWithModel, type Provider } from '../lab/local-model';
import { PHONE_MODEL, phoneModel, usePhoneModel } from '../lab/phone-model';
import type { AgentEvent, Finding, LabInput, RepairResult } from '../lab/types';
import { Inline } from './Markdown';

const AGENTS = {
  tester: { name: 'הבודק', icon: FlaskConical },
  debugger: { name: 'המאבחן', icon: Bug },
  fixer: { name: 'המתקן', icon: Wrench },
  reviewer: { name: 'המבקר', icon: ClipboardCheck },
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

function summary(result: RepairResult): string {
  if (result.guided && result.status === 'fixed') return `הקוד הושלם מהפתרון הבדוק של התרגיל, וכל ${result.total} הבדיקות עוברות. מה שכבר היה נכון בקוד שלך נשאר.`;
  switch (result.status) {
    case 'already-passing': return 'כל הבדיקות כבר עוברות. אין מה לתקן.';
    case 'no-tests': return 'הקוד רץ בלי שגיאה. הוסף בדיקות כדי שהסוכנים ידעו מה התוצאה הנכונה.';
    case 'fixed': return `נמצא תיקון: ${result.total === 1 ? 'הבדיקה עוברת' : result.total ? `כל ${result.total} הבדיקות עוברות` : 'הקוד רץ'}. ${result.tried === 1 ? 'נבדקה גרסה אחת' : `נבדקו ${result.tried} גרסאות`}. עבור על השינוי לפני שמחילים: הבדיקות לא תמיד מכסות כל מקרה.`;
    case 'improved': return `תיקון חלקי: מ-${result.before} ל-${result.after} מתוך ${result.total} בדיקות. כנראה חסר חלק מהפתרון, וזה עליך.`;
    case 'not-found': return `לא נמצא תיקון קטן אחרי ${result.tried} גרסאות. הסוכנים מתקנים טעויות, לא כותבים פתרון שחסר. היעזר באבחון וברמזים.`;
  }
}

interface Props {
  input: LabInput;
  /** `test`: run the new code right away. */
  onApply: (code: string, test: boolean) => void;
}

function PhoneModelSetup({ busy, onUse }: { busy: boolean; onUse: () => void }) {
  const state = usePhoneModel();
  const size = `${Math.round(PHONE_MODEL.bytes / 1e6)}MB`;
  return (
    <div className="phone-model">
      <h4>מודל קוד בטלפון</h4>
      <p>כמו Ollama, אבל בתוך הדפדפן: <span dir="ltr">{PHONE_MODEL.name}</span>. מורידים פעם אחת ב-Wi-Fi ({size}), והוא עובד בלי רשת. הקוד נשאר במכשיר. המודל קטן וטועה לא מעט, לכן כל הצעה שלו נבדקת בהרצה. מתאים לקוד שלך; בתרגילים עדיף הכפתור הראשי.</p>
      {state.phase === 'downloading' && (
        <div>
          <progress className="flight-progress" value={state.ratio} max={1} aria-label="התקדמות ההורדה" />
          <p className="tabular">הורדו {Math.round(state.ratio * 100)}%. השאר את הדף פתוח. <button className="lab-link" onClick={phoneModel.cancel}>בטל</button></p>
        </div>
      )}
      {state.phase === 'absent' && <button className="btn-secondary lab-button" onClick={() => void phoneModel.download()}>הורד את המודל ({size})</button>}
      {(state.phase === 'saved' || state.phase === 'loaded' || state.phase === 'loading') && (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-secondary lab-button" disabled={busy} onClick={onUse}>{state.phase === 'loading' ? 'טוען את המודל…' : 'תקן והשלם עם המודל'}</button>
          <button className="lab-link" disabled={busy} onClick={() => window.confirm('למחוק את המודל מהמכשיר?') && void phoneModel.remove()}>מחק מהמכשיר</button>
        </div>
      )}
      {state.phase === 'crashed' && <p role="status">הדף נסגר בפעם הקודמת שהמודל נטען. כנראה אין לטלפון מספיק זיכרון. הסוכנים הרגילים ממשיכים לעבוד. <button className="lab-link" onClick={() => void phoneModel.retry()}>נסה בכל זאת</button> <button className="lab-link" onClick={() => void phoneModel.remove()}>מחק את המודל</button></p>}
      {state.phase === 'error' && <p role="alert" className="lab-error">{state.message} <button className="lab-link" onClick={() => void phoneModel.download()}>נסה שוב</button></p>}
    </div>
  );
}

export function AgentPanel({ input, onApply }: Props) {
  const [busy, setBusy] = useState(false);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [result, setResult] = useState<RepairResult | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [error, setError] = useState('');
  const [undo, setUndo] = useState<string | null>(null);
  const [models, setModels] = useState<string[] | null>(null);
  const [modelError, setModelError] = useState('');
  const [model, setModel] = useState('');
  const [step, setStep] = useState<{ text: string; code?: string } | null>(null);
  const abort = useRef<AbortController | null>(null);

  const work = async (repair: (emit: (event: AgentEvent) => void) => Promise<RepairResult>) => {
    setBusy(true);
    setEvents([]);
    setResult(null);
    setFindings([]);
    setError('');
    setUndo(null);
    setStep(null);
    try {
      // Progress lines from the same agent replace each other; a new agent adds a line.
      const emit = (event: AgentEvent) => setEvents((list) => (event.agent === list.at(-1)?.agent ? [...list.slice(0, -1), event] : [...list, event]));
      const repaired = await repair(emit);
      emit({ agent: 'fixer', text: summary(repaired) });
      setResult(repaired);
      const review = await runner.review({ ...input, code: repaired.code });
      setFindings(review);
      setEvents((list) => [...list, { agent: 'reviewer', text: review.length ? `${review.length} הערות על הקוד:` : 'אין הערות על סגנון או יעילות.' }]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const connect = async () => {
    setModelError('');
    try {
      const names = await listModels();
      setModels(names);
      setModel(names.find((name) => name.includes('coder')) ?? names[0] ?? '');
      if (!names.length) setModelError('Ollama פועל, אבל עוד לא הורד מודל.');
    } catch {
      setModels(null);
      setModelError('לא נמצא Ollama במכשיר הזה. ודא שהוא פועל ושהאתר נפתח מאותו מחשב.');
    }
  };

  const repairUsing = (provider: Provider) => {
    abort.current = new AbortController();
    return work((emit) => repairWithModel(input, provider, abort.current!.signal, emit));
  };
  const stop = () => {
    abort.current?.abort(new Error('העבודה נעצרה.'));
    runner.stop();
  };

  const apply = () => {
    setUndo(input.code);
    onApply(result!.code, true);
  };

  const addLine = async () => {
    const next = nextLine(input.code, input.solution!, input.lang);
    setResult(null);
    setEvents([]);
    setFindings([]);
    setUndo(null);
    setError('');
    // When nothing is missing, lines are taken out only if the code does not work yet.
    const report = !next || next.removed ? await runner.run(input).catch(() => null) : null;
    if (!next || (report && !report.error && report.passed === input.tests.length)) return setStep({ text: 'לא חסרה שורה. הרץ את הבדיקות.' });
    setStep({ text: next.removed ? `שורה ${next.line} מיותרת והוסרה:` : `שורה ${next.line}:`, code: next.text.trim() });
    onApply(next.code, false);
  };

  return (
    <section className="agent-panel" aria-label="סוכני תיקון">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-[1_1_16rem]">
          <h3>סוכני תיקון</h3>
          <p>{input.solution ? 'מתקנים את הקוד שלך, ואם חסר חלק הם משלימים אותו מפתרון שנבדק מראש. עובד בלי רשת.' : 'רצים במכשיר, גם בלי רשת. כל הצעה נבדקת בהרצה לפני שהיא מוצגת.'}</p>
        </div>
        <button className="btn-secondary lab-button" disabled={busy} onClick={() => work((emit) => runner.repair(input, emit))}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
          {busy ? 'הסוכנים עובדים…' : input.solution ? 'תקנו והשלימו' : 'בדקו ותקנו את הקוד'}
        </button>
        {input.solution && !busy && <button className="btn-secondary lab-button" onClick={() => void addLine()}><TextCursorInput className="h-4 w-4" />השורה הבאה</button>}
        {busy && <button className="lab-link" onClick={stop}>עצור</button>}
      </div>
      {step && <p className="agent-step" role="status"><CheckCheck className="mt-1 h-4 w-4 shrink-0 text-brand" /><span className="min-w-0">{step.text}{step.code && <code dir="ltr">{step.code}</code>}</span></p>}

      {events.length > 0 && (
        <ol className="agent-log" aria-live="polite">
          {events.map((event, i) => {
            const { name, icon: Icon } = AGENTS[event.agent];
            return (
              <li key={i}>
                <Icon className="mt-1 h-4 w-4 shrink-0 text-brand" />
                <div className="min-w-0"><strong>{name}</strong> <Inline text={event.text} /></div>
              </li>
            );
          })}
        </ol>
      )}
      {findings.length > 0 && (
        <ul className="agent-findings">
          {findings.map((f, i) => <li key={i}>{f.line && <span className="tabular">שורה {f.line} · </span>}<strong><Inline text={f.title} />:</strong> <Inline text={f.detail} /></li>)}
        </ul>
      )}
      {error && <p role="alert" className="lab-error">{error}</p>}

      {result && result.edits.length > 0 && (
        <div className="mt-4 space-y-3">
          {result.edits.map((edit, i) => (
            <div key={i} className="agent-edit">
              <p><Inline text={edit.why} /></p>
              <pre dir="ltr" className="code-surface">
                {edit.before && edit.before.split('\n').map((line, n) => <div key={`b${n}`} className="diff-old"><span className="sr-only">הוסר: </span>- {line}</div>)}
                {edit.after && edit.after.split('\n').map((line, n) => <div key={`a${n}`} className="diff-new"><span className="sr-only">נוסף: </span>+ {line}</div>)}
              </pre>
            </div>
          ))}
          {undo === null ? (
            input.code !== result.code && <button className="btn-ice" onClick={apply}><Check className="h-4 w-4" />החל את התיקון</button>
          ) : (
            <button className="lab-link inline-flex items-center gap-2" onClick={() => { onApply(undo, true); setUndo(null); }}><Undo2 className="h-4 w-4" />בטל והחזר את הקוד שלי</button>
          )}
        </div>
      )}

      <details className="agent-model">
        <summary>מודל שפה במכשיר (לא חובה)</summary>
        <PhoneModelSetup busy={busy} onUse={() => void repairUsing({ name: PHONE_MODEL.name, attempts: 2, ask: phoneModel.ask })} />
        <h4>Ollama במחשב נייד</h4>
        <p>
          מחשב יכול להריץ מודל גדול וטוב יותר. לפני הטיסה התקן את Ollama מ-<span dir="ltr">ollama.com</span>, והרץ:
        </p>
        <pre dir="ltr" className="code-surface">ollama pull qwen2.5-coder:3b</pre>
        <p>הפעל את האקדמיה מאותו מחשב עם <code dir="ltr">npm run flight</code>. הקוד נשלח רק ל-<span dir="ltr">localhost</span>.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {models?.length ? (
            <>
              <label className="flex items-center gap-2">מודל
                <select dir="ltr" value={model} onChange={(e) => setModel(e.target.value)}>{models.map((name) => <option key={name}>{name}</option>)}</select>
              </label>
              <button className="btn-secondary lab-button" disabled={busy} onClick={() => void repairUsing(ollama(model))}>תקן עם המודל</button>
            </>
          ) : (
            <button className="btn-secondary lab-button" onClick={connect}>חפש מודל במחשב</button>
          )}
        </div>
        {modelError && <p role="status">{modelError}</p>}
      </details>
    </section>
  );
}
