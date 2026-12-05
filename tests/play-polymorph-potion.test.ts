import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { applyCharacterPlay as apply, applyPlayAction, initialPlay, incomingDamagePreview, isPlayState, playResources } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { polymorphPotion, polymorphTable, potionBeast } from '../src/domain/polymorph-potion'
import type { PolymorphChoice, TableBeastProfile } from '../src/domain/polymorph-potion'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const hero = advancedPlayClass('vanguard', 3)
const sheet = deriveCharacter(hero)
const drink = (choice: PolymorphChoice, carried = false) => ({ type: 'polymorph-potion', choice, carried }) as const
const rolled = (roll: number): PolymorphChoice => ({ kind: 'rolled', roll })
const chosen = (beast: string): PolymorphChoice => ({ kind: 'chosen', beast })
const advance = (state: PlayState, elapsed: number, suffocation?: number): PlayAction => ({
  type: 'resolve-round', round: state.rounds ?? 0, elapsed, effects: [], suffocation,
})
const gryphonSize = { hd: 1, size: 'Small', armor: 2, speed: 25, fly: 40 } as const

describe('Poção de Metamorfose do Alpha 4', () => {
  it('reproduz os 36 resultados da p. 88 e exige decisão da mesa para nomes sem ficha', () => {
    const equivalents = [
      'Toad', 'Sheep', 'Chicken', 'Fox', 'Boar', 'Hawk',
      'Goat', 'Rat', 'Badger', 'Octopus', 'Rabbit', 'Owl',
      'Camel', 'Horse', 'Llama', 'Cat', 'Crocodile', 'Cow',
      'Moose', 'Elk', 'Giant Spider', 'Viper', 'Wolf', 'Ape',
      'Dolphin', 'Pigeon', 'Tiger', 'Lion', 'Bull', 'Shark',
      'Eagle', 'Bear', 'Elephant', 'Crab', 'Electric Eel', 'Tyrannosaurus',
    ]
    const confirmedResults = [11, 13, 15, 16, 22, 23, 25, 26, 32, 34, 35, 36, 43, 45, 46, 55, 62, 63, 65, 66]
    expect(polymorphTable.map(({ original }) => original)).toEqual(equivalents)
    for (let tens = 0; tens <= 7; tens++) {
      for (let units = 0; units <= 7; units++) {
        const roll = tens * 10 + units
        const listed = tens >= 1 && tens <= 6 && units >= 1 && units <= 6
        const name = listed ? equivalents[(tens - 1) * 6 + units - 1] : undefined
        const choice = rolled(roll)
        if (confirmedResults.includes(roll)) {
          expect(potionBeast(choice, 1)?.original).toBe(name)
          expect(potionBeast({ ...choice, profile: gryphonSize }, 100)).toBeUndefined()
        } else {
          expect(potionBeast(choice, 100)).toBeUndefined()
          expect(potionBeast({ ...choice, profile: gryphonSize }, 1)?.original).toBe(name)
        }
      }
    }
    expect(potionBeast(chosen('tyrannosaurus-rex'), 19)).toBeUndefined()
    expect(potionBeast(chosen('tyrannosaurus-rex'), 20)?.id).toBe('tyrannosaurus-rex')
    expect(potionBeast(rolled(66), 1)).toMatchObject({ hd: 20, size: 'Huge' })
  })

  it('conserva PV, Mana, Sorte e Concentração alheia ao feitiço, e desconta a carga uma vez', () => {
    const wizard: Decisions = { ...advancedPlayClass('wizard', 6), play: {
      ...initialPlay, hp: 8, mana: 5, luck: 3, fatigue: 1, focuses: ['light'],
    } }
    const form = drink(rolled(66), true)
    expect(apply(wizard, form)).toBe(wizard)
    const stocked = apply(wizard, { type: 'receive-supply', id: polymorphPotion, quantity: 1 })
    const transformed = apply(stocked, form)
    const casting = deriveCharacter(transformed)
    const state = transformed.play!
    expect(playResources(state, casting)).toMatchObject({ hp: 8, maxHp: casting.hp, mana: 5, luck: 3,
      beast: { id: 'tyrannosaurus-rex' }, focuses: [{ id: 'light' }] })
    expect(casting.gear.lines.find(({ key }) => key === polymorphPotion)).toMatchObject({ carried: 0, spent: 1 })
    expect(apply(transformed, form)).toBe(transformed)
    expect(apply(transformed, { type: 'end-form' })).toBe(transformed)
    const hit = apply(transformed, { type: 'damage', amount: 5 })
    expect(hit.play).toMatchObject({ hp: 3, beastForm: { duration: 'potion', remaining: 360 } })
    expect(hit.play?.focuses).toBeUndefined()
    const fallen = apply(hit, { type: 'damage', amount: 3 })
    expect(fallen.play?.beastForm).toBeUndefined()
    const exported = JSON.parse(serializeSheet(transformed, true))
    expect(exported.recursos.formaDeFera).toEqual({ id: 'tyrannosaurus-rex', nome: 'Tyrannosaurus', duracao: 'potion', rodadas: 360, selecao: 'rolled', d66: 66 })
    expect(serializeMarkdown(transformed, true)).toContain('Potion, Polymorph · Tyrannosaurus · 360 rounds')
  })

  it('aplica defesa, voo, condição suprimida e fôlego da mesa até a dose terminar', () => {
    const profile: TableBeastProfile = { ...gryphonSize, name: 'Fera do pântano', breathMinutes: 45,
      immune: ['cold'], weak: ['fire'], statusImmunities: ['sickened'], notes: 'Enxerga no escuro.' }
    const state: PlayState = { ...initialPlay, hp: 5, conditions: ['sickened'] }
    const potion = drink({ ...chosen('table'), profile })
    const transformed = applyPlayAction(state, sheet, potion)
    const current = playResources(transformed, sheet)
    expect(current).toMatchObject({ armor: 2, speed: 25, flySpeed: 40, immune: ['sickened'], temperature: { cold: true }, breathing: { limit: 270 } })
    expect(current.conditions.has('sickened')).toBe(false)
    const hit = { type: 'receive-damage', source: 'attack', kind: 'cold', total: 5, dice: 1 } as const
    expect(incomingDamagePreview(transformed, sheet, hit)).toMatchObject({ immune: true, damage: 0 })
    expect(incomingDamagePreview(transformed, sheet, { ...hit, kind: 'fire', weakDie: 2 })).toMatchObject({ weak: true, damage: 7 })
    expect(applyPlayAction(state, sheet, drink({ ...chosen('table'), profile: { ...profile, hd: 4 } }))).toBe(state)
    expect(isPlayState({ ...transformed, beastForm: { ...transformed.beastForm, remaining: 361 } })).toBe(false)
    expect(isPlayState({ ...transformed, beastForm: { ...transformed.beastForm, choice: { ...chosen('table'), profile: { ...profile, immune: ['ghost'] } } } })).toBe(false)
    const later = applyPlayAction(transformed, sheet, advance(transformed, 300))
    const holding = applyPlayAction(later, sheet, { type: 'hold-breath' })
    expect(playResources(holding, sheet).breathing).toMatchObject({ safeElapsed: 60, formEndsBeforeAir: true })
    expect(applyPlayAction(holding, sheet, advance(holding, 61))).toBe(holding)
    const expired = applyPlayAction(holding, sheet, advance(holding, 60))
    expect(expired.beastForm).toBeUndefined()
    expect(playResources(expired, sheet).conditions).toEqual(new Set(['sickened', 'suffocating']))
    expect(potionBeast(rolled(35), 1)?.id).toBe('alligator-crocodile')
    const crocodile = applyPlayAction({ ...state, breath: 0 }, sheet, drink(rolled(35)))
    expect(playResources(crocodile, sheet).breathing.limit).toBe(360)
    const lowBreath = applyPlayAction(crocodile, sheet, advance(crocodile, 359))
    expect(lowBreath.breath).toBe(359)
    expect(isPlayState(JSON.parse(JSON.stringify(lowBreath)))).toBe(true)
    const back = applyPlayAction(lowBreath, sheet, advance(lowBreath, 1))
    expect(back).toMatchObject({ breath: 360, beastForm: undefined })
    expect(applyPlayAction(back, sheet, advance(back, 1, 8)).breath).toBe(360)
  })

  it('resolve Mistura atomicamente e substitui a Concentração da forma anterior do Druida', () => {
    let alchemist: Decisions = { ...advancedPlayClass('alchemist', 6), play: {
      ...initialPlay, hp: 4, studyDice: [1, 0, 0, 0],
    } }
    for (const id of [polymorphPotion, 'potion-healing-i']) alchemist = apply(alchemist, { type: 'receive-supply', id, quantity: 1 })
    const mixed = apply(alchemist, { type: 'make-mixture', first: polymorphPotion, second: 'potion-healing-i' })
    const use = { type: 'use-mixture', id: 0, self: [undefined, { total: 4 }] } as const
    expect(apply(mixed, { ...use, self: [...use.self] })).toBe(mixed)
    expect(apply(mixed, { ...use, self: [...use.self], polymorph: rolled(12) })).toBe(mixed)
    expect(apply(mixed, { ...use, self: [...use.self], polymorph: rolled(23) }).play).toMatchObject({
      hp: 10, alchemy: { mixtures: undefined }, beastForm: { duration: 'potion', remaining: 360 },
    })
    const druid = deriveCharacter(advancedPlayClass('druid', 10))
    const focused = applyPlayAction({ ...initialPlay, hp: 14, mana: 4 }, druid, {
      type: 'druid-form', beast: 'badger', duration: 'focus', mana: 1,
    })
    expect(focused.focuses).toEqual(['polymorph'])
    const replaced = applyPlayAction(focused, druid, drink(rolled(66)))
    expect(replaced).toMatchObject({ hp: 14, mana: 3, beastForm: { duration: 'potion', remaining: 360 } })
    expect(replaced.focuses).toBeUndefined()
    expect(applyPlayAction(replaced, druid, advance(replaced, 360)).beastForm).toBeUndefined()
  })

  it('confere 8.192 transições contra os vencimentos absolutos de doses sobrepostas', () => {
    for (let seed = 1; seed <= 512; seed++) {
      let state: PlayState = { ...initialPlay, hp: 5 }
      let random = seed
      let currentRound = 0
      let expiration = 0
      let activeForm: string | undefined
      for (let operation = 0; operation < 16; operation++) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        const options = [rolled(66), rolled(23), chosen('cat')] as const
        const key = (random >>> 21) % 5
        if (key < options.length) {
          state = applyPlayAction(state, sheet, drink(options[key]))
          activeForm = ['tyrannosaurus-rex', 'badger', 'cat'][key]
          expiration = currentRound + 360
        } else {
          const elapsed = key === 3 ? 1 + random % 450 : 60
          state = applyPlayAction(state, sheet, key === 3 || !activeForm ? advance(state, elapsed) : {
            type: 'breather', food: false,
          })
          currentRound += elapsed
          if (currentRound >= expiration) activeForm = undefined
        }
        state = JSON.parse(JSON.stringify(state))
        expect(state.rounds ?? 0).toBe(currentRound)
        expect(isPlayState(state)).toBe(true)
        expect(playResources(state, sheet).beast?.id).toBe(activeForm)
        expect(state.beastForm?.duration === 'potion' ? state.beastForm.remaining : 0).toBe(Math.max(0, expiration - currentRound))
      }
    }
  })
})
