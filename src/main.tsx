import { lazy, StrictMode, Suspense, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import '@fontsource/source-sans-3/latin-700.css'
import './index.css'
import './sheet/redesign.css'
import App from './App.tsx'
import { SheetTheme } from './sheet/theme'
import { gmPresentationId } from './domain/gm-presentation'
import { gmColorMode, subscribeGmColorMode } from './sheet/gm-display'

const GmPresentation = lazy(() => import('./sheet/GmPresentation'))
const hash = () => window.location.hash
const subscribeHash = (change: () => void) => {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}

function LocalApplication() {
  const route = useSyncExternalStore(subscribeHash, hash)
  const gmTheme = useSyncExternalStore(subscribeGmColorMode, gmColorMode)
  const presentation = gmPresentationId(route)
  if (presentation) return <SheetTheme mode={gmTheme}><Suspense fallback={<main className="gm-view-status" role="status">Carregando apresentação…</main>}>
    <GmPresentation id={presentation} />
  </Suspense></SheetTheme>
  if (route.startsWith('#gm-apresentacao')) return <main className="gm-view-status">Abra a apresentação pela Mesa do Mestre.</main>
  return <SheetTheme mode={/^#gm(?:$|-)/.test(route) ? gmTheme : 'light'}><App /></SheetTheme>
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocalApplication />
  </StrictMode>,
)
