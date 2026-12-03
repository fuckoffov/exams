import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react'
import { oralQuestionBankSchema, oralTopics, pickRound, type OralQuestion } from '../content/oralQuestions'
import { useProgress, type OralMark } from '../store/progress'

const bankFiles = import.meta.glob('/src/content/oaip/oral-questions.local.json', { eager: true, import: 'default' })
const source = Object.values(bankFiles)[0]
const parsed = oralQuestionBankSchema.safeParse(source)
const questions = new Map((parsed.success ? parsed.data : []).map((question) => [question.number, question]))
const oralPath = '/oral/oaip'
const roundPath = oralPath + '?round=1'

export default function OralPractice() {
  const { state, edit } = useProgress()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const round = state.oralRound
  const numbers = round?.numbers ?? []
  const marked = numbers.filter((number) => round?.marks[number])
  const repeat = marked.filter((number) => round?.marks[number] === 'repeat')
  const currentNumber = numbers.find((number) => !round?.marks[number])
  const current = currentNumber === undefined ? undefined : questions.get(currentNumber)
  const pending = [...questions.keys()].filter((number) => state.oralMarks[number] === 'repeat')
  const known = [...questions.keys()].filter((number) => state.oralMarks[number] === 'known').length

  function start(title: string, pool: readonly number[], count = pool.length) {
    if (pool.length === 0) return
    const selected = pickRound(pool, count)
    edit((previous) => ({
      ...previous,
      oralRound: { title, numbers: selected, marks: {} },
    }))
    navigate(roundPath)
  }

  function mark(number: number, decision: OralMark) {
    edit((previous) => {
      const active = previous.oralRound
      if (!active || active.numbers.find((item) => !active.marks[item]) !== number) return previous
      return {
        ...previous,
        oralMarks: { ...previous.oralMarks, [number]: decision },
        oralRound: { ...active, marks: { ...active.marks, [number]: decision } },
      }
    })
  }

  const showRound = params.has('round') && round && numbers.length > 0
  return <>
    <header className="page-title learning-title">
      <Link className="back-link" to={showRound ? oralPath : '/subjects/oaip'}><ArrowLeft size={16} />{showRound ? 'К настройке тренировки' : 'ОАИП'}</Link>
      <h1>Устная тренировка по C#</h1>
      <p>Вопросы от другой группы · без WPF. Ответы для самопроверки из присланного списка.</p>
    </header>
    {questions.size === 0 ? <section className="panel oral-panel">
      <h2>{source ? 'Список вопросов не удалось загрузить' : 'Список вопросов отсутствует'}</h2>
      <p>Проверь локальный файл с вопросами ОАИП.</p>
    </section> : showRound && current ? <OralCard key={current.number} question={current}
      title={round.title} position={marked.length + 1} length={numbers.length} onMark={mark} /> :
      showRound ? <RoundResult count={numbers.length} repeat={repeat}
        onRepeat={() => start('Повтор вопросов', repeat)} /> :
        <>
          <RoundSetup onStart={start} onRepeat={() => start('Повтор вопросов', pending)}
            known={known} pending={pending.length} canContinue={Boolean(current)} />
          <NumberPick onPick={(number) => start('Вопрос по номеру', [number])} />
        </>
    }
  </>
}

