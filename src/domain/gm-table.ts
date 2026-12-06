import { statusRules } from '../catalog/status'

export const gmRounds = ['round', 'scene', 'shift'] as const
export const tokenKinds = ['hero', 'enemy', 'npc', 'object'] as const
export const tokenSymbols = [
  'initials', 'shield', 'sword', 'skull', 'star', 'person', 'box', 'flag', 'gem', 'wall', 'door',
  'compass', 'pickaxe', 'leaf', 'clover', 'flame', 'moon', 'axe', 'feather', 'mountain', 'paw', 'sparkles', 'sun',
] as const
export const tokenColors = [
  'green', 'red', 'blue', 'purple', 'amber', 'ink', 'teal', 'rose', 'copper', 'olive', 'gold',
  'cyan', 'walnut', 'navy', 'fuchsia', 'steel', 'indigo', 'berry',
] as const

const classColors = new Map(Object.entries<typeof tokenColors[number]>({
  alchemist: 'teal', barbarian: 'red', bard: 'berry', dancer: 'rose', druid: 'green', fighter: 'blue',
  gunslinger: 'copper', hunter: 'olive', luminary: 'gold', magus: 'cyan', merchant: 'amber', pugilist: 'walnut',
  revelator: 'navy', rogue: 'ink', sorcerer: 'fuchsia', vanguard: 'steel', witch: 'purple', wizard: 'indigo',
}))
const ancestrySymbols = new Map(Object.entries<typeof tokenSymbols[number]>({
  human: 'compass', dwarf: 'pickaxe', elf: 'leaf', halfling: 'clover', draken: 'flame', goblin: 'moon', orc: 'axe',
}))

export function gmHeroAppearance(classId?: string, ancestryId?: string): Pick<GmHero, 'color' | 'symbol'> {
  return { color: classColors.get(classId ?? '') ?? 'blue', symbol: ancestrySymbols.get(ancestryId ?? '') ?? 'initials' }
}

export type GmCondition = keyof typeof statusRules
export type GmCounter = { id: number; name: string; value: number; max?: number }
export type GmPublication = { visible?: boolean; name?: string; showName?: boolean; showHealth?: boolean; showConditions?: boolean }
export const gmOverlayTools = ['aura', 'cone', 'line', 'cube', 'sphere', 'glyph'] as const
export type GmOverlay = {
  id: number; tool: typeof gmOverlayTools[number]; origin: { x: number; y: number }; end?: { x: number; y: number }
  steps: number; widthSteps: number; heightSteps: number; name: string; color: typeof tokenColors[number]
  opacity: number; notes?: string; public?: boolean
}
export type GmGridStyle = { visible?: boolean; color?: string; opacity?: number }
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
  group?: string
  counters?: GmCounter[]
}
export type GmHero = {
  id: number; name: string; ancestry: string; heroClass: string; notes: string; archived: boolean
  hp: number | null; maxHp: number | null; armor: number | null; level: number | null; speed: number | null
  mana?: number | null; maxMana?: number | null; travelSpeed?: number | null
  saves: { fortitude: number | null; reflex: number | null; will: number | null }
  conditions: GmCondition[]; color: GmToken['color']; symbol: GmToken['symbol']
  group?: string; counters?: GmCounter[]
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
  publication?: GmPublication
  notes?: string
  shape?: 'circle' | 'square' | 'diamond'
  x: number
  y: number
}
export function gmMarkerIsPublic(token: Pick<GmToken, 'publication' | 'heroId' | 'kind'>) {
  return token.publication?.visible ?? (token.heroId !== undefined || token.kind === 'enemy')
}

