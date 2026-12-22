import { CheckCircle2, LoaderCircle, Play, RotateCcw, Square, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { lab as runner } from '../lab/client';
import { explainError } from '../lab/diagnose';
import type { Lab, RunReport } from '../lab/types';
import { AgentPanel } from './AgentPanel';
import { CodeEditor } from './CodeEditor';

const LANG_NAME = { javascript: 'JavaScript', python: 'Python', sql: 'SQL', java: 'Java' };

export function RunResults({ report }: { report: RunReport }) {
  const explained = report.error && explainError(`${report.error.kind}: ${report.error.message}`);
  return (
    <div className="lab-results" aria-live="polite">
      {report.error && (
        <div className="lab-error" role="alert">
          <p dir="ltr" className="font-mono text-[13px]">{report.error.line ? `line ${report.error.line}: ` : ''}{report.error.kind}: {report.error.message}</p>
          {explained && <p className="mt-1">{explained.replaceAll('`', '')}</p>}
        </div>
      )}
      {report.output && <pre dir="ltr" className="lab-output code-surface" aria-label="פלט">{report.output}</pre>}
      {report.table && (
        <div dir="ltr" className="lab-table">
          <table>
            <thead><tr>{report.table.columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
            <tbody>{report.table.rows.slice(0, 100).map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{value === null ? <em>NULL</em> : String(value)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {!report.error && report.tests.length > 0 && (
        <>
          <p className="font-semibold text-fg">{report.passed === report.tests.length ? 'כל הבדיקות עברו' : `${report.passed} מתוך ${report.tests.length} בדיקות עברו`}</p>
          <ul>
            {report.tests.map((t, i) => (
              <li key={i}>
                {t.passed ? <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-label="עבר" /> : <XCircle className="mt-1 h-4 w-4 shrink-0 text-rose-500" aria-label="נכשל" />}
                <div className="min-w-0">
                  {t.name}
                  {!t.passed && <p dir="ltr" className="lab-diff">expected {t.expected}{'\n'}{t.error ? t.error : `got      ${t.actual}`}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {!report.error && !report.tests.length && !report.output && !report.table && <p>הקוד רץ בלי שגיאה ובלי פלט.</p>}
    </div>
  );
}

interface Props {
  lab: Lab;
  code: string;
  onChange: (code: string) => void;
  onPass?: () => void;
  /** The exam checks your own work, so the agents stay out. */
  agents?: boolean;
}

export function CodeLab({ lab, code, onChange, onPass, agents = true }: Props) {
  const [report, setReport] = useState<RunReport | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'running'>('loading');
  const [error, setError] = useState('');
  const [helped, setHelped] = useState(false);
  const mounted = useRef(true);
  const input = { lang: lab.lang, code, tests: lab.tests, setup: lab.setup, solution: lab.solution || undefined };

  useEffect(() => {
    mounted.current = true;
    // Python takes a few seconds to start, so it loads while the task is being read.
    runner.warm(lab.lang)
      .catch((e: Error) => mounted.current && setError(`סביבת ההרצה לא נטענה: ${e.message}`))
      .finally(() => mounted.current && setStatus((s) => (s === 'loading' ? 'idle' : s)));
    return () => {
      mounted.current = false;
    };
  }, [lab.lang]);

  const run = async (source = code) => {
    setStatus('running');
    setError('');
    try {
      const next = await runner.run({ ...input, code: source });
      if (!mounted.current) return;
      setReport(next);
      if (!next.error && next.tests.length && next.passed === next.tests.length) onPass?.();
    } catch (e) {
      if (!mounted.current) return;
      setReport(null);
      setError((e as Error).message);
    } finally {
      if (mounted.current) setStatus('idle');
    }
  };

  return (
    <div className="code-lab">
      <CodeEditor lang={lab.lang} value={code} onChange={onChange} onRun={() => void run()} label={`עורך קוד ${LANG_NAME[lab.lang]}`} />
      <div className="flex flex-wrap items-center gap-3">
        {status === 'running' ? (
          <button className="btn-ice" onClick={runner.stop}><Square className="h-4 w-4" />עצור</button>
        ) : (
          <button className="btn-ice" onClick={() => void run()} title="Ctrl+Enter"><Play className="h-4 w-4" />{lab.tests.length ? 'הרץ ובדוק' : 'הרץ'}</button>
        )}
        {code !== lab.starter && <button className="lab-link inline-flex items-center gap-2" onClick={() => window.confirm('למחוק את הקוד שכתבת ולהתחיל מחדש?') && onChange(lab.starter)}><RotateCcw className="h-3.5 w-3.5" />התחל מחדש</button>}
        <span className="ms-auto text-[12px] text-faint">
          {status === 'loading' ? <span className="inline-flex items-center gap-2"><LoaderCircle className="h-3.5 w-3.5 animate-spin" />טוען {LANG_NAME[lab.lang]}…</span> : `${LANG_NAME[lab.lang]} · רץ במכשיר`}
        </span>
      </div>
      {error && <p role="alert" className="lab-error">{error}</p>}
      {report && <RunResults report={report} />}
      {helped && lab.solution && report?.passed === lab.tests.length && !report.error && (
        <div className="lab-again">
          <p>עבר, בעזרת הסוכנים. כדי שזה יישאר בראש, פתור שוב לבד.</p>
          <button className="btn-secondary lab-button" onClick={() => { onChange(lab.starter); setReport(null); setHelped(false); }}><RotateCcw className="h-4 w-4" />פתור שוב לבד</button>
        </div>
      )}
      {agents && <AgentPanel input={input} onApply={(next, test) => { onChange(next); setHelped(true); if (test) void run(next); else setReport(null); }} />}
    </div>
  );
}
