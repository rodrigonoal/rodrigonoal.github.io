import { statusRules } from '../catalog/status'

export const gmRounds = ['round', 'scene', 'shift'] as const
export const tokenKinds = ['hero', 'enemy', 'npc', 'object'] as const
export const tokenSymbols = ['initials', 'shield', 'sword', 'skull', 'star', 'person', 'box', 'flag', 'gem', 'wall', 'door'] as const
export const tokenColors = ['green', 'red', 'blue', 'purple', 'amber', 'ink'] as const

export type GmCondition = keyof typeof statusRules
export type GmEnemy = {
  id: number
  name: string
  profileId?: string
  variant?: number
  hp: number
  maxHp: number
  armor: number | null
  morale: number | null
  attacks: string
  conditions: GmCondition[]
  notes?: string
  kind?: 'enemy' | 'npc'
  color?: GmToken['color']
  symbol?: GmToken['symbol']
}
export type GmHero = {
  id: number; name: string; ancestry: string; heroClass: string; notes: string; archived: boolean
  hp: number | null; maxHp: number | null; armor: number | null; level: number | null; speed: number | null
  mana?: number | null; maxMana?: number | null; travelSpeed?: number | null
  saves: { fortitude: number | null; reflex: number | null; will: number | null }
  conditions: GmCondition[]; color: GmToken['color']; symbol: GmToken['symbol']
}
export type GmLink = { type: 'hero' | 'creature'; id: number }
export type GmToken = {
  id: number
  name: string
  kind: typeof tokenKinds[number]
  symbol: typeof tokenSymbols[number]
  color: typeof tokenColors[number]
  enemyId?: number
  heroId?: number
  width?: number
  height?: number
  x: number
  y: number
}
export type GmClock = { id: number; name: string; segments: number; filled: number; consequence: string; description?: string; archived?: boolean }
export type GmUnderlay = { src: string; x: number; y: number; width: number; height: number; scale: number }
export const gmUnderlayLimits = { dataLength: 640_000, minScale: 10, maxScale: 500, extent: 31 }
export type GmGrid = { mode: 'square' | 'hex'; hexKm: number }
export const defaultGmGrid: GmGrid = { mode: 'square', hexKm: 10 }
export type GmEncounterState = {
  columns: number
  rows: number
  underlay?: GmUnderlay
  grid?: GmGrid
  time: Record<typeof gmRounds[number], number>
  enemies: GmEnemy[]
  tokens: GmToken[]
  heroIds: number[]
}
export type GmEncounter = GmEncounterState & { id: number; name: string; notes: string; prepared?: GmEncounterState }
export type GmSession = { id: number; name: string; notes: string; activeEncounter: number; nextEncounterId: number; encounters: GmEncounter[]; clocks: GmClock[]; time: GmEncounterState['time'] }
export type GmTable = { activeSession: number; sessions: GmSession[]; heroes: GmHero[]; clocks: GmClock[]; notes: string }
export type EncounterEdit = (change: (encounter: GmEncounter) => GmEncounter, undoable?: boolean, label?: string) => void

export const gmLimits = {
  sessions: 100, encounters: 100, enemies: 150, tokens: 200, clocks: 40, heroes: 100,
  name: 90, notes: 60_000, description: 8_000, segments: 24,
  minGrid: 4, maxGrid: 30, number: 10_000,
}

export function nextGmId(items: readonly { id: number }[]) {
  const taken = new Set(items.map(({ id }) => id))
  let id = items.length + 1
  while (taken.has(id)) id++
  return id
}

export const newEncounter = (id: number, name = ''): GmEncounter => ({
  id, name, columns: 12, rows: 9, time: { round: 0, scene: 0, shift: 0 },
  enemies: [], tokens: [], heroIds: [], notes: '',
})
export const newSession = (id: number, name = ''): GmSession => ({
  id, name, notes: '', activeEncounter: 1, nextEncounterId: 2, encounters: [newEncounter(1)], clocks: [], time: { round: 0, scene: 0, shift: 0 },
})
export const initialGmTable = (): GmTable => ({ activeSession: 1, sessions: [newSession(1)], heroes: [], clocks: [], notes: '' })
export const currentGmSession = (table: GmTable) => table.sessions.find(({ id }) => id === table.activeSession)!
export const currentGmEncounter = (session: GmSession) => session.encounters.find(({ id }) => id === session.activeEncounter)!

