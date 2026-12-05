import { describe, expect, it } from 'vitest'
import { damageRollText, beastDamageText } from '../src/domain/attack-dice'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { boulderAttack } from '../src/domain/combat-play'
import { attackDefenseOptions } from '../src/domain/defense-play'
import { attackInPlay } from '../src/domain/gear'
import { applyCharacterPlay as act, applyPlayAction, initialPlay, incomingDamagePreview, isPlayState, playResources } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const strength = { type: 'utility-potion', potion: { family: 'giant-strength' }, carried: false } as const
const growth = { ...strength, potion: { family: 'growth' } } as const
const diminution = { ...strength, potion: { family: 'diminution' } } as const
const current = (hero: Decisions) => playResources(hero.play ?? initialPlay, deriveCharacter(hero))
const time = (hero: Decisions, elapsed: number) => act(hero, {
  type: 'resolve-round', round: hero.play?.rounds ?? 0, elapsed, effects: [],
})

describe('Força de Gigante, Crescimento e Diminuição no Alpha 4', () => {
  it('desconta a dose da carga e mantém durações independentes com Fúria, Gold e Punho empoeirado', () => {
    const hero: Decisions = { ...advancedPlayClass('barbarian', 10), perks: { initial: { id: 'dusted-knuckle' } },
      purchases: [{ id: 'dagger', quantity: 1, metal: 'gold' }],
      weapons: [{ item: 'dagger@gold', copy: 1, grip: '1h' }],
    }
    expect(act(hero, { ...strength, carried: true })).toBe(hero)
    const supplied = act(hero, { type: 'receive-supply', id: 'potion-giant-strength', quantity: 1 })
    const strong = act(supplied, { ...strength, carried: true })
    expect(deriveCharacter(strong).gear.lines.find(({ key }) => key === 'potion-giant-strength')).toMatchObject({ carried: 0, spent: 1 })
    const grown = act(time(strong, 1), growth)
    const smaller = act(time(grown, 1), diminution)
    const raging = act(smaller, { type: 'barbarian-rage', trigger: 'attack' })
    const view = current(raging)
    expect(view).toMatchObject({ size: 'Medium', attackDice: { smaller: true, extraAttackDice: 2 },
      potions: { giantStrengthRounds: 358, growthRounds: 359, diminutionRounds: 360 } })
    const sheet = deriveCharacter(raging)
    const dagger = sheet.gear.attacks.find(({ id }) => id === 'dagger@gold-1')!
    const unarmed = sheet.gear.attacks.find(({ id }) => id === 'unarmed')!
    expect(attackInPlay(dagger, true, { dice: view.attackDice }).damage).toBe('Cd4 + 2d4 + 6')
    expect(attackInPlay(unarmed, true, { dice: view.attackDice })).toMatchObject({ damage: '1', alternativeDamage: '3d4! + 6' })
    const refreshed = act(raging, growth)
    expect(current(refreshed).attackDice.extraAttackDice).toBe(2)
    expect(current(refreshed).potions.growthRounds).toBe(360)
    const weakened = time(raging, 358)
    expect(current(weakened).attackDice).toEqual({ smaller: true, extraAttackDice: 1 })
    expect(current(time(weakened, 1)).size).toBe('Small')
    expect(current(time(weakened, 2)).attackDice).toEqual({ smaller: false, extraAttackDice: 0 })
  })

  it('recalcula o tamanho real, o alcance de Agarrar do Orc e a cobertura de Pele de Gelo', () => {
    const orc: Decisions = { ...buyer, ancestry: 'orc', resistance: '' }
    const taller = act(orc, growth)
    expect(current(taller)).toMatchObject({ size: 'Large', sizeForGrapple: 'Huge' })
    const skin = { type: 'utility-potion', potion: { family: 'ice-skin' } } as const
    expect(act(taller, skin)).toBe(taller)
    const reduced = act(orc, diminution)
    expect(current(reduced)).toMatchObject({ size: 'Small', sizeForGrapple: 'Medium' })
    expect(current(act(reduced, skin)).temperature.cold).toBe(true)
    expect(current(act(reduced, growth)).size).toBe(current(act(taller, diminution)).size)
    expect(current(taller).maxHp).toBe(current(orc).maxHp)
    expect(current(taller).speed).toBe(current(orc).speed)
  })

  it('aplica Diminuição à Defesa sem somar os dados que as poções concedem ao dano do ataque', () => {
    const hero: Decisions = { ...advancedPlayClass('vanguard', 6), armor: 'light-armor',
      purchases: [{ id: 'shield', quantity: 1 }, { id: 'light-armor', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h' }],
    }
    const active = act(act(act(hero, strength), growth), diminution)
    const sheet = deriveCharacter(active)
    const view = current(active)
    expect(attackDefenseOptions(sheet, false, view.attackDice.smaller)).toMatchObject([{ die: { sides: 6, bonus: 1 } }])
    const hit = { type: 'receive-damage', source: 'attack', kind: 'other', total: 15, dice: 2,
      weaponDefense: { weapon: 'shield-1', skill: 'melee', outcome: 'passed', dice: [{ weapon: 'shield-1', roll: 6 }] },
    } as const
    expect(incomingDamagePreview(active.play!, sheet, { ...hit, weaponDefense: { ...hit.weaponDefense, dice: [...hit.weaponDefense.dice] } }))
      .toMatchObject({ damage: 6, reductions: [{ id: 'armor', amount: 2 }, { id: 'defense', amount: 7 }] })
    expect(attackInPlay(sheet.gear.attacks.find(({ id }) => id === 'shield-1')!, false, { dice: view.attackDice }).damage).toBe('3d6 + 1')
    expect(damageRollText({ base: 12, die: true, steps: 1, bonus: 1 }, { smaller: true, extraAttackDice: 2 })).toBe('3d12 + 1')
  })

  it('integra Mistura, dano natural, ficha exportada e o ataque de rochedo sem criar item na carga', () => {
    const hero = advancedPlayClass('alchemist', 6)
    const mixed: Decisions = { ...hero, play: { ...hero.play!, alchemy: { mixtures: [
      { id: 1, items: ['potion-giant-strength', 'potion-diminution'], potency: 1 },
    ] } } }
    const consumed = act(mixed, { type: 'use-mixture', id: 1, self: [undefined, undefined] })
    const active = act(consumed, growth)
    const view = current(active)
    expect(boulderAttack(deriveCharacter(active), view.attackDice, false)).toMatchObject({ id: 'boulder', damage: '5d4', grip: null })
    const data = JSON.parse(serializeSheet(active, true))
    expect(data.identidade.tamanhoAtual).toBe('Medium')
    expect(data.combate.ataques).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Boulder', damage: '5d4' })]))
    expect(data.combate.ataqueNatural.dano).toBe('4d4!')
    expect(data.habilidades.tracos.find(({ id }: { id: string }) => id === 'breath-attack').text).toContain('4d4!')
    expect(data.inventario.itens.some(({ id }: { id: string }) => id === 'boulder')).toBe(false)
    expect(serializeMarkdown(active, true)).toContain('| Boulder | 5d4 |')
    expect(beastDamageText('Bite [Melee Attack]: 4 (d8) and Restrained.', view.attackDice)).toBe('Bite [Melee Attack]: 10 (3d6) and Restrained.')
    expect(beastDamageText('Bite [Melee Attack]: 1 and pass [Endure] (Cd6 days).', view.attackDice)).toBe('Bite [Melee Attack]: 1 and pass [Endure] (Cd6 days).')
    expect(beastDamageText('Claw [Melee Attack]: 1 (d3)', { smaller: true })).toBe('Claw [Melee Attack]: 1 (d3)')
  })

  it('verifica 6.144 avanços e reaplicações contra prazos separados com reabertura do estado', () => {
    const sheet = deriveCharacter(buyer)
    const doses = [growth, strength, diminution] as const
    for (let encounter = 0; encounter < 768; encounter++) {
      let state: PlayState = initialPlay
      let round = 0
      const deadlines = [0, 0, 0]
      let random = encounter + 1
      for (let step = 0; step < 8; step++) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        const index = random >>> 30
        if (index === 3) {
          const elapsed = 1 + (random % 400)
          state = applyPlayAction(state, sheet, { type: 'resolve-round', round, elapsed, effects: [] })
          round += elapsed
        } else {
          state = applyPlayAction(state, sheet, doses[index])
          deadlines[index] = round + 360
        }
        state = JSON.parse(JSON.stringify(state))
        expect(isPlayState(state)).toBe(true)
        const active = playResources(state, sheet)
        const [grown, strong, small] = deadlines.map((deadline) => deadline > round)
        expect(active.attackDice).toEqual({ smaller: small, extraAttackDice: Number(grown) + Number(strong) })
        expect(active.size).toBe(small ? grown ? 'Medium' : 'Small' : grown ? 'Large' : 'Medium')
      }
    }
  })
})
