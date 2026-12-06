import { defaultGmGrid } from './gm-table'
import type { GmClock, GmCondition, GmEncounter, GmHero, GmToken } from './gm-table'

export type GmPresentationCamera = { zoom: number; centerX: number; centerY: number }
export type GmPresentationSettings = {
  background: boolean
  grid: boolean
  names: boolean
  conditions: boolean
  heroHealth: boolean
  healthBars: boolean
  overlays: boolean
  followCamera: boolean
}

export const initialGmPresentationSettings: GmPresentationSettings = {
  background: false, grid: true, names: true, conditions: true, heroHealth: false,
  healthBars: true, overlays: true, followCamera: false,
}

type PublicToken = Pick<GmToken, 'id' | 'x' | 'y' | 'width' | 'height' | 'color' | 'symbol' | 'shape'> & {
  kind: 'hero' | 'object' | 'marker'
  label: boolean
  name?: string
  conditions?: readonly GmCondition[]
  health?: { fraction?: number; points?: { current: number; max: number } }
}

type Overlay = NonNullable<GmEncounter['overlays']>[number]
type PublicOverlay = Pick<Overlay, 'id' | 'tool' | 'origin' | 'end' | 'steps' | 'widthSteps' | 'heightSteps' | 'color' | 'opacity'>

export type GmPublicScene = {
  language: 'pt' | 'en'
  grid: { columns: number; rows: number; hex: boolean; visible: boolean; color?: string; opacity?: number }
  background?: { src: string; x: number; y: number; width: number; height: number; scale: number }
  tokens: PublicToken[]
  overlays: PublicOverlay[]
  clocks: { id: string; name: string; segments: number; filled: number }[]
  camera?: GmPresentationCamera
}

export type GmPresentationSource = {
  encounter: GmEncounter
  heroes: readonly GmHero[]
  clocks?: readonly GmClock[]
  camera?: GmPresentationCamera
}
export function projectGmScene({ encounter, heroes, clocks = [], camera }: GmPresentationSource,
  settings: GmPresentationSettings, language: GmPublicScene['language']): GmPublicScene {
  const heroById = new Map(heroes.map((hero) => [hero.id, hero]))
  const creatureById = new Map(encounter.enemies.map((creature) => [creature.id, creature]))
  const tokens = encounter.tokens.flatMap<PublicToken>((token) => {
    const hero = token.heroId === undefined ? undefined : heroById.get(token.heroId)
    if (token.heroId !== undefined && !hero) return []
    const publication = token.publication
    if (!(publication?.visible ?? Boolean(hero))) return []
    const creature = token.enemyId === undefined ? undefined : creatureById.get(token.enemyId)
    const kind = hero ? 'hero' : token.kind === 'object' && !creature ? 'object' : 'marker'
    const label = settings.names && publication?.showName !== false
    const name = label ? publication?.name?.trim() || hero?.name : undefined
    const healthPermitted = publication?.showHealth === true
      || (Boolean(hero) && settings.heroHealth && publication?.showHealth !== false)
    const current = (hero ?? creature)?.hp
    const max = (hero ?? creature)?.maxHp
    const health = healthPermitted && current != null && max != null && max > 0 && (settings.healthBars || Boolean(hero) && settings.heroHealth)
      ? { ...(settings.healthBars && { fraction: Math.min(1, Math.max(0, current / max)) }),
        ...(hero && settings.heroHealth && { points: { current, max } }) } : undefined
    return [{
      id: token.id, x: token.x, y: token.y, width: token.width, height: token.height, kind, label, shape: token.shape,
      color: hero?.color ?? (kind === 'object' ? token.color : 'ink'),
      symbol: hero?.symbol ?? (kind === 'object' && token.symbol !== 'initials' ? token.symbol : 'initials'),
      ...(name && { name }),
      ...(settings.conditions && publication?.showConditions === true && { conditions: (hero ?? creature)?.conditions.slice() ?? [] }),
      ...(health && { health }),
    }]
  })
  const { columns, rows, underlay, gridStyle } = encounter
  const hex = (encounter.grid ?? defaultGmGrid).mode === 'hex'
  return {
    language,
    grid: { columns, rows, hex, visible: settings.grid && gridStyle?.visible !== false,
      color: gridStyle?.color, opacity: gridStyle?.opacity },
    ...(settings.background && underlay && { background: { src: underlay.src, x: underlay.x, y: underlay.y,
      width: underlay.width, height: underlay.height, scale: underlay.scale } }),
    tokens,
    overlays: !hex && settings.overlays ? (encounter.overlays ?? []).flatMap((overlay) => overlay.public === true ? [{
      id: overlay.id, tool: overlay.tool, origin: { x: overlay.origin.x, y: overlay.origin.y },
      end: overlay.end && { x: overlay.end.x, y: overlay.end.y }, steps: overlay.steps, widthSteps: overlay.widthSteps,
      heightSteps: overlay.heightSteps, color: overlay.color, opacity: overlay.opacity,
    }] : []) : [],
    clocks: clocks.flatMap((clock, index) => clock.public === true && !clock.archived ? [{ id: `${index}-${clock.id}`,
      name: clock.name, segments: clock.segments, filled: clock.filled }] : []),
    ...(settings.followCamera && camera && { camera: { zoom: camera.zoom, centerX: camera.centerX, centerY: camera.centerY } }),
  }
}

