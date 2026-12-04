import { natural } from './condition-effects'

export type StudyDice = [number, number, number, number]
const empty: StudyDice = [0, 0, 0, 0]

export const studiedCount = (dice?: StudyDice) => dice?.reduce((total, count) => total + count, 0) ?? 0

export function isStudyDice(value: unknown): value is StudyDice {
  return Array.isArray(value) && value.length === 4 && value.every(natural) && natural(studiedCount(value as StudyDice))
}

export function addStudy(dice: StudyDice | undefined, quantity: number): StudyDice | undefined {
  if (!natural(quantity) || !natural(studiedCount(dice) + quantity)) return
  const [first, second, third, fourth] = dice ?? empty
  return [first, second, third, fourth + quantity]
}

export function spendStudy(dice: StudyDice | undefined): StudyDice | undefined {
  const earliest = dice?.findIndex((count) => count > 0) ?? -1
  if (!dice || earliest < 0) return
  const next: StudyDice = [...dice]
  next[earliest]--
  return next
}

export function ageStudy(dice: StudyDice | undefined, shifts = 1): StudyDice | undefined {
  if (!dice || shifts === 0 || !studiedCount(dice)) return dice
  const next: StudyDice = [dice[shifts] ?? 0, dice[shifts + 1] ?? 0, dice[shifts + 2] ?? 0, dice[shifts + 3] ?? 0]
  return studiedCount(next) > 0 ? next : undefined
}

export function eurekaMargin(level: number) {
  return level >= 2 ? Math.max(0, 10 - Math.floor((level - 2) / 4)) : null
}
