import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Context, load, storageKey, type Progress } from './progress'

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState(load)
  const latest = useRef(snapshot.state)
  const edit: Progress['edit'] = useCallback((update) => {
    const state = update(latest.current)
    if (state === latest.current) return
    latest.current = state
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
      setSnapshot({ state, issue: '' })
    } catch {
      setSnapshot({ state, issue: 'Браузер не сохранил прогресс. Изменения доступны в этой вкладке.' })
    }
  }, [])

  return <Context.Provider value={{ ...snapshot, edit }}>{children}</Context.Provider>
}


