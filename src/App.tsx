import { lazy, Suspense, useEffect, useRef, type CSSProperties } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  ArrowRight, BookOpen, Braces, ChevronLeft, ChevronRight, ClipboardCheck,
  Code2, Ellipsis, House, Layers, ListChecks, Moon, Target,
  RotateCcw, Settings2, Sun, Timer,
} from 'lucide-react'
import { lessons, lecturePath, practicePath, quizPath } from './content/catalog'
import { subjects, type Subject } from './content/schema'
import { completed, localDay, useProgress } from './store/progress'
import { SidebarResize } from './components/SidebarResize'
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
  { to: '/subjects', text: 'Предметы', icon: Layers },
  { to: '/practice', text: 'Практика', icon: Code2 },
  { to: '/training', text: 'Тренировки', icon: Target },
  { to: '/mistakes', text: 'Мои ошибки', icon: RotateCcw },
  { to: '/settings', text: 'Настройки', icon: Settings2 },
]

const crumbNames: Record<string, string> = {
  subjects: 'Предметы', lectures: 'Лекция', practice: 'Практика', quiz: 'Проверка знаний',
  mistakes: 'Мои ошибки', settings: 'Настройки', study: 'Короткое занятие', more: 'Ещё',
  oral: 'Устная тренировка', lab: 'Лаборатория C#',
  'lecture-tests': 'Тесты по лекциям',
  training: 'Тренировки',
}

