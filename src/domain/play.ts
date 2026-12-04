import { statusRules } from '../catalog/status'
import type { Character } from './character'

export type TrackedCondition = Exclude<keyof typeof statusRules, 'fatigued'>
export const trackedConditions = (Object.keys(statusRules) as (keyof typeof statusRules)[])
  .filter((id): id is TrackedCondition => id !== 'fatigued')

export type PlayState = {
  hp?: number
  mana?: number
  luck?: number
  fatigue: number
  conditions: TrackedCondition[]
  focus?: string
  breatherUsed: boolean
  staminaUsed?: boolean
  plotArmor?: boolean
  plotArmorPending?: boolean
}

export const initialPlay: PlayState = { fatigue: 0, conditions: [], breatherUsed: false }

export type PlayAction =
  | { type: 'damage' | 'heal' | 'spend-mana' | 'restore-mana' | 'revive'; amount: number }
  | { type: 'luck' | 'fatigue'; delta: -1 | 1 }
  | { type: 'add-condition' | 'remove-condition'; id: TrackedCondition }
  | { type: 'focus'; spell?: string }
  | { type: 'allow-plot-armor'; enabled: boolean }
  | { type: 'breather' | 'rest' | 'next-shift' | 'next-day' | 'stamina-breather' | 'plot-armor' | 'accept-death' }

const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const trackedCondition = (value: unknown): value is TrackedCondition => typeof value === 'string'
  && value !== 'fatigued' && Object.hasOwn(statusRules, value)

export function isPlayState(value: unknown): value is PlayState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { hp, mana, luck, fatigue, conditions, focus, breatherUsed, staminaUsed, plotArmor, plotArmorPending } = value as Record<string, unknown>
  return [hp, mana, luck].every((amount) => amount === undefined || natural(amount))
    && natural(fatigue) && fatigue <= 5 && Array.isArray(conditions) && conditions.every(trackedCondition)
    && new Set(conditions).size === conditions.length && (focus === undefined || typeof focus === 'string')
    && typeof breatherUsed === 'boolean'
    && [staminaUsed, plotArmor, plotArmorPending].every((flag) => flag === undefined || typeof flag === 'boolean')
}

export function playResources(state: PlayState, sheet: Character) {
  const maxHp = state.fatigue === 5 ? 0 : sheet.hp
  const hp = maxHp === null ? null : Math.min(state.hp ?? maxHp, maxHp)
  const mana = sheet.mana === null ? null : Math.min(state.mana ?? sheet.mana, sheet.mana)
  const luck = sheet.luck === null ? null : state.luck ?? sheet.luck
  const dead = hp === 0
  const conditions = new Set(state.conditions)
  if (sheet.gear.restrained) conditions.add('restrained')
  if (conditions.has('unconscious')) {
    conditions.add('blinded')
    conditions.add('prone')
  }
  if (conditions.has('unconscious') || conditions.has('paralyzed')) conditions.add('incapacitated')
  if (conditions.has('blinded') || conditions.has('incapacitated') || conditions.has('restrained')) conditions.add('vulnerable')
  if (conditions.has('berserk')) conditions.delete('frightened')
  const canFocus = !dead && !conditions.has('berserk') && !conditions.has('incapacitated')
  const rushBlocked = dead || conditions.has('restrained') || conditions.has('incapacitated') || conditions.has('prone')
    || sheet.gear.rushBlockedByLoad || (state.fatigue >= 3 && !sheet.countPerk('endless-stamina'))
  const speed = dead || conditions.has('restrained') || conditions.has('incapacitated') ? 0 : sheet.speed
  const focus = canFocus ? sheet.spells.find(({ entry }) => entry.id === state.focus)?.entry : undefined
  return { maxHp, hp, mana, luck, dead, conditions, canFocus, rushBlocked, speed, focus }
}

export function reconcilePlay(state: PlayState, sheet: Character): PlayState {
  const { hp, mana, focus } = playResources(state, sheet)
  return {
    ...state,
    hp: state.hp === undefined || hp === null ? state.hp : hp,
    mana: state.mana === undefined || mana === null ? state.mana : mana,
    focus: focus?.id,
  }
}

