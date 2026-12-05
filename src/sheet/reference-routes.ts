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