function RoundSetup({ onStart, onRepeat, known, pending, canContinue }: {
  onStart: (title: string, pool: readonly number[], count: number) => void
  onRepeat: () => void
  known: number
  pending: number
  canContinue: boolean
}) {
  const [topicIndex, setTopicIndex] = useState(0)
  const [size, setSize] = useState('5')
  const topic = oralTopics[topicIndex]
  const count = size === 'all' ? topic.numbers.length : Math.min(Number(size), topic.numbers.length)

  return <>
    {(canContinue || pending > 0 || known > 0) && <section className="panel oral-panel">
      <h2>Твоя подготовка</h2>
      <p>Знаю: {known} из {questions.size}. К повторению: {pending}.</p>
      <div className="button-row">
        {canContinue && <Link className="button primary" to={roundPath}>Продолжить тренировку <ArrowRight size={17} /></Link>}
        {pending > 0 && <button className="button secondary" onClick={onRepeat}><RotateCcw size={17} /> Повторить отмеченные</button>}
      </div>
    </section>}
    <form className="panel oral-panel" onSubmit={(event) => {
      event.preventDefault()
      onStart(topic.title, topic.numbers, count)
    }}>
      <h2>Новая тренировка</h2>
      <p>Ответь своими словами, затем сравни с кратким ответом и отметь результат.</p>
      <div className="oral-fields">
        <label>Тема<select value={topicIndex} onChange={(event) => setTopicIndex(Number(event.target.value))}>
          {oralTopics.map((entry, index) => <option key={entry.title} value={index}>{entry.title} ({entry.numbers.length})</option>)}
        </select></label>
        <label>Количество<select value={size} onChange={(event) => setSize(event.target.value)}>
          <option value="5">До 5</option><option value="10">До 10</option><option value="all">Все по теме</option>
        </select></label>
      </div>
      <button className="button primary">Начать тренировку <ArrowRight size={17} /></button>
    </form>
  </>
}

function NumberPick({ onPick }: { onPick: (number: number) => void }) {
  return <details className="panel oral-panel oral-number">
    <summary>Открыть вопрос по номеру</summary>
    <div className="oral-question-list">
      {[...questions.keys()].map((number) => <button className="button secondary" type="button" key={number}
        aria-label={'Открыть вопрос №' + number} onClick={() => onPick(number)}>{number}</button>)}
    </div>
  </details>
}

function OralCard({ question, title, position, length, onMark }: {
  question: OralQuestion
  title: string
  position: number
  length: number
  onMark: (number: number, decision: OralMark) => void
}) {
  const [revealed, setRevealed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const answer = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => {
    if (revealed) answer.current?.focus()
  }, [revealed])

  return <section className="panel oral-panel prose">
    <div className="oral-progress">
      <span>{title}</span>
      <span>Вопрос {position} из {length}</span>
      <progress value={position - 1} max={length} aria-label="Отмеченные вопросы" />
    </div>
    <p className="meta">№ {question.number} в списке</p>
    <h2 ref={heading} tabIndex={-1}>{question.question}</h2>
    {revealed ? <div className="oral-answer">
      <h3 ref={answer} tabIndex={-1}>Краткий ответ</h3>
      {question.answer.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      {question.code.length > 0 && <pre tabIndex={0} aria-label="Пример кода"><code>{question.code.join('\n\n')}</code></pre>}
      <div className="button-row">
        <button className="button primary" onClick={() => onMark(question.number, 'known')}><Check size={17} /> Знаю</button>
        <button className="button secondary" onClick={() => onMark(question.number, 'repeat')}><RotateCcw size={17} /> Повторить</button>
      </div>
    </div> : <div className="reading-actions">
      <button className="button primary" onClick={() => setRevealed(true)}>Показать ответ</button>
    </div>}
  </section>
}

function RoundResult({ count, repeat, onRepeat }: { count: number; repeat: number[]; onRepeat: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return <section className="panel oral-panel">
    <h2 ref={heading} tabIndex={-1}>Тренировка завершена</h2>
    <p>Знаю: {count - repeat.length} из {count}. К повторению: {repeat.length}.</p>
    {repeat.length > 0 && <ol className="oral-repeat-list" aria-label="Вопросы к повторению">
      {repeat.map((number) => <li key={number}>№ {number}. {questions.get(number)?.question}</li>)}
    </ol>}
    <div className="button-row">
      {repeat.length > 0 && <button className="button primary" onClick={onRepeat}><RotateCcw size={17} /> Повторить эти вопросы</button>}
      <Link className={'button ' + (repeat.length ? 'secondary' : 'primary')} to={oralPath}>К настройке тренировки</Link>
    </div>
  </section>
}
