import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import type { IncomingDamage } from '../src/domain/damage-play'
import { attackDefenseOptions, gritCost, weaponDefenseResult } from '../src/domain/defense-play'
import type { WeaponDefense } from '../src/domain/defense-play'
import { attackInPlay } from '../src/domain/gear'
import { handChoices } from '../src/domain/gear-actions'
import { applyPlayAction, incomingDamagePreview, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const protector: Decisions = { ...advancedPlayClass('vanguard', 6), armor: 'light-armor',
  purchases: [{ id: 'shield', quantity: 1 }, { id: 'greatshield', quantity: 1 }, { id: 'light-armor', quantity: 1 }],
  weapons: [{ item: 'greatshield', copy: 1, grip: '1h' }, { item: 'shield', copy: 1, grip: '1h' }],
}
const defense: WeaponDefense = { weapon: 'greatshield-1', skill: 'melee', outcome: 'critical', benefit: 'stat',
  dice: [{ weapon: 'greatshield-1', roll: 10 }, { weapon: 'shield-1', roll: 6 }] }
const hit: IncomingDamage = { type: 'receive-damage', source: 'attack', kind: 'other', total: 30, dice: 2 }
const turn = { type: 'end-combat-turn' } as const
const gun: Decisions = { ...advancedPlayClass('gunslinger', 10), purchases: [{ id: 'shortbow', quantity: 1 }],
  weapons: [{ item: 'shortbow', copy: 1, grip: '2h' }] }
const carrying: PlayState = { ...initialPlay, hp: 9, supplies: { arrow: { received: 5, usedReceived: 0, usedStarting: 0 } } }
const shot = { type: 'gunslinger-shot', weapon: 'shortbow-1', ammo: 'arrow', outcome: 'hit' } as const
const ironsHit = { ...hit, total: 12, shootingIrons: { weapon: 'shortbow-1', ammo: 'arrow', outcome: 'hit', damage: 9 } } as const
const nextRound = (state: PlayState, hero: Decisions = gun, elapsed = 1) => applyPlayAction(state, deriveCharacter({ ...hero, play: state }), {
  type: 'resolve-round', round: state.rounds ?? 0, elapsed, effects: [],
})

describe('Defesa de equipamento e Ímpeto no Alpha 4', () => {
  it('soma todos os escudos, Muralha, Indestrutível e o atributo no crítico, inclusive em uma mão com Titã blindado', () => {
    const sheet = deriveCharacter(protector)
    expect(sheet.issues).toEqual([])
    expect(sheet.gear.hands).toBe(2)
    expect(handChoices(sheet.gear, { left: undefined, right: undefined }, 'left').map(({ id }) => id)).toContain('weapon:greatshield|1|1h')
    expect(attackDefenseOptions(sheet, false).map(({ attack, die }) => [attack.id, die.sides, die.bonus])).toEqual([
      ['greatshield-1', 12, 1], ['shield-1', 8, 1],
    ])
    const current = { ...initialPlay, hp: 12 }
    expect(incomingDamagePreview(current, sheet, { ...hit, weaponDefense: defense })).toMatchObject({ damage: 3,
      reductions: [{ id: 'armor', amount: 2 }, { id: 'defense', amount: 25 }] })
    expect(applyPlayAction(current, sheet, { ...hit, weaponDefense: defense }).hp).toBe(9)
    expect(incomingDamagePreview(current, sheet, { ...hit, affinity: 'weak', weakDie: 1, weaponDefense: defense })?.damage).toBe(6)
    expect(incomingDamagePreview(current, sheet, { ...hit, source: 'spell', weaponDefense: defense })?.damage).toBe(3)
    expect(incomingDamagePreview(current, sheet, { ...hit, source: 'status', weaponDefense: defense })).toBeUndefined()
    const incapacitated: PlayState = { ...current, conditions: ['incapacitated'] }
    expect(incomingDamagePreview(incapacitated, sheet, { ...hit, weaponDefense: defense })).toBeUndefined()
    const shield = sheet.gear.attacks.find(({ id }) => id === 'greatshield-1')!
    expect(attackInPlay(shield, false, { incapacitated: true }).damage).toBe('d12')
  })

  it('valida as armas, o treino, os resultados, a falha e a escolha de Sorte no crítico', () => {
    const sheet = deriveCharacter(protector)
    expect(weaponDefenseResult(sheet, { ...defense, weapon: 'absent' }, false)).toBeUndefined()
    expect(weaponDefenseResult(sheet, { ...defense, skill: 'ranged' }, false)).toBeUndefined()
    expect(weaponDefenseResult(sheet, { ...defense, dice: [{ weapon: 'greatshield-1', roll: 13 }, defense.dice![1]] }, false)).toBeUndefined()
    expect(weaponDefenseResult(sheet, { ...defense, dice: [defense.dice![0], defense.dice![0]] }, false)).toBeUndefined()
    expect(weaponDefenseResult(sheet, { ...defense, outcome: 'failed', benefit: undefined, dice: undefined }, false)).toEqual({ reduction: 0, luck: false })
    expect(weaponDefenseResult(sheet, { ...defense, benefit: 'luck' }, false)).toEqual({ reduction: 18, luck: true })
    const lucky = applyPlayAction({ ...initialPlay, hp: 18, luck: 4 }, sheet, { ...hit, weaponDefense: { ...defense, benefit: 'luck' } })
    expect(lucky).toMatchObject({ hp: 8, luck: 5 })
    const ordinary = deriveCharacter({ ...protector, heroClass: 'wizard', progress: undefined, trainings: { 0: 'detect', 1: 'survival' } })
    expect(attackDefenseOptions(ordinary, false)).toEqual([])
  })

  it('conserva os modificadores do escudo e das explosões ao defender em Fúria', () => {
    const hero: Decisions = { ...advancedPlayClass('barbarian', 10), purchases: [{ id: 'shield', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h' }] }
    const sheet = deriveCharacter(hero)
    const active = applyPlayAction(initialPlay, sheet, { type: 'barbarian-rage', trigger: 'attack' })
    const guard = { weapon: 'shield-1', skill: 'melee', outcome: 'passed' } as const
    expect(weaponDefenseResult(sheet, { ...guard, dice: [{ weapon: guard.weapon, roll: 6 }] }, true)).toBeUndefined()
    expect(weaponDefenseResult(sheet, { ...guard, dice: [{ weapon: guard.weapon, roll: 7 }] }, true)).toEqual({ reduction: 11, luck: false })
    expect(incomingDamagePreview(active, sheet, { ...hit, total: 18, weaponDefense: { ...guard, dice: [{ weapon: guard.weapon, roll: 7 }] } }))
      .toMatchObject({ damage: 2, reductions: [{ id: 'armor', amount: 1 }, { id: 'defense', amount: 11 }, { id: 'rage', amount: 2 }, { id: 'rip-and-tear', amount: 2 }] })
  })

  it('aplica Protetor em favor do aliado Imediato sem usar a própria Armadura ou reduzir os próprios PV', () => {
    const sheet = deriveCharacter(protector)
    const start = { ...initialPlay, hp: 12, luck: 4 }
    const guard = { ...hit, target: 'close-ally', total: 20, weaponDefense: { ...defense, benefit: 'luck' } } as const
    expect(incomingDamagePreview(start, sheet, guard)).toMatchObject({ damage: 2, reductions: [{ id: 'defense', amount: 18 }] })
    expect(applyPlayAction(start, sheet, guard)).toMatchObject({ hp: 12, luck: 5 })
    const untrained = deriveCharacter({ ...protector, heroClass: 'barbarian' })
    expect(applyPlayAction(start, untrained, guard)).toBe(start)
    expect(applyPlayAction(start, sheet, { ...guard, weaponDefense: undefined })).toBe(start)
  })

  it('ativa Ímpeto no dano zerado ou na resistência de um ataque inimigo e consome no ataque seguinte ou no fim do turno', () => {
    const hero: Decisions = { ...buyer, heroClass: 'fighter', trainings: { 0: 'brawl', 1: 'survival' },
      perks: { ...buyer.perks, 'class-fighter': { id: 'heavy-arms' } },
      purchases: [{ id: 'shield', quantity: 1 }], weapons: [{ item: 'shield', copy: 1, grip: '1h' }] }
    const sheet = deriveCharacter(hero)
    expect(sheet.issues).toEqual([])
    const guarded = applyPlayAction(initialPlay, sheet, { ...hit, total: 5, enemyAttack: true, weaponDefense: {
      weapon: 'shield-1', skill: 'melee', outcome: 'passed', dice: [{ weapon: 'shield-1', roll: 4 }],
    } })
    expect(guarded).toMatchObject({ momentum: true })
    expect(guarded.hp).toBeUndefined()
    expect(isPlayState(JSON.parse(JSON.stringify(guarded)))).toBe(true)
    expect(serializeMarkdown({ ...hero, play: guarded }, true)).toContain('Momentum · Favor on next attack')
    expect(applyPlayAction(guarded, sheet, { type: 'use-momentum' }).momentum).toBeUndefined()
    expect(applyPlayAction(guarded, sheet, turn).momentum).toBeUndefined()
    expect(applyPlayAction(initialPlay, sheet, { ...hit, total: 3, enemyAttack: true }).momentum).toBeUndefined()
    expect(applyPlayAction(initialPlay, sheet, { ...hit, total: 3, enemyAttack: true, passedSave: true }).momentum).toBe(true)
    expect(applyPlayAction(initialPlay, sheet, { type: 'fighter-save' }).momentum).toBe(true)
  })

  it('confere 8.448 combinações de dados de dois escudos, críticos e Armadura em instâncias separadas', () => {
    const sheet = deriveCharacter(protector)
    for (let first = 1; first <= 12; first++) for (let second = 1; second <= 8; second++) {
      for (let total = 0; total < 44; total++) for (const benefit of ['luck', 'stat'] as const) {
        const result = incomingDamagePreview(initialPlay, sheet, { ...hit, total, weaponDefense: {
          ...defense, benefit, dice: [{ weapon: 'greatshield-1', roll: first }, { weapon: 'shield-1', roll: second }],
        } })
        expect(result?.damage).toBe(Math.max(0, total - 2 - first - second - 2 - (benefit === 'stat' ? 7 : 0)))
      }
    }
  })
})

describe('Tiro defensivo e Mira letal no Alpha 4', () => {
  it('registra os dois benefícios de Sorte quando Defesa e Tiro defensivo são críticos distintos', () => {
    const hero: Decisions = {
      ...gun, trainings: { 0: 'melee', 1: 'brawl' },
      purchases: [{ id: 'shield', quantity: 1 }, { id: 'handgun', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h' }, { item: 'handgun', copy: 1, grip: '1h' }],
    }
    const current: PlayState = { ...initialPlay, hp: 9, luck: 1,
      supplies: { bullet: { received: 2, usedReceived: 0, usedStarting: 0 } } }
    const sheet = deriveCharacter({ ...hero, play: current })
    expect(sheet.issues).toEqual([])
    const next = applyPlayAction(current, sheet, { ...hit, total: 10,
      weaponDefense: { weapon: 'shield-1', skill: 'melee', outcome: 'critical', benefit: 'luck',
        dice: [{ weapon: 'shield-1', roll: 4 }] },
      shootingIrons: { weapon: 'handgun-1', ammo: 'bullet', outcome: 'hit', damage: 4, criticalLuck: true },
    })
    expect(next).toMatchObject({ hp: 8, luck: 3, supplies: { bullet: { usedReceived: 1 } }, gunslinger: { ironsUsed: true } })
  })

  it('desconta uma munição, reduz a instância e só libera outro Tiro defensivo na rodada seguinte', () => {
    const sheet = deriveCharacter({ ...gun, play: carrying })
    expect(sheet.issues).toEqual([])
    const blocked = applyPlayAction(carrying, sheet, ironsHit)
    expect(blocked).toMatchObject({ hp: 7, supplies: { arrow: { usedReceived: 1 } }, gunslinger: { deadeye: 1, hit: true, ironsUsed: true } })
    const reloaded = JSON.parse(JSON.stringify(blocked)) as PlayState
    expect(isPlayState(reloaded)).toBe(true)
    const fresh = deriveCharacter({ ...gun, play: reloaded })
    expect(applyPlayAction(reloaded, fresh, ironsHit)).toBe(reloaded)
    const next = nextRound(reloaded)
    const failed = applyPlayAction(next, deriveCharacter({ ...gun, play: next }), { ...ironsHit, total: 4,
      shootingIrons: { ...ironsHit.shootingIrons, outcome: 'miss', damage: undefined } })
    expect(failed).toMatchObject({ hp: 4, supplies: { arrow: { usedReceived: 2 } }, gunslinger: { deadeye: 2, ironsUsed: true } })
    expect(serializeMarkdown({ ...gun, play: failed }, true)).toContain('Shooting Irons already used this round')
  })

  it('recusa tiros sem carga e usa recipientes de munição sem descontar projéteis individuais', () => {
    expect(applyPlayAction(initialPlay, deriveCharacter(gun), shot)).toBe(initialPlay)
    const supplied = { ...gun, purchases: [...gun.purchases, { id: 'quiver', quantity: 1 }] }
    const sheet = deriveCharacter({ ...supplied, play: carrying })
    expect(applyPlayAction(carrying, sheet, shot)).toBe(carrying)
    expect(applyPlayAction(carrying, sheet, { ...shot, ammo: undefined })).toMatchObject({ gunslinger: { deadeye: 1 }, supplies: carrying.supplies })
    expect(applyPlayAction(carrying, sheet, { ...ironsHit, shootingIrons: { ...ironsHit.shootingIrons, ammo: undefined } }))
      .toMatchObject({ hp: 7, supplies: carrying.supplies })
  })

  it('acompanha Mira letal ao acertar, errar e abater, com a janela de Fibra e a expiração por turno', () => {
    const run = (state: PlayState, action: Parameters<typeof applyPlayAction>[2]) => applyPlayAction(state, deriveCharacter({ ...gun, play: state }), action)
    const killed = run(carrying, { ...shot, outcome: 'kill', criticalLuck: true })
    expect(killed).toMatchObject({ gunslinger: { deadeye: 3, hit: true }, supplies: { arrow: { usedReceived: 1 } }, luck: 5 })
    expect(run(carrying, { ...shot, outcome: 'miss', criticalLuck: true })).toBe(carrying)
    const end = run(killed, turn)
    const afterMiss = run(nextRound(end), { ...shot, outcome: 'miss' })
    expect(run(afterMiss, turn).gunslinger?.deadeye).toBe(3)
    expect(run(nextRound(run(afterMiss, turn)), turn).gunslinger?.deadeye).toBe(0)
    const blinded = run(nextRound(end), { type: 'add-condition', id: 'blinded' })
    const gritted = run(blinded, { type: 'gunslinger-grit', id: 'blinded' })
    expect(gritted).toMatchObject({ conditions: [], gunslinger: { deadeye: 1, gritUsed: true } })
    expect(run(run(gritted, { type: 'add-condition', id: 'dazed' }), { type: 'gunslinger-grit', id: 'dazed' }).conditions).toEqual(['dazed'])
    const blocked = run(run(blinded, shot), { type: 'gunslinger-grit', id: 'blinded' })
    expect(blocked.conditions).toEqual(['blinded'])
    expect(nextRound(gritted, gun, 6).gunslinger).toBeUndefined()
    expect([1, 4, 8, 12, 16, 20].map(gritCost)).toEqual([undefined, 3, 2, 1, 0, 0])
    const payload = JSON.parse(serializeSheet({ ...gun, play: killed }, true))
    expect(payload.combate.ataques.find(({ id }: { id: string }) => id === shot.weapon).critic).toBe(16)
  })

  it('atravessa 1.000 rodadas de tiros e reaberturas preservando o limite por rodada', () => {
    const supplied = { ...gun, purchases: [...gun.purchases, { id: 'quiver', quantity: 1 }] }
    const sheet = deriveCharacter(supplied)
    const reaction = { ...ironsHit, total: 2, shootingIrons: { ...ironsHit.shootingIrons, ammo: undefined } }
    let active = carrying
    for (let index = 0; index < 1000; index++) {
      const reacted = applyPlayAction(active, sheet, reaction)
      expect(reacted.hp).toBe(carrying.hp)
      expect(reacted.gunslinger?.ironsUsed).toBe(true)
      expect(applyPlayAction(reacted, sheet, reaction)).toBe(reacted)
      const loaded = JSON.parse(JSON.stringify(reacted)) as PlayState
      expect(isPlayState(loaded)).toBe(true)
      active = nextRound(loaded, supplied)
      expect(active.rounds).toBe(index + 1)
    }
  })
})
