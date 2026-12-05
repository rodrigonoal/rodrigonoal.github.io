import { deriveCharacter } from './character'
import type { Character } from './character'
import { between, effectKey, elapsePassiveEffects, isConditionEffect, isConditionEffectList, natural, replaceConditionEffect, resolveEffects, roundInputs, roundsPer, timedPassiveEffect, trackedCondition } from './condition-effects'
import type { ConditionEffect, EffectResult, TrackedCondition } from './condition-effects'
import { advanceBreath, breathing, breathLimit, maxTrackedBreath } from './breathing'
import { carriesAmmoContainer, consumableSupply, isSupplyStock, potionRanks, potionSupply, receiveSupply, rememberSupply, spendSupply } from './supplies'
import type { PotionRank, SupplyStock } from './supplies'
import { attackInPlay, rememberedItemPreview } from './gear'
import type { ResourcefulItem } from './gear'
import { dropEquippedItems } from './gear-actions'
import { initialSorcery, isRage, isSorcery, layingOnHands, murderMode, overtunedLuck, quickeningLimit, resolveOverpower, revelations } from './class-play'
import type { OverpowerRoll, Rage, Sorcery } from './class-play'
import { beastArmor, beastFlySpeed, beastMovement, eligibleBeast, isBeastForm, isFormDuration } from './beast-play'
import type { BeastForm, FormDuration } from './beast-play'
import { isSleepEffect, remainingUnconsciousEffects, smellingSalts } from './sleep-play'
import { elapsePolymorph, isPolymorphForm, polymorphPotion, potionBeast } from './polymorph-potion'
import type { PolymorphChoice, PolymorphForm } from './polymorph-potion'
import { cureLimit, isCurableCondition, isHealingPlay, isLifeRoll, lifeReturn, nextHealingAction, nextHealingTurn } from './healing-play'
import type { HealingAction, HealingChoices, HealingPlay, LifeRevivalAction, ReceiveLifeAction } from './healing-play'
import { alchemicalPotency, healingPotionHp, isRegeneration, potionPotency, resolveRegeneration, startRegeneration } from './potion-play'
import type { PotionPotency, Regeneration, RegenerationRoll } from './potion-play'
import {
  elapseUtilityPotions, freedomImmunities, isStatusPotion, isUtilityPotion, isUtilityPotions,
  potionEffects, potionFlySpeed, potionInvisibility, potionStatus, startUtilityPotion, utilityPotionByItem, utilityPotionItem,
} from './utility-potions'
import type { UtilityPotion, UtilityPotions } from './utility-potions'
import { addStudy, ageStudy, eurekaMargin, isStudyDice, spendStudy, studiedCount } from './study-play'
import type { StudyDice } from './study-play'
import { alchemicalItems, carriedMaterials, craftableAlchemy, expireMixtures, formulaMaterialCost, isAlchemyPlay, mixtureRecovery, spendMaterials } from './alchemy-play'
import type { AlchemyAction, AlchemyCraft, AlchemyPlay, MixtureRolls } from './alchemy-play'
import { elapseTimedExposures, exposureAtTable, isTimedExposure, isTimedExposures } from './alchemical-exposure'
import type { ReceiveAlchemical, TimedExposure, TimedExposures } from './alchemical-exposure'
import { spellById } from './abilities'
import { check, skills } from './choices'
import type { Decisions } from './choices'
import { isWizardPlay } from './wizard-play'
import type { WizardPlay } from './wizard-play'
import { isTurnCasts, sleepHitDiceLimit, spellCastCost, spellDeliveryDiscounts, spellManaRefund } from './spell-casting'
import type { SorceryPayment, SpellCast, TurnCasts } from './spell-casting'
import { addPreparation, chosenPreparation, imbuedAttack, imbuedWeaponLine, isDelayedDelivery, isPreparedSpells, keepPreparations, removePreparation } from './prepared-spells'
import type { PreparedSpell, PreparedSpells } from './prepared-spells'
import { isWardPlay, isWardTargets, keepWardEntries, startWard, validWardUpkeep, wardDamage } from './ward-play'
import type { WardPlay, WardReaction, WardUpkeep } from './ward-play'
import { calculateDamage, elapseResistance, isResistanceEffects, isResistanceElement, resistanceSupply } from './damage-play'
import type { IncomingDamage, ResistanceEffects, ResistanceElement } from './damage-play'
import { afterRangedShot, endGunslingerTurn, gritConditions, gritCost, initialGunslinger, isGunslingerPlay, nextGunslingerRound, rangedShotWeapon, weaponDefenseResult } from './defense-play'
import type { GunslingerPlay, RangedShot } from './defense-play'
import { isMoxie, moxieDamageDie, startMoxie, tickMoxie, validMoxieRoll } from './pugilist-play'
import type { Moxie, MoxieRound } from './pugilist-play'
import { grimHarvestHealing, guardianAttacks, rallyConditions } from './assist-play'
import type { GuardianAttack, HarvestDefeat, RallyCondition } from './assist-play'
import { iceSkinFits, temperatureProtection, temperatures, travelShiftsBeforeFatigue } from './journey-play'
import type { Temperature } from './journey-play'
import { grappleSize, sessionSize } from './size-play'
import { isControlFocus, isControlOutcome, isControlPotion, isPotionFocus } from './mind-potions'
import type { ControlFocus, ControlOutcome, ControlPotionFamily, PotionFocus } from './mind-potions'

export type { TrackedCondition } from './condition-effects'
export { trackedConditions } from './condition-effects'

export type PlayState = {
  hp?: number
  mana?: number
  luck?: number
  fatigue: number
  conditions: TrackedCondition[]
  effects?: ConditionEffect[]
  alchemicalExposures?: TimedExposures
  ownTurnEnded?: true
  rage?: Rage
  momentum?: true
  gunslinger?: GunslingerPlay
  turnCasts?: TurnCasts
  sacrificeUsed?: true
  moxie?: Moxie
  barbarianHurt?: true
  resistanceEffects?: ResistanceEffects
  utilityPotions?: UtilityPotions
  potionFocus?: PotionFocus
  controlAttempts?: ControlPotionFamily[]
  lastHostile?: ControlFocus
  breath?: number
  rounds?: number
  dayStartedAt?: number
  travelShifts?: number
  supplies?: SupplyStock
  studyDice?: StudyDice
  wizard?: WizardPlay
  preparedSpells?: PreparedSpells
  focusFromPreparation?: string[]
  wards?: WardPlay
  attunedUsed?: boolean
  paragonUsed?: true
  rallyUsed?: true
  guardianUsed?: true
  recallUsed?: boolean
  diplomatUsed?: boolean
  alchemy?: AlchemyPlay
  regenerations?: Regeneration[]
  sorcery?: Sorcery
  healing?: HealingPlay
  beastForm?: BeastForm | PolymorphForm
  forceUsed?: boolean
  forcePending?: boolean
  revivifyUsed?: boolean
  revivifyRounds?: number
  deathCause?: 'damage' | 'fatigue'
  focus?: string
  focuses?: string[]
  breatherUsed: boolean
  staminaUsed?: boolean
  secondWindUsed?: boolean
  medicUsed?: boolean
  manaPotionUsed?: boolean
  plotArmor?: boolean
  plotArmorPending?: boolean
}

export const initialPlay: PlayState = { fatigue: 0, conditions: [], breatherUsed: false }

export type PlayAction =
  | ReceiveAlchemical | { type: 'end-alchemical-exposure'; item: TimedExposure }
  | { type: 'heal' | 'spend-mana' | 'restore-mana' | 'revive'; amount: number }
  | { type: 'damage'; amount: number; fromAbility?: boolean; moxieRoll?: number }
  | { type: 'sacrifice-damage'; amount: number; moxieRoll?: number }
  | IncomingDamage
  | { type: 'barbarian-rage'; trigger: 'attack' | 'damage' }
  | { type: 'end-barbarian-turn' }
  | { type: 'end-combat-turn' | 'fighter-save' | 'use-momentum' | 'gunslinger-kill' | 'attempt-harm' }
  | ({ type: 'gunslinger-shot'; attemptHarm?: true } & RangedShot)
  | { type: 'gunslinger-grit'; id: TrackedCondition }
  | { type: 'luck'; delta: -1 | 1 }
  | { type: 'fatigue'; delta: -1 | 1; fromAbility?: boolean }
  | { type: 'add-condition' | 'remove-condition'; id: TrackedCondition }
  | { type: 'add-effect'; effect: ConditionEffect }
  | { type: 'remove-effect'; key: string }
  | { type: 'hold-breath' | 'breathe' }
  | { type: 'resolve-round'; round: number; elapsed: number; effects: EffectResult[]; suffocation?: number; regeneration?: RegenerationRoll[];
    overpower?: OverpowerRoll[]; wards?: WardUpkeep[]; moxie?: MoxieRound; potionFocus?: 'action' | 'end' }
  | { type: 'focus'; spell?: string; usesAction?: boolean }
  | { type: 'release-focus'; spell: string }
  | { type: 'maintain-focus'; spell: string; outcome: 'mana' | 'passed' | 'failed'; usesAction?: boolean }
  | { type: 'allow-plot-armor'; enabled: boolean }
  | { type: 'breather'; food: boolean; stamina?: boolean; carriedRation?: boolean }
  | { type: 'rest'; carriedRation?: boolean }
  | { type: 'next-shift'; activity?: 'craft' | 'study' | 'travel' }
  | { type: 'temperature-save'; temperature: Temperature; outcome: 'passed' | 'failed' }
  | { type: 'study-check'; skill: 'craft' | 'leadership'; total: number }
  | { type: 'spend-study' }
  | { type: 'learn-wizard-spell'; spell: string }
  | SpellCast | WardReaction
  | { type: 'remove-preparation'; id: number }
  | { type: 'paragon-hit'; id: number }
  | { type: 'rally' }
  | ({ type: 'guardian-angel' } & GuardianAttack)
  | { type: 'receive-rally'; condition?: RallyCondition }
  | { type: 'give-study' | 'receive-study'; shifts: number }
  | { type: 'grim-harvest'; spell: string; defeats: HarvestDefeat[] }
  | { type: 'critical'; gainLuck: boolean }
  | { type: 'second-wind'; roll: number }
  | { type: 'medic'; healing: number; remove?: 'blinded' | 'sickened' }
  | { type: 'mana-potion'; rank: PotionRank; roll: number; carried?: boolean }
  | { type: 'healing-potion'; rank: PotionRank; roll: number; dice?: number; potency?: PotionPotency; cleric?: HealingChoices; carried?: boolean }
  | { type: 'regeneration-potion'; rank: PotionRank; potency?: PotionPotency; carried?: boolean }
  | { type: 'resistance-potion'; element: ResistanceElement; carried?: boolean }
  | { type: 'utility-potion'; potion: UtilityPotion; carried?: boolean; durationRoll?: number }
  | { type: 'polymorph-potion'; choice: PolymorphChoice; carried?: boolean }
  | { type: 'focus-esp'; usesAction?: boolean }
  | { type: 'control-potion-target'; target: ControlFocus; visible: boolean; outcome: ControlOutcome; usesAction?: boolean }
  | { type: 'end-potion-focus' | 'dismiss-hostile' }
  | { type: 'antitoxin'; carried?: boolean }
  | { type: 'shake-awake' }
  | { type: 'smelling-salts'; target: 'self' | 'ally'; carried?: boolean }
  | { type: 'sorcery-cast'; mana: number; hp: number; quicken?: boolean; empower?: boolean }
  | { type: 'lay-on-hands'; roll: number; target: 'self' | 'ally' }
  | { type: 'overtuned'; before: number; bonus: number }
  | { type: 'waylay'; trigger: 'kill' | 'evasive' }
  | { type: 'druid-form'; beast: string; duration: FormDuration; mana: number; usesAction?: boolean }
  | { type: 'druid-force'; beast: string }
  | { type: 'end-form' }
  | HealingAction | LifeRevivalAction | ReceiveLifeAction | AlchemyAction
  | { type: 'next-healing-action' | 'next-other-turn' }
  | { type: 'receive-supply' | 'spend-supply'; id: string; quantity: number }
  | { type: 'remember-item'; item: ResourcefulItem }
  | { type: 'next-day' | 'plot-armor' | 'accept-death' }

