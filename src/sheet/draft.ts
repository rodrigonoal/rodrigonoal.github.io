import { classes } from '../catalog/people'
import { deriveCharacter } from '../domain/character'
import { arrays, initialDecisions, skillIds } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { isProgressState } from '../domain/progress'
import { migrateLegacyTracking, readSheetTracking } from '../domain/sheet-tracking'

const key = 'vagabond-character-draft'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const string = (value: unknown) => typeof value === 'string'
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
const hand = (value: unknown) => value === undefined || value === 'left' || value === 'right'
const values = (value: unknown, test: (item: unknown) => boolean) => record(value) && Object.values(value).every(test)
const items = (value: unknown, test: (item: unknown) => boolean) => Array.isArray(value) && value.every(test)
const weaponRef = (value: Record<string, unknown>) => string(value.item) && number(value.copy)

export function readDraft(): Decisions {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!record(stored) || (stored.version !== 1 && stored.version !== 2) || !record(stored.choices)) return initialDecisions
    const { play, ...fields } = stored.choices
    const choices = { ...initialDecisions, ...fields }
    const valid = [choices.name, choices.notes, choices.ancestry, choices.heroClass, choices.potential,
      choices.resistance, choices.ancestryTraining, choices.elfSkill, choices.pack, choices.armor,
      choices.clothing, choices.backpack].every(string)
      && (choices.gender === 'masculine' || choices.gender === 'feminine')
      && (choices.array === null || (Number.isInteger(choices.array) && choices.array >= 0 && choices.array < arrays.length))
      && values(choices.base, number) && values(choices.trainings, string)
      && values(choices.spells, string) && values(choices.rulings, string) && values(choices.stored, number)
      && values(choices.perks, (item) => record(item) && string(item.id)
        && (item.variant === undefined || string(item.variant)) && (item.skill === undefined || string(item.skill)))
      && items(choices.formulas, string) && items(choices.weapons, (item) => record(item) && weaponRef(item)
        && (item.grip === '1h' || item.grip === '2h') && hand(item.hand))
      && items(choices.purchases, (item) => record(item) && string(item.id) && number(item.quantity)
        && (item.metal === undefined || string(item.metal)) && (item.materialValue === undefined || number(item.materialValue)))
      && (choices.heldFocus === undefined || string(choices.heldFocus)) && hand(choices.focusHand)
      && (choices.ritualDagger === undefined || (record(choices.ritualDagger) && weaponRef(choices.ritualDagger)))
    if (!valid) return initialDecisions
    if (stored.version === 1 && choices.ancestry === 'elf' && !choices.elfSkill) {
      const oldSkill = classes.find(({ id }) => id === choices.heroClass)?.casting?.skill
      choices.elfSkill = skillIds.find((skill) => skill === oldSkill) ?? ''
    }
    return { ...choices, tracking: readSheetTracking(fields.tracking) ?? (stored.version === 1 && record(play)
      ? migrateLegacyTracking(play, deriveCharacter(choices).hp) : undefined),
      progress: isProgressState(choices.progress) ? choices.progress : undefined }
  } catch { /* An unreadable draft must not prevent use of the builder. */ }
  return initialDecisions
}

export function writeDraft(choices: Decisions) {
  try {
    if (choices === initialDecisions) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
    return true
  } catch {
    return false
  }
}
