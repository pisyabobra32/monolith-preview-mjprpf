import { useRef } from 'react'
import { motion, useReducedMotion, useScroll } from 'framer-motion'
import { ArrowUp } from 'lucide-react'
import { Anchor } from './navigation'
import { Arrow, Index, Reveal } from './ui'

const steps = [
  ['Диагностика ЛКП', 'Измеряем толщину лака на каждой детали. Под направленным светом отмечаем сколы, царапины и следы прежних полировок.'],
  ['Подготовка и очистка', 'Моем кузов, удаляем битум и металлические вкрапления. Очищаем стыки, сушим и обезжириваем поверхность.'],
  ['Защита и коррекция', 'Подбираем связку пасты и круга на тестовом участке. После полировки наносим керамику или укладываем защитную плёнку.'],
  ['Контроль под инспекционным светом и выдача', 'Проверяем блики под разными углами, осматриваем кромки и стыки. Показываем результат и объясняем, когда и как мыть автомобиль.'],
]

export function Process() {
  const timeline = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: timeline, offset: ['start 72%', 'end 70%'] })
  return (
    <section className="process surface py-24 lg:py-36" id="process" tabIndex={-1} aria-labelledby="process-title">
      <div className="frame grid grid-cols-1 items-start gap-y-12 lg:grid-cols-12">
        <Reveal className="process-title lg:col-span-5">
          <Index number="04">Процесс</Index>
          <h2 className="display" id="process-title">Этапы <br />работы</h2>
        </Reveal>
        <div className="timeline lg:col-span-7" ref={timeline}>
          <motion.span aria-hidden="true" className="timeline-progress" style={{ scaleY: reduced ? 1 : scrollYProgress }} />
          <ol>
            {steps.map(([title, body], i) => (
              <li className="step" key={title}>
                <Reveal className="step-content">
                  <span className="mono" aria-hidden="true">0{i + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export function Footer({ book }: { book: () => void }) {
  return (
    <footer id="contacts" tabIndex={-1} aria-labelledby="contact-title">
      <div className="frame py-24 lg:py-36">
        <Reveal className="footer-heading">
          <h2 id="contact-title" className="display">Контакты</h2>
          <button type="button" className="action" onClick={book} aria-haspopup="dialog">Записаться <Arrow /></button>
        </Reveal>
        <address className="footer-grid grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <span className="mono">Студия</span>
            <p>Москва, ул. Складочная, 1, стр. 18</p>
          </div>
          <div className="md:col-span-4">
            <span className="mono">Часы работы</span>
            <p>Ежедневно, 10:00–21:00</p>
          </div>
          <div className="md:col-span-3">
            <span className="mono">Telegram</span>
            <a href="https://t.me/monolith_detailing" target="_blank" rel="noopener noreferrer">
              @monolith_detailing <Arrow />
            </a>
          </div>
        </address>
      </div>
      <div className="footer-word" aria-hidden="true">MONOLITH</div>
      <div className="frame footer-base">
        <span>© MONOLITH {new Date().getFullYear()}</span>
        <Anchor to="top">Наверх <ArrowUp size={18} strokeWidth={1.5} aria-hidden="true" /></Anchor>
      </div>
    </footer>
  )
}