export function isPlayState(value: unknown): value is PlayState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { hp, mana, luck, fatigue, conditions, effects, breath, rounds, dayStartedAt, travelShifts, supplies, regenerations, sorcery, focus, focuses, breatherUsed, staminaUsed, secondWindUsed, medicUsed, manaPotionUsed,
    plotArmor, plotArmorPending, beastForm, forceUsed, forcePending, revivifyUsed, revivifyRounds, healing, deathCause, studyDice, diplomatUsed, recallUsed,
    alchemy, wizard, attunedUsed, preparedSpells, focusFromPreparation, wards, rage, barbarianHurt, resistanceEffects,
    momentum, gunslinger, turnCasts, sacrificeUsed, moxie, paragonUsed, rallyUsed, guardianUsed, utilityPotions,
    potionFocus, controlAttempts, lastHostile, alchemicalExposures, ownTurnEnded } = value as Record<string, unknown>
  return [hp, mana, luck].every((amount) => amount === undefined || natural(amount))
    && natural(fatigue) && fatigue <= 5 && Array.isArray(conditions) && conditions.every(trackedCondition)
    && new Set(conditions).size === conditions.length && (focus === undefined || typeof focus === 'string')
    && (effects === undefined || isConditionEffectList(effects))
    && (alchemicalExposures === undefined || isTimedExposures(alchemicalExposures))
    && (ownTurnEnded === undefined || ownTurnEnded === true)
    && (rage === undefined || isRage(rage)) && (barbarianHurt === undefined || barbarianHurt === true && !rage)
    && (momentum === undefined || momentum === true) && (gunslinger === undefined || isGunslingerPlay(gunslinger))
    && (turnCasts === undefined || isTurnCasts(turnCasts)) && (sacrificeUsed === undefined || sacrificeUsed === true)
    && (paragonUsed === undefined || paragonUsed === true)
    && (rallyUsed === undefined || rallyUsed === true)
    && (guardianUsed === undefined || guardianUsed === true)
    && (moxie === undefined || hp === 0 && deathCause === undefined && !forcePending && isMoxie(moxie))
    && (resistanceEffects === undefined || isResistanceEffects(resistanceEffects))
    && (utilityPotions === undefined || isUtilityPotions(utilityPotions))
    && (controlAttempts === undefined || Array.isArray(controlAttempts) && new Set(controlAttempts).size === controlAttempts.length
      && controlAttempts.every((family) => isControlPotion(family) && !!utilityPotions?.[family]))
    && (potionFocus === undefined || isPotionFocus(potionFocus) && !!utilityPotions?.[potionFocus.family]
      && focus === undefined && (!Array.isArray(focuses) || !focuses.length)
      && (!isPreparedSpells(preparedSpells) || !preparedSpells.entries.some(({ duration }) => duration === 'focus'))
      && (potionFocus.family === 'esp' || Array.isArray(controlAttempts) && controlAttempts.includes(potionFocus.family)))
    && (lastHostile === undefined || isControlFocus(lastHostile))
    && (supplies === undefined || isSupplyStock(supplies))
    && (studyDice === undefined || isStudyDice(studyDice))
    && (wizard === undefined || isWizardPlay(wizard) && (wizard.focused ?? []).every(({ spell }) =>
      Array.isArray(focuses) ? focuses.includes(spell) : focus === spell))
    && (preparedSpells === undefined || isPreparedSpells(preparedSpells))
    && (wards === undefined || isWardPlay(wards) && wards.entries.every(({ focus: source }) => !source
      || (Array.isArray(focuses) ? focuses.includes(source) : focus === source)))
    && (focusFromPreparation === undefined || Array.isArray(focusFromPreparation)
      && new Set(focusFromPreparation).size === focusFromPreparation.length
      && focusFromPreparation.every((id) => typeof id === 'string' && spellById.has(id)
        && (Array.isArray(focuses) ? focuses.includes(id) : focus === id)))
    && (alchemy === undefined || isAlchemyPlay(alchemy))
    && (sorcery === undefined || isSorcery(sorcery))
    && (deathCause === undefined || hp === 0 && (deathCause === 'damage' || deathCause === 'fatigue'))
    && (healing === undefined || isHealingPlay(healing) && (
      !healing.revived?.pending || (Array.isArray(focuses) ? focuses.includes('life') : focus === 'life')
    ))
    && (beastForm === undefined || isBeastForm(beastForm) || isPolymorphForm(beastForm))
    && (regenerations === undefined || Array.isArray(regenerations) && regenerations.every(isRegeneration))
    && (breath === undefined || between(breath, 0, maxTrackedBreath)) && (rounds === undefined || natural(rounds))
    && (dayStartedAt === undefined || between(dayStartedAt, 0, natural(rounds) ? rounds : 0))
    && (travelShifts === undefined || natural(travelShifts))
    && (revivifyRounds === undefined || revivifyUsed === true && between(revivifyRounds, 1, roundsPer.day))
    && (focuses === undefined || Array.isArray(focuses) && focuses.every((id) => typeof id === 'string') && new Set(focuses).size === focuses.length)
    && typeof breatherUsed === 'boolean'
    && [staminaUsed, secondWindUsed, medicUsed, manaPotionUsed, plotArmor, plotArmorPending, forceUsed, forcePending, revivifyUsed, diplomatUsed, recallUsed, attunedUsed]
      .every((flag) => flag === undefined || typeof flag === 'boolean')
}

const recordedCondition = (state: PlayState, id: TrackedCondition) =>
  state.conditions.includes(id) || !!state.effects?.some((effect) => effect.id === id) || id === 'dazed' && !!state.alchemicalExposures?.['levin-shell']
const focusBlockingConditions: TrackedCondition[] = ['berserk', 'incapacitated', 'unconscious', 'paralyzed']
function removeRecordedCondition(state: PlayState, id: TrackedCondition): PlayState {
  const removed = { ...state, conditions: state.conditions.filter((condition) => condition !== id), effects: state.effects?.filter((effect) => effect.id !== id) }
  if (id !== 'dazed' || !state.alchemicalExposures?.['levin-shell']) return removed
  const { 'levin-shell': _, ...remaining } = state.alchemicalExposures
  return { ...removed, alchemicalExposures: Object.keys(remaining).length ? remaining : undefined }
}
const applicableStatuses = (state: PlayState, immune: readonly TrackedCondition[]) => ({
  conditions: immune.length ? state.conditions.filter((id) => !immune.includes(id)) : state.conditions,
  effects: immune.length ? state.effects?.filter(({ id }) => !immune.includes(id)) : state.effects,
})

function useCarriedSupply(state: PlayState, sheet: Character, id: string): PlayState | undefined {
  const supplies = spendSupply(state.supplies, sheet.gear.lines.find(({ key }) => key === id), 1)
  if (supplies) return { ...state, supplies }
}

export function recoveryOptions(state: PlayState, sheet: Character, current = playResources(state, sheet)) {
  const { hp, maxHp, mana, dead, conditions } = current
  const merchant = sheet.heroClass?.id === 'merchant' && sheet.level >= 2
  const rogue = sheet.heroClass?.id === 'rogue' && sheet.level >= 4
  const restLuck = merchant ? 1 + Math.floor((sheet.level - 2) / 4) : rogue ? 1 + Math.floor((sheet.level - 4) / 4) : 0
  const canHeal = !dead && hp !== null && hp !== maxHp
  const breatherBlock = downtimeBlock(state, current, roundsPer.scene)
  const shiftBlock = downtimeBlock(state, current, roundsPer.shift)
  return {
    merchant, rogue, breatherLuck: merchant || rogue, restLuck,
    breatherBlock, shiftBlock,
    canRest: !dead && hp !== null && !shiftBlock,
    breatherFood: canHeal && !current.moxie && !state.breatherUsed && sheet.attributes.might !== undefined,
    stamina: !dead && !current.moxie && !state.staminaUsed && state.fatigue > 0 && sheet.countPerk('endless-stamina') > 0,
    secondWind: canHeal && !conditions.has('incapacitated') && !state.secondWindUsed
      && sheet.attributes.might !== undefined && sheet.countPerk('second-wind') > 0,
    medic: !dead && !state.medicUsed && (canHeal || recordedCondition(state, 'blinded') || recordedCondition(state, 'sickened')),
    manaPotion: !dead && !state.manaPotionUsed && mana !== null && mana < (sheet.mana ?? 0),
  }
}

export const usedAttunement = (state: PlayState) => !!(state.attunedUsed || state.wizard?.attunedUsed)

function clearAttunement(state: PlayState): PlayState {
  if (!usedAttunement(state)) return state
  return { ...state, attunedUsed: undefined,
    ...(state.wizard?.attunedUsed && { wizard: { ...state.wizard, attunedUsed: undefined } }),
  }
}

function resetShiftUses(state: PlayState, sheet: Character) {
  const expired = endWizardShift(state, sheet)
  if (!state.breatherUsed && !state.secondWindUsed && !state.medicUsed && !state.forceUsed && !state.diplomatUsed && !state.rallyUsed) {
    return expired
  }
  return {
    ...expired, breatherUsed: false, secondWindUsed: undefined, medicUsed: undefined,
    forceUsed: undefined, diplomatUsed: undefined, rallyUsed: undefined,
  }
}

function markDay(state: PlayState) {
  const resetLegacyRevivify = state.revivifyUsed && state.revivifyRounds === undefined
  return state.staminaUsed || resetLegacyRevivify ? {
    ...state, staminaUsed: undefined, revivifyUsed: resetLegacyRevivify ? undefined : state.revivifyUsed,
  } : state
}

function advanceTime(state: PlayState, sheet: Character, current: ReturnType<typeof playResources>, elapsed: number): PlayState {
  const before = state.rounds ?? 0
  const rounds = before + elapsed
  const dayStartedAt = state.dayStartedAt ?? 0
  const from = before - dayStartedAt
  const to = rounds - dayStartedAt
  const shifts = Math.floor(to / roundsPer.shift) - Math.floor(from / roundsPer.shift)
  const revivifyRounds = state.revivifyRounds === undefined ? undefined : Math.max(0, state.revivifyRounds - elapsed)
  const form = state.beastForm
  const timed = expirePotionFocus(clearAttunement(finishTrackedTurn({
    ...state, rounds, paragonUsed: undefined, guardianUsed: undefined,
    ...(state.ownTurnEnded || state.alchemicalExposures ? {
      alchemicalExposures: elapseTimedExposures(state.alchemicalExposures, elapsed - Number(!!state.ownTurnEnded)), ownTurnEnded: undefined,
    } : {}),
    ...(revivifyRounds !== undefined && { revivifyUsed: revivifyRounds > 0 || undefined, revivifyRounds: revivifyRounds || undefined }),
    gunslinger: nextGunslingerRound(state.gunslinger, elapsed),
    momentum: elapsed === 1 ? state.momentum : undefined,
    barbarianHurt: elapsed === 1 ? state.barbarianHurt : undefined,
    rage: state.rage && state.rage.remaining > elapsed ? { ...state.rage, remaining: state.rage.remaining - elapsed } : undefined,
    preparedSpells: keepPreparations(state.preparedSpells, ({ duration }) => duration !== 'round'),
    alchemy: expireMixtures(state.alchemy),
    beastForm: form?.duration === 'potion' ? elapsePolymorph(form, elapsed) : form?.duration === 'round' ? undefined : form,
    resistanceEffects: elapseResistance(state.resistanceEffects, elapsed),
    utilityPotions: elapseUtilityPotions(state.utilityPotions, elapsed),
    breath: advanceBreath(state.breath, elapsed, current.breathing.covered, current.breathing.limit),
  })))
  const shifted = shifts ? resetShiftUses({ ...timed, studyDice: ageStudy(timed.studyDice, shifts) }, sheet) : timed
  return Math.floor(to / roundsPer.day) > Math.floor(from / roundsPer.day) ? markDay(shifted) : shifted
}

function advanceDowntime(state: PlayState, sheet: Character, current: ReturnType<typeof playResources>, elapsed: number) {
  const expired = advanceWards(state, sheet, [])
  return advanceTime({
    ...expired, healing: nextHealingTurn(expired.healing, true), effects: elapsePassiveEffects(expired.effects, elapsed),
  }, sheet, current, elapsed)
}

const gainLuck = (luck: number | null, delta: number) => luck === null ? undefined : Math.min(Number.MAX_SAFE_INTEGER, luck + delta)
const focusedState = (state: PlayState, spells: string[]): PlayState => ({
  ...state, focus: undefined, focuses: spells.length ? spells : undefined,
  ...(state.wards && { wards: keepWardEntries(state.wards, ({ focus }) => !focus || spells.includes(focus)) }),
  ...(state.focusFromPreparation && { focusFromPreparation: state.focusFromPreparation.filter((id) => spells.includes(id)) }),
  ...(state.beastForm?.duration === 'focus' && !spells.includes('polymorph') && { beastForm: undefined }),
  ...(state.healing?.revived?.pending && !spells.includes('life') && { healing: { ...state.healing, revived: undefined } }),
  ...(state.wizard?.focused && {
    wizard: { ...state.wizard, focused: state.wizard.focused.filter(({ spell }) => spells.includes(spell)) },
  }),
})

function endPotionFocus(state: PlayState): PlayState {
  const { potionFocus } = state
  if (!potionFocus) return state
  return { ...state, potionFocus: undefined, ...(potionFocus.family !== 'esp' && { lastHostile: potionFocus }) }
}

function expirePotionFocus(state: PlayState): PlayState {
  const expired = state.potionFocus && !state.utilityPotions?.[state.potionFocus.family] ? endPotionFocus(state) : state
  const attempts = expired.controlAttempts?.filter((family) => !!expired.utilityPotions?.[family])
  return attempts?.length === expired.controlAttempts?.length ? expired : { ...expired, controlAttempts: attempts?.length ? attempts : undefined }
}

function refreshControlDose(state: PlayState, family: UtilityPotion['family']): PlayState {
  if (!isControlPotion(family) || !state.controlAttempts?.includes(family)) return state
  const replaced = state.potionFocus?.family === family ? endPotionFocus(state) : state
  const controlAttempts = state.controlAttempts.filter((attempt) => attempt !== family)
  return { ...replaced, controlAttempts: controlAttempts.length ? controlAttempts : undefined }
}

function dropPreparationFocus(state: PlayState): PlayState {
  const preparations = keepPreparations(state.preparedSpells, ({ duration }) => duration !== 'focus')
  return preparations === state.preparedSpells ? state : { ...state, preparedSpells: preparations }
}

const loseFocus = (state: PlayState) => focusedState(dropPreparationFocus(endPotionFocus(state)), [])

const endMagic = (state: PlayState) => loseFocus({
  ...state, ...(state.preparedSpells && { preparedSpells: { ...state.preparedSpells, entries: [] } }),
})

function beginSpellFocus(state: PlayState, spells: string[], limit: number) {
  const prior = endPotionFocus(state)
  return focusedState(limit === 1 ? dropPreparationFocus(prior) : prior, spells)
}

function beginPolymorphPotion(state: PlayState, choice: PolymorphChoice) {
  const started: PlayState = { ...state, beastForm: { duration: 'potion', choice, remaining: roundsPer.hour } }
  if (state.beastForm?.duration !== 'focus') return started
  return focusedState(started, (state.focuses ?? (state.focus ? [state.focus] : [])).filter((id) => id !== 'polymorph'))
}

function endWizardShift(state: PlayState, sheet: Character): PlayState {
  const wizard = state.wizard
  if (!wizard?.learned?.length) return state
  const fading = new Set(sheet.spells.filter(({ temporary }) => temporary).map(({ entry }) => entry.id))
  const active = state.focuses ?? (state.focus ? [state.focus] : [])
  const spells = active.filter((id) => !fading.has(id) || state.focusFromPreparation?.includes(id)
    || wizard.focused?.some(({ spell, unknown }) => spell === id && unknown))
  return focusedState({ ...state, wizard: { ...wizard, learned: undefined } }, spells)
}

