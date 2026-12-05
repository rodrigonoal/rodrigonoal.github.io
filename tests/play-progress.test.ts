import { expect, it } from 'vitest'
import classReference from '../src/catalog/class-reference.json'
import { classes, perks } from '../src/catalog/people'
import { advanceLevel, confirmAdvance } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import { coin } from '../src/domain/choices'
import type { Decisions } from '../src/domain/choices'
import { currentResources } from '../src/domain/sheet-tracking'
import { classGrowth, initialProgress, isProgressState, maxHpForLevel, recordProgress, xpToAdvance } from '../src/domain/progress'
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

it('registra diretamente XP e Destino e rejeita totais inválidos ou já usados', () => {
  let state = recordProgress(initialProgress, { type: 'xp', total: 17 })
  expect(recordProgress(state, { type: 'xp', total: -1 })).toBe(state)
  expect(recordProgress(state, { type: 'xp', total: 2.5 })).toBe(state)
  expect(recordProgress(state, { type: 'milestones', total: 1 })).toBe(state)
  state = recordProgress(state, { type: 'xp', total: 15 })
  state = recordProgress(state, { type: 'method', method: 'destiny' })
  state = recordProgress(state, { type: 'milestones', total: 9 })
  expect(state).toEqual({ method: 'destiny', xp: 15, milestones: 9 })
  expect(isProgressState(state)).toBe(true)
  expect(recordProgress(state, { type: 'milestones', total: 10 })).toBe(state)
  const next = confirmAdvance({ ...buyer, progress: state }, 2, { stat: 'might' })
  expect(recordProgress(next.progress!, { type: 'milestones', total: 0 })).toBe(next.progress)
  expect(recordProgress(next.progress!, { type: 'milestones', total: 1 }).milestones).toBe(1)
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
    tracking: { hp: 2, luck: 1, fatigue: 2 },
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
  expect(currentResources(sheet, next.tracking)).toMatchObject({ hp: 2, maxHp: 10, luck: 1 })
  expect(next.tracking?.fatigue).toBe(2)
  expect(confirmAdvance(next, 2, { stat: 'might' })).toBe(next)
  expect(confirmAdvance(next, 3, { perk: { id: 'pack-mule' } })).toBe(next)
})

it('confirma o avanço manual com zero XP e conserva o histórico e a meta de um rascunho antigo', () => {
  const first = advanceLevel(buyer, 2, { stat: 'might' })
  expect(first.progress).toEqual({ xp: 0, milestones: 0, advances: [{ method: 'manual', choices: { stat: 'might' } }] })
  const previous = { ...first, progress: { ...first.progress!, method: 'custom' as const, targetXp: 7, xp: 2 } }
  const second = advanceLevel(previous, 3, { perk: { id: 'pack-mule' } })
  expect(second.progress).toMatchObject({ xp: 2, targetXp: 7, method: 'custom', advances: [
    { method: 'manual', choices: { stat: 'might' } }, { method: 'manual', choices: { perk: { id: 'pack-mule' } } },
  ] })
  expect(isProgressState(second.progress)).toBe(true)
  expect(advanceLevel(second, 3, { perk: { id: 'pack-mule' } })).toBe(second)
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

it('registra o ritmo de XP definido pela mesa e exige nova meta antes do próximo avanço', () => {
  const progress = { method: 'custom' as const, xp: 17, milestones: 0 }
  const before = { ...buyer, progress }
  expect(confirmAdvance(before, 2, { stat: 'might' })).toBe(before)
  expect(recordProgress(progress, { type: 'target', total: 0 })).toBe(progress)
  const configured = { ...before, progress: recordProgress(progress, { type: 'target', total: 12 }) }
  const advanced = confirmAdvance(configured, 2, { stat: 'might' })
  expect(advanced.progress).toEqual({ method: 'custom', xp: 5, milestones: 0, advances: [
    { method: 'custom', xpCost: 12, choices: { stat: 'might' } },
  ] })
  expect(isProgressState(advanced.progress)).toBe(true)
  expect(confirmAdvance(advanced, 3, { perk: { id: 'pack-mule' } })).toBe(advanced)
})

it('valida o treino de Razão e libera um talento que exige o feitiço aprendido no mesmo nível', () => {
  const wizard: Decisions = {
    ...buyer,
    heroClass: 'wizard',
    perks: { initial: { id: 'resourceful' } },
    spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
    progress: { method: 'quick', xp: 15, milestones: 0 },
    tracking: { mana: 1 },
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
  expect(third.tracking?.mana).toBe(1)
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

it('limita novos avanços ao nível 10 e reconstitui rascunhos antigos de nível maior', () => {
  let state: Decisions = { ...buyer, progress: { method: 'quick', xp: 60, milestones: 0 } }
  for (let level = 2; level <= 12; level++) {
    const options = deriveCharacter(state, {}).previewChoices!
    const choices: LevelChoices = level % 2 === 0
      ? { stat: options.statOptions[0] }
      : { perk: { id: options.perks[0].options.some(({ id }) => id === 'tough') ? 'tough' : 'pack-mule' } }
    const withStat = deriveCharacter(state, choices).previewChoices!
    if (withStat.trainingOptions.length) choices.training = withStat.trainingOptions[0]
    const next = confirmAdvance(state, level, choices)
    if (level <= 10) {
      expect(next.progress?.xp).toBe(60 - (level - 1) * 5)
      state = next
    } else {
      expect(next).toBe(state)
      state = { ...state, progress: { ...state.progress!, advances: [
        ...state.progress!.advances!, { method: 'quick', choices },
      ] } }
    }
    expect(deriveCharacter(state).issues).toEqual([])
    expect(deriveCharacter(state).level).toBe(level)
  }
  const restored = deriveCharacter(JSON.parse(JSON.stringify(state)))
  expect(restored).toMatchObject({ ready: true, level: 12 })
  expect(restored.countPerk('tough')).toBeGreaterThan(1)
  expect(currentResources(restored, state.tracking).hp).toBe(4)
})