export default function App() {
  const { pathname } = useLocation()
  const shell = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const previousPage = useRef(pathname)
  const { state, issue, edit } = useProgress()
  const { hidden, width } = state.sidebar
  const currentSection = crumbNames[pathname.split('/')[1]] ?? 'Главная'
  const sidebarAction = hidden ? 'Развернуть боковую панель' : 'Свернуть боковую панель'

  useEffect(() => {
    if (previousPage.current === pathname) return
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
        {nav.filter((item) => item.to !== '/settings').map(({ to, text, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} aria-label={text} title={text}>
          <Icon size={18} /><span className="nav-label">{text}</span>
        </NavLink>)}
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
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/subjects/:id" element={<SubjectPage />} />
          <Route path="/lectures/:id" element={<Lecture />} />
          <Route path="/practice" element={<PracticeIndex />} />
          <Route path="/practice/:id" element={<Practice />} />
          <Route path="/quiz/:id" element={<Quiz />} />
          <Route path="/lecture-tests/:id" element={<LectureTests />} />
          <Route path="/oral/oaip" element={<OralPractice />} />
          <Route path="/lab/csharp" element={<CSharpLab />} />
          <Route path="/training" element={<Training />} />
          <Route path="/training/project" element={<TrainingProject />} />
          <Route path="/training/task/:id" element={<TrainingTask />} />
          <Route path="/training/ticket/:id" element={<TrainingTicket />} />
          <Route path="/training/review/:skill/:turn" element={<TrainingReview />} />
          <Route path="/study" element={<StudySubjectPicker />} />
          <Route path="/study/:id" element={<Study />} />
          <Route path="/mistakes" element={<Mistakes />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/more" element={<More />} />
          <Route path="*" element={<Missing />} />
        </Routes></Suspense>
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      {[...nav.slice(0, 3), { to: '/more', text: 'Ещё', icon: Ellipsis }].map(({ to, text, icon: Icon }) =>
        <NavLink key={to} to={to} end={to === '/'}><Icon size={20} /><span>{text}</span></NavLink>)}
    </nav>
  </div>
}

function Home() {
  const { state } = useProgress()
  const studied = lessons.reduce((count, lesson) => count + completed(lesson, state), 0)
  const due = Object.values(state.mistakes).filter((entry) => !entry.closed && entry.due <= localDay()).length
  const last = /^\/(lectures|practice|quiz)\/[a-z0-9-]+$/.test(state.last) ? state.last : ''
  return <>
    <section className="welcome">
      <div className="welcome-content">
        <p className="eyebrow"><Timer size={15} /> Короткое занятие</p>
        <h1>Пора за код.</h1>
        <p className="welcome-lead">Разбери тему, реши задачу и проверь себя. На одно занятие хватит 15 минут.</p>
        <div className="button-row">
          <Link className="button primary" to="/study">Позаниматься 15 минут <ArrowRight size={17} /></Link>
          {last && <Link className="button secondary" to={last}>Продолжить</Link>}
        </div>
      </div>
      <div className="welcome-code">
        <span className="code-caption">Пример условия</span>
        <code><b>если</b> балл ≥ 60<br />&nbsp;&nbsp;вывести «Зачёт»<br /><b>иначе</b><br />&nbsp;&nbsp;вывести «Незачёт»</code>
      </div>
    </section>
    <section className="section" aria-labelledby="courses-title">
      <div className="section-heading"><h2 id="courses-title">Дисциплины</h2><span>Тренировочные темы</span></div>
      <SubjectCards study />
    </section>
    <section className="section" aria-labelledby="progress-title">
      <div className="section-heading"><h2 id="progress-title">Мой прогресс</h2></div>
      <div className="stats">
        <div className="stat"><BookOpen size={19} /><div><strong>{studied} <small>из {lessons.length * 2}</small></strong><span>Материалы пройдены</span></div></div>
        <div className="stat"><ClipboardCheck size={19} /><div><strong>{Object.keys(state.results).length}</strong><span>Проверки завершены</span></div></div>
        <Link className="stat stat-link" to="/mistakes"><RotateCcw size={19} /><div><strong>{due}</strong><span>Ошибки к повторению</span></div><ChevronRight size={16} className="stat-arrow" /></Link>
      </div>
    </section>
  </>
}

function Subjects() {
  return <>
    <div className="page-title"><h1>Дисциплины</h1><p>Карта тренировочных тем</p></div>
    <SubjectCards />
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

function SubjectCards({ study = false }: { study?: boolean }) {
  const { state } = useProgress()
  return <div className="subject-grid">
    {(Object.keys(subjects) as Subject[]).map((id) => {
      const topics = lessons.filter((lesson) => lesson.subject === id)
      const progress = topics.reduce((sum, lesson) => sum + completed(lesson, state), 0)
      const Icon = id === 'oaip' ? Braces : ListChecks
      return <article className={'subject-card ' + id} key={id}>
        <div className="subject-header"><span className="subject-icon"><Icon size={23} /></span><span>{topics.length} {topics.length === 1 ? 'тема' : 'тем'}</span></div>
        <h3><Link to={'/subjects/' + id}>{subjects[id].short}</Link></h3>
        <p>{id === 'oaip' ? subjects[id].name : topics[0]?.title}</p>
        <div className="subject-meter"><progress value={progress} max={Math.max(1, topics.length * 2)} aria-label={'Прогресс по ' + subjects[id].short} /><span>{progress}/{topics.length * 2}</span></div>
        <Link className="subject-action" to={study ? '/study/' + id : '/subjects/' + id}>
          {study ? 'Начать занятие' : 'Открыть предмет'}<ArrowRight size={16} />
        </Link>
      </article>
    })}
  </div>
}

function SubjectPage() {
  const { pathname } = useLocation()
  const id = pathname.split('/').at(-1)
  const { state } = useProgress()
  if (id !== 'oaip' && id !== 'mdk-05-01') return <Missing />
  return <>
    <div className="page-title"><h1>{subjects[id].short}</h1><p>{id === 'oaip' ? subjects[id].name : 'Карта тренировочных тем'}</p></div>
    <div className="topic-list">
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
  const Icon = light ? Sun : Moon
  return <button type="button" className="theme-switch" role="switch" aria-label="Светлая тема"
    aria-checked={light} onClick={() => edit((current) => ({
      ...current, theme: current.theme === 'light' ? 'dark' : 'light',
    }))}>
    <Icon className="theme-switch-icon" size={17} aria-hidden="true" />
    <span className="theme-switch-label">{light ? 'Светлая' : 'Тёмная'}</span>
    <span className="theme-track" aria-hidden="true"><span className="theme-thumb" /></span>
  </button>
}

function Settings() {
  return <><div className="page-title"><h1>Настройки</h1></div>
    <section className="panel"><h2>Оформление</h2><div className="settings-theme"><ThemeSwitch /></div></section>
  </>
}

function More() {
  return <><div className="page-title"><h1>Ещё</h1></div><nav className="topic-list" aria-label="Дополнительные разделы">
    {nav.slice(3).map(({ to, text, icon: Icon }) => <Link className="panel entry" to={to} key={to}><Icon size={20} />{text}<ChevronRight size={17} /></Link>)}
  </nav></>
}

function Missing() {
  return <><div className="page-title"><h1>Страница не найдена</h1></div><Link className="button primary" to="/">На главную</Link></>
}

