import { describe, expect, it } from 'vitest'
import reference from '../docs/source-people.json'
import clauses from '../docs/source-people-clauses.json'
import { classFeatureTitles, nameInLanguage, perkTitles, spellTitles, traitTitles } from '../src/catalog/editorial-names'
import { spells } from '../src/catalog/magic'
import { ancestries, classes, perks } from '../src/catalog/people'
import { englishPeopleText } from '../src/catalog/people-en'
import { statusRules } from '../src/catalog/status'
import type { Feature, Requirement } from '../src/catalog/people'
import { perkById, perkRequirements, spellById } from '../src/domain/abilities'
import type { PerkSlot } from '../src/domain/abilities'
import { advanceLevel } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import { initialDecisions, skillIds, statIds } from '../src/domain/choices'
import type { Decisions, PerkDecision, Skill } from '../src/domain/choices'
import { serializeSheet } from '../src/export/sheet'

const identity = ({ id, original, page }: Feature) => `${page}:${id}:${original}`
const resolution = (mode: PerkSlot['mode'] = 'normal'): PerkSlot => ({ id: 'initial', label: 'Talento', mode })
const translated = ({ name, text }: Feature) => {
  expect(name).toMatch(/\S/u)
  expect(text).toMatch(/[.!?]$/u)
  expect(text).not.toMatch(/\b(TODO|TBD)\b/)
  expect(text).not.toMatch(/\b(placeholder|you can|you gain|your turn)\b/i)
}

const printedPerks = perks.filter(({ homebrew }) => !homebrew)
const featureOccurrences = [...ancestries.flatMap(({ features }) => features), ...classes.flatMap(({ features }) => features), ...printedPerks]
const mechanicalText = [
  ...featureOccurrences.map(({ page, id, original, text }) => ({ key: `${page}:${id}`, name: original, pt: text, en: englishPeopleText[`${page}:${original}`] })),
  ...Object.entries(statusRules).map(([id, { pt, en }]) => ({ key: `11:${id}`, name: en.name, pt: pt.text, en: en.text })),
]
const normalized = (text: string) => text.normalize('NFC').replace(/[’‘]/gu, "'").replace(/\s+/gu, ' ').toLowerCase()

describe('cláusulas mecânicas conferidas diretamente no Alpha 4 em ambos os idiomas', () => {
  it('cobre cada ocorrência de traço, habilidade de nível 1 e talento, além das 17 condições', () => {
    expect(mechanicalText).toHaveLength(182)
    expect([...new Set(mechanicalText.map(({ key }) => key))].sort()).toEqual(Object.keys(clauses).sort())
  })

  it.each(mechanicalText)('$key $name preserva as cláusulas na ficha bilíngue', ({ key, pt, en }) => {
    const [expectedPt, expectedEn] = clauses[key as keyof typeof clauses]
    for (const [actual, expected] of [[pt, expectedPt], [en, expectedEn]]) {
      for (const clause of expected.split('|')) expect(normalized(actual), key).toContain(normalized(clause))
    }
  })
})

function allFacts(): Parameters<typeof perkRequirements>[2] {
  return {
    attributes: Object.fromEntries(statIds.map((id) => [id, 7])),
    trained: new Map(skillIds.map((id) => [id, ['Teste']])),
    known: new Map(spells.map((entry) => [entry.id, { entry, source: 'Teste' }])),
  }
}

it('Instinto Natural exige treino em Sobrevivência e Percepção 4', () => {
  const perk = perkById.get('natural-instinct')!
  const facts = allFacts()
  facts.attributes.awareness = 4
  expect(perk.homebrew).toBe(true)
  expect(perkRequirements(perk, resolution(), facts)).toEqual([])
  facts.attributes.awareness = 3
  expect(perkRequirements(perk, resolution(), facts)).toHaveLength(1)
  facts.attributes.awareness = 4
  facts.trained.delete('survival')
  expect(perkRequirements(perk, resolution(), facts)).toHaveLength(1)
})

