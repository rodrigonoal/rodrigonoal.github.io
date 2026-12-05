const dieSizes = [1, 4, 6, 8, 10, 12]

export type DamageRoll = {
  base: number
  die: boolean
  steps?: number
  bonus?: number
  bonusPerDie?: number
  exploding?: boolean
  countdown?: boolean
}

export function damageDie({ base, steps = 0 }: Pick<DamageRoll, 'base' | 'steps'>) {
  if (base === 3 && !steps) return { sides: 3, overflow: 0 }
  const index = Math.max(0, dieSizes.indexOf(base) + steps)
  return { sides: dieSizes[Math.min(index, dieSizes.length - 1)], overflow: Math.max(0, index - dieSizes.length + 1) }
}

export function damageRollText(roll: DamageRoll) {
  const { base, die, steps, bonus = 0, bonusPerDie = 0, exploding, countdown } = roll
  if (!die && !steps) return String(base + bonus)
  const { sides, overflow } = damageDie(roll)
  const notation = sides === 1 ? '1' : `${countdown ? 'Cd' : 'd'}${sides}${exploding ? '!' : ''}`
  const totalBonus = bonus + bonusPerDie + overflow
  return `${notation}${totalBonus ? ` + ${totalBonus}` : ''}`
}
