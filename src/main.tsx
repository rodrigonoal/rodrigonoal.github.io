import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import '@fontsource/source-sans-3/latin-700.css'
import './index.css'
import './sheet/redesign.css'
import App from './App.tsx'
import { SheetTheme } from './sheet/theme'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SheetTheme><App /></SheetTheme>
  </StrictMode>,
)
