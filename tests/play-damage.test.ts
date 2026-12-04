import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { calculateDamage } from '../src/domain/damage-play'
import type { IncomingDamage } from '../src/domain/damage-play'
import { effectKey, roundsPer } from '../src/domain/condition-effects'
import type { ConditionEffect } from '../src/domain/condition-effects'
import { attackInPlay } from '../src/domain/gear'
import { applyPlayAction, initialPlay, incomingDamagePreview, isPlayState, playResources } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const hit: IncomingDamage = { type: 'receive-damage', source: 'attack', kind: 'fire', total: 11, dice: 2 }
const firePotion = { type: 'resistance-potion', element: 'fire' } as const
const round = { type: 'resolve-round', round: 0, elapsed: 1 } as const
const barbarian = advancedPlayClass('barbarian', 10)
const rage = { type: 'barbarian-rage', trigger: 'attack' } as const
const endTurn = { type: 'end-barbarian-turn' } as const

describe('Dano recebido no Alpha 4', () => {
  it('aplica Armadura uma vez, soma as reduções por dado e divide o dano remanescente do Draconato', () => {
    const hero: Decisions = { ...buyer, resistance: 'fire', armor: 'light-armor', purchases: [{ id: 'light-armor', quantity: 1 }] }
    const sheet = deriveCharacter(hero)
    const buffed = applyPlayAction(initialPlay, sheet, firePotion)
    const preview = (patch: Partial<IncomingDamage>) => incomingDamagePreview(buffed, sheet, { ...hit, ...patch })
    expect(preview({})).toMatchObject({ damage: 3, reductions: [
      { id: 'armor', amount: 2 }, { id: 'potion', amount: 2 }, { id: 'draconic', amount: 4 },
    ] })
    expect(preview({ source: 'status' })?.damage).toBe(4)
    expect(preview({ ignoresArmor: 1 })?.damage).toBe(4)
    expect(preview({ dice: 0 })?.damage).toBe(4)
    expect(preview({ kind: 'piercing' })?.damage).toBe(9)
    expect(preview({ affinity: 'immune' })?.damage).toBe(0)
    expect(preview({ affinity: 'weak' })).toBeUndefined()
    expect(preview({ affinity: 'weak', weakDie: 3 })).toMatchObject({ damage: 5, extra: 3 })
    expect(preview({ total: Number.MAX_SAFE_INTEGER, affinity: 'weak', weakDie: 1 })).toBeUndefined()
  })

  it('respeita o Lobo do inverno e a Lesma gigante em Metamorfose e combina Tempestade, poção e ancestralidade', () => {
    const sheet = deriveCharacter({ ...advancedPlayClass('druid', 10), resistance: 'fire' })
    const transformed = applyPlayAction(initialPlay, sheet, { type: 'druid-form', beast: 'wolf-winter', duration: 'continual', mana: 0 })
    const buffed = applyPlayAction(transformed, sheet, firePotion)
    expect(incomingDamagePreview(buffed, sheet, { ...hit, kind: 'cold' })).toMatchObject({ damage: 0, immune: true })
    expect(incomingDamagePreview(buffed, sheet, { ...hit, total: 8, weakDie: 4, affinity: 'immune' })).toMatchObject({ damage: 1, weak: true,
      reductions: [{ id: 'tempest', amount: 6 }, { id: 'potion', amount: 3 }, { id: 'draconic', amount: 2 }] })
    const slug = applyPlayAction(initialPlay, sheet, { type: 'druid-form', beast: 'slug-giant', duration: 'continual', mana: 0 })
    expect(incomingDamagePreview(slug, sheet, { ...hit, kind: 'blunt', total: 7 })?.damage).toBe(0)
    expect(incomingDamagePreview(slug, sheet, { ...hit, kind: 'blunt', total: 7, relic: true })?.damage).toBe(6)
  })

  it('desconta a dose da carga e conserva a duração ao recarregar ou avançar parte de uma hora', () => {
    const start = applyPlayAction(initialPlay, deriveCharacter(buyer), { type: 'receive-supply', id: 'potion-fire-resistance', quantity: 1 })
    const loaded = deriveCharacter({ ...buyer, play: start })
    const dose = applyPlayAction(start, loaded, { ...firePotion, carried: true })
    expect(dose).toMatchObject({ resistanceEffects: { fire: roundsPer.hour }, supplies: { 'potion-fire-resistance': { usedReceived: 1 } } })
    expect(applyPlayAction(dose, deriveCharacter({ ...buyer, play: dose }), { ...firePotion, carried: true })).toBe(dose)
    const reloaded = JSON.parse(JSON.stringify(dose)) as PlayState
    expect(isPlayState(reloaded)).toBe(true)
    expect(isPlayState({ ...dose, resistanceEffects: { fire: 361 } })).toBe(false)
    const half = applyPlayAction(reloaded, loaded, { ...round, elapsed: roundsPer.hour / 2, effects: [] })
    expect(half.resistanceEffects).toEqual({ fire: 180 })
    const expiring = JSON.parse(serializeSheet({ ...buyer, play: half }, true))
    expect(expiring.recursos.resistenciasTemporarias).toMatchObject([{ id: 'fire', rodadasRestantes: 180, bonusDeResistencia: 2 }])
    expect(serializeMarkdown({ ...buyer, play: half }, true)).toContain('Fire · 180 rounds')
    expect(applyPlayAction(half, loaded, { ...round, round: 180, elapsed: 180, effects: [] }).resistanceEffects).toBeUndefined()
    expect(applyPlayAction(half, loaded, { type: 'next-shift' }).resistanceEffects).toBeUndefined()
  })

  it('usa apenas o dano após as reduções para Concentração e para a Proteção do Enredo', () => {
    const sheet = deriveCharacter(advancedPlayClass('wizard', 10))
    const focused = applyPlayAction({ ...initialPlay, hp: 8 }, sheet, { type: 'focus', spell: 'light' })
    const taken = applyPlayAction(focused, sheet, { ...hit, total: 5 })
    expect(taken).toMatchObject({ hp: 4, focuses: ['light'] })
    expect(applyPlayAction(taken, sheet, { ...hit, total: 6 })).toMatchObject({ hp: 0, focuses: undefined, deathCause: 'damage' })
    const plot = applyPlayAction({ ...taken, plotArmor: true }, sheet, { ...hit, total: 6 })
    expect(plot.plotArmorPending).toBe(true)
  })

  it('transfere o dano inteiro com Sacrifício, rejeita duplicatas e encerra Concentração', () => {
    const base = advancedPlayClass('sorcerer', 10)
    const hero: Decisions = { ...base, spells: { ...base.spells, 'class-3': 'bless' }, armor: 'light-armor',
      purchases: [{ id: 'light-armor', quantity: 1 }], perks: { initial: { id: 'selfless' } } }
    const sheet = deriveCharacter(hero)
    expect(sheet.issues).toEqual([])
    const start: PlayState = { ...initialPlay, hp: 11, focuses: ['bless'], resistanceEffects: { fire: 8 } }
    const sacrifice = { type: 'sacrifice-damage', amount: 5 } as const
    const taken = applyPlayAction(start, sheet, sacrifice)
    expect(taken).toMatchObject({ hp: 6, sacrificeUsed: true, resistanceEffects: start.resistanceEffects, focuses: undefined })
    expect(serializeMarkdown({ ...hero, play: taken }, true)).toContain('Selfless used this Turn')
    const reloaded = JSON.parse(JSON.stringify(taken)) as PlayState
    expect(isPlayState(reloaded)).toBe(true)
    expect(isPlayState({ ...reloaded, sacrificeUsed: 'yes' })).toBe(false)
    expect(applyPlayAction(reloaded, sheet, sacrifice)).toBe(reloaded)
    expect(applyPlayAction(start, sheet, { ...sacrifice, amount: 0 })).toBe(start)
    expect(applyPlayAction(start, deriveCharacter(base), sacrifice)).toBe(start)
    const stunned = { ...start, conditions: ['incapacitated'] } satisfies PlayState
    expect(applyPlayAction(stunned, sheet, sacrifice)).toBe(stunned)
    for (const reset of ['next-other-turn', 'end-combat-turn', 'next-shift'] as const) {
      const next = applyPlayAction(taken, sheet, { type: reset })
      expect(applyPlayAction(next, sheet, sacrifice)).toMatchObject({ hp: 1, sacrificeUsed: true })
    }
    expect(applyPlayAction(taken, sheet, { ...round, effects: [] }).sacrificeUsed).toBeUndefined()
    const empowered = applyPlayAction({ ...start, hp: 3 }, sheet, { type: 'sorcery-cast', mana: 0, hp: 0, empower: true })
    const doomed = applyPlayAction(empowered, sheet, sacrifice)
    expect(doomed).toMatchObject({ hp: 0, sacrificeUsed: true, sorcery: { doomed: true } })
    expect(playResources(doomed, sheet).dead).toBe(false)
  })

  it('resolve dano de condição por fonte, distingue o dado bruto do total final e exige o dado extra contra Fraqueza', () => {
    const sheet = deriveCharacter({ ...advancedPlayClass('druid', 10), resistance: 'fire' })
    const form = applyPlayAction({ ...initialPlay, hp: 8 }, sheet, { type: 'druid-form', beast: 'wolf-winter', duration: 'continual', mana: 0 })
    const source: ConditionEffect = { id: 'burning', source: 'Combustão', damage: 'countdown', damageType: 'fire', duration: { kind: 'countdown', sides: 6 } }
    const active = applyPlayAction(form, sheet, { type: 'add-effect', effect: source })
    const key = effectKey(source)
    expect(applyPlayAction(active, sheet, { ...round, effects: [{ key, roll: 5 }] })).toBe(active)
    const result = applyPlayAction(active, sheet, { ...round, effects: [{ key, roll: 5, weakDie: 5 }] })
    expect(result).toMatchObject({ hp: 5, rounds: 1, effects: [source] })
    expect(applyPlayAction(active, sheet, { ...round, effects: [{ key, roll: 5, damage: 1 }] }).hp).toBe(7)
    expect(applyPlayAction(active, sheet, { ...round, effects: [{ key, roll: 5, damage: 1, weakDie: 5 }] })).toBe(active)
  })

  it('compara 6.144 casos de dano e arredondamento incluindo dano fixo e penetração', () => {
    const sheet = deriveCharacter({ ...advancedPlayClass('druid', 8), resistance: 'fire' })
    for (let total = 0; total < 48; total++) for (let dice = 0; dice < 8; dice++) {
      for (let armor = 0; armor < 4; armor++) for (const source of ['attack', 'status'] as const) for (const ignoresArmor of [0, 2]) {
        const result = calculateDamage({ ...hit, total, dice, source, ignoresArmor }, sheet, { armor, berserk: false, resistance: { fire: 1 } })
        const flat = source === 'attack' ? Math.max(0, armor - ignoresArmor) : 0
        expect(result?.damage).toBe(Math.floor(Math.max(0, total - flat - 3 * dice) / 2))
      }
    }
  })
})

