import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { effectKey, roundsPer } from '../src/domain/condition-effects'
import type { EffectResult } from '../src/domain/condition-effects'
import { attackInPlay } from '../src/domain/gear'
import { applyPlayAction, incomingDamagePreview, initialPlay, isPlayState, mixturePreview, playResources } from '../src/domain/play'
import type { PlayAction } from '../src/domain/play'
import type { SpellCast } from '../src/domain/spell-casting'
import { potionRanks, potionSupply } from '../src/domain/supplies'
import type { UtilityPotion } from '../src/domain/utility-potions'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

function act(character: Decisions, action: PlayAction) {
  const previous = character.play ?? initialPlay
  const play = applyPlayAction(previous, deriveCharacter(character), action, character.rulings)
  return play === previous ? character : { ...character, play }
}

const current = (character: Decisions) => playResources(character.play ?? initialPlay, deriveCharacter(character))
const tick = (character: Decisions, effects: EffectResult[] = [], elapsed = 1) =>
  act(character, { type: 'resolve-round', round: character.play?.rounds ?? 0, elapsed, effects })
const dose = (character: Decisions, potion: UtilityPotion, carried = false, durationRoll?: number) =>
  act(character, { type: 'utility-potion', potion, carried, durationRoll })
const anger = { family: 'anger', rank: 2 } as const
const invisibility = { family: 'invisibility' } as const
const hostileSpell: SpellCast = { type: 'cast-spell', spell: 'burn', delivery: 'cube', mode: 'both', outcome: 'failed', attemptHarm: true }

