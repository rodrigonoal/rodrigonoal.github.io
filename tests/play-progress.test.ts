import { expect, it } from 'vitest'
import classReference from '../src/catalog/class-reference.json'
import { classes, perks } from '../src/catalog/people'
import { confirmAdvance } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import { coin } from '../src/domain/choices'
import type { Decisions } from '../src/domain/choices'
import { playResources, initialPlay } from '../src/domain/play'
import { classGrowth, initialProgress, isProgressState, maxHpForLevel, recordProgress, xpQuestions, xpToAdvance } from '../src/domain/progress'
import type { LevelChoices } from '../src/domain/progress'
import { buyer } from './fixtures/purchases'

it('confere o custo das quatro cadências na p. 27, inclusive além do nível 10', () => {
  expect([2, 3, 10, 11].map((level) => xpToAdvance('quick', level))).toEqual([5, 5, 5, 5])
  expect([2, 3, 10, 11].map((level) => xpToAdvance('normal', level))).toEqual([10, 15, 50, 55])
  expect([2, 3, 10, 11].map((level) => xpToAdvance('epic', level))).toEqual([14, 21, 70, 77])
  expect([2, 3, 10, 11].map((level) => xpToAdvance('saga', level))).toEqual([20, 30, 100, 110])
  expect(xpToAdvance('normal', 1)).toBeNull()
  expect(xpToAdvance('saga', Number.MAX_SAFE_INTEGER)).toBeNull()
})

it('soma uma vez cada resposta por sessão e limita o Destino aos seus nove marcos', () => {
  expect(recordProgress(initialProgress, { type: 'session', answers: ['quest'] })).toBe(initialProgress)
  let state = recordProgress(initialProgress, { type: 'method', method: 'normal' })
  state = recordProgress(state, { type: 'session', answers: ['discovery', 'hindered', 'discovery'] })
  expect(state.xp).toBe(2)
  for (let session = 0; session < 500; session++) state = recordProgress(state, { type: 'session', answers: xpQuestions })
  expect(state.xp).toBe(3002)
  state = recordProgress(state, { type: 'method', method: 'destiny' })
  expect(recordProgress(state, { type: 'session', answers: xpQuestions })).toBe(state)
  for (let milestone = 0; milestone < 13; milestone++) state = recordProgress(state, { type: 'milestone' })
  expect(state).toEqual({ method: 'destiny', xp: 3002, milestones: 9 })
  expect(isProgressState(state)).toBe(true)
  expect(isProgressState({ ...state, milestones: 10 })).toBe(false)
  expect(recordProgress(state, { type: 'milestone' })).toBe(state)
})