export function patchGmSession(table: GmTable, id: number, apply: (session: GmSession) => GmSession) {
  const session = table.sessions.find((item) => item.id === id)
  if (!session) return table
  const next = apply(session)
  return next === session ? table : { ...table, sessions: table.sessions.map((item) => item === session ? next : item) }
}

export function patchGmEncounter(table: GmTable, sessionId: number, encounterId: number, apply: (encounter: GmEncounter) => GmEncounter) {
  return patchGmSession(table, sessionId, (session) => {
    const encounter = session.encounters.find(({ id }) => id === encounterId)
    if (!encounter) return session
    const next = apply(encounter)
    return next === encounter ? session : { ...session, encounters: session.encounters.map((item) => item === encounter ? next : item) }
  })
}

export function patchGmEnemy(encounter: GmEncounter, id: number, apply: (enemy: GmEnemy) => GmEnemy) {
  const enemy = encounter.enemies.find((item) => item.id === id)
  if (!enemy) return encounter
  const next = apply(enemy)
  return next === enemy ? encounter : { ...encounter, enemies: encounter.enemies.map((item) => item === enemy ? next : item) }
}

export function changeEnemyHp(encounter: GmEncounter, id: number, change: number) {
  if (!Number.isSafeInteger(change)) return encounter
  return patchGmEnemy(encounter, id, (enemy) => {
    const hp = Math.min(enemy.maxHp, Math.max(0, enemy.hp + change))
    return enemy.hp === hp ? enemy : { ...enemy, hp }
  })
}

export function encounterSnapshot({ columns, rows, enemies, tokens, time, heroIds, underlay, grid }: GmEncounter): GmEncounterState {
  return { columns, rows, enemies, tokens, time, heroIds, ...(underlay && { underlay }), ...(grid && { grid }) }
}

export function canPlaceToken(encounter: GmEncounter, x: number, y: number) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < encounter.columns && y < encounter.rows
}

export function firstOpenSquare(encounter: GmEncounter) {
  for (let y = 0; y < encounter.rows; y++) {
    for (let x = 0; x < encounter.columns; x++) {
      if (!encounter.tokens.some((token) => token.x === x && token.y === y)) return { x, y }
    }
  }
  return { x: 0, y: 0 }
}

export function moveGmToken(encounter: GmEncounter, id: number, x: number, y: number) {
  const token = encounter.tokens.find((item) => item.id === id)
  if (!token || token.x === x && token.y === y || !canPlaceToken(encounter, x, y) ||
    !canPlaceToken(encounter, x + (token.width ?? 1) - 1, y + (token.height ?? 1) - 1)) return encounter
  return { ...encounter, tokens: encounter.tokens.map((item) => item === token ? { ...token, x, y } : item) }
}

export function linkedToken(encounter: GmEncounter, link: GmLink) {
  return encounter.tokens.find((token) => link.type === 'hero' ? token.heroId === link.id : token.enemyId === link.id)
}

