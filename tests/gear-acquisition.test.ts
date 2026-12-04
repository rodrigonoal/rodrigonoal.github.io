import { describe, expect, it } from 'vitest'
import { initialDecisions } from '../src/domain/choices'
import type { Decisions } from '../src/domain/choices'
import { deriveCharacter } from '../src/domain/character'
import { defaultWearables, equipInHand, handChoices, handLoadout } from '../src/domain/gear-actions'

const ready: Decisions = {
  ...initialDecisions,
  ancestry: 'dwarf', heroClass: 'rogue', array: 2,
  base: { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 },
}

describe('equipamentos do pacote e seletores das mãos', () => {
  it('veste armadura e mochila do pacote, mantendo as duas mãos livres', () => {
    const state = { ...ready, pack: 'conman' }
    const equipped = defaultWearables(ready, state, deriveCharacter(state).gear)
    expect(equipped).toEqual({ armor: 'light-armor', backpack: 'backpack', clothing: 'casual-clothes' })
    expect(deriveCharacter({ ...state, ...equipped }).gear.hands).toBe(0)
  })

  it('preserva a arma e a armadura em uso ao receber um pacote com conflito', () => {
    const wearing: Decisions = {
      ...ready,
      purchases: [{ id: 'dagger', quantity: 1 }, { id: 'light-armor', quantity: 1 }],
      armor: 'light-armor', weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    }
    const state = { ...wearing, pack: 'warrior' }
    expect(defaultWearables(wearing, state, deriveCharacter(state).gear)).toEqual({
      armor: 'light-armor', backpack: 'backpack', clothing: 'casual-clothes',
    })
    expect(wearing.weapons).toEqual([{ item: 'dagger', copy: 1, grip: '1h' }])
    expect(wearing.armor).toBe('light-armor')
  })

  it('veste armadura do kit mesmo quando a Força deixa o personagem Contido', () => {
    const state = { ...ready, pack: 'knight' }
    const worn = defaultWearables(ready, state, deriveCharacter(state).gear)
    expect(worn.armor).toBe('heavy-armor')
    expect(deriveCharacter({ ...state, ...worn }).gear.restrained).toBe(true)
    const buyer = { ...ready, purchases: [{ id: 'heavy-armor', quantity: 1 }, { id: 'backpack', quantity: 1 }] }
    expect(defaultWearables(ready, buyer, deriveCharacter(buyer).gear)).toEqual({
      armor: '', backpack: 'backpack', clothing: 'casual-clothes',
    })
  })

  it('contabiliza as duas mãos de uma arma e preserva o lado esquerdo ou direito ao liberar a outra', () => {
    const state = { ...ready, pack: 'nomad', weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'right' }] } satisfies Decisions
    const gear = deriveCharacter(state).gear
    const loadout = handLoadout(state, gear)
    const leftOptions = handChoices(gear, loadout, 'left')
    expect(leftOptions.map(({ id }) => id)).not.toContain('weapon:shortbow|1|2h')
    expect(leftOptions.map(({ id }) => id)).not.toContain('weapon:dagger|1|1h')
    const rightOptions = handChoices(gear, loadout, 'right')
    const bow = rightOptions.find(({ id }) => id === 'weapon:shortbow|1|2h')
    const withBow = { ...state, ...equipInHand(loadout, 'right', bow) }
    const bowGear = deriveCharacter(withBow).gear
    expect(bowGear.attacks.map(({ id }) => id)).toEqual(['shortbow-1'])
    const bowLoadout = handLoadout(withBow, bowGear)
    expect(bowLoadout.left?.id).toBe(bowLoadout.right?.id)
    expect(equipInHand(bowLoadout, 'left').weapons).toEqual([])
    expect(equipInHand(loadout, 'left').weapons).toEqual(state.weapons)
  })
})
