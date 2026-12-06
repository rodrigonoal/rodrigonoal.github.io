import { rollDice } from './roll-dice'

export const quickDiceFaces = [4, 6, 8, 10, 12, 20] as const
export type QuickDiceFace = typeof quickDiceFaces[number]
export type QuickDiceMode = 'favor' | 'normal' | 'hinder'
export type QuickDieConfig = { sides: QuickDiceFace; count: number; explosion?: { from: number; to: number } }

export const quickDiceCountLimit = 20
export const quickDiceExplosionLimit = 20

export function rollQuickDice(pool: QuickDieConfig[], mode: QuickDiceMode, random = Math.random) {
  let capped = false
  const groups = pool.map(({ sides, count, explosion }) => {
    const dice = Array.from({ length: count }, () => {
      const readFace = () => rollDice(`d${sides}`, {}, random).value
      const chain = [readFace()]
      while (explosion && chain[chain.length - 1] >= explosion.from && chain[chain.length - 1] <= explosion.to) {
        if (chain.length > quickDiceExplosionLimit) {
          capped = true
          break
        }
        chain.push(readFace())
      }
      return chain
    })
    return { sides, dice }
  })
  const bonus = pool.some(({ sides, count }) => sides === 20 && count > 0) && mode !== 'normal'
    ? { mode, face: rollDice('d6', {}, random).value }
    : undefined
  return { groups, bonus, capped }
}