function endedSorcery(sorcery: Sorcery | undefined) {
  return sorcery && { ...initialSorcery, spentHp: sorcery.spentHp, vaporized: sorcery.vaporized }
}

function finishDeath(state: PlayState, sheet: Character): PlayState {
  const fallen = { ...state, plotArmorPending: false, forcePending: undefined }
  if (sheet.heroClass?.id !== 'luminary' || sheet.level < 6 || state.revivifyUsed) return fallen
  const fatigue = sheet.level >= 10 ? Math.min(4, state.fatigue) : state.fatigue
  const revived = { ...fallen, fatigue, revivifyUsed: true, revivifyRounds: roundsPer.day }
  return playResources(revived, sheet).maxHp ? { ...revived, hp: 1, deathCause: undefined } : revived
}

function fall(state: PlayState, sheet: Character, cause: NonNullable<PlayState['deathCause']>): PlayState {
  const { maxHp, luck } = playResources(state, sheet)
  const plotArmorPending = cause === 'damage' && !state.moxie && state.plotArmor === true && (luck ?? 0) > 0
  const forcePending = !state.forceUsed && (maxHp ?? 0) > 0 && sheet.heroClass?.id === 'druid' && sheet.level >= 10
  const fallen = endMagic({ ...state, deathCause: cause, beastForm: undefined, rage: undefined, barbarianHurt: undefined,
    momentum: undefined, gunslinger: undefined, ...(state.moxie && { moxie: undefined }),
    plotArmorPending, forcePending: forcePending || undefined })
  return plotArmorPending || forcePending ? fallen : finishDeath(fallen, sheet)
}

function countDownMoxie(state: PlayState, sheet: Character, moxie: Moxie, roll: number) {
  const remaining = tickMoxie(moxie, roll)
  return remaining ? { ...state, moxie: remaining, plotArmorPending: false }
    : fall(state, sheet, state.fatigue === 5 ? 'fatigue' : moxie.cause)
}

export function playResources(state: PlayState, sheet: Character) {
  const sorcery = state.sorcery
  const reducedMax = sheet.hp === null ? null : Math.max(0, sheet.hp - (sorcery?.spentHp ?? 0))
  const maxHp = sorcery?.vaporized ? 0 : state.fatigue === 5
    ? Math.min(reducedMax ?? 0, sorcery?.exhaustedMax ?? 0) : reducedMax
  const hp = maxHp === null ? null : Math.min(state.hp ?? maxHp, maxHp)
  const mana = sheet.mana === null ? null : Math.min(state.mana ?? sheet.mana, sheet.mana)
  const luck = sheet.luck === null ? null : state.luck ?? sheet.luck
  const moxie = hp === 0 && state.moxie && startMoxie(sheet, state.moxie.cause) ? state.moxie : undefined
  const dead = !!sorcery?.vaporized || hp === 0 && !sorcery?.doomed && !moxie
  const spellIds = state.focuses ?? (state.focus ? [state.focus] : [])
  const form = state.beastForm
  const formKeepsFocus = spellIds.includes('polymorph') && !focusBlockingConditions.some((id) => recordedCondition(state, id))
  const potionForm = !dead && form?.duration === 'potion' ? form : undefined
  const beast = potionForm ? potionBeast(potionForm.choice, sheet.level)
    : !dead && sheet.heroClass?.id === 'druid' && form && form.duration !== 'potion' && (form.duration !== 'focus' || formKeepsFocus)
    && (form.duration !== 'continual' || sheet.level >= 6)
    ? eligibleBeast(form.beast, sheet.level) : undefined
  const formProfile = beast ? potionForm?.choice.profile : undefined
  const darksight = beast ? beast.stats.Senses?.includes('Darksight') ?? false : sheet.senses.length > 0
  const barbarian = sheet.heroClass?.id === 'barbarian'
  const rage = barbarian && !dead ? state.rage : undefined
  const classImmune = barbarian && sheet.level >= 4 ? murderMode : revelations(sheet.heroClass?.id, sheet.level)
  const formImmune: TrackedCondition[] = formProfile?.statusImmunities ?? (beast?.stats['Status Immunities'] === 'Sickened' ? ['sickened'] : [])
  const potions = potionEffects(state.utilityPotions)
  const attackDice = { smaller: !!potions.diminutionRounds, extraAttackDice: Number(!!potions.giantStrengthRounds) + Number(!!potions.growthRounds) }
  const size = sessionSize(beast?.size ?? sheet.ancestry?.size, { smaller: attackDice.smaller, growth: !!potions.growthRounds })
  const sizeForGrapple = grappleSize(size, !beast && sheet.ancestry?.id === 'orc')
  const temperature = temperatureProtection(beast, state.resistanceEffects, potions.iceSkinRounds, formProfile)
  const passiveImmunities = [...classImmune, ...formImmune]
  const immune = [...new Set([...passiveImmunities, ...(potions.freedomRounds ? freedomImmunities : [])])]
  const conditions = new Set([...state.conditions, ...state.effects?.map(({ id }) => id) ?? []])
  const alchemicalExposures = dead ? undefined : state.alchemicalExposures
  const slowedByAlchemy = !!alchemicalExposures?.['frigid-azote']
  if (alchemicalExposures?.['levin-shell']) conditions.add('dazed')
  if (rage) conditions.add('berserk')
  if (conditions.has('berserk') && !immune.includes('berserk') && !immune.includes('frightened')) immune.push('frightened')
  const air = breathing(state, state.breath, breathLimit(sheet, beast, formProfile?.breathMinutes), potions.longbreathRounds, potions.freedomRounds, passiveImmunities)
  if (air.suffocating) conditions.add('suffocating')
  if (!beast && sheet.gear.restrained) conditions.add('restrained')
  if (conditions.has('unconscious') && !immune.includes('unconscious')) {
    if (!immune.includes('blinded')) conditions.add('blinded')
    if (!immune.includes('prone')) conditions.add('prone')
  }
  for (const id of immune) conditions.delete(id)
  const asleep = conditions.has('unconscious') && !!state.effects?.some(isSleepEffect)
  if (!immune.includes('incapacitated') && (conditions.has('unconscious') || conditions.has('paralyzed'))) conditions.add('incapacitated')
  if (!immune.includes('vulnerable') && (conditions.has('blinded') || conditions.has('incapacitated') || conditions.has('restrained'))) conditions.add('vulnerable')
  const canFocus = !dead && !conditions.has('berserk') && !conditions.has('incapacitated')
  const potionFocus = canFocus && state.potionFocus && state.utilityPotions?.[state.potionFocus.family] ? state.potionFocus : undefined
  const gaseous = !!potions.gaseousRounds
  const canAttack = !dead && !conditions.has('incapacitated') && !gaseous
  const safeElapsed = conditions.has('suffocating') ? 0
    : immune.includes('suffocating') ? Number.MAX_SAFE_INTEGER : air.untilSuffocation ?? Number.MAX_SAFE_INTEGER
  const formAirLimit = state.breath !== undefined && beast && potionForm
    && (air.limit !== breathLimit(sheet) || formImmune.length) ? potionForm.remaining : Number.MAX_SAFE_INTEGER
  const focusNeedsAction = canFocus && conditions.has('dazed')
  const focusLimit = sheet.heroClass?.id === 'wizard' ? 1 + Math.floor((sheet.level + 2) / 4) : 1
  const rushBlocked = dead || conditions.has('restrained') || conditions.has('incapacitated') || conditions.has('prone')
    || !beast && sheet.gear.rushBlockedByLoad || (state.fatigue >= 3 && !sheet.countPerk('endless-stamina'))
  const unrestrainedSpeed = potions.freedomRounds && sheet.gear.restrained !== false && sheet.speedBase !== null
    ? sheet.speedBase + sheet.speedBonus : sheet.speed
  const baseSpeed = beast ? beastMovement(beast) : unrestrainedSpeed
  const movementStopped = dead || conditions.has('restrained') || conditions.has('incapacitated')
  const speedFactor = slowedByAlchemy ? 0.5 : 1
  const speed = movementStopped ? 0 : baseSpeed === null ? null : (baseSpeed + potions.speedBonus) * speedFactor
  const flyBase = Math.max(beastFlySpeed(beast), potions.flyingRounds ? potionFlySpeed : 0)
  const flySpeed = flyBase ? movementStopped ? 0 : (flyBase + potions.speedBonus) * speedFactor : null
  const canCast = canFocus && !gaseous && sheet.gear.castingEquipment?.ready !== false
  const burst = sheet.heroClass?.id === 'sorcerer' ? sorcery?.burst ?? 0 : 0
  const castMax = sheet.castMax === null ? null : Math.min(Number.MAX_SAFE_INTEGER, sheet.castMax + burst)
  const quickening = sheet.heroClass?.id === 'sorcerer' ? quickeningLimit(sheet.level) : null
  const fastCastMax = quickening === null ? null
    : Math.min(Number.MAX_SAFE_INTEGER, quickening + sheet.countPerk('secret-of-mana') + burst)
  const focuses = canFocus ? spellIds.flatMap((id) => {
    const earned = sheet.spells.find(({ entry }) => entry.id === id)
    const spell = (earned?.temporary && !state.wizard?.learned?.includes(id) ? undefined : earned?.entry)
      ?? (state.focusFromPreparation?.includes(id)
        || sheet.heroClass?.id === 'wizard' && sheet.level >= 10 && state.wizard?.focused?.some(({ spell, unknown }) => spell === id && unknown)
        ? spellById.get(id) : undefined)
    const active = sheet.heroClass?.id === 'wizard' ? state.wizard?.focused?.find((row) => row.spell === id) : undefined
    return spell ? [{ ...spell, additionalEffect: active?.extra ? spellById.get(active.extra) : undefined,
      primaryInactive: active?.primaryInactive }] : []
  }).slice(0, focusLimit) : []
  const entries = state.preparedSpells?.entries ?? []
  const usablePreparations = entries.filter(({ duration, weapon }) => duration === 'nimbus'
    ? sheet.heroClass?.id === 'revelator' && !!weapon && !!imbuedWeaponLine(sheet, weapon)
    : duration !== 'snareroot' || sheet.countPerk('snareroot-trapper') > 0)
  const preparedFocuses = canFocus ? usablePreparations.filter(({ duration }) => duration === 'focus').slice(0, focusLimit - focuses.length) : []
  const preparations = usablePreparations.filter((entry) => entry.duration !== 'focus' || preparedFocuses.includes(entry))
  const focusUsed = focuses.length + preparedFocuses.length
  const wards = state.wards?.entries.filter(({ focus }) => !focus || focuses.some(({ id }) => id === focus)) ?? []
  const armor = (beast ? beastArmor(beast) : sheet.gear.armorRating) + Number(wards.some(({ self }) => self)) + potions.armorAndSaveBonus
  const saves = potions.armorAndSaveBonus ? sheet.saves.map((save) => ({
    ...save, difficulty: save.difficulty === null ? null : save.difficulty - potions.armorAndSaveBonus,
  })) : sheet.saves
  return { maxHp, hp, mana, luck, dead, conditions, immune, classImmune, formImmune, armor, speed, beast, formProfile, asleep, darksight,
    alchemicalExposures,
    selfPolymorph: !!beast && form?.duration === 'focus', attackDice, size, sizeForGrapple,
    canFocus, canCast, canAttack, gaseous, flySpeed, castMax, fastCastMax, focusNeedsAction, rushBlocked, focuses, focusLimit, wards, rage, potions, saves,
    resistanceEffects: state.resistanceEffects, temperature, moxie, preparations, preparedFocuses, focusUsed, potionFocus,
    invisibleByPotion: !!state.effects?.some(potionInvisibility), breathing: {
      ...air, safeElapsed: Math.min(safeElapsed, formAirLimit), formEndsBeforeAir: formAirLimit < safeElapsed,
    } }
}

export function incomingDamagePreview(state: PlayState, sheet: Character, action: IncomingDamage, current = playResources(state, sheet)) {
  if (current.dead || current.hp === null) return
  const { weaponDefense, shootingIrons, enemyAttack, passedSave, target } = action
  if (target !== undefined && target !== 'self' && target !== 'close-ally') return
  const protector = target === 'close-ally'
  if (protector && (!sheet.countPerk('protector') || !weaponDefense || shootingIrons || passedSave)) return
  if ((enemyAttack || passedSave) && action.source !== 'attack' || passedSave && (weaponDefense || current.conditions.has('incapacitated'))) return
  const berserk = current.conditions.has('berserk')
  if (weaponDefense && (!current.canAttack || current.beast || action.source !== 'attack' && action.source !== 'spell')) return
  const weapon = weaponDefense ? weaponDefenseResult(sheet, weaponDefense, berserk, current.attackDice.smaller) : undefined
  if (weaponDefense && !weapon) return
  if (shootingIrons && (sheet.heroClass?.id !== 'gunslinger' || state.gunslinger?.ironsUsed || current.beast
    || !current.canAttack || action.source !== 'attack' || action.total === 0 || !rangedShotWeapon(sheet, shootingIrons)
    || (shootingIrons.outcome === 'miss' ? shootingIrons.damage !== undefined || shootingIrons.criticalLuck
      : shootingIrons.outcome !== 'hit' || !natural(shootingIrons.damage)))) return
  if (protector) {
    if (!natural(action.total)) return
    const reduction = Math.min(action.total, weapon?.reduction ?? 0)
    return { damage: action.total - reduction, reductions: reduction ? [{ id: 'defense' as const, amount: reduction }] : [],
      defenseLuck: weapon?.luck, momentum: false }
  }
  const damage = calculateDamage(action, sheet, { armor: current.armor, beast: current.beast, formProfile: current.formProfile, berserk, gaseous: current.gaseous,
    resistance: state.resistanceEffects, weapon: weapon?.reduction, irons: shootingIrons?.damage })
  if (!damage) return
  return { ...damage, defenseLuck: weapon?.luck, momentum: sheet.heroClass?.id === 'fighter' && enemyAttack && (passedSave || damage.damage === 0) }
}

