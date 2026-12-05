import type { Decisions } from '../../src/domain/choices'
import { initialDecisions } from '../../src/domain/choices'

export const buyer: Decisions = {
  ...initialDecisions, ancestry: 'draken', heroClass: 'vanguard', resistance: 'acid', array: 2,
  base: { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 },
  trainings: { 0: 'detect', 1: 'survival' },
  perks: { initial: { id: 'pack-mule' } },
  clothing: 'casual-clothes',
}
