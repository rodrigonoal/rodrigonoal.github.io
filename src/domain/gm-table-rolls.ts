import type { GmRandomTable } from '../catalog/gm-random-tables'
import { diceDomain, rollDice } from './roll-dice'
import type { DiceOptions } from './roll-dice'

export type GmRollOptions = { count: number; presence: number; highest: boolean; removed: number[] }
export const initialGmRollOptions: GmRollOptions = { count: 1, presence: 0, highest: false, removed: [] }

function diceFor(table: GmRandomTable, settings: GmRollOptions) {
  const expression = table.mode === 'highest' && settings.highest ? '2d6' : table.dice
  const options: DiceOptions = table.mode === 'presence' ? { modifier: settings.presence }
    : table.mode === 'pool' ? { count: settings.count }
      : table.mode === 'highest' && settings.highest ? { keepHighest: 1 } : {}
  return { expression, options }
}

export function possibleGmResults(table: GmRandomTable, settings = initialGmRollOptions) {
  const { expression, options } = diceFor(table, settings)
  const values = diceDomain(expression, options)
  return table.mode === 'cards' ? values.filter((index) => !settings.removed.includes(index)) : values
}

export function resolveGmResult(table: GmRandomTable, raw: string, settings = initialGmRollOptions) {
  if (!raw.trim()) return { kind: 'empty' } as const
  const value = Number(raw)
  if (!/^\d+$/.test(raw.trim()) || !possibleGmResults(table, settings).includes(value)) return { kind: 'invalid' } as const
  const entry = table.rows.find(({ first, last }) => value >= first && value <= last)
  return entry ? { kind: 'resolved', value, entry } as const : { kind: 'unlisted', value } as const
}

export function rollGmTable(table: GmRandomTable, settings = initialGmRollOptions, random = Math.random) {
  const { expression, options } = diceFor(table, settings)
  if (table.mode === 'cards') {
    const remaining = possibleGmResults(table, settings)
    if (!remaining.length) return undefined
    const { value } = rollDice(`d${remaining.length}`, {}, random)
    return { value: remaining[value - 1], faces: [], kept: [], modifier: 0 }
  }
  return rollDice(expression, options, random)
}
