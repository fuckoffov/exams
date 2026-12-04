import { useId, useState } from 'react'
import { accepts, answerText, type Task } from './tasks'
import type { TrainingAnswer } from '../../store/progress'

export function Exercise({ task, result, onSubmit }: {
  task: Task
  result?: TrainingAnswer
  onSubmit: (answer: TrainingAnswer) => void
}) {
  const fieldId = useId()
  const [values, setValues] = useState<number[]>([])
  const [response, setResponse] = useState('')
  const [rubric, setRubric] = useState(false)
  const [checks, setChecks] = useState<number[]>([])

  function toggle(index: number, prev: number[]) {
    return prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index]
  }

  return <section className="panel training-exercise">
    <h2>{task.title}</h2>
    <p>{task.prompt}</p>
    {task.code && <pre tabIndex={0}><code>{task.code}</code></pre>}
    {result ? <div className="feedback training-feedback" role="status">
      <h3>{result.outcome === 'self' ? 'Самопроверка завершена' : result.outcome === 'correct' ? 'Верно' : 'Есть ошибка'}</h3>
      <p>Твой ответ: {result.response}</p>
      {task.kind !== 'explain' && result.outcome === 'wrong' && <p>Верный ответ: {answerText(task, task.correct)}</p>}
      <p>{task.feedback}</p>
    </div> : task.kind === 'explain' ? <form onSubmit={(event) => {
      event.preventDefault()
      if (!response.trim()) return
      if (!rubric) {
        setRubric(true)
        return
      }
      onSubmit({ outcome: 'self', response: response.trim() + ` (отмечено ${checks.length} из ${task.criteria.length} критериев)` })
    }}>
      <label className="training-field">Твой ответ
        <textarea rows={4} maxLength={1200} required disabled={rubric} value={response} onChange={(event) => setResponse(event.target.value)} />
      </label>
      {rubric && <fieldset className="training-options">
        <legend>Что есть в твоём ответе?</legend>
        {task.criteria.map((criterion, index) => <label key={criterion}>
          <input type="checkbox" checked={checks.includes(index)} onChange={() => setChecks((previous) => toggle(index, previous))} />
          {criterion}
        </label>)}
      </fieldset>}
      {rubric && <button type="button" className="button secondary" onClick={() => {
        setRubric(false)
        setChecks([])
      }}>Изменить ответ</button>}
      <button className="button primary" disabled={!response.trim()}>{rubric ? 'Завершить самопроверку' : 'Показать критерии'}</button>
    </form> : <form onSubmit={(event) => {
      event.preventDefault()
      if (!values.length || (task.kind === 'matching' && task.items.some((_, index) => values[index] === undefined || values[index] < 0))) return
      onSubmit({ outcome: accepts(task, values) ? 'correct' : 'wrong', response: answerText(task, values) })
    }}>
      {task.kind === 'matching' ? <div className="training-match">
        {task.items.map((item, index) => <div key={item} className="training-field">
          <label htmlFor={fieldId + index}>{item}</label>
          <select id={fieldId + index} required value={values[index] ?? -1} onChange={(event) => {
            const value = Number(event.target.value)
            setValues((previous) => task.items.map((_, slot) => slot === index ? value : previous[slot] ?? -1))
          }}>
            <option value={-1} disabled>Выбери роль</option>
            {task.categories.map((category, slot) => <option value={slot} key={category}>{category}</option>)}
          </select>
        </div>)}
      </div> : <fieldset className="choices training-options">
        <legend>{task.kind === 'multiple' ? 'Отметь все подходящие варианты' : 'Выбери один вариант'}</legend>
        {task.options.map((option, index) => <label className={values.includes(index) ? 'selected' : ''} key={option}>
          <input type={task.kind === 'multiple' ? 'checkbox' : 'radio'} name={task.id}
            checked={values.includes(index)} onChange={() => setValues((previous) =>
              task.kind === 'multiple' ? toggle(index, previous) : [index])} />
          {option}
        </label>)}
      </fieldset>}
      <button className="button primary" disabled={!values.length || (task.kind === 'matching' && (values.length < task.items.length || values.includes(-1)))}>Проверить ответ</button>
    </form>}
  </section>
}
