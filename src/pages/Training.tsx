import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import { subjects, type Subject } from '../content/schema'
import { useProgress, localDay, type TrainingAnswer } from '../store/progress'
import { tasks, tickets, skills, projectRequirement, type Task } from '../features/training/tasks'
import { dueReviews, isSkill, queueReview, quizReviewSkill, reviewPath, reviewTask } from '../features/training/review'
import { labTaskPath, labTasks } from '../features/training/labs'
import { Exercise } from '../features/training/Exercise'

const taskPath = (id: string) => '/training/task/' + id
const projectPath = '/training/project'
const extraTasks = [...tasks, projectRequirement]

const projectSteps = [
  { id: 'return-diagram', title: 'Собери модель процесса', detail: 'МДК 05.01 · Расставь стрелки IDEF0.', to: taskPath('return-diagram') },
  { id: 'return-acceptance', title: 'Сформулируй проверку приёмки', detail: 'МДК 05.01 · Зафиксируй правило возврата.', to: taskPath('return-acceptance') },
  { id: 'return-console', title: 'Реализуй проверку в консоли', detail: 'ОАИП · Прогони код на пяти случаях.', to: '/lab/csharp?task=return-console' },
  { id: 'return-wpf', title: 'Собери окно возврата', detail: 'ОАИП · Примени правило в форме WPF.', to: '/lab/csharp?task=return-wpf' },
]

function Header({ title, description, back = '/training', backText = 'К тренировкам' }: {
  title: string; description?: string; back?: string; backText?: string
}) {
  return <header className="page-title learning-title">
    <Link className="back-link" to={back}><ArrowLeft size={16} aria-hidden="true" />{backText}</Link>
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </header>
}

function Missing() {
  return <Header title="Тренировка не найдена" />
}

function Entry({ title, description, to, done }: {
  title: string; description?: string; to: string; done?: boolean
}) {
  return <Link className="panel entry training-entry" to={to}>
    <div><h3>{title}</h3>{description && <span className="meta">{description}</span>}
      {done && <span className="training-done"><CheckCircle2 size={15} aria-hidden="true" /> Выполнено</span>}</div>
    <ArrowRight size={18} aria-hidden="true" />
  </Link>
}

export function Training() {
  const [params, setParams] = useSearchParams()
  const { state } = useProgress()
  const subject = params.get('subject')
  const visibleSubjects = (Object.keys(subjects) as Subject[]).filter((id) =>
    subject !== 'oaip' && subject !== 'mdk-05-01' || subject === id)
  const due = dueReviews(state.training.reviews, localDay())
  const finished = projectSteps.filter((step) => state.training.completed[step.id]).length

  return <>
    <Header title="Тренировки" description="Решай задачи по предметам, повторяй темы и пройди общий проект." back="/" backText="На главную" />
    <div className="training-hub">
      <Entry title="Проект «Возврат товаров»" description={`Два предмета · выполнено ${finished} из ${projectSteps.length}`}
        to={projectPath} done={finished === projectSteps.length} />
      {due.length > 0 && <section className="training-group">
        <h2>Пора повторить</h2>
        <div className="topic-list">{due.map((item) => <Entry key={item.skill} title={skills[item.skill].title}
          description="Новый пример по теме, где была ошибка" to={reviewPath(item.skill, item.turn)} />)}</div>
      </section>}
      <section className="training-group">
        <h2>Тренировочные билеты</h2>
        <div className="topic-list">{tickets.map((ticket) => {
          const count = ticket.steps.filter((step) => state.training.tickets[ticket.id]?.[step.id]).length
          return <Entry key={ticket.id} title={ticket.title} description={`${count} из ${ticket.steps.length} этапов пройдено`}
            to={'/training/ticket/' + ticket.id} done={count === ticket.steps.length} />
        })}</div>
      </section>
      <section className="training-group">
        <h2>Задания по предметам</h2>
        <div className="button-row training-filter" role="group" aria-label="Фильтр по предмету">
          {(['all', 'oaip', 'mdk-05-01'] as const).map((id) => <button key={id} type="button" className="button secondary"
            aria-pressed={id === 'all' ? visibleSubjects.length === 2 : subject === id}
            onClick={() => setParams(id === 'all' ? {} : { subject: id })}>
            {id === 'all' ? 'Все' : subjects[id].short}
          </button>)}
        </div>
        {visibleSubjects.map((id) => <section key={id} className="training-subject">
          <h3>{subjects[id].short}</h3>
          <div className="topic-list">
            {tasks.filter((task) => task.subject === id).map((task) => <Entry key={task.id} title={task.title} to={taskPath(task.id)} done={state.training.completed[task.id]} />)}
            {id === 'oaip' && labTasks.slice(0, 2).map((task) => <Entry key={task.id} title={task.title} to={labTaskPath(task)}
              description={task.mode === 'wpf' ? 'Практическое задание WPF' : 'Челлендж в лаборатории C#'} done={state.training.completed[task.id]} />)}
          </div>
        </section>)}
      </section>
    </div>
  </>
}

