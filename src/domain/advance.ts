import { deriveCharacter } from './character'
import type { Decisions } from './choices'
import { advanceCost, initialProgress, isLevelChoices, isProgressState, supportedLevel } from './progress'
import type { LevelChoices, RecordedAdvance } from './progress'
import { currentResources } from './sheet-tracking'

export function confirmAdvance(state: Decisions, level: number, choices: LevelChoices): Decisions {
  const progress = state.progress
  if (!progress?.method) return state
  const cost = advanceCost(progress, level)
  if (cost === null) return state
  return applyAdvance(state, level, { method: progress.method, choices,
    ...(progress.method === 'custom' && { xpCost: cost }),
  }, progress.xp - cost)
}

export function advanceLevel(state: Decisions, level: number, choices: LevelChoices): Decisions {
  return applyAdvance(state, level, { method: 'manual', choices }, state.progress?.xp ?? 0)
}

function applyAdvance(state: Decisions, level: number, advance: RecordedAdvance, xp: number): Decisions {
  const progress = state.progress ?? initialProgress
  if (level > supportedLevel || level !== (progress.advances?.length ?? 0) + 2
    || !isProgressState(progress) || !isLevelChoices(advance.choices)) return state
  const before = deriveCharacter(state)
  if (!before.ready) return state
  const next = deriveCharacter(state, advance.choices)
  if (!next.ready) return state
  const { targetXp: _completedTarget, ...prior } = progress
  const { hp, mana, luck } = currentResources(before, state.tracking)
  return {
    ...state,
    progress: { ...(advance.method === 'manual' ? progress : prior), xp, advances: [...progress.advances ?? [], advance] },
    tracking: { ...state.tracking, hp: hp ?? undefined, mana: mana ?? (next.mana === null ? undefined : 0), luck: luck ?? undefined },
  }
}
