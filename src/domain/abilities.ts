import { traitTitles } from '../catalog/editorial-names'
import { ancestries, classes, perks } from '../catalog/people'
import { namedForCharacter } from '../catalog/character-names'
import type { Perk } from '../catalog/people'
import { objectSpellRulings, spells } from '../catalog/magic'
import type { Spell } from '../catalog/magic'
import { arrays, beingTypes, check, skillIds, skills, statIds, stats } from './choices'
import type { Decisions, IssueReporter, PerkDecision, Skill, Stat } from './choices'
import { classGrowth } from './progress'
import type { LevelChoices } from './progress'
import { activeFeatureRevision } from './feature-revision'
import { classFeatureTitles } from '../catalog/editorial-names'

export const perkById = new Map(perks.map((perk) => [perk.id, perk]))
export const spellById = new Map(spells.map((spell) => [spell.id, spell]))

export type PerkSlot = { id: string; label: string; mode: 'normal' | 'fighter' | 'hunter' | 'witch' }
export type SpellSlot = { id: string; label: string; source: string; skill?: Skill }
type KnownSpell = { entry: Spell; source: string; skill?: Skill; options?: Skill[]; discount?: number; extra?: { source: string; skill: Skill; discount: number }; secretSource?: string; temporary?: boolean }
type PerkInstance = { entry: Perk; source: string; slot: string; decision?: PerkDecision }
type Mod = { amount: number; source: string }
type Facts = {
  attributes: Partial<Record<Stat, number>>
  trained: Map<Skill, string[]>
  known: Map<string, KnownSpell>
  rulings?: Decisions['rulings']
}

export const perkSlotTrainings = {
  fighter: ['brawl', 'finesse', 'melee', 'ranged'],
  hunter: ['survival'],
  witch: ['mysticism'],
} satisfies Record<Exclude<PerkSlot['mode'], 'normal'>, Skill[]>
export const secretSkills: Skill[] = ['arcana', 'influence', 'mysticism']
const validSkill = (skill: string): skill is Skill => skillIds.includes(skill as Skill)
export const classCastingSkills: ReadonlySet<Skill> = new Set(
  classes.flatMap(({ casting }) => casting && validSkill(casting.skill) ? [casting.skill] : []),
)
const skillName = (id: string) => validSkill(id) ? skills[id].name : id

export function perkRequirements(perk: Perk, slot: PerkSlot, facts: Facts, ignoreStats = false, guaranteedStartingSpell = false) {
  const { mode } = slot
  if (mode === 'hunter' || mode === 'fighter') {
    const allowed: readonly string[] = perkSlotTrainings[mode]
    const matches = perk.requires.flatMap((rule) => rule.kind === 'training' ? rule.any : []).filter((id) => allowed.includes(id))
    if (!matches.length) return [mode === 'hunter' ? 'Exige um talento com treino em Sobrevivência.' : 'Exige um talento com treino de combate entre seus requisitos.']
    return matches.some((id) => facts.trained.has(id as Skill)) ? [] : [`Treino necessário: ${matches.map(skillName).join(' ou ')}.`]
  }
  const missing = mode === 'witch' && !perk.requires.some((rule) => rule.kind === 'training' && rule.any.includes(perkSlotTrainings.witch[0]))
    ? ['Exige um talento com treino em Misticismo.'] : []
  for (const rule of perk.requires) {
    if (rule.kind === 'stat' && !ignoreStats && (facts.attributes[rule.stat] ?? -1) < rule.min) {
      missing.push(`${stats[rule.stat]} ${rule.min} ou mais.`)
    }
    if (rule.kind === 'training' && !rule.any.some((id) => facts.trained.has(id as Skill))) {
      missing.push(`Treino em ${rule.any.map(skillName).join(' ou ')}.`)
    }
    if (rule.kind === 'spell' && !(rule.any.length ? rule.any.some((id) => facts.known.has(id)) : facts.known.size || guaranteedStartingSpell)) {
      missing.push(rule.any.length ? `Feitiço: ${rule.any.map((id) => spellById.get(id)?.name ?? id).join(' ou ')}.` : 'Conhecer um feitiço.')
    }
    if (rule.kind === 'object-spell' && ![...facts.known.values()].some(({ entry }) => entry.createsObject
      || (Object.hasOwn(objectSpellRulings, entry.id) && facts.rulings?.[`object-spell-${entry.id}`] === 'confirmed'))) {
      missing.push('Conhecer um feitiço que crie objetos.')
    }
  }
  return missing
}

