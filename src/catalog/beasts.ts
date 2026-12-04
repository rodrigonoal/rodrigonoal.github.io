import data from './beast-reference.json'

export const beasts = data
export type Beast = typeof beasts[number]

// Alpha 4 pp. 37 and 97: Savagery raises the effective level for Polymorph at 2, 6, 10, and every four levels thereafter.
export function maxBeastHitDice(druidLevel: number) {
  return druidLevel + Math.floor((druidLevel + 2) / 4)
}

export function druidLevelForBeast(hitDice: number) {
  return Math.max(1, Math.ceil((4 * hitDice - 2) / 5))
}

export const highestBeastLevel = 10
