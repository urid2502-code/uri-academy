import { academyLessons, allLessons, getTrack, glossary, modules, TRACK_IDS, type TrackId } from './index';
import { lessonLabs } from './labs';
import { comparisons } from './comparisons';
import { interviewQA, scenarios } from './interview';

export type CourseCategory = 'פיתוח' | 'AI ו-Data' | 'תשתיות' | 'קריירה' | 'אבטחה' | 'עיצוב';

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  status: 'live' | 'soon';
  category: CourseCategory;
  level: string;
  hours: number;
  lessons: number;
  icon: 'layers' | 'brain' | 'network' | 'shield' | 'cloud' | 'smartphone' | 'binary' | 'database' | 'palette' | 'bot' | 'terminal' | 'chart';
  tags: string[];
  syllabus: string[];
  href?: string;
}

const fullstackHours = Math.round(allLessons.reduce((a, x) => a + x.lesson.minutes, 0) / 60);
const java = getTrack('java');

/** Facts of a live track always come from its content. */
const liveFacts = (id: TrackId) => {
  const { lessons, modules: list } = getTrack(id);
  return {
    status: 'live' as const,
    hours: Math.round(lessons.reduce((sum, { lesson }) => sum + lesson.minutes, 0) / 60),
    lessons: lessons.length,
    syllabus: list.map((m) => m.title),
    href: `#/course/${id}`,
  };
};

