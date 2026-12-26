import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowDown, Menu } from 'lucide-react'
import { Anchor, sectionIds, sections } from './navigation'
import { Arrow, Logo } from './ui'
import { photo } from './images'

type Open = { book: () => void }

export function Preloader({ onDone }: { onDone: () => void }) {
  const count = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const start = performance.now()
    const frame = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / 560))
      if (count.current) count.current.textContent = Math.round(t * (2 - t) * 100).toString().padStart(3, '0')
      if (t < 1) id = requestAnimationFrame(frame)
    }
    let id = requestAnimationFrame(frame)
    const timeout = window.setTimeout(onDone, 900)
    return () => { cancelAnimationFrame(id); window.clearTimeout(timeout) }
  }, [onDone])
  return (
    <div className="loader" aria-hidden="true">
      <div className="loader-number"><span ref={count}>000</span><span className="text-accent">%</span></div>
    </div>
  )
}

export function Header({ book, openMenu, menuOpen }: Open & { openMenu: () => void; menuOpen: boolean }) {
  const { scrollY, scrollYProgress } = useScroll()
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24)
  useMotionValueEvent(scrollY, 'change', y => setScrolled(y > 24))

  return (
    <header className={'site-header' + (scrolled ? ' scrolled' : '')}>
      <div className="frame header-inner">
        <Logo />
        <nav className="primary-nav" aria-label="Основная навигация">
          {sectionIds.map(id => <Anchor key={id} to={id}>{sections[id]}</Anchor>)}
        </nav>
        <div className="flex items-center justify-end">
          <button type="button" className="head-book" onClick={book} aria-haspopup="dialog">
            Записаться <Arrow size={18} />
          </button>
          <button type="button" className="burger" aria-label="Открыть меню" aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}>
            <Menu size={26} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
      <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} />
    </header>
  )
}

export function MobileMenu({ book }: Open) {
  return (
    <>
      <div className="menu-head"><Logo /></div>
      <h2 className="sr-only" id="dialog-title">Меню</h2>
      <nav className="menu-links" aria-label="Разделы сайта">
        {sectionIds.map((id, i) => (
          <Anchor key={id} to={id}>
            <span className="mono">0{i + 1}</span> {sections[id]} <Arrow />
          </Anchor>
        ))}
      </nav>
      <button type="button" className="action" onClick={book}>Записаться <Arrow /></button>
    </>
  )
}

const brands = ['XPEL', 'GYEON', 'RUPES', 'KOCH-CHEMIE', 'SUNTEK', 'GTECHNIQ']

function Materials() {
  return (
    <div className="materials">
      <div className="sr-only">Работаем с материалами {brands.join(', ')}</div>
      <div className="marquee" aria-hidden="true">
        {[0, 1, 2].map(n => (
          <div className="marquee-row" key={n}>
            {brands.map((brand, i) => <span className={'brand brand-' + i} key={brand}>{brand}</span>)}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Hero() {
  const hero = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '12%'])

  return (
    <section ref={hero} id="top" tabIndex={-1} aria-labelledby="hero-title" className="hero">
      <div className="hero-stage">
        <motion.div className="hero-visual" style={reduced ? undefined : { y }}>
          <img
            className="hero-photo"
            src={photo('hero')}
            alt="Графитовый BMW M4 с отражением фар на полу гаража"
            width="2400" height="1350" fetchPriority="high"
          />
        </motion.div>
        <div className="hero-shade" />
        <div className="frame hero-inner">
          <div className="hero-copy">
            <div className="mono hero-eyebrow">Студия в Москве</div>
            <h1 className="display" id="hero-title">
              <span>Детейлинг</span>{' '}
              <span>и защита</span>{' '}
              <span>кузова<i className="period" aria-hidden="true" /></span>
            </h1>
            <div className="hero-bottom">
              <p>Полиуретановая плёнка, керамика и полировка. Сохраняем заводской лак и глубину цвета.</p>
              <Anchor className="action hero-action" to="calculator">
                Рассчитать стоимость <Arrow size={23} />
              </Anchor>
            </div>
          </div>
          <Anchor to="services" className="scroll-hint" aria-label="Прокрутить к услугам">
            <span className="mono">Листайте вниз</span>
            <span className="round-arrow"><ArrowDown strokeWidth={1.5} size={21} aria-hidden="true" /></span>
          </Anchor>
        </div>
      </div>
      <Materials />
    </section>
  )
}