describe('identidades e metadados levantados diretamente do Alpha 4', () => {
  it('cobre os IDs do glossário e mantém a mesma tradução para cada traço compartilhado', () => {
    for (const [entries, titles] of [
      [spells, spellTitles], [perks, perkTitles],
      [classes.flatMap(({ features }) => features), classFeatureTitles],
      [ancestries.flatMap(({ features }) => features), traitTitles],
    ] as const) {
      expect(Object.fromEntries(entries.map(({ id, name }) => [id, name]))).toEqual(titles)
      expect(new Set(entries.map(({ id, name }) => `${id}:${name}`)).size).toBe(Object.keys(titles).length)
      expect(new Set(Object.values(titles)).size).toBe(Object.keys(titles).length)
    }
  })

  it('reconcilia as sete ancestralidades e vinte ocorrências de traços nos dois sentidos', () => {
    expect(ancestries.map(({ page, id, original }) => ({ page, id, original })).sort((a, b) => a.id.localeCompare(b.id)))
      .toEqual(reference.ancestries.map(({ page, id, original }) => ({ page, id, original })).sort((a, b) => a.id.localeCompare(b.id)))
    expect(ancestries.reduce((count, entry) => count + entry.features.length, 0)).toBe(20)
    for (const entry of reference.ancestries) {
      const ancestry = ancestries.find(({ id }) => id === entry.id)
      expect(ancestry?.features.map(identity)).toEqual(entry.featureIds.map((id, index) => `${entry.page}:${id}:${entry.features[index]}`))
      expect(ancestry).toMatchObject({ type: entry.type, size: entry.size })
      expect(ancestry?.trainings ?? []).toEqual(entry.trainings)
      expect(ancestry?.perks ?? []).toEqual(entry.grants)
      ancestry?.features.forEach(translated)
    }
  })

  it('reconcilia 18 classes e 36 habilidades de nível 1 nos dois sentidos', () => {
    expect(classes.map(({ page, id, original }) => ({ page, id, original })).sort((a, b) => a.id.localeCompare(b.id)))
      .toEqual(reference.classes.map(({ page, id, original }) => ({ page, id, original })).sort((a, b) => a.id.localeCompare(b.id)))
    expect(classes.flatMap(({ features }) => features)).toHaveLength(36)
    for (const entry of reference.classes) {
      const heroClass = classes.find(({ id }) => id === entry.id)
      expect(heroClass?.features.map(identity)).toEqual(entry.featureIds.map((id, index) => `${entry.page}:${id}:${entry.features[index]}`))
      expect(heroClass?.trainings).toEqual(entry.trainings)
      expect(heroClass?.recommended).toEqual(entry.recommended)
      expect(heroClass?.casting && [heroClass.casting.spells, heroClass.casting.mana, heroClass.casting.castMax]).toEqual(entry.castingValues)
      expect(heroClass?.casting?.skill).toBe(entry.castSkill)
      expect(heroClass?.casting?.requiredSpell).toBe(entry.requiredSpell)
      expect(heroClass?.casting?.damageBase).toBe(entry.damageBase)
      expect(heroClass?.perks ?? []).toEqual(entry.grants ?? [])
      expect(heroClass?.perkChoice).toBe(entry.perkChoice)
      expect(heroClass?.formulae).toEqual(entry.formulae)
      expect(heroClass?.slotsBonus).toBe(entry.slotsBonus)
      heroClass?.features.forEach(translated)
    }
  })

  it('reconcilia os 109 talentos individuais com página, identidade e número de ocorrências', () => {
    expect(printedPerks.map(identity).sort()).toEqual(reference.perks.map(({ page, id, original }) => `${page}:${id}:${original}`).sort())
    expect(new Set(printedPerks.map(({ id }) => id)).size).toBe(109)
  })

  it('cobre os mesmos textos mecânicos em inglês, incluindo as condições da p. 11', () => {
    const keys = new Set(featureOccurrences.map(({ page, original }) => `${page}:${original}`))
    expect(keys.size).toBe(164) // Darksight is shared by Goblin and Orc on p. 26.
    expect(Object.keys(englishPeopleText).sort()).toEqual([...keys].sort())
    for (const text of Object.values(englishPeopleText)) {
      expect(text.length).toBeGreaterThan(7)
      expect(text).not.toMatch(/\bp\. \d+|Generated for|\bTODO\b/u)
    }
    expect(Object.keys(statusRules).sort()).toEqual([
      'berserk', 'blinded', 'burning', 'charmed', 'confused', 'dazed', 'fatigued', 'frightened', 'incapacitated',
      'invisible', 'paralyzed', 'prone', 'restrained', 'sickened', 'suffocating', 'unconscious', 'vulnerable',
    ])
    expect(statusRules.prone.pt.text).toContain('10 pés')
    expect(statusRules.restrained.en.text).toContain('Speed is 0')
    expect(statusRules.sickened.pt.text).toContain('−2 a cada dado de cura')
  })

  it.each(reference.perks)('$original (p. $page) mantém requisitos e repetição da descrição individual', (source) => {
    const perk = perkById.get(source.id)!
    expect(perk.requires).toEqual(source.requires)
    expect(perk.repeat).toBe(source.repeat)
    expect(perk.choice).toBe(source.choice)
    translated(perk)
  })
})

