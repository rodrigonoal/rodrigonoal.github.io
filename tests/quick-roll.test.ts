import { describe, expect, it } from 'vitest'
import { quickDiceExplosionLimit, rollQuickDice } from '../src/domain/quick-roll'

describe('rolador de dados da ficha e da Mesa', () => {
  it('mantém cada face e suas explosões na ordem em que saíram', () => {
    const draws = [.7, .9, .2, .1, .75, .4]
    const result = rollQuickDice([
      { sides: 6, count: 2, explosion: { from: 5, to: 6 } },
      { sides: 20, count: 1 },
    ], 'favor', () => draws.shift()!)
    expect(result).toEqual({
      groups: [{ sides: 6, dice: [[5, 6, 2], [1]] }, { sides: 20, dice: [[16]] }],
      bonus: { mode: 'favor', face: 3 },
      capped: false,
    })
  })

  it('rola o d6 de Desvantagem separadamente quando há um d20', () => {
    expect(rollQuickDice([{ sides: 20, count: 1 }], 'hinder', () => 0).bonus).toEqual({ mode: 'hinder', face: 1 })
    expect(rollQuickDice([{ sides: 8, count: 1 }], 'hinder', () => 0).bonus).toBeUndefined()
    expect(rollQuickDice([{ sides: 20, count: 1 }], 'normal', () => 0).bonus).toBeUndefined()
  })

  it('termina com indicação de limite quando todas as faces explodem', () => {
    const result = rollQuickDice([{ sides: 4, count: 1, explosion: { from: 1, to: 4 } }], 'normal', () => 0)
    expect(result.groups[0].dice[0]).toHaveLength(quickDiceExplosionLimit + 1)
    expect(result.capped).toBe(true)
  })
})
