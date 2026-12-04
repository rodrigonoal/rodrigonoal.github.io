import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { applyPlayAction, initialPlay, isPlayState, playResources, roundMoxieInputs, roundRequirements } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import { effectKey } from '../src/domain/condition-effects'
import type { ConditionEffect } from '../src/domain/condition-effects'
import { serializeMarkdown } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const pugilist = advancedPlayClass('pugilist', 8)
const sheet = deriveCharacter(pugilist)
const start: PlayState = { ...initialPlay, hp: 4, luck: 4 }
const damage = { type: 'damage', amount: 4 } as const
const round = { type: 'resolve-round', round: 0, elapsed: 1 } as const
const incoming = { type: 'receive-damage', source: 'attack', kind: 'other', total: 4, dice: 1 } as const

describe('Coragem do Pugilista no Alpha 4', () => {
  it('inicia ao chegar a 0 PV, quando a Proteção do Enredo também fica disponível', () => {
    expect(sheet.issues).toEqual([])
    const floor = deriveCharacter(advancedPlayClass('pugilist', 4))
    const lower = deriveCharacter(advancedPlayClass('pugilist', 3))
    const dropped = applyPlayAction(start, lower, damage)
    expect(playResources(dropped, lower).dead).toBe(true)
    expect(applyPlayAction(start, floor, damage)).toMatchObject({ hp: 0, moxie: { sides: 4, cause: 'damage' } })
    const plot = { ...start, plotArmor: true }
    const down = applyPlayAction(plot, sheet, damage)
    expect(down).toMatchObject({ hp: 0, moxie: { sides: 6, cause: 'damage' }, plotArmorPending: true })
    expect(playResources(down, sheet)).toMatchObject({ dead: false, canFocus: true })
    expect(applyPlayAction(down, sheet, { type: 'plot-armor' })).toMatchObject({ hp: 3, luck: 3, moxie: undefined })
    expect(applyPlayAction({ ...down, luck: 1 }, sheet, { type: 'plot-armor' }))
      .toMatchObject({ hp: 0, luck: 0, moxie: { sides: 6 }, plotArmorPending: false })
    expect(applyPlayAction(down, sheet, { type: 'revive', amount: 4 })).toBe(down)
    expect(isPlayState(JSON.parse(JSON.stringify(down)))).toBe(true)
    expect(isPlayState({ ...down, moxie: { sides: 8, cause: 'damage' } })).toBe(false)
    expect(isPlayState({ ...down, hp: 1 })).toBe(false)
    expect(serializeMarkdown({ ...pugilist, play: down }, true)).toContain('Moxie · alive at 0 HP · Cd6')

    const shrunk = applyPlayAction(down, sheet, { ...damage, moxieRoll: 1 })
    expect(shrunk).toMatchObject({ moxie: { sides: 4 }, plotArmorPending: false })
    expect(applyPlayAction(shrunk, sheet, { ...damage, moxieRoll: 5 })).toBe(shrunk)
    const fallen = applyPlayAction(shrunk, sheet, { ...damage, moxieRoll: 1 })
    expect(fallen).toMatchObject({ hp: 0, deathCause: 'damage', plotArmorPending: false, moxie: undefined })
    expect(applyPlayAction(fallen, sheet, { type: 'plot-armor' })).toBe(fallen)
  })

  it('encerra Coragem com qualquer cura que volte a dar PV e começa uma nova contagem na próxima queda', () => {
    const medicine = deriveCharacter({ ...pugilist, perks: { initial: { id: 'second-wind' } } })
    expect(medicine.issues).toEqual([])
    const active = applyPlayAction(start, medicine, damage)
    const reduced = applyPlayAction(active, medicine, { ...damage, moxieRoll: 1 })
    const healers = [{ type: 'heal', amount: 2 }, { type: 'second-wind', roll: 1 },
      { type: 'healing-potion', rank: 1, roll: 1 }, { type: 'medic', healing: 1 }] as const
    for (const action of healers) {
      const restored = applyPlayAction(reduced, medicine, action)
      expect(restored.hp).toBeGreaterThan(0)
      expect(restored.moxie).toBeUndefined()
      expect(isPlayState(JSON.parse(JSON.stringify(restored)))).toBe(true)
      expect(applyPlayAction(restored, medicine, { ...damage, amount: 100 }).moxie?.sides).toBe(6)
    }
    const recovering = applyPlayAction(reduced, medicine, { type: 'regeneration-potion', rank: 1 })
    const regenerates = applyPlayAction(recovering, medicine, { ...round, effects: [], moxie: { round: 2 }, regeneration: [2] })
    expect(regenerates).toMatchObject({ hp: 2, moxie: undefined, rounds: 1 })
  })

  it('aplica a perda de Concentração e exige rolagem apenas para dano positivo após as defesas', () => {
    const elf = { ...pugilist, ancestry: 'elf', resistance: '', ancestryTraining: 'arcana', elfSkill: 'arcana', spells: { elf: 'bless' },
      trainings: { 0: 'sneak', 1: 'survival' },
      perks: { initial: { id: 'selfless' } } } as const
    const protective = deriveCharacter(elf)
    expect(protective.issues).toEqual([])
    const focused = { ...start, focuses: ['bless'] }
    const active = applyPlayAction(focused, protective, damage)
    expect(active.focuses).toEqual(['bless'])
    expect(applyPlayAction(active, protective, incoming)).toBe(active)
    expect(applyPlayAction(active, protective, { ...incoming, total: 1 })).toBe(active)
    const sacrifice = { type: 'sacrifice-damage', amount: 5 } as const
    expect(applyPlayAction(active, protective, sacrifice)).toBe(active)
    const saved = applyPlayAction(active, protective, { ...sacrifice, moxieRoll: 1 })
    expect(saved).toMatchObject({ hp: 0, focuses: undefined, moxie: { sides: 4 }, sacrificeUsed: true })
    expect(applyPlayAction(saved, protective, { ...sacrifice, moxieRoll: 2 })).toBe(saved)
    expect(applyPlayAction(active, protective, { ...incoming, moxieRoll: 5 }).moxie?.sides).toBe(6)
  })

  it('só cobra a reação de Proteção depois de validar a contagem exigida pelo dano final', () => {
    const caster = deriveCharacter({ ...pugilist, ancestry: 'elf', resistance: '', ancestryTraining: 'arcana', elfSkill: 'arcana',
      trainings: { 0: 'sneak', 1: 'survival' }, spells: { elf: 'ward' }, perks: { initial: { id: 'secret-of-mana' } } })
    expect(caster.issues).toEqual([])
    const warded = applyPlayAction(start, caster, { type: 'cast-spell', spell: 'ward', delivery: 'touch', mode: 'effect',
      outcome: 'passed', ward: { self: true, count: 1, unwilling: false } })
    const active = applyPlayAction(warded, caster, damage)
    const reaction = { type: 'ward-reaction', id: 1, source: 'spell', target: 'self', damage: 6, mana: 1 } as const
    const failed = { ...reaction, outcome: 'failed' } as const
    expect(applyPlayAction(active, caster, failed)).toBe(active)
    expect(applyPlayAction(active, caster, { ...failed, moxieRoll: 7 })).toBe(active)
    expect(applyPlayAction(active, caster, { ...failed, moxieRoll: 1 })).toMatchObject({ mana: 1, moxie: { sides: 4 } })
    expect(applyPlayAction(active, caster, { ...reaction, outcome: 'passed', reduction: 6 }))
      .toMatchObject({ mana: 1, moxie: { sides: 6 } })
  })

  it('resolve os dados da rodada e das fontes em ordem e rejeita aplicações incompletas', () => {
    const effects: ConditionEffect[] = ['Braseiro', 'Óleo', 'Tocha'].map((source) => ({ id: 'burning', source, damage: 'table' }))
    const ongoing = { ...start, effects }
    const hits = effects.map((effect, index) => ({ key: effectKey(effect), damage: [3, 0, 3][index] }))
    const action = { ...round, effects: hits }
    expect(roundMoxieInputs(ongoing, sheet, hits, {}).checks).toEqual([])
    const dropped = applyPlayAction(ongoing, sheet, action)
    expect(dropped).toMatchObject({ hp: 0, moxie: { sides: 6 }, rounds: 1 })
    expect(roundRequirements(dropped, playResources(dropped, sheet)).maxElapsed).toBe(1)
    const multiple = hits.map((hit) => ({ ...hit, damage: 2 }))
    const second = { ...action, round: 1, effects: multiple }
    expect(roundMoxieInputs(dropped, sheet, multiple, { round: 1 }).checks).toEqual([
      { source: 'round', sides: 6 }, { source: 0, sides: 4 },
    ])
    expect(applyPlayAction(dropped, sheet, second)).toBe(dropped)
    expect(applyPlayAction(dropped, sheet, { ...second, moxie: { round: 1, hits: { 0: 2 } } })).toBe(dropped)
    const rolls = { round: 6, hits: { 0: 1, 1: 2, 2: 1 } }
    expect(applyPlayAction(dropped, sheet, { ...second, moxie: { ...rolls, hits: { ...rolls.hits, 3: 2 } } })).toBe(dropped)
    expect(applyPlayAction(dropped, sheet, { ...second, moxie: rolls })).toMatchObject({ hp: 0, moxie: undefined, rounds: 2, deathCause: 'damage' })
    const fromHit = { ...multiple[2], damage: 3 }
    const fallThenHit = [fromHit, ...multiple.slice(0, 2)]
    expect(roundMoxieInputs(ongoing, sheet, fallThenHit, {}).checks).toEqual([{ source: 2, sides: 6 }])
    expect(applyPlayAction(ongoing, sheet, { ...round, effects: fallThenHit })).toBe(ongoing)
    expect(applyPlayAction(ongoing, sheet, { ...round, effects: fallThenHit, moxie: { hits: { 2: 1 } } }).moxie?.sides).toBe(4)
    const withPlot = { ...ongoing, plotArmor: true }
    expect(roundMoxieInputs(withPlot, sheet, fallThenHit, {})).toEqual({
      checks: [{ source: 2, sides: 6 }], plotArmor: [{ source: 1, healed: 3 }],
    })
    expect(applyPlayAction(withPlot, sheet, { ...round, effects: fallThenHit, moxie: { plotArmorAfter: [0] } })).toBe(withPlot)
    expect(applyPlayAction(withPlot, sheet, { ...round, effects: fallThenHit, moxie: { plotArmorAfter: [1] } }))
      .toMatchObject({ hp: 0, luck: 3, moxie: { sides: 6 }, plotArmorPending: true, rounds: 1 })
  })

  it('mantém a causa da queda por Fadiga e impede passar tempo sem verificar o dado', () => {
    const tired = { ...start, fatigue: 4, plotArmor: true }
    const down = applyPlayAction(tired, sheet, { type: 'fatigue', delta: 1 })
    expect(down).toMatchObject({ hp: 0, fatigue: 5, moxie: { cause: 'fatigue' } })
    expect(playResources(down, sheet)).toMatchObject({ hp: 0, maxHp: 0, dead: false })
    for (const type of ['next-day', 'next-shift', 'rest'] as const) {
      expect(applyPlayAction(down, sheet, { type })).toBe(down)
    }
    expect(applyPlayAction(down, sheet, { type: 'breather', food: true })).toBe(down)
    expect(applyPlayAction(down, sheet, { type: 'heal', amount: 4 })).toBe(down)
    const stabilized = applyPlayAction(down, sheet, { type: 'fatigue', delta: -1 })
    expect(applyPlayAction(stabilized, sheet, { type: 'heal', amount: 4 })).toMatchObject({ hp: 4, moxie: undefined })
    const reduced = applyPlayAction(stabilized, sheet, { ...round, effects: [], moxie: { round: 1 } })
    expect(applyPlayAction(reduced, sheet, { ...round, round: 1, effects: [], moxie: { round: 1 } }))
      .toMatchObject({ hp: 0, deathCause: 'fatigue', moxie: undefined, plotArmorPending: false })
  })

  it('percorre 6.000 rodadas ou instâncias de dano com recarga e sem acumular estado residual', () => {
    for (let index = 0; index < 1000; index++) {
      let active = applyPlayAction(start, sheet, damage)
      for (let step = 0; step < 6; step++) {
        const snapshot = JSON.parse(JSON.stringify(active)) as PlayState
        expect(isPlayState(snapshot)).toBe(true)
        const roll = step === 3 || step === 5 ? 1 : 2 + index % 3
        active = step % 2
          ? applyPlayAction(snapshot, sheet, { ...round, round: snapshot.rounds ?? 0, effects: [], moxie: { round: roll } })
          : applyPlayAction(snapshot, sheet, { ...damage, moxieRoll: roll })
        expect(playResources(active, sheet).dead).toBe(step === 5)
        expect(active.moxie?.sides).toBe(step === 5 ? undefined : step < 3 ? 6 : 4)
      }
    }
  })
})
