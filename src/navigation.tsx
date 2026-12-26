import { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import type { ComponentProps } from 'react'
import { useReducedMotion } from 'framer-motion'
import Lenis from 'lenis'

export const sections = {
  services: 'Услуги',
  result: 'Результат',
  calculator: 'Расчёт',
  process: 'Процесс',
  contacts: 'Контакты',
}
export type Section = keyof typeof sections | 'top'
export const sectionIds = Object.keys(sections) as (keyof typeof sections)[]
export const Navigation = createContext<(id: Section) => void>(() => {})

export function useNavigation(locked: boolean, close: () => void) {
  const smooth = useRef<Lenis | null>(null)
  const initialHash = useRef(window.location.hash)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const instance = new Lenis({ autoRaf: true, lerp: 0.105, syncTouch: false })
    smooth.current = instance
    return () => {
      smooth.current = null
      instance.destroy()
    }
  }, [reduced])

  useEffect(() => {
    if (!locked) return
    const root = document.documentElement
    root.classList.add('locked')
    smooth.current?.stop()
    return () => {
      root.classList.remove('locked')
      smooth.current?.start()
    }
  }, [locked, reduced])

  const goTo = useCallback((id: string, immediate: boolean) => {
    const target = document.getElementById(id)
    if (!target) return
    const focus = () => target.focus({ preventScroll: true })
    const lenis = smooth.current
    if (lenis) {
      if (immediate) lenis.resize()
      lenis.scrollTo(target, { duration: 1.05, force: true, immediate, onComplete: focus })
    } else {
      target.scrollIntoView()
      focus()
    }
  }, [])

  // A shared fragment URL can arrive before React has mounted its target.
  useEffect(() => {
    const id = initialHash.current.slice(1)
    if (locked || !Object.hasOwn(sections, id)) return
    let active = true
    const frame = requestAnimationFrame(async () => {
      await document.fonts.ready
      if (!active || window.location.hash !== initialHash.current) return
      initialHash.current = ''
      goTo(id, true)
    })
    return () => { active = false; cancelAnimationFrame(frame) }
  }, [locked, goTo])

  return useCallback((id: Section) => {
    initialHash.current = ''
    close()
    requestAnimationFrame(() => {
      const hash = '#' + id
      if (window.location.hash !== hash) history.pushState(null, '', hash)
      goTo(id, false)
    })
  }, [close, goTo])
}

type AnchorProps = Omit<ComponentProps<'a'>, 'href'> & { to: Section }

export function Anchor({ to, ...props }: AnchorProps) {
  const navigate = useContext(Navigation)
  return (
    <a {...props} href={'#' + to} onClick={(event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return
      event.preventDefault()
      navigate(to)
    }} />
  )
}