export function applyPlayAction(state: PlayState, sheet: Character, action: PlayAction): PlayState {
  const current = playResources(state, sheet)
  const { hp, maxHp, mana, luck, dead } = current
  if ('amount' in action && (!natural(action.amount) || action.amount === 0)) return state

  switch (action.type) {
    case 'damage': {
      if (hp === null || dead) return state
      const after = Math.max(0, hp - action.amount)
      return {
        ...state, hp: after, focus: after === 0 || action.amount >= 5 ? undefined : state.focus,
        plotArmorPending: after === 0 && state.plotArmor === true && (luck ?? 0) > 0,
      }
    }
    case 'heal':
      if (hp === null || maxHp === null || dead || hp === maxHp) return state
      return { ...state, hp: Math.min(maxHp, hp + action.amount) }
    case 'revive':
      if (!dead || state.plotArmorPending || maxHp === null || maxHp === 0) return state
      return { ...state, hp: Math.min(maxHp, action.amount), plotArmorPending: false }
    case 'spend-mana':
      return dead || mana === null || action.amount > mana ? state : { ...state, mana: mana - action.amount }
    case 'restore-mana':
      return dead || mana === null || sheet.mana === null || mana === sheet.mana ? state
        : { ...state, mana: Math.min(sheet.mana, mana + action.amount) }
    case 'luck': {
      if (dead || luck === null) return state
      const after = luck + action.delta
      return natural(after) ? { ...state, luck: after } : state
    }
    case 'fatigue': {
      const after = state.fatigue + action.delta
      if (after < 0 || after > 5 || (dead && action.delta > 0)) return state
      return after === 5 ? { ...state, fatigue: after, hp: 0, focus: undefined, plotArmorPending: false }
        : { ...state, fatigue: after }
    }
    case 'rest':
      if (hp === null || maxHp === null || dead) return state
      return {
        ...state, hp: maxHp, mana: sheet.mana ?? undefined,
        luck: sheet.luck === null ? undefined : sheet.luck + Number(sheet.ancestry?.id === 'halfling'),
        fatigue: hp === maxHp ? Math.max(0, state.fatigue - 1) : state.fatigue, breatherUsed: false,
      }
    case 'breather':
      if (state.breatherUsed || hp === null || maxHp === null || hp === maxHp || dead || sheet.attributes.might === undefined) return state
      return { ...state, hp: Math.min(maxHp, hp + sheet.attributes.might), breatherUsed: true }
    case 'stamina-breather':
      if (dead || state.staminaUsed || state.fatigue === 0 || !sheet.countPerk('endless-stamina')) return state
      return { ...state, fatigue: state.fatigue - 1, staminaUsed: true }
    case 'next-shift':
      return state.breatherUsed ? { ...state, breatherUsed: false } : state
    case 'next-day':
      return state.breatherUsed || state.staminaUsed ? { ...state, breatherUsed: false, staminaUsed: false } : state
    case 'allow-plot-armor':
      return { ...state, plotArmor: action.enabled, plotArmorPending: action.enabled && state.plotArmorPending }
    case 'plot-armor':
      if (!dead || !state.plotArmor || !state.plotArmorPending || !luck || maxHp === null || maxHp === 0) return state
      return { ...state, hp: Math.min(maxHp, luck - 1), luck: luck - 1, plotArmorPending: false }
    case 'accept-death':
      return state.plotArmorPending ? { ...state, plotArmorPending: false } : state
    case 'add-condition': {
      if (!trackedCondition(action.id) || state.conditions.includes(action.id)) return state
      return reconcilePlay({ ...state, conditions: [...state.conditions, action.id] }, sheet)
    }
    case 'remove-condition':
      return state.conditions.includes(action.id) ? { ...state, conditions: state.conditions.filter((id) => id !== action.id) } : state
    case 'focus':
      if (!action.spell) return state.focus ? { ...state, focus: undefined } : state
      return current.canFocus && sheet.spells.some(({ entry }) => entry.id === action.spell) ? { ...state, focus: action.spell } : state
  }
}
