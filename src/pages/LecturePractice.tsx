import { TaskPreview } from '../components/TaskPreview'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { subjects, type Subject } from '../content/schema'
import { lectureTasks } from '../features/training/lectureTasks'
import { useProgress } from '../store/progress'

export default function LecturePractice() {
  const { state } = useProgress()
  const [params] = useSearchParams()
  const [subject, setSubject] = useState<Subject>(params.get('subject') === 'mdk-05-01' ? 'mdk-05-01' : 'oaip')
  const [topic, setTopic] = useState('')
  const [format, setFormat] = useState('')
  const [query, setQuery] = useState('')
  const topics = [...new Map(lectureTasks.filter((task) => task.subject === subject).map((task) => [task.topicId, task.topicTitle])).entries()]
  const filtered = lectureTasks.filter((task) => task.subject === subject && (!topic || topic === task.topicId) &&
    (!format || format === task.format) && (task.title + task.topicTitle).toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <header className="page-title"><Link className="back-link" to="/training">← К практике</Link><h1>Практика по лекциям</h1>
      <p>Применяй правило, объясняй решение и разбирай собственные примеры. Развёрнутые ответы проверяй по критериям после отправки.</p></header>
    <section className="practice-filters">
      <label className="course-field">Предмет<select value={subject} onChange={(event) => { setSubject(event.target.value as Subject); setTopic('') }}>
        {Object.entries(subjects).map(([id, value]) => <option key={id} value={id}>{value.short}</option>)}
      </select></label>
      <label className="course-field">Лекция<select value={topic} onChange={(event) => setTopic(event.target.value)}><option value="">Все лекции</option>
        {topics.map(([id, title]) => <option value={id} key={id}>{title}</option>)}</select></label>
      <label className="course-field">Формат<select value={format} onChange={(event) => setFormat(event.target.value)}><option value="">Все форматы</option>
        <option>Применить</option><option>Разобрать пример</option></select></label>
      <label className="course-field">Поиск<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <p role="status">Найдено заданий · {filtered.length}</p>
    </section>
    <div className="practice-grid section">{filtered.map((task) => <article className="practice-card" key={task.id}><Link to={'/training/task/' + task.id} tabIndex={-1} aria-hidden="true"><TaskPreview subject={task.subject} label={task.format} /></Link><div className="practice-card-body">
      <span className="meta">{task.topicTitle} · {task.format}</span><h2><Link to={'/training/task/' + task.id}>{task.title}</Link></h2>
      <p>{state.training.answers[task.id]?.outcome === 'self' ? 'Самопроверка завершена' : 'Можно начать'}</p>
      <Link to={task.reviewPath}>Повторить объяснение</Link>
    </div></article>)}</div>
  </>
}