export function placeParticipant(encounter: GmEncounter, link: GmLink, x: number, y: number): GmEncounter {
  if (!canPlaceToken(encounter, x, y) || encounter.tokens.length >= gmLimits.tokens || linkedToken(encounter, link)) return encounter
  const hero = link.type === 'hero'
  const creature = hero ? undefined : encounter.enemies.find(({ id }) => id === link.id)
  if (hero ? !encounter.heroIds.includes(link.id) : !creature) return encounter
  const references = hero ? { heroId: link.id } : { enemyId: link.id }
  return { ...encounter, tokens: [...encounter.tokens, { id: nextGmId(encounter.tokens), ...references, x, y,
    name: '', kind: hero ? 'hero' : creature?.kind ?? 'enemy', color: hero ? 'blue' : 'red', symbol: hero ? 'initials' : 'skull' }] }
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min = 0, max = gmLimits.number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const text = (value: unknown, max = gmLimits.name): value is string => typeof value === 'string' && value.length <= max
const id = (value: unknown): value is number => integer(value, 1, Number.MAX_SAFE_INTEGER)
const contains = <T>(list: readonly T[], value: unknown): value is T => list.some((item) => item === value)
const nullable = (value: unknown) => value === null || integer(value)
const conditions = (value: unknown) => Array.isArray(value) &&
  value.every((item) => typeof item === 'string' && Object.hasOwn(statusRules, item)) && new Set(value).size === value.length
const optional = (value: unknown, valid: (candidate: unknown) => boolean) => value === undefined || valid(value)
const distance = (value: unknown, min = 0) => typeof value === 'number' && value >= min && value <= gmLimits.number
function rows<T extends { id: number }>(value: unknown, max: number, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.length <= max && value.every(check) &&
    new Set(value.map(({ id }) => id)).size === value.length
}
const clock = (value: unknown): value is GmClock => record(value) && id(value.id) && text(value.name) &&
  integer(value.segments, 1, gmLimits.segments) && integer(value.filled, 0, value.segments) &&
  text(value.consequence, gmLimits.description) && optional(value.description, (item) => text(item, gmLimits.description)) &&
  optional(value.archived, (item) => typeof item === 'boolean')
const enemy = (value: unknown): value is GmEnemy => record(value) && id(value.id) && text(value.name) &&
  (value.profileId === undefined || text(value.profileId, 120)) &&
  optional(value.variant, (item) => integer(item, 0, 1)) &&
  integer(value.maxHp, 1) && integer(value.hp, 0, value.maxHp) &&
  (value.armor === null || integer(value.armor)) && (value.morale === null || integer(value.morale)) &&
  text(value.attacks, gmLimits.description) && conditions(value.conditions) && optional(value.notes, (item) => text(item, gmLimits.description)) &&
  optional(value.kind, (kind) => kind === 'enemy' || kind === 'npc') && optional(value.color, (item) => contains(tokenColors, item)) &&
  optional(value.symbol, (item) => contains(tokenSymbols, item))
const hero = (value: unknown): value is GmHero => record(value) && id(value.id) && text(value.name) && !!value.name.trim() &&
  text(value.ancestry) && text(value.heroClass) && text(value.notes, gmLimits.description) && typeof value.archived === 'boolean' &&
  (value.maxHp === null ? value.hp === null : integer(value.maxHp) && integer(value.hp, 0, value.maxHp)) &&
  (value.maxMana == null ? value.mana == null : integer(value.maxMana) && integer(value.mana, 0, value.maxMana)) &&
  nullable(value.armor) && (value.level === null || integer(value.level, 1)) &&
  (value.speed === null || distance(value.speed)) && (value.travelSpeed == null || distance(value.travelSpeed)) && record(value.saves) &&
  ['fortitude', 'reflex', 'will'].every((key) => nullable((value.saves as Record<string, unknown>)[key])) && conditions(value.conditions) &&
  contains(tokenColors, value.color) && contains(tokenSymbols, value.symbol)
const token = (value: unknown): value is GmToken => record(value) && id(value.id) && text(value.name) &&
  contains(tokenKinds, value.kind) && contains(tokenSymbols, value.symbol) && contains(tokenColors, value.color) &&
  optional(value.enemyId, id) && optional(value.heroId, id) && !(value.enemyId !== undefined && value.heroId !== undefined) &&
  optional(value.width, (dimension) => integer(dimension, 1, gmLimits.maxGrid)) &&
  optional(value.height, (dimension) => integer(dimension, 1, gmLimits.maxGrid)) && integer(value.x) && integer(value.y)

const underlay = (value: unknown): value is GmUnderlay => record(value) && text(value.src, gmUnderlayLimits.dataLength) &&
  /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value.src) &&
  [value.x, value.y].every((position) => typeof position === 'number' && Math.abs(position) <= gmUnderlayLimits.extent * gmUnderlayLimits.maxScale / 100) &&
  [value.width, value.height].every((size) => typeof size === 'number' && size > 0 && size <= gmUnderlayLimits.extent) &&
  integer(value.scale, gmUnderlayLimits.minScale, gmUnderlayLimits.maxScale)
