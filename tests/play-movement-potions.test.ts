import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { roundsPer } from '../src/domain/condition-effects'
import { damageSources } from '../src/domain/damage-play'
import type { IncomingDamage } from '../src/domain/damage-play'
import { applyCharacterPlay as act, incomingDamagePreview, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { SpellCast } from '../src/domain/spell-casting'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const current = (hero: Decisions) => playResources(hero.play ?? initialPlay, deriveCharacter(hero))
const time = (hero: Decisions, elapsed: number) => act(hero, {
  type: 'resolve-round', round: hero.play?.rounds ?? 0, elapsed, effects: [],
})
const flying = { type: 'utility-potion', potion: { family: 'flying' }, carried: false } as const
const levitation = { ...flying, potion: { family: 'levitation' } } as const
const gaseous = { ...flying, potion: { family: 'gaseous' } } as const

describe('Poções de Voo, Levitação e Forma Gasosa', () => {
  it('mantém Voo e Levitação independentes e aplica Velocidade e Contido sem alterar o modo de caminhada', () => {
    const active = act(time(act(buyer, flying), 2), levitation)
    const boosted = act(active, { ...flying, potion: { family: 'speed', rank: 2 } })
    expect(current(boosted)).toMatchObject({
      flySpeed: 130, speed: current(buyer).speed! + 10, potions: { flyingRounds: 358, levitationRounds: 360 },
    })
    const stopped = act(boosted, { type: 'add-condition', id: 'restrained' })
    expect(current(stopped)).toMatchObject({ flySpeed: 0, speed: 0 })
    const stillLevitating = time(boosted, roundsPer.hour - 2)
    expect(current(stillLevitating)).toMatchObject({ flySpeed: null, potions: { flyingRounds: 0, levitationRounds: 2 } })
    expect(current(time(stillLevitating, 2)).potions.levitationRounds).toBe(0)
    expect(JSON.parse(serializeSheet(boosted, true)).movimento.vooPesPorTurno).toBe(130)
    expect(serializeMarkdown(boosted, true)).toContain('**Fly per turn** · 130 ft')
    const druid = advancedPlayClass('druid', 6)
    const bat: Decisions = { ...druid, play: { ...druid.play!, beastForm: { beast: 'bat', duration: 'continual' } } }
    expect(current(bat)).toMatchObject({ flySpeed: 30, speed: 5 })
    expect(current(act(bat, flying))).toMatchObject({ flySpeed: 120, speed: 5 })
  })

  it('derruba só as cópias equipadas, preserva a identidade das imbuídas e conserva a Concentração', () => {
    const revelator = advancedPlayClass('revelator', 4)
    const equipped: Decisions = {
      ...revelator, armor: 'light-armor', backpack: 'backpack',
      purchases: [{ id: 'shortsword', quantity: 3 }, { id: 'light-armor', quantity: 1 }, { id: 'backpack', quantity: 1 }],
      weapons: [{ item: 'shortsword', copy: 1, grip: '1h' }], stored: { shortsword: 1 },
      play: { ...revelator.play!, mana: 5, focuses: ['burn'] },
    }
    const imbue: SpellCast = {
      type: 'cast-spell', spell: 'ward', delivery: 'imbue', phase: 'prepare', outcome: 'passed',
      preparation: { weapon: { item: 'shortsword', copy: 1 }, duration: 'nimbus' },
    }
    const prepared = act(equipped, imbue)
    expect(prepared.play?.preparedSpells?.entries[0].weapon?.copy).toBe(1)
    expect(act(prepared, { ...gaseous, carried: true })).toBe(prepared)
    const active = act(prepared, gaseous)
    expect(active).toMatchObject({ armor: '', backpack: '', weapons: [], stored: { shortsword: 2, 'light-armor': 1, backpack: 1 } })
    expect(active.play?.preparedSpells?.entries[0]).toMatchObject({ weapon: { item: 'shortsword', copy: 2 } })
    expect(current(active)).toMatchObject({ armor: 1, canAttack: false, canCast: false, canFocus: true })
    expect(current(active).focuses.map(({ id }) => id)).toEqual(['burn'])
    expect(act(active, { type: 'focus', spell: 'ward' })).toBe(active)
    expect(current(act(active, { type: 'maintain-focus', spell: 'burn', outcome: 'mana' })).mana).toBe(current(active).mana! - 1)
    expect(act(active, { type: 'attempt-harm' })).toBe(active)
    expect(act(active, { ...imbue, delivery: 'touch', phase: undefined, preparation: undefined })).toBe(active)
    const trigger: SpellCast = { ...imbue, phase: 'trigger', preparation: { id: 1 }, targets: 1, mode: 'effect',
      ward: { self: false, unwilling: true, count: 1 } }
    expect(act(prepared, trigger)).not.toBe(prepared)
    expect(act(active, trigger)).toBe(active)
    const renewed = act(time(active, 10), gaseous)
    expect(renewed.stored).toEqual(active.stored)
    expect(current(renewed).potions.gaseousRounds).toBe(roundsPer.hour)
    const ended = time(renewed, roundsPer.hour)
    expect(current(ended).canAttack).toBe(true)
    expect(ended.stored).toEqual(active.stored)
    expect(ended.weapons).toEqual([])
    expect(JSON.parse(serializeSheet(active)).combate.ataques).toEqual([])
    expect(isPlayState(JSON.parse(JSON.stringify(active.play)))).toBe(true)
  })

  it('cruza fonte, Relíquia e Fraqueza depois de consumir Voo e Forma Gasosa na mesma Mistura', () => {
    const alchemist = advancedPlayClass('alchemist', 6)
    const ready: Decisions = { ...alchemist, play: { ...alchemist.play!, alchemy: { mixtures: [
      { id: 1, items: ['potion-flying', 'potion-gaseous-form'], potency: 1 },
    ] } } }
    const use = { type: 'use-mixture' as const, id: 1, self: [undefined, undefined] as [undefined, undefined] }
    const active = act(ready, use)
    expect(current(active)).toMatchObject({ gaseous: true, flySpeed: 120 })
    expect(act(active, use)).toBe(active)
    const sheet = deriveCharacter(active)
    for (const source of damageSources) {
      for (const relic of [false, true]) {
        for (const weak of [false, true]) {
          for (let total = 0; total <= 20; total++) {
            const hit: IncomingDamage = { type: 'receive-damage', kind: 'fire', dice: 1, total, source, relic,
              ...(weak && { affinity: 'weak', weakDie: 3 }) }
            const immune = source === 'attack' && !relic && !weak
            const damage = weak ? total + 3 : Math.max(0, total - Number(source !== 'status'))
            expect(incomingDamagePreview(active.play!, sheet, hit)?.damage).toBe(immune ? 0 : damage)
          }
        }
      }
    }
  })
})
