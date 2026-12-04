import { spellById } from './abilities'
import { between } from './condition-effects'

export type WardTargets = { count: number; self: boolean; unwilling: boolean }
export type WardEffect = WardTargets & { id: number; focus?: string; basic?: true }
export type WardPlay = { next: number; entries: WardEffect[] }
export type WardUpkeep = { id: number; outcome: 'mana' | 'passed' | 'failed' | 'end'; usesAction?: boolean }
export type WardReaction = {
  type: 'ward-reaction'; id: number; source: 'attack' | 'spell'; target: 'self' | 'other'
  mana: number; damage: number; outcome: 'passed' | 'failed'; reduction?: number; moxieRoll?: number
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export const isWardTargets = (value: unknown): value is WardTargets => isRecord(value)
  && between(value.count, 1, Number.MAX_SAFE_INTEGER) && typeof value.self === 'boolean' && typeof value.unwilling === 'boolean'
  && !(value.count === 1 && value.self && value.unwilling)

export function isWardPlay(value: unknown): value is WardPlay {
  if (!isRecord(value) || !between(value.next, 1, Number.MAX_SAFE_INTEGER) || !Array.isArray(value.entries)) return false
  const next = value.next
  return value.entries.every((entry: unknown) => isRecord(entry) && between(entry.id, 1, next - 1)
    && (entry.focus === undefined || typeof entry.focus === 'string' && spellById.has(entry.focus))
    && (entry.basic === undefined || entry.basic === true) && isWardTargets(entry))
    && new Set(value.entries.map(({ id }) => id)).size === value.entries.length
    && new Set(value.entries.flatMap(({ focus }) => focus ?? [])).size === value.entries.filter(({ focus }) => !!focus).length
}

export function startWard(play: WardPlay | undefined, targets: WardTargets, focus: string | undefined, basic: boolean) {
  const next = play?.next ?? 1
  if (next >= Number.MAX_SAFE_INTEGER) return
  const entries = (play?.entries ?? []).filter((entry) => !focus || entry.focus !== focus)
  return { next: next + 1, entries: [...entries, { ...targets, id: next, focus, ...(basic && { basic: true as const }) }] }
}

export function keepWardEntries(play: WardPlay | undefined, predicate: (ward: WardEffect) => boolean) {
  if (!play) return
  const entries = play.entries.filter(predicate)
  return entries.length === play.entries.length ? play : { ...play, entries }
}

export function validWardUpkeep(effects: WardEffect[], results: WardUpkeep[], needsAction: boolean) {
  return effects.length === results.length && new Set(results.map(({ id }) => id)).size === results.length && results.every((result) => {
    const ward = effects.find(({ id }) => id === result.id)
    return !!ward && (result.outcome === 'end' || (!needsAction || result.usesAction === true)
      && (ward.unwilling ? result.outcome === 'passed' || result.outcome === 'failed' : result.outcome === 'mana'))
  })
}

export function wardDamage(action: WardReaction, ward: WardEffect, limit: number) {
  if (ward.basic || action.source !== 'attack' && action.source !== 'spell' || !between(action.damage, 1, Number.MAX_SAFE_INTEGER)
    || !between(action.mana, 1, limit)) return
  if (action.target === 'self' ? !ward.self : action.target !== 'other' || ward.self && ward.count === 1) return
  if (action.outcome === 'failed' && action.reduction === undefined) return action.damage
  if (action.outcome !== 'passed' || !between(action.reduction, action.mana, Math.min(Number.MAX_SAFE_INTEGER, action.mana * 6))) return
  return Math.max(0, action.damage - action.reduction)
}
