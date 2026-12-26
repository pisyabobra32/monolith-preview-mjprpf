import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, X } from 'lucide-react'
import { Anchor } from './navigation'

export function Logo() {
  return (
    <Anchor to="top" className="logo" aria-label="MONOLITH, в начало">
      <span className="logo-mark" aria-hidden="true"><i /><i /><i /></span>
      MONOLITH
    </Anchor>
  )
}

export function Arrow({ size = 21 }: { size?: number }) {
  return <ArrowUpRight size={size} strokeWidth={1.5} aria-hidden="true" />
}

export function Index({ number, children }: { number: string; children: ReactNode }) {
  return (
    <div className="section-index mono">
      <span>{number}</span> <span className="text-accent">//</span> {children}
    </div>
  )
}

export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -3% 0px' }}
      transition={{ duration: 0.7 }}
    >
      {children}
    </motion.div>
  )
}

type DialogProps = {
  children: ReactNode
  close: () => void
  variant: 'menu' | 'service' | 'booking'
}

export function Dialog({ children, close, variant }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className={'dialog dialog-' + variant}
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
      data-lenis-prevent=""
    >
      <div className="dialog-content">
        <button type="button" className="close" aria-label="Закрыть" onClick={close}>
          <X size={25} strokeWidth={1.5} aria-hidden="true" />
        </button>
        {children}
      </div>
    </dialog>
  )
}
