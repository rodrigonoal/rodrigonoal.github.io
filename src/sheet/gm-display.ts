import type { ColorMode } from './theme-colors'

const storageKey = 'vagabond-gm-color-mode'
const changed = 'vagabond-gm-color-mode-change'
let memory: ColorMode | undefined

export function gmColorMode(): ColorMode {
  if (memory) return memory
  try { return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light' }
  catch { return 'light' }
}

export function setGmColorMode(mode: ColorMode) {
  try { localStorage.setItem(storageKey, mode); memory = undefined }
  catch { memory = mode }
  window.dispatchEvent(new Event(changed))
}

export function subscribeGmColorMode(listener: () => void) {
  const storageChanged = (event: StorageEvent) => { if (event.key === storageKey || event.key === null) listener() }
  window.addEventListener(changed, listener)
  window.addEventListener('storage', storageChanged)
  return () => { window.removeEventListener(changed, listener); window.removeEventListener('storage', storageChanged) }
}
