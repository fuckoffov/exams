import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  ArrowRight, BookOpen, Braces, ChevronLeft, ChevronRight,
  Code2, Menu, ChartNoAxesColumn, House, Layers, Moon, Target, GraduationCap, FileText,
   Sun,
} from 'lucide-react'
import { lessons, lecturePath, practicePath, quizPath } from './content/catalog'
import { subjects, type Subject } from './content/schema'
import { coursePath, courseTopics } from './content/course'
import { resumePath } from './features/course/model'
import { completed, localDay, useProgress } from './store/progress'
import { TaskPreview } from './components/TaskPreview'
import { SidebarResize } from './components/SidebarResize'
const LecturePractice = lazy(() => import("./pages/LecturePractice"))
const Lectures = lazy(() => import("./pages/Lectures"))
const LectureReader = lazy(() => import("./pages/LectureReader"))
const Exam = lazy(() => import("./pages/Exam"))
const Cheatsheets = lazy(() => import("./pages/Cheatsheets"))
const VisualStudioTasks = lazy(() => import('./pages/VisualStudioTasks'))
const Course = lazy(() => import('./pages/Course').then((module) => ({ default: module.Course })))
const CourseProfile = lazy(() => import('./pages/Course').then((module) => ({ default: module.CourseProfile })))
const Lecture = lazy(() => import('./pages/Learning').then((module) => ({ default: module.Lecture })))
const Practice = lazy(() => import('./pages/Learning').then((module) => ({ default: module.Practice })))
const Quiz = lazy(() => import('./pages/Learning').then((module) => ({ default: module.Quiz })))
const Study = lazy(() => import('./pages/Learning').then((module) => ({ default: module.Study })))
const OralPractice = lazy(() => import('./pages/OralPractice'))
const CSharpLab = lazy(() => import('./pages/CSharpLab'))
const LectureTests = lazy(() => import('./pages/QuizLibrary').then((module) => ({ default: module.LectureTests })))
const Mistakes = lazy(() => import('./pages/QuizLibrary').then((module) => ({ default: module.Mistakes })))
const Training = lazy(() => import('./pages/Training').then((module) => ({ default: module.Training })))
const TrainingProject = lazy(() => import('./pages/Training').then((module) => ({ default: module.TrainingProject })))
const TrainingTask = lazy(() => import('./pages/Training').then((module) => ({ default: module.TrainingTask })))
const TrainingTicket = lazy(() => import('./pages/Training').then((module) => ({ default: module.TrainingTicket })))
const TrainingReview = lazy(() => import('./pages/Training').then((module) => ({ default: module.TrainingReview })))

const nav = [
  { to: '/', text: 'Главная', icon: House },
  { to: '/subjects', text: 'Темы', icon: Layers },
  { to: '/training', text: 'Практика', icon: Code2 },

]

const personalLinks = [
  { to: '/lectures', text: 'Лекции и конспекты', icon: BookOpen },
  { to: '/lab/csharp', text: 'Лаборатория C#', icon: Code2 },
  { to: '/exam', text: 'Экзамен', icon: GraduationCap },
  { to: '/cheatsheets', text: 'Шпаргалки', icon: FileText },
  { to: '/profile', text: 'Мой прогресс', icon: ChartNoAxesColumn },
]

function PersonalLinks() {
  return <>{personalLinks.map(({ to, text, icon: Icon }) =>
    <NavLink key={to} to={to} aria-label={text} title={text}><Icon size={18} /><span className="nav-label">{text}</span></NavLink>)}</>
}

const crumbNames: Record<string, string> = {
  subjects: 'Темы', lectures: 'Лекции и конспекты', reading: 'Чтение лекции', practice: 'Практика', quiz: 'Проверка знаний',
  mistakes: 'Мои ошибки', study: 'Короткое занятие', more: 'Ещё',
  oral: 'Устная тренировка', lab: 'Лаборатория C#',
  'lecture-tests': 'Тесты по лекциям',
  training: 'Практика', course: 'Маршрут', profile: 'Мой прогресс', exam: 'Экзамен', cheatsheets: 'Шпаргалки',
}

