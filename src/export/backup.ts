import { deriveCharacter } from '../domain/character'
import type { Character } from '../domain/character'
import { castingSkills, perkById, spellById } from '../domain/abilities'
import { coin, elements, initialDecisions, skillIds, statIds } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { itemById, itemKey, metalById } from '../domain/gear'
import { decodeDraftChoices } from '../domain/decisions-codec'
import { matchesLegacyInventory, migrateBackupV1 } from './legacy-backup'

export const schemaVersion = 2
export const rulesetVersion = 'Vagabond Core Rulebook v3 Alpha 4'
export const maxBackupBytes = 1024 * 1024
export class BackupSizeError extends Error {}

export type BackupFailure = 'size' | 'json' | 'format' | 'version' | 'data' | 'choices'
export type ImportedCharacter = { state: Decisions; character: Character; legacy: boolean }
type BackupResult = { backup: ImportedCharacter } | { error: BackupFailure }
const optionalFields = ['heldFocus', 'focusHand', 'ritualDagger', 'tracking', 'progress']

const backupObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function isBoundedJson(value: unknown, depth = 0): boolean {
  if (depth > 20) return false
  if (Array.isArray(value)) return value.length <= 2048 && value.every((item) => isBoundedJson(item, depth + 1))
  if (backupObject(value)) {
    const keys = Object.keys(value)
    return keys.length <= 2048 && keys.every((key) => key.length <= 150
      && key !== '__proto__' && key !== 'constructor' && key !== 'prototype'
      && isBoundedJson(value[key], depth + 1))
  }
  return typeof value !== 'number' || Number.isFinite(value)
}

function sameJson(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => sameJson(item, right[index]))
  }
  if (backupObject(left) && backupObject(right)) {
    const keys = Object.keys(left)
    return keys.length === Object.keys(right).filter((key) => right[key] !== undefined).length
      && keys.every((key) => Object.hasOwn(right, key) && sameJson(left[key], right[key]))
  }
  return false
}

function validateBackupChoices(raw: unknown) {
  if (!backupObject(raw) || Object.keys(initialDecisions).some((key) => key !== 'gender' && !Object.hasOwn(raw, key))) return
  const state = decodeDraftChoices(raw, 2)
  if (!state || !Object.keys(raw).every((key) => (Object.hasOwn(initialDecisions, key) || optionalFields.includes(key))
    && sameJson(raw[key], state[key as keyof Decisions]))) return
  if ((state.progress?.advances?.length ?? 0) > 100) return
  return state
}

export function canBackUpCharacter(character: Character, state: Decisions) {
  return character.ready || Boolean(state.tracking && character.issues.length === 1
    && character.issues[0].area === 'equipamento' && character.issues[0].field === 'capacity'
    && character.gear.occupied !== null && character.gear.capacity !== null
    && character.gear.occupied - (state.tracking.fatigue ?? 0) <= character.gear.capacity)
}

function hasUsableCatalogIds(state: Decisions, character: Character) {
  const { ancestry, ancestryTraining, elfSkill, potential, resistance, tracking } = state
  const inventory = tracking?.inventory ?? []
  const lines = new Map(character.gear.lines.map((line) => [line.key, line]))
  const validItems = inventory.every((adjustment) => {
    const item = itemById.get(adjustment.id)
    if (!item || item.service || (adjustment.metal && (!item.metal || !metalById.has(adjustment.metal)))) return false
    const starting = lines.get(itemKey(adjustment))?.startingQuantity ?? 0
    const quantity = starting + adjustment.quantity
    if (!Number.isSafeInteger(quantity) || quantity < 0) return false
    const value = Math.min(Number.MAX_SAFE_INTEGER, quantity * (adjustment.materialValue ?? coin.gold))
    return (adjustment.materialSpent ?? 0) <= value
  })
  const explicitHands = [...state.weapons.map(({ hand }) => hand), state.focusHand].filter(Boolean)
  return validItems && new Set(inventory.map(itemKey)).size === inventory.length
    && (!state.focusHand || state.heldFocus)
    && new Set(explicitHands).size === explicitHands.length
    && (!potential || ancestry === 'human' && statIds.includes(potential))
    && (!resistance || ancestry === 'draken' && Object.hasOwn(elements, resistance))
    && (!ancestryTraining || (ancestry === 'human' || ancestry === 'elf') && skillIds.includes(ancestryTraining))
    && (!elfSkill || ancestry === 'elf' && castingSkills.has(elfSkill))
    && Object.keys(state.base).every((id) => statIds.some((stat) => stat === id))
    && Object.values(state.trainings).every((skill) => skill && skillIds.includes(skill))
    && Object.values(state.perks).every((perk) => perkById.has(perk.id) && (!perk.skill || skillIds.includes(perk.skill))
      && Object.keys(perk).every((key) => key === 'id' || key === 'variant' || key === 'skill'))
    && Object.values(state.spells).every((id) => spellById.has(id))
    && Object.entries(state.stored).every(([key, value]) => Number.isSafeInteger(value) && value >= 0
      && lines.has(key) && value <= lines.get(key)!.quantity)
    && [...tracking?.concentration ?? [], ...tracking?.temporarySpells ?? [],
      ...tracking?.preparations?.map(({ spell }) => spell) ?? []].every((id) => spellById.has(id))
    && character.ancestry && character.heroClass
}

export function readCharacterBackup(text: string): BackupResult {
  if (text.length > maxBackupBytes || new TextEncoder().encode(text).byteLength > maxBackupBytes) return { error: 'size' }
  let raw: unknown
  try { raw = JSON.parse(text.replace(/^\uFEFF/, '')) } catch { return { error: 'json' } }
  if (!backupObject(raw) || typeof raw.rulesetVersion !== 'string') return { error: 'format' }
  if (raw.rulesetVersion !== rulesetVersion || (raw.schemaVersion !== 1 && raw.schemaVersion !== schemaVersion)) {
    return { error: 'version' }
  }
  if (!isBoundedJson(raw)) return { error: 'data' }
  try {
    const legacy = raw.schemaVersion === 1
    const state = legacy ? migrateBackupV1(raw) : validateBackupChoices(raw.estado)
    if (!state) return { error: 'data' }
    const character = deriveCharacter(state)
    if (!hasUsableCatalogIds(state, character) || !canBackUpCharacter(character, state)) return { error: 'choices' }
    if (legacy && (!backupObject(raw.identidade) || raw.identidade.nivel !== character.level
      || !matchesLegacyInventory(raw.inventario, character))) return { error: 'choices' }
    return { backup: { state, character, legacy } }
  } catch {
    return { error: 'data' }
  }
}