export type GmClock = { id: number; name: string; segments: number; filled: number; consequence: string; description?: string; archived?: boolean; public?: boolean }
export type GmMapAsset = { id: string; name: string; src: string }
export type GmUnderlay = { src: string; x: number; y: number; width: number; height: number; scale: number; assetId?: string; locked?: boolean }
export const gmUnderlayLimits = { dataLength: 640_000, minScale: 10, maxScale: 500, extent: 31 }
export type GmGrid = { mode: 'square' | 'hex'; hexKm: number }
export const defaultGmGrid: GmGrid = { mode: 'square', hexKm: 10 }
export type GmEncounterState = {
  columns: number
  rows: number
  underlay?: GmUnderlay
  grid?: GmGrid
  gridStyle?: GmGridStyle
  overlays?: GmOverlay[]
  acted?: { heroIds: number[]; enemyIds: number[] }
  clocks?: GmClock[]
  counters?: GmCounter[]
  time: Record<typeof gmRounds[number], number>
  enemies: GmEnemy[]
  tokens: GmToken[]
  heroIds: number[]
}
export type GmEncounter = GmEncounterState & { id: number; name: string; notes: string; prepared?: GmEncounterState }
export type GmSession = {
  id: number; name: string; notes: string; activeEncounter: number; nextEncounterId: number; encounters: GmEncounter[]
  clocks: GmClock[]; counters?: GmCounter[]; time: GmEncounterState['time']
}
export type GmTable = { activeSession: number; sessions: GmSession[]; heroes: GmHero[]; clocks: GmClock[]; notes: string;
  mapLibrary?: GmMapAsset[]; favorites?: string[] }
export type EncounterEdit = (change: (encounter: GmEncounter) => GmEncounter, undoable?: boolean, label?: string) => void