export function deriveAbilities(state: Decisions, issue: IssueReporter, preview?: LevelChoices) {
  const ancestry = namedForCharacter(ancestries.find(({ id }) => id === state.ancestry), state.gender)
  const heroClass = namedForCharacter(classes.find(({ id }) => id === state.heroClass), state.gender)
  if (!ancestry) issue('identidade', 'ancestry', 'Escolha uma ancestralidade.', state.ancestry ? 'error' : 'pending')
  if (!heroClass) issue('identidade', 'heroClass', 'Escolha uma classe.', state.heroClass ? 'error' : 'pending')

  const array = state.array !== null ? arrays[state.array] : undefined
  const attributes: Facts['attributes'] = {}
  const bonuses: Partial<Record<Stat, Mod[]>> = {}
  const left: number[] = array ? [...array] : []
  if (!array) issue('atributos', 'array', 'Escolha um conjunto de atributos.', state.array === null ? 'pending' : 'error')
  if (Object.keys(state.base).some((id) => !statIds.includes(id as Stat))) {
    issue('atributos', 'array', 'Distribua valores apenas entre os seis atributos da ficha.', 'error')
  }
  for (const id of statIds) {
    const value = state.base[id]
    if (value === undefined) {
      if (array) issue('atributos', id, `Atribua um valor a ${stats[id]}.`)
    } else if (left.includes(value)) {
      attributes[id] = value
      left.splice(left.indexOf(value), 1)
    } else {
      issue('atributos', id, `O conjunto não tem outra ocorrência do valor ${value} para ${stats[id]}.`, 'error')
    }
  }

  const addStat = (id: Stat, source: string) => {
    const current = attributes[id]
    if (current === undefined || current >= 7) return false
    attributes[id] = current + 1
    ;(bonuses[id] ??= []).push({ source, amount: 1 })
    return true
  }
  if (ancestry?.id === 'human' && !(state.potential && addStat(state.potential, traitTitles['strong-potential']))) {
    issue('atributos', 'potential', `Escolha um atributo abaixo de 7 para ${traitTitles['strong-potential']}.`, state.potential ? 'error' : 'pending')
  }

  const facts: Facts = { attributes, trained: new Map(), known: new Map(), rulings: state.rulings }
  const train = (id: Skill, source: string) => facts.trained.set(id, [...(facts.trained.get(id) ?? []), source])
  for (const id of ancestry?.trainings ?? []) if (validSkill(id)) train(id, ancestry!.name)
  for (const id of heroClass?.trainings ?? []) if (validSkill(id)) train(id, heroClass!.name)
  if (ancestry?.id === 'human' || ancestry?.id === 'elf') {
    const training = state.ancestryTraining
    if (training && validSkill(training) && !facts.trained.has(training)) train(training, ancestry.name)
    else issue('treinos', 'ancestryTraining', 'Escolha uma perícia ainda disponível para o treino de ancestralidade.', training ? 'error' : 'pending')
  }

  const acquired: PerkInstance[] = []
  const slots: PerkSlot[] = [{ id: 'initial', label: 'Talento inicial', mode: 'normal' }]
  if (ancestry?.id === 'human') slots.push({ id: 'ancestry', label: 'Talento de Aptidão', mode: 'normal' })
  if (heroClass?.perkChoice) {
    slots.push({ id: `class-${heroClass.id}`, label: `Talento de ${heroClass.name}`, mode: heroClass.perkChoice === 'bard' ? 'normal' : heroClass.perkChoice })
  }
  const countPerk = (id: string) => acquired.filter(({ entry }) => entry.id === id).length
  const addFixed = (ids: string[] | undefined, source: string, originId: string) => {
    for (const id of ids ?? []) {
      const entry = perkById.get(id)
      if (!entry) continue
      const slot = `${originId}-${id}`
      if (countPerk(id)) slots.push({ id: `replace-${slot}`, label: `Substituição de ${entry.name} (${source})`, mode: 'normal' })
      else acquired.push({ entry, source, slot })
    }
  }
  if (ancestry) addFixed(ancestry.perks, ancestry.name, 'ancestry')
  if (heroClass) addFixed(heroClass.perks, heroClass.name, 'class')

  const spellSlots: SpellSlot[] = []
  const casting = heroClass?.casting
  const classSkill = casting && validSkill(casting.skill) ? casting.skill : undefined
  const chosenElfSkill = state.elfSkill && classCastingSkills.has(state.elfSkill) ? state.elfSkill : undefined
  const elfSkill = ancestry?.id === 'elf' ? classSkill ?? chosenElfSkill : undefined
  const mandatorySpell = casting?.requiredSpell
  const elfOverlap = Boolean(ancestry?.id === 'elf' && mandatorySpell && mandatorySpell === state.spells.elf)
  const secretOverlap = mandatorySpell && slots.find(({ id }) => {
    const decision = state.perks[id]
    return decision?.id === 'magical-secret' && decision.variant === mandatorySpell
  })
  const overlapSource = elfOverlap ? 'elf' : secretOverlap ? `perk-${secretOverlap.id}` : undefined
  const overlapRuling = overlapSource ? state.rulings['spell-overlap'] : undefined
  const replaceBoth = elfOverlap && Boolean(secretOverlap) && overlapRuling === 'class-and-elf-replacement'
  const classReplaced = overlapRuling === 'class-replacement' || replaceBoth
  const elfReplaced = elfOverlap && (overlapRuling === 'elf-replacement' || replaceBoth)
  const keepSecret = classReplaced && (!elfOverlap || replaceBoth)
  const classReplacementSource = classReplaced ? keepSecret && secretOverlap ? `perk-${secretOverlap.id}` : 'elf' : undefined
  const validSecretReplacement = (slot: PerkSlot, decision: PerkDecision) => keepSecret
    && Boolean(secretOverlap && secretOverlap.id === slot.id) && decision.id === 'magical-secret' && decision.variant === mandatorySpell
  if (casting && heroClass) {
    const required = casting.requiredSpell && spellById.get(casting.requiredSpell)
    if (required) facts.known.set(required.id, { entry: required, source: heroClass.name, skill: classSkill })
    const count = casting.spells - Number(Boolean(required))
    for (let index = 0; index < count; index++) {
      spellSlots.push({ id: `class-${index + 1}`, label: `Feitiço de classe ${index + 1}`, source: heroClass.name, skill: classSkill })
    }
    if (classReplaced) spellSlots.push({ id: 'class-replacement', label: 'Substituição do feitiço de classe', source: heroClass.name, skill: classSkill })
  }
  const classKnown: Spell[] = []
  if (ancestry?.id === 'elf') spellSlots.push({ id: 'elf', label: `Feitiço de ${traitTitles['naturally-attuned']}`, source: ancestry.name, skill: elfSkill })
  if (elfReplaced) spellSlots.push({ id: 'elf-replacement', label: 'Substituição do feitiço élfico', source: ancestry!.name, skill: elfSkill })
  if (overlapSource && !classReplaced && !elfReplaced) {
    issue('magia', 'spell-overlap', 'Duas fontes concedem o feitiço obrigatório da classe. Registre a decisão da mesa para a substituição.')
  }
  for (const slot of spellSlots) {
    const id = state.spells[slot.id]
    const entry = spellById.get(id)
    if (slot.id === 'elf' && elfOverlap) {
      const required = facts.known.get(id)
      if (classReplaced && !keepSecret && required && elfSkill) required.extra = { source: slot.source, skill: elfSkill, discount: 1 }
      continue
    }
    if (!entry || facts.known.has(id)) {
      issue('magia', `spell-${slot.id}`, id ? 'O feitiço é inválido ou já foi aprendido por outra escolha.' : `Escolha ${slot.label.toLocaleLowerCase('pt-BR')}.`, id ? 'error' : 'pending')
      continue
    }
    facts.known.set(id, { entry, source: slot.source, skill: slot.skill, ...(slot.id.startsWith('elf') ? { discount: 1 } : {}) })
    if (!slot.id.startsWith('elf')) classKnown.push(entry)
  }
  if (casting?.damageBase && !classKnown.some((entry) => entry.damageBase)) {
    issue('magia', 'damage-base', 'Ao menos um dos feitiços da classe precisa ter base de dano.')
  }
  for (const id of Object.keys(state.spells)) {
    if (!spellSlots.some((slot) => slot.id === id)) issue('magia', `spell-${id}`, 'Este feitiço está sem uma fonte de aprendizado ativa.', 'error')
  }
  if (ancestry?.id === 'elf' && !elfSkill) {
    issue('magia', 'elfSkill', `Escolha uma perícia de conjuração de classe para ${traitTitles['naturally-attuned']}.`, state.elfSkill ? 'error' : 'pending')
  }

  const ignoreStats = heroClass?.id === 'bard'
  const guaranteedStartingSpell = spellSlots.some(({ id }) => !state.spells[id])
  const studiedPerk = (slot: PerkSlot, decision: PerkDecision) => {
    const revision = /^level-(\d+)-fighter$/.exec(slot.id)
    if (revision) return activeFeatureRevision(state.progress?.revisions ?? [], state.heroClass,
      { kind: 'advance-style', level: Number(revision[1]) }, decision)
    if (slot.id === `class-${state.heroClass}`) return activeFeatureRevision(state.progress?.revisions ?? [], state.heroClass,
      { kind: 'perk', slot: slot.id }, decision)
  }
  const studiedPerks: { entry: Perk; slot: PerkSlot; at: number }[] = []
  const reasons = (perk: Perk, slot: PerkSlot, decision?: PerkDecision) => {
    const initialSlot = !slot.id.startsWith('level-')
    const missing = decision && studiedPerk(slot, decision) ? []
      : perkRequirements(perk, slot, facts, ignoreStats, initialSlot && guaranteedStartingSpell)
    const count = acquired.filter((entry) => entry.entry.id === perk.id && entry.slot !== slot.id).length
    if (count >= (perk.repeat === 'unlimited' ? Infinity : perk.repeat ?? 1)) missing.push('Limite de ocorrências atingido.')
    const variant = decision?.variant
    if (decision && perk.choice) {
      if (perk.choice === 'attribute' && (!variant || !statIds.includes(variant as Stat) || (attributes[variant as Stat] ?? 7) >= 7)) {
        missing.push('Escolha um atributo abaixo de 7.')
      }
      if (perk.choice === 'training' && (!variant || !validSkill(variant) || facts.trained.has(variant))) missing.push('Escolha uma perícia ainda sem treino.')
      if (perk.choice === 'spell') {
        if (!variant || !spellById.has(variant) || facts.known.has(variant) && !validSecretReplacement(slot, decision)) missing.push('Escolha um feitiço ainda desconhecido ou resolva a redundância da concessão.')
      }
      if (perk.choice === 'being-type' && (!variant || !Object.hasOwn(beingTypes, variant) || acquired.some((entry) => entry.entry.id === perk.id && entry.decision?.variant === variant))) {
        missing.push('Escolha um tipo de ser ainda não escolhido para este talento.')
      }
    }
    return missing
  }

  const admit = (entry: Perk, slot: PerkSlot, decision: PerkDecision) => {
    const variant = decision.variant
    if (entry.choice === 'attribute') addStat(variant as Stat, entry.name)
    if (entry.choice === 'training') train(variant as Skill, entry.name)
    if (entry.choice === 'spell') {
      const shared = facts.known.get(variant!)
      if (shared) shared.secretSource = entry.name
      else facts.known.set(variant!, { entry: spellById.get(variant!)!, source: entry.name, options: secretSkills })
    }
    acquired.push({ entry, source: slot.label, slot: slot.id, decision })
    const revision = studiedPerk(slot, decision)
    if (revision) studiedPerks.push({ entry, slot, at: revision.level })
  }

  // Only admitted choices add facts. Each pass must admit a new choice, so a cycle cannot support itself.
  const trainedSlots = new Set<number>()
  const admitted = new Set<string>()
  const trainingCount = () => attributes.reason === undefined ? null : Math.ceil(attributes.reason / 2)
  for (let progress = true; progress;) {
    progress = false
    for (let index = 0; index < (trainingCount() ?? 0); index++) {
      const id = state.trainings[index]
      if (!id || !validSkill(id) || facts.trained.has(id) || trainedSlots.has(index)) continue
      train(id, 'Razão')
      trainedSlots.add(index)
      progress = true
    }
    for (const slot of slots) {
      const decision = state.perks[slot.id]
      const entry = decision && perkById.get(decision.id)
      if (!entry || admitted.has(slot.id) || reasons(entry, slot, decision).length) continue
      admit(entry, slot, decision)
      admitted.add(slot.id)
      progress = true
    }
  }

  for (const entry of acquired.filter(({ slot }) => slot.startsWith('ancestry-'))) {
    const missing = perkRequirements(entry.entry, { id: entry.slot, label: entry.source, mode: 'normal' }, facts, true)
    if (missing.length && !state.rulings.ancestryGrant) {
      issue('treinos', 'ancestryGrant', `${entry.entry.name} foi concedido pela ancestralidade. ${missing.join(' ')} Complete o treino ou registre a decisão da mesa sobre essa concessão.`)
    } else if (missing.length && state.rulings.ancestryGrant !== 'grant-without-training') {
      issue('treinos', 'ancestryGrant', `${entry.entry.name}: ${missing.join(' ')}`, 'error')
    }
  }
  for (let index = 0; index < (trainingCount() ?? 0); index++) {
    const id = state.trainings[index]
    if (!trainedSlots.has(index)) issue('treinos', `train-${index}`, id ? `${skillName(id)} já vem de outra escolha ou concessão.` : 'Escolha mais uma perícia para treinar.', id ? 'error' : 'pending')
  }
  for (const key of Object.keys(state.trainings)) {
    const index = Number(key)
    if (!Number.isSafeInteger(index) || index < 0 || String(index) !== key || index >= (trainingCount() ?? 0)) {
      issue('treinos', `train-${key}`, 'Este treino ficou sem vaga de Razão.', 'error')
    }
  }
  for (const slot of slots) {
    if (admitted.has(slot.id)) continue
    const decision = state.perks[slot.id]
    const entry = decision && perkById.get(decision.id)
    const missing = entry ? reasons(entry, slot, decision).join(' ') : `Escolha ${slot.label.toLocaleLowerCase('pt-BR')}.`
    issue('habilidades', `perk-${slot.id}`, missing, decision ? 'error' : 'pending')
  }
  for (const id of Object.keys(state.perks)) {
    if (!slots.some((slot) => slot.id === id)) issue('habilidades', `perk-${id}`, 'Este talento está sem uma concessão ativa.', 'error')
  }

  const advance = (choices: LevelChoices, level: number) => {
    const source = `Nível ${level}`
    const report = (field: keyof LevelChoices, present: unknown, pt: string) => {
      issue('progressao', `level-${level}-${field}`, `${source} · ${pt}`, present === undefined ? 'pending' : 'error')
    }
    const beforeTraining = trainingCount() ?? 0
    const statOptions = level % 2 === 0 ? statIds.filter((stat) => (attributes[stat] ?? 7) < 7) : []
    if (choices.stat !== undefined || statOptions.length) {
      if (choices.stat && statOptions.includes(choices.stat)) addStat(choices.stat, source)
      else report('stat', choices.stat, 'Escolha um atributo abaixo de 7 para aumentar.')
    }

    const previousCasting = heroClass && classGrowth(heroClass, level - 1).casting
    const currentCasting = heroClass && classGrowth(heroClass, level).casting
    const spellOptions = previousCasting && currentCasting && currentCasting.spells > previousCasting.spells
      ? spells.filter((entry) => !facts.known.has(entry.id)) : []
    if (choices.spell !== undefined || spellOptions.length) {
      const chosen = spellOptions.find(({ id }) => id === choices.spell)
      if (chosen && heroClass) facts.known.set(chosen.id, { entry: chosen, source: heroClass.name, skill: classSkill })
      else report('spell', choices.spell, 'Escolha um feitiço de classe que você ainda não conheça.')
    }

    const opportunities: { field: 'perk' | 'fightingStyle'; slot: PerkSlot }[] = []
    if (level % 2 === 1) opportunities.push({ field: 'perk', slot: { id: `level-${level}`, label: source, mode: 'normal' } })
    else if (choices.perk !== undefined) report('perk', choices.perk, 'Este nível não concede um talento geral.')
    if (heroClass?.id === 'fighter' && level % 4 === 0) {
      opportunities.push({ field: 'fightingStyle', slot: { id: `level-${level}-fighter`, label: `Estilo de combate · ${source}`, mode: 'fighter' } })
    } else if (choices.fightingStyle !== undefined) report('fightingStyle', choices.fightingStyle, 'Este nível não concede um Estilo de combate.')

    const admitted = new Set<string>()
    let trainingUsed = false
    for (let changed = true; changed;) {
      changed = false
      if (!trainingUsed && choices.training && validSkill(choices.training) && !facts.trained.has(choices.training)
        && (trainingCount() ?? 0) > beforeTraining) {
        train(choices.training, `Razão · ${source}`)
        trainingUsed = true
        changed = true
      }
      for (const { field, slot } of opportunities) {
        const decision = choices[field]
        const entry = decision && perkById.get(decision.id)
        if (!decision || !entry || admitted.has(slot.id) || reasons(entry, slot, decision).length) continue
        admit(entry, slot, decision)
        admitted.add(slot.id)
        changed = true
      }
    }
    const trainingOptions = (trainingCount() ?? 0) > beforeTraining
      ? skillIds.filter((id) => !facts.trained.has(id) || trainingUsed && id === choices.training) : []
    if (!trainingUsed && (choices.training !== undefined || trainingOptions.length)) {
      report('training', choices.training, 'Escolha uma perícia sem treino para a vaga de Razão.')
    }
    const advancePerks = opportunities.map(({ field, slot }) => {
      const decision = choices[field]
      if (!admitted.has(slot.id)) report(field, decision, 'Escolha um talento e cumpra seus requisitos e escolhas.')
      return {
        field,
        options: perks.filter((entry) => (admitted.has(slot.id) && entry.id === decision?.id) || !reasons(entry, slot).length),
      }
    })
    return { statOptions, spellOptions, trainingOptions, perks: advancePerks }
  }

  const advances = state.progress?.advances ?? []
  advances.forEach(({ choices }, index) => advance(choices, index + 2))
  const previewChoices = preview && advance(preview, advances.length + 2)
  for (const { entry, slot, at } of studiedPerks) {
    if (at > advances.length + 1) continue
    const missing = perkRequirements(entry, slot, facts, ignoreStats)
    if (missing.length) issue('habilidades', `studied-${slot.id}`, `${entry.name} · ${missing.join(' ')}`, 'error')
  }
  const level = advances.length + 1 + Number(preview !== undefined)
  const advancedCasting = heroClass && classGrowth(heroClass, level).casting

  const secrets = countPerk('secret-of-mana')
  const castProfile = (skill: Skill, source: string, discount?: number) => ({
    id: skill, name: skillName(skill), source, discount, difficulty: check(attributes[skills[skill].stat], facts.trained.has(skill)),
  })
  const hasNamedObjectSpell = [...facts.known.values()].some(({ entry }) => entry.createsObject)
  const objectRulingCandidates = hasNamedObjectSpell ? [] : [...facts.known.values()].flatMap(({ entry }) => {
    const ruling = objectSpellRulings[entry.id as keyof typeof objectSpellRulings]
    return ruling ? [{ entry, ...ruling }] : []
  })
  // Session learning can grant a cast without occupying a permanent learning slot.
  if (heroClass?.id === 'wizard') for (const id of state.play?.wizard?.learned ?? []) {
    const entry = spellById.get(id)
    if (entry && !facts.known.has(id)) facts.known.set(id, { entry, source: classFeatureTitles['page-master'], skill: classSkill, temporary: true })
  }
  const spellList = [...facts.known.values()].map(({ entry, source, skill, discount, options, extra, secretSource, temporary }) => ({
    entry, source, temporary, casts: [
      ...(skill ? [castProfile(skill, source, discount)] : []),
      ...(options ?? []).map((option) => castProfile(option, source)),
      ...(extra ? [castProfile(extra.skill, extra.source, extra.discount)] : []),
      ...(secretSource ? secretSkills.map((option) => castProfile(option, secretSource)) : []),
      ...(classSkill && heroClass && skill !== classSkill && !options?.includes(classSkill) ? [castProfile(classSkill, heroClass.name)] : []),
    ],
  }))

  return {
    ancestry, heroClass, attributes, bonuses, trainings: facts.trained, trainingCount: trainingCount(),
    perks: acquired, perkSlots: slots, spellSlots, spells: spellList, overlap: Boolean(overlapSource), overlapSource, overlapRuling,
    classReplacementSource, multipleOverlap: elfOverlap && Boolean(secretOverlap), objectRulingCandidates,
    elfSkill, castingSkill: classSkill ?? elfSkill,
    level, previewChoices,
    mana: advancedCasting || secrets ? (advancedCasting?.mana ?? 0) + 2 * secrets : null,
    castMax: advancedCasting || secrets ? (advancedCasting?.castMax ?? 0) + secrets : null,
    countPerk, perkReasons: (perk: Perk, slot: PerkSlot) => reasons(perk, slot),
  }
}
