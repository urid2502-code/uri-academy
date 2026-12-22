import { Printer } from 'lucide-react';
import { getTrack, type TrackId } from '../content';
import { courses } from '../content/courses';
import { useProgress } from '../lib/progress-context';
import { href } from '../lib/router';

const NAME_KEY = 'certificate:name';

export function Certificate({ track }: { track: TrackId }) {
  const { state, setNote } = useProgress();
  const result = state.exams[track]?.certificate;
  const course = courses.find((c) => c.id === track)!;
  const name = state.notes[NAME_KEY] ?? '';
  if (!result) {
    return <div className="course-page"><h1 className="text-[26px] font-bold text-fg">עוד אין תעודה במסלול הזה</h1><p className="my-4 text-muted">התעודה נוצרת אחרי שעוברים את מבחן ההסמכה.</p><a className="btn-ice" href={href.exam(track)}>למבחן</a></div>;
  }
  return (
    <div className="course-page">
      <div className="certificate-tools">
        <label>השם שיופיע בתעודה<input value={name} onChange={(e) => setNote(NAME_KEY, e.target.value)} autoComplete="name" /></label>
        <button className="btn-ice" onClick={() => window.print()}><Printer className="h-4 w-4" />הדפס או שמור PDF</button>
        <a className="course-text-link" href={href.exam(track)}>תוצאות המבחן</a>
      </div>
      <article className="certificate">
        <p>האקדמיה של אורי</p>
        <h1>תעודת השלמה</h1>
        <p>מוענקת ל</p>
        <h2>{name.trim() || '________________'}</h2>
        <p>על מעבר מבחן ההסמכה במסלול</p>
        <h3>{course.title}</h3>
        <p className="certificate-topics">{getTrack(track).modules.map((m) => m.title).join(' · ')}</p>
        <dl>
          <div><dt>ציון</dt><dd>{Math.round((result.score / result.total) * 100)}%</dd></div>
          {result.tasksTotal > 0 && <div><dt>משימות קוד</dt><dd>{result.tasksPassed}/{result.tasksTotal}</dd></div>}
          <div><dt>תאריך</dt><dd>{new Date(result.at).toLocaleDateString('he-IL')}</dd></div>
        </dl>
        <small>תעודה אישית שמתעדת למידה עצמית. אינה הסמכה מקצועית רשמית.</small>
      </article>
    </div>
  );
}
