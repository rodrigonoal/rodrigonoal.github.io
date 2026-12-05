import { deriveCharacter } from './character'
import type { Decisions } from './choices'
import { playResources, reconcilePlay } from './play'
import { advanceCost, isLevelChoices } from './progress'
import type { LevelChoices } from './progress'

export function confirmAdvance(state: Decisions, level: number, choices: LevelChoices): Decisions {
  const progress = state.progress
  if (!progress?.method || level !== (progress.advances?.length ?? 0) + 2 || !isLevelChoices(choices)) return state
  const cost = advanceCost(progress, level)
  if (cost === null) return state
  const before = deriveCharacter(state)
  if (!before.ready) return state
  const next = deriveCharacter(state, choices)
  if (!next.ready) return state
  const advanced = {
    ...state,
    progress: { ...progress, xp: progress.xp - cost, advances: [...progress.advances ?? [], { method: progress.method, choices }] },
  }
  const play = state.play
  if (!play) return advanced
  const current = playResources(play, before)
  return {
    ...advanced,
    play: reconcilePlay({ ...play, hp: current.hp ?? undefined, mana: current.mana ?? (next.mana === null ? undefined : 0), luck: current.luck ?? undefined }, next),
  }
}
