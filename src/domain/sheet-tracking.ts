import { statusRules } from '../catalog/status'
import type { Character } from './character'
import type { Purchase } from './choices'

export type SheetConditionId = Exclude<keyof typeof statusRules, 'fatigued'>
export type SheetCondition = { id: SheetConditionId; note: string }

export const sheetConditionIds = (Object.keys(statusRules) as (keyof typeof statusRules)[])
  .filter((id): id is SheetConditionId => id !== 'fatigued')
export const modifierKinds = ['armor', 'speed', 'endure', 'reflex', 'will', 'cast-max', 'note'] as const
export type ModifierKind = typeof modifierKinds[number]
export type SheetModifier = { kind: ModifierKind; amount: number; note: string }
export type SheetPreparation = { delivery: 'glyph' | 'imbue'; spell: string; note: string }

// Quantity is the change from the starting inventory. Changes in wealth are recorded separately.
export type InventoryAdjustment = Purchase & { materialSpent?: number }
export type CustomInventoryItem = {
  id: number
  name: string
  quantity: number
  carried: number
  slots: number
  note: string
}

export type SheetTracking = {
  hp?: number
  hpMaxOffset?: number
  mana?: number
  luck?: number
  fatigue?: number
  currency?: number
  conditions?: SheetCondition[]
  modifiers?: SheetModifier[]
  inventory?: InventoryAdjustment[]
  gearNotes?: Record<string, string>
  customInventory?: CustomInventoryItem[]
  nextCustomItemId?: number
  counters?: Record<string, number>
  details?: Record<string, string>
  concentration?: string[]
  temporarySpells?: string[]
  preparations?: SheetPreparation[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value)
const natural = (value: unknown): value is number => integer(value) && value >= 0
const idString = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value)
const conditionId = (value: unknown): value is SheetConditionId =>
  sheetConditionIds.some((id) => id === value)
const saturate = (value: number) => Math.max(Number.MIN_SAFE_INTEGER, Math.min(Number.MAX_SAFE_INTEGER, value))
const notes = (value: unknown) => typeof value === 'string' && value.length <= 16_000
const gearKey = /^[a-z][a-z0-9-]*(?:@[a-z][a-z0-9-]*)?(?::\d+)?$/
const nonnegativeFields = ['hp', 'mana', 'luck', 'fatigue', 'currency'] as const

function isInventoryAdjustment(value: unknown): value is InventoryAdjustment {
  return isRecord(value) && idString(value.id) && integer(value.quantity)
    && (value.metal === undefined || idString(value.metal))
    && (value.materialValue === undefined || value.id === 'materials' && natural(value.materialValue) && value.materialValue > 0)
    && (value.materialSpent === undefined || value.id === 'materials' && natural(value.materialSpent))
}

export function isCustomInventoryItem(value: unknown): value is CustomInventoryItem {
  return isRecord(value) && natural(value.id) && value.id > 0
    && typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 120
    && natural(value.quantity) && value.quantity > 0
    && natural(value.carried) && value.carried <= value.quantity
    && natural(value.slots) && Number.isSafeInteger(value.slots * value.carried)
    && notes(value.note)
}

