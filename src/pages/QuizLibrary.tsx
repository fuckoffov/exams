import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronRight, CircleHelp } from 'lucide-react'
import { quizRoute } from '../content/catalog'
import { lectureTests, quizQuestions, repeatQuizPath } from '../content/quizCatalog'
import { subjects } from '../content/schema'
import { localDay, useProgress } from '../store/progress'
import { QuizReviewLink } from '../components/QuizReviewLink'
import { isSkill, reviewPath } from '../features/training/review'
import { skills } from '../features/training/tasks'

export function LectureTests() {
  const { id } = useParams()
  const { state } = useProgress()
  const [query, setQuery] = useState('')
  if (id !== 'oaip' && id !== 'mdk-05-01') {
    return <><div className="page-title"><h1>Предмет не найден</h1></div><Link className="button primary" to="/subjects">К дисциплинам</Link></>
  }
  const tests = lectureTests.filter((quiz) => quiz.subject === id)
  const filtered = tests.filter((quiz) => quiz.title.toLowerCase().includes(query.trim().toLowerCase()))
  const complete = tests.filter((quiz) => quiz.questions.every((question) => state.results[quiz.id]?.[question.id])).length

  return <>
    <header className="page-title learning-title">
      <Link className="back-link" to={'/subjects/' + id}><ArrowLeft size={16} /> {subjects[id].short}</Link>
      <h1>Тесты по лекциям</h1>
      <p>Пройдено {complete} из {tests.length}. В каждом тесте есть разбор и ссылка на лекцию.</p>
    </header>
    <div className="quiz-library">
      <label className="quiz-search">Название лекции
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти лекцию" />
      </label>
      {filtered.length === 0 && <p className="panel" role="status">Лекции с таким названием не найдены.</p>}
      <ul className="topic-list">
        {filtered.map((quiz) => {
          const result = state.results[quiz.id]
          const active = state.active[quiz.id]
          const partial = active && quiz.questions.some((question) => active[question.id]) &&
            quiz.questions.some((question) => !active[question.id])
          const correct = quiz.questions.filter((question) => result?.[question.id] === question.answer).length
          const finished = result && quiz.questions.every((question) => result[question.id])
          const status = partial ? 'В процессе' : finished ? correct + ' из ' + quiz.questions.length + ' верно' :
            result ? 'Сохранено ' + quiz.questions.filter((question) => result[question.id]).length + ' из ' + quiz.questions.length + ' ответов' : quiz.questions.length + ' вопросов'
          return <li className="panel course-panel" key={quiz.id}>
            <Link className="entry" to={quizRoute(quiz.id)}>
              <div><h2>{quiz.title}</h2><span className="meta">{status}</span></div>
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
            <div className="button-row"><QuizReviewLink path={quiz.questions[0].reviewPath} /></div>
          </li>
        })}
      </ul>
    </div>
  </>
}

export function Mistakes() {
  const { state } = useProgress()
  const entries = quizQuestions.filter(({ question }) => state.mistakes[question.id])
  const reviews = Object.entries(state.training.reviews).flatMap(([skill, review]) =>
    isSkill(skill) && !review.closed ? [{ skill, ...review }] : [])
  return <><div className="page-title"><h1>Мои ошибки</h1><p>Разбери неверный ответ и попробуй снова на следующий день.</p></div>
    {entries.length === 0 && reviews.length === 0 && <div className="panel empty"><CircleHelp size={24} /><h2>Пока нет ошибок</h2><p>После проверки знаний здесь появятся вопросы для повторения.</p><Link className="button primary" to="/subjects">Выбрать предмет</Link></div>}
    {reviews.length > 0 && <section className="training-group training-actions">
      <h2>Повторение на новых примерах</h2>
      <div className="topic-list">{reviews.map(({ skill, due, turn }) => <article className="panel" key={skill}>
        <h3>{skills[skill].title}</h3>
        {due <= localDay() ?
          <Link className="button primary training-actions" to={reviewPath(skill, turn)}>Решить новый пример</Link> :
          <p>Новый пример появится {due.split('-').reverse().join('.')}.</p>}
      </article>)}</div>
    </section>}
    <div className="topic-list">{entries.map(({ quiz, question }) => {
      const mistake = state.mistakes[question.id]
      const ready = mistake.due <= localDay()
      const answerLabel = question.options.find((option) => option.id === mistake.answer)?.text ?? 'Не знаю'
      return <article className="panel" key={question.id}>
        <div className="topic-heading"><h2>{question.text}</h2><span className="status">{mistake.closed ? 'Разобрана' : ready ? 'Пора повторить' : 'Повтор завтра'}</span></div>
        <p>Твой ответ: {answerLabel}. Верный ответ: {question.options.find((option) => option.id === question.answer)?.text}. Ошибок: {mistake.misses}.</p>
        <p>{question.explanation}</p>
        <div className="button-row"><QuizReviewLink path={question.reviewPath} />
          {!mistake.closed && ready && <Link className="button primary" to={repeatQuizPath(quiz.id, question.id, mistake.due)}>
            Повторить вопрос <ChevronRight size={16} aria-hidden="true" />
          </Link>}
        </div>
      </article>
    })}</div>
  </>
}
