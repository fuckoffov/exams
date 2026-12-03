import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Play, Square } from 'lucide-react'
import { CodeEditor } from '../features/csharp/CodeEditor'
import { initialDraft, type Draft, type RunMode } from '../features/csharp/templates'
import { useRunner, type Run } from '../features/csharp/runner'
import { useBrowserRunner } from '../features/csharp/browserRunner'
import { useProgress } from '../store/progress'
import { labTasks, returnCases, type LabTask } from '../features/training/labs'

const files = [
  { key: 'xaml', label: 'MainWindow.xaml' },
  { key: 'codeBehind', label: 'MainWindow.xaml.cs' },
] as const

export default function CSharpLab() {
  const [params] = useSearchParams()
  const task = labTasks.find((entry) => entry.id === params.get('task'))
  return <Workbench key={task?.id ?? 'free'} task={task} />
}

function Workbench({ task }: { task?: LabTask }) {
  const [params, setParams] = useSearchParams()
  const mode: RunMode = task?.mode ?? (params.get('mode') === 'wpf' ? 'wpf' : 'console')
  const [wpfFile, setWpfFile] = useState<(typeof files)[number]>(files[0])
  const [criteria, setCriteria] = useState<string[]>([])
  const { state, edit } = useProgress()
  const taskId = task?.id
  const record = taskId ? state.training.labRuns[taskId] : undefined
  const draft = task ? state.training.labDrafts[task.id] ?? task.draft : state.csharpDraft ?? initialDraft
  const breakTask = taskId === 'break-discount'
  const returnTask = taskId === 'return-console'
  const projectTask = returnTask || taskId === 'return-wpf'
  const { runner, pending, error, send } = useRunner(mode === 'wpf')
  const browser = useBrowserRunner(mode === 'console')
  const run = mode === 'console' ? browser.run : runner?.run
  const available = mode === 'console' ? browser.available : runner?.available
  const visibleRun = !task || record?.id === run?.id ? run : null
  const busy = run?.phase === 'compiling' || run?.phase === 'running'
  const file = mode === 'console' ? { key: 'code' as const, label: 'Program.cs' } : wpfFile

  useEffect(() => {
    if (!taskId || !run || record?.id !== run.id || record.verdict) return
    const verdict = labVerdict(taskId, run, record.input)
    const ready = run.mode === 'wpf' && (run.phase === 'running' || run.phase === 'succeeded')
    if (!verdict && (!ready || record.ready)) return

    edit((previous) => {
      const current = previous.training.labRuns[taskId]
      if (current?.id !== run.id || current.verdict) return previous
      return { ...previous, training: {
        ...previous.training,
        labRuns: { ...previous.training.labRuns, [taskId]: { ...current, ready: current.ready || ready, verdict } },
        completed: verdict?.passed ? { ...previous.training.completed, [taskId]: true } : previous.training.completed,
      } }
    })
  }, [edit, record, run, taskId])

  function setDraft(key: keyof Draft, value: string) {
    edit((previous) => task ? {
      ...previous,
      training: { ...previous.training, labDrafts: {
        ...previous.training.labDrafts,
        [task.id]: { ...(previous.training.labDrafts[task.id] ?? task.draft), [key]: value },
      } },
    } : {
      ...previous,
      csharpDraft: { ...(previous.csharpDraft ?? initialDraft), [key]: value },
    })
  }

  async function start() {
    const input = breakTask ? draft.input.trim() : draft.input
    const launched = mode === 'console'
      ? browser.start(draft.code, input)
      : await send('run', { mode, xaml: draft.xaml, codeBehind: draft.codeBehind })
    if (!taskId || !launched) return
    setCriteria([])
    edit((previous) => ({ ...previous, training: {
      ...previous.training,
      labRuns: { ...previous.training.labRuns, [taskId]: { id: launched.id, input } },
    } }))
  }

  function confirmWpf() {
    if (!task?.criteria || criteria.length !== task.criteria.length || !record?.ready) return
    edit((previous) => {
      const current = previous.training.labRuns[task.id]
      if (current?.id !== record.id || !current.ready) return previous
      return { ...previous, training: {
        ...previous.training,
        labRuns: { ...previous.training.labRuns, [task.id]: { ...current,
          verdict: { passed: true, text: 'Проверено в окне WPF по чек-листу.' },
        } },
        completed: { ...previous.training.completed, [task.id]: true },
      } }
    })
  }

  const validAmount = /^\d{1,7}$/.test(draft.input.trim()) && Number(draft.input.trim()) <= 1_000_000
  const canRun = mode === 'console' ? Boolean(draft.code.trim()) :
    Boolean(draft.xaml.trim() && draft.codeBehind.trim())

  return <>
    <header className="page-title learning-title">
      <Link className="back-link" to={projectTask ? '/training/project' : task ? '/training' : '/subjects/oaip'}>
        <ArrowLeft size={16} /> {projectTask ? 'К проекту' : task ? 'К тренировкам' : 'ОАИП'}
      </Link>
      <h1>{task?.title ?? 'Лаборатория C#'}</h1>
      <p>{task?.prompt ?? 'Пиши и запускай консольные программы или собирай окна WPF из XAML и C#.'}</p>
    </header>
    <div className="lab-toolbar">
      {!task && <div className="lab-modes" role="group" aria-label="Тип проекта">
        {(['console', 'wpf'] as const).map((value) => <button key={value} type="button" className="button secondary"
          aria-pressed={mode === value} onClick={() => setParams(value === 'wpf' ? { mode: value } : {}, { replace: true })}>
          {value === 'console' ? 'Консоль' : 'WPF'}
        </button>)}
      </div>}
      {!task && <Link className="button secondary" to="/lab/csharp?task=break-discount">Сломай решение</Link>}
      <div className="button-row">
        <button type="button" className="button primary" onClick={start}
          disabled={!available || !canRun || busy || pending || (breakTask && !validAmount)}>
          <Play size={16} aria-hidden="true" />
          {breakTask ? 'Проверить сумму' : returnTask ? 'Проверить решение' : mode === 'console' ? 'Запустить код' : 'Запустить окно WPF'}
        </button>
        {busy && run && <button type="button" className="button secondary" disabled={pending}
          onClick={() => mode === 'console' ? browser.stop(run.id) : void send('stop', { id: run.id })}>
          <Square size={15} aria-hidden="true" /> Остановить
        </button>}
      </div>
    </div>
    {mode === 'console' && !browser.available && <p className="notice" role="status">Для запуска нужен современный браузер и защищённое соединение (HTTPS).</p>}
    {mode === 'wpf' && runner === null && <p className="notice" role="status">Подключаем компилятор…</p>}
    {mode === 'wpf' && runner?.available === false && <div className="notice" role="status">
      <p>Запуск окон WPF доступен в локальном ExamCode на Windows. Для запуска используется команда <code>npm run start:local</code>.</p>
      {window.location.host === '127.0.0.1:4173' && <a className="lab-local-link"
        href={'http://127.0.0.1:4174/exams/#/lab/csharp' + (params.size ? '?' + params : '')}>
        Открыть локальную лабораторию
      </a>}
    </div>}
    {mode === 'wpf' && error && <p className="notice" role="alert">{error}</p>}
    <div className="lab-workspace">
      <section className="panel lab-source" aria-label="Исходный код">
        {mode === 'wpf' ? <div className="lab-filebar" role="group" aria-label="Файлы WPF">
          {files.map((entry) => <button type="button" key={entry.key} aria-pressed={file.key === entry.key}
            onClick={() => setWpfFile(entry)}>{entry.label}</button>)}
        </div> : <h2 className="lab-filename">Program.cs</h2>}
        <CodeEditor key={file.key} label={file.label} value={draft[file.key]} language={file.key === 'xaml' ? 'xml' : 'csharp'} readOnly={breakTask}
          onChange={(value) => setDraft(file.key, value)} />
      </section>
      <div className="lab-side">
        {mode === 'console' ? <section className="panel lab-input">
          <label htmlFor="csharp-input">{breakTask ? 'Сумма покупки, ₽' : 'Ввод программы'}</label>
          <textarea id="csharp-input" rows={breakTask ? 1 : returnTask ? 5 : 3} value={draft.input}
            readOnly={returnTask} inputMode={breakTask ? 'numeric' : undefined}
            placeholder="Каждое значение с новой строки" onChange={(event) => setDraft('input', event.target.value)} />
          {breakTask && !validAmount && <p>Введи одно целое число от 0 до 1 000 000.</p>}
          {returnTask && <p>При проверке используются все пять строк. Программа должна вывести по одному ответу YES или NO на каждую.</p>}
        </section> : <section className="panel lab-wpf">
          <h2>Окно WPF</h2>
          <p>После сборки приложение откроется отдельным окном Windows. Его можно закрыть из браузера кнопкой «Остановить».</p>
        </section>}
        <RunOutput run={visibleRun ?? null} />
        {task?.criteria && record?.ready && !record.verdict && <section className="panel lab-output">
          <h2>Проверка окна</h2>
          <fieldset className="training-options">
            <legend>Отметь то, что проверил в окне</legend>
            {task.criteria.map((item) => <label key={item}>
              <input type="checkbox" checked={criteria.includes(item)} onChange={(event) => {
                const checked = event.target.checked
                setCriteria((current) => checked ? [...current, item] : current.filter((entry) => entry !== item))
              }} />
              {item}
            </label>)}
          </fieldset>
          <button type="button" className="button primary" disabled={criteria.length !== task.criteria.length}
            onClick={confirmWpf}>Засчитать задание</button>
        </section>}
        {record?.verdict && <section className="panel lab-output" role="status">
          <h2>{record.verdict.passed ? 'Задание выполнено' : 'Нужна ещё попытка'}</h2>
          <p>{record.verdict.text}</p>
          {record.verdict.passed && projectTask && <Link className="button primary" to="/training/project">К проекту</Link>}
        </section>}
      </div>
    </div>
    {mode === 'console' && browser.available && <p className="lab-note">Консольный C# запускается в браузере. Ввод и код не отправляются на сервер.</p>}
    {mode === 'wpf' && runner?.available && <p className="lab-note">Код выполняется на этом компьютере с твоими правами. Запускай код, которому доверяешь.</p>}
  </>
}

function labVerdict(taskId: string, run: Run, input: string) {
  if (run.mode !== 'console' || run.phase === 'compiling' || run.phase === 'running') return
  if (run.phase !== 'succeeded') return { passed: false, text: 'Посмотри результат запуска и попробуй снова.' }
  const lines = run.output.trim().split(/\r?\n/).map((line) => line.trim())
  if (taskId === 'break-discount') {
    const sum = Number(input.trim())
    const expected = sum >= 1000 && sum <= 5000 ? 'YES' : 'NO'
    const actual = lines[0]
    if (lines.length !== 1 || (actual !== 'YES' && actual !== 'NO')) {
      return { passed: false, text: 'Программа не вернула ожидаемый формат YES или NO.' }
    }
    return expected !== actual
      ? { passed: true, text: `Поймал ошибку: для ${sum} ₽ программа вывела ${actual}, а по правилу нужно ${expected}. Условие > 1000 исключает ровно 1000 ₽.` }
      : { passed: false, text: `Для ${sum} ₽ вывод совпал с правилом: ${actual}. Попробуй число на границе диапазона.` }
  }
  const missed = returnCases.filter((entry, index) => entry.output !== lines[index])
  if (missed.length === 0 && lines.length === returnCases.length) return { passed: true, text: 'Все пять проверок прошли.' }
  const details = missed.length ? 'Проверь: ' + missed.map((entry) => entry.label.toLowerCase()).join(', ') + '.' :
    'В выводе есть дополнительные строки.'
  return { passed: false, text: `Прошло ${returnCases.length - missed.length} из ${returnCases.length}. ${details}` }
}

function RunOutput({ run }: { run: Run | null }) {
  const phases = {
    compiling: 'Сборка…',
    running: run?.mode === 'wpf' ? 'Приложение WPF запущено' : 'Программа выполняется…',
    succeeded: run?.mode === 'wpf' ? 'Окно закрыто' : 'Программа завершилась',
    'build-error': 'Ошибка компиляции',
    'runtime-error': 'Ошибка выполнения',
    'timed-out': 'Превышено время выполнения',
    stopped: 'Запуск остановлен',
    'runner-error': 'Не удалось запустить',
  }
  return <section className="panel lab-output">
    <h2>Результат {run?.mode === 'wpf' ? 'WPF' : run ? 'консоли' : ''}</h2>
    <p className="lab-status" role="status">{run ? phases[run.phase] : 'Здесь появится результат запуска.'}</p>
    {run?.message && <p>{run.message}</p>}
    {run?.phase === 'runtime-error' && run.exitCode !== null && <p>Код выхода: {run.exitCode}</p>}
    {run?.output && <pre tabIndex={0} aria-label="Вывод программы">{run.output}</pre>}
    {run?.phase === 'build-error' && run.diagnostics ?
      <pre tabIndex={0} aria-label="Ошибки компиляции">{run.diagnostics}</pre> :
      run?.diagnostics.trim() && <details>
        <summary>Журнал сборки</summary>
        <pre tabIndex={0} aria-label="Журнал сборки">{run.diagnostics}</pre>
      </details>}
    {run?.truncated && <p>Длинный вывод сокращён.</p>}
  </section>
}