const grid = (value: unknown): value is GmGrid => record(value) && (value.mode === 'square' || value.mode === 'hex') && distance(value.hexKm, .1)

function encounterState(value: unknown): value is GmEncounterState {
  if (!record(value) || !integer(value.columns, gmLimits.minGrid, gmLimits.maxGrid) ||
    !integer(value.rows, gmLimits.minGrid, gmLimits.maxGrid) ||
    !rows(value.enemies, gmLimits.enemies, enemy) || !rows(value.tokens, gmLimits.tokens, token) ||
    !optional(value.underlay, underlay) || !optional(value.grid, grid)) return false
  const { columns, rows: height, enemies, tokens, time } = value
  const links = tokens.flatMap(({ enemyId }) => enemyId === undefined ? [] : [enemyId])
  const heroLinks = tokens.flatMap(({ heroId }) => heroId === undefined ? [] : [heroId])
  const heroIds = value.heroIds ?? []
  return tokens.every((item) => item.x + (item.width ?? 1) <= columns && item.y + (item.height ?? 1) <= height) &&
    new Set(links).size === links.length && links.every((link) => enemies.some(({ id }) => id === link)) &&
    Array.isArray(heroIds) && heroIds.length <= gmLimits.heroes && heroIds.every(id) && new Set(heroIds).size === heroIds.length &&
    new Set(heroLinks).size === heroLinks.length && heroLinks.every((link) => heroIds.includes(link)) &&
    record(time) && gmRounds.every((unit) => integer(time[unit]))
}
const encounter = (value: unknown): value is GmEncounter => record(value) && id(value.id) && text(value.name) &&
  optional(value.notes, (item) => text(item, gmLimits.notes)) &&
  (value.prepared === undefined || encounterState(value.prepared)) && encounterState(value)
const session = (value: unknown): value is GmSession => record(value) && id(value.id) && text(value.name) &&
  text(value.notes, gmLimits.notes) && rows(value.encounters, gmLimits.encounters, encounter) && rows(value.clocks, gmLimits.clocks, clock) &&
  optional(value.time, (item) => record(item) && optional(item.round, integer) && integer(item.scene) && integer(item.shift)) &&
  optional(value.nextEncounterId, (item) => id(item) && (value.encounters as GmEncounter[]).every(({ id }) => id < item)) &&
  value.encounters.some(({ id }) => id === value.activeEncounter)

export const gmStorageKey = 'vagabond-gm-table'
export const gmBackup = (table: GmTable, formatted = true) => JSON.stringify({ format: 'vagabond-gm-table', version: 2, table }, null, formatted ? 2 : undefined)

export function readGmBackup(content: string): GmTable | undefined {
  try {
    const value: unknown = JSON.parse(content)
    if (!record(value) || value.format !== 'vagabond-gm-table' || (value.version !== 1 && value.version !== 2) || !record(value.table)) return
    const { activeSession, sessions, heroes = [], clocks = [], notes = '' } = value.table
    if (!rows(heroes, gmLimits.heroes, hero) || !rows(clocks, gmLimits.clocks, clock) || !text(notes, gmLimits.notes)) return
    if (id(activeSession) && rows(sessions, gmLimits.sessions, session) && sessions.some(({ id }) => id === activeSession)) {
      const roster = new Set(heroes.map(({ id }) => id))
      const valid = ({ heroIds }: GmEncounterState) => (heroIds ?? []).every((id) => roster.has(id))
      if (sessions.some((session) => session.encounters.some((item) => !valid(item) || item.prepared && !valid(item.prepared)))) return
      return { activeSession, heroes, clocks, notes, sessions: sessions.map((session) => {
        const time = { ...currentGmEncounter(session).time, ...session.time }
        return { ...session, time, nextEncounterId: session.nextEncounterId ?? Math.max(...session.encounters.map(({ id }) => id)) + 1,
          encounters: session.encounters.map((item) => ({
          ...item, notes: item.notes ?? '', heroIds: item.heroIds ?? [],
          prepared: item.prepared && { ...item.prepared, heroIds: item.prepared.heroIds ?? [] },
        })) }
      }) }
    }
  } catch { /* Invalid JSON leaves the current table intact. */ }
}