export function TrainingProject() {
  const { state } = useProgress()
  const completed = projectSteps.filter((step) => state.training.completed[step.id]).length
  return <>
    <Header title="Проект «Возврат товаров»"
      description="Пройди путь от схемы процесса до работающего окна. По учебному правилу нужен чек, а с покупки должно пройти от 0 до 14 дней включительно." />
    <div className="training-hub">
      <div className="training-progress">
        <p role="status">{completed === projectSteps.length ? 'Проект завершён' : `Выполнено ${completed} из ${projectSteps.length}`}</p>
        <progress value={completed} max={projectSteps.length} aria-label="Прогресс проекта" />
      </div>
      <ol className="topic-list">{projectSteps.map((step) => <li key={step.id}>
        <Entry title={step.title} description={step.detail} to={step.to} done={state.training.completed[step.id]} />
      </li>)}</ol>
    </div>
  </>
}

function useScoreTask() {
  const { edit } = useProgress()
  return (task: Task, answer: TrainingAnswer, ticketId?: string) => edit((current) => {
    const training = current.training
    return {
      ...current,
      training: {
        ...training,
        answers: ticketId ? training.answers : { ...training.answers, [task.id]: answer },
        tickets: ticketId ? { ...training.tickets, [ticketId]: { ...training.tickets[ticketId], [task.id]: answer } } : training.tickets,
        completed: answer.outcome === 'correct' ? { ...training.completed, [task.id]: true } : training.completed,
        reviews: answer.outcome === 'wrong' && task.skill
          ? queueReview(training.reviews, task.skill, localDay(1)) : training.reviews,
      },
    }
  })
}

export function TrainingTask() {
  const { id } = useParams()
  const { state, edit } = useProgress()
  const score = useScoreTask()
  const task = extraTasks.find((entry) => entry.id === id)
  if (!task) return <Missing />
  const result = state.training.answers[task.id]
  const project = projectSteps.some((step) => step.id === task.id)
  return <>
    <Header title={subjects[task.subject].short} description="Тренировочное задание." />
    <Exercise key={task.id + Boolean(result)} task={task} result={result} onSubmit={(answer) => score(task, answer)} />
    {result && <div className="button-row training-actions">
      <button type="button" className="button secondary" onClick={() => edit((current) => {
        const answers = { ...current.training.answers }
        delete answers[task.id]
        return { ...current, training: { ...current.training, answers } }
      })}>Попробовать ещё раз</button>
      {project && <Link className="button primary" to={projectPath}>К проекту <ArrowRight size={16} aria-hidden="true" /></Link>}
    </div>}
  </>
}

