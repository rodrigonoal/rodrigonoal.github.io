import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { equipInHand, handChoices, handLoadout } from '../src/domain/gear-actions'
import { applyPlayAction, initialPlay, isPlayState } from '../src/domain/play'
import type { PlayAction } from '../src/domain/play'
import { moveSupplies } from '../src/domain/supplies'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'

const rogue: Decisions = {
  ...buyer, heroClass: 'rogue', perks: { initial: { id: 'knife-juggler' } },
}

function act(character: Decisions, action: PlayAction) {
  const previous = character.play ?? initialPlay
  const play = applyPlayAction(previous, deriveCharacter(character), action, character.rulings)
  return play === previous ? character : { ...character, play }
}

const lineOf = (character: Decisions, id: string) => deriveCharacter(character).gear.lines.find(({ key }) => key === id)
const recall = (character: Decisions, id: string, metal?: string, materialValue?: number) =>
  act(character, { type: 'remember-item', item: { id, metal, materialValue } })

describe('Sempre preparado no Alpha 4', () => {
  it('respeita o limite inclusivo de 50 pratas e só gasta Sorte quando registra o item', () => {
    expect(deriveCharacter(rogue).countPerk('resourceful')).toBe(1)
    expect(deriveCharacter(rogue).issues).toEqual([])
    expect(recall(buyer, 'rope')).toBe(buyer)
    for (const id of ['potion-healing-i', 'wagon', 'mule', 'materials', 'unknown']) {
      expect(recall(rogue, id)).toBe(rogue)
    }
    expect(recall(rogue, 'dagger', 'silver')).toBe(rogue)
    expect(recall(rogue, 'glass-bottle', 'silver')).toBe(rogue)
    const gear = deriveCharacter(rogue).gear
    const remembered = recall(rogue, 'pottery-tools')
    expect(remembered.play?.luck).toBe(3)
    expect(remembered.purchases).toBe(rogue.purchases)
    expect(deriveCharacter(remembered).gear.balance).toBe(gear.balance)
    expect(lineOf(remembered, 'pottery-tools')).toMatchObject({
      quantity: 1, carried: 1, paid: 0, occupancy: 2, startingQuantity: 0,
      sources: [{ name: 'Lembrado com Sempre preparado', quantity: 1 }],
    })
    for (const play of [
      { ...initialPlay, luck: 0 }, { ...initialPlay, hp: 0 }, { ...initialPlay, conditions: ['unconscious'] as const },
      { ...initialPlay, conditions: ['incapacitated'] as const },
    ]) {
      const unavailable = { ...rogue, play: { ...play, conditions: [...play.conditions] } }
      expect(recall(unavailable, 'rope')).toBe(unavailable)
    }
    const dazed = { ...rogue, play: { ...initialPlay, conditions: ['dazed' as const] } }
    expect(recall(dazed, 'rope').play?.luck).toBe(3)
  })

  it('aplica as decisões da mesa e preserva a variante ao equipar, reabrir, guardar e exportar', () => {
    expect(recall(rogue, 'bucket')).toBe(rogue)
    expect(recall(rogue, 'sack')).toBe(rogue)
    expect(recall(rogue, 'can-opener')).toBe(rogue)
    expect(recall(rogue, 'club', 'silver')).toBe(rogue)
    const adjudicated = { ...rogue, rulings: { 'bucket-price': 'five-copper', 'slots-sack': '0',
      'metal-club@silver': 'confirmed', 'slots-can-opener': '2', 'slots-materials:5000': '1' } }
    const stocked = recall(recall(recall(recall(adjudicated, 'bucket'), 'sack'), 'can-opener'), 'club', 'silver')
    expect(stocked.play?.luck).toBe(0)
    expect(lineOf(stocked, 'can-opener')?.occupancy).toBe(2)
    expect(lineOf(stocked, 'sack')?.occupancy).toBe(1)
    const gear = deriveCharacter(stocked).gear
    const loadout = handLoadout(stocked, gear)
    const club = handChoices(gear, loadout, 'left').find(({ line }) => line.key === 'club@silver')
    expect(club).toBeDefined()
    const equipped = { ...stocked, ...equipInHand(loadout, 'left', club) }
    expect(deriveCharacter(equipped).gear.equipped[0].line.metal?.id).toBe('silver')
    const reopened = JSON.parse(JSON.stringify(equipped)) as Decisions
    expect(isPlayState(reopened.play)).toBe(true)
    const patch = moveSupplies(reopened.stored, lineOf(reopened, 'club@silver'), 1, 'store')
    expect(patch).toEqual({ 'club@silver': 1 })
    expect(lineOf({ ...reopened, stored: patch! }, 'club@silver')).toMatchObject({ carried: 0, quantity: 1 })
    const exported = JSON.parse(serializeSheet(reopened, true))
    expect(exported.inventario.itens.find(({ chave }: { chave: string }) => chave === 'club@silver')).toMatchObject({
      quantidade: 1, valorUnitarioCobre: 2000, origens: [{ name: 'Recalled with Resourceful', quantity: 1 }],
    })
    expect(serializeMarkdown(reopened, true)).toContain('Club')
    const fraction = { ...adjudicated, rulings: { ...adjudicated.rulings, 'slots-materials:1234': '0' } }
    const materials = recall(recall(fraction, 'materials', undefined, 5000), 'materials', undefined, 1234)
    expect(lineOf(materials, 'materials:5000')).toMatchObject({ materialsRemaining: 5000, carriedMaterials: 5000, occupancy: 1 })
    expect(lineOf(materials, 'materials:1234')).toMatchObject({ materialsRemaining: 1234, carriedMaterials: 1234, occupancy: 1 })
    expect(isPlayState(JSON.parse(JSON.stringify(materials.play)))).toBe(true)
  })

  it('usa o mesmo estoque para ração comprada, lembrada, recebida e consumida', () => {
    let character: Decisions = {
      ...rogue, purchases: [{ id: 'rations', quantity: 1 }],
      play: { ...initialPlay, hp: 1 }, stored: { rations: 1 },
    }
    character = act(character, { type: 'receive-supply', id: 'rations', quantity: 1 })
    character = recall(character, 'rations')
    character = act(character, { type: 'breather', food: true, carriedRation: true })
    expect(character.play).toMatchObject({ hp: 4, luck: 3, breatherUsed: true })
    expect(lineOf(character, 'rations')).toMatchObject({
      quantity: 2, carried: 1, spent: 1,
      sources: [
        { name: 'Compra avulsa', quantity: 1 }, { name: 'Recebido em jogo', quantity: 1 },
        { name: 'Lembrado com Sempre preparado', quantity: 1 },
      ],
    })
    character = act(character, { type: 'spend-supply', id: 'rations', quantity: 1 })
    expect(lineOf(character, 'rations')).toMatchObject({ quantity: 1, carried: 0, spent: 2 })
    expect(isPlayState(JSON.parse(JSON.stringify(character.play)))).toBe(true)
  })

  it('considera o talento escolhido, o bônus da mochila vestida e os espaços ocupados por Fadiga', () => {
    const trained: Decisions = {
      ...buyer, trainings: { 0: 'craft', 1: 'survival' }, perks: { initial: { id: 'resourceful' } },
      purchases: [{ id: 'backpack', quantity: 1 }, { id: 'rope', quantity: 10 }],
      backpack: 'backpack', play: { ...initialPlay, fatigue: 1 },
    }
    expect(deriveCharacter(trained).countPerk('resourceful')).toBe(1)
    const gear = deriveCharacter(trained).gear
    expect(gear).toMatchObject({ capacity: 14, occupied: 12 })
    expect(deriveCharacter(recall(trained, 'pottery-tools')).gear.occupied).toBe(14)
    const withoutPack = { ...trained, backpack: '' }
    expect(recall(withoutPack, 'pottery-tools')).toBe(withoutPack)
    const withoutTraining = { ...trained, trainings: buyer.trainings }
    expect(recall(withoutTraining, 'rope')).toBe(withoutTraining)
  })

  it('cruza 1.512 combinações de carga, agrupamento, espaços de mesa, estoque e Sorte', () => {
    for (const item of ['dagger', 'arrow', 'sack'] as const) {
      for (const quantity of [0, 1, 9, 10, 11, 19, 20]) {
        for (const stored of [0, Math.min(1, quantity), quantity]) {
          for (const spare of [-1, 0, 1, 2]) {
            for (const slots of [0, 1]) {
              for (const luck of [0, 1, 4]) {
                const stock = { ...rogue, play: { ...initialPlay, luck }, rulings: { 'slots-sack': String(slots) },
                  purchases: quantity ? [{ id: item, quantity }] : [], stored: { [item]: stored } }
                const before = deriveCharacter(stock).gear
                const ropes = Math.max(0, before.capacity! - before.occupied! - spare)
                const character = ropes ? { ...stock, purchases: [...stock.purchases, { id: 'rope', quantity: ropes }] } : stock
                const occupied = before.occupied! + ropes
                const grouped = item !== 'sack' || slots === 0
                const added = grouped ? Number((quantity - stored) % 10 === 0) : 1
                const result = recall(character, item)
                if (!luck || occupied + added > before.capacity!) expect(result).toBe(character)
                else {
                  expect(result.play?.luck).toBe(luck - 1)
                  expect(deriveCharacter(result).gear.occupied).toBe(occupied + added)
                  expect(lineOf(result, item)).toMatchObject({ quantity: quantity + 1, carried: quantity - stored + 1 })
                  expect(isPlayState(JSON.parse(JSON.stringify(result.play)))).toBe(true)
                }
              }
            }
          }
        }
      }
    }
  })

  it('recusa históricos fora do catálogo, chaves incorretas e contagens inconsistentes', () => {
    const remembered = { received: 2, usedReceived: 0, usedStarting: 0, remembered: 2, item: { id: 'rope' } }
    for (const [key, history] of [
      ['rope', { ...remembered, remembered: 3 }],
      ['rope', { ...remembered, crafted: 1 }],
      ['rope', { ...remembered, remembered: 1 }],
      ['rope', { ...remembered, item: { id: 'wagon' } }],
      ['rope', { ...remembered, item: undefined }],
      ['club@steel', { ...remembered, item: { id: 'club', metal: 'silver' } }],
      ['dagger@silver', { ...remembered, item: { id: 'dagger', metal: 'silver' } }],
      ['materials:5001', { ...remembered, item: { id: 'materials', materialValue: 5001 } }],
    ] as const) expect(isPlayState({ ...initialPlay, supplies: { [key]: history } })).toBe(false)
  })
})