export const gmLimits = {
  sessions: 100, encounters: 100, enemies: 150, tokens: 200, clocks: 40, heroes: 100, overlays: 80, counters: 24, maps: 80,
  name: 90, notes: 60_000, description: 8_000, segments: 24,
  minGrid: 4, maxGrid: 30, number: 10_000, favorites: 50,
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

export function encounterSnapshot({ id: _id, name: _name, notes: _notes, prepared: _prepared, ...state }: GmEncounter): GmEncounterState {
  return state
}

export function restoreEncounterSnapshot(encounter: GmEncounter, state: GmEncounterState): GmEncounter {
  return { ...state, id: encounter.id, name: encounter.name, notes: encounter.notes, prepared: encounter.prepared }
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
const bool = (value: unknown) => typeof value === 'boolean'
const distance = (value: unknown, min = 0) => typeof value === 'number' && value >= min && value <= gmLimits.number
const ratio = (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1
function rows<T extends { id: number }>(value: unknown, max: number, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.length <= max && value.every(check) &&
    new Set(value.map(({ id }) => id)).size === value.length
}
const clock = (value: unknown): value is GmClock => record(value) && id(value.id) && text(value.name) &&
  integer(value.segments, 1, gmLimits.segments) && integer(value.filled, 0, value.segments) &&
  text(value.consequence, gmLimits.description) && optional(value.description, (item) => text(item, gmLimits.description)) &&
  optional(value.archived, bool) && optional(value.public, bool)
const counter = (value: unknown): value is GmCounter => record(value) && id(value.id) && text(value.name) && !!value.name.trim() &&
  integer(value.value) && (value.max === undefined || integer(value.max, value.value))
const counters = (value: unknown) => rows(value, gmLimits.counters, counter)
const group = (value: unknown) => text(value)
const enemy = (value: unknown): value is GmEnemy => record(value) && id(value.id) && text(value.name) &&
  (value.profileId === undefined || text(value.profileId, 120)) &&
  optional(value.variant, (item) => integer(item, 0, 1)) &&
  integer(value.maxHp, 1) && integer(value.hp, 0, value.maxHp) &&
  (value.armor === null || integer(value.armor)) && (value.morale === null || integer(value.morale)) &&
  text(value.attacks, gmLimits.description) && conditions(value.conditions) && optional(value.notes, (item) => text(item, gmLimits.description)) &&
  optional(value.kind, (kind) => kind === 'enemy' || kind === 'npc') && optional(value.color, (item) => contains(tokenColors, item)) &&
  optional(value.symbol, (item) => contains(tokenSymbols, item)) && optional(value.group, group) && optional(value.counters, counters)
const hero = (value: unknown): value is GmHero => record(value) && id(value.id) && text(value.name) && !!value.name.trim() &&
  text(value.ancestry) && text(value.heroClass) && text(value.notes, gmLimits.description) && typeof value.archived === 'boolean' &&
  (value.maxHp === null ? value.hp === null : integer(value.maxHp) && integer(value.hp, 0, value.maxHp)) &&
  (value.maxMana == null ? value.mana == null : integer(value.maxMana) && integer(value.mana, 0, value.maxMana)) &&
  nullable(value.armor) && (value.level === null || integer(value.level, 1)) &&
  (value.speed === null || distance(value.speed)) && (value.travelSpeed == null || distance(value.travelSpeed)) && record(value.saves) &&
  ['fortitude', 'reflex', 'will'].every((key) => nullable((value.saves as Record<string, unknown>)[key])) && conditions(value.conditions) &&
  contains(tokenColors, value.color) && contains(tokenSymbols, value.symbol) && optional(value.group, group) && optional(value.counters, counters)
const publication = (value: unknown): value is GmPublication => record(value) && optional(value.name, group) &&
  [value.visible, value.showName, value.showHealth, value.showConditions].every((item) => optional(item, bool))
const token = (value: unknown): value is GmToken => record(value) && id(value.id) && text(value.name) &&
  contains(tokenKinds, value.kind) && contains(tokenSymbols, value.symbol) && contains(tokenColors, value.color) &&
  optional(value.enemyId, id) && optional(value.heroId, id) && !(value.enemyId !== undefined && value.heroId !== undefined) &&
  optional(value.width, (dimension) => integer(dimension, 1, gmLimits.maxGrid)) &&
  optional(value.height, (dimension) => integer(dimension, 1, gmLimits.maxGrid)) && integer(value.x) && integer(value.y) &&
  optional(value.publication, publication) && optional(value.notes, (item) => text(item, gmLimits.description)) &&
  optional(value.shape, (item) => item === 'circle' || item === 'square' || item === 'diamond')

const assetId = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
export const isGmMapImage = (value: unknown): value is string => text(value, gmUnderlayLimits.dataLength) &&
  /^(?:data:image\/png;base64,iVBORw0KGgo|data:image\/jpeg;base64,\/9j\/|data:image\/webp;base64,UklGR)[A-Za-z0-9+/]*={0,2}$/.test(value)
const underlay = (value: unknown): value is GmUnderlay => record(value) && isGmMapImage(value.src) &&
  optional(value.assetId, assetId) && optional(value.locked, bool) &&
  [value.x, value.y].every((position) => typeof position === 'number' && Math.abs(position) <= gmUnderlayLimits.extent * gmUnderlayLimits.maxScale / 100) &&
  [value.width, value.height].every((size) => typeof size === 'number' && size > 0 && size <= gmUnderlayLimits.extent) &&
  integer(value.scale, gmUnderlayLimits.minScale, gmUnderlayLimits.maxScale)
const grid = (value: unknown): value is GmGrid => record(value) && (value.mode === 'square' || value.mode === 'hex') && distance(value.hexKm, .1)
const gridStyle = (value: unknown): value is GmGridStyle => record(value) && optional(value.visible, bool) &&
  optional(value.color, (color) => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color)) && optional(value.opacity, ratio)

function overlay(value: unknown, columns: number, height: number): value is GmOverlay {
  const point = (entry: unknown): entry is GmOverlay['origin'] => record(entry) && integer(entry.x, 0, columns - 1) && integer(entry.y, 0, height - 1)
  if (!record(value) || !id(value.id) || !contains(gmOverlayTools, value.tool) || !point(value.origin) || !optional(value.end, point) ||
    ![value.steps, value.widthSteps, value.heightSteps].every((steps) => integer(steps, 0, 30))) return false
  if ((value.tool === 'cone' || value.tool === 'line') &&
    (!point(value.end) || (value.origin.x === value.end.x && value.origin.y === value.end.y))) return false
  return text(value.name) && contains(tokenColors, value.color) && ratio(value.opacity) && optional(value.public, bool) &&
    optional(value.notes, (item) => text(item, gmLimits.description))
}

function encounterState(value: unknown): value is GmEncounterState {
  if (!record(value) || !integer(value.columns, gmLimits.minGrid, gmLimits.maxGrid) ||
    !integer(value.rows, gmLimits.minGrid, gmLimits.maxGrid) ||
    !rows(value.enemies, gmLimits.enemies, enemy) || !rows(value.tokens, gmLimits.tokens, token) ||
    !optional(value.underlay, underlay) || !optional(value.grid, grid) || !optional(value.gridStyle, gridStyle) ||
    !optional(value.counters, counters) || !optional(value.clocks, (items) => rows(items, gmLimits.clocks, clock))) return false
  const { columns, rows: height, enemies, tokens, time } = value
  if (!optional(value.overlays, (items) => rows(items, gmLimits.overlays, (item): item is GmOverlay => overlay(item, columns, height)))) return false
  const links = tokens.flatMap(({ enemyId }) => enemyId === undefined ? [] : [enemyId])
  const heroLinks = tokens.flatMap(({ heroId }) => heroId === undefined ? [] : [heroId])
  const heroIds = value.heroIds ?? []
  const linkedIds = (entries: unknown, allowed: unknown) => Array.isArray(entries) && Array.isArray(allowed) &&
    entries.every((entry) => allowed.includes(entry)) && new Set(entries).size === entries.length
  return tokens.every((item) => item.x + (item.width ?? 1) <= columns && item.y + (item.height ?? 1) <= height) &&
    tokens.every((item) => item.heroId !== undefined ? item.kind === 'hero' : item.enemyId === undefined ||
      enemies.some((entry) => entry.id === item.enemyId && (entry.kind ?? 'enemy') === item.kind)) &&
    new Set(links).size === links.length && links.every((link) => enemies.some(({ id }) => id === link)) &&
    Array.isArray(heroIds) && heroIds.length <= gmLimits.heroes && heroIds.every(id) && new Set(heroIds).size === heroIds.length &&
    new Set(heroLinks).size === heroLinks.length && heroLinks.every((link) => heroIds.includes(link)) &&
    optional(value.acted, (acted) => record(acted) && linkedIds(acted.heroIds, heroIds) && linkedIds(acted.enemyIds, enemies.map(({ id }) => id))) &&
    record(time) && gmRounds.every((unit) => integer(time[unit]))
}
const encounter = (value: unknown): value is GmEncounter => record(value) && id(value.id) && text(value.name) &&
  optional(value.notes, (item) => text(item, gmLimits.notes)) &&
  (value.prepared === undefined || encounterState(value.prepared)) && encounterState(value)
const session = (value: unknown): value is GmSession => record(value) && id(value.id) && text(value.name) &&
  text(value.notes, gmLimits.notes) && rows(value.encounters, gmLimits.encounters, encounter) && rows(value.clocks, gmLimits.clocks, clock) &&
  optional(value.time, (item) => record(item) && optional(item.round, integer) && integer(item.scene) && integer(item.shift)) && optional(value.counters, counters) &&
  value.encounters.every(({ id }) => id < Number.MAX_SAFE_INTEGER) &&
  optional(value.nextEncounterId, (item) => id(item) && (value.encounters as GmEncounter[]).every(({ id }) => id < item)) &&
  value.encounters.some(({ id }) => id === value.activeEncounter)

export const gmStorageKey = 'vagabond-gm-table'

export function mapGmUnderlays<T extends { underlay?: object }>(encounter: T & { prepared?: T }, map: (underlay: object) => object) {
  const live = encounter.underlay ? { ...encounter, underlay: map(encounter.underlay) } : encounter
  const saved = encounter.prepared?.underlay
  return saved ? { ...live, prepared: { ...encounter.prepared, underlay: map(saved) } } : live
}

function archive(table: GmTable, forStorage: boolean) {
  if (!table.mapLibrary) return { format: 'vagabond-gm-table', version: 2, table }
  const detach = (layer: object) => {
    const { src, ...rest } = layer as GmUnderlay
    return rest.assetId ? rest : { ...rest, src }
  }
  const mapLibrary = forStorage ? table.mapLibrary.map(({ id, name }) => ({ id, name })) : table.mapLibrary
  return { format: 'vagabond-gm-table', version: 3, table: { ...table, mapLibrary,
    sessions: table.sessions.map((session) => ({ ...session, encounters: session.encounters.map((entry) => mapGmUnderlays(entry, detach)) })),
  } }
}

export const gmBackup = (table: GmTable, formatted = true) => JSON.stringify(archive(table, false), null, formatted ? 2 : undefined)
export const gmStoredTable = (table: GmTable) => JSON.stringify(archive(table, true))

export function parseGmArchive(content: string): unknown {
  try { return JSON.parse(content) }
  catch { return undefined }
}

export function gmArchiveImageIds(value: unknown): string[] {
  if (!record(value) || value.format !== 'vagabond-gm-table' || value.version !== 3 || !record(value.table)) return []
  const library = value.table.mapLibrary
  return Array.isArray(library) && library.length <= gmLimits.maps
    ? library.flatMap((entry) => record(entry) && assetId(entry.id) && entry.src === undefined ? [entry.id] : []) : []
}

export const gmStoredImageIds = (content: string) => gmArchiveImageIds(parseGmArchive(content))

export function readGmBackup(content: string, storedImages?: ReadonlyMap<string, string>): GmTable | undefined {
  return decodeGmArchive(parseGmArchive(content), storedImages)
}

export function decodeGmArchive(value: unknown, storedImages?: ReadonlyMap<string, string>): GmTable | undefined {
  try {
    if (!record(value) || value.format !== 'vagabond-gm-table' || ![1, 2, 3].includes(value.version as number) || !record(value.table)) return
    const { activeSession, heroes = [], clocks = [], notes = '', favorites } = value.table
    let { sessions } = value.table
    let mapLibrary: GmMapAsset[] | undefined
    if (value.version === 3) {
      const entries = value.table.mapLibrary
      if (!Array.isArray(entries) || entries.length > gmLimits.maps || !Array.isArray(sessions)) return
      mapLibrary = []
      const imageSources = new Map<string, string>()
      for (const entry of entries) {
        if (!record(entry) || !assetId(entry.id) || !text(entry.name) || !entry.name.trim() || imageSources.has(entry.id)) return
        const src = entry.src ?? storedImages?.get(entry.id)
        if (!isGmMapImage(src)) return
        imageSources.set(entry.id, src)
        mapLibrary.push({ id: entry.id, name: entry.name, src })
      }
      const attach = (layer: unknown) => {
        if (!record(layer) || layer.assetId === undefined) return layer
        const src = assetId(layer.assetId) ? imageSources.get(layer.assetId) : undefined
        return { ...layer, src }
      }
      sessions = sessions.map((item) => record(item) && Array.isArray(item.encounters) ? { ...item, encounters: item.encounters.map((area) =>
        record(area) ? { ...area, underlay: attach(area.underlay),
          prepared: record(area.prepared) ? { ...area.prepared, underlay: attach(area.prepared.underlay) } : area.prepared } : area) } : item)
    }
    if (!rows(heroes, gmLimits.heroes, hero) || !rows(clocks, gmLimits.clocks, clock) || !text(notes, gmLimits.notes)) return
    if (favorites !== undefined && (!Array.isArray(favorites) || favorites.length > gmLimits.favorites ||
      !favorites.every((item) => typeof item === 'string' && /^[a-z\d][a-z\d-]{0,119}$/i.test(item)) || new Set(favorites).size !== favorites.length)) return
    if (id(activeSession) && rows(sessions, gmLimits.sessions, session) && sessions.some(({ id }) => id === activeSession)) {
      const roster = new Set(heroes.map(({ id }) => id))
      const valid = ({ heroIds }: GmEncounterState) => (heroIds ?? []).every((id) => roster.has(id))
      if (sessions.some((session) => session.encounters.some((item) => !valid(item) || item.prepared && !valid(item.prepared)))) return
      const images = new Set(mapLibrary?.map(({ id }) => id))
      const validImage = (item: GmEncounterState) => !item.underlay?.assetId || images.has(item.underlay.assetId)
      if (sessions.some((session) => session.encounters.some((item) => !validImage(item) || item.prepared && !validImage(item.prepared)))) return
      return { activeSession, heroes, clocks, notes, ...(mapLibrary && { mapLibrary }), ...(favorites && { favorites }), sessions: sessions.map((session) => {
        const time = { ...currentGmEncounter(session).time, ...session.time }
        return { ...session, time, nextEncounterId: session.nextEncounterId ?? Math.max(...session.encounters.map(({ id }) => id)) + 1,
          encounters: session.encounters.map((item) => ({
          ...item, notes: item.notes ?? '', heroIds: item.heroIds ?? [],
          prepared: item.prepared && { ...item.prepared, heroIds: item.prepared.heroIds ?? [] },
        })) }
      }) }
    }
  } catch { /* An invalid archive leaves the current table intact. */ }
}
