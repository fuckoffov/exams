import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { coursePath, subjectTopics, topicPath, type CourseTopic } from '../content/course'
import { subjects, type Subject } from '../content/schema'
import { localDay, routeModes, useProgress, type RouteMode, type State } from '../store/progress'
import { examBank, lessonDone, levelFor, modeLabels, repeatDue, resumePath, subjectProgress, updateSubject } from '../features/course/model'
import { useBrowserRunner } from '../features/csharp/browserRunner'
import { CodeEditor } from '../features/csharp/CodeEditor'
import { Checkup } from './Learning'

const steps = ['Объяснение', 'Пример', 'Задание', 'Мини-тест']
const routeText: Record<RouteMode, string> = {
  start: 'Разбери основы по порядку, начиная с первого урока.',
  basics: 'Начни с тем, на которых ошибся, и закрепи их короткими задачами.',
  practice: 'Начни с самостоятельных задач. Открывай объяснения там, где они нужны.',
  exam: 'Начни с пробного варианта. Темы с ошибками остаются в списке повторения.',
}

export function Course() {
  const { subject, topic: slug } = useParams()
  if (subject !== 'oaip' && subject !== 'mdk-05-01') return <Navigate to="/" replace />
  if (slug === 'diagnostic' || slug === 'mock') return <Assessment key={subject + slug} subject={subject} kind={slug} />
  if (!slug) return <CourseIndex subject={subject} />
  const topic = subjectTopics(subject).find((entry) => entry.id === slug)
  return topic ? <GuidedLesson key={slug} topic={topic} /> : <Navigate to={coursePath(subject)} replace />
}

