import { useEffect, useRef, useState, type RefObject } from 'react'
import { sidebarWidth } from '../store/progress'

function maxWidth() {
  return Math.max(sidebarWidth.min, Math.min(sidebarWidth.max, Math.floor(window.innerWidth * 0.4)))
}

export function SidebarResize({ shell, width, onResize }: {
  shell: RefObject<HTMLDivElement | null>
  width: number
  onResize: (width: number) => void
}) {
  const drag = useRef<{ pointerId: number; x: number; width: number } | null>(null)
  const [maximum, setMaximum] = useState(maxWidth)
  const visibleWidth = Math.min(width, maximum)

  useEffect(() => {
    const updateMaximum = () => setMaximum(maxWidth())
    window.addEventListener('resize', updateMaximum)
    return () => window.removeEventListener('resize', updateMaximum)
  }, [])

  function clampWidth(candidate: number) {
    return Math.round(Math.max(sidebarWidth.min, Math.min(maximum, candidate)))
  }

  function preview(next: number) {
    shell.current?.style.setProperty('--sidebar-size', next + 'px')
  }

  function cancel(pointerId: number) {
    if (drag.current?.pointerId !== pointerId) return
    preview(width)
    drag.current = null
  }

  return <div
    className="sidebar-resize"
    role="separator"
    tabIndex={0}
    aria-label="Ширина боковой панели"
    aria-controls="desktop-sidebar"
    aria-orientation="vertical"
    aria-valuemin={sidebarWidth.min}
    aria-valuemax={maximum}
    aria-valuenow={visibleWidth}
    aria-valuetext={visibleWidth + ' пикселей'}
    title="Перетащи, чтобы изменить ширину"
    onPointerDown={(event) => {
      if (event.button !== 0 || drag.current) return
      event.preventDefault()
      event.currentTarget.focus({ preventScroll: true })
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { pointerId: event.pointerId, x: event.clientX, width: visibleWidth }
    }}
    onPointerMove={(event) => {
      const start = drag.current
      if (start?.pointerId !== event.pointerId) return
      preview(clampWidth(start.width + event.clientX - start.x))
    }}
    onPointerUp={(event) => {
      const start = drag.current
      if (start?.pointerId !== event.pointerId) return
      drag.current = null
      const next = clampWidth(start.width + event.clientX - start.x)
      preview(next === visibleWidth ? width : next)
      if (next !== visibleWidth) onResize(next)
    }}
    onPointerCancel={(event) => cancel(event.pointerId)}
    onLostPointerCapture={(event) => cancel(event.pointerId)}
    onKeyDown={(event) => {
      const shortcuts: Record<string, number> = {
        ArrowLeft: visibleWidth - 16, ArrowRight: visibleWidth + 16,
        Home: sidebarWidth.min, End: maximum,
      }
      if (!Object.hasOwn(shortcuts, event.key)) return
      event.preventDefault()
      const next = clampWidth(shortcuts[event.key])
      if (!drag.current && next !== visibleWidth) onResize(next)
    }}
  />
}
