import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Clock3, Copy, CircleCheck, CircleX, CircleHelp, Lightbulb, RotateCcw } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import Markdown, { type Components } from 'react-markdown'
import { lessons, lecturePath, practicePath, quizPath, quizRoute, type Lesson } from '../content/catalog'
import { subjects } from '../content/schema'
import { quizzes, type QuizDefinition, type QuizQuestion } from '../content/quizCatalog'
import { QuizReviewLink } from '../components/QuizReviewLink'
import { localDay, useProgress } from '../store/progress'
import { dueReviews, queueReview, quizReviewSkill, reviewPath } from '../features/training/review'
import { skills } from '../features/training/tasks'

function LessonHeading({ lesson, label, title, minutes }: {
  lesson: Lesson; label: string; title: string; minutes: number
}) {
  return <header className="page-title learning-title">
    <Link className="back-link" to={'/subjects/' + lesson.subject}><ArrowLeft size={16} /> {subjects[lesson.subject].short}</Link>
    <p className="lesson-meta"><span>{label}</span><span><Clock3 size={15} />{minutes} мин</span></p>
    <h1>{title}</h1>
    <p>{lesson.description}</p>
  </header>
}

function MissingMaterial() {
  return <><div className="page-title"><h1>Материал не найден</h1></div><Link className="button primary" to="/subjects">К дисциплинам</Link></>
}

export function Study() {
  const { id } = useParams()
  const { state } = useProgress()
  const topics = lessons.filter((lesson) => lesson.subject === id)
  const first = topics[0]
  if (!first) return <MissingMaterial />
  const alternate = dueReviews(state.training.reviews, localDay()).find((entry) => skills[entry.skill].subject === id)
  if (alternate) return <Navigate to={reviewPath(alternate.skill, alternate.turn)} replace />
  const lesson = topics.find((topic) => !state.read[topic.lecture.id] || !state.practice[topic.practice.id] || !state.results[topic.quiz.id])
  if (!lesson) return <Navigate to={lecturePath(first)} replace />
  const destination = !state.read[lesson.lecture.id] ? lecturePath(lesson) :
    !state.practice[lesson.practice.id] ? practicePath(lesson) : quizPath(lesson)
  return <Navigate to={destination} replace />
}

function useLastMaterial(path: string) {
  const { edit } = useProgress()
  useEffect(() => {
    edit((state) => state.last === path ? state : { ...state, last: path })
  }, [edit, path])
}

export function Lecture() {
  const { id } = useParams()
  const lesson = lessons.find((entry) => entry.lecture.id === id)
  return lesson ? <Reading key={lesson.id} lesson={lesson} /> : <MissingMaterial />
}

function Reading({ lesson }: { lesson: Lesson }) {
  const { edit, state } = useProgress()
  const [params, setParams] = useSearchParams()
  const section = params.get('section')
  const id = lesson.lecture.id
  const saved = useRef(state.positions[id] ?? 0)
  const markdownComponents = useMemo<Components>(() => ({
    h2: ({ children }) => {
      const heading = lesson.lecture.sections.find((entry) => entry.title === children)
      return <h2 className="lecture-section" id={heading?.id} tabIndex={-1}>{children}</h2>
    },
  }), [lesson.lecture.sections])
  useLastMaterial(lecturePath(lesson))

  useEffect(() => {
    let saveTimer: number | undefined
    let listening = false
    const save = () => {
      const position = saved.current
      edit((current) => ({ ...current, positions: { ...current.positions, [id]: position } }))
    }
    const remember = () => {
      saved.current = window.scrollY
      window.clearTimeout(saveTimer)
      saveTimer = window.setTimeout(save, 160)
    }
    const start = () => {
      const target = section ? document.getElementById(section) : null
      if (target?.classList.contains('lecture-section')) {
        target.scrollIntoView()
        target.focus({ preventScroll: true })
      } else {
        window.scrollTo(0, saved.current)
      }
      saved.current = window.scrollY
      save()
      window.addEventListener('scroll', remember, { passive: true })
      window.addEventListener('pagehide', save)
      listening = true
    }
    const frame = requestAnimationFrame(start)

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(saveTimer)
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', save)
      if (listening) save()
    }
  }, [edit, id, section])

  const read = Boolean(state.read[id])
  return <>
    <LessonHeading lesson={lesson} title={lesson.title} label="Тренировочная лекция" minutes={lesson.lecture.minutes} />
    <div className="reader">
      <article className="panel prose">
        <Markdown skipHtml components={markdownComponents}>{lesson.markdown}</Markdown>
        <div className="button-row reading-actions">
          <button type="button" className={'button ' + (read ? 'secondary' : 'primary')} aria-pressed={read} onClick={() =>
            edit((current) => ({ ...current, read: { ...current.read, [id]: !read } }))}><Check size={17} />{read ? 'Изучено' : 'Отметить как изученное'}</button>
          <Link className="button secondary" to={practicePath(lesson)}>К задаче <ArrowRight size={17} /></Link>
        </div>
      </article>
      <aside className="panel toc"><h2>В этой лекции</h2>{lesson.lecture.sections.map((entry) =>
        <Link key={entry.id} to={lecturePath(lesson, entry.id)} aria-current={section === entry.id ? 'location' : undefined}
          onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
            event.preventDefault()
            if (section !== entry.id) setParams({ section: entry.id })
            else document.getElementById(entry.id)?.scrollIntoView()
          }}>{entry.title}</Link>)}</aside>
    </div>
  </>
}