function CourseIndex({ subject }: { subject: Subject }) {
  const { state, edit } = useProgress()
  const [query, setQuery] = useState('')
  const progress = subjectProgress(state, subject)
  const latest = progress.history.at(-1)
  const mode = progress.mode ?? (latest ? levelFor(latest.score) : 'start')
  const base = coursePath(subject)
  const topics = subjectTopics(subject)
  const gaps = topics.filter((topic) => latest?.missed.includes(topic.id) && !lessonDone(topic, state))
  const record = progress.exams.length ? Math.max(...progress.exams.map((exam) => exam.score)) : null
  const won = topics.filter((topic) => state.course.topics[topic.id]?.solved === 'solo' && lessonDone(topic, state))
  const hasProgress = Boolean(progress.resume) || topics.some((topic) => state.course.topics[topic.id])
  return <>
    <header className="page-title"><h1>{subjects[subject].short} · темы</h1>
      <p>Тренировочная карта по лекциям курса ОКЭИ. Задания и уровни предназначены для подготовки.</p>
    </header>
    <section className="panel course-panel">
      <h2>Следующее занятие</h2><details><summary>Настроить подготовку · {modeLabels[mode]}</summary><p>{routeText[mode]}</p>
      {latest && <p>Диагностика от {new Date(latest.date).toLocaleDateString('ru-RU')}, {latest.score} из 10. Рекомендация — «{modeLabels[levelFor(latest.score)]}».</p>}
      <label className="course-field">Мой маршрут
        <select value={mode} onChange={(event) => {
          const selected = routeModes.find((choice) => choice === event.target.value)
          if (selected) edit((current) => updateSubject(current, subject, { ...subjectProgress(current, subject), mode: selected }))
        }}>{routeModes.map((choice) => <option key={choice} value={choice}>{modeLabels[choice]}</option>)}</select>
      </label>
      </details><div className="button-row">
        {mode !== 'exam' && <Link className="button primary" to={resumePath(subject, state)}>{hasProgress ? 'Продолжить урок' : mode === 'start' ? 'Начать с нуля' : 'Начать подготовку'} <ArrowRight size={17} /></Link>}
        <Link className={mode === 'exam' ? 'button primary' : 'button secondary'} to={base + '/mock'}>Пробный вариант</Link>
        {mode === 'exam' && <Link className="button secondary" to={resumePath(subject, state)}>Продолжить урок</Link>}
        <Link className="button secondary" to={base + '/diagnostic'}>{latest ? 'Пройти диагностику заново' : 'Пройти диагностику'}</Link>
      </div>
      {record !== null && <p>Личный рекорд на пробном варианте — {record} из 10.</p>}
      {won.length > 0 && <details><summary>Подтверждённые навыки · {won.length}</summary><ul>{won.map((topic) => <li key={topic.id}>✓ {topic.skill}</li>)}</ul></details>}
    </section>
    {gaps.length > 0 && <section className="section panel course-panel">
      <h2>Что повторить после диагностики</h2>
      <ul>{gaps.map((topic) => <li key={topic.id}><Link to={topicPath(topic) + '?step=0'}>{topic.skill}</Link></li>)}</ul>
    </section>}
    <section className="section topic-list course-directory" aria-label="Темы маршрута">
      <label className="course-field">Найти тему<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {!topics.some((topic) => topic.quiz.title.toLowerCase().includes(query.trim().toLowerCase())) && <p>Тем с таким названием нет.</p>}
      {topics.filter((topic) => topic.quiz.title.toLowerCase().includes(query.trim().toLowerCase())).map((topic) => {
        const saved = state.course.topics[topic.id]
        return <article className="panel course-panel" key={topic.id}>
          <div className="topic-heading"><h2><Link to={topicPath(topic)}>{topic.quiz.title}</Link></h2>
            <span className="status">{lessonDone(topic, state) ? 'Урок пройден' : saved ? 'В процессе' : 'Не начато'}</span></div>
          <p>{topic.skill}</p>
          <details>
            <summary>Задание и проверка</summary><p>{topic.exercise}</p>
            <div className="button-row">
              <Link to={topicPath(topic) + '?step=2'}>К заданию</Link>
              <Link to={topicPath(topic) + '?step=3'}>Мини-тест · {topic.quiz.questions.length} вопроса</Link>
              <Link to={'/reading/' + topic.id}>Конспект и лекция</Link>
            </div>
          </details>
          <ul className="course-status">
            {latest?.missed.includes(topic.id) && !lessonDone(topic, state) && <li>Повторить после диагностики</li>}
            {saved?.read && <li>Прочитано</li>}
            {saved?.solved && <li>{saved.solved === 'solo' ? 'Решено самостоятельно' : 'Решено с подсказкой'}</li>}
            {repeatDue(topic, state) && <li>Пора повторить</li>}
          </ul>
        </article>
      })}
    </section>
  </>
}

