import { spellById } from './abilities'
import { skillIds } from './choices'
import type { Skill } from './choices'
import { between } from './condition-effects'

export type DelayedDelivery = 'glyph' | 'imbue'
export type PreparedSpell = { id: number; spell: string; delivery: DelayedDelivery; label: string; skills: Skill[]; basic?: true }
export type PreparedSpells = { next: number; entries: PreparedSpell[] }
export type PreparationAction = { label: string; clearSpace?: boolean } | { id: number }

export const isDelayedDelivery = (value: unknown): value is DelayedDelivery => value === 'glyph' || value === 'imbue'

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const validLabel = (label: unknown): label is string => typeof label === 'string' && label.trim().length > 0 && label.trim().length <= 120
const labelKey = (label: string) => label.normalize('NFKD').replace(/\p{M}/gu, '').trim().replace(/\s+/gu, ' ').toLowerCase()

export function isPreparedSpells(value: unknown): value is PreparedSpells {
  if (!isRecord(value) || !between(value.next, 1, Number.MAX_SAFE_INTEGER) || !Array.isArray(value.entries)) return false
  const next = value.next
  return value.entries.every((entry) => isRecord(entry) && between(entry.id, 1, next - 1) && isDelayedDelivery(entry.delivery)
    && typeof entry.spell === 'string' && spellById.has(entry.spell) && validLabel(entry.label)
    && (entry.basic === undefined || entry.basic === true) && Array.isArray(entry.skills) && entry.skills.length > 0
    && entry.skills.every((skill) => skillIds.includes(skill)) && new Set(entry.skills).size === entry.skills.length)
    && new Set(value.entries.map(({ id }) => id)).size === value.entries.length
    && new Set(value.entries.filter(({ delivery }) => delivery === 'glyph').map(({ label }) => labelKey(label))).size
      === value.entries.filter(({ delivery }) => delivery === 'glyph').length
}

export function addPreparation(list: PreparedSpells | undefined, target: PreparationAction | undefined, data: Omit<PreparedSpell, 'id' | 'label'>) {
  const next = list?.next ?? 1
  const entries = list?.entries ?? []
  if (!target || !('label' in target) || !validLabel(target.label) || next >= Number.MAX_SAFE_INTEGER || !data.skills.length) return
  const label = target.label.trim()
  if (data.delivery === 'glyph' && (target.clearSpace !== true || entries.some((entry) => entry.delivery === 'glyph' && labelKey(entry.label) === labelKey(label)))) return
  return { next: next + 1, entries: [...entries, { ...data, id: next, label }] }
}

export function chosenPreparation(list: PreparedSpells | undefined, target: PreparationAction | undefined) {
  return target && 'id' in target ? list?.entries.find(({ id }) => id === target.id) : undefined
}

export function removePreparation(list: PreparedSpells | undefined, id: number) {
  if (!list?.entries.some((entry) => entry.id === id)) return list
  return { ...list, entries: list.entries.filter((entry) => entry.id !== id) }
}
