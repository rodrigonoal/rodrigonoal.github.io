import { deriveCharacter } from './character'
import type { Decisions } from './choices'
import { advanceCost, isLevelChoices } from './progress'
import type { LevelChoices } from './progress'
import { currentResources } from './sheet-tracking'

export function confirmAdvance(state: Decisions, level: number, choices: LevelChoices): Decisions {
  const progress = state.progress
  if (!progress?.method || level !== (progress.advances?.length ?? 0) + 2 || !isLevelChoices(choices)) return state
  const cost = advanceCost(progress, level)
  if (cost === null) return state
  const before = deriveCharacter(state)
  if (!before.ready) return state
  const next = deriveCharacter(state, choices)
  if (!next.ready) return state
  const { targetXp: _completedTarget, ...prior } = progress
  const { hp, mana, luck } = currentResources(before, state.tracking)
  return {
    ...state,
    progress: { ...prior, xp: progress.xp - cost, advances: [...progress.advances ?? [], {
      method: progress.method, choices, ...(progress.method === 'custom' && { xpCost: cost }),
    }] },
    tracking: { ...state.tracking, hp: hp ?? undefined, mana: mana ?? (next.mana === null ? undefined : 0), luck: luck ?? undefined },
  }
}
