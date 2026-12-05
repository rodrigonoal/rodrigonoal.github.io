import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { roundsPer } from '../src/domain/condition-effects'
import { applyCharacterPlay as act, applyPlayAction, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const travel = { type: 'next-shift', activity: 'travel' } as const
const rest = { type: 'rest' } as const
const cold = { type: 'temperature-save', temperature: 'cold', outcome: 'failed' } as const
const heat = { ...cold, temperature: 'heat' } as const
const skin = { type: 'utility-potion', potion: { family: 'ice-skin' }, carried: true } as const
const current = (hero: Decisions) => playResources(hero.play ?? initialPlay, deriveCharacter(hero))
const time = (hero: Decisions, elapsed: number) => act(hero, {
  type: 'resolve-round', round: hero.play?.rounds ?? 0, elapsed, effects: [],
})

describe('Viagem, temperaturas e Fadiga no Alpha 4', () => {
  it('conta duas Jornadas de viagem livres entre Descansos e cobra Fadiga nas demais', () => {
    const first = act(buyer, travel)
    expect(first.play).toMatchObject({ travelShifts: 1, fatigue: 0 })
    const paused = act(first, { type: 'next-day' })
    const second = act(act(paused, { type: 'next-shift' }), travel)
    expect(second.play).toMatchObject({ travelShifts: 2, fatigue: 0 })
    const third = act(second, travel)
    expect(third.play).toMatchObject({ travelShifts: 3, fatigue: 1 })
    expect(deriveCharacter(third).gear.occupied).toBe(deriveCharacter(first).gear.occupied! + 1)
    expect(JSON.parse(serializeSheet(third)).recursos.jornadasDeViagemDesdeDescanso).toBe(3)
    expect(serializeMarkdown(third, true)).toContain('**Travel Shifts since Rest** · 3')
    expect(act(third, { ...rest, carriedRation: true })).toBe(third)
    expect(act(third, rest).play).toMatchObject({ travelShifts: undefined, fatigue: 0 })
    expect(isPlayState({ ...initialPlay, travelShifts: -1 })).toBe(false)
    expect(isPlayState({ ...initialPlay, travelShifts: 1.5 })).toBe(false)
    const saturated = { ...buyer, play: { ...initialPlay, travelShifts: Number.MAX_SAFE_INTEGER } }
    expect(act(saturated, travel)).toBe(saturated)
  })

  it('reutiliza a resolução de Fadiga e mantém os limites de passagem de tempo', () => {
    const hero = advancedPlayClass('pugilist', 4)
    const exhausted: Decisions = { ...hero, play: { ...hero.play!, fatigue: 4, travelShifts: 2 } }
    const collapsed = act(exhausted, travel)
    expect(collapsed.play).toMatchObject({ hp: 0, fatigue: 5, travelShifts: 3, moxie: { cause: 'fatigue', sides: 4 } })
    expect(act(collapsed, travel)).toBe(collapsed)
    expect(act(exhausted, heat).play).toMatchObject({ hp: 0, fatigue: 5, travelShifts: 2, moxie: { cause: 'fatigue', sides: 4 } })
    expect(act(exhausted, heat).play?.rounds).toBeUndefined()
    const paralyzed = act(exhausted, { type: 'add-condition', id: 'paralyzed' })
    expect(act(paralyzed, travel).play?.travelShifts).toBe(3)
    const drowning = act(exhausted, { type: 'hold-breath' })
    expect(act(drowning, travel)).toBe(drowning)
  })

  it('aplica Frio Intenso e Calor Sufocante apenas quando o resultado informado falha e a fonte não protege', () => {
    const result = act(buyer, { ...cold, outcome: 'passed' })
    expect(result).toBe(buyer)
    const coldResistant = act(buyer, { type: 'resistance-potion', element: 'cold' })
    expect(act(coldResistant, cold)).toBe(coldResistant)
    expect(act(coldResistant, heat).play?.fatigue).toBe(1)
    expect(current(act(coldResistant, { type: 'breather', food: false })).resistanceEffects?.cold).toBe(300)
    expect(current(act(coldResistant, { type: 'next-day' })).resistanceEffects?.cold).toBe(360)
    expect(act(time(coldResistant, 360), cold).play?.fatigue).toBe(1)
    const winterWolf = advancedPlayClass('druid', 6)
    const beast: Decisions = { ...winterWolf, play: { ...winterWolf.play!, beastForm: { beast: 'wolf-winter', duration: 'continual' } } }
    expect(current(beast).temperature).toEqual({ cold: true, heat: false })
    expect(act(beast, cold)).toBe(beast)
    const draken: Decisions = { ...buyer, resistance: 'fire' }
    expect(act(draken, heat).play?.fatigue).toBe(1)
  })

  it('desconta Pele de Gelo, expira em uma Jornada e respeita tamanho e efeitos de Mistura', () => {
    expect(act(buyer, skin)).toBe(buyer)
    const stocked = act(buyer, { type: 'receive-supply', id: 'ice-skin', quantity: 1 })
    const protectedHero = act(stocked, skin)
    expect(protectedHero.play).toMatchObject({ utilityPotions: { 'ice-skin': 2160 }, supplies: { 'ice-skin': { usedReceived: 1 } } })
    expect(act(protectedHero, cold)).toBe(protectedHero)
    expect(act(protectedHero, heat).play?.fatigue).toBe(1)
    const lastRound = time(protectedHero, roundsPer.shift - 1)
    expect(current(lastRound).temperature.cold).toBe(true)
    expect(current(time(lastRound, 1)).temperature.cold).toBe(false)
    expect(current(act(protectedHero, travel)).temperature.cold).toBe(false)
    const druid = advancedPlayClass('druid', 6)
    const largeBeast: Decisions = { ...druid, play: { ...druid.play!, beastForm: { beast: 'horse-riding', duration: 'continual' } } }
    expect(current(largeBeast).beast?.size).toBe('Large')
    expect(act(largeBeast, { ...skin, carried: false })).toBe(largeBeast)
    const alchemist = advancedPlayClass('alchemist', 6)
    const prepared: Decisions = { ...alchemist, play: { ...alchemist.play!, alchemy: { mixtures: [
      { id: 1, items: ['ice-skin', 'potion-fire-resistance'], potency: 1 },
    ] } } }
    const mixed = act(prepared, { type: 'use-mixture', id: 1, self: [undefined, undefined] })
    expect(current(mixed).temperature).toEqual({ cold: true, heat: true })
    const secondHour = time(mixed, roundsPer.hour)
    expect(current(secondHour).temperature).toEqual({ cold: true, heat: false })
    expect(act(secondHour, heat).play?.fatigue).toBe(1)
    expect(isPlayState({ ...initialPlay, utilityPotions: { 'ice-skin': roundsPer.shift + 1 } })).toBe(false)
  })

  it('confere 8.192 transições contra contadores independentes com reabertura e Mercador + Vigor incansável', () => {
    const merchant = deriveCharacter({
      ...buyer, heroClass: 'merchant', trainings: { 0: 'brawl', 1: 'survival' },
      perks: { initial: { id: 'endless-stamina' } },
      progress: { method: 'quick', xp: 5, milestones: 0, advances: [{ method: 'quick', choices: { stat: 'dexterity' } }] },
    })
    expect(merchant.issues).toEqual([])
    const actions = [
      travel, travel, travel, rest, { type: 'breather', food: false, stamina: true },
      { type: 'next-shift', activity: 'craft' }, { type: 'next-day' }, heat,
    ] satisfies PlayAction[]
    const start: PlayState = { ...initialPlay, hp: merchant.hp!, luck: merchant.luck! }
    for (let sequence = 0; sequence < 1024; sequence++) {
      let state = start
      let fatigue = 0
      let journeys = 0
      let stamina = false
      let recordedTime = 0
      let dayStartedAt = 0
      let random = sequence + 1
      for (let index = 0; index < 8; index++) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        const action = actions[random >>> 29]
        const timeBefore = recordedTime
        if (fatigue < 5) {
          if (action.type === 'next-shift' && action.activity === 'travel') {
            if (++journeys > 2) fatigue++
            recordedTime += 2160
          }
          if (action.type === 'rest') {
            journeys = 0
            fatigue = Math.max(0, fatigue - 1)
            recordedTime += 2160
          }
          if (action.type === 'breather') {
            if (!stamina && fatigue) {
              stamina = true
              fatigue--
            }
            recordedTime += 60
          }
          if (action.type === 'temperature-save') fatigue++
        }
        if (action.type === 'next-shift' && action.activity === 'craft') recordedTime += 2160
        if (action.type === 'next-day') {
          dayStartedAt = recordedTime
          stamina = false
        }
        const nextMidnight = dayStartedAt + (1 + Math.floor((timeBefore - dayStartedAt) / 8640)) * 8640
        if (recordedTime >= nextMidnight) stamina = false
        state = JSON.parse(JSON.stringify(applyPlayAction(state, merchant, action)))
        expect(isPlayState(state)).toBe(true)
        expect(state.fatigue).toBe(fatigue)
        expect(state.travelShifts ?? 0).toBe(journeys)
        expect(!!state.staminaUsed).toBe(stamina)
        expect(state.rounds ?? 0).toBe(recordedTime)
        expect(playResources(state, merchant).hp).toBe(fatigue === 5 ? 0 : merchant.hp!)
      }
    }
  })
})
