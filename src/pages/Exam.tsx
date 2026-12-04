import { Link } from 'react-router-dom'
import { subjects, type Subject } from '../content/schema'
import { coursePath } from '../content/course'

export default function Exam() {
  return <>
    <header className="page-title"><h1>Экзамен</h1><p>Выбери предмет и формат подготовки. Это тренировочные задания.</p></header>
    <div className="subject-overview">{(Object.keys(subjects) as Subject[]).map((subject) =>
      <section className="panel course-panel" key={subject}><h2>{subjects[subject].short}</h2>
        <Link className="button primary" to={coursePath(subject) + '/mock'}>Решить пробный вариант · 10 вопросов</Link>
        <Link className="button secondary" to={'/training/ticket/' + subject}>Разобрать тренировочный билет</Link>
        {subject === 'oaip' && <Link to="/oral/oaip">Подготовить устные ответы · 60 вопросов</Link>}
        <Link to={coursePath(subject)}>Повторить темы</Link>
      </section>)}</div>
  </>
}
