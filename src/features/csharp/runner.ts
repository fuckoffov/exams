import { useEffect, useRef, useState } from 'react'
import type { RunMode } from './templates'

export type Phase = 'compiling' | 'running' | 'succeeded' | 'build-error' |
  'runtime-error' | 'timed-out' | 'stopped' | 'runner-error'

export type Run = {
  id: string
  mode: RunMode
  phase: Phase
  diagnostics: string
  output: string
  message: string
  exitCode: number | null
  truncated: boolean
}

type RunnerStatus = { available: boolean; token: string; run: Run | null }
type StartRequest = { mode: 'console'; code: string; input: string } |
  { mode: 'wpf'; xaml: string; codeBehind: string }

const endpoint = import.meta.env.BASE_URL + 'api/csharp/'
const unavailable: RunnerStatus = { available: false, token: '', run: null }

export function useRunner(enabled = true) {
  const [runner, setRunner] = useState<RunnerStatus | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const mutation = useRef(0)
  const actionRunning = useRef(false)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>

    async function refresh() {
      const currentVersion = mutation.current
      let delay = 2000
      try {
        const response = await fetch(endpoint + 'status', { signal: controller.signal, cache: 'no-store' })
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Runner unavailable')
        }
        const next: RunnerStatus = await response.json()
        if (!controller.signal.aborted && currentVersion === mutation.current && !actionRunning.current) {
          setRunner(next)
        }
        if (next.run?.phase === 'compiling' || next.run?.phase === 'running') delay = 300
      } catch {
        if (!controller.signal.aborted && currentVersion === mutation.current && !actionRunning.current) {
          setRunner(unavailable)
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, delay)
      }
    }

    void refresh()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [enabled])

  async function send(action: 'run' | 'stop', payload: StartRequest | { id: string }) {
    if (!runner?.available || actionRunning.current) return
    actionRunning.current = true
    mutation.current += 1
    setPending(true)
    setError('')
    try {
      const response = await fetch(endpoint + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-ExamCode-Runner': runner.token },
        body: JSON.stringify(payload),
      })
      const data: { run?: Run | null; error?: string } = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Запрос не выполнен.')
      setRunner((current) => ({ ...(current ?? runner), run: data.run ?? null }))
      return data.run ?? null
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Запрос не выполнен.')
    } finally {
      mutation.current += 1
      actionRunning.current = false
      setPending(false)
    }
  }

  return { runner, pending, error, send }
}
