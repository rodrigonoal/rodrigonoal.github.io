import { describe, expect, it } from 'vitest'
import { initialDecisions } from '../src/domain/choices'
import type { Decisions } from '../src/domain/choices'
import { deriveCharacter } from '../src/domain/character'
import { equipInHand, handChoices, handLoadout } from '../src/domain/gear-actions'

const ready: Decisions = {
  ...initialDecisions,
  ancestry: 'dwarf', heroClass: 'rogue', array: 2,
  base: { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 },
}

describe('equipamentos do pacote e seletores das mãos', () => {
  it('acrescenta o pacote à carga e deixa o jogador equipar cada peça', () => {
    const state = { ...ready, pack: 'knight' }
    const before = deriveCharacter(state).gear
    expect(before.hands).toBe(0)
    expect(before.wornArmor).toBeUndefined()
    expect(before.wornBackpack).toBeUndefined()
    expect(before.lines.map(({ key }) => key)).toEqual(expect.arrayContaining(['heavy-armor', 'backpack']))
    const equipped = deriveCharacter({ ...state, armor: 'heavy-armor', backpack: 'backpack' }).gear
    expect(equipped).toMatchObject({ restrained: true, armorRating: 3, capacity: 14 })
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
