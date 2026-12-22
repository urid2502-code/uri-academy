import { CloudDownload, LoaderCircle, PlaneTakeoff, TriangleAlert } from 'lucide-react';
import { applyUpdate, useOffline } from '../lib/offline';
import { href } from '../lib/router';

/** Compact state for the top bar. */
export function OfflineChip() {
  const state = useOffline();
  if (state.phase === 'checking' || state.phase === 'development' || state.phase === 'unsupported') return null;
  const [Icon, text] =
    state.phase === 'ready' ? [PlaneTakeoff, 'מוכן ל-offline'] as const
    : state.phase === 'downloading' ? [LoaderCircle, `שומר למכשיר ${Math.round((state.done / state.total) * 100)}%`] as const
    : [TriangleAlert, 'לא נשמר למכשיר'] as const;
  return <a href={href.certifications()} className="flex shrink-0 items-center gap-1.5 text-[12px] text-faint hover:text-fg"><Icon className={`h-3.5 w-3.5 ${state.phase === 'downloading' ? 'animate-spin' : ''}`} /><span className="hidden sm:inline">{text}</span><span className="sr-only sm:hidden">{text}</span></a>;
}

export function FlightReadiness() {
  const state = useOffline();
  const ready = state.phase === 'ready';
  const Icon = ready ? PlaneTakeoff : state.phase === 'error' ? TriangleAlert : CloudDownload;
  return (
    <section className={`flight-card ${ready ? 'is-ready' : ''}`} aria-labelledby="flight-title">
      <Icon className="mt-1 h-6 w-6 shrink-0 text-brand" />
      <div className="min-w-0 flex-1">
        <h2 id="flight-title">
          {ready ? 'מוכן לטיסה' : state.phase === 'downloading' ? 'שומר את האקדמיה למכשיר…' : state.phase === 'error' ? 'השמירה למכשיר לא הושלמה' : state.phase === 'development' ? 'סביבת פיתוח' : state.phase === 'unsupported' ? 'הדפדפן לא תומך בשמירה' : 'בודק מה נשמר…'}
        </h2>
        <div aria-live="polite">
          {ready && <p>כל השיעורים, המבחנים, Python, Java ו-SQL שמורים כאן. לפני ההמראה פתח מצב טיסה והרץ תרגיל אחד, כדי לוודא.</p>}
          {state.phase === 'downloading' && <><p>נשמרו {state.done} מתוך {state.total} קבצים (כ-25MB). אל תסגור את הדף.</p><progress className="flight-progress" value={state.done} max={state.total} aria-label="התקדמות השמירה" /></>}
          {state.phase === 'error' && <p>חלק מהקבצים חסרים. התחבר לרשת וטען את הדף מחדש; מה שכבר ירד יישאר.</p>}
          {state.phase === 'development' && <p>שמירה ל-offline פועלת רק בגרסה הבנויה: <code dir="ltr">npm run flight</code>.</p>}
          {state.phase === 'unsupported' && <p>פתח את האתר ב-Chrome, ב-Edge או ב-Safari, בחלון רגיל ולא פרטי.</p>}
        </div>
        {ready && state.update && <button className="lab-link mt-2" onClick={applyUpdate}>יש גרסה חדשה. עדכן עכשיו</button>}
        <details>
          <summary>איך להכין את הטלפון</summary>
          <ol>
            <li><strong>iPhone:</strong> פתח ב-Safari, שיתוף, ״הוסף למסך הבית״. פתח מהסמל החדש והמתן שוב ל״מוכן לטיסה״: האפליקציה שומרת עותק והתקדמות נפרדים מ-Safari.</li>
            <li><strong>Android:</strong> פתח ב-Chrome, תפריט, ״התקנת האפליקציה״.</li>
            <li>למד תמיד מאותו מקום. ההתקדמות נשמרת במכשיר ולא מסתנכרנת.</li>
          </ol>
        </details>
      </div>
    </section>
  );
}
