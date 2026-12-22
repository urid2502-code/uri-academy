import { ArrowLeft, Award, Code2, ListChecks } from 'lucide-react';
import { FlightReadiness } from '../components/OfflineStatus';
import { ProgressBar } from '../components/ui';
import { getTrack, TRACK_IDS } from '../content';
import { courses } from '../content/courses';
import { examTasks } from '../content/exams';
import { examMinutes, examQuestionCount } from '../lib/exam';
import { courseProgress, useProgress } from '../lib/progress-context';
import { href } from '../lib/router';

export function Certifications() {
  const { state } = useProgress();
  return (
    <div className="course-page">
      <header className="dashboard-heading">
        <h1>הסמכות ומצב טיסה</h1>
        <p>לכל מסלול יש מבחן מסכם עם שאלות מכל השיעורים ומשימות קוד חדשות. ציון 80% וכל משימות הקוד מזכים בתעודה אישית של האקדמיה. היא מתעדת את הלמידה שלך, ואינה הסמכה רשמית של גוף חיצוני.</p>
      </header>
      <FlightReadiness />
      <div className="cert-list">
        {TRACK_IDS.map((id) => {
          const course = courses.find((c) => c.id === id)!;
          const { done, pct, resume } = courseProgress(state, id);
          const { lessons } = getTrack(id);
          const record = state.exams[id];
          const labs = lessons.filter(({ lesson }) => lesson.lab);
          const solved = labs.filter(({ key }) => state.labsPassed.includes(key)).length;
          return (
            <article key={id} className="cert-row">
              <div className="min-w-0 flex-1">
                <h2>{course.title}</h2>
                <p className="course-meta">
                  <span>{lessons.length} שיעורים · כ-{course.hours} שעות</span>
                  {labs.length > 0 && <span><Code2 className="h-4 w-4" />{solved}/{labs.length} תרגילי קוד</span>}
                  <span><ListChecks className="h-4 w-4" />מבחן: {examQuestionCount(id)} שאלות{examTasks[id].length ? `, ${examTasks[id].length} משימות קוד` : ''}, {examMinutes(id)} דקות</span>
                </p>
                <div className="mt-3 flex items-center gap-3 text-[12px] text-muted"><ProgressBar value={pct} className="w-36" /><span className="tabular">{done}/{lessons.length} הושלמו</span></div>
                {id === 'java' && <p className="mt-2 text-[13px] text-faint">Java דורש JDK מותקן במחשב. התקן לפני הטיסה; הדפדפן לא מריץ Java, ולכן במבחן אין משימת קוד.</p>}
                {record?.last && !record.last.passed && <p className="mt-2 text-[13px] text-faint">ניסיון אחרון: {record.last.score}/{record.last.total}{record.last.tasksTotal ? ` · ${record.last.tasksPassed}/${record.last.tasksTotal} משימות` : ''}</p>}
              </div>
              <div className="cert-actions">
                {record?.certificate ? <a className="btn-ice" href={href.certificate(id)}><Award className="h-4 w-4" />לתעודה</a>
                  : resume && <a className="btn-ice" href={href.lesson(resume.module.id, resume.lesson.id)}>{done ? 'להמשיך ללמוד' : 'להתחיל ללמוד'}</a>}
                <a className="course-text-link" href={href.exam(id)}>{record?.attempt ? 'להמשיך את המבחן' : 'למבחן ההסמכה'}<ArrowLeft className="h-3.5 w-3.5" /></a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
