import { lazy, StrictMode, Suspense, useSyncExternalStore } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import '@fontsource/source-sans-3/latin-700.css'
import './index.css'
import './sheet/redesign.css'
import { SheetTheme } from './sheet/theme'
import { gmPresentationId } from './domain/gm-presentation'
import { gmColorMode, subscribeGmColorMode } from './sheet/gm-display'

const GmPresentation = lazy(() => import('./sheet/GmPresentation'))
const hash = () => window.location.hash
const isPresentationRoute = (route: string) => route.startsWith('#gm-apresentacao')
const loadApp = () => import('./App')
const DeferredApp = lazy(loadApp)
const subscribeHash = (change: () => void) => {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}

function LocalApplication({ App = DeferredApp }: { App?: ComponentType }) {
  const route = useSyncExternalStore(subscribeHash, hash)
  const gmTheme = useSyncExternalStore(subscribeGmColorMode, gmColorMode)
  const presentation = gmPresentationId(route)
  if (presentation) return <SheetTheme mode={gmTheme}><Suspense fallback={<main className="gm-view-status" role="status">Carregando apresentação…</main>}>
    <GmPresentation id={presentation} />
  </Suspense></SheetTheme>
  if (isPresentationRoute(route)) return <main className="gm-view-status">Abra a apresentação pela Mesa do Mestre.</main>
  return <SheetTheme mode={/^#gm(?:$|-)/.test(route) ? gmTheme : 'light'}><Suspense fallback={null}><App /></Suspense></SheetTheme>
}

const root = createRoot(document.getElementById('root')!)
const mount = (App?: ComponentType) => root.render(<StrictMode><LocalApplication App={App} /></StrictMode>)
if (isPresentationRoute(hash())) mount()
else void loadApp().then(({ default: App }) => mount(App), () => {
  root.render(<main className="library-page" role="alert">
    <p>A ficha não pôde ser carregada.</p>
    <button className="button" type="button" onClick={() => window.location.reload()}>Recarregar</button>
  </main>)
})
