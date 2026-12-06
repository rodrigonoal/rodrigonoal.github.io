import { perkById, perkRequirements, spellById } from './abilities'
import type { PerkSlot } from './abilities'
import type { AlchemyItem, Spell } from '../catalog/magic'
import type { Perk } from '../catalog/people'
import { deriveCharacter } from './character'
import type { Character } from './character'
import { beingTypes, skillIds, statIds } from './choices'
import type { Decisions, Issue, PerkDecision } from './choices'
import { featureKey, isFeatureRevision, sameFeatureValue } from './feature-revision'
import type { FeatureLocation, FeatureRevision, FeatureValue, ResearchMethod } from './feature-revision'
import { initialProgress } from './progress'
import type { LevelChoices } from './progress'

export type ClassChoiceChange = { method: ResearchMethod; location: FeatureLocation; before: FeatureValue; after: FeatureValue }
export type ClassChoiceSource = { location: FeatureLocation; current: FeatureValue; perk?: PerkSlot }
type ClassChoiceOption = { entry: Spell | AlchemyItem | Perk; variants: string[] }

const isFormula = ({ kind }: FeatureLocation) => kind === 'formula' || kind === 'advance-formula'
const isClassSpell = (location: FeatureLocation) => location.kind === 'spell' && location.slot.startsWith('class-')

export function classChoiceSources(state: Decisions, sheet: Character, method: ResearchMethod): ClassChoiceSource[] {
  const known = new Set(sheet.spells.filter(({ temporary }) => !temporary).map(({ entry }) => entry.id))
  const required = sheet.heroClass?.casting?.requiredSpell
  const canReplace = (id: string) => id !== required && known.has(id)
  const result: ClassChoiceSource[] = []
  if (!sheet.heroClass || method === 'recall' && !sheet.countPerk('esoteric-recall')) return result
  for (const { id } of sheet.spellSlots) {
    const location = { kind: 'spell', slot: id } as const
    const current = state.spells[id]
    if ((method === 'recall' || isClassSpell(location)) && canReplace(current)) result.push({ location, current })
  }
  if (method === 'study') {
    const learned = new Set(sheet.formulas.map(({ id }) => id))
    state.formulas.forEach((current, index) => {
      if (learned.has(current)) result.push({ location: { kind: 'formula', index }, current })
    })
    const perk = sheet.perkSlots.find(({ id }) => id === `class-${state.heroClass}`)
    const current = perk && sheet.perks.find(({ slot }) => slot === perk.id)?.decision
    if (perk && current) result.push({ location: { kind: 'perk', slot: perk.id }, current, perk })
  } else {
    for (const { slot, entry, decision } of sheet.perks) {
      if (entry.id !== 'magical-secret' || !decision?.variant || !canReplace(decision.variant)) continue
      const advance = /^level-(\d+)$/.exec(slot)
      const location: FeatureLocation = advance ? { kind: 'advance-secret', level: Number(advance[1]) } : { kind: 'secret', slot }
      result.push({ location, current: decision.variant })
    }
  }
  state.progress?.advances?.forEach(({ choices }, index) => {
    const level = index + 2
    if (choices.spell && canReplace(choices.spell)) result.push({ location: { kind: 'advance-spell', level }, current: choices.spell })
    if (method !== 'study') return
    if (choices.formula && sheet.formulas.some(({ id }) => id === choices.formula)) {
      result.push({ location: { kind: 'advance-formula', level }, current: choices.formula })
    }
    const slot = `level-${level}-fighter`
    if (choices.fightingStyle && sheet.perks.some((perk) => perk.slot === slot)) {
      result.push({ location: { kind: 'advance-style', level }, current: choices.fightingStyle,
        perk: { id: slot, label: `Estilo de combate · Nível ${level}`, mode: 'fighter' } })
    }
  })
  return result
}

function patchAdvance(state: Decisions, level: number, patch: (choices: LevelChoices) => LevelChoices): Decisions {
  const progress = state.progress ?? initialProgress
  const advances = progress.advances?.map((row, index) => index + 2 === level ? { ...row, choices: patch(row.choices) } : row)
  return { ...state, progress: { ...progress, advances } }
}

