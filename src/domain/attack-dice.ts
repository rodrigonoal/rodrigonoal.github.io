const dieSizes = [1, 4, 6, 8, 10, 12]

export type DamageRoll = {
  base: number
  die: boolean
  steps?: number
  count?: number
  bonus?: number
  bonusPerDie?: number
  exploding?: boolean
  countdown?: boolean
}

export type AttackDiceModifiers = { smaller?: boolean; extraAttackDice?: number }

export function damageDie({ base, steps = 0 }: Pick<DamageRoll, 'base' | 'steps'>, smaller = false) {
  if (base === 3 && !steps) return { sides: 3, overflow: 0 }
  const index = Math.max(0, dieSizes.indexOf(base) + steps)
  // Alpha 4 pp. 7 and 87. Diminution keeps a rolled die at d4 or higher.
  const adjusted = smaller && index > 0 ? Math.max(1, index - 1) : index
  return { sides: dieSizes[Math.min(adjusted, dieSizes.length - 1)], overflow: Math.max(0, adjusted - dieSizes.length + 1) }
}

export function beastDamageText(text: string, dice: AttackDiceModifiers) {
  if (!dice.smaller && !dice.extraAttackDice) return text
  const attackRoll = /^(.*?\]:\s*)\d+\s+\((\d*)d(3|4|6|8|10|12)(!)?\)/
  return text.replace(attackRoll, (matched, lead: string, amount: string, base: string, explosion?: string) => {
    const roll = { base: Number(base), die: true, count: amount ? Number(amount) : 1, exploding: !!explosion }
    const { sides } = damageDie(roll, dice.smaller)
    if (sides === roll.base && !dice.extraAttackDice) return matched
    const average = Math.floor((roll.count + (dice.extraAttackDice ?? 0)) * (sides + 1) / 2)
    return `${lead}${average} (${damageRollText(roll, dice)})`
  })
}

export function damageRollText(roll: DamageRoll, { smaller, extraAttackDice = 0 }: AttackDiceModifiers = {}) {
  const { base, die, steps, count = 1, bonus = 0, bonusPerDie = 0, exploding, countdown } = roll
  if (!die && !steps) return String(base + bonus)
  const { sides, overflow } = damageDie(roll, smaller)
  if (sides === 1) {
    const fixedBonus = bonus + bonusPerDie * count
    return `${count}${fixedBonus ? ` + ${fixedBonus}` : ''}`
  }
  const dice = count + extraAttackDice
  const plain = (quantity: number) => `${quantity > 1 ? quantity : ''}d${sides}${exploding ? '!' : ''}`
  // A Gold weapon has one countdown die. Additional attack dice roll damage of the same size.
  const notation = countdown ? [`Cd${sides}${exploding ? '!' : ''}`, ...(dice > 1 ? [plain(dice - 1)] : [])].join(' + ') : plain(dice)
  const totalBonus = bonus + (bonusPerDie + overflow) * dice
  return `${notation}${totalBonus ? ` + ${totalBonus}` : ''}`
}