export function canSacrifice(state: PlayState, sheet: Character, current = playResources(state, sheet)) {
  return !current.dead && current.hp !== null && !current.conditions.has('incapacitated') && !state.sacrificeUsed && sheet.countPerk('selfless') > 0
}

export function alchemicalExposurePreview(state: PlayState, sheet: Character, action: ReceiveAlchemical, current = playResources(state, sheet)) {
  if (current.dead || current.hp === null || action.duringOwnTurn && state.ownTurnEnded) return
  const exposure = exposureAtTable(action, { darksight: current.darksight, classId: sheet.heroClass?.id, level: sheet.level })
  if (!exposure) return
  const result = exposure.damage ? incomingDamagePreview(state, sheet, exposure.damage, current) : undefined
  if (exposure.damage && !result) return
  const timed = exposure.timed?.item === 'levin-shell' && (!result?.damage || current.immune.includes('dazed')) ? undefined : exposure.timed
  const effect = exposure.effect && !current.immune.includes(exposure.effect.id) ? exposure.effect : undefined
  return { damage: exposure.damage, result, timed, effect }
}

export function guardianAttackPreview(state: PlayState, sheet: Character, action: GuardianAttack, current = playResources(state, sheet)) {
  if (!current.canAttack || !current.luck || state.guardianUsed || !sheet.countPerk('guardian-angel')) return
  if (action.outcome !== 'hit' && action.outcome !== 'miss' && action.outcome !== 'kill'
    || action.critical !== undefined && (action.outcome === 'miss' || action.critical !== 'luck' && action.critical !== 'damage')) return
  const attack = guardianAttacks(sheet, current.beast, current.potions.giantStrengthRounds > 0).find(({ id }) => id === action.weapon)
  if (!attack || (attack.needsAmmo ? !attack.ammo.some(({ key }) => key === action.ammo) : action.ammo !== undefined)) return
  return attack
}

const hasTwinnedSpell = (sheet: Character) => sheet.heroClass?.id === 'sorcerer' && sheet.level >= 6

export function paragonDamage(state: PlayState, sheet: Character, id: number, current = playResources(state, sheet)) {
  if (sheet.heroClass?.id !== 'revelator' || sheet.level < 4 || state.paragonUsed || !current.canAttack || current.beast) return
  const prepared = current.preparations.find((entry) => entry.id === id && entry.delivery === 'imbue')
  const attack = prepared ? imbuedAttack(sheet, prepared) : undefined
  return attack && (current.attackDice.smaller ? attackInPlay(attack, false, { dice: { smaller: true } }).damage : attack.damage)
}

export function twinnedSpellFavored(state: PlayState, sheet: Character, spell: string) {
  return hasTwinnedSpell(sheet) && state.turnCasts?.[spell] === 1
}

function trackCast(state: PlayState, sheet: Character, spell: string): PlayState {
  if (!hasTwinnedSpell(sheet) || state.turnCasts?.[spell] === 2) return state
  return { ...state, turnCasts: { ...state.turnCasts, [spell]: state.turnCasts?.[spell] ? 2 : 1 } }
}

function finishTrackedTurn(state: PlayState): PlayState {
  return state.turnCasts || state.sacrificeUsed ? { ...state, turnCasts: undefined, sacrificeUsed: undefined } : state
}

function finishOwnTurn(state: PlayState): PlayState {
  const next = finishTrackedTurn(state)
  return state.ownTurnEnded ? next : { ...next, ownTurnEnded: true,
    ...(state.alchemicalExposures && { alchemicalExposures: elapseTimedExposures(state.alchemicalExposures, 1) }),
  }
}

export function spellCastPreview(state: PlayState, sheet: Character, action: SpellCast, current = playResources(state, sheet)) {
  const triggering = action.phase === 'trigger'
  const storedPreparation = triggering ? chosenPreparation(state.preparedSpells, action.preparation) : undefined
  const preparation = storedPreparation && current.preparations.includes(storedPreparation) ? storedPreparation : undefined
  if (triggering ? !current.canFocus || current.gaseous || !preparation || preparation.spell !== action.spell || preparation.delivery !== action.delivery : !current.canCast) return
  const wizard = sheet.heroClass?.id === 'wizard'
  const knownSpell = sheet.spells.find(({ entry, temporary }) => entry.id === action.spell
    && (!temporary || state.wizard?.learned?.includes(entry.id)))
  if (!preparation && !knownSpell?.casts.length && (knownSpell || !wizard || sheet.level < 10)) return
  const profiles = spellCheckProfiles(sheet, action.spell, preparation)
  const canUpcast = !!knownSpell || !!preparation && !preparation.basic
  const cost = spellCastCost(action, {
    canUpcast, ...spellDeliveryDiscounts(sheet, action),
    attunedEligible: !usedAttunement(state) && !!knownSpell?.casts.some(({ discount }) => discount),
  })
  if (!cost) return
  const attemptsSleep = action.phase !== 'prepare' && action.outcome !== 'failed' && !action.unaffected
    && (action.spell === 'sleep' || action.extra === 'sleep')
  const sleepLimit = attemptsSleep ? sleepHitDiceLimit(sheet.level, action.spell === 'sleep' ? action.effectMana : 0) : undefined
  if (attemptsSleep ? sleepLimit === undefined || !between(action.sleepHitDice, 1, Number.MAX_SAFE_INTEGER)
    : action.sleepHitDice !== undefined) return
  const sleep = sleepLimit !== undefined && action.sleepHitDice !== undefined
    ? { limit: sleepLimit, hitDice: action.sleepHitDice, affected: action.sleepHitDice <= sleepLimit } : undefined
  const onlySleepMissed = sleep?.affected === false && action.spell === 'sleep' && !action.extra
  if (onlySleepMissed && action.focus) return
  const unaffected = action.outcome === 'failed' || !!action.unaffected || onlySleepMissed
  const paragon = action.paragon && preparation && !unaffected ? paragonDamage(state, sheet, preparation.id, current) : undefined
  if (action.paragon !== undefined && (action.paragon !== true || !paragon)) return
  const createsWard = action.phase !== 'prepare' && !unaffected && (action.spell === 'ward' || action.extra === 'ward')
  const ward = action.ward
  if (createsWard ? !isWardTargets(ward) || (state.wards?.next ?? 1) >= Number.MAX_SAFE_INTEGER : ward !== undefined) return
  const wardTargetLimit = action.delivery === 'touch' ? 1 : action.delivery === 'remote' ? 1 + (action.deliveryMana ?? 0)
    : action.delivery === 'imbue' ? action.targets ?? 0 : Number.MAX_SAFE_INTEGER
  if (ward && ward.count > wardTargetLimit) return
  const harvest = action.harvest && action.phase !== 'prepare' && !unaffected && sheet.countPerk('grim-harvest')
    ? grimHarvestHealing(action.harvest) : undefined
  if (action.harvest !== undefined && harvest === undefined) return
  const wardFocusMana = action.focus ? ward?.count ?? 0 : 0
  const criticalSkill = action.criticalSkill && profiles.find(({ id }) => id === action.criticalSkill)
  const criticalDamage = criticalSkill ? sheet.attributes[skills[criticalSkill.id].stat] : action.criticalAttackStat
  if (action.critical === 'damage' && criticalDamage === undefined) return
  const hp = action.sorcery?.hp ?? 0
  if (!between(hp, 0, cost.total)) return
  const mana = cost.total - hp
  if (wardFocusMana > 0 && mana + wardFocusMana > (current.mana ?? 0)) return
  if (action.sorcery ? !canPaySorcery(state, sheet, { ...current, canCast: triggering || current.canCast }, mana, action.sorcery)
    : cost.total > Math.min(current.mana ?? 0, current.castMax ?? 0)) return
  const studied = action.extra && spendStudy(state.studyDice)
  if (action.extra && (!wizard || sheet.level < 6 || !studied || !sheet.spells.some(({ entry, temporary }) => entry.id === action.extra
    && (!temporary || state.wizard?.learned?.includes(entry.id))))) return
  const preparationFocus = action.phase === 'prepare' && action.preparation && 'duration' in action.preparation && action.preparation.duration === 'focus'
  const replacesFocus = !preparationFocus && (current.focuses.some(({ id }) => id === action.spell)
    || preparation?.delivery === 'glyph' && preparation.duration === 'focus')
  if ((action.focus || preparationFocus) && (current.focusNeedsAction && !action.usesAction
    || current.focusLimit > 1 && current.focusUsed >= current.focusLimit && !replacesFocus)) return
  let preparedSpells = state.preparedSpells
  if (action.phase === 'prepare' && isDelayedDelivery(action.delivery)) {
    const active = keepPreparations(preparedSpells, ({ duration }) => !(preparationFocus && current.focusLimit === 1 && duration === 'focus'))
    preparedSpells = addPreparation(active, action.preparation, {
      spell: action.spell, delivery: action.delivery, skills: profiles.map(({ id }) => id), ...(!canUpcast && { basic: true }),
    }, sheet)
    if (!preparedSpells) return
  } else if (preparation?.delivery === 'glyph') {
    preparedSpells = removePreparation(preparedSpells, preparation.id)
  }
  const refund = spellManaRefund(sheet.countPerk('quality-assurance') > 0, mana, unaffected)
  return { ...cost, hp, mana, refund, known: !!knownSpell, studyDice: studied || state.studyDice, criticalDamage, preparedSpells, preparationFocus, paragon, harvest, sleep,
    wardFocusMana, basicWard: action.spell === 'ward' && !canUpcast, favored: action.phase !== 'prepare' && twinnedSpellFavored(state, sheet, action.spell) }
}

export function spellCheckProfiles(sheet: Character, spell: string, preparation?: PreparedSpell) {
  const known = sheet.spells.find(({ entry }) => entry.id === spell)
  if (preparation) return preparation.skills.map((id) => ({ id, name: skills[id].name,
    difficulty: check(sheet.attributes[skills[id].stat], sheet.trainings.has(id)) }))
  if (known) return known.casts.filter(({ id }, index, list) => list.findIndex((profile) => profile.id === id) === index)
  const id = sheet.castingSkill
  if (!spellById.has(spell) || sheet.heroClass?.id !== 'wizard' || sheet.level < 10 || !id) return []
  return [{ id, name: skills[id].name, difficulty: check(sheet.attributes[skills[id].stat], sheet.trainings.has(id)) }]
}

export function roundRequirements(state: PlayState, current: ReturnType<typeof playResources>) {
  const active = applicableStatuses(state, current.classImmune)
  const effects = roundInputs(active.effects ?? [], active.conditions, current.formImmune)
  const suffocating = current.conditions.has('suffocating')
  const regenerations = state.regenerations ?? []
  const powers = state.sorcery?.powers.length ?? 0
  const roundForm = !!current.beast && state.beastForm?.duration === 'round'
  const wardUpkeep = current.wards.filter(({ focus }) => !!focus)
  const potionUpkeep = current.focusNeedsAction ? current.potionFocus : undefined
  const requiresResolution = !!(current.moxie || effects.length || regenerations.length || powers || suffocating
    || state.healing?.revived?.pending || wardUpkeep.length || potionUpkeep)
  const maxElapsed = requiresResolution || roundForm || state.alchemy?.mixtures?.length ? 1
    : current.breathing.safeElapsed
  return { effects, regenerations, powers, suffocating, maxElapsed, wardUpkeep, potionUpkeep, requiresResolution }
}

export function downtimeBlock(state: PlayState, current: ReturnType<typeof playResources>, elapsed: number) {
  if (!between(elapsed, 1, Number.MAX_SAFE_INTEGER - (state.rounds ?? 0))) return 'clock'
  if (current.dead) return
  if (current.breathing.safeElapsed < elapsed) return 'air'
  if (roundRequirements(state, current).requiresResolution
    || state.breath !== undefined && current.beast && state.beastForm?.duration === 'round') return 'round'
}

function roundStatusDamage(state: PlayState, sheet: Character, elapsed: number, effects: EffectResult[], current: ReturnType<typeof playResources>) {
  const active = applicableStatuses(state, current.classImmune)
  const resolved = resolveEffects(active.effects ?? [], active.conditions, elapsed, effects, current.formImmune)
  if (!resolved) return
  const amounts = resolved.damage.map((entry) => entry.final || current.hp === null ? entry.amount : incomingDamagePreview(state, sheet, {
    type: 'receive-damage', source: 'status', kind: entry.kind, total: entry.amount, dice: entry.dice, weakDie: entry.weakDie,
  }, current)?.damage)
  if (amounts.every((amount) => amount !== undefined)) return { active, resolved, amounts }
}

function resolveRoundDamage(state: PlayState, sheet: Character, amounts: number[], rolls?: MoxieRound) {
  const inputs: { checks: { source: 'round' | number; sides: Moxie['sides'] }[]; plotArmor: { source: number; healed: number }[]; next?: PlayState } =
    { checks: [], plotArmor: [] }
  const plotChoices = rolls?.plotArmorAfter ?? []
  if (!Array.isArray(plotChoices) || !plotChoices.every(natural)) return inputs
  const requested = new Set(plotChoices)
  if (requested.size !== plotChoices.length) return inputs
  const moxie = playResources(state, sheet).moxie
  if (!moxie && rolls?.round !== undefined) return inputs
  let next = state
  if (moxie) {
    inputs.checks.push({ source: 'round', sides: moxie.sides })
    if (!between(rolls?.round, 1, moxie.sides)) return inputs
    next = countDownMoxie(next, sheet, moxie, rolls.round)
  }
  for (const [index, amount] of amounts.entries()) {
    const current = playResources(next, sheet)
    if (current.dead) break
    const sides = moxieDamageDie(current, amount)
    const roll = sides ? rolls?.hits?.[index] : undefined
    if (sides) inputs.checks.push({ source: index, sides })
    if (!validMoxieRoll(sides, roll)) return inputs
    next = applyPlayAction(next, sheet, { type: 'damage', amount, moxieRoll: roll })
    if (next.moxie && next.plotArmorPending && (current.hp ?? 0) > 0) {
      const healed = Math.min(current.maxHp ?? 0, (current.luck ?? 1) - 1)
      inputs.plotArmor.push({ source: index, healed })
      if (requested.delete(index)) next = applyPlayAction(next, sheet, { type: 'plot-armor' })
    }
  }
  const hasExtraRolls = Object.keys(rolls?.hits ?? {}).some((key) => !inputs.checks.some(({ source }) => typeof source === 'number' && String(source) === key))
  return { ...inputs, next: hasExtraRolls || requested.size ? undefined : next }
}

