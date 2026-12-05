import { describe, expect, it } from 'vitest'
import { confirmAdvance } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { applyPlayAction, initialPlay, isPlayState, playResources, recoveryOptions, trackedConditions } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'

const caster = { ...buyer, heroClass: 'magus', ancestry: 'halfling', resistance: '' as const,
  trainings: { 0: 'brawl' as const, 1: 'survival' as const },
  spells: { 'class-1': 'burn', 'class-2': 'ward' } }
const sheet = deriveCharacter(caster)

function playNext(...actions: PlayAction[]) {
  return actions.reduce((state, action) => applyPlayAction(state, sheet, action), initialPlay)
}

describe('Recursos durante a sessão no Alpha 4', () => {
  it('limita cura e Mana aos máximos e permite que Sorte acumulada supere o atributo', () => {
    expect(sheet.ready).toBe(true)
    expect(playResources(initialPlay, sheet)).toMatchObject({ hp: 4, maxHp: 4, mana: 2, luck: 4 })
    const spent = playNext({ type: 'damage', amount: 2 }, { type: 'spend-mana', amount: 1 }, { type: 'luck', delta: 1 })
    expect(spent).toMatchObject({ hp: 2, mana: 1, luck: 5 })
    expect(applyPlayAction(spent, sheet, { type: 'spend-mana', amount: 2 })).toBe(spent)
    expect(applyPlayAction(spent, sheet, { type: 'restore-mana', amount: 15 }).mana).toBe(2)
    expect(applyPlayAction(spent, sheet, { type: 'heal', amount: 15 }).hp).toBe(4)
  })

  it('usa Pausa uma vez por Jornada e recupera PV ou Fadiga conforme os PV antes do Descanso', () => {
    const injured = playNext({ type: 'fatigue', delta: 1 }, { type: 'damage', amount: 2 }, { type: 'breather', food: true },
      { type: 'damage', amount: 2 }, { type: 'spend-mana', amount: 2 }, { type: 'luck', delta: -1 })
    expect(applyPlayAction(injured, sheet, { type: 'breather', food: true })).toBe(injured)
    expect(applyPlayAction(injured, sheet, { type: 'next-shift' }).breatherUsed).toBe(false)
    const rested = applyPlayAction(injured, sheet, { type: 'rest' })
    expect(rested).toMatchObject({ hp: 4, mana: 2, luck: 5, fatigue: 1, breatherUsed: false })
    expect(applyPlayAction(rested, sheet, { type: 'rest' }).fatigue).toBe(0)
  })

  it('leva Fadiga ao inventário e limita Vigor sem fim a uma remoção por dia', () => {
    const sturdy = deriveCharacter({ ...buyer, perks: { initial: { id: 'endless-stamina' } } })
    expect(sturdy.countPerk('endless-stamina')).toBe(1)
    const fatigue = playNext(...Array.from({ length: 3 }, (): PlayAction => ({ type: 'fatigue', delta: 1 })))
    const loaded = deriveCharacter({ ...caster, play: fatigue })
    expect(loaded.gear.occupied).toBe((sheet.gear.occupied ?? 0) + 3)
    expect(playResources(fatigue, loaded).rushBlocked).toBe(true)
    expect(playResources(fatigue, sturdy).rushBlocked).toBe(false)
    const relieved = applyPlayAction(fatigue, sturdy, { type: 'breather', food: false, stamina: true })
    expect(relieved.fatigue).toBe(2)
    expect(applyPlayAction(relieved, sturdy, { type: 'breather', food: false, stamina: true })).toBe(relieved)
    const nextDay = applyPlayAction(relieved, sturdy, { type: 'next-day' })
    expect(applyPlayAction(nextDay, sturdy, { type: 'breather', food: false, stamina: true }).fatigue).toBe(1)
  })

  it('trata morte por Fadiga, retorno autorizado e Proteção do Enredo no momento da queda', () => {
    const exhausted = playNext(...Array.from({ length: 5 }, (): PlayAction => ({ type: 'fatigue', delta: 1 })))
    expect(playResources(exhausted, sheet)).toMatchObject({ hp: 0, maxHp: 0, dead: true })
    expect(applyPlayAction(exhausted, sheet, { type: 'rest' })).toBe(exhausted)
    expect(applyPlayAction(exhausted, sheet, { type: 'heal', amount: 1 })).toBe(exhausted)
    expect(applyPlayAction(exhausted, sheet, { type: 'revive', amount: 1 })).toBe(exhausted)
    const recovered = applyPlayAction(exhausted, sheet, { type: 'fatigue', delta: -1 })
    expect(playResources(recovered, sheet)).toMatchObject({ hp: 0, maxHp: 4, dead: true })
    expect(applyPlayAction(recovered, sheet, { type: 'revive', amount: 1 }).hp).toBe(1)

    const fallen = playNext({ type: 'allow-plot-armor', enabled: true }, { type: 'damage', amount: 4 })
    expect(fallen).toMatchObject({ hp: 0, plotArmorPending: true })
    expect(applyPlayAction(fallen, sheet, { type: 'plot-armor' })).toMatchObject({ hp: 3, luck: 3, plotArmorPending: false })
    const accepted = applyPlayAction(fallen, sheet, { type: 'accept-death' })
    expect(applyPlayAction(accepted, sheet, { type: 'plot-armor' })).toBe(accepted)
  })

  it('aplica condições compostas e distingue danos separados de um único dano que encerra Concentração', () => {
    const toughCaster = deriveCharacter({ ...caster, ancestry: 'dwarf', base: { ...caster.base, might: 6, dexterity: 4 } })
    const focused = applyPlayAction(initialPlay, toughCaster, { type: 'focus', spell: 'ward' })
    expect(focused.focuses).toEqual(['ward'])
    const twoHits = applyPlayAction(applyPlayAction(focused, toughCaster, { type: 'damage', amount: 3 }), toughCaster, { type: 'damage', amount: 2 })
    expect(twoHits.focuses).toEqual(['ward'])
    expect(applyPlayAction(focused, toughCaster, { type: 'damage', amount: 5 }).focuses).toBeUndefined()
    const unconscious = applyPlayAction(focused, toughCaster, { type: 'add-condition', id: 'unconscious' })
    expect(playResources(unconscious, toughCaster)).toMatchObject({ canFocus: false, speed: 0, rushBlocked: true })
    expect([...playResources(unconscious, toughCaster).conditions]).toEqual(['unconscious', 'blinded', 'prone', 'incapacitated', 'vulnerable'])
    expect(unconscious.focuses).toBeUndefined()
    expect(applyPlayAction(unconscious, toughCaster, { type: 'focus', spell: 'ward' })).toBe(unconscious)
  })

  it('mantém feitiços simultâneos do Mago, com custo e encerramento individuais', () => {
    const ready: Decisions = {
      ...buyer, heroClass: 'wizard', perks: { initial: { id: 'resourceful' } },
      base: { ...buyer.base, might: 6, dexterity: 4 },
      spells: { 'class-1': 'ward', 'class-2': 'burn', 'class-3': 'sleep', 'class-4': 'light' },
      progress: { method: 'quick', xp: 5, milestones: 0 },
    }
    const wizard1 = deriveCharacter(ready)
    expect(wizard1.issues).toEqual([])
    const advanced = confirmAdvance(ready, 2, { stat: 'dexterity' })
    const wizard = deriveCharacter(advanced)
    expect(wizard.level).toBe(2)
    const legacy = { ...initialPlay, mana: 3, focus: 'ward' }
    expect(playResources(legacy, wizard).focuses.map(({ id }) => id)).toEqual(['ward'])
    expect(playResources(legacy, wizard1).focusLimit).toBe(1)
    const addBurn = { type: 'focus', spell: 'burn' } as const
    expect(applyPlayAction(legacy, wizard1, addBurn).focuses).toEqual(['burn'])
    const both = applyPlayAction(legacy, wizard, addBurn)
    expect(both).toMatchObject({ focus: undefined, focuses: ['ward', 'burn'] })
    expect(isPlayState({ ...both, focuses: ['ward', 'ward'] })).toBe(false)
    expect(applyPlayAction(both, wizard, { type: 'focus', spell: 'sleep' })).toBe(both)
    const lostOne = applyPlayAction(both, wizard, { type: 'maintain-focus', spell: 'burn', outcome: 'failed' })
    expect(lostOne).toMatchObject({ mana: 2, focuses: ['ward'] })
    const maintained = applyPlayAction(lostOne, wizard, { type: 'maintain-focus', spell: 'ward', outcome: 'passed' })
    expect(maintained).toMatchObject({ mana: 1, focuses: ['ward'] })
    expect(applyPlayAction({ ...maintained, mana: 0 }, wizard,
      { type: 'maintain-focus', spell: 'ward', outcome: 'mana' })).toMatchObject({ mana: 0, focuses: undefined })
    expect(applyPlayAction(both, wizard, { type: 'release-focus', spell: 'ward' }).focuses).toEqual(['burn'])
    expect(applyPlayAction(both, wizard, { type: 'damage', amount: 5 }).focuses).toBeUndefined()
    const dazed = applyPlayAction(lostOne, wizard, { type: 'add-condition', id: 'dazed' })
    expect(applyPlayAction(dazed, wizard, addBurn)).toBe(dazed)
    expect(applyPlayAction(dazed, wizard, { ...addBurn, usesAction: true }).focuses).toEqual(['ward', 'burn'])

    const exported = JSON.parse(serializeSheet({ ...advanced, play: both }, true))
    expect(exported.recursos.feiticosEmConcentracao).toEqual([{ id: 'ward', nome: 'Ward' }, { id: 'burn', nome: 'Burn' }])
    expect(serializeMarkdown({ ...advanced, play: both }, true)).toContain('**Focus** · Ward · Burn')
    for (const [level, limit] of [[5, 2], [6, 3], [9, 3], [10, 4], [14, 5], [30, 9]]) {
      expect(playResources(initialPlay, { ...wizard, level }).focusLimit).toBe(limit)
    }
  })

  it('acompanha Mana de um elfo Ladino com Segredo de Mana sem atribuir a ele o limite de uma classe conjuradora', () => {
    const rogue = deriveCharacter({ ...buyer, ancestry: 'elf', heroClass: 'rogue', resistance: '', ancestryTraining: 'arcana', elfSkill: 'arcana',
      trainings: { 0: 'brawl', 1: 'survival' },
      spells: { elf: 'ward' }, perks: { initial: { id: 'secret-of-mana' } } })
    expect(rogue.issues).toEqual([])
    expect(rogue.mana).toBe(2)
    expect(rogue.castMax).toBe(1)
    const empty = applyPlayAction(initialPlay, rogue, { type: 'spend-mana', amount: 2 })
    expect(playResources(empty, rogue).mana).toBe(0)
    expect(applyPlayAction(empty, rogue, { type: 'restore-mana', amount: 5 }).mana).toBe(2)
    expect(applyPlayAction(empty, rogue, { type: 'rest' }).luck).toBe(rogue.luck)
  })

  it.each([
    ['merchant', 2, 6, 14],
    ['rogue', 4, 8, 12],
  ] as const)('aplica Sorte de %s após os níveis corretos e acumula com a Sorte do Hobbit', (heroClass, first, second, beyond) => {
    let decisions: Decisions = {
      ...buyer, heroClass, ancestry: 'halfling', resistance: '',
      trainings: { 0: 'brawl', 1: 'survival' },
      progress: { method: 'quick', xp: 75, milestones: 0 },
    }
    expect(deriveCharacter(decisions).issues).toEqual([])
    for (let level = 1; level <= beyond; level++) {
      if (level > 1) {
        const preview = deriveCharacter(decisions, {})
        decisions = confirmAdvance(decisions, level, level % 2 === 0
          ? { stat: preview.previewChoices?.statOptions.find((stat) => stat !== 'reason') }
          : { perk: { id: 'pack-mule' } })
      }
      const current = deriveCharacter(decisions)
      expect(current.level).toBe(level)
      const state = { ...initialPlay, hp: current.hp!, luck: 1 }
      const bonus = level >= first ? 1 : 0
      const afterBreather = applyPlayAction(state, current, { type: 'breather', food: false })
      expect(afterBreather).toMatchObject({ luck: 1 + bonus, breatherUsed: false })
      const afterTravel = applyPlayAction(afterBreather, current, { type: 'next-shift', activity: 'travel' })
      expect(afterTravel.luck).toBe(1 + bonus * (heroClass === 'merchant' ? 2 : 1))
      expect(applyPlayAction(afterBreather, current, { type: 'next-shift', activity: 'craft' }).luck).toBe(afterTravel.luck)
      const crit = applyPlayAction(state, current, { type: 'critical', gainLuck: true })
      expect(crit.luck).toBe(2 + (heroClass === 'rogue' ? bonus : 0))
      expect(applyPlayAction(state, current, { type: 'critical', gainLuck: false }).luck).toBe(1 + (heroClass === 'rogue' ? bonus : 0))
      const restBonus = bonus + Number(level >= second) + Number(level >= second + 4) + Number(level >= second + 8)
      expect(applyPlayAction(state, current, { type: 'rest' }).luck).toBe(current.luck! + 1 + restBonus)
    }
  })

  it('resolve os três efeitos de uma Pausa sem gastar duas vezes os usos da mesma Jornada ou dia', () => {
    const decisions: Decisions = { ...buyer, heroClass: 'merchant', trainings: { 0: 'brawl', 1: 'survival' },
      perks: { initial: { id: 'endless-stamina' } }, progress: { method: 'quick', xp: 5, milestones: 0 } }
    const merchant = deriveCharacter(confirmAdvance(decisions, 2, { stat: 'dexterity' }))
    expect(merchant.issues).toEqual([])
    const injured = { ...initialPlay, hp: 1, luck: 3, fatigue: 2 }
    const breather = { type: 'breather', food: true, stamina: true } as const
    const relieved = applyPlayAction(injured, merchant, breather)
    expect(relieved).toMatchObject({ hp: 5, luck: 4, fatigue: 1, breatherUsed: true, staminaUsed: true })
    const hit = applyPlayAction(relieved, merchant, { type: 'damage', amount: 1 })
    expect(applyPlayAction(hit, merchant, breather)).toMatchObject({ hp: 4, luck: 5, fatigue: 1 })
    const next = applyPlayAction(hit, merchant, { type: 'next-shift', activity: 'craft' })
    expect(applyPlayAction(next, merchant, breather)).toMatchObject({ hp: 8, luck: 6, fatigue: 1 })
    const day = applyPlayAction(next, merchant, { type: 'next-day' })
    expect(applyPlayAction(day, merchant, breather).fatigue).toBe(0)
  })

  it('usa Retomar o fôlego uma vez por Jornada e aplica a penalidade de Enjoado ao dado', () => {
    const sturdy = deriveCharacter({ ...buyer, base: { ...buyer.base, might: 6, dexterity: 4 },
      perks: { initial: { id: 'second-wind' } } })
    expect(sturdy.issues).toEqual([])
    const sick = { ...initialPlay, hp: 1, conditions: ['sickened'] } satisfies PlayState
    const secondWind = { type: 'second-wind', roll: 1 } as const
    expect(applyPlayAction(sick, sheet, secondWind)).toBe(sick)
    expect(applyPlayAction(sick, sturdy, { ...secondWind, roll: 7 })).toBe(sick)
    const after = applyPlayAction(sick, sturdy, secondWind)
    expect(after).toMatchObject({ hp: 6, secondWindUsed: true })
    const hit = applyPlayAction(after, sturdy, { type: 'damage', amount: 5 })
    expect(applyPlayAction(hit, sturdy, secondWind)).toBe(hit)
    const next = applyPlayAction(hit, sturdy, { type: 'next-shift' })
    const incapacitated = applyPlayAction(next, sturdy, { type: 'add-condition', id: 'incapacitated' })
    expect(applyPlayAction(incapacitated, sturdy, secondWind)).toBe(incapacitated)
    expect(applyPlayAction(next, sturdy, secondWind)).toMatchObject({ hp: 6, secondWindUsed: true })
  })

  it('registra Curandeiro recebido, remove apenas a condição escolhida e respeita a Jornada de quem recebe', () => {
    const hurt = playNext({ type: 'damage', amount: 3 }, { type: 'add-condition', id: 'blinded' },
      { type: 'add-condition', id: 'sickened' })
    const after = applyPlayAction(hurt, sheet, { type: 'medic', healing: 1, remove: 'blinded' })
    expect(after).toMatchObject({ hp: 2, conditions: ['sickened'], medicUsed: true })
    const cure = { type: 'medic', healing: 0, remove: 'sickened' } as const
    expect(applyPlayAction(after, sheet, cure)).toBe(after)
    const next = applyPlayAction(after, sheet, { type: 'next-shift' })
    expect(applyPlayAction(next, sheet, cure)).toMatchObject({ hp: 2, conditions: [], medicUsed: undefined })
    const unconscious = playNext({ type: 'add-condition', id: 'unconscious' })
    expect(recoveryOptions(unconscious, sheet).medic).toBe(false)
  })

  it('valida os graus das poções e libera um novo uso após recuperar Mana em um Descanso', () => {
    const empty = playNext({ type: 'spend-mana', amount: 2 })
    for (const rank of [1, 2, 3] as const) {
      const potion = { type: 'mana-potion', rank, roll: rank * 6 } as const
      expect(applyPlayAction(empty, sheet, { ...potion, roll: rank - 1 })).toBe(empty)
      expect(applyPlayAction(empty, sheet, { ...potion, roll: rank * 6 + 1 })).toBe(empty)
      const after = applyPlayAction(empty, sheet, potion)
      expect(after).toMatchObject({ mana: 2, manaPotionUsed: true })
      const full = applyPlayAction(after, sheet, { type: 'rest' })
      const spent = applyPlayAction(full, sheet, { type: 'spend-mana', amount: 1 })
      const next = applyPlayAction(spent, sheet, { type: 'next-day' })
      expect(applyPlayAction(next, sheet, potion)).toBe(next)
      const rested = applyPlayAction(next, sheet, { type: 'rest' })
      const spentAgain = applyPlayAction(rested, sheet, { type: 'spend-mana', amount: 2 })
      expect(applyPlayAction(spentAgain, sheet, potion)).toMatchObject({ mana: 2, manaPotionUsed: true })
      expect(JSON.parse(serializeSheet({ ...caster, play: after })).recursos.recuperacoes).toMatchObject({ pocaoDeManaAguardaDescanso: true })
    }
    const restored = applyPlayAction(empty, sheet, { type: 'mana-potion', rank: 1, roll: 1 })
    expect(serializeMarkdown({ ...caster, play: restored })).toContain('Poção de Mana aguarda reposição de Mana por Descanso')
  })

  it('exporta valores atuais, condições localizadas e Concentração nos formatos de leitura', () => {
    const play = playNext({ type: 'damage', amount: 1 }, { type: 'spend-mana', amount: 1 },
      { type: 'fatigue', delta: 1 }, { type: 'add-condition', id: 'sickened' }, { type: 'focus', spell: 'ward' })
    const decisions = { ...caster, play }
    const state = JSON.parse(serializeSheet(decisions, true))
    expect(state.recursos).toMatchObject({ pv: { atual: 3, maximo: 4 }, mana: { atual: 1, maximo: 2 }, fadiga: 1,
      condicoes: [{ id: 'sickened', name: 'Sickened' }], concentracao: { id: 'ward', nome: 'Ward' } })
    expect(serializeMarkdown(decisions)).toContain('**Concentração** · Escudo Arcano')
  })

  it('mantém os invariantes em sequências longas com comandos duplicados, inválidos e condições sobrepostas', () => {
    const wizard: Decisions = {
      ...buyer, heroClass: 'wizard', perks: { initial: { id: 'resourceful' } },
      spells: { 'class-1': 'ward', 'class-2': 'burn', 'class-3': 'sleep', 'class-4': 'light' },
      progress: { method: 'quick', xp: 5, milestones: 0 },
    }
    const merchant: Decisions = {
      ...buyer, heroClass: 'merchant', trainings: { 0: 'brawl', 1: 'survival' },
      perks: { initial: { id: 'endless-stamina' } }, progress: { method: 'quick', xp: 5, milestones: 0 },
    }
    const characters = [sheet, ...[wizard, merchant].map((state) => deriveCharacter(confirmAdvance(state, 2, { stat: 'dexterity' })))]
    const commands: PlayAction[] = [
      { type: 'damage', amount: 1 }, { type: 'damage', amount: 5 }, { type: 'heal', amount: 99 }, { type: 'heal', amount: 1.5 },
      { type: 'spend-mana', amount: 1 }, { type: 'spend-mana', amount: -1 }, { type: 'restore-mana', amount: 2 },
      { type: 'luck', delta: 1 }, { type: 'luck', delta: -1 }, { type: 'fatigue', delta: 1 }, { type: 'fatigue', delta: -1 },
      { type: 'rest' }, { type: 'breather', food: true }, { type: 'next-shift' }, { type: 'revive', amount: 1 }, { type: 'plot-armor' },
      { type: 'next-day' }, { type: 'mana-potion', rank: 3, roll: 2 },
      { type: 'mana-potion', rank: 2, roll: 7 }, { type: 'breather', food: false, stamina: true },
      { type: 'medic', healing: 2, remove: 'blinded' }, { type: 'second-wind', roll: 6 }, { type: 'critical', gainLuck: false },
      { type: 'allow-plot-armor', enabled: true }, { type: 'accept-death' }, { type: 'focus', spell: 'ward' },
      { type: 'focus', spell: 'burn' }, { type: 'release-focus', spell: 'ward' },
      { type: 'maintain-focus', spell: 'burn', outcome: 'failed' }, { type: 'next-shift', activity: 'travel' },
      ...trackedConditions.flatMap((id): PlayAction[] => [{ type: 'add-condition', id }, { type: 'remove-condition', id }]),
    ]
    let seed = 9513
    for (const character of characters) {
      expect(character.issues).toEqual([])
      let state: PlayState = initialPlay
      for (let turn = 0; turn < 24_000; turn++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        state = applyPlayAction(state, character, commands[seed % commands.length])
        if (turn % 193 === 0) state = JSON.parse(JSON.stringify(state))
        const current = playResources(state, character)
        const invalidMana = character.mana === null ? current.mana !== null
          : current.mana === null || current.mana < 0 || current.mana > character.mana
        if (!isPlayState(state) || current.hp === null || current.maxHp === null || current.hp > current.maxHp
          || invalidMana || current.focuses.length > current.focusLimit || (!current.canFocus && current.focuses.length > 0)) {
          throw new Error(`Estado inválido de ${character.heroClass?.id} no passo ${turn}: ${JSON.stringify(state)}`)
        }
      }
      expect(isPlayState(state)).toBe(true)
    }
  })
})
