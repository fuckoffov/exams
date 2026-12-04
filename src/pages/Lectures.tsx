import { useState } from 'react'
import { Link } from 'react-router-dom'
import { subjects, type Subject } from '../content/schema'
import { subjectTopics } from '../content/course'
import { useProgress } from '../store/progress'

export default function Lectures() {
  const [subject, setSubject] = useState<Subject>('oaip')
  const [query, setQuery] = useState('')
  const { state } = useProgress()
  const normalize = (value: string) => value.toLowerCase().replace(/ё/g, 'е')
  const topics = subjectTopics(subject).filter((topic) => normalize(topic.quiz.title).includes(normalize(query.trim())))
  return <>
    <header className="page-title"><h1>Лекции и конспекты</h1><p>Краткое главное и полный текст материалов курса.</p></header>
    <div className="button-row exam-picker" role="group" aria-label="Предмет">{(Object.keys(subjects) as Subject[]).map((id) =>
      <button key={id} className="button secondary" aria-pressed={subject === id} onClick={() => setSubject(id)}>{subjects[id].short}</button>)}</div>
    <label className="course-field">Найти лекцию<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    <div className="topic-list section">{topics.map((topic) => <article className="training-entry course-panel" key={topic.id}>
      <div><h2>{topic.quiz.title}</h2><p className="meta">{state.read[topic.id] ? 'Прочитано' : topic.skill}</p></div>
      <div className="button-row"><Link className="button secondary" to={'/reading/' + topic.id + '?view=full'}>{topic.id === 'lecture-64993' ? 'Исходное задание' : 'Полная лекция'}</Link>
        <Link to={'/reading/' + topic.id + '?view=summary'}>Краткая версия</Link></div>
    </article>)}</div>
    {!topics.length && <p role="status">Лекций с таким названием нет.</p>}
  </>
}