export function roundMoxieInputs(state: PlayState, sheet: Character, effects: EffectResult[], rolls: MoxieRound, current = playResources(state, sheet)) {
  if (!startMoxie(sheet, 'damage')) return { checks: [], plotArmor: [] }
  const damage = roundStatusDamage(state, sheet, 1, effects, current)
  const { checks, plotArmor } = resolveRoundDamage(state, sheet, damage?.amounts ?? [], rolls)
  return { checks, plotArmor }
}

export function wardReactionPreview(state: PlayState, sheet: Character, action: WardReaction, current = playResources(state, sheet)) {
  if (!current.canCast) return
  const ward = current.wards.find(({ id }) => id === action.id)
  if (!ward) return
  return wardDamage(action, ward, Math.min(current.castMax ?? 0, current.mana ?? 0))
}

function advanceWards(state: PlayState, sheet: Character, upkeep: WardUpkeep[]): PlayState {
  if (!state.wards?.entries.length) return state
  let mana = playResources(state, sheet).mana ?? 0
  const lost = new Set<string>()
  const wards = keepWardEntries(state.wards, (entry) => {
    if (!entry.focus) return false
    const decision = upkeep.find(({ id }) => id === entry.id)
    if (decision && decision.outcome !== 'end' && mana >= entry.count) {
      mana -= entry.count
      if (decision.outcome !== 'failed') return true
    }
    lost.add(entry.focus)
    return false
  })
  const advanced = { ...state, wards, mana: sheet.mana === null ? state.mana : mana }
  const active = state.focuses ?? (state.focus ? [state.focus] : [])
  return lost.size ? focusedState(advanced, active.filter((id) => !lost.has(id))) : advanced
}

export const canUseAlchemy = ({ dead, conditions }: ReturnType<typeof playResources>) =>
  !dead && !conditions.has('incapacitated')

export function alchemyCraftReady(state: PlayState, sheet: Character, action: AlchemyCraft, current = playResources(state, sheet)) {
  if (!canUseAlchemy(current) || current.gaseous || !craftableAlchemy(sheet, action.method).some(({ id }) => id === action.item)) return false
  if (action.tools !== 'provided' && (action.tools !== 'carried'
    || !sheet.gear.lines.some(({ item, carried }) => item.id === 'alchemy-tools' && carried > 0))) return false
  return action.method === 'prima-materia' ? studiedCount(state.studyDice) > 0
    : action.materials === 'provided' || action.materials === 'carried' && carriedMaterials(sheet) >= formulaMaterialCost
}

export function mixturePreview(state: PlayState, sheet: Character, id: number, rolls: MixtureRolls, current = playResources(state, sheet), polymorph?: PolymorphChoice) {
  const mixture = state.alchemy?.mixtures?.find((entry) => entry.id === id)
  if (!mixture || !canUseAlchemy(current)) return
  if (mixture.items.includes(polymorphPotion) ? !potionBeast(polymorph, sheet.level) : polymorph !== undefined) return
  return mixtureRecovery(mixture, rolls, {
    hp: current.hp, maxHp: current.maxHp, mana: current.mana, maxMana: sheet.mana,
    sickened: current.conditions.has('sickened'), manaPotionUsed: !!state.manaPotionUsed, utilityPotions: state.utilityPotions,
    iceSkinAllowed: iceSkinFits(current.size), resistanceEffects: state.resistanceEffects,
  })
}

export function sorceryCastLimit(current: ReturnType<typeof playResources>, quicken = false) {
  if (!current.canCast) return null
  if (!quicken) return current.castMax
  return current.speed && !current.focusNeedsAction ? current.fastCastMax : null
}

function canPaySorcery(state: PlayState, sheet: Character, current: ReturnType<typeof playResources>, mana: number, payment: SorceryPayment) {
  if (sheet.heroClass?.id !== 'sorcerer' || current.hp === null || current.mana === null
    || payment.empower && (sheet.level < 10 || state.fatigue === 5)) return false
  const limit = sorceryCastLimit(current, payment.quicken)
  return limit !== null && between(mana, 0, Math.min(current.mana, limit))
    && between(payment.hp, 0, Math.min(current.hp, limit - mana))
}

function paySorcery(state: PlayState, current: ReturnType<typeof playResources>, mana: number, payment: SorceryPayment): PlayState {
  const previous = state.sorcery ?? initialSorcery
  const fatigue = state.fatigue + Number(!!payment.empower)
  const powers: Sorcery['powers'] = payment.empower ? [...previous.powers, 4] : previous.powers
  const after = fatigue === 5 && state.fatigue < 5 ? 0 : current.hp! - payment.hp
  const lethal = after === 0 && (payment.hp > 0 || fatigue > state.fatigue && fatigue === 5)
  const sorcery = {
    ...previous, spentHp: previous.spentHp + payment.hp, powers,
    doomed: previous.doomed || lethal && powers.length > 0,
    exhaustedMax: fatigue === 5 ? state.fatigue < 5 ? 0 : previous.exhaustedMax : undefined,
  }
  const paid = { ...state, hp: after, mana: current.mana! - mana, fatigue, sorcery }
  return lethal && powers.length === 0
    ? endMagic({ ...paid, sorcery: { ...initialSorcery, vaporized: true }, plotArmorPending: false })
    : paid
}

export function reconcilePlay(state: PlayState, sheet: Character): PlayState {
  if (sheet.ancestry?.id !== 'elf') state = clearAttunement(state)
  const { hp, mana, focuses, classImmune, beast, moxie, preparations, potionFocus } = playResources(state, sheet)
  if (!potionFocus) state = endPotionFocus(state)
  const attunedUsed = usedAttunement(state)
  return {
    ...focusedState(state, focuses.map(({ id }) => id)),
    ...((state.rage || state.barbarianHurt) && sheet.heroClass?.id !== 'barbarian' && { rage: undefined, barbarianHurt: undefined }),
    ...(state.momentum && sheet.heroClass?.id !== 'fighter' && { momentum: undefined }),
    ...(state.gunslinger && sheet.heroClass?.id !== 'gunslinger' && { gunslinger: undefined }),
    ...(state.turnCasts && !hasTwinnedSpell(sheet) && { turnCasts: undefined }),
    ...(state.sacrificeUsed && !sheet.countPerk('selfless') && { sacrificeUsed: undefined }),
    ...(state.moxie && !moxie && { moxie: undefined, deathCause: hp === 0 ? state.moxie.cause : undefined }),
    ...(state.paragonUsed && sheet.heroClass?.id !== 'revelator' && { paragonUsed: undefined }),
    ...(state.preparedSpells && { preparedSpells: keepPreparations(state.preparedSpells, (entry) => preparations.includes(entry)) }),
    ...(state.wizard && sheet.heroClass?.id !== 'wizard' && { wizard: undefined, attunedUsed: attunedUsed || undefined }),
    ...(!beast && state.beastForm && { beastForm: undefined }),
    ...applicableStatuses(state, classImmune),
    hp: state.hp === undefined || hp === null ? state.hp : hp,
    mana: state.mana === undefined || mana === null ? state.mana : mana,
  }
}

function canUseLife(sheet: Character, current: ReturnType<typeof playResources>) {
  return current.canCast && sheet.spells.some(({ entry }) => entry.id === 'life')
}

export function healingPreview(state: PlayState, sheet: Character, action: HealingAction, current = playResources(state, sheet)) {
  const { hp, maxHp, mana, conditions, castMax } = current
  const { target, source, overflow, bonus, cure } = action
  const healing = state.healing
  const clericLevel = sheet.heroClass?.id === 'luminary' ? sheet.level : 0
  if (current.dead || conditions.has('incapacitated') || target.type !== 'self' && target.type !== 'other') return
  if (target.type === 'other' && (!natural(target.missing) || typeof target.sickened !== 'boolean')) return
  if (target.type === 'self' && (hp === null || maxHp === null)) return

  const missing = target.type === 'self' ? maxHp! - hp! : target.missing
  const sickened = target.type === 'self' ? conditions.has('sickened') : target.sickened
  let base: number
  let paid = 0
  let life = healing?.life
  if (source.type === 'table') {
    if (clericLevel < 2 || !natural(source.amount) || source.amount === 0) return
    base = source.amount
  } else {
    if (source.type === 'life') {
      if (life || !canUseLife(sheet, current) || mana === null || castMax === null
        || !between(source.mana, 1, Math.min(mana, castMax))
        || !between(source.healingMana, 1, source.mana)
        || !isLifeRoll(source.roll, source.healingMana, sheet.countPerk('assured-healer') > 0, clericLevel > 0)) return
      paid = source.mana
      life = { roll: { ...source.roll }, selfApplied: false }
    } else if (source.type !== 'same-life' || !life || !sheet.spells.some(({ entry }) => entry.id === 'life')
      || target.type === 'self' && life.selfApplied) return
    const { total, dice } = life.roll
    base = Math.max(0, total - (sickened ? 2 * dice : 0))
    if (target.type === 'self') life = { ...life, selfApplied: true }
  }

  if (bonus && (!base || clericLevel < 2 || healing?.bonusUsed)) return
  const added = bonus ? Math.floor(clericLevel / 2) : 0
  const total = Math.min(Number.MAX_SAFE_INTEGER, base + added)
  const restored = Math.min(total, missing)
  if (!Array.isArray(cure) || cure.length > cureLimit(clericLevel) || new Set(cure).size !== cure.length
    || cure.length && !restored || cure.some((id) => !isCurableCondition(id)
      || target.type === 'self' && !conditions.has(id))) return

  const excess = total - restored
  if (overflow !== undefined && (clericLevel < 2 || !excess || healing?.overflowUsed
    || overflow !== 'self' && overflow !== 'other' || overflow === 'self' && (target.type === 'self' || hp === null || maxHp === hp))) return
  const redirected = overflow === 'self' ? Math.min(maxHp! - hp!, excess) : overflow === 'other' ? excess : 0
  return { base, total, restored, excess, redirected, paid, life }
}

export function lifeRevivalPreview(state: PlayState, sheet: Character, action: LifeRevivalAction, current = playResources(state, sheet)) {
  const clericLevel = sheet.heroClass?.id === 'luminary' ? sheet.level : 0
  if (!canUseLife(sheet, current) || current.mana === null || current.castMax === null || state.healing?.revived?.pending
    || !between(action.mana, 0, Math.min(current.mana, current.castMax)) || !between(action.fatigue, 0, 5)
    || action.diedFromDamage !== true || (action.age !== 'last-turn' && (action.age !== 'within-hour' || clericLevel < 6))) return
  if (action.focus && (current.focusNeedsAction && !action.usesAction
    || current.focusLimit > 1 && current.focusUsed >= current.focusLimit && !current.focuses.some(({ id }) => id === 'life'))) return
  return lifeReturn(action.fatigue, clericLevel >= 10, !!action.focus)
}

export function canReceiveLife(state: PlayState, current: ReturnType<typeof playResources>) {
  return current.dead && current.hp === 0 && !state.sorcery?.vaporized && state.deathCause !== 'fatigue'
    && !state.plotArmorPending && !state.forcePending
}

export function incomingLife(state: PlayState, sheet: Character, action: ReceiveLifeAction, current = playResources(state, sheet)) {
  if (!canReceiveLife(state, current) || action.confirmed !== true || typeof action.lifeGiver !== 'boolean') return
  const revived = lifeReturn(state.fatigue, action.lifeGiver, false)
  return playResources({ ...state, fatigue: revived.fatigue }, sheet).maxHp ? revived : { ...revived, hp: 0 }
}

export function applyPlayAction(state: PlayState, sheet: Character, action: PlayAction, rulings: Decisions['rulings'] = {}): PlayState {
  let next = reducePlayAction(state, sheet, action, rulings)
  if (next !== state && (action.type === 'gunslinger-shot' && (action.attemptHarm || action.outcome === 'kill') || action.type === 'guardian-angel' ||
    action.type === 'paragon-hit' || action.type === 'barbarian-rage' && action.trigger === 'attack' ||
    action.type === 'waylay' && action.trigger === 'kill' || action.type === 'cast-spell' && (action.attemptHarm || action.harvest?.length))) {
    next = revealFromPotion(next)
  }
  return next.moxie && (next.hp ?? 0) > 0 ? { ...next, moxie: undefined, plotArmorPending: false } : next
}

export function applyCharacterPlay(state: Decisions, action: PlayAction): Decisions {
  const sheet = deriveCharacter(state)
  const previous = state.play ?? initialPlay
  const play = applyPlayAction(previous, sheet, action, state.rulings)
  if (play === previous) return state
  const updated = { ...state, play }
  return play.utilityPotions?.gaseous && !previous.utilityPotions?.gaseous ? dropEquippedItems(updated, sheet.gear) : updated
}

function revealFromPotion(state: PlayState): PlayState {
  if (!state.effects?.some(potionInvisibility)) return state
  const effects = state.effects.filter((effect) => !potionInvisibility(effect))
  return { ...state, effects: effects.length ? effects : undefined }
}