describe('requisitos atômicos diretamente da descrição individual', () => {
  it.each(reference.perks)('$original aceita uma testemunha e testa cada requisito isoladamente', ({ id, requires }) => {
    const perk = perkById.get(id)!
    expect(perkRequirements(perk, resolution(), allFacts())).toEqual([])

    for (const rule of requires as Requirement[]) {
      const facts = allFacts()
      if (rule.kind === 'stat') {
        facts.attributes[rule.stat] = rule.min - 1
        expect(perkRequirements(perk, resolution(), facts)).toHaveLength(1)
        facts.attributes[rule.stat] = rule.min
        expect(perkRequirements(perk, resolution(), facts)).toEqual([])
        if (rule.min < 7) {
          facts.attributes[rule.stat] = rule.min + 1
          expect(perkRequirements(perk, resolution(), facts)).toEqual([])
        }
      } else if (rule.kind === 'training') {
        for (const id of rule.any) facts.trained.delete(id as Skill)
        expect(perkRequirements(perk, resolution(), facts)).toHaveLength(1)
        for (const branch of rule.any) {
          facts.trained.set(branch as Skill, ['Teste'])
          expect(perkRequirements(perk, resolution(), facts)).toEqual([])
          facts.trained.delete(branch as Skill)
        }
      } else if (rule.kind === 'spell' || rule.kind === 'object-spell') {
        const allowed = rule.kind === 'object-spell' ? ['forge', 'freeze', 'junk', 'mirage'] : rule.any.length ? rule.any : ['blink']
        facts.known.clear()
        if (rule.kind === 'object-spell' || rule.any.length) facts.known.set('amplify', { entry: spellById.get('amplify')!, source: 'Teste' })
        expect(perkRequirements(perk, resolution(), facts)).toHaveLength(1)
        for (const id of allowed) {
          facts.known.set(id, { entry: spellById.get(id)!, source: 'Teste' })
          expect(perkRequirements(perk, resolution(), facts)).toEqual([])
          facts.known.delete(id)
        }
      }
    }
  })

  it('p. 39 retém o treinamento de combate e dispensa Percepção 7 e Detecção no Saque rápido', () => {
    const facts = allFacts()
    facts.attributes.awareness = 2
    facts.trained.delete('detect')
    const perk = perkById.get('quick-draw')!
    expect(perkRequirements(perk, resolution('normal'), facts)).toHaveLength(2)
    expect(perkRequirements(perk, resolution('fighter'), facts)).toEqual([])
    facts.trained.delete('ranged')
    expect(perkRequirements(perk, resolution('fighter'), facts)).toHaveLength(1)
    expect(perkRequirements(perkById.get('tough')!, resolution('fighter'), allFacts())).toHaveLength(1)
  })

  it('p. 43 retém Sobrevivência, dispensando Liderança e Presença do Companheiro animal', () => {
    const facts = allFacts()
    const perk = perkById.get('animal-companion')!
    facts.attributes.presence = 2
    facts.trained.delete('leadership')
    expect(perkRequirements(perk, resolution('normal'), facts)).toHaveLength(2)
    expect(perkRequirements(perk, resolution('hunter'), facts)).toEqual([])
    facts.trained.delete('survival')
    expect(perkRequirements(perk, resolution('hunter'), facts)).toHaveLength(1)
  })

  it('p. 61 mantém conjuntamente Ofício e Misticismo para o Ungidor e não libera qualquer talento', () => {
    const facts = allFacts()
    const perk = perkById.get('salbenist')!
    expect(perkRequirements(perk, resolution('witch'), facts)).toEqual([])
    facts.trained.delete('craft')
    expect(perkRequirements(perk, resolution('witch'), facts)).toHaveLength(1)
    expect(perkRequirements(perkById.get('tough')!, resolution('witch'), allFacts())).toHaveLength(1)
  })

  it('p. 33 dispensa valores mínimos mas preserva o treinamento do talento do Bardo', () => {
    const facts = allFacts()
    const perk = perkById.get('dusted-knuckle')!
    facts.attributes.might = 2
    expect(perkRequirements(perk, resolution(), facts, true)).toEqual([])
    facts.trained.delete('brawl')
    expect(perkRequirements(perk, resolution(), facts, true)).toHaveLength(1)
  })
})