it('reproduz as tabelas de conjuração, fórmulas e Ataque furtivo para todas as classes do livro', () => {
  type Row = { level: number; casting?: number[]; alchemy?: number[]; sneakAttack?: string }
  for (const entry of classes) {
    const table: Row[] = classReference[entry.id as keyof typeof classReference].progression
    expect(table.map(({ level }) => level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    for (const row of table) {
      const { casting, formulae, sneakAttackDice } = classGrowth(entry, row.level)
      expect(casting && [casting.spells, casting.mana, casting.castMax]).toEqual(row.casting)
      expect(formulae && [formulae.count, formulae.maxSilver * coin.silver]).toEqual(row.alchemy)
      expect(sneakAttackDice === undefined ? undefined : `${sneakAttackDice}d4`).toEqual(row.sneakAttack)
    }
  }
})

it('calcula ganhos além do nível 10 e aplica cada ocorrência de Resistente ao nível atual', () => {
  const byId = (id: string) => classes.find((entry) => entry.id === id)!
  expect(classGrowth(byId('druid'), 13).casting).toMatchObject({ spells: 6, mana: 26, castMax: 8 })
  expect(classGrowth(byId('wizard'), 13).casting).toMatchObject({ spells: 10, mana: 52, castMax: 15 })
  expect(classGrowth(byId('alchemist'), 13).formulae).toEqual({ count: 8, maxSilver: 650 })
  expect(classGrowth(byId('rogue'), 13).sneakAttackDice).toBe(5)
  expect(maxHpForLevel(7, 13, 2)).toBe(117)
  expect(maxHpForLevel(undefined, 13, 2)).toBeNull()
})

it('confirma o avanço uma vez, consome o XP exato e preserva os recursos atuais', () => {
  const state: Decisions = {
    ...buyer,
    progress: { method: 'normal', xp: 11, milestones: 0 },
    play: { ...initialPlay, hp: 2, luck: 1, fatigue: 2 },
  }
  expect(deriveCharacter(state).issues).toEqual([])
  expect(confirmAdvance(state, 2, {})).toBe(state)
  expect(confirmAdvance(state, 3, { stat: 'might' })).toBe(state)
  const next = confirmAdvance(state, 2, { stat: 'might' })
  expect(next.progress).toEqual({
    method: 'normal', xp: 1, milestones: 0, advances: [{ method: 'normal', choices: { stat: 'might' } }],
  })
  const sheet = deriveCharacter(next)
  expect(sheet).toMatchObject({ ready: true, level: 2, hp: 10, attributes: { might: 5 } })
  expect(sheet.features.map(({ original }) => original)).toContain('Wall')
  expect(playResources(next.play!, sheet)).toMatchObject({ hp: 2, maxHp: 10, luck: 1 })
  expect(next.play?.fatigue).toBe(2)
  expect(confirmAdvance(next, 2, { stat: 'might' })).toBe(next)
  expect(confirmAdvance(next, 3, { perk: { id: 'pack-mule' } })).toBe(next)
})

it('gasta um marco de Destino somente com escolhas válidas e preserva o saldo de XP', () => {
  const state: Decisions = { ...buyer, progress: { method: 'destiny', xp: 4, milestones: 1 } }
  const next = confirmAdvance(state, 2, { stat: 'luck' })
  expect(deriveCharacter(next).level).toBe(2)
  expect(next.progress).toMatchObject({ xp: 4, milestones: 1, advances: [{ method: 'destiny' }] })
  expect(confirmAdvance(next, 3, { perk: { id: 'pack-mule' } })).toBe(next)
  expect(isProgressState(next.progress)).toBe(true)
  expect(isProgressState({ ...next.progress, milestones: 0 })).toBe(false)
})

it('valida o treino de Razão e libera um talento que exige o feitiço aprendido no mesmo nível', () => {
  const wizard: Decisions = {
    ...buyer,
    heroClass: 'wizard',
    perks: { initial: { id: 'resourceful' } },
    spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
    progress: { method: 'quick', xp: 15, milestones: 0 },
    play: { ...initialPlay, mana: 1 },
  }
  expect(deriveCharacter(wizard).issues).toEqual([])
  const second = confirmAdvance(wizard, 2, { stat: 'reason' })
  expect(deriveCharacter(second).level).toBe(2)
  const perk = { id: 'infesting-burst' }
  expect(confirmAdvance(second, 3, { spell: 'burn', perk })).toBe(second)
  expect(confirmAdvance(second, 3, { spell: 'animate', perk })).toBe(second)
  const third = confirmAdvance(second, 3, { spell: 'raise', perk })
  const sheet = deriveCharacter(third)
  expect(sheet).toMatchObject({ ready: true, level: 3, mana: 12 })
  expect(sheet.spells.map(({ entry }) => entry.id)).toContain('raise')
  expect(sheet.countPerk(perk.id)).toBe(1)
  expect(third.play?.mana).toBe(1)
  expect(confirmAdvance(third, 4, { stat: 'reason', training: 'survival' })).toBe(third)
  const fourth = confirmAdvance(third, 4, { stat: 'reason', training: 'brawl' })
  expect(deriveCharacter(fourth).trainings.has('brawl')).toBe(true)
  expect(deriveCharacter(fourth).level).toBe(4)
})

it('permite um talento inicial genérico quando ancestralidade ou classe ainda concede um feitiço', () => {
  const initialPerks = (choices: Decisions) => {
    const sheet = deriveCharacter(choices)
    const slot = sheet.perkSlots.find(({ id }) => id === 'initial')!
    return perks.filter((entry) => sheet.perkReasons(entry, slot).length === 0).map(({ id }) => id)
  }
  expect(initialPerks(buyer)).not.toContain('quality-assurance')
  for (const choices of [{ ...buyer, heroClass: 'wizard' }, { ...buyer, ancestry: 'elf', elfSkill: 'arcana' as const }]) {
    expect(initialPerks(choices)).toContain('quality-assurance')
    expect(initialPerks(choices)).not.toContain('abjurer')
    expect(initialPerks(choices)).not.toContain('instant-weapon')
    expect(deriveCharacter({ ...choices, perks: { initial: { id: 'quality-assurance' } } }))
      .toMatchObject({ ready: false })
  }
  const elf = { ...buyer, ancestry: 'elf', elfSkill: 'arcana' as const }
  expect(initialPerks({ ...elf, spells: { elf: 'ward' } })).toContain('abjurer')
  const withTalent = deriveCharacter({ ...elf, spells: { elf: 'ward' }, perks: { initial: { id: 'quality-assurance' } } })
  expect(withTalent.countPerk('quality-assurance')).toBe(1)
  expect(withTalent.spells.map(({ entry }) => entry.id)).toContain('ward')
})

it('reconstitui 59 avanços consecutivos respeitando limites, repetições e saldo', () => {
  let state: Decisions = { ...buyer, progress: { method: 'quick', xp: 295, milestones: 0 } }
  for (let level = 2; level <= 60; level++) {
    const options = deriveCharacter(state, {}).previewChoices!
    const choices: LevelChoices = level % 2 === 0
      ? { stat: options.statOptions[0] }
      : { perk: { id: options.perks[0].options.some(({ id }) => id === 'tough') ? 'tough' : 'pack-mule' } }
    const withStat = deriveCharacter(state, choices).previewChoices!
    if (withStat.trainingOptions.length) choices.training = withStat.trainingOptions[0]
    const next = confirmAdvance(state, level, choices)
    expect(deriveCharacter(next).issues).toEqual([])
    expect(deriveCharacter(next).level).toBe(level)
    expect(next.progress?.xp).toBe(5 * (60 - level))
    state = next
  }
  const restored = deriveCharacter(JSON.parse(JSON.stringify(state)))
  expect(Object.values(restored.attributes)).toEqual([7, 7, 7, 7, 7, 7])
  expect(restored.countPerk('tough')).toBeGreaterThan(1)
  expect(restored.hp).toBe((7 + restored.countPerk('tough')) * 60)
  expect(state.play).toBeUndefined()
})