describe('Poções que aplicam condições no Alpha 4', () => {
  it('aplica Em Fúria, encerra Concentração e exige um resultado válido a cada rodada de Cd', () => {
    let caster: Decisions = { ...advancedPlayClass('wizard', 4), play: { ...initialPlay, mana: 4, focuses: ['ward'],
      wards: { next: 2, entries: [{ id: 1, count: 1, self: true, unwilling: false, focus: 'ward' }] },
      conditions: ['frightened'] } }
    const id = 'potion-anger-ii'
    expect(dose(caster, anger, true)).toBe(caster)
    caster = act(caster, { type: 'receive-supply', id, quantity: 1 })
    expect(dose(caster, anger, true, 7)).toBe(caster)
    const angry = dose(caster, anger, true)
    expect(current(angry)).toMatchObject({ canFocus: false, canCast: false, mana: 4, focuses: [], wards: [] })
    expect(current(angry).conditions).toEqual(new Set(['berserk']))
    expect(current(angry).immune).toContain('frightened')
    expect(angry.play?.conditions).toContain('frightened')
    expect(angry.play?.supplies?.[id].usedReceived).toBe(1)
    expect(act(angry, { type: 'add-effect', effect: { id: 'frightened', source: 'Testemunha' } })).toBe(angry)
    expect(act(angry, hostileSpell)).toBe(angry)
    const key = effectKey({ id: 'berserk', source: id })
    expect(tick(angry)).toBe(angry)
    expect(tick(angry, [{ key, roll: 7 }])).toBe(angry)
    expect(tick(angry, [{ key, roll: 1 }], 2)).toBe(angry)
    const smaller = tick(angry, [{ key, roll: 1 }])
    expect(smaller.play?.effects).toEqual([{ id: 'berserk', source: id, duration: { kind: 'countdown', sides: 4 } }])
    expect(isPlayState(JSON.parse(JSON.stringify(smaller.play)))).toBe(true)
    expect(serializeMarkdown(smaller, true)).toContain('Potion, Anger II · Cd4')
    const calm = tick(smaller, [{ key, roll: 1 }])
    expect(current(calm).conditions).toEqual(new Set(['frightened']))
    expect(current(calm)).toMatchObject({ canFocus: true, canCast: true, focuses: [], wards: [] })
  })

  it('aplica os benefícios do Bárbaro com a poção, mesmo depois de encerrar a Fúria de classe', () => {
    const barbarian: Decisions = { ...advancedPlayClass('barbarian', 10), perks: { initial: { id: 'mithridatism' } },
      purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }
    const classRage = act(barbarian, { type: 'barbarian-rage', trigger: 'attack' })
    const both = dose(classRage, anger, false, 2)
    const withoutClassRage = act(act(both, { type: 'end-barbarian-turn' }), { type: 'end-barbarian-turn' })
    const sheet = deriveCharacter(withoutClassRage)
    expect(withoutClassRage.play?.rage).toBeUndefined()
    const berserk = current(withoutClassRage).conditions.has('berserk')
    expect(berserk).toBe(true)
    expect(attackInPlay(sheet.gear.attacks.find(({ id }) => id === 'dagger-1')!, berserk).damage).toBe('d6! + 2')
    const hit = { type: 'receive-damage', kind: 'poison', source: 'attack', total: 25, dice: 2 } as const
    const reduced = incomingDamagePreview(withoutClassRage.play!, sheet, hit)
    expect(reduced?.reductions).toEqual(expect.arrayContaining([
      { id: 'rage', amount: 2 }, { id: 'rip-and-tear', amount: 2 }, { id: 'mithridatism', amount: 4 },
    ]))
    expect(current(tick(withoutClassRage, [], 2)).conditions.has('berserk')).toBe(false)
    expect(current(act(withoutClassRage, { type: 'breather', food: false })).conditions.has('berserk')).toBe(false)
    expect(current(act(withoutClassRage, { type: 'next-shift' })).conditions.has('berserk')).toBe(false)
  })

  it('encerra a invisibilidade da dose com uma tentativa confirmada e preserva outras fontes', () => {
    const caster: Decisions = { ...advancedPlayClass('wizard', 4), play: { ...initialPlay, mana: 4, effects: [
      { id: 'invisible', source: 'Relíquia' },
    ] } }
    const stocked = act(caster, { type: 'receive-supply', id: 'potion-invisibility', quantity: 1 })
    expect(dose(stocked, invisibility, true, 1)).toBe(stocked)
    const hidden = dose(stocked, invisibility, true)
    expect(current(hidden).invisibleByPotion).toBe(true)
    expect(hidden.play?.supplies?.['potion-invisibility'].usedReceived).toBe(1)
    expect(act(hidden, { ...hostileSpell, spell: 'unknown' })).toBe(hidden)
    const harmless = act(hidden, { ...hostileSpell, attemptHarm: undefined })
    expect(current(harmless).invisibleByPotion).toBe(true)
    const revealed = act(hidden, hostileSpell)
    expect(revealed.play?.mana).toBe(2)
    expect(current(revealed).invisibleByPotion).toBe(false)
    expect(current(revealed).conditions.has('invisible')).toBe(true)
    const manual = act(hidden, { type: 'attempt-harm' })
    expect(manual.play?.effects).toEqual([{ id: 'invisible', source: 'Relíquia' }])
    expect(act(manual, { type: 'attempt-harm' })).toBe(manual)
    const expired = tick(hidden, [], roundsPer.hour)
    expect(expired.play?.effects).toEqual(manual.play?.effects)
    const paused = act(hidden, { type: 'breather', food: false })
    expect(paused.play?.effects?.[1].duration).toEqual({ kind: 'rounds', remaining: 300 })
    expect(act(paused, { type: 'rest' }).play?.effects).toEqual(manual.play?.effects)
    expect(JSON.parse(serializeSheet(hidden, true)).recursos.fontesDeCondicao).toEqual(expect.arrayContaining([
      expect.objectContaining({ fonte: 'Potion, Invisibility', ativa: true, duracao: { kind: 'rounds', remaining: 360 } }),
    ]))
  })

  it('mantém a Invisibilidade ao rejeitar um ataque e encerra a poção quando o ataque ocorre', () => {
    const gunslinger: Decisions = { ...advancedPlayClass('gunslinger', 1), purchases: [{ id: 'shortbow', quantity: 1 }],
      weapons: [{ item: 'shortbow', grip: '2h', copy: 1 }] }
    const hidden = dose(gunslinger, invisibility)
    const miss = { type: 'gunslinger-shot', weapon: 'shortbow-1', ammo: 'arrow', outcome: 'miss' } as const
    expect(act(hidden, { ...miss, attemptHarm: true })).toBe(hidden)
    const dart = act(hidden, { type: 'receive-supply', id: 'arrow', quantity: 1 })
    expect(current(act(dart, miss)).invisibleByPotion).toBe(true)
    const revealed = act(dart, { ...miss, attemptHarm: true })
    expect(current(revealed).invisibleByPotion).toBe(false)
    expect(revealed.play?.supplies?.arrow.usedReceived).toBe(1)
  })

  it('aplica Fúria e Invisibilidade na mesma Mistura e valida a duração antes de consumir o preparo', () => {
    let alchemist: Decisions = { ...advancedPlayClass('alchemist', 6), play: { ...initialPlay, studyDice: [1, 0, 0, 0], conditions: ['sickened'] } }
    for (const id of ['potion-anger-ii', 'potion-invisibility']) alchemist = act(alchemist, { type: 'receive-supply', id, quantity: 1 })
    const mixed = act(alchemist, { type: 'make-mixture', first: 'potion-anger-ii', second: 'potion-invisibility' })
    const sheet = deriveCharacter(mixed)
    expect(mixturePreview(mixed.play!, sheet, 0, [{ total: 7 }, undefined])).toBeUndefined()
    expect(act(mixed, { type: 'use-mixture', id: 0, self: [{ total: 3 }, { total: 1 }] })).toBe(mixed)
    const used = act(mixed, { type: 'use-mixture', id: 0, self: [{ total: 3 }, undefined] })
    expect(used.play?.alchemy?.mixtures).toBeUndefined()
    expect(current(used).conditions).toEqual(new Set(['sickened', 'berserk', 'invisible']))
    expect(used.play?.effects).toEqual([
      { id: 'berserk', source: 'potion-anger-ii', duration: { kind: 'rounds', remaining: 3 } },
      { id: 'invisible', source: 'potion-invisibility', duration: { kind: 'rounds', remaining: 360 } },
    ])
    expect(act(used, { type: 'use-mixture', id: 0, self: [{ total: 3 }, undefined] })).toBe(used)
  })

  it('exercita 2.304 sequências de Cd, reposição da dose, duração confirmada e reabertura', () => {
    for (const rank of potionRanks) for (let index = 0; index < 768; index++) {
      const potion = { family: 'anger', rank } as const
      const key = effectKey({ id: 'berserk', source: potionSupply('anger', rank) })
      const maximum = 2 * rank + 2
      const useFixed = index % 2 === 0
      const duration = index % maximum + 1
      const elapsed = index % (maximum + 2)
      let hero = dose(dose(buyer, invisibility), potion, false, useFixed ? duration : undefined)
      if (useFixed) {
        if (elapsed) hero = tick(hero, [], elapsed)
        expect(current(hero).conditions.has('berserk')).toBe(duration > elapsed)
      } else {
        let sides = maximum
        for (let round = 0; round < elapsed && sides >= 4; round++) {
          const roll = (index + round) % 3 === 0 ? 1 : sides
          hero = tick(hero, [{ key, roll }])
          if (roll === 1) sides -= 2
          expect(current(hero).conditions.has('berserk')).toBe(sides >= 4)
        }
      }
      expect(isPlayState(JSON.parse(JSON.stringify(hero.play)))).toBe(true)
      const refilled = dose(hero, potion)
      expect(refilled.play?.effects?.filter(({ id }) => id === 'berserk')).toHaveLength(1)
      expect(current(refilled).invisibleByPotion).toBe(true)
      expect(current(act(refilled, { type: 'attempt-harm' })).conditions).toEqual(new Set(['berserk']))
    }
  })
})