type Grant = 'initial' | 'ancestry' | 'fighter' | 'hunter' | 'witch' | 'bard'
const combat = ['brawl', 'finesse', 'melee', 'ranged']

function perkWitness(id: string, rules: Requirement[], grant: Grant = 'initial'): Decisions {
  const heroClass = grant === 'initial' || grant === 'ancestry' ? 'wizard' : grant
  const classTrainings = reference.classes.find((entry) => entry.id === heroClass)!.trainings as Skill[]
  const bypassOther = grant === 'fighter' || grant === 'hunter'
  const requirements = bypassOther ? [] : rules
  const attributeRule = rules.find((rule) => rule.kind === 'stat')
  const focus = bypassOther || grant === 'bard' ? 'luck' : attributeRule?.stat ?? 'awareness'
  // p. 20: array 5 is 7, 5, 4, 4, 3, 3. Assign its 7 to the required stat.
  const orderedStats = [focus, ...statIds.filter((stat) => stat !== focus)]
  const base = Object.fromEntries(orderedStats.map((stat, index) => [stat, [7, 5, 4, 4, 3, 3][index]]))
  const potential = focus === 'reason' ? 'luck' : 'reason'
  const finalReason = base.reason + Number(potential === 'reason')

  const learned: Skill[] = []
  const trainingRequirements = rules.flatMap((rule) => rule.kind === 'training' ? rule.any : [])
  if (grant === 'fighter' && !trainingRequirements.some((skill) => combat.includes(skill) && classTrainings.includes(skill as Skill))) {
    learned.push(trainingRequirements.find((skill) => combat.includes(skill)) as Skill)
  }
  for (const rule of requirements) {
    if (rule.kind === 'training' && !rule.any.some((skill) => classTrainings.includes(skill as Skill))) {
      learned.push(rule.any[0] as Skill)
    }
  }
  const trainingSlots = 1 + Math.ceil(finalReason / 2) // pp. 20 and 23
  const rankedTraining = [...new Set([...learned, ...skillIds.filter((skill) => !classTrainings.includes(skill))])]
  const training = rankedTraining.slice(0, trainingSlots)
  const [ancestryTraining, ...reasonTraining] = training

  const acquiredSpells = new Set<string>()
  for (const rule of requirements) {
    if (rule.kind === 'spell' && rule.any.length) acquiredSpells.add(rule.any[0])
    if (rule.kind === 'spell' && !rule.any.length) acquiredSpells.add('burn')
    if (rule.kind === 'object-spell') acquiredSpells.add('forge')
  }
  const supportingSpell = [...acquiredSpells][0]
  for (const spell of ['amplify', 'burn', 'guide', 'mend']) acquiredSpells.add(spell)

  const fillerSkills = rankedTraining.slice(trainingSlots)
  const perk: PerkDecision = { id }
  if (id === 'advancement') perk.variant = 'presence'
  if (id === 'new-training') perk.variant = fillerSkills[2]
  if (id === 'magical-secret') perk.variant = 'polymorph'
  if (id === 'cryptozoologist') perk.variant = 'beast'
  const decisions: Record<string, PerkDecision> = {
    initial: grant === 'bard' && supportingSpell ? { id: 'magical-secret', variant: supportingSpell } : { id: 'new-training', variant: fillerSkills[0] },
    ancestry: { id: 'new-training', variant: fillerSkills[1] },
    [grant === 'initial' || grant === 'ancestry' ? grant : `class-${grant}`]: perk,
  }
  const knownSpells = heroClass === 'wizard' || heroClass === 'witch' ? [...acquiredSpells].slice(0, 4) : []

  return {
    ...initialDecisions, name: `Teste ${id}`, ancestry: 'human', heroClass, array: 4, base, potential,
    ancestryTraining, trainings: Object.fromEntries(reasonTraining.map((skill, index) => [index, skill])),
    spells: Object.fromEntries(knownSpells.map((spell, index) => [`class-${index + 1}`, spell])),
    perks: decisions,
    purchases: [{ id: 'light-armor', quantity: 1 }], armor: 'light-armor',
  }
}