export function readSheetTracking(value: unknown): SheetTracking | undefined {
  if (!isRecord(value)) return
  const parsed: SheetTracking = {}
  for (const field of nonnegativeFields) {
    const amount = value[field]
    if (natural(amount) && (field !== 'fatigue' || amount <= 5)) parsed[field] = amount
  }
  if (integer(value.hpMaxOffset)) parsed.hpMaxOffset = value.hpMaxOffset
  if (Array.isArray(value.conditions)) {
    parsed.conditions = value.conditions.filter((row): row is SheetCondition => isRecord(row) && conditionId(row.id) && notes(row.note))
  }
  if (Array.isArray(value.modifiers)) {
    parsed.modifiers = value.modifiers.filter((row): row is SheetModifier =>
      isRecord(row) && modifierKinds.some((kind) => kind === row.kind) && integer(row.amount) && notes(row.note))
  }
  if (Array.isArray(value.inventory)) parsed.inventory = value.inventory.filter(isInventoryAdjustment)
  if (isRecord(value.gearNotes)) {
    parsed.gearNotes = Object.fromEntries(Object.entries(value.gearNotes)
      .filter((row): row is [string, string] => gearKey.test(row[0]) && typeof row[1] === 'string' && notes(row[1])))
  }
  if (Array.isArray(value.customInventory)) {
    const seen = new Set<number>()
    parsed.customInventory = value.customInventory.filter((entry): entry is CustomInventoryItem => {
      if (!isCustomInventoryItem(entry) || seen.has(entry.id)) return false
      seen.add(entry.id)
      return true
    })
  }
  if (natural(value.nextCustomItemId) && value.nextCustomItemId > 0) parsed.nextCustomItemId = value.nextCustomItemId
  if (Array.isArray(value.preparations)) {
    parsed.preparations = value.preparations.filter((row): row is SheetPreparation => isRecord(row)
      && (row.delivery === 'glyph' || row.delivery === 'imbue') && idString(row.spell) && notes(row.note))
  }
  if (isRecord(value.counters)) {
    parsed.counters = Object.fromEntries(Object.entries(value.counters)
      .filter((row): row is [string, number] => idString(row[0]) && natural(row[1])))
  }
  if (isRecord(value.details)) {
    parsed.details = Object.fromEntries(Object.entries(value.details)
      .filter((row): row is [string, string] => idString(row[0]) && typeof row[1] === 'string' && notes(row[1])))
  }
  for (const field of ['concentration', 'temporarySpells'] as const) {
    const selections = value[field]
    if (Array.isArray(selections)) parsed[field] = [...new Set(selections.filter(idString))]
  }
  return Object.keys(parsed).length ? parsed : undefined
}

export function currentResources(sheet: Pick<Character, 'hp' | 'mana' | 'luck' | 'gear'>, tracking?: SheetTracking) {
  const maxHp = sheet.hp === null ? null : Math.max(0, saturate(sheet.hp + (tracking?.hpMaxOffset ?? 0)))
  const hp = maxHp === null ? null : Math.min(tracking?.hp ?? sheet.hp ?? maxHp, maxHp)
  const mana = sheet.mana === null ? null : Math.min(tracking?.mana ?? sheet.mana, sheet.mana)
  return {
    hp, maxHp, mana, maxMana: sheet.mana, luck: tracking?.luck ?? sheet.luck,
    fatigue: tracking?.fatigue ?? 0, currency: tracking?.currency ?? Math.max(0, sheet.gear.balance),
  }
}

export function modifierTotal(tracking: SheetTracking | undefined, kind: ModifierKind) {
  return saturate((tracking?.modifiers ?? []).reduce((total, modifier) =>
    total + (modifier.kind === kind ? modifier.amount : 0), 0))
}

function migrateInventory(play: Record<string, unknown>): InventoryAdjustment[] {
  const stock = isRecord(play.supplies) ? play.supplies : {}
  const materialSpent = isRecord(play.alchemy) && isRecord(play.alchemy.materialSpent) ? play.alchemy.materialSpent : {}
  return [...new Set([...Object.keys(stock), ...Object.keys(materialSpent)])].flatMap((key) => {
    const match = /^([a-z][a-z0-9-]*)(?:@([a-z][a-z0-9-]*))?(?::(\d+))?$/.exec(key)
    if (!match) return []
    const [, id, metal, value] = match
    const old = stock[key]
    const materialValue = value === undefined ? undefined : Number(value)
    const spent = materialSpent[key]
    const quantity = isRecord(old) && natural(old.received) && natural(old.usedReceived) && old.usedReceived <= old.received
      && natural(old.usedStarting) ? old.received - old.usedReceived - old.usedStarting : 0
    const row = { id, metal, materialValue, quantity, materialSpent: natural(spent) ? spent : undefined }
    return isInventoryAdjustment(row) ? [row] : []
  })
}

