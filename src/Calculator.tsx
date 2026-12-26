import { useEffect, useRef } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { Check, RotateCcw } from 'lucide-react'
import type { Estimate, Selection } from './estimate'
import { carClasses, carIds, duration, money, priceFor, serviceIds, services, toggleService } from './estimate'
import { Arrow, Index, Reveal } from './ui'

function Amount({ value }: { value: number }) {
  const reduced = useReducedMotion()
  const number = useMotionValue(value)
  const formatted = useTransform(number, money)
  useEffect(() => {
    if (reduced) { number.set(value); return }
    const animation = animate(number, value, { duration: 0.4, ease: [0.2, 0.8, 0.15, 1] })
    return () => animation.stop()
  }, [value, number, reduced])
  return <motion.span aria-hidden="true">{formatted}</motion.span>
}

type CalculatorProps = {
  quote: Estimate
  change: (selection: Selection) => void
  book: () => void
}

export function Calculator({ quote, change, book }: CalculatorProps) {
  const { car, items, total, days } = quote
  const empty = !items.length
  const mainTotal = useRef<HTMLDivElement>(null)
  const totalVisible = useInView(mainTotal, { amount: 0.75 })
  return (
    <section className="frame calculator py-24 lg:py-36" id="calculator" tabIndex={-1} aria-labelledby="calc-title">
      <Reveal className="section-heading">
        <Index number="03">Расчёт</Index>
        <h2 className="display" id="calc-title">Стоимость работ</h2>
      </Reveal>
      <div className="calc-grid grid grid-cols-1 items-start lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <div className={'compact-quote' + (totalVisible ? ' redundant' : '')} aria-hidden="true">
            <span className="mono">Итого</span>
            <Amount value={total} />
            <span>{duration(days)}</span>
          </div>
          <fieldset className="car-class">
            <legend>Класс автомобиля</legend>
            <div className="car-options">
              {carIds.map(id => (
                <label key={id} className={'radio-option' + (car === id ? ' chosen' : '')}>
                  <input className="sr-only" type="radio" name="car" value={id} checked={car === id}
                    onChange={() => change({ car: id, items })} />
                  <span className="radio-dot" aria-hidden="true" />
                  <span>{carClasses[id].name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="calc-options">
            <div className="flex items-center justify-between">
              <h3 id="choices-title">Услуги</h3>
              <button type="button" className="reset" disabled={empty} onClick={() => change({ car, items: [] })}>
                <RotateCcw size={15} strokeWidth={1.5} aria-hidden="true" /> Сбросить
              </button>
            </div>
            <div role="group" aria-labelledby="choices-title" aria-describedby="wrap-hint">
              {serviceIds.map(id => {
                const checked = items.includes(id)
                return (
                  <label key={id} className={'check-option' + (checked ? ' chosen' : '')}>
                    <input className="sr-only" type="checkbox" checked={checked} value={id}
                      onChange={() => change({ car, items: toggleService(items, id) })} />
                    <span className="checkbox" aria-hidden="true"><Check size={16} strokeWidth={1.5} /></span>
                    <span>{services[id].name}</span>
                    <span className="option-price">{money(priceFor(id, car))}</span>
                  </label>
                )
              })}
            </div>
            <p id="wrap-hint">Оклейка всего кузова уже включает зоны риска. Можно выбрать один из двух вариантов.</p>
          </div>
        </div>
        <aside className="quote lg:col-span-5" aria-label="Ваш расчёт">
          <div className="quote-line">
            <span className="mono">Итого</span>
            <span className="quote-mark" aria-hidden="true"><i /><i /><i /></span>
          </div>
          <div className="quote-amount" ref={mainTotal}>
            <Amount value={total} />
          </div>
          <div className="quote-days">
            <span>Срок работ</span>
            <motion.span key={days} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} aria-hidden="true">
              {duration(days)}
            </motion.span>
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">{money(total)}, {duration(days)}</span>
          <p>{empty ? 'Выберите хотя бы одну услугу, чтобы рассчитать стоимость и срок работ.' :
            'Это предварительный расчёт. Точную цену и срок согласуем после осмотра автомобиля.'}</p>
          <button type="button" className="action" disabled={empty} onClick={book} aria-haspopup="dialog">
            Зафиксировать расчёт <Arrow />
          </button>
        </aside>
      </div>
    </section>
  )
}