type SavedStep = State['course']['topics'][string]
function GuidedLesson({ topic }: { topic: CourseTopic }) {
  const { state, edit } = useProgress()
  const [params, setParams] = useSearchParams()
  const saved = state.course.topics[topic.id]
  const step = params.get('step')
  const viewed = step !== null && /^[0-3]$/.test(step) ? Number(step) : saved?.step ?? 0
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [viewed])
  const base = coursePath(topic.quiz.subject)
  const focusQuestion = topic.quiz.questions.find((question) => question.id === params.get('review'))
  const nextPath = resumePath(topic.quiz.subject, state)
  const subject = topic.quiz.subject
  useEffect(() => {
    if (focusQuestion) return
    edit((current) => {
      const currentSubject = subjectProgress(current, subject)
      const previous = current.course.topics[topic.id]
      if (current.course.resume === topic.id && currentSubject.resume === topic.id && previous?.step === viewed) return current
      const next = updateSubject(current, subject, { ...currentSubject, resume: topic.id })
      return { ...next, course: { ...next.course, resume: topic.id, topics: {
        ...next.course.topics, [topic.id]: { ...previous, step: viewed },
      } } }
    })
  }, [edit, focusQuestion, subject, topic.id, viewed])

  function record(update: Partial<SavedStep>) {
    edit((current) => ({ ...current, course: { ...current.course, topics: {
      ...current.course.topics, [topic.id]: { ...(current.course.topics[topic.id] ?? { step: 0 }), ...update },
    } } }))
  }
  function advance() {
    record({ step: viewed + 1, ...(viewed === 0 ? { read: true } : {}) })
    setParams({ step: String(viewed + 1) })
  }

  return <>
    <header className="page-title"><Link className="back-link" to={base}>← К маршруту</Link>
      <h1>{topic.quiz.title}</h1><p>{topic.skill}</p></header>
    <nav className="course-steps" aria-label="Шаги урока">{steps.map((label, index) =>
      <Link key={label} to={'?step=' + index} aria-current={index === viewed ? 'step' : undefined}
        className={'button ' + (index === viewed ? 'primary' : 'secondary')}>{index + 1}. {label}</Link>)}</nav>
    {viewed === 3 ? <Checkup quiz={{ ...topic.quiz, backPath: base, questions: topic.quiz.questions.map((question) => ({
      ...question, reviewPath: topicPath(topic) + '?step=0&review=' + question.id,
    })) }} attemptKey={topic.quiz.id} courseExit={base}
      nextLesson={lessonDone(topic, state) && !nextPath.endsWith('/mock') ? nextPath : undefined} /> :
      <section className="panel course-panel prose" key={viewed}>
        <h2 tabIndex={-1} ref={heading}>{steps[viewed]}</h2>
        {viewed === 0 && <><p>{topic.explanation}</p>{topic.console && <ConsoleStep topic={topic} example />}
          {focusQuestion && <aside className="feedback"><h3>{focusQuestion.text}</h3><p>{focusQuestion.explanation}</p></aside>}
          <p><Link to={'/reading/' + topic.id}>Читать конспект и полную лекцию →</Link></p></>}
        {viewed === 1 && (topic.console ? <ConsoleStep topic={topic} example /> : <p>{topic.example}</p>)}
        {viewed === 2 && <>
          <p>{topic.exercise}</p>
          {topic.console ? <ConsoleStep topic={topic} draft={saved?.draft} onDraft={(draft) => record({ draft })}
            onSolved={() => record({ solved: saved?.solved ?? (saved?.hint ? 'helped' : 'solo') })} /> :
            <TextExercise topic={topic} draft={saved?.draft} onDraft={(draft) => record({ draft })} onSolved={() => record({ solved: saved?.solved ?? (saved?.hint ? 'helped' : 'solo') })} />}
          <details onToggle={(event) => { if (event.currentTarget.open && !saved?.hint) record({ hint: true }) }}>
            <summary>Подсказка</summary><p>{topic.hint}</p>
          </details>
          {saved?.solved && <p role="status">Задание решено {saved.solved === 'solo' ? 'самостоятельно' : 'с подсказкой'}.</p>}
        </>}
        <div className="button-row"><button className="button primary" onClick={advance}>{viewed === 2 ? 'Проверить знания' : viewed === 0 ? 'Посмотреть пример' : 'Попробовать самому'} <ArrowRight size={17} /></button></div>
      </section>}
  </>
}

function TextExercise({ topic, draft = '', onDraft, onSolved }: {
  topic: CourseTopic; draft?: string; onDraft: (draft: string) => void; onSolved: () => void
}) {
  const [answer, setAnswer] = useState(draft)
  const [result, setResult] = useState<'correct' | 'wrong'>()
  const normalize = (value: string) => value.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ')
  return <form className="course-form" onSubmit={(event) => {
    event.preventDefault()
    const correct = topic.expected.split('|').some((value) => normalize(value) === normalize(answer))
    setResult(correct ? 'correct' : 'wrong')
    if (correct) onSolved()
  }}>
    <label className="course-field">Твой ответ<input value={answer} onChange={(event) => { setAnswer(event.target.value); onDraft(event.target.value); setResult(undefined) }} required /></label>
    <button className="button secondary">Проверить</button>
    {result === 'wrong' && <p role="status">Ответ пока не совпал. {topic.hint} <Link to="?step=0">Открыть объяснение</Link></p>}
  </form>
}