export function migrateLegacyTracking(value: unknown, baseHp?: number | null): SheetTracking | undefined {
  if (!isRecord(value)) return
  const counters: Record<string, number> = {}
  const details: Record<string, string> = {}
  const conditions: SheetCondition[] = []
  const modifiers: SheetModifier[] = []
  if (Array.isArray(value.conditions)) for (const id of value.conditions.filter(conditionId)) conditions.push({ id, note: '' })
  if (Array.isArray(value.effects)) for (const effect of value.effects) {
    if (!isRecord(effect) || !conditionId(effect.id)) continue
    const duration = isRecord(effect.duration) && effect.duration.kind === 'countdown' && natural(effect.duration.sides)
      ? `Cd${effect.duration.sides}` : ''
    const note = [effect.source, effect.detail, duration].filter((part) => typeof part === 'string' && part).join(' · ')
    conditions.push({ id: effect.id, note: note.slice(0, 1_000) })
  }
  if (value.rage && !conditions.some(({ id }) => id === 'berserk')) conditions.push({ id: 'berserk', note: '' })
  if (Array.isArray(value.studyDice) && value.studyDice.every(natural)) {
    const studied = value.studyDice.reduce((sum, amount) => sum + amount, 0)
    if (natural(studied)) counters.study = studied
  }
  if (isRecord(value.gunslinger) && natural(value.gunslinger.deadeye) && value.gunslinger.deadeye <= 3) {
    counters.deadeye = value.gunslinger.deadeye
  }
  if (value.revivifyUsed) counters.revivify = 1
  if (value.forceUsed) counters['force-of-nature'] = 1
  if (value.paragonUsed) counters.paragon = 1
  if (isRecord(value.moxie) && (value.moxie.sides === 4 || value.moxie.sides === 6)) details.moxie = `Cd${value.moxie.sides}`
  if (isRecord(value.beastForm) && idString(value.beastForm.beast)) details['beast-form'] = value.beastForm.beast
  if (isRecord(value.beastForm) && isRecord(value.beastForm.choice)) {
    const choice = value.beastForm.choice
    const label = isRecord(choice.profile) && typeof choice.profile.name === 'string' ? choice.profile.name
      : idString(choice.beast) ? choice.beast : natural(choice.roll) ? `d66 · ${choice.roll}` : ''
    if (label) details.transformation = label.slice(0, 1_000)
  }
  const preparations = isRecord(value.preparedSpells) && Array.isArray(value.preparedSpells.entries)
    ? value.preparedSpells.entries.flatMap((entry) => {
      if (!isRecord(entry) || (entry.delivery !== 'glyph' && entry.delivery !== 'imbue') || !idString(entry.spell)) return []
      if (entry.duration === 'nimbus') details['imbued-spell'] = entry.spell
      return [{ delivery: entry.delivery, spell: entry.spell, note: typeof entry.label === 'string' ? entry.label.slice(0, 1_000) : '' }]
    }) : undefined
  const sorcery = isRecord(value.sorcery) ? value.sorcery : undefined
  if (natural(sorcery?.burst) && sorcery.burst > 0) modifiers.push({ kind: 'cast-max', amount: sorcery.burst, note: '' })
  let hpMaxOffset = natural(sorcery?.spentHp) ? -sorcery.spentHp : undefined
  if (natural(baseHp) && (value.fatigue === 5 || sorcery?.vaporized === true)) {
    const exhaustedMax = value.fatigue === 5 && natural(sorcery?.exhaustedMax) ? sorcery.exhaustedMax : 0
    hpMaxOffset = Math.min(Math.max(0, baseHp + (hpMaxOffset ?? 0)), exhaustedMax) - baseHp
  }
  return readSheetTracking({
    hp: value.hp, mana: value.mana, luck: value.luck, fatigue: value.fatigue,
    hpMaxOffset,
    conditions: conditions.length ? conditions : undefined,
    modifiers: modifiers.length ? modifiers : undefined,
    counters: Object.keys(counters).length ? counters : undefined,
    details: Object.keys(details).length ? details : undefined,
    inventory: isRecord(value.supplies) || isRecord(value.alchemy) ? migrateInventory(value) : undefined,
    concentration: Array.isArray(value.focuses) ? value.focuses : value.focus ? [value.focus] : undefined,
    temporarySpells: isRecord(value.wizard) ? value.wizard.learned : undefined,
    preparations,
  })
}