export function sameGmScene(previous: GmPublicScene, next: GmPublicScene) {
  const { background: before, ...beforeScene } = previous
  const { background: after, ...afterScene } = next
  return sameBackground(before, after) && JSON.stringify(beforeScene) === JSON.stringify(afterScene)
}

function sameBackground(before: GmPublicScene['background'], after: GmPublicScene['background']) {
  if (!before || !after) return before === after
  return before.src === after.src && before.x === after.x && before.y === after.y
    && before.width === after.width && before.height === after.height && before.scale === after.scale
}

export const gmPresentationSettingsKey = 'vagabond-gm-presentation-settings'
export const gmPresentationChannel = (id: string) => `vagabond-gm-presentation/v1/${id}`
export const gmPresentationHash = (id: string) => `#gm-apresentacao/${id}`
export const gmPresentationId = (hash: string) => /^#?gm-apresentacao\/([a-f0-9]{24})$/.exec(hash)?.[1]

export function createGmPresentationId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export type PresentationRequest = { type: 'request'; revision: number }
export type PresentationFrame = { type: 'scene'; revision: number; scene: GmPublicScene; baseRevision?: number }
export type PresentationMessage =
  | PresentationFrame
  | { type: 'alive' | 'closed'; revision: number }

export function presentationUpdate(previous: PresentationFrame | undefined, next: PresentationFrame): PresentationFrame {
  if (!previous || !next.scene.background || !sameBackground(previous.scene.background, next.scene.background)) return next
  const { background: _reused, ...scene } = next.scene
  return { ...next, scene, baseRevision: previous.revision }
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const revision = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

export function isPresentationRequest(value: unknown): value is PresentationRequest {
  return record(value) && value.type === 'request' && (value.revision === -1 || revision(value.revision))
}

export function isPresentationMessage(value: unknown): value is PresentationMessage {
  if (!record(value) || !revision(value.revision)) return false
  if (value.type === 'alive' || value.type === 'closed') return true
  return value.type === 'scene' && record(value.scene) && record(value.scene.grid)
    && (value.baseRevision === undefined || revision(value.baseRevision) && value.baseRevision < value.revision)
    && (value.scene.language === 'pt' || value.scene.language === 'en')
    && Array.isArray(value.scene.tokens) && Array.isArray(value.scene.overlays) && Array.isArray(value.scene.clocks)
}

export function restoreGmPresentationSettings(raw: string | null): GmPresentationSettings {
  try {
    const value: unknown = JSON.parse(raw ?? 'null')
    if (record(value)) {
      return Object.fromEntries(Object.entries(initialGmPresentationSettings).map(([key, fallback]) =>
        [key, typeof value[key] === 'boolean' ? value[key] : fallback])) as GmPresentationSettings
    }
  } catch { /* Use the default presentation preferences. */ }
  return initialGmPresentationSettings
}