describe('aquisição completa e exportação, uma testemunha para cada talento da fonte', () => {
  it.each(reference.perks)('$original (p. $page) pode ser adquirido e exportado no nível 1', ({ id, requires }) => {
    const state = perkWitness(id, requires as Requirement[])
    const sheet = deriveCharacter(state)
    expect(sheet.issues).toEqual([])
    expect(sheet.perks.find(({ slot }) => slot === 'initial')?.entry.id).toBe(id)
    const perk = perkById.get(id)!
    const json = JSON.parse(serializeSheet(state))
    expect(json.habilidades.talentos).toContainEqual(expect.objectContaining({ id, vaga: 'initial', nome: nameInLanguage(perk, false), efeito: perk.text }))
    const english = JSON.parse(serializeSheet(state, true))
    expect(english.habilidades.talentos).toContainEqual(expect.objectContaining({
      id, vaga: 'initial', nome: nameInLanguage(perk, true), efeito: englishPeopleText[`${perk.page}:${perk.original}`],
    }))
  })

  it.each(reference.perks)('$original (p. $page) entra na prévia e no avanço ao nível 3', ({ id, requires }) => {
    const witness = perkWitness(id, requires as Requirement[])
    const perk = witness.perks.initial
    const witnessSheet = deriveCharacter(witness)
    const extraTraining = skillIds.find((skill) => !witnessSheet.trainings.has(skill))
    const starting = { ...witness, perks: { ...witness.perks, initial: { id: 'new-training', variant: extraTraining } } }
    const stat = deriveCharacter(starting, {}).previewChoices!.statOptions
      .find((option) => option !== 'reason' && option !== perk.variant)
    const second = advanceLevel(starting, 2, { stat })
    expect(deriveCharacter(second)).toMatchObject({ ready: true, level: 2 })

    const options = deriveCharacter(second, {}).previewChoices!
    expect(options.perks.find(({ field }) => field === 'perk')?.options.map((entry) => entry.id)).toContain(id)
    const spell = options.spellOptions.find((entry) => id !== 'magical-secret' || entry.id !== perk.variant)?.id
    const choices = { perk, spell }
    expect(deriveCharacter(second, choices).issues).toEqual([])

    const third = advanceLevel(second, 3, choices)
    expect(deriveCharacter(third)).toMatchObject({ ready: true, level: 3 })
    const exported = JSON.parse(serializeSheet(third))
    expect(exported.habilidades.talentos).toContainEqual(expect.objectContaining({ id, vaga: 'level-3' }))
  })
})

const sourceGrants = ['ancestry', 'fighter', 'hunter', 'witch', 'bard'] as const
const choicesByGrant = sourceGrants.flatMap((grant) => reference.perks.flatMap(({ id, original, requires }) => {
  const skills = requires.flatMap((rule) => rule.kind === 'training' ? rule.any : [])
  if (grant === 'fighter' && !skills.some((skill) => combat.includes(skill))) return []
  if (grant === 'hunter' && !skills.includes('survival')) return []
  if (grant === 'witch' && !skills.includes('mysticism')) return []
  return [{ grant, id, original, requires, slot: grant === 'ancestry' ? grant : `class-${grant}` }]
}))