function ConsoleStep({ topic, example = false, draft, onDraft, onSolved }: {
  topic: CourseTopic; example?: boolean; draft?: string; onDraft?: (draft: string) => void; onSolved?: () => void
}) {
  const [code, setCode] = useState(draft ?? (example ? topic.example : ''))
  const [name, setName] = useState('')
  const [expected, setExpected] = useState('')
  const { run, available, start, stop } = useBrowserRunner(true)
  const busy = run?.phase === 'compiling' || run?.phase === 'running'
  const output = run?.output.trim()
  const correct = run?.phase === 'succeeded' && Boolean(expected) && output === expected
  const credited = useRef<string>(undefined)
  useEffect(() => {
    if (correct && run.id !== credited.current) {
      credited.current = run.id
      onSolved?.()
    }
  }, [correct, run, onSolved])
  return <div className="course-form">
    {example ? <p>Нажми «Запустить». Потом поменяй текст между кавычками и запусти снова.</p> :
      <label className="course-field">Какое имя должна вывести программа?<input value={name} onChange={(event) => setName(event.target.value)} /></label>}
    <CodeEditor label="Код C#" value={code} language="csharp" onChange={(value) => { setCode(value); onDraft?.(value) }} />
    <div className="button-row">
      <button className="button secondary" disabled={!available || busy || !code.trim() || (!example && !name.trim())}
        onClick={() => { setExpected(example ? '' : name.trim()); start(code, '') }}>Запустить</button>
      {busy && <button className="button secondary" onClick={() => stop(run.id)}>Остановить</button>}
    </div>
    {!available && <p role="status">Для браузерной консоли открой сайт через localhost или HTTPS.</p>}
    {run && <div className="course-output" role="status">
      {busy && <p>{run.message || 'Программа выполняется…'}</p>}
      {run.phase === 'stopped' && <p>Программа остановлена.</p>}
      {run.phase === 'succeeded' && <><pre>{run.output || 'Программа ничего не вывела.'}</pre>
        {!example && !correct && <p>Программа должна вывести только введённое имя. <Link to="?step=0">Открыть объяснение</Link></p>}</>}
      {!busy && run.message && <p>{run.message}</p>}
      {run.diagnostics && <pre>{run.diagnostics}</pre>}
    </div>}
  </div>
}

