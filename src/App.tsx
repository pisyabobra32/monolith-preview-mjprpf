import { useCallback, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Booking } from './Booking'
import { Calculator } from './Calculator'
import { Comparison } from './Comparison'
import { Header, Hero, MobileMenu, Preloader } from './Hero'
import { Footer, Process } from './Process'
import { ServiceDetails, Services } from './Services'
import type { Card } from './Services'
import { Dialog } from './ui'
import { Navigation, useNavigation } from './navigation'
import { estimate } from './estimate'
import type { Estimate, Selection } from './estimate'

type Overlay =
  | { type: 'menu' }
  | { type: 'booking'; quote?: Estimate }
  | { type: 'service'; card: Card }

export default function App() {
  const reduced = useReducedMotion()
  const [loading, setLoading] = useState(!reduced)
  const ready = useCallback(() => setLoading(false), [])
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [selection, setSelection] = useState<Selection>({ car: 'sedan', items: ['ceramic', 'polish'] })
  const quote = estimate(selection)
  const close = useCallback(() => setOverlay(null), [])
  const book = () => setOverlay({ type: 'booking' })
  const navigate = useNavigation(loading || !!overlay, close)

  return (
    <Navigation.Provider value={navigate}>
      {loading && <Preloader onDone={ready} />}
      <Header book={book} menuOpen={overlay?.type === 'menu'} openMenu={() => setOverlay({ type: 'menu' })} />
      <main>
        <Hero />
        <Services show={card => setOverlay({ type: 'service', card })} />
        <Comparison />
        <Calculator quote={quote} change={setSelection} book={() => setOverlay({ type: 'booking', quote })} />
        <Process />
      </main>
      <Footer book={book} />
      {overlay && (
        <Dialog key={overlay.type} variant={overlay.type} close={close}>
          {overlay.type === 'menu' && <MobileMenu book={book} />}
          {overlay.type === 'booking' && <Booking quote={overlay.quote} close={close} />}
          {overlay.type === 'service' && <ServiceDetails card={overlay.card} select={id => {
            setSelection({ car: selection.car, items: [id] })
            navigate('calculator')
          }} />}
        </Dialog>
      )}
    </Navigation.Provider>
  )
}