describe('concessões de escolha de Aptidão, estilo de combate, Sobrevivencialista, Ocultista e Versado', () => {
  it('reconcilia o conjunto de talentos disponível em cada fonte de escolha', () => {
    expect(sourceGrants.map((grant) => choicesByGrant.filter((choice) => choice.grant === grant).length)).toEqual([109, 30, 7, 13, 109])
    const facts = allFacts()
    for (const grant of sourceGrants) {
      const mode = grant === 'ancestry' || grant === 'bard' ? 'normal' : grant
      const actual = printedPerks.filter((perk) => perkRequirements(perk, resolution(mode), facts, grant === 'bard').length === 0)
      expect(actual.map(({ id }) => id).sort(), grant).toEqual(choicesByGrant.filter((row) => row.grant === grant).map(({ id }) => id).sort())
    }
  })

  it.each(choicesByGrant)('$grant admite $original na vaga correta com escolhas legais sem autofill', ({ grant, id, requires, slot }) => {
    const state = perkWitness(id, requires as Requirement[], grant)
    expect(deriveCharacter(state).issues).toEqual([])
    const exported = JSON.parse(serializeSheet(state))
    expect(exported.habilidades.talentos).toContainEqual(expect.objectContaining({ id, vaga: slot }))
  })
})

describe('escolhas internas de Aprimorar atributo e Treinamento adicional', () => {
  it.each(['might', 'dexterity', 'awareness', 'reason', 'presence', 'luck'] as const)('p. 64 aumenta %s em 1 e perde o bônus ao remover a fonte', (variant) => {
    const state = perkWitness('advancement', [])
    if (variant === 'awareness') {
      state.base = { ...state.base, awareness: 5, might: 7 }
    }
    state.perks.initial = { id: 'advancement', variant }
    const before = (state.base[variant] ?? 0) + Number(state.potential === variant)
    const sheet = deriveCharacter(state)
    expect(sheet.issues).toEqual([])
    expect(sheet.attributes[variant]).toBe(before + 1)
    expect(JSON.parse(serializeSheet(state)).escolhas.talentos.initial).toEqual({ id: 'advancement', variant })
    expect(deriveCharacter({ ...state, perks: { ancestry: state.perks.ancestry } }).attributes[variant]).toBe(before)
  })

  it('p. 64 recusa aumentar um atributo que já alcançou 7', () => {
    const state = perkWitness('advancement', [])
    state.perks.initial = { id: 'advancement', variant: 'awareness' }
    const sheet = deriveCharacter(state)
    expect(sheet.attributes.awareness).toBe(7)
    expect(sheet.issues).toContainEqual(expect.objectContaining({ field: 'perk-initial' }))
    expect(() => serializeSheet(state)).toThrow('pendências')
  })

  const printedSkills = [
    'melee', 'brawl', 'finesse', 'sneak', 'detect', 'mysticism', 'survival', 'ranged',
    'arcana', 'craft', 'medicine', 'influence', 'leadership', 'performance',
  ] as const

  it.each(printedSkills)('p. 70 concede %s quando a perícia ainda está disponível', (variant) => {
    const state = perkWitness('new-training', [])
    const wizardTraining: Skill[] = ['arcana', 'craft', 'mysticism']
    const barbarianTraining: Skill[] = ['melee', 'survival']
    const needsBarbarian = wizardTraining.includes(variant)
    const fixed = needsBarbarian ? barbarianTraining : wizardTraining
    const remaining = printedSkills.filter((skill) => skill !== variant && !fixed.includes(skill))
    // Razão 4 sobe a 5 pelo Grande potencial, então há três treinos de Razão.
    const [aptitude, first, second, third, extra] = remaining
    state.heroClass = needsBarbarian ? 'barbarian' : 'wizard'
    if (needsBarbarian) state.spells = {}
    state.ancestryTraining = aptitude
    state.trainings = { 0: first, 1: second, 2: third }
    state.perks = { initial: { id: 'new-training', variant }, ancestry: { id: 'new-training', variant: extra } }
    const sheet = deriveCharacter(state)
    expect(sheet.issues).toEqual([])
    expect(sheet.trainings.get(variant)).toEqual(['Treinamento adicional'])
    expect(JSON.parse(serializeSheet(state)).escolhas.talentos.initial).toEqual({ id: 'new-training', variant })
    expect(deriveCharacter({ ...state, perks: { ancestry: state.perks.ancestry } }).trainings.has(variant)).toBe(false)
  })
})
