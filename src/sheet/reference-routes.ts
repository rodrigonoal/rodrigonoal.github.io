import type { MouseEvent } from 'react'
import type { PlayerCreatureUse } from '../domain/player-creatures'

export const referencePages = {
  ancestries: 'referencia-ancestralidades',
  classes: 'referencia-classes',
  perks: 'referencia-talentos',
  alchemy: 'referencia-alquimia',
  spells: 'referencia',
  bestiary: 'referencia-bestiario',
} as const

export type ReferenceCatalog = keyof typeof referencePages
export const referenceCatalogs = Object.keys(referencePages) as ReferenceCatalog[]

export const referenceLabels: Record<ReferenceCatalog, readonly [string, string]> = {
  spells: ['Feitiços', 'Spells'], perks: ['Talentos', 'Perks'], alchemy: ['Alquimia', 'Alchemy'],
  classes: ['Classes', 'Classes'], ancestries: ['Ancestralidades', 'Ancestries'],
  bestiary: ['Bestiário', 'Bestiary'],
}

export const creatureReferencePages: Record<PlayerCreatureUse, string> = {
  druid: referencePages.bestiary,
  summon: 'referencia-bestiario-invocador',
  companion: 'referencia-bestiario-companheiro',
  familiar: 'referencia-bestiario-familiar',
}

export function bestiaryUseForPage(page: string) {
  return (Object.keys(creatureReferencePages) as PlayerCreatureUse[]).find((use) => creatureReferencePages[use] === page)
}

export function catalogForPage(page: string) {
  if (bestiaryUseForPage(page) || ['referencia-feras', 'referencia-lacaios', 'referencia-invocacoes'].includes(page)) return 'bestiary'
  if (['referencia-equipamentos', 'referencia-reliquias', 'referencia-regras'].includes(page)) return 'spells'
  return referenceCatalogs.find((catalog) => referencePages[catalog] === page)
}

export const gmLibraryPages = { guide: 'gm-guia', bestiary: 'gm-referencia-bestiario', tables: 'gm-referencia-tabelas' } as const
export type GmLibraryPage = keyof typeof gmLibraryPages

export function gmLibraryRoute(page: string): { category: GmLibraryPage; entry?: string } | undefined {
  if (page === 'gm-referencia') return { category: 'bestiary' as const, entry: undefined }
  const [path, entry, extra] = page.split('/')
  if (extra !== undefined || entry !== undefined && !/^[a-z0-9-]+$/.test(entry)) return
  const category = (Object.keys(gmLibraryPages) as GmLibraryPage[]).find((key) => gmLibraryPages[key] === path)
  if (category) return { category, entry }
}

export function gmLibraryHref(category: GmLibraryPage, entry?: string) {
  return `#${gmLibraryPages[category]}${entry ? `/${entry}` : ''}`
}

export function openGmLibraryEntry(href: string) {
  if (window.location.hash === href) return
  const oldURL = window.location.href
  window.history.pushState({ gmLibraryEntry: href }, '', href)
  window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }))
}

export function followGmLibraryEntry(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  openGmLibraryEntry(event.currentTarget.hash)
}
