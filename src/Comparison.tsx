import { useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Index, Reveal } from './ui'
import { photo } from './images'

type Drag = { pointer: number; x: number; y: number; horizontal: boolean }
const clamp = (n: number) => Math.max(0, Math.min(100, n))

function Slider() {
  const [position, setPosition] = useState(50)
  const drag = useRef<Drag | null>(null)

  function setFromPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    setPosition(clamp((event.clientX - rect.left) / rect.width * 100))
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    const mouse = event.pointerType === 'mouse'
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, horizontal: mouse }
    event.currentTarget.setPointerCapture(event.pointerId)
    if (mouse) setFromPointer(event)
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current || event.pointerId !== current.pointer) return
    if (!current.horizontal) {
      const dx = Math.abs(event.clientX - current.x)
      const dy = Math.abs(event.clientY - current.y)
      if (Math.max(dx, dy) < 5) return
      if (dy >= dx) { drag.current = null; return }
      current.horizontal = true
    }
    setFromPointer(event)
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return
    if (event.type === 'pointerup') setFromPointer(event)
    drag.current = null
  }

  function adjust(event: KeyboardEvent<HTMLDivElement>) {
    const values: Record<string, number> = {
      Home: 0, End: 100, ArrowLeft: -1, ArrowDown: -1, ArrowUp: 1, ArrowRight: 1, PageUp: 10, PageDown: -10,
    }
    const value = values[event.key]
    if (value === undefined) return
    event.preventDefault()
    setPosition(previous => ['Home', 'End'].includes(event.key) ? value : clamp(previous + value))
  }

  return (
    <div
      className="comparison"
      role="slider" tabIndex={0} aria-label="Сравнить лак до и после полировки"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position)}
      aria-valuetext={`До полировки — ${Math.round(position)}%, после — ${100 - Math.round(position)}%`}
      onPointerDown={start} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={finish} onLostPointerCapture={finish} onKeyDown={adjust}
      style={{ '--cut': position + '%' } as CSSProperties}
    >
      <img src={photo('after')} alt="Зеркальный блеск чёрного капота" width="1920" height="1080" draggable={false} loading="lazy" />
      <img className="before" src={photo('before')} alt="Визуализация микроповреждений лака" width="1920" height="1080" draggable={false} loading="lazy" />
      <span className="compare-side left-label" aria-hidden="true"><span className="compare-label mono">До</span></span>
      <span className="compare-side right-label" aria-hidden="true"><span className="compare-label mono">После</span></span>
      <span className="split-line" />
      <span className="split-handle" aria-hidden="true">
        <ChevronLeft size={18} strokeWidth={1.5} />
        <ChevronRight size={18} strokeWidth={1.5} />
      </span>
    </div>
  )
}

export function Comparison() {
  return (
    <section className="surface py-24 lg:py-36" id="result" aria-labelledby="result-title" tabIndex={-1}>
      <div className="frame">
        <Reveal className="section-heading">
          <Index number="02">Результат</Index>
          <div className="heading-row">
            <h2 className="display" id="result-title">Эффект полировки</h2>
            <p>Потяните разделитель и сравните, как свет отражается в лаке.</p>
          </div>
        </Reveal>
        <figure>
          <Slider />
          <figcaption className="mt-4 text-sm text-muted">
            Иллюстрация эффекта полировки. Микроцарапины на стороне «До» добавлены к исходному снимку.
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
