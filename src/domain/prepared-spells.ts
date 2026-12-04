import { spellById } from './abilities'
import { skillIds } from './choices'
import type { Skill } from './choices'
import { between } from './condition-effects'
import type { Character } from './character'

export type DelayedDelivery = 'glyph' | 'imbue'
export type PreparationDuration = 'round' | 'focus' | 'nimbus' | 'snareroot'
type ImbuedWeapon = { item: string; copy: number }
export type PreparedSpell = {
  id: number; spell: string; delivery: DelayedDelivery; label: string; skills: Skill[]; basic?: true
  duration?: PreparationDuration; weapon?: ImbuedWeapon
}
export type PreparedSpells = { next: number; entries: PreparedSpell[] }
export type PreparationAction = { label?: string; clearSpace?: boolean; duration?: PreparationDuration; weapon?: ImbuedWeapon } | { id: number }

export const preparationDurationName = (duration: PreparationDuration, english: boolean) => ({
  round: ['Até a próxima rodada', 'Until the next Round'],
  focus: ['Concentração', 'Focus'],
  nimbus: ['Contínuo · Nimbus', 'Continual · Nimbus'],
  snareroot: ['Armadilha de raízes', 'Snareroot Trapper'],
})[duration][english ? 1 : 0]

export const isDelayedDelivery = (value: unknown): value is DelayedDelivery => value === 'glyph' || value === 'imbue'

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const validLabel = (label: unknown): label is string => typeof label === 'string' && label.trim().length > 0 && label.trim().length <= 120
const labelKey = (label: string) => label.normalize('NFKD').replace(/\p{M}/gu, '').trim().replace(/\s+/gu, ' ').toLowerCase()

function validPreparationDuration(delivery: DelayedDelivery, spell: string, duration: unknown, weapon: unknown) {
  if (weapon !== undefined && (delivery !== 'imbue' || !isRecord(weapon) || !validLabel(weapon.item)
    || !between(weapon.copy, 1, Number.MAX_SAFE_INTEGER))) return false
  return duration === undefined || duration === 'round' || duration === 'focus'
    || duration === 'nimbus' && delivery === 'imbue' && weapon !== undefined
    || duration === 'snareroot' && delivery === 'glyph' && spell === 'sprout'
}

export function isPreparedSpells(value: unknown): value is PreparedSpells {
  if (!isRecord(value) || !between(value.next, 1, Number.MAX_SAFE_INTEGER) || !Array.isArray(value.entries)) return false
  const { next, entries } = value
  return entries.every((entry) => isRecord(entry) && between(entry.id, 1, next - 1) && isDelayedDelivery(entry.delivery)
    && typeof entry.spell === 'string' && spellById.has(entry.spell) && validLabel(entry.label)
    && validPreparationDuration(entry.delivery, entry.spell, entry.duration, entry.weapon)
    && (entry.basic === undefined || entry.basic === true) && Array.isArray(entry.skills) && entry.skills.length > 0
    && entry.skills.every((skill) => skillIds.includes(skill)) && new Set(entry.skills).size === entry.skills.length)
    && new Set(entries.map(({ id }) => id)).size === entries.length
    && new Set(entries.filter(({ delivery }) => delivery === 'glyph').map(({ label }) => labelKey(label))).size
      === entries.filter(({ delivery }) => delivery === 'glyph').length
    && ['nimbus', 'snareroot'].every((duration) => entries.filter((entry) => entry.duration === duration).length <= 1)
}

export function imbuedWeaponLine(sheet: Character, weapon: ImbuedWeapon) {
  return sheet.gear.lines.find(({ key, item, quantity }) => key === weapon.item && item.weapon && between(weapon.copy, 1, quantity))
}

export function imbuedAttack(sheet: Character, prepared: PreparedSpell) {
  const weapon = prepared.weapon
  return weapon && sheet.gear.attacks.find(({ id }) => id === `${weapon.item}-${weapon.copy}`)
}

export function addPreparation(list: PreparedSpells | undefined, target: PreparationAction | undefined,
  data: Omit<PreparedSpell, 'id' | 'label' | 'duration' | 'weapon'>, sheet: Character) {
  const next = list?.next ?? 1
  const entries = list?.entries ?? []
  if (!target || 'id' in target || next >= Number.MAX_SAFE_INTEGER || !data.skills.length) return
  const { duration = 'round', weapon } = target
  if (!validPreparationDuration(data.delivery, data.spell, duration, weapon)) return
  if (duration === 'nimbus' && sheet.heroClass?.id !== 'revelator' || duration === 'snareroot' && !sheet.countPerk('snareroot-trapper')) return
  if ((duration === 'nimbus' || duration === 'snareroot') && entries.some((entry) => entry.duration === duration)) return
  const line = weapon && imbuedWeaponLine(sheet, weapon)
  if (weapon && !line) return
  const name = line && weapon ? `${line.item.name}${line.quantity > 1 ? ` (${weapon.copy})` : ''}` : target.label
  if (!validLabel(name)) return
  const label = name.trim()
  if (data.delivery === 'glyph' && (target.clearSpace !== true || entries.some((entry) => entry.delivery === 'glyph' && labelKey(entry.label) === labelKey(label)))) return
  return { next: next + 1, entries: [...entries, { ...data, id: next, label, duration, weapon }] }
}

export function chosenPreparation(list: PreparedSpells | undefined, target: PreparationAction | undefined) {
  return target && 'id' in target ? list?.entries.find(({ id }) => id === target.id) : undefined
}

export function removePreparation(list: PreparedSpells | undefined, id: number) {
  return keepPreparations(list, (entry) => entry.id !== id)
}

export function keepPreparations(list: PreparedSpells | undefined, keep: (entry: PreparedSpell) => boolean) {
  if (!list) return list
  const entries = list.entries.filter(keep)
  return entries.length === list.entries.length ? list : { ...list, entries }
}
