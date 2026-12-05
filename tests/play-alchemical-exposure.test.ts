import { describe, expect, it } from 'vitest'
import { exposureItems, isTimedExposures } from '../src/domain/alchemical-exposure'
import type { ExposureItem, ReceiveAlchemical } from '../src/domain/alchemical-exposure'
import { deriveCharacter } from '../src/domain/character'
import { effectKey } from '../src/domain/condition-effects'
import { alchemicalExposurePreview, applyPlayAction, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const wizard = advancedPlayClass('wizard', 6)
const sheet = deriveCharacter(wizard)
const act = (state: PlayState, action: PlayAction) => applyPlayAction(state, sheet, action)
const taste = (item: ExposureItem, circumstance?: string): ReceiveAlchemical => ({ type: 'receive-alchemical', item, circumstance })
const hit = (item: ExposureItem, total: number, circumstance?: string): ReceiveAlchemical => ({
  ...taste(item, circumstance), hit: { total, dice: 1 },
})
const round = (state: PlayState, elapsed = 1): PlayAction => ({ type: 'resolve-round', round: state.rounds ?? 0, elapsed, effects: [] })
const turn = { type: 'end-combat-turn' } as const

describe('Exposição alquímica no Alpha 4', () => {
  it('valida as treze exposições e preserva os gatilhos impressos nas pp. 83, 85–86 e 89', () => {
    expect(exposureItems).toEqual(['acid-basic', 'acid-defoliator', 'acid-oxidizing', 'alchemists-fire', 'dwarfblind-stone', 'frigid-azote',
      'holy-water', 'levin-shell', 'poison-basic', 'poison-deadly-nightshade', 'poison-truth-serum', 'tanglefoot-bag', 'thunderstone'])
    const state = { ...initialPlay, hp: 18 }
    expect(act(state, taste('acid-basic'))).toBe(state)
    expect(act(state, hit('acid-basic', 3, 'metal'))).toBe(state)
    expect(act(state, hit('acid-defoliator', 3, 'metal'))).toBe(state)
    expect(act(state, hit('acid-defoliator', 3, 'flesh')).effects).toBeUndefined()
    expect(act(state, hit('acid-defoliator', 3, 'wood-or-plant')).effects).toMatchObject([{ id: 'burning', duration: { sides: 6 }, damageType: 'acid' }])
    expect(act(state, hit('acid-oxidizing', 3, 'metal')).effects).toMatchObject([{ id: 'burning', duration: { sides: 6 }, damageType: 'acid' }])
    expect(act(state, taste('holy-water', 'other-being'))).toBe(state)
    expect(act(state, hit('holy-water', 3, 'vulnerable-being')).effects).toMatchObject([{ id: 'burning', duration: { sides: 4 } }])
    expect(act(state, taste('dwarfblind-stone'))).toBe(state)
    const darksight = deriveCharacter({ ...wizard, trainings: { ...wizard.trainings, 0: 'detect' }, perks: { initial: { id: 'infravision' } } })
    expect(applyPlayAction(state, darksight, taste('dwarfblind-stone')).effects).toMatchObject([{ id: 'blinded', duration: { sides: 6 } }])
    const owl = act(state, { type: 'polymorph-potion', choice: { kind: 'chosen', beast: 'owl' } })
    expect(act(owl, taste('dwarfblind-stone')).effects).toMatchObject([{ id: 'blinded', duration: { sides: 6 } }])
    expect(act(state, taste('tanglefoot-bag', 'underwater'))).toBe(state)
    expect(act(state, taste('tanglefoot-bag', 'dry')).effects).toMatchObject([{ id: 'restrained', duration: { sides: 4 } }])
    expect(act(state, taste('poison-basic', 'injury')).effects).toMatchObject([{ id: 'sickened', damageType: 'poison', duration: { sides: 4 } }])
    expect(act(state, taste('poison-deadly-nightshade', 'consumed')).effects).toMatchObject([{ id: 'sickened', damageType: 'poison' }])
    expect(act(state, taste('poison-truth-serum')).effects).toMatchObject([{ id: 'sickened', duration: { sides: 8 } }])
    expect(act(state, taste('poison-truth-serum', 'injury'))).toBe(state)
  })

  it('aplica Armadura, defesas, Concentração e o limite de fontes simultâneas de Em Chamas', () => {
    const start = act({ ...initialPlay, hp: 18 }, { type: 'focus', spell: 'light' })
    const flame = { ...hit('alchemists-fire', 5), source: 'Frasco da sentinela' }
    const hurt = act(start, flame)
    expect(hurt).toMatchObject({ hp: 14, focuses: ['light'], effects: [{ id: 'burning', damage: 'countdown', damageType: 'fire' }] })
    const same = act(hurt, { ...flame, source: 'Frasco  da sentinela', hit: { total: 0, dice: 1 } })
    expect(same.effects).toHaveLength(1)
    const newFlask = act(same, { ...flame, source: 'Frasco da patrulha', hit: { total: 0, dice: 1 } })
    expect(newFlask.effects).toHaveLength(2)
    const acid = act(newFlask, { ...hit('acid-basic', 6), source: 'Frasco da patrulha' })
    expect(acid.effects?.map(({ alchemicalSource }) => alchemicalSource)).toEqual(['alchemists-fire', 'alchemists-fire', 'acid-basic'])
    const withoutFocus = act(start, { ...flame, hit: { total: 6, dice: 1 } })
    expect(withoutFocus.focuses).toBeUndefined()
    const unwounded = act(start, { ...hit('levin-shell', 1, 'direct-hit') })
    expect(unwounded).toBe(start)
    const shock = act(start, hit('levin-shell', 5, 'close-splash'))
    expect(shock).toMatchObject({ hp: 17, alchemicalExposures: { 'levin-shell': 1 }, focuses: ['light'] })
    expect(playResources(shock, sheet).focusNeedsAction).toBe(true)
    expect(alchemicalExposurePreview(start, sheet, { ...hit('levin-shell', 5, 'close-splash'), potency: { source: 'table', bonus: 1 } }))
      .toMatchObject({ damage: { total: 3 }, result: { damage: 2 } })
    const defender = deriveCharacter({ ...advancedPlayClass('vanguard', 6), purchases: [{ id: 'shield', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h' }] })
    expect(alchemicalExposurePreview(start, defender, { ...hit('levin-shell', 5, 'direct-hit'), hit: {
      total: 5, dice: 1, weaponDefense: { weapon: 'shield-1', skill: 'melee', outcome: 'passed', dice: [{ weapon: 'shield-1', roll: 5 }] },
    } })).toMatchObject({ result: { damage: 0, reductions: [{ id: 'armor', amount: 1 }, { id: 'defense', amount: 4 }] }, timed: undefined })
  })

  it('cobra Potência por dado, exige as explosões e mantém o dado regressivo separado da rolagem extra', () => {
    const chemist = deriveCharacter({ ...advancedPlayClass('alchemist', 8), perks: { initial: { id: 'mithridatism' } } })
    const start = { ...initialPlay, hp: 24 }
    const contaminated = applyPlayAction(start, chemist, { ...taste('poison-basic', 'consumed'), potency: { source: 'self' } })
    const effect = contaminated.effects![0]
    expect(effect).toMatchObject({ id: 'sickened', damagePotency: 2, duration: { sides: 4 } })
    expect(isPlayState(JSON.parse(JSON.stringify(contaminated)))).toBe(true)
    const resolve = (state: PlayState, roll: number, rolledDamage?: number) => applyPlayAction(state, chemist, {
      type: 'resolve-round', round: state.rounds ?? 0, elapsed: 1, effects: [{ key: effectKey(effect), roll, rolledDamage }],
    })
    expect(resolve(contaminated, 4)).toBe(contaminated)
    expect(resolve(contaminated, 4, 8)).toBe(contaminated)
    expect(resolve(contaminated, 1, 5)).toBe(contaminated)
    const damaged = resolve(contaminated, 4, 10)
    // Two explosions and a final 2. Potency and Mithridatism each contribute 2 per die.
    expect(damaged).toMatchObject({ hp: 14, rounds: 1, effects: [effect] })
    expect(resolve(damaged, 1)).toMatchObject({ hp: 13, rounds: 2, effects: undefined })
    const cured = applyPlayAction(damaged, chemist, { type: 'antitoxin' })
    expect(cured.effects).toEqual([])
    expect(playResources(cured, chemist).conditions.has('sickened')).toBe(false)
  })

  it('vence efeitos no fim do próximo turno próprio uma vez e mantém o ajuste sob Voo', () => {
    const start = act({ ...initialPlay, hp: 18 }, { type: 'utility-potion', potion: { family: 'flying' } })
    const cold = act(start, { ...hit('frigid-azote', 1), duringOwnTurn: true })
    expect(cold.alchemicalExposures).toEqual({ 'frigid-azote': 2 })
    expect(playResources(cold, sheet).flySpeed).toBe(60)
    expect(playResources(cold, sheet).speed).toBe(playResources(start, sheet).speed! / 2)
    const ended = act(cold, turn)
    expect(ended.alchemicalExposures).toEqual({ 'frigid-azote': 1 })
    expect(act(ended, turn)).toBe(ended)
    expect(act(ended, { type: 'next-other-turn' })).toBe(ended)
    expect(act(ended, { ...taste('thunderstone'), duringOwnTurn: true })).toBe(ended)
    const thunder = act(ended, taste('thunderstone'))
    const next = act(thunder, round(thunder))
    expect(next.alchemicalExposures).toEqual({ 'frigid-azote': 1, thunderstone: 1 })
    expect(act(next, turn).alchemicalExposures).toBeUndefined()
    expect(act(thunder, round(thunder, 2)).alchemicalExposures).toBeUndefined()
    expect(isTimedExposures({ thunderstone: 3 })).toBe(false)
    const gunslinger = deriveCharacter(advancedPlayClass('gunslinger', 4))
    const stunned = applyPlayAction({ ...initialPlay, hp: 8, gunslinger: { deadeye: 3 } }, gunslinger, hit('levin-shell', 4, 'direct-hit'))
    expect(playResources(stunned, gunslinger).conditions.has('dazed')).toBe(true)
    const recovered = applyPlayAction(stunned, gunslinger, { type: 'gunslinger-grit', id: 'dazed' })
    expect(recovered.alchemicalExposures).toBeUndefined()
    expect(recovered.gunslinger?.deadeye).toBe(0)
    const exported = JSON.parse(serializeSheet({ ...wizard, play: next }))
    expect(exported.recursos.exposicoesAlquimicas).toEqual(expect.arrayContaining([
      { id: 'frigid-azote', nome: 'Azoto Frígido', efeito: 'Velocidade pela metade', finsDeTurnoRestantes: 1 },
      expect.objectContaining({ id: 'thunderstone', efeito: 'Sem audição' }),
    ]))
    expect(serializeMarkdown({ ...wizard, play: next }, true)).toContain('Frigid Azote · Half Speed')
  })

  it('verifica 8.192 transições contra os fins de turno absolutos', () => {
    for (let seed = 0; seed < 512; seed++) {
      let state: PlayState = { ...initialPlay, hp: 18 }
      let completedTurns = 0
      let ended = false
      let cold = 0
      let thunder = 0
      let random = seed + 1
      for (let step = 0; step < 16; step++) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        const key = (random >>> 20) % 4
        if (key < 2) {
          const duringOwnTurn = !ended && (random & 2) === 0 ? true : undefined
          const due = completedTurns + (duringOwnTurn ? 2 : 1)
          if (key === 0) {
            state = act(state, { ...hit('frigid-azote', 1), duringOwnTurn })
            cold = Math.max(cold, due)
          } else {
            state = act(state, { ...taste('thunderstone'), duringOwnTurn })
            thunder = Math.max(thunder, due)
          }
        } else if (key === 2) {
          state = act(state, turn)
          if (!ended) completedTurns++
          ended = true
        } else {
          const elapsed = random % 4 + 1
          state = act(state, round(state, elapsed))
          completedTurns += elapsed - Number(ended)
          ended = false
        }
        state = JSON.parse(JSON.stringify(state))
        expect(isPlayState(state)).toBe(true)
        expect(state.alchemicalExposures?.['frigid-azote'] ?? 0).toBe(Math.max(0, cold - completedTurns))
        expect(state.alchemicalExposures?.thunderstone ?? 0).toBe(Math.max(0, thunder - completedTurns))
      }
    }
  })
})