function withClassChoice(state: Decisions, location: FeatureLocation, value: FeatureValue): Decisions {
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

export function rewindClassChoices(state: Decisions, level: number) {
  let updated = state
  for (const { heroClass, level: revisionLevel, location, before, after } of [...state.progress?.revisions ?? []].reverse()) {
    if (revisionLevel <= level || heroClass !== state.heroClass) continue
    const advance = 'level' in location && updated.progress?.advances?.[location.level - 2]?.choices
    const current = (() => {
      switch (location.kind) {
        case 'spell': return updated.spells[location.slot]
        case 'formula': return updated.formulas[location.index]
        case 'perk': return updated.perks[location.slot]
        case 'secret': return updated.perks[location.slot]?.variant
        case 'advance-spell': return advance && advance.spell
        case 'advance-formula': return advance && advance.formula
        case 'advance-style': return advance && advance.fightingStyle
        case 'advance-secret': return advance && advance.perk?.variant
      }
    })()
    if (current && sameFeatureValue(current, after)) updated = withClassChoice(updated, location, before)
  }
  return updated
}

function removePerk(state: Decisions, source: ClassChoiceSource) {
  const { location } = source
  if (location.kind === 'perk') {
    const perks = { ...state.perks }
    delete perks[location.slot]
    return deriveCharacter({ ...state, perks })
  }
  if (location.kind === 'advance-style') {
    return deriveCharacter(patchAdvance(state, location.level, (choices) => ({ ...choices, fightingStyle: undefined })))
  }
}

function variantIds(sheet: Character, perk: Perk) {
  switch (perk.choice) {
    case 'attribute': return statIds.filter((id) => (sheet.attributes[id] ?? 7) < 7)
    case 'training': return skillIds.filter((id) => !sheet.trainings.has(id))
    case 'spell': return [...spellById.keys()].filter((id) => !sheet.spells.some(({ entry, temporary }) => entry.id === id && !temporary))
    case 'being-type': return Object.keys(beingTypes).filter((id) => !sheet.perks.some(({ entry, decision }) =>
      entry.id === perk.id && decision?.variant === id))
    default: return []
  }
}

export function classChoiceOptions(state: Decisions, sheet: Character, method: ResearchMethod, source: ClassChoiceSource): ClassChoiceOption[] {
  const { location, current, perk: perkSlot } = source
  if (perkSlot) {
    const remaining = removePerk(state, source)
    if (!remaining) return []
    const facts = {
      attributes: remaining.attributes, trained: remaining.trainings,
      known: new Map(remaining.spells.filter(({ temporary }) => !temporary).map(({ entry, source }) => [entry.id, { entry, source }])),
      rulings: state.rulings,
    }
    return [...perkById.values()].flatMap((entry) => {
      if (perkRequirements(entry, perkSlot, facts, sheet.heroClass?.id === 'bard').length
        || remaining.countPerk(entry.id) >= (entry.repeat === 'unlimited' ? Infinity : entry.repeat ?? 1)) return []
      const variants = variantIds(remaining, entry)
        .filter((variant) => !sameFeatureValue(current, { id: entry.id, variant }))
      return entry.choice ? variants.length ? [{ entry, variants }] : []
        : sameFeatureValue(current, { id: entry.id }) ? [] : [{ entry, variants }]
    })
  }
  if (isFormula(location)) {
    return sheet.eligible.filter(({ id }) => !sheet.formulas.some((formula) => formula.id === id)).map((entry) => ({ entry, variants: [] }))
  }
  const known = new Set(sheet.spells.filter(({ temporary }) => method === 'recall' || !temporary).map(({ entry }) => entry.id))
  const needsDamage = sheet.heroClass?.casting?.damageBase && location.kind === 'spell' && isClassSpell(location)
    && !sheet.spellSlots.some(({ id }) => id !== location.slot && id.startsWith('class-') && spellById.get(state.spells[id])?.damageBase)
  return [...spellById.values()].filter((entry) => !known.has(entry.id) && (!needsDamage || entry.damageBase))
    .map((entry) => ({ entry, variants: [] }))
}

const issueKey = ({ area, field, text }: Issue) => JSON.stringify([area, field, text])

export function replaceClassChoice(state: Decisions, change: ClassChoiceChange, sheet = deriveCharacter(state)): Decisions {
  const revision: FeatureRevision = { ...change, level: sheet.level, heroClass: state.heroClass }
  if (!isFeatureRevision(revision)) return state
  const source = classChoiceSources(state, sheet, change.method).find(({ location }) => featureKey(location) === featureKey(change.location))
  if (!source || !sameFeatureValue(source.current, change.before)) return state
  const after = change.after
  const option = classChoiceOptions(state, sheet, change.method, source).find(({ entry }) => entry.id === (typeof after === 'string' ? after : after.id))
  if (!option || typeof after !== 'string' && (after.variant ? !option.variants.includes(after.variant) : option.variants.length > 0)) return state
  const updated = withClassChoice(state, source.location, after)
  const progress = updated.progress ?? initialProgress
  const candidate = { ...updated, progress: { ...progress, revisions: [...progress.revisions ?? [], revision] } }
  const previous = new Set(sheet.issues.map(issueKey))
  return deriveCharacter(candidate).issues.some((issue) => !previous.has(issueKey(issue))) ? state : candidate
}
