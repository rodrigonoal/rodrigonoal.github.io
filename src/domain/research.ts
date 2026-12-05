import { perkById, perkRequirements, spellById } from './abilities'
import type { PerkSlot } from './abilities'
import { deriveCharacter } from './character'
import type { Character } from './character'
import type { Decisions, Issue, PerkDecision } from './choices'
import { roundsPer } from './condition-effects'
import { featureKey, isPerkLocation, sameFeatureValue } from './feature-revision'
import type { FeatureLocation, FeatureRevision, FeatureValue, ResearchMethod } from './feature-revision'
import { applyPlayAction, downtimeBlock, initialPlay, playResources, reconcilePlay } from './play'
import { initialProgress } from './progress'
import type { LevelChoices } from './progress'

export type ResearchSelection = { location: FeatureLocation; replacement: FeatureValue }
export type ResearchAction = { method: 'study'; selection: ResearchSelection }
  | { method: 'recall'; selection: ResearchSelection; movement: 'action' | 'move'; payFatigue: boolean }

type Source = { location: FeatureLocation; current: FeatureValue; perk?: PerkSlot }

export function researchSources(state: Decisions, sheet: Character, method: ResearchMethod): Source[] {
  const spells = new Set(sheet.spells.map(({ entry }) => entry.id))
  const formulas = new Set(sheet.formulas.map(({ id }) => id))
  const required = sheet.heroClass?.casting?.requiredSpell
  const result: Source[] = sheet.spellSlots.flatMap(({ id }) => {
    const value = state.spells[id]
    return (method === 'recall' || id.startsWith('class-')) && value && value !== required && spells.has(value)
      ? [{ location: { kind: 'spell', slot: id }, current: value }] : []
  })
  if (method === 'study') {
    state.formulas.forEach((value, index) => {
      if (formulas.has(value)) result.push({ location: { kind: 'formula', index }, current: value })
    })
    const perk = sheet.perkSlots.find(({ id }) => id === `class-${state.heroClass}`)
    const current = perk && sheet.perks.find(({ slot }) => slot === perk.id)?.decision
    if (perk && current) result.push({ location: { kind: 'perk', slot: perk.id }, current, perk })
  } else {
    for (const { slot, entry, decision } of sheet.perks) {
      if (entry.id !== 'magical-secret' || !decision?.variant || decision.variant === required) continue
      const advance = /^level-(\d+)$/.exec(slot)
      const location: FeatureLocation = advance ? { kind: 'advance-secret', level: Number(advance[1]) } : { kind: 'secret', slot }
      result.push({ location, current: decision.variant })
    }
  }
  state.progress?.advances?.forEach(({ choices }, index) => {
    const level = index + 2
    if (choices.spell && choices.spell !== required && spells.has(choices.spell)) {
      result.push({ location: { kind: 'advance-spell', level }, current: choices.spell })
    }
    if (method === 'study' && choices.formula && formulas.has(choices.formula)) {
      result.push({ location: { kind: 'advance-formula', level }, current: choices.formula })
    }
    const slot = `level-${level}-fighter`
    if (method === 'study' && choices.fightingStyle && sheet.perks.some((perk) => perk.slot === slot)) {
      result.push({ location: { kind: 'advance-style', level }, current: choices.fightingStyle,
        perk: { id: slot, label: `Estilo de combate · Nível ${level}`, mode: 'fighter' } })
    }
  })
  return result
}

function patchAdvance(state: Decisions, level: number, patch: (choices: LevelChoices) => LevelChoices): Decisions {
  const progress = state.progress ?? initialProgress
  const advances = progress.advances?.map((entry, index) => index + 2 === level ? { ...entry, choices: patch(entry.choices) } : entry)
  return { ...state, progress: { ...progress, advances } }
}

function patchChoice(state: Decisions, location: FeatureLocation, value: FeatureValue): Decisions {
  switch (location.kind) {
    case 'spell': return { ...state, spells: { ...state.spells, [location.slot]: value as string } }
    case 'formula': return { ...state, formulas: state.formulas.map((formula, index) => index === location.index ? value as string : formula) }
    case 'perk': return { ...state, perks: { ...state.perks, [location.slot]: value as PerkDecision } }
    case 'secret': return { ...state, perks: { ...state.perks, [location.slot]: { ...state.perks[location.slot], variant: value as string } } }
    case 'advance-spell': return patchAdvance(state, location.level, (choices) => ({ ...choices, spell: value as string }))
    case 'advance-formula': return patchAdvance(state, location.level, (choices) => ({ ...choices, formula: value as string }))
    case 'advance-style': return patchAdvance(state, location.level, (choices) => ({ ...choices, fightingStyle: value as PerkDecision }))
    case 'advance-secret': return patchAdvance(state, location.level, (choices) => ({
      ...choices, perk: choices.perk && { ...choices.perk, variant: value as string },
    }))
  }
}

