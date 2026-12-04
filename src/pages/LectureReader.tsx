import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { lectureBlocks } from '../content/lectureBlocks'
import { LectureText } from '../components/LectureText'
import { courseTopics, topicPath } from '../content/course'
import { useProgress } from '../store/progress'

type LectureSource = { title: string; text: string; author?: boolean }
const sources = import.meta.glob<LectureSource>('../content/lecture-texts/*.json', { import: 'default' })

export default function LectureReader() {
  const { id } = useParams()
  const topic = courseTopics.find((entry) => entry.id === id)
  return topic ? <Reader key={id} topic={topic} /> : <><h1>Лекция не найдена</h1><Link to="/subjects">К темам</Link></>
}

function Reader({ topic }: { topic: typeof courseTopics[number] }) {
  const { state, edit } = useProgress()
  const [params, setParams] = useSearchParams()
  const full = params.get('view') !== 'summary'
  const sourceKey = '../content/lecture-texts/' + topic.id.replace('lecture-', '') + '.json'
  const loader = Object.hasOwn(sources, sourceKey) ? sources[sourceKey] : undefined
  const [source, setSource] = useState<LectureSource>()
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const assignment = topic.id === 'lecture-64993'
  const loading = full && Boolean(loader) && !source && !loadError
  useEffect(() => {
    if (!full || !loader || source) return
    let cancelled = false
    void loader().then((text) => { if (!cancelled) setSource(text) })
      .catch(() => { if (!cancelled) setLoadError(true) })
    return () => { cancelled = true }
  }, [full, loader, source, retry])
  const section = params.get('section')
  const article = useRef<HTMLElement>(null)
  const headings = lectureBlocks(source?.text ?? '').filter((block) => block.heading)
  const [large, setLarge] = useState(false)
  const read = Boolean(state.read[topic.id])
  const positionKey = 'reading:' + topic.id + ':' + (full ? 'full' : 'summary')
  const positions = useRef(state.positions)
  useLayoutEffect(() => { positions.current = state.positions }, [state.positions])
  useEffect(() => {
    if (loading || loadError) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let listening = false
    const save = () => {
      const position = window.scrollY
      edit((current) => current.positions[positionKey] === position ? current : {
        ...current, positions: { ...current.positions, [positionKey]: position },
      })
    }
    const remember = () => {
      clearTimeout(timer)
      timer = setTimeout(save, 180)
    }
    const frame = requestAnimationFrame(() => {
      const target = section ? article.current?.querySelector<HTMLElement>('[id="' + CSS.escape(section) + '"]') : null
      if (target) target.scrollIntoView()
      else window.scrollTo(0, positions.current[positionKey] ?? 0)
      window.addEventListener('scroll', remember, { passive: true })
      window.addEventListener('pagehide', save)
      listening = true
    })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', save)
      if (listening) save()
    }
  }, [edit, positionKey, section, loading, loadError])


  return <>
    <header className="page-title"><Link className="back-link" to={'/course/' + topic.quiz.subject}>← К темам</Link>
      <h1>{topic.quiz.title}</h1><p>{full ? assignment ? 'Задание из материалов курса' : source?.author ? 'Полный учебный разбор ExamCode' : 'Полный текст из материалов курса' : 'Конспект для повторения'} · {Math.max(1, Math.ceil((full ? source?.text.length ?? 0 : topic.explanation.length + topic.example.length) / 1000))} мин чтения</p></header>
    <div className="reading-toolbar"><nav className="button-row reader-tabs" aria-label="Режим чтения">
      <Link to="?view=summary" onClick={() => {
        requestAnimationFrame(() => { article.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); article.current?.focus({ preventScroll: true }) })
      }} className={'button ' + (!full ? 'primary' : 'secondary')} aria-current={!full ? 'page' : undefined}>{!full ? '✓ Краткая версия' : 'Краткая версия'}</Link>
      {loader && <Link to="?view=full" className={'button ' + (full ? 'primary' : 'secondary')} aria-current={full ? 'page' : undefined}>{assignment ? 'Исходное задание' : 'Полная лекция'}</Link>}
      <Link to={topicPath(topic) + '?step=2'}>К практике →</Link>
    </nav><button className="reading-size" aria-label="Увеличить текст" aria-pressed={large} onClick={() => setLarge(!large)}>A<span>А</span></button></div>
    <div className={'lecture-reader ' + (large ? 'reader-large' : '')}>
      <article ref={article} className="lecture-body" tabIndex={-1}>
        {!full ? <>
          <section id="summary-main"><h2>Главное</h2><p className="lecture-key">{topic.explanation}</p></section>
          <section id="example"><h2>На примере</h2><pre className="cheatsheet-example"><code>{topic.example}</code></pre></section>
          <section id="remember"><h2>Что запомнить</h2><ul className="lecture-takeaways">
            {topic.quiz.questions.slice(0, 2).map((question) => <li key={question.id}>{question.explanation}</li>)}
          </ul></section>
          <section id="check"><h2>Проверь понимание</h2><p>{topic.exercise}</p>
            <details><summary>Подсказка</summary><p>{topic.hint}</p></details></section>
        </> : <>
          <p className="reader-source-note">{assignment ? 'В исходном файле находится задание написать лекцию. Полного текста по этой теме в сохранённых материалах нет. Для повторения используй краткую версию.' : source?.author ? 'Вводный материал ExamCode.' : 'Текст из учебного файла. Иллюстрации и исходное оформление доступны в оригинале.'}</p>
          {loading && <p role="status">Загружаем лекцию…</p>}
          {loadError && <p role="alert">Не удалось загрузить текст. <button className="button secondary" onClick={() => { setLoadError(false); setRetry((value) => value + 1) }}>Повторить</button></p>}
          {source && <LectureText text={source.text} />}
        </>}
        {!loader && <p className="reader-source-note">Сохранённого полного текста для этой темы пока нет. Ниже доступна ссылка на материал курса.</p>}
        <div className="reading-actions button-row">
          <button className="button secondary" aria-pressed={read} onClick={() => edit((current) => ({
            ...current, read: { ...current.read, [topic.id]: !read },
            course: { ...current.course, topics: { ...current.course.topics, [topic.id]: {
              ...(current.course.topics[topic.id] ?? { step: 0 }), read: !read,
            } } },
          }))}>{read ? '✓ Прочитано' : 'Отметить прочитанным'}</button>
          <Link className="button primary" to={topicPath(topic) + '?step=3'}>Мини-тест · 5 вопросов</Link>
        </div>
      </article>
      <aside className="lecture-outline">
        {full && headings.length > 0 && <><h2>В этой лекции</h2>{headings.map((item) =>
          <button key={item.id} aria-current={section === item.id ? 'location' : undefined}
            onClick={() => setParams({ view: 'full', section: item.id })}>{item.heading}</button>)}</>}
        {!full && <><h2>В конспекте</h2>{[['summary-main','Главное'],['example','Пример'],['remember','Что запомнить'],['check','Самопроверка']].map(([key,label]) =>
          <button key={key} onClick={() => setParams({ view: 'summary', section: key })}>{label}</button>)}</>}
        <Link to={topicPath(topic)}>Пройти урок пошагово</Link>
        {topic.source && <a href={topic.source} target="_blank" rel="noreferrer">Оригинал в СДО ↗</a>}
      </aside>
    </div>
  </>
}