function reducePlayAction(state: PlayState, sheet: Character, action: PlayAction, rulings: Decisions['rulings']): PlayState {
  const current = playResources(state, sheet)
  const { hp, maxHp, mana, luck, dead } = current
  if ('amount' in action && (!natural(action.amount) || action.amount === 0)) return state

  switch (action.type) {
    case 'attempt-harm':
      return current.canAttack ? revealFromPotion(state) : state
    case 'damage': {
      if (hp === null || dead) return state
      if (!validMoxieRoll(moxieDamageDie(current, action.amount), action.moxieRoll)) return state
      const after = Math.max(0, hp - action.amount)
      const delayed = after === 0 && action.fromAbility && state.sorcery && state.sorcery.powers.length > 0
      const fatal = after === 0 && !delayed
      const sorcery = delayed ? { ...state.sorcery!, doomed: true } : fatal ? endedSorcery(state.sorcery) : state.sorcery
      let damaged: PlayState = { ...state, hp: after, sorcery, plotArmorPending: false,
        effects: remainingUnconsciousEffects(state.effects, 'damage') }
      if (fatal) {
        if (current.moxie) damaged = countDownMoxie(damaged, sheet, current.moxie, action.moxieRoll!)
        else {
          const moxie = startMoxie(sheet, 'damage')
          if (!moxie) return fall(damaged, sheet, 'damage')
          damaged.moxie = moxie
          damaged.plotArmorPending = state.plotArmor === true && (luck ?? 0) > 0
        }
      }
      if (sheet.heroClass?.id === 'barbarian') {
        if (state.rage) damaged.rage = { ...state.rage, exerted: true }
        else damaged.barbarianHurt = true
      }
      return action.amount >= 5 ? loseFocus(damaged) : damaged
    }
    case 'receive-damage': {
      const result = incomingDamagePreview(state, sheet, action, current)
      if (!result || !validMoxieRoll(moxieDamageDie(current, action.target === 'close-ally' ? 0 : result.damage), action.moxieRoll)) return state
      const { shootingIrons } = action
      let next = shootingIrons?.ammo ? useCarriedSupply(state, sheet, shootingIrons.ammo) : state
      if (!next) return state
      if (shootingIrons) next = { ...next, gunslinger: { ...afterRangedShot(next.gunslinger, shootingIrons.outcome, sheet.level), ironsUsed: true } }
      if (shootingIrons?.criticalLuck && luck !== null) next = { ...next, luck: gainLuck(luck, 1) }
      if (action.weaponDefense?.outcome === 'critical' && luck !== null) {
        const gained = Number(!!result.defenseLuck) + Number(recoveryOptions(state, sheet, current).rogue)
        if (gained) next = { ...next, luck: gainLuck(next.luck ?? luck, gained) }
      }
      if (result.momentum && !next.momentum) next = { ...next, momentum: true }
      return result.damage && action.target !== 'close-ally'
        ? applyPlayAction(next, sheet, { type: 'damage', amount: result.damage, fromAbility: action.fromAbility, moxieRoll: action.moxieRoll }) : next
    }
    case 'receive-alchemical': {
      const preview = alchemicalExposurePreview(state, sheet, action, current)
      if (!preview || !validMoxieRoll(moxieDamageDie(current, preview.result?.damage ?? 0), action.hit?.moxieRoll)) return state
      const hit = preview.damage ? applyPlayAction(state, sheet, preview.damage) : state
      if (preview.result?.damage && hit === state) return state
      if (playResources(hit, sheet).dead) return hit
      const effect = preview.effect ? { ...hit, effects: replaceConditionEffect(hit.effects, preview.effect) } : hit
      const timed = preview.timed
      return timed ? { ...effect, alchemicalExposures: { ...effect.alchemicalExposures,
        [timed.item]: Math.max(effect.alchemicalExposures?.[timed.item] ?? 0, timed.turns),
      } } : effect
    }
    case 'end-alchemical-exposure': {
      if (!isTimedExposure(action.item) || !state.alchemicalExposures?.[action.item]) return state
      const { [action.item]: _, ...remaining } = state.alchemicalExposures
      return { ...state, alchemicalExposures: Object.keys(remaining).length ? remaining : undefined }
    }
    case 'sacrifice-damage':
      return canSacrifice(state, sheet, current) && validMoxieRoll(moxieDamageDie(current, action.amount), action.moxieRoll)
        ? applyPlayAction({ ...state, sacrificeUsed: true }, sheet, { type: 'damage', amount: action.amount, fromAbility: true, moxieRoll: action.moxieRoll }) : state
    case 'fighter-save':
      return sheet.heroClass?.id === 'fighter' && !dead && !current.conditions.has('incapacitated') && !state.momentum ? { ...state, momentum: true } : state
    case 'use-momentum':
      return sheet.heroClass?.id === 'fighter' && !dead && !current.conditions.has('incapacitated') && state.momentum ? { ...state, momentum: undefined } : state
    case 'end-combat-turn': {
      const ended = finishOwnTurn(state)
      if (sheet.heroClass?.id === 'fighter' && ended.momentum) return { ...ended, momentum: undefined }
      if (sheet.heroClass?.id === 'gunslinger' && ended.gunslinger) return { ...ended, gunslinger: endGunslingerTurn(ended.gunslinger) }
      if (sheet.heroClass?.id === 'barbarian' && (state.rage || state.barbarianHurt)) {
        return { ...ended, rage: state.rage?.exerted ? { ...state.rage, exerted: false } : undefined, barbarianHurt: undefined }
      }
      return ended
    }
    case 'gunslinger-shot': {
      if (sheet.heroClass?.id !== 'gunslinger' || !current.canAttack || current.beast
        || action.outcome !== 'hit' && action.outcome !== 'miss' && action.outcome !== 'kill' || action.outcome === 'miss' && action.criticalLuck
        || action.attemptHarm !== undefined && action.attemptHarm !== true
        || !rangedShotWeapon(sheet, action)) return state
      const next = action.ammo ? useCarriedSupply(state, sheet, action.ammo) : state
      return next ? { ...next, gunslinger: { ...afterRangedShot(next.gunslinger, action.outcome, sheet.level), gritUsed: true },
        luck: action.criticalLuck && luck !== null ? gainLuck(luck, 1) : next.luck } : state
    }
    case 'gunslinger-kill':
      return sheet.heroClass?.id === 'gunslinger' && sheet.level >= 10 && !dead && state.gunslinger?.deadeye !== 3
        ? { ...state, gunslinger: { ...state.gunslinger, deadeye: 3 } } : state
    case 'gunslinger-grit': {
      const cost = gritCost(sheet.level)
      const gunslinger = state.gunslinger ?? initialGunslinger
      if (sheet.heroClass?.id !== 'gunslinger' || cost === undefined || gunslinger.gritUsed || gunslinger.deadeye < cost || dead
        || current.conditions.has('incapacitated') || !gritConditions.includes(action.id) || !recordedCondition(state, action.id)) return state
      return { ...removeRecordedCondition(state, action.id), gunslinger: { ...gunslinger, deadeye: gunslinger.deadeye - cost, gritUsed: true } }
    }
    case 'barbarian-rage': {
      if (sheet.heroClass?.id !== 'barbarian' || dead || (action.trigger === 'attack'
        ? !current.canAttack : action.trigger !== 'damage' || !state.barbarianHurt)) return state
      const rage = state.rage ? { ...state.rage, exerted: true } : { remaining: roundsPer.minute, exerted: true }
      return loseFocus({ ...state, rage, barbarianHurt: undefined })
    }
    case 'end-barbarian-turn': {
      if (sheet.heroClass?.id !== 'barbarian' || !state.rage && !state.barbarianHurt) return state
      return applyPlayAction(state, sheet, { type: 'end-combat-turn' })
    }
    case 'heal':
      if (hp === null || maxHp === null || dead || hp === maxHp) return state
      return { ...state, hp: Math.min(maxHp, hp + action.amount) }
    case 'revive':
      if (!dead || state.plotArmorPending || state.forcePending || maxHp === null || maxHp === 0) return state
      return { ...state, hp: Math.min(maxHp, action.amount), plotArmorPending: false, deathCause: undefined }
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
      if (after !== 5) return { ...state, fatigue: after }
      if (action.fromAbility && state.sorcery && state.sorcery.powers.length > 0) {
        return { ...state, hp: 0, fatigue: after, sorcery: { ...state.sorcery, doomed: true, exhaustedMax: 0 }, plotArmorPending: false }
      }
      const moxie = current.moxie ?? startMoxie(sheet, 'fatigue')
      if (moxie) return { ...state, hp: 0, fatigue: after, moxie, plotArmorPending: false }
      return fall({ ...state, fatigue: after, hp: 0, sorcery: endedSorcery(state.sorcery) }, sheet, 'fatigue')
    }
    case 'rest': {
      const options = recoveryOptions(state, sheet, current)
      if (hp === null || sheet.hp === null || !options.canRest) return state
      const afterFood = action.carriedRation ? useCarriedSupply(state, sheet, 'rations') : state
      if (!afterFood) return state
      const rested = advanceDowntime(afterFood, sheet, current, roundsPer.shift)
      return {
        ...rested, hp: sheet.hp, mana: sheet.mana ?? undefined, sorcery: undefined, recallUsed: undefined,
        effects: remainingUnconsciousEffects(rested.effects, 'rest'),
        travelShifts: undefined,
        manaPotionUsed: mana !== null && sheet.mana !== null && mana < sheet.mana ? undefined : state.manaPotionUsed,
        luck: gainLuck(sheet.luck, Number(sheet.ancestry?.id === 'halfling') + options.restLuck),
        fatigue: hp === sheet.hp ? Math.max(0, state.fatigue - 1) : state.fatigue,
      }
    }
    case 'breather': {
      const options = recoveryOptions(state, sheet, current)
      if (dead || options.breatherBlock) return state
      const food = action.food && options.breatherFood
      const stamina = action.stamina === true && options.stamina
      if (!food && !stamina && !state.utilityPotions && !state.resistanceEffects && state.beastForm?.duration !== 'potion'
        && state.breath === undefined && !state.effects?.some(timedPassiveEffect)
        && (!options.breatherLuck || luck === null)) return state
      if (action.carriedRation && !food) return state
      const afterFood = action.carriedRation ? useCarriedSupply(state, sheet, 'rations') : state
      if (!afterFood) return state
      return advanceDowntime({
        ...afterFood, hp: food ? Math.min(maxHp!, hp! + sheet.attributes.might!) : state.hp,
        luck: options.breatherLuck ? gainLuck(luck, 1) : state.luck,
        fatigue: state.fatigue - Number(stamina), breatherUsed: state.breatherUsed || food, staminaUsed: stamina || state.staminaUsed,
      }, sheet, current, roundsPer.scene)
    }
    case 'next-shift': {
      if (downtimeBlock(state, current, roundsPer.shift)) return state
      const { activity } = action
      if (activity !== undefined && activity !== 'study' && activity !== 'craft' && activity !== 'travel') return state
      if (activity === 'study' && (dead || current.conditions.has('incapacitated')) || activity === 'travel' && dead) return state
      const next = advanceDowntime(state, sheet, current, roundsPer.shift)
      if (activity === 'study') {
        const studyDice = addStudy(next.studyDice, 1 + sheet.countPerk('bookworm'))
        return studyDice ? { ...next, studyDice } : state
      }
      const paid = !dead && luck !== null && (activity === 'travel' || activity === 'craft')
        && recoveryOptions(state, sheet, current).merchant ? { ...next, luck: gainLuck(luck, 1) } : next
      if (activity !== 'travel') return paid
      const count = state.travelShifts ?? 0
      if (count === Number.MAX_SAFE_INTEGER) return state
      const traveled = { ...paid, travelShifts: count + 1 }
      return count >= travelShiftsBeforeFatigue ? applyPlayAction(traveled, sheet, { type: 'fatigue', delta: 1 }) : traveled
    }
    case 'temperature-save': {
      if (dead || hp === null || !temperatures.includes(action.temperature) || action.outcome !== 'failed'
        || current.temperature[action.temperature]) return state
      return applyPlayAction(state, sheet, { type: 'fatigue', delta: 1 })
    }
    case 'next-day': {
      if (current.moxie) return state
      const marked = markDay(resetShiftUses(state, sheet))
      const rounds = state.rounds ?? 0
      return rounds === (state.dayStartedAt ?? 0) ? marked : { ...marked, dayStartedAt: rounds }
    }
    case 'study-check': {
      if (dead || current.conditions.has('incapacitated') || !natural(action.total)) return state
      const diplomat = action.skill === 'leadership' && sheet.countPerk('diplomat') > 0 && !state.diplomatUsed
      const margin = action.skill === 'craft' && sheet.heroClass?.id === 'alchemist' ? eurekaMargin(sheet.level) : diplomat ? 10 : null
      const difficulty = sheet.skillList.find(({ id }) => id === action.skill)?.difficulty
      if (margin === null || difficulty === null || difficulty === undefined || action.total - difficulty < margin) return state
      const studyDice = addStudy(state.studyDice, 1)
      return studyDice ? { ...state, studyDice, diplomatUsed: diplomat || state.diplomatUsed } : state
    }
    case 'spend-study': {
      if (dead) return state
      const studyDice = spendStudy(state.studyDice)
      return studyDice ? { ...state, studyDice } : state
    }
    case 'give-study':
    case 'receive-study': {
      if (dead || !between(action.shifts, 1, 4)) return state
      const giving = action.type === 'give-study'
      if (giving && (!sheet.countPerk('sage') || current.conditions.has('incapacitated'))) return state
      const studyDice = giving ? spendStudy(state.studyDice, action.shifts) : addStudy(state.studyDice, 1, action.shifts)
      return studyDice ? { ...state, studyDice } : state
    }
    case 'rally':
      return !dead && !current.conditions.has('incapacitated') && !state.rallyUsed && sheet.countPerk('rally')
        ? { ...state, rallyUsed: true } : state
    case 'guardian-angel': {
      const attack = guardianAttackPreview(state, sheet, action, current)
      if (!attack || luck === null) return state
      const next = action.ammo ? useCarriedSupply(state, sheet, action.ammo) : state
      if (!next) return state
      const recovered = action.critical ? Number(action.critical === 'luck') + Number(recoveryOptions(state, sheet, current).rogue) : 0
      const gunslinger = sheet.heroClass?.id === 'gunslinger'
      return {
        ...next, guardianUsed: true, luck: gainLuck(luck - 1, recovered),
        ...(next.momentum && { momentum: undefined }),
        ...(next.rage && { rage: { ...next.rage, exerted: true } }),
        ...(gunslinger && attack.ranged && { gunslinger: afterRangedShot(next.gunslinger, action.outcome, sheet.level) }),
        ...(gunslinger && !attack.ranged && action.outcome === 'kill' && sheet.level >= 10 && {
          gunslinger: { ...next.gunslinger, deadeye: 3 },
        }),
      }
    }
    case 'receive-rally': {
      if (dead || luck === null) return state
      if (action.condition !== undefined && (!rallyConditions.includes(action.condition) || !recordedCondition(state, action.condition))) return state
      const cured = action.condition ? removeRecordedCondition(state, action.condition) : state
      return cured !== state || luck < Number.MAX_SAFE_INTEGER ? { ...cured, luck: gainLuck(luck, 1) } : state
    }
    case 'grim-harvest': {
      if (!sheet.countPerk('grim-harvest') || !spellById.has(action.spell)) return state
      const amount = grimHarvestHealing(action.defeats)
      return amount ? applyPlayAction(state, sheet, { type: 'heal', amount }) : state
    }
    case 'learn-wizard-spell': {
      if (sheet.heroClass?.id !== 'wizard' || dead || current.conditions.has('incapacitated') || !spellById.has(action.spell)
        || state.wizard?.learned?.includes(action.spell) || sheet.spells.some(({ entry }) => entry.id === action.spell)) return state
      const studyDice = spendStudy(state.studyDice)
      return studyDice ? { ...state, studyDice, wizard: { ...state.wizard, learned: [...state.wizard?.learned ?? [], action.spell] } } : state
    }
    case 'cast-spell': {
      const result = spellCastPreview(state, sheet, action, current)
      if (!result) return state
      const paid = action.sorcery ? paySorcery(state, current, result.mana, action.sorcery)
        : { ...state, mana: mana === null ? state.mana : mana - result.mana }
      const willFocus = action.focus && !paid.sorcery?.vaporized
      const wardBase = willFocus ? keepWardEntries(paid.wards, ({ focus }) => focus !== action.spell) : paid.wards
      const wards = action.ward ? startWard(wardBase, action.ward, willFocus ? action.spell : undefined, result.basicWard) : wardBase
      const luckGained = action.outcome === 'critical' ? Number(action.critical === 'luck') + Number(recoveryOptions(state, sheet, current).rogue) : 0
      const restored = result.harvest ? applyPlayAction(paid, sheet, { type: 'heal', amount: result.harvest }) : paid
      const cast: PlayState = { ...trackCast(restored, sheet, action.spell), studyDice: result.studyDice, attunedUsed: action.attuned || state.attunedUsed,
        luck: luckGained ? gainLuck(luck, luckGained) : paid.luck, preparedSpells: result.preparedSpells, wards,
        ...(result.paragon && { paragonUsed: true }),
        mana: paid.mana === undefined ? undefined : paid.mana + result.refund - (willFocus ? result.wardFocusMana : 0) }
      if (paid.sorcery?.vaporized) return endMagic(cast)
      if (result.preparationFocus) {
        const prepared = endPotionFocus(cast)
        return current.focusLimit === 1 ? focusedState(prepared, []) : prepared
      }
      if (!willFocus) return cast
      const active = current.focuses.map(({ id }) => id).filter((id) => id !== action.spell)
      const preparedFocus = state.focusFromPreparation?.filter((id) => id !== action.spell) ?? []
      if (action.phase === 'trigger') preparedFocus.push(action.spell)
      if (preparedFocus.length || state.focusFromPreparation) cast.focusFromPreparation = preparedFocus
      if (sheet.heroClass?.id === 'wizard') {
        const others = state.wizard?.focused?.filter(({ spell }) => spell !== action.spell) ?? []
        const extra = action.extra === 'sleep' && result.sleep?.affected === false ? undefined : action.extra
        const focused = extra || !result.known ? [...others,
          { spell: action.spell, extra, ...(!result.known && { unknown: true }),
            ...(extra && action.spell === 'sleep' && result.sleep?.affected === false && { primaryInactive: true as const }),
          }] : others
        cast.wizard = { ...state.wizard, focused }
      }
      const spells = current.focusLimit === 1 ? [action.spell] : [...active, action.spell]
      return beginSpellFocus(cast, spells, current.focusLimit)
    }
    case 'remove-preparation': {
      const preparedSpells = removePreparation(state.preparedSpells, action.id)
      return preparedSpells === state.preparedSpells ? state : { ...state, preparedSpells }
    }
    case 'paragon-hit':
      return paragonDamage(state, sheet, action.id, current) ? { ...state, paragonUsed: true } : state
    case 'ward-reaction': {
      const damage = wardReactionPreview(state, sheet, action, current)
      if (damage === undefined || mana === null || !validMoxieRoll(moxieDamageDie(current, action.target === 'self' ? damage : 0), action.moxieRoll)) return state
      const refund = spellManaRefund(sheet.countPerk('quality-assurance') > 0, action.mana, action.outcome === 'failed')
      const paid = { ...state, mana: mana - action.mana + refund }
      return action.target === 'self' ? applyPlayAction(paid, sheet, { type: 'damage', amount: damage, moxieRoll: action.moxieRoll }) : paid
    }
    case 'craft-alchemical': {
      if (!alchemyCraftReady(state, sheet, action, current)) return state
      const line = sheet.gear.lines.find(({ key }) => key === action.item)
      const supplies = receiveSupply(state.supplies, action.item, line?.quantity ?? 0, 1, true)
      if (!supplies) return state
      if (action.method === 'prima-materia') {
        const studyDice = spendStudy(state.studyDice)
        return studyDice ? { ...state, studyDice, supplies } : state
      }
      if (action.materials === 'provided') return { ...state, supplies }
      const materialSpent = spendMaterials(sheet, state.alchemy?.materialSpent, formulaMaterialCost)
      return materialSpent ? { ...state, supplies, alchemy: { ...state.alchemy, materialSpent } } : state
    }
    case 'make-mixture': {
      if (!canUseAlchemy(current) || sheet.heroClass?.id !== 'alchemist' || sheet.level < 6
        || !alchemicalItems.has(action.first) || !alchemicalItems.has(action.second)) return state
      const studyDice = spendStudy(state.studyDice)
      const id = state.alchemy?.nextMixture ?? 0
      if (!studyDice || id >= Number.MAX_SAFE_INTEGER) return state
      const first = sheet.gear.lines.find(({ key }) => key === action.first)
      const second = sheet.gear.lines.find(({ key }) => key === action.second)
      const pair = action.first === action.second
      let supplies = spendSupply(state.supplies, first, pair ? 2 : 1)
      if (supplies && !pair) supplies = spendSupply(supplies, second, 1)
      if (!supplies) return state
      const potency = alchemicalPotency(sheet.heroClass?.id, sheet.level)
      const alchemy: AlchemyPlay = {
        ...state.alchemy, nextMixture: id + 1,
        mixtures: [...state.alchemy?.mixtures ?? [], { id, items: [action.first, action.second], ...(potency && { potency }) }],
      }
      return { ...state, supplies, studyDice, alchemy }
    }
    case 'use-mixture': {
      if (!canUseAlchemy(current) || !state.alchemy?.mixtures?.some(({ id }) => id === action.id)) return state
      if (action.self === undefined && action.polymorph !== undefined) return state
      const recovery = action.self === undefined ? undefined : mixturePreview(state, sheet, action.id, action.self, current, action.polymorph)
      if (action.self !== undefined && !recovery) return state
      const mixtures = state.alchemy.mixtures.filter(({ id }) => id !== action.id)
      const used = { ...state, alchemy: { ...state.alchemy, mixtures: mixtures.length ? mixtures : undefined } }
      if (!recovery) return used
      const cured = recovery.antitoxin ? removeRecordedCondition(used, 'sickened') : used
      const applied = {
        ...cured,
        hp: recovery.healing && hp !== null ? hp + recovery.healing : state.hp,
        mana: recovery.mana && mana !== null ? mana + recovery.mana : state.mana,
        manaPotionUsed: recovery.mana > 0 || state.manaPotionUsed,
        regenerations: recovery.regeneration.length ? [...state.regenerations ?? [], ...recovery.regeneration] : state.regenerations,
        utilityPotions: recovery.utilityPotions,
        resistanceEffects: recovery.resistanceEffects,
        effects: recovery.potionStatuses.reduce(replaceConditionEffect, cured.effects),
      }
      const refreshed = recovery.appliedPotions.reduce<PlayState>((next, id) => {
        const potion = utilityPotionByItem(id)
        return potion ? refreshControlDose(next, potion.family) : next
      }, applied)
      const transformed = action.polymorph ? beginPolymorphPotion(refreshed, action.polymorph) : refreshed
      return action.polymorph || recovery.potionStatuses.some(({ id }) => id === 'berserk') ? reconcilePlay(transformed, sheet) : transformed
    }
    case 'critical': {
      if (dead || luck === null) return state
      const delta = Number(action.gainLuck) + Number(recoveryOptions(state, sheet, current).rogue)
      return delta === 0 ? state : { ...state, luck: gainLuck(luck, delta) }
    }
    case 'overtuned':
      return !dead && luck !== null && sheet.heroClass?.id === 'bard' && overtunedLuck(sheet.level, action.before, action.bonus)
        ? { ...state, luck: gainLuck(luck, 1) } : state
    case 'waylay':
      return !dead && luck && sheet.heroClass?.id === 'rogue' && sheet.level >= 10 && !current.conditions.has('incapacitated')
        && (action.trigger === 'kill' || action.trigger === 'evasive') ? { ...state, luck: luck - 1 } : state
    case 'apply-healing': {
      const result = healingPreview(state, sheet, action, current)
      if (!result) return state
      const cured = action.target.type === 'self' ? action.cure.reduce(removeRecordedCondition, state) : state
      return {
        ...(action.source.type === 'life' ? trackCast(cured, sheet, 'life') : cured),
        hp: action.target.type === 'self' ? hp! + result.restored : action.overflow === 'self' ? hp! + result.redirected : state.hp,
        mana: result.paid ? mana! - result.paid : state.mana,
        healing: {
          ...state.healing, life: result.life,
          bonusUsed: action.bonus || state.healing?.bonusUsed, overflowUsed: !!action.overflow || state.healing?.overflowUsed,
        },
      }
    }
    case 'next-healing-action': {
      const healing = nextHealingAction(state.healing)
      return healing === state.healing ? state : { ...state, healing }
    }
    case 'next-other-turn': {
      const advanced = finishTrackedTurn(state)
      const healing = nextHealingTurn(advanced.healing, false)
      return healing === advanced.healing ? advanced : { ...advanced, healing }
    }
    case 'revive-with-life': {
      const revived = lifeRevivalPreview(state, sheet, action, current)
      if (!revived) return state
      const cast = { ...trackCast(state, sheet, 'life'), mana: mana! - action.mana, healing: { ...state.healing, revived } }
      if (!revived.pending || current.focuses.some(({ id }) => id === 'life')) return cast
      const spells = current.focusLimit === 1 ? ['life'] : [...current.focuses.map(({ id }) => id), 'life']
      return beginSpellFocus(cast, spells, current.focusLimit)
    }
    case 'receive-life': {
      const revived = incomingLife(state, sheet, action, current)
      if (!revived || revived.hp === 0 && revived.fatigue === state.fatigue) return state
      return { ...state, hp: revived.hp, fatigue: revived.fatigue, deathCause: revived.hp ? undefined : state.deathCause }
    }
    case 'druid-form': {
      if (sheet.heroClass?.id !== 'druid' || !current.canCast || !sheet.spells.some(({ entry }) => entry.id === 'polymorph')
        || !isFormDuration(action.duration) || action.duration === 'continual' && sheet.level < 6
        || action.duration === 'focus' && current.focusNeedsAction && !action.usesAction
        || !eligibleBeast(action.beast, sheet.level) || mana === null
        || !between(action.mana, 0, Math.min(mana, current.castMax ?? 0))) return state
      const cast = { ...state, mana: mana - action.mana, beastForm: { beast: action.beast, duration: action.duration } }
      const previousFocus = current.focuses.map(({ id }) => id)
      const focuses = action.duration === 'focus' ? ['polymorph']
        : state.beastForm?.duration === 'focus' ? previousFocus.filter((id) => id !== 'polymorph') : previousFocus
      return reconcilePlay(action.duration === 'focus' ? beginSpellFocus(cast, focuses, current.focusLimit) : focusedState(cast, focuses), sheet)
    }
    case 'druid-force': {
      if (sheet.heroClass?.id !== 'druid' || sheet.level < 10 || !dead || state.forceUsed || !state.forcePending || !maxHp) return state
      const beast = eligibleBeast(action.beast, sheet.level)
      if (!beast) return state
      return reconcilePlay({
        ...state, hp: Math.min(maxHp, Number(beast.hp)), plotArmorPending: false, forcePending: undefined, forceUsed: true, deathCause: undefined,
        beastForm: { beast: beast.id, duration: 'continual' },
      }, sheet)
    }
    case 'end-form': {
      if (!state.beastForm || state.beastForm.duration === 'potion') return state
      const normal = { ...state, beastForm: undefined }
      return state.beastForm.duration === 'focus' ? focusedState(normal, current.focuses.map(({ id }) => id).filter((id) => id !== 'polymorph')) : normal
    }
    case 'lay-on-hands': {
      if (sheet.heroClass?.id !== 'revelator' || sheet.level < 2 || dead || !mana || current.conditions.has('incapacitated')
        || (action.target !== 'self' && action.target !== 'ally')) return state
      const { sides, modifier } = layingOnHands(sheet.level)
      if (!between(action.roll, 1, sides)) return state
      if (action.target === 'ally') return { ...state, mana: mana - 1 }
      if (hp === null || maxHp === null || hp === maxHp) return state
      const healed = Math.max(0, action.roll + modifier - (current.conditions.has('sickened') ? 2 : 0))
      return { ...state, hp: Math.min(maxHp, hp + healed), mana: mana - 1 }
    }
    case 'sorcery-cast': {
      return canPaySorcery(state, sheet, current, action.mana, action) ? paySorcery(state, current, action.mana, action) : state
    }
    case 'second-wind': {
      if (!recoveryOptions(state, sheet, current).secondWind || !natural(action.roll) || action.roll < 1 || action.roll > 6) return state
      const healing = Math.max(0, action.roll + sheet.attributes.might! - (current.conditions.has('sickened') ? 2 : 0))
      return { ...state, hp: Math.min(maxHp!, hp! + healing), secondWindUsed: true }
    }
    case 'medic': {
      if (!recoveryOptions(state, sheet, current).medic || !natural(action.healing) || hp === null || maxHp === null) return state
      if (action.remove !== undefined && action.remove !== 'blinded' && action.remove !== 'sickened') return state
      const healed = Math.min(maxHp, hp + action.healing)
      if (healed === hp && (!action.remove || !recordedCondition(state, action.remove))) return state
      const cured = action.remove ? removeRecordedCondition(state, action.remove) : state
      return { ...cured, hp: healed, medicUsed: healed > hp || state.medicUsed }
    }
    case 'mana-potion': {
      const { rank, roll } = action
      if (!recoveryOptions(state, sheet, current).manaPotion || !potionRanks.includes(rank) || !between(roll, rank, rank * 6)) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, potionSupply('mana', rank)) : state
      return afterDose ? { ...afterDose, mana: Math.min(sheet.mana!, mana! + roll + rank), manaPotionUsed: true } : state
    }
    case 'resistance-potion': {
      if (dead || !isResistanceElement(action.element) || current.conditions.has('incapacitated')) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, resistanceSupply(action.element)) : state
      return afterDose ? { ...afterDose, resistanceEffects: { ...afterDose.resistanceEffects, [action.element]: roundsPer.hour } } : state
    }
    case 'utility-potion': {
      if (dead || hp === null || !isUtilityPotion(action.potion)) return state
      const potion = action.potion
      if (potion.family === 'ice-skin' && !iceSkinFits(current.size)) return state
      const status = isStatusPotion(potion) ? potionStatus(potion, action.durationRoll) : undefined
      const utilityPotions = !isStatusPotion(potion) && action.durationRoll === undefined ? startUtilityPotion(state.utilityPotions, potion) : undefined
      if ((!status && !utilityPotions) || status && current.immune.includes(status.id)) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, utilityPotionItem(action.potion)) : state
      if (!afterDose) return state
      if (!status) return refreshControlDose({ ...afterDose, utilityPotions }, potion.family)
      const applied = { ...afterDose, effects: replaceConditionEffect(afterDose.effects, status) }
      return status.id === 'berserk' ? reconcilePlay(applied, sheet) : applied
    }
    case 'polymorph-potion': {
      if (dead || hp === null || !potionBeast(action.choice, sheet.level)) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, polymorphPotion) : state
      return afterDose ? reconcilePlay(beginPolymorphPotion(afterDose, action.choice), sheet) : state
    }
    case 'focus-esp':
      return state.utilityPotions?.esp && current.potionFocus?.family !== 'esp' && current.canFocus
        && (!current.focusNeedsAction || action.usesAction === true)
        ? { ...loseFocus(state), potionFocus: { family: 'esp' } } : state
    case 'control-potion-target': {
      const { target, visible, outcome } = action
      if (!isControlFocus(target) || visible !== true || !current.canFocus || current.focusNeedsAction && action.usesAction !== true
        || !state.utilityPotions?.[target.family] || state.controlAttempts?.includes(target.family)
        || !isControlOutcome(outcome)
        || outcome !== 'immune' && !current.saves.some(({ id, difficulty }) => id === 'will' && difficulty !== null)) return state
      const used = { ...state, controlAttempts: [...state.controlAttempts ?? [], target.family] }
      return outcome === 'passed' ? { ...loseFocus(used), potionFocus: target } : used
    }
    case 'end-potion-focus':
      return endPotionFocus(state)
    case 'dismiss-hostile':
      return state.lastHostile ? { ...state, lastHostile: undefined } : state
    case 'healing-potion': {
      const { rank, roll } = action
      if (hp === null || maxHp === null || dead || !potionRanks.includes(rank)) return state
      if (hp === maxHp && !action.cleric?.overflow) return state
      const potency = potionPotency(action.potency, sheet.heroClass?.id, sheet.level)
      if (potency === undefined) return state
      const healing = healingPotionHp(rank, roll, action.dice ?? rank, potency, current.conditions.has('sickened'))
      if (healing === undefined) return state
      const cleric: HealingAction | undefined = action.cleric && {
        ...action.cleric, type: 'apply-healing', source: { type: 'table', amount: healing }, target: { type: 'self' },
      }
      if (cleric && !healingPreview(state, sheet, cleric, current)) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, potionSupply('healing', rank)) : state
      if (!afterDose) return state
      if (cleric) return applyPlayAction(afterDose, sheet, cleric)
      return { ...afterDose, hp: Math.min(maxHp, hp + healing) }
    }
    case 'regeneration-potion': {
      if (hp === null || dead || !potionRanks.includes(action.rank)) return state
      const potency = potionPotency(action.potency, sheet.heroClass?.id, sheet.level)
      if (potency === undefined) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, potionSupply('regeneration', action.rank)) : state
      if (!afterDose) return state
      return { ...afterDose, regenerations: [...state.regenerations ?? [], startRegeneration(action.rank, potency)] }
    }
    case 'antitoxin': {
      if (dead || !recordedCondition(state, 'sickened')) return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, 'antitoxin') : state
      return afterDose ? removeRecordedCondition(afterDose, 'sickened') : state
    }
    case 'shake-awake':
      return !dead && current.asleep ? { ...state, effects: remainingUnconsciousEffects(state.effects, 'wake') } : state
    case 'smelling-salts': {
      if (dead || (action.target === 'self' ? !current.asleep : action.target !== 'ally' || current.conditions.has('incapacitated'))
        || action.carried !== undefined && typeof action.carried !== 'boolean') return state
      const afterDose = action.carried ? useCarriedSupply(state, sheet, smellingSalts) : state
      return afterDose && action.target === 'self'
        ? { ...afterDose, effects: remainingUnconsciousEffects(afterDose.effects, 'wake') } : afterDose ?? state
    }
    case 'receive-supply': {
      const line = sheet.gear.lines.find(({ key }) => key === action.id)
      const supplies = receiveSupply(state.supplies, action.id, line?.quantity ?? 0, action.quantity)
      return supplies ? { ...state, supplies } : state
    }
    case 'remember-item': {
      if (luck === null || luck < 1 || dead || current.conditions.has('incapacitated') || !sheet.countPerk('resourceful')) return state
      const item = rememberedItemPreview(sheet.gear, action.item, rulings, sheet.countPerk('knife-juggler') > 0)
      if ('error' in item) return state
      const supplies = rememberSupply(state.supplies, action.item, item.quantity)
      return supplies ? { ...state, supplies, luck: luck - 1 } : state
    }
    case 'spend-supply': {
      const line = sheet.gear.lines.find(({ key }) => key === action.id)
      if (!line || !consumableSupply(line.item) || carriesAmmoContainer(line, sheet.gear.lines)) return state
      const supplies = spendSupply(state.supplies, line, action.quantity)
      return supplies ? { ...state, supplies } : state
    }
    case 'allow-plot-armor': {
      const changed = { ...state, plotArmor: action.enabled, plotArmorPending: action.enabled && state.plotArmorPending }
      return !action.enabled && state.plotArmorPending && !state.forcePending && dead ? finishDeath(changed, sheet) : changed
    }
    case 'plot-armor': {
      if ((!dead && !current.moxie) || !state.plotArmor || !state.plotArmorPending || !luck || maxHp === null || maxHp === 0) return state
      const resolved = { ...state, hp: Math.min(maxHp, luck - 1), luck: luck - 1, plotArmorPending: false }
      if (resolved.hp > 0) return { ...resolved, forcePending: undefined, deathCause: undefined }
      return state.forcePending || current.moxie ? resolved : finishDeath(resolved, sheet)
    }
    case 'accept-death':
      return dead && (state.plotArmorPending || state.forcePending) ? finishDeath(state, sheet) : state
    case 'add-condition': {
      if (!trackedCondition(action.id) || current.immune.includes(action.id) || state.conditions.includes(action.id)) return state
      return reconcilePlay({ ...state, conditions: [...state.conditions, action.id] }, sheet)
    }
    case 'remove-condition':
      return state.conditions.includes(action.id) ? { ...state, conditions: state.conditions.filter((id) => id !== action.id) } : state
    case 'add-effect': {
      if (!isConditionEffect(action.effect) || current.immune.includes(action.effect.id)) return state
      const { id, source, duration, damage, damageType, detail, unconsciousCause, alchemicalSource, damagePotency } = action.effect
      const key = effectKey(action.effect)
      if (state.effects?.some((effect) => effectKey(effect) === key)) return state
      const effect = { id, source: source.trim(), duration: duration && { ...duration }, damage, damageType,
        detail: detail?.trim() || undefined, ...(unconsciousCause && { unconsciousCause }),
        ...(alchemicalSource && { alchemicalSource }), ...(damagePotency && { damagePotency }),
      }
      return reconcilePlay({ ...state, effects: [...state.effects ?? [], effect] }, sheet)
    }
    case 'remove-effect': {
      const effects = state.effects?.filter((effect) => effectKey(effect) !== action.key)
      return effects?.length === state.effects?.length ? state : { ...state, effects: effects?.length ? effects : undefined }
    }
    case 'hold-breath':
      return dead || state.breath !== undefined ? state : { ...state, breath: 0 }
    case 'breathe':
      if (state.breath === undefined && !recordedCondition(state, 'suffocating')) return state
      return { ...removeRecordedCondition(state, 'suffocating'), breath: undefined }
    case 'resolve-round': {
      const rounds = state.rounds ?? 0
      const { elapsed, suffocation, regeneration = [], overpower = [], wards = [] } = action
      if (dead || action.round !== rounds || !between(elapsed, 1, Number.MAX_SAFE_INTEGER - rounds)) return state
      const { suffocating, maxElapsed, regenerations, wardUpkeep, potionUpkeep } = roundRequirements(state, current)
      if (potionUpkeep ? action.potionFocus !== 'action' && action.potionFocus !== 'end' : action.potionFocus !== undefined) return state
      if (!validWardUpkeep(wardUpkeep, wards, !!current.focusNeedsAction)) return state
      const might = sheet.attributes.might
      if (elapsed > maxElapsed || (suffocating ? might === undefined || !between(suffocation, 1, 8) : suffocation !== undefined)) return state
      const recovering = regenerations.map((effect, index) => resolveRegeneration(effect, regeneration[index], current.conditions.has('sickened')))
      if (regeneration.length !== regenerations.length || !recovering.every((entry) => entry !== undefined)) return state
      const damage = roundStatusDamage(state, sheet, elapsed, action.effects, current)
      if (!damage) return state
      const { active, resolved, amounts } = damage
      const power = resolveOverpower(state.sorcery ?? initialSorcery, overpower, sheet.hp ?? 0, state.fatigue, current.conditions.has('sickened'))
      if (!power) return state
      const focused = action.potionFocus === 'end' ? endPotionFocus(state) : state
      let start: PlayState = { ...focused, healing: nextHealingTurn(focused.healing, true) }
      if (state.sorcery) {
        start = { ...start, sorcery: power.sorcery }
        if (power.sorcery.vaporized) start = endMagic({ ...start, hp: 0, plotArmorPending: false })
        else if (hp !== null && overpower.length) {
          const max = playResources(start, sheet).maxHp ?? 0
          start = { ...start, hp: Math.min(max, hp + power.healing) }
        }
      }
      const { next: afterDamage } = resolveRoundDamage(start, sheet, amounts, action.moxie)
      if (!afterDamage) return state
      const afterFatigue = suffocation !== undefined && might !== undefined && suffocation >= might
        ? applyPlayAction(afterDamage, sheet, { type: 'fatigue', delta: 1 }) : afterDamage
      const healed = recovering.reduce((next, entry) => applyPlayAction(next, sheet, { type: 'heal', amount: entry.healing }), afterFatigue)
      const remainingDice = recovering.flatMap(({ effect }) => effect ?? [])
      const effectKeysAfterDamage = new Set(healed.effects?.map(effectKey))
      const remainingEffects = resolved.remaining.filter((effect) => effectKeysAfterDamage.has(effectKey(effect)))
      return advanceTime({
        ...advanceWards(healed, sheet, wards),
        conditions: active.conditions,
        effects: remainingEffects.length ? remainingEffects : undefined,
        regenerations: remainingDice.length ? remainingDice : undefined,
      }, sheet, current, elapsed)
    }
    case 'focus': {
      if (!action.spell) return current.focusUsed || state.focus || state.focuses?.length || state.potionFocus ? loseFocus(state) : state
      if (!current.canFocus || current.gaseous || current.focusNeedsAction && !action.usesAction
        || !sheet.spells.some(({ entry }) => entry.id === action.spell)) return state
      const spells = current.focuses.map(({ id }) => id)
      if (spells.includes(action.spell)) return state
      return current.focusLimit === 1 || current.focusUsed < current.focusLimit
        ? beginSpellFocus(state, current.focusLimit === 1 ? [action.spell] : [...spells, action.spell], current.focusLimit) : state
    }
    case 'release-focus': {
      if (!current.focuses.some(({ id }) => id === action.spell)) return state
      return focusedState(state, current.focuses.map(({ id }) => id).filter((id) => id !== action.spell))
    }
    case 'maintain-focus': {
      if (!current.focuses.some(({ id }) => id === action.spell) || current.focusNeedsAction && !action.usesAction) return state
      if (current.wards.some(({ focus }) => focus === action.spell)) return state
      if (action.spell === 'polymorph' && current.beast && state.beastForm?.duration === 'focus') return state
      const paid = mana === null || mana === 0 ? state : { ...state, mana: mana - 1 }
      if (paid !== state && action.outcome !== 'failed') return paid
      return focusedState(paid, current.focuses.map(({ id }) => id).filter((id) => id !== action.spell))
    }
  }
}