function withoutPerk(state: Decisions, location: FeatureLocation) {
  if (location.kind === 'perk') {
    const perks = { ...state.perks }
    delete perks[location.slot]
    return deriveCharacter({ ...state, perks })
  }
  return location.kind === 'advance-style'
    ? deriveCharacter(patchAdvance(state, location.level, (choices) => ({ ...choices, fightingStyle: undefined })))
    : undefined
}

export function researchPerks(state: Decisions, source: Source) {
  const sheet = withoutPerk(state, source.location)
  if (!sheet || !source.perk) return []
  const facts = {
    attributes: sheet.attributes, trained: sheet.trainings,
    known: new Map(sheet.spells.map(({ entry, source }) => [entry.id, { entry, source }])),
    rulings: state.rulings,
  }
  const ignoreStats = sheet.heroClass?.id === 'bard'
  return [...perkById.values()].filter((perk) => !perkRequirements(perk, source.perk!, facts, ignoreStats).length
    && sheet.countPerk(perk.id) < (perk.repeat === 'unlimited' ? Infinity : perk.repeat ?? 1))
}

const issueKey = ({ area, field, text }: Issue) => JSON.stringify([area, field, text])

function proposeResearch(state: Decisions, method: ResearchMethod, change: ResearchSelection, sheet: Character) {
  const source = researchSources(state, sheet, method).find(({ location }) => featureKey(location) === featureKey(change.location))
  const replacement = change.replacement
  if (!source || sameFeatureValue(source.current, replacement)) return
  const isPerk = isPerkLocation(source.location)
  if (isPerk) {
    if (typeof replacement === 'string') return
    const entry = researchPerks(state, source).find(({ id }) => id === replacement.id)
    if (!entry || !!entry.choice !== !!replacement.variant) return
  } else {
    if (typeof replacement !== 'string') return
    if (source.location.kind === 'formula' || source.location.kind === 'advance-formula') {
      if (!sheet.eligible.some(({ id }) => id === replacement) || sheet.formulas.some(({ id }) => id === replacement)) return
    } else if (!spellById.has(replacement) || sheet.spells.some(({ entry, temporary }) => entry.id === replacement
      && (method === 'recall' || !temporary))) return
  }
  const patch = patchChoice(state, source.location, replacement)
  const progress = patch.progress ?? initialProgress
  const revision: FeatureRevision = {
    method, level: sheet.level, heroClass: state.heroClass, location: source.location, before: source.current, after: replacement,
  }
  const candidate = { ...patch, progress: { ...progress, revisions: [...progress.revisions ?? [], revision] } }
  const updatedSheet = deriveCharacter(candidate)
  const previous = new Set(sheet.issues.map(issueKey))
  if (updatedSheet.issues.some((issue) => !previous.has(issueKey(issue)))) return
  return { candidate, updatedSheet }
}

export function canResearch(state: Decisions, action: ResearchAction, sheet = deriveCharacter(state)) {
  const play = state.play ?? initialPlay
  const current = playResources(play, sheet)
  if (current.dead || current.conditions.has('incapacitated')) return false
  if (action.method === 'study') return !downtimeBlock(play, current, roundsPer.shift)
  return sheet.countPerk('esoteric-recall') > 0
    && !!play.recallUsed === action.payFatigue
    && (action.movement === 'action' || action.movement === 'move' && !!current.speed && !current.conditions.has('dazed'))
}

export function validResearch(state: Decisions, action: ResearchAction, sheet = deriveCharacter(state)) {
  return canResearch(state, action, sheet) && !!proposeResearch(state, action.method, action.selection, sheet)
}

export function finishResearch(state: Decisions, action: ResearchAction): Decisions {
  const sheet = deriveCharacter(state)
  if (!canResearch(state, action, sheet)) return state
  const proposal = proposeResearch(state, action.method, action.selection, sheet)
  if (!proposal) return state
  const previous = state.play ?? initialPlay
  const play = action.method === 'study' ? applyPlayAction(previous, sheet, { type: 'next-shift', activity: 'study' })
    : { ...(action.payFatigue ? applyPlayAction(previous, sheet, { type: 'fatigue', delta: 1, fromAbility: true }) : previous), recallUsed: true }
  if (play === previous) return state
  const { hp, mana, luck } = playResources(play, sheet)
  return { ...proposal.candidate,
    play: reconcilePlay({ ...play, hp: hp ?? undefined, mana: mana ?? undefined, luck: luck ?? undefined }, proposal.updatedSheet),
  }
}
