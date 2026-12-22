import { Bug, Check, ClipboardCheck, FlaskConical, LoaderCircle, Undo2, Wrench } from 'lucide-react';
import { useState } from 'react';
import { lab as runner } from '../lab/client';
import { listModels, repairWithModel } from '../lab/local-model';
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
  /** Hebrew task text, given to the optional local model. */
  task: string;
  onApply: (code: string) => void;
}

export function AgentPanel({ input, task, onApply }: Props) {
  const [busy, setBusy] = useState(false);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [result, setResult] = useState<RepairResult | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [error, setError] = useState('');
  const [undo, setUndo] = useState<string | null>(null);
  const [models, setModels] = useState<string[] | null>(null);
  const [modelError, setModelError] = useState('');
  const [model, setModel] = useState('');

  const work = async (repair: (emit: (event: AgentEvent) => void) => Promise<RepairResult>) => {
    setBusy(true);
    setEvents([]);
    setResult(null);
    setFindings([]);
    setError('');
    setUndo(null);
    try {
      // Progress lines from the same agent replace each other; a new agent adds a line.
      const emit = (event: AgentEvent) => setEvents((list) => (event.agent === 'fixer' && list.at(-1)?.agent === 'fixer' ? [...list.slice(0, -1), event] : [...list, event]));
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

  const apply = () => {
    setUndo(input.code);
    onApply(result!.code);
  };

  return (
    <section className="agent-panel" aria-label="סוכני תיקון">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-[1_1_16rem]">
          <h3>סוכני תיקון</h3>
          <p>רצים במכשיר, גם בלי רשת. כל הצעה נבדקת בהרצה לפני שהיא מוצגת.</p>
        </div>
        <button className="btn-secondary lab-button" disabled={busy} onClick={() => work((emit) => runner.repair(input, emit))}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
          {busy ? 'הסוכנים עובדים…' : 'בדקו ותקנו את הקוד'}
        </button>
        {busy && <button className="lab-link" onClick={runner.stop}>עצור</button>}
      </div>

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
            <button className="lab-link inline-flex items-center gap-2" onClick={() => { onApply(undo); setUndo(null); }}><Undo2 className="h-4 w-4" />בטל והחזר את הקוד שלי</button>
          )}
        </div>
      )}

      <details className="agent-model">
        <summary>יש לך מחשב נייד? חבר מודל שפה מקומי</summary>
        <p>
          הסוכנים שלמעלה מתקנים טעויות קטנות. מודל שפה שמותקן במחשב יכול גם להשלים קוד חסר. לפני הטיסה התקן את Ollama מ-<span dir="ltr">ollama.com</span>, והרץ:
        </p>
        <pre dir="ltr" className="code-surface">ollama pull qwen2.5-coder:3b</pre>
        <p>הפעל את האקדמיה מאותו מחשב עם <code dir="ltr">npm run flight</code>. הקוד נשלח רק ל-<span dir="ltr">localhost</span>.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {models?.length ? (
            <>
              <label className="flex items-center gap-2">מודל
                <select dir="ltr" value={model} onChange={(e) => setModel(e.target.value)}>{models.map((name) => <option key={name}>{name}</option>)}</select>
              </label>
              <button className="btn-secondary lab-button" disabled={busy} onClick={() => work((emit) => repairWithModel(input, task, model, emit))}>תקן עם המודל</button>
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