describe('Fúria e Instinto assassino', () => {
  it('acompanha os gatilhos, o fim do turno, a duração de 6 rodadas e as imunidades do Bárbaro', () => {
    const sheet = deriveCharacter(barbarian)
    expect(sheet.issues).toEqual([])
    const damageTrigger = { ...rage, trigger: 'damage' } as const
    expect(applyPlayAction(initialPlay, sheet, damageTrigger)).toBe(initialPlay)
    const hurt = applyPlayAction(initialPlay, sheet, { type: 'damage', amount: 1 })
    const active = applyPlayAction(hurt, sheet, damageTrigger)
    expect(isPlayState(active)).toBe(true)
    expect(active).toMatchObject({ rage: { remaining: 6, exerted: true } })
    expect(playResources(active, sheet).conditions.has('berserk')).toBe(true)
    expect(playResources(initialPlay, sheet).immune).toEqual(['charmed', 'confused', 'frightened'])
    expect(playResources(active, sheet).immune).toEqual(['charmed', 'confused', 'frightened'])
    expect(applyPlayAction(active, sheet, { type: 'add-condition', id: 'confused' })).toBe(active)
    expect(playResources(initialPlay, deriveCharacter(advancedPlayClass('barbarian', 3))).immune).toEqual([])
    const afterTurn = applyPlayAction(active, sheet, endTurn)
    expect(afterTurn.rage?.exerted).toBe(false)
    const fresh = applyPlayAction(afterTurn, sheet, { type: 'damage', amount: 1 })
    expect(applyPlayAction(fresh, sheet, endTurn).rage?.exerted).toBe(false)
    expect(applyPlayAction(afterTurn, sheet, endTurn).rage).toBeUndefined()
    const attacked = applyPlayAction(afterTurn, sheet, rage)
    expect(applyPlayAction(attacked, sheet, { ...round, elapsed: roundsPer.minute - 1, effects: [] }).rage?.remaining).toBe(1)
    expect(applyPlayAction(attacked, sheet, { ...round, elapsed: roundsPer.minute, effects: [] }).rage).toBeUndefined()
  })

  it('combina Fúria, Dilacerar e Mitridatismo sem aplicar a redução de Fúria com armadura pesada', () => {
    const light: Decisions = { ...barbarian, armor: 'light-armor', purchases: [{ id: 'light-armor', quantity: 1 }], perks: { initial: { id: 'mithridatism' } } }
    const sheet = deriveCharacter(light)
    const active = applyPlayAction(initialPlay, sheet, rage)
    const poison = { ...hit, kind: 'poison', total: 14, dice: 2 } as const
    expect(incomingDamagePreview(active, sheet, poison)).toMatchObject({ damage: 4, reductions: [
      { id: 'armor', amount: 2 }, { id: 'rage', amount: 2 }, { id: 'rip-and-tear', amount: 2 }, { id: 'mithridatism', amount: 4 },
    ] })
    const heavy = deriveCharacter({ ...light, armor: 'heavy-armor', purchases: [{ id: 'heavy-armor', quantity: 1 }] })
    expect(incomingDamagePreview(active, heavy, poison)).toMatchObject({ damage: 4,
      reductions: [{ id: 'armor', amount: 4 }, { id: 'rip-and-tear', amount: 2 }, { id: 'mithridatism', amount: 4 }] })
  })

  it('mostra o dado aumentado e explosivo no ataque equipado e na exportação de Jogar', () => {
    const hero: Decisions = { ...barbarian, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }
    const sheet = deriveCharacter(hero)
    const attack = sheet.gear.attacks.find(({ id }) => id === 'dagger-1')!
    expect(attackInPlay(attack, false).damage).toBe('d4')
    expect(attackInPlay(attack, true).damage).toBe('d6! + 2')
    const play = applyPlayAction(initialPlay, sheet, rage)
    const exported = JSON.parse(serializeSheet({ ...hero, play }, true))
    expect(exported.combate.ataques.find(({ id }: { id: string }) => id === attack.id).damage).toBe('d6! + 2')
  })
})
