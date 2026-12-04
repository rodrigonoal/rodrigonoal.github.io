import { between, natural } from './condition-effects'

export type StudyDice = [number, number, number, number]
const empty: StudyDice = [0, 0, 0, 0]

export const studiedCount = (dice?: StudyDice) => dice?.reduce((total, count) => total + count, 0) ?? 0

export function isStudyDice(value: unknown): value is StudyDice {
  return Array.isArray(value) && value.length === 4 && value.every(natural) && natural(studiedCount(value as StudyDice))
}

export function addStudy(dice: StudyDice | undefined, quantity: number, shifts = 4): StudyDice | undefined {
  if (!between(shifts, 1, 4) || !natural(quantity) || !natural(studiedCount(dice) + quantity)) return
  const next: StudyDice = [...(dice ?? empty)]
  next[shifts - 1] += quantity
  return next
}

export function spendStudy(dice: StudyDice | undefined, shifts?: number): StudyDice | undefined {
  if (!dice || shifts !== undefined && !between(shifts, 1, 4)) return
  const bucket = shifts === undefined ? dice.findIndex((count) => count > 0) : shifts - 1
  if (!dice[bucket]) return
  const next: StudyDice = [...dice]
  next[bucket]--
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
