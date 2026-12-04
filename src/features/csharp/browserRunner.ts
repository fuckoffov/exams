import { useEffect, useRef, useState } from 'react'
import type { Result, Runtime } from 'code-playpad'
import type { Run } from './runner'

const supported = () => typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && window.isSecureContext
const outputLimit = 64_000
let engine: Promise<Runtime> | undefined

function getEngine() {
  engine ??= import('code-playpad').then(({ configureCSharp, getRuntime }) => {
    configureCSharp({
      indexURL: new URL(import.meta.env.BASE_URL + 'compiler/', window.location.origin).href,
      timeoutMs: 90_000,
    })
    return getRuntime('csharp')
  }).catch((error: unknown) => {
    engine = undefined
    throw error
  })
  return engine
}

type Job = { id: string; cancel?: () => void }

export function useBrowserRunner(enabled: boolean) {
  const [run, setRun] = useState<Run | null>(null)
  const active = useRef<Job | null>(null)

  useEffect(() => {
    if (!enabled) return
    return () => {
      const job = active.current
      active.current = null
      job?.cancel?.()
      if (job) setRun((current) => current?.id === job.id ? { ...current, phase: 'stopped', message: '' } : current)
    }
  }, [enabled])

  function finish(job: Job, next: Run) {
    if (active.current !== job) return
    active.current = null
    setRun(next)
  }

  function start(code: string, input: string) {
    if (!enabled || !supported() || active.current) return null
    const id = crypto.randomUUID()
    const job: Job = { id }
    const initial: Run = {
      id, mode: 'console', phase: 'compiling', diagnostics: '', output: '',
      message: 'При первом запуске браузер загружает компилятор.', exitCode: null, truncated: false,
    }
    active.current = job
    setRun(initial)

    if (code.length > 100_000 || input.length > 100_000) {
      finish(job, { ...initial, phase: 'runner-error', message: 'Код или ввод превышает 100 000 символов.' })
      return initial
    }

    void getEngine().then(async (runtime) => {
      if (active.current !== job) return
      const execution: Promise<Result> = runtime.run(code, {
        entry: 'Program.cs',
        stdin: input,
        onProgress: (progress) => {
          if (active.current !== job) return
          if (progress.phase === 'running') setRun({ ...initial, phase: 'running', message: '' })
          if (progress.phase === 'compiling') setRun({ ...initial, message: '' })
        },
      })
      job.cancel = () => runtime.stop?.(execution)
      const result = await execution
      const diagnostics = result.stderr ?? ''
      const phase = result.failed
        ? /\berror\s+CS\d+\b/i.test(diagnostics) ? 'build-error' : 'runtime-error'
        : 'succeeded'
      finish(job, {
        ...initial, phase,
        diagnostics: diagnostics.slice(0, outputLimit),
        output: result.stdout.slice(0, outputLimit),
        message: phase === 'runtime-error' ? (result.hint ?? 'Программа завершилась с ошибкой. Подробности ниже.') : '',
        truncated: result.stdout.length > outputLimit || diagnostics.length > outputLimit,
      })
    }).catch((problem: unknown) => {
      if (active.current !== job) return
      const details = problem instanceof Error ? problem.message : String(problem)
      const timeout = /timed?\s*out|timeout|time limit/i.test(details)
      finish(job, {
        ...initial, phase: timeout ? 'timed-out' : 'runner-error',
        diagnostics: details.slice(0, outputLimit),
        message: timeout ? '' : 'Не удалось запустить компилятор. Проверь подключение и попробуй снова.',
      })
    })
    return initial
  }

  function stop(id: string) {
    const job = active.current
    if (!job || job.id !== id) return
    active.current = null
    job.cancel?.()
    setRun((current) => current?.id === id ? { ...current, phase: 'stopped', message: '' } : current)
  }

  return { run, available: enabled && supported(), start, stop }
}