function Assessment({ subject, kind }: { subject: Subject; kind: 'diagnostic' | 'mock' }) {
  const { state, edit } = useProgress()
  const [submitted, setSubmitted] = useState<{ score: number; answers: Record<string, string> }>()
  const navigate = useNavigate()
  const progress = subjectProgress(state, subject)
  const draftKey = kind === 'diagnostic' ? 'draft' : 'examDraft'
  const answers = progress[draftKey]
  const bank = examBank(subject, kind)
  const base = coursePath(subject)
  const total = bank.filter(({ question }) => answers[question.id]).length

  function finish() {
    if (total !== bank.length) return
    const missed = bank.filter(({ question }) => answers[question.id] !== question.answer)
    const score = bank.length - missed.length
    const date = new Date().toISOString()
    edit((current) => {
      const currentSubject = subjectProgress(current, subject)
      const mistakes = { ...current.mistakes }
      for (const { question } of missed) {
        mistakes[question.id] = {
          answer: answers[question.id], misses: (mistakes[question.id]?.misses ?? 0) + 1, due: localDay(1), closed: false,
        }
      }
      const updated = { ...current, mistakes }
      if (kind === 'mock') return updateSubject(updated, subject, {
        ...currentSubject, examDraft: {}, exams: [...currentSubject.exams, { date, score, answers }],
      })
      const { mode: _mode, ...rest } = currentSubject
      return updateSubject(updated, subject, {
        ...rest, draft: {}, history: [...rest.history, { date, score, answers, missed: missed.map(({ topic }) => topic.id) }],
      })
    })
    setSubmitted({ score, answers })
  }

  return <>
    <header className="page-title"><Link className="back-link" to={base}>← К маршруту</Link>
      <h1>{kind === 'diagnostic' ? 'Диагностика' : 'Пробный вариант'} · {subjects[subject].short}</h1>
      <p>{kind === 'diagnostic' ? 'Десять вопросов для выбора маршрута. Результат сохраняется на этом устройстве.' : 'Тренировочные вопросы. Балл входит в личную историю.'}</p>
    </header>
    {submitted ? <section className="panel course-panel">
      <h2>{submitted.score} из {bank.length}</h2>
      {kind === 'diagnostic' && <p>Рекомендуем маршрут «{modeLabels[levelFor(submitted.score)]}». {routeText[levelFor(submitted.score)]}</p>}
      <ul className="answer-summary">{bank.filter(({ question }) => submitted.answers[question.id] !== question.answer).map(({ topic, question }) =>
        <li key={question.id}><div><strong>{question.text}</strong><p>{question.explanation}</p><Link to={topicPath(topic) + '?step=0&review=' + question.id}>Повторить тему</Link></div></li>)}</ul>
      <div className="button-row">
        <Link className="button primary" to={base}>К маршруту <ArrowRight size={17} /></Link>
        <button className="button secondary" onClick={() => setSubmitted(undefined)}>Пройти ещё раз</button>
      </div>
    </section> : <form className="topic-list" onSubmit={(event) => { event.preventDefault(); finish() }}>
      {bank.map(({ question }, index) => <fieldset className="panel choices course-question" key={question.id} aria-label={question.text}>
        <h2>{index + 1}. {question.text}</h2>
        {[...question.options, { id: 'unknown-answer', text: 'Не знаю' }].map((option) =>
          <label key={option.id}><input type="radio" name={question.id} checked={answers[question.id] === option.id}
            onChange={() => edit((current) => {
              const previous = subjectProgress(current, subject)
              return updateSubject(current, subject, { ...previous, [draftKey]: { ...previous[draftKey], [question.id]: option.id } })
            })} />{option.text}</label>)}
      </fieldset>)}
      <div className="button-row"><button className="button primary" disabled={total !== bank.length}>Завершить · {total}/{bank.length}</button>
        <button type="button" className="button secondary" onClick={() => navigate(base)}>Вернуться к маршруту</button></div>
    </form>}
  </>
}

export function CourseProfile() {
  return <>{(Object.keys(subjects) as Subject[]).map((subject) => <CourseProfileSubject key={subject} subject={subject} />)}</>
}

function CourseProfileSubject({ subject }: { subject: Subject }) {
  const { state } = useProgress()
  const progress = subjectProgress(state, subject)
  const latest = progress.history.at(-1)
  const mode = progress.mode ?? (latest ? levelFor(latest.score) : 'start')
  const topics = subjectTopics(subject)
  const counts = { read: 0, helped: 0, solo: 0, due: 0 }
  for (const topic of topics) {
    const saved = state.course.topics[topic.id]
    if (saved?.read) counts.read += 1
    if (saved?.solved) counts[saved.solved] += 1
    if (repeatDue(topic, state)) counts.due += 1
  }
  return <article className="panel course-panel progress-subject">
    <h2>{subjects[subject].short} · {modeLabels[mode]}</h2>
    <p>{latest ? `Диагностика ${new Date(latest.date).toLocaleDateString('ru-RU')}, ${latest.score}/10. Рекомендация — «${modeLabels[levelFor(latest.score)]}».` : 'Диагностика ещё не пройдена.'} {routeText[mode]}</p>
    <ul className="course-status">
      <li>Прочитано · {counts.read}</li><li>С подсказкой · {counts.helped}</li>
      <li>Самостоятельно · {counts.solo}</li><li>Пора повторить · {counts.due}</li>
    </ul>
    {progress.exams.length > 0 && <details><summary>Пробные варианты · {progress.exams.length}</summary>
      <ul>{[...progress.exams].reverse().map(({ date, score }, index) => <li key={date + index}>
        {new Date(date).toLocaleDateString('ru-RU')} · {score}/10
      </li>)}</ul></details>}
    <Link className="button secondary" to={coursePath(subject)}>Изменить маршрут или пройти диагностику</Link>
  </article>
}