export default function App() {
  const { pathname } = useLocation()
  const shell = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const previousPage = useRef(pathname)
  const { state, issue, edit } = useProgress()
  const { hidden, width } = state.sidebar
  const currentSection = crumbNames[pathname.split('/')[1]] ?? 'Главная'
  const sidebarAction = hidden ? 'Развернуть боковую панель' : 'Свернуть боковую панель'

  useEffect(() => {
    if (previousPage.current === pathname) return
    menu.current?.close()
    previousPage.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'light' ? '#f6f7fa' : '#0b0d12')
  }, [state.theme])

  return <div ref={shell} className={hidden ? 'shell sidebar-collapsed' : 'shell'}
    style={{ '--sidebar-size': width + 'px' } as CSSProperties}>
    <a className="skip" href="#main" onClick={(event) => {
      event.preventDefault()
      main.current?.focus()
    }}>К содержанию</a>
    <aside id="desktop-sidebar" className="sidebar">
      <div className="sidebar-header">
        <Link to="/" className="brand" aria-label="ExamCode, главная"><span className="brand-icon"><Braces size={21} /></span><span className="nav-label">ExamCode</span></Link>
        <button type="button" className="sidebar-toggle" aria-label={sidebarAction} title={sidebarAction}
          aria-expanded={!hidden} aria-controls="desktop-navigation"
          onClick={() => edit((current) => ({
            ...current, sidebar: { ...current.sidebar, hidden: !current.sidebar.hidden },
          }))}>
          {hidden ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
        </button>
      </div>
      <nav id="desktop-navigation" aria-label="Основная навигация" className="desktop-nav">
        {nav.map(({ to, text, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} aria-label={text} title={text}>
          <Icon size={18} /><span className="nav-label">{text}</span>
        </NavLink>)}
      </nav>
      <nav className="desktop-nav personal-nav" aria-label="Личное">
        <PersonalLinks />
      </nav>
      <div className="sidebar-footer"><ThemeSwitch /></div>
    </aside>
    {!hidden && <SidebarResize shell={shell} width={width}
      onResize={(nextWidth) => edit((current) => ({
        ...current, sidebar: { ...current.sidebar, width: nextWidth },
      }))} />}
    <div className="workspace">
      <header className="topbar">
        <Link to="/" className="mobile-brand brand"><span className="brand-icon"><Braces size={19} /></span>ExamCode</Link>
        <div className="breadcrumb">{pathname === '/' ? 'Главная' : <><Link to="/">Главная</Link><ChevronRight size={14} />{currentSection}</>}</div>
      </header>
      <main id="main" className="page" ref={main} tabIndex={-1}>
        {issue && <p className="notice" role="status">{issue}</p>}
        <Suspense fallback={<p role="status">Открываем материал…</p>}><Routes>
          <Route path="/" element={<Home />} />
          <Route path="/course/:subject/:topic?" element={<Course />} />
          <Route path="/lectures" element={<Lectures />} />
          <Route path="/reading/:id" element={<LectureReader />} />
          <Route path="/exam" element={<Exam />} />
          <Route path="/cheatsheets" element={<Cheatsheets />} />
          <Route path="/profile" element={<><header className="page-title"><h1>Мой прогресс</h1><p>Результаты на этом устройстве</p></header><div className="topic-list"><CourseProfile /></div></>} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/subjects/:id" element={<SubjectPage />} />
          <Route path="/lectures/:id" element={<Lecture />} />
          <Route path="/practice" element={<PracticeIndex />} />
          <Route path="/practice/:id" element={<Practice />} />
          <Route path="/quiz/:id" element={<Quiz />} />
          <Route path="/lecture-tests/:id" element={<LectureTests />} />
          <Route path="/oral/oaip" element={<OralPractice />} />
          <Route path="/lab/csharp" element={<CSharpLab />} />
          <Route path="/practice/lectures" element={<LecturePractice />} />
          <Route path="/practice/visual-studio" element={<VisualStudioTasks />} />
          <Route path="/training" element={<Training />} />
          <Route path="/training/project" element={<TrainingProject />} />
          <Route path="/training/task/:id" element={<TrainingTask />} />
          <Route path="/training/ticket/:id" element={<TrainingTicket />} />
          <Route path="/training/review/:skill/:turn" element={<TrainingReview />} />
          <Route path="/study" element={<StudySubjectPicker />} />
          <Route path="/study/:id" element={<Study />} />
          <Route path="/mistakes" element={<Mistakes />} />
          <Route path="/more" element={<More />} />
          <Route path="*" element={<Missing />} />
        </Routes></Suspense>
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      {nav.map(({ to, text, icon: Icon }) =>
        <NavLink key={to} to={to} end={to === '/'}><Icon size={20} /><span>{text}</span></NavLink>)}
      <button aria-controls="personal-menu" aria-expanded={menuOpen} onClick={() => menu.current?.showModal()}><Menu size={20} />Меню</button>
    </nav>
    <dialog id="personal-menu" ref={menu} className="personal-drawer" aria-label="Личное меню" onToggle={(event) => setMenuOpen(event.currentTarget.open)}>
      <button className="button secondary" onClick={() => menu.current?.close()}>Закрыть меню</button>
      <nav className="desktop-nav personal-nav" onClick={() => menu.current?.close()}><PersonalLinks /></nav>
      <ThemeSwitch />
    </dialog>
  </div>
}

function Home() {
  const { state } = useProgress()
  const last = courseTopics.find((topic) => topic.id === state.course.resume)
  const [picked, setPicked] = useState<Subject>()
  const subject = picked ?? last?.quiz.subject ?? 'oaip'
  const path = resumePath(subject, state)
  const topic = courseTopics.find((item) => path.split('?')[0].endsWith('/' + item.id))
  const step = path.endsWith('?step=2') ? 2 : topic ? state.course.topics[topic.id]?.step ?? 0 : 0
  const returning = Boolean(state.course.subjects[subject]?.resume)
  const due = Object.values(state.mistakes).filter((entry) => !entry.closed && entry.due <= localDay()).length
  const quickLinks = [
    [coursePath(subject), 'Все темы предмета'], ['/training/ticket/' + subject, 'Решить билет'],
    [coursePath(subject) + '/mock', 'Пробный вариант'], ['/practice/lectures?subject=' + subject, 'Задачи по теме'],
  ]
  return <>
    <section className="welcome course-welcome"><div className="welcome-content">
      <p className="eyebrow">Подготовка к экзамену</p><h1>{returning ? 'Продолжим занятие.' : 'Давай начнём.'}</h1>
      <div className="button-row exam-picker" role="group" aria-label="Предмет">{(Object.keys(subjects) as Subject[]).map((id) =>
        <button key={id} className="button secondary" aria-pressed={subject === id} onClick={() => setPicked(id)}>
          {id === 'oaip' ? 'ОАИП · C#' : subjects[id].short}</button>)}</div>
      <h2>{topic?.quiz.title ?? 'Пробный вариант'}</h2>
      <p className="welcome-lead">{returning && topic ? 'Шаг ' + (step + 1) + ' из 4 · ' + ['Объяснение','Пример','Задание','Мини-тест'][step] :
        subject === 'oaip' ? 'Запусти первую программу и выведи своё имя.' : 'Определи стадию жизненного цикла на примере системы записи.'}</p>
      <div className="button-row"><Link className="button primary" to={path}>{!topic ? 'Открыть вариант' : returning ? 'Продолжить занятие' : 'Начать заниматься'} <ArrowRight size={17} /></Link>
        {due > 0 && <Link to="/mistakes">Повторить ошибки · {due}</Link>}</div>
    </div><aside className="home-preview"><TaskPreview subject={subject} />
      <div className="lesson-step-strip">{['Разобраться', 'Посмотреть пример', 'Решить', 'Проверить'].map((label, index) =>
        <span key={label} className={index === step ? 'current-step' : ''}>{index + 1}. {label}</span>)}</div>
    </aside></section>
    <details className="start-options"><summary>Уже знаешь основы?</summary>
      <p>Пройди 10 вопросов и получи рекомендацию по темам. Можно начать занятия сразу.</p>
      <Link to={coursePath(subject) + '/diagnostic'}>Проверить свой уровень</Link>
    </details>
    <section className="section" aria-labelledby="quick-title">
      <div className="section-heading"><h2 id="quick-title">Быстрая подготовка</h2></div>
      <div className="quick-actions">{quickLinks.map(([to, label], index) => <Link className="quick-action" to={to} key={to}>{[<BookOpen key="topics" size={22} />, <Target key="ticket" size={22} />, <ChartNoAxesColumn key="mock" size={22} />, <Code2 key="study" size={22} />][index]}<span>{label}</span><ArrowRight size={17} /></Link>)}</div>
    </section>
  </>
}

function Subjects() {
  return <>
    <div className="page-title"><h1>Дисциплины</h1><p>Карта тренировочных тем</p></div>
    <div className="subject-overview">{(Object.keys(subjects) as Subject[]).map((id) => <Link className="subject-overview-item" key={id} to={coursePath(id)}>
      <TaskPreview subject={id} /><div><h2>{subjects[id].short}</h2><p>{id === 'oaip' ? 'От первой программы до методов и ООП' : 'От обследования до проектирования информационной системы'}</p><span>Открыть темы <ArrowRight size={16} /></span></div></Link>)}</div>
  </>
}

function StudySubjectPicker() {
  return <>
    <div className="page-title"><h1>Выбери предмет</h1><p>Занятие на 15 минут</p></div>
    <nav className="topic-list" aria-label="Предметы для занятия">
      {Object.entries(subjects).map(([id, subject]) => <Link className="panel entry" key={id} to={'/study/' + id}>
        <h2>{subject.short}</h2><ArrowRight size={20} />
      </Link>)}
    </nav>
  </>
}

function SubjectPage() {
  const { pathname } = useLocation()
  const id = pathname.split('/').at(-1)
  const { state } = useProgress()
  if (id !== 'oaip' && id !== 'mdk-05-01') return <Missing />
  return <>
    <div className="page-title"><h1>{subjects[id].short}</h1><p>{id === 'oaip' ? subjects[id].name : 'Карта тренировочных тем'}</p></div>
    <div className="topic-list">
      <Link className="panel entry" to={coursePath(id)}><h2>Пошаговый маршрут</h2><ArrowRight size={20} /></Link>
      <Link className="panel entry" to={'/training?subject=' + id}>
        <div><h2>Тренировки</h2><p>Задания, билеты и общий проект.</p></div>
        <Target size={20} aria-hidden="true" />
      </Link>
      <Link className="panel entry" to={'/lecture-tests/' + id}>
        <div><h2>Тесты по лекциям</h2><p>Проверь себя по каждой теме курса.</p></div>
        <ArrowRight size={20} aria-hidden="true" />
      </Link>
      {id === 'oaip' && <Link className="panel entry" to="/lab/csharp">
        <div><span className="meta">Консоль и WPF</span><h2>Лаборатория C#</h2></div>
        <Code2 size={20} aria-hidden="true" />
      </Link>}
      {id === 'oaip' && <Link className="panel entry" to="/oral/oaip">
        <div><span className="meta">Подготовка к экзамену</span><h2>Устная тренировка по C#</h2></div>
        <ArrowRight size={20} />
      </Link>}
      {lessons.filter((lesson) => lesson.subject === id).map((lesson) => {
        const progress = completed(lesson, state)
        return <article className="panel" key={lesson.id}>
          <div className="topic-heading"><h2>{lesson.title}</h2><span className="status">{progress === 2 ? 'Изучено' : progress || state.active[lesson.quiz.id] || state.results[lesson.quiz.id] || Object.hasOwn(state.positions, lesson.lecture.id) ? 'В процессе' : 'Не начато'}</span></div>
          <p>{lesson.description}</p>
          <div className="button-row">
            <Link className="button primary" to={lecturePath(lesson)}><BookOpen size={17} /> Открыть лекцию</Link>
            <Link className="button secondary" to={practicePath(lesson)}>Решить задачу</Link>
            <Link className="button secondary" to={quizPath(lesson)}>Проверить себя</Link>
          </div>
        </article>
      })}
    </div>
  </>
}

function PracticeIndex() {
  return <><div className="page-title"><h1>Практика</h1><p>Задачи для самостоятельной подготовки</p></div>
    <div className="topic-list">{lessons.map((lesson) => <Link className="panel entry" key={lesson.id} to={practicePath(lesson)}><div><span className="meta">{subjects[lesson.subject].short} · {lesson.practice.minutes} мин</span><h2>{lesson.practice.title}</h2></div><ArrowRight size={20} /></Link>)}</div>
  </>
}

function ThemeSwitch() {
  const { state, edit } = useProgress()
  const light = state.theme === 'light'
  return <button type="button" className="theme-switch" role="switch" aria-label="Светлая тема"
    aria-checked={light} onClick={() => edit((current) => ({
      ...current, theme: current.theme === 'light' ? 'dark' : 'light',
    }))}>
    <span className="theme-capsule" aria-hidden="true">
      <span className="theme-orb" />
      <Sun className="theme-sun" size={23} strokeWidth={2} />
      <Moon className="theme-moon" size={23} strokeWidth={2} />
    </span>
  </button>
}

function More() {
  return <><div className="page-title"><h1>Ещё</h1></div><nav className="topic-list" aria-label="Дополнительные разделы">
    {personalLinks.map(({ to, text, icon: Icon }) => <Link className="panel entry" to={to} key={to}><Icon size={20} />{text}<ChevronRight size={17} /></Link>)}
  </nav></>
}

function Missing() {
  return <><div className="page-title"><h1>Страница не найдена</h1></div><Link className="button primary" to="/">На главную</Link></>
}