export function Practice() {
  const { id } = useParams()
  const lesson = lessons.find((entry) => entry.practice.id === id)
  return lesson ? <Exercise key={lesson.id} lesson={lesson} /> : <MissingMaterial />
}

function Exercise({ lesson }: { lesson: Lesson }) {
  const practice = lesson.practice
  const { state, edit } = useProgress()
  const [hint, setHint] = useState(false)
  const [solution, setSolution] = useState(false)
  const [copy, setCopy] = useState('')
  useLastMaterial(practicePath(lesson))
  const result = state.practice[practice.id]

  function reveal(next: boolean, update: (open: boolean) => void) {
    update(next)
    if (next && !result) {
      edit((current) => ({ ...current, helped: { ...current.helped, [practice.id]: true } }))
    }
  }

  return <>
    <LessonHeading lesson={lesson} title={practice.title} label="Тренировочное задание" minutes={practice.minutes} />
    <article className="panel prose exercise">
      <p className="meta">{practice.difficulty} уровень</p>
      <h2>Условие</h2><p>{practice.prompt}</p>
      <dl className="details">
        <div><dt>Цель</dt><dd>{practice.goal}</dd></div>
        <div><dt>Входные данные</dt><dd>{practice.input}</dd></div>
        <div><dt>Ожидаемый результат</dt><dd>{practice.output}</dd></div>
      </dl>
      <div className="button-row">
        <button className="button secondary" aria-expanded={hint} aria-controls="hint" onClick={() => reveal(!hint, setHint)}><Lightbulb size={17} /> {hint ? 'Скрыть подсказку' : 'Показать подсказку'}</button>
        <button className="button secondary" aria-expanded={solution} aria-controls="solution" onClick={() => reveal(!solution, setSolution)}>{solution ? 'Скрыть решение' : 'Показать решение'}</button>
      </div>
      <div id="hint" hidden={!hint} className="feedback"><h3>Подсказка</h3><p>{practice.hint}</p></div>
      <div id="solution" hidden={!solution} className="feedback"><h3>Разбор решения</h3><p>{practice.solution}</p><pre><code>{practice.code}</code></pre>
        <button className="button secondary" onClick={async () => {
          try {
            await navigator.clipboard.writeText(practice.code)
            setCopy('Скопировано')
          } catch {
            setCopy('Выдели и скопируй текст вручную.')
          }
        }}><Copy size={16} /> Скопировать пример</button><span className="copy-status" role="status">{copy}</span>
      </div>
      <div className="button-row reading-actions">
        {result ? <p className="result-label" role="status"><Check size={17} /> Выполнено {result === 'solo' ? 'самостоятельно' : 'с помощью'}</p> :
          <button className="button primary" onClick={() => edit((current) => ({
            ...current, practice: { ...current.practice, [practice.id]: current.helped[practice.id] ? 'helped' : 'solo' },
          }))}><Check size={17} /> Отметить как выполненное</button>}
        <Link className="button secondary" to={quizPath(lesson)}>Проверить себя <ArrowRight size={16} /></Link>
      </div>
    </article>
  </>
}

