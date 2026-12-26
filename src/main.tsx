import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/manrope'
import '@fontsource-variable/unbounded'
import '@fontsource-variable/jetbrains-mono'
import 'lenis/dist/lenis.css'
import './styles.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.2, 0.7, 0.15, 1] }}>
      <App />
    </MotionConfig>
  </StrictMode>,
)