const catalog: Course[] = [
  {
    id: 'fullstack',
    title: 'Full Stack מהיסוד ועד Senior',
    subtitle: 'המסלול המלא: Web, TypeScript, Node.js, PostgreSQL, React, Real-Time, Queues, AI ו-Cloud',
    description:
      'מסלול שמתחיל מאפס – איך האינטרנט עובד – ומגיע עד הנושאים שמבדילים מפתח בכיר: מערכות בזמן אמת, ארכיטקטורה מבוססת אירועים, שילוב LLM במוצר ו-Kubernetes. כל שיעור עם אנלוגיה, קוד, טעויות נפוצות, תרגיל ומבחן.',
    status: 'live',
    category: 'פיתוח',
    level: 'מתחיל ← Senior',
    hours: fullstackHours,
    lessons: allLessons.length,
    icon: 'layers',
    tags: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Kafka', 'LLM', 'Kubernetes'],
    syllabus: modules.map((m) => m.title),
    href: '#/course/fullstack',
  },
  {
    id: 'java',
    title: 'Java מאפס ועד Backend',
    subtitle: 'מ-Hello World ועד שירות ספרייה עם API, בדיקות ומקביליות',
    description: 'מסלול מעשי בעברית עם JDK 21: יסודות השפה, מודלים, Collections, Streams, בדיקות, מקביליות ופרויקט Backend.',
    status: 'live',
    category: 'פיתוח',
    level: 'מתחיל ← מתקדם',
    hours: Math.round(java.lessons.reduce((sum, { lesson }) => sum + lesson.minutes, 0) / 60),
    lessons: java.lessons.length,
    icon: 'terminal',
    tags: ['Java', 'JDK 21', 'JVM', 'Backend', 'HTTP'],
    syllabus: java.modules.map((m) => m.title),
    href: '#/course/java',
  },
  {
    id: 'ai-engineering',
    title: 'AI Engineering: בניית Agents',
    subtitle: 'פלט מובנה, RAG, כלים, לולאת Agent ו-Evals – הכל רץ מקומית',
    description: 'בונים כל רכיב של Agent בקוד: ניהול הקשר, אימות פלט, שליפה עם מקורות, כלים, תקציב צעדים ומדידה. מודל מדומה מחליף את הרשת, ולכן אפשר לתרגל בטיסה.',
    category: 'AI ו-Data',
    level: 'ביניים ← מתקדם',
    icon: 'bot',
    tags: ['LLM', 'RAG', 'Agents', 'Evals'],
    ...liveFacts('ai-engineering'),
  },
  {
    id: 'system-design',
    title: 'System Design לראיונות',
    subtitle: 'מ-URL Shortener ועד מערכות בקנה מידה של מיליוני משתמשים',
    description: 'מסגרת עבודה לשאלות System Design: הערכות גודל, Caching, Sharding, Queues, Consistency – עם 20 תרחישים מלאים.',
    status: 'soon',
    category: 'קריירה',
    level: 'ביניים ← מתקדם',
    hours: 12,
    lessons: 20,
    icon: 'network',
    tags: ['Scalability', 'Caching', 'Sharding', 'CAP'],
    syllabus: ['מסגרת עבודה לראיון', 'Load Balancing ו-Caching', 'Databases: Replication ו-Sharding', 'Consistency ו-CAP', 'Queues ו-Streams', '20 תרחישים מלאים'],
  },
  {
    id: 'algorithms',
    title: 'אלגוריתמים ומבני נתונים',
    subtitle: 'הכנה לשאלות קוד בראיונות – בשפה פשוטה',
    description: 'Big-O, Hash Maps, Two Pointers, Sliding Window, עצים, גרפים ותכנון דינמי, עם תרגיל שנבדק אוטומטית בכל שיעור.',
    category: 'קריירה',
    level: 'מתחיל ← מתקדם',
    icon: 'binary',
    tags: ['Big-O', 'Trees', 'Graphs', 'DP'],
    ...liveFacts('algorithms'),
  },
  {
    id: 'python-data',
    title: 'Python וניתוח נתונים',
    subtitle: 'מפונקציה ראשונה ועד דוח נתונים אמין',
    description: 'Python מהיסוד, CSV, שגיאות, Classes, סטטיסטיקה ו-Generators. הקוד רץ בדפדפן, בלי התקנה, עם הספרייה הסטנדרטית.',
    category: 'AI ו-Data',
    level: 'מתחיל ← ביניים',
    icon: 'chart',
    tags: ['Python', 'CSV', 'Statistics'],
    ...liveFacts('python-data'),
  },
  {
    id: 'cloud-devops',
    title: 'Cloud ו-DevOps מתקדם',
    subtitle: 'AWS, Terraform, CI/CD ו-Kubernetes ב-Production',
    description: 'Infrastructure as Code, Pipelines של CI/CD, Kubernetes מתקדם, Observability ועלויות ענן – איך מריצים מערכות אמיתיות.',
    status: 'soon',
    category: 'תשתיות',
    level: 'ביניים ← מתקדם',
    hours: 15,
    lessons: 26,
    icon: 'cloud',
    tags: ['AWS', 'Terraform', 'CI/CD', 'Kubernetes'],
    syllabus: ['יסודות AWS', 'Terraform ו-IaC', 'CI/CD עם GitHub Actions', 'Kubernetes ב-Production', 'Observability ו-SRE', 'ניהול עלויות ענן'],
  },
  {
    id: 'security',
    title: 'Cybersecurity למפתחים',
    subtitle: 'OWASP Top 10, Authentication ו-Secure Coding',
    description: 'איך כותבים ובודקים בקרות הגנה: אימות קלט, שאילתות פרמטריות, ניהול סודות, OAuth ו-Threat Modeling.',
    status: 'soon',
    category: 'אבטחה',
    level: 'ביניים',
    hours: 10,
    lessons: 18,
    icon: 'shield',
    tags: ['OWASP', 'OAuth', 'XSS', 'Threat Modeling'],
    syllabus: ['גבולות אמון וסיכוני אפליקציה', 'בקרות הגנה ו-OWASP Top 10', 'Authentication ו-OAuth', 'ניהול סודות והצפנה', 'Secure Code Review', 'Threat Modeling'],
  },
  {
    id: 'react-native',
    title: 'Mobile עם React Native',
    subtitle: 'אפליקציות iOS ו-Android עם הידע שכבר יש לך ב-React',
    description: 'Expo, ניווט, אחסון מקומי, Push Notifications, ביצועים ופרסום לחנויות – מאפליקציה ראשונה ועד App Store.',
    status: 'soon',
    category: 'פיתוח',
    level: 'ביניים',
    hours: 12,
    lessons: 22,
    icon: 'smartphone',
    tags: ['React Native', 'Expo', 'iOS', 'Android'],
    syllabus: ['Expo ואפליקציה ראשונה', 'Navigation', 'State ואחסון מקומי', 'עבודה עם API', 'Push Notifications', 'פרסום לחנויות'],
  },
  {
    id: 'data-engineering',
    title: 'SQL ו-Data Engineering',
    subtitle: 'מ-SELECT ראשון ועד Pipeline שאפשר להריץ שוב',
    description: 'שאילתות, JOIN, CTE, Window Functions, סכמה, UPSERT ופרויקט הכנסות יומי, על מסד SQLite שרץ בדפדפן.',
    category: 'AI ו-Data',
    level: 'מתחיל ← מתקדם',
    icon: 'database',
    tags: ['SQL', 'Window Functions', 'ETL'],
    ...liveFacts('data-engineering'),
  },
  {
    id: 'linux',
    title: 'Linux ו-Terminal לעומק',
    subtitle: 'להרגיש בבית בשורת הפקודה',
    description: 'Filesystem, הרשאות, Processes, Networking, Bash Scripting ו-SSH – הכלים שכל מפתח ו-DevOps משתמש בהם כל יום.',
    status: 'soon',
    category: 'תשתיות',
    level: 'מתחיל',
    hours: 8,
    lessons: 16,
    icon: 'terminal',
    tags: ['Linux', 'Bash', 'SSH', 'Networking'],
    syllabus: ['Filesystem והרשאות', 'Processes ו-Signals', 'Bash Scripting', 'Networking בסיסי', 'SSH ועבודה מרחוק', 'אוטומציה יומיומית'],
  },
  {
    id: 'ml-deep',
    title: 'Deep Learning מעשי',
    subtitle: 'Neural Networks, PyTorch ו-Transformers',
    description: 'איך רשתות נוירונים לומדות, PyTorch מהיסוד, CNN, Transformers ו-Fine-tuning של מודלים קיימים.',
    status: 'soon',
    category: 'AI ו-Data',
    level: 'מתקדם',
    hours: 20,
    lessons: 30,
    icon: 'brain',
    tags: ['PyTorch', 'Transformers', 'Fine-tuning'],
    syllabus: ['איך רשת נוירונים לומדת', 'PyTorch מהיסוד', 'CNN ותמונות', 'Transformers מבפנים', 'Fine-tuning', 'הרצה ב-Production'],
  },
  {
    id: 'ui-design',
    title: 'UI/UX Design למפתחים',
    subtitle: 'לעצב ממשקים שנראים מקצועיים – בלי להיות מעצב',
    description: 'עקרונות עיצוב, טיפוגרפיה, צבע, Spacing, Design Systems, נגישות ואנימציות – עם Tailwind ו-Figma.',
    status: 'soon',
    category: 'עיצוב',
    level: 'מתחיל',
    hours: 9,
    lessons: 16,
    icon: 'palette',
    tags: ['Figma', 'Tailwind', 'Design Systems', 'A11y'],
    syllabus: ['עקרונות עיצוב בסיסיים', 'טיפוגרפיה וצבע', 'Layout ו-Spacing', 'Design Systems', 'נגישות', 'Micro-interactions ואנימציה'],
  },
];

/** Open courses come first. */
export const courses = [...catalog].sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live'));

export const CATEGORIES: ('הכל' | CourseCategory)[] = ['הכל', 'פיתוח', 'AI ו-Data', 'תשתיות', 'קריירה', 'אבטחה', 'עיצוב'];

export const platformStats = {
  lessons: academyLessons.length,
  modules: TRACK_IDS.reduce((sum, id) => sum + getTrack(id).modules.length, 0),
  quizQuestions: academyLessons.reduce((a, x) => a + x.lesson.quiz.length, 0),
  terms: glossary.length,
  exercises: academyLessons.length,
  labs: lessonLabs.length,
  comparisons: comparisons.length,
  interview: interviewQA.length + scenarios.length,
  courses: courses.length,
};