export function Quiz() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { state } = useProgress()
  const quiz = quizzes.find((entry) => entry.id === id)
  if (!quiz) return <MissingMaterial />
  const repeat = quiz.questions.find((question) => question.id === params.get('repeat'))
  const due = params.get('due')
  if (params.has('repeat')) {
    if (!repeat || !due || !/^\d{4}-\d{2}-\d{2}$/.test(due)) return <Navigate to="/mistakes" replace />
    const mistake = state.mistakes[repeat.id]
    const attemptKey = 'repeat-' + repeat.id + '-' + due
    const hasAnswer = Boolean(state.active[attemptKey]?.[repeat.id])
    if (!hasAnswer && (!mistake || mistake.closed || mistake.due !== due || due > localDay())) {
      return <Navigate to="/mistakes" replace />
    }
    return <Checkup key={attemptKey} quiz={quiz} repeat={repeat} attemptKey={attemptKey} />
  }
  return <Checkup key={quiz.id} quiz={quiz} attemptKey={quiz.id} />
}

const unknown = 'unknown-answer'

export function Checkup({ quiz, repeat, attemptKey, courseExit, nextLesson }: { quiz: QuizDefinition; repeat?: QuizQuestion; attemptKey: string; courseExit?: string; nextLesson?: string }) {
  const { state, edit } = useProgress()
  const reduceMotion = useReducedMotion()
  const id = quiz.id
  const bank = repeat ? [repeat] : quiz.questions
  const answers = state.active[attemptKey] ?? (!repeat ? state.results[id] : undefined) ?? {}
  const [selection, setSelection] = useState('')
  const [review, setReview] = useState<string>()
  const heading = useRef<HTMLHeadingElement>(null)
  const question = bank.find((entry) => !answers[entry.id])
  const reviewed = bank.find((entry) => entry.id === review)
  const finished = !question
  useLastMaterial(quizRoute(id))
  useEffect(() => {
    heading.current?.focus()
  }, [question?.id, reviewed?.id])

  function submit(answer: string) {
    if (!question) return
    const next = { ...answers, [question.id]: answer }
    edit((current) => {
      if (current.active[attemptKey]?.[question.id]) return current
      const previous = current.mistakes[question.id]
      const mistakes = { ...current.mistakes }
      const skill = quizReviewSkill(question.id)
      const wrong = answer !== question.answer
      if (wrong) {
        mistakes[question.id] = { answer, misses: (previous?.misses ?? 0) + 1, due: localDay(1), closed: false }
      } else if (previous && previous.due <= localDay()) {
        mistakes[question.id] = { ...previous, closed: true }
      }
      const passed = !repeat && bank.every((entry) => next[entry.id] === entry.answer)
      return {
        ...current,
        course: passed ? { ...current.course, passedQuizzes: { ...current.course.passedQuizzes, [id]: true }, passedQuizSizes: { ...current.course.passedQuizSizes, [id]: bank.length } } : current.course,
        active: { ...current.active, [attemptKey]: next },
        mistakes,
        training: wrong && skill ? {
          ...current.training, reviews: queueReview(current.training.reviews, skill, localDay(1)),
        } : current.training,
        results: !repeat && bank.every((entry) => next[entry.id]) ? { ...current.results, [id]: next } : current.results,
      }
    })
    setSelection('')
    setReview(question.id)
  }

  function restart() {
    edit((current) => ({ ...current, active: { ...current.active, [attemptKey]: {} } }))
    setReview(undefined)
    setSelection('')
  }

  const correctCount = bank.filter((entry) => answers[entry.id] === entry.answer).length
  const reviewAnswer = reviewed && answers[reviewed.id]
  return <>
    {!courseExit && <header className="page-title learning-title">
      <Link className="back-link" to={quiz.backPath}><ArrowLeft size={16} />
        {quiz.backPath.startsWith('/lecture-tests/') ? 'К тестам по лекциям' : subjects[quiz.subject].short}
      </Link>
      <p className="lesson-meta"><span>{quiz.label}</span><span><Clock3 size={15} />{repeat ? 1 : quiz.minutes} мин</span></p>
      <h1>{repeat ? 'Повторение вопроса' : quiz.title}</h1>
      {quiz.description && <p>{quiz.description}</p>}
    </header>}
    {!repeat && question && !reviewed && Object.keys(answers).length > 0 && <div className="quiz-resume">
      <p>Продолжаем сохранённую попытку · отвечено {bank.filter((entry) => answers[entry.id]).length} из {bank.length}</p>
      <button className="button secondary" onClick={restart}>Начать заново</button>
    </div>}
    {reviewed ? <motion.section className={'panel check-panel answer-review ' + (reviewAnswer === reviewed.answer ? 'answer-correct' : 'answer-wrong')} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16 }}>
      <div className="answer-verdict" role="status">
        {reviewAnswer === reviewed.answer ? <CircleCheck size={36} aria-hidden="true" /> : reviewAnswer === unknown ? <CircleHelp size={36} aria-hidden="true" /> : <CircleX size={36} aria-hidden="true" />}
        <div><h2 tabIndex={-1} ref={heading}>{reviewAnswer === reviewed.answer ? 'Правильный ответ!' : reviewAnswer === unknown ? 'Разберём этот вопрос' : 'Неверный ответ'}</h2>
          <p>{reviewAnswer === reviewed.answer ? 'Ты всё понял. Можно двигаться дальше.' : 'Посмотри правильный вариант и объяснение ниже.'}</p></div>
      </div>
      <h3 className="answer-question">{reviewed.text}</h3>
      <dl className="answer-comparison">
        <div><dt>Твой ответ</dt><dd>{reviewed.options.find((option) => option.id === reviewAnswer)?.text ?? 'Не знаю'}</dd></div>
        {reviewAnswer !== reviewed.answer && <div className="answer-expected"><dt><Check size={17} aria-hidden="true" /> Правильный ответ</dt><dd>{reviewed.options.find((option) => option.id === reviewed.answer)?.text}</dd></div>}
      </dl>
      <div className="answer-explanation"><h3>Почему так</h3><p>{reviewed.explanation}</p></div>
      <div className="button-row">
        <button className="button primary" onClick={() => setReview(undefined)}>{finished ? 'Посмотреть результат теста' : 'Следующий вопрос'} <ArrowRight size={16} /></button>
        <QuizReviewLink path={reviewed.reviewPath} /></div>
    </motion.section> : finished ? <section className="panel check-panel">
      <h2 className="check-result" tabIndex={-1} ref={heading}><strong>{correctCount}<small> из {bank.length}</small></strong><span>верных ответов</span></h2>
      <ul className="answer-summary">{bank.map((entry) => <li key={entry.id}>
        <div><span className={answers[entry.id] === entry.answer ? 'correct' : 'incorrect'}>
          {answers[entry.id] === entry.answer ? '✓ Верно' : answers[entry.id] === unknown ? '○ Не знаю' : '✕ Ошибка'}
        </span><strong>{entry.text}</strong>
          <p>Твой ответ: {entry.options.find((option) => option.id === answers[entry.id])?.text ?? 'Не знаю'}</p>
          {answers[entry.id] !== entry.answer && <p>Правильный ответ: {entry.options.find((option) => option.id === entry.answer)?.text}</p>}
          <p>{entry.explanation}</p></div>
        <QuizReviewLink path={entry.reviewPath} iconOnly />
      </li>)}</ul>
      <div className="button-row">{nextLesson && <Link className="button primary" to={nextLesson}>Следующий урок <ArrowRight size={16} /></Link>}{courseExit && <Link className={nextLesson ? "button secondary" : "button primary"} to={courseExit}>К маршруту</Link>}<Link className={courseExit ? "button secondary" : "button primary"} to="/mistakes">Мои ошибки <ChevronRight size={16} /></Link>
        {!repeat && <button className="button secondary" onClick={restart}><RotateCcw size={16} /> Пройти ещё раз</button>}</div>
    </section> : <section className="panel check-panel">
      <p className="meta">Вопрос {bank.filter((entry) => answers[entry.id]).length + 1} из {bank.length}</p>
      <h2 tabIndex={-1} ref={heading}>{question.text}</h2>
      <form onSubmit={(event) => { event.preventDefault(); if (selection) submit(selection) }}>
        <fieldset className="choices" aria-label="Варианты ответа">
          {question.options.map((option) => <label key={option.id} className={selection === option.id ? 'selected' : ''}>
            <input type="radio" name="answer" value={option.id} checked={selection === option.id} onChange={() => setSelection(option.id)} />{option.text}
          </label>)}
        </fieldset>
        <div className="button-row"><button type="submit" className="button primary" disabled={!selection}>Проверить ответ</button>
          <button type="button" className="button secondary" onClick={() => submit(unknown)}>Не знаю</button></div>
      </form>
    </section>}
  </>
}