export function TrainingReview() {
  const { skill, turn } = useParams()
  const { state, edit } = useProgress()
  const attempt = Number(turn)
  if (!skill || !isSkill(skill) || !Number.isSafeInteger(attempt) || attempt < 1) return <Missing />
  const entry = state.training.reviews[skill]
  const task = reviewTask(skill, attempt)
  const result = state.training.answers[task.id]
  if (!result && (!entry || entry.closed || entry.turn !== attempt || entry.due > localDay())) {
    return <Header title="Повторение пока недоступно" description="Проверь, какие темы уже можно повторить, в разделе «Мои ошибки»." back="/mistakes" backText="Мои ошибки" />
  }
  return <>
    <Header title="Повторение на новом примере" back="/mistakes" backText="Мои ошибки" />
    <Exercise key={task.id} task={task} result={result} onSubmit={(answer) => edit((current) => {
      const currentEntry = current.training.reviews[skill]
      if (!currentEntry || currentEntry.closed || currentEntry.turn !== attempt || currentEntry.due > localDay()) return current
      const passed = answer.outcome === 'correct'
      const mistakes = { ...current.mistakes }
      if (passed) {
        for (const [id, mistake] of Object.entries(mistakes)) {
          if (quizReviewSkill(id) === skill && mistake.due <= localDay()) mistakes[id] = { ...mistake, closed: true }
        }
      }
      return { ...current, mistakes, training: {
        ...current.training,
        answers: { ...current.training.answers, [task.id]: answer },
        reviews: { ...current.training.reviews, [skill]: passed
          ? { ...currentEntry, closed: true } : { turn: attempt + 1, closed: false, due: localDay(1) } },
      } }
    })} />
    {result && <p className="training-actions meta">
      {result.outcome === 'correct' ? 'Тема повторена самостоятельно.' : 'Ещё один пример появится завтра.'}
    </p>}
  </>
}

export function TrainingTicket() {
  const { id } = useParams()
  const { state, edit } = useProgress()
  const score = useScoreTask()
  const [reviewed, setReviewed] = useState<string>()
  const ticket = tickets.find((entry) => entry.id === id)
  if (!ticket) return <Missing />
  const responses = state.training.tickets[ticket.id] ?? {}
  const step = ticket.steps.find((entry) => entry.id === reviewed && responses[entry.id]) ??
    ticket.steps.find((entry) => !responses[entry.id])
  const answered = ticket.steps.filter((entry) => responses[entry.id]).length
  return <>
    <Header title={ticket.title} description="Объясни понятие, разбери чужое решение и реши короткую задачу." />
    <div className="training-progress">
      <p>Пройдено {answered} из {ticket.steps.length}</p>
      <progress value={answered} max={ticket.steps.length} aria-label="Прогресс билета" />
    </div>
    {step ? <>
      <Exercise key={ticket.id + step.id} task={step} result={responses[step.id]} onSubmit={(answer) => {
        score(step, answer, ticket.id)
        setReviewed(step.id)
      }} />
      {responses[step.id] && <button type="button" className="button primary training-actions" onClick={() => setReviewed(undefined)}>
        {answered === ticket.steps.length ? 'К результатам' : 'Следующий этап'} <ArrowRight size={16} aria-hidden="true" />
      </button>}
    </> : <section className="panel training-exercise">
      <h2>Билет пройден</h2>
      <ul className="ticket-results">{ticket.steps.map((entry) => <li key={entry.id}>
        <strong>{entry.title}</strong>
        <span className="meta">{responses[entry.id].outcome === 'correct' ? 'Верно' :
          responses[entry.id].outcome === 'wrong' ? 'Нужно повторить' : 'Самопроверка'}</span>
        <p>{responses[entry.id].outcome === 'self' ? responses[entry.id].response : entry.feedback}</p>
      </li>)}</ul>
      <button type="button" className="button secondary" onClick={() => {
        setReviewed(undefined)
        edit((current) => ({ ...current, training: {
          ...current.training, tickets: { ...current.training.tickets, [ticket.id]: {} },
        } }))
      }}>Пройти билет заново</button>
    </section>}
  </>
}
