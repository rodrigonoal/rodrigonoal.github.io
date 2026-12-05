import type { ConditionEffect, UnconsciousCause } from './condition-effects'
import { alchemicalItems } from './alchemy-play'
import { potionStatusSource } from './utility-potions'

export const smellingSalts = 'smelling-salts'

const causeNames: Record<UnconsciousCause, [string, string]> = {
  'natural-sleep': ['Sono natural', 'Natural sleep'],
  'sleep-spell': ['Feitiço Sono', 'Sleep Spell'],
  'until-damaged': ['Inconsciência até sofrer dano', 'Unconscious until damaged'],
}
export const unconsciousCauseName = (cause: UnconsciousCause, english: boolean) => causeNames[cause][english ? 1 : 0]
export const isSleepEffect = (effect: ConditionEffect) => effect.id === 'unconscious'
  && (effect.unconsciousCause === 'natural-sleep' || effect.unconsciousCause === 'sleep-spell')

export function conditionSourceName(effect: Pick<ConditionEffect, 'source' | 'unconsciousCause' | 'alchemicalSource'>, english: boolean) {
  const { source, unconsciousCause, alchemicalSource } = effect
  const alchemical = alchemicalSource && alchemicalItems.get(alchemicalSource)
  if (alchemical) {
    const label = english ? alchemical.original : alchemical.name
    return source === alchemicalSource ? label : `${label} · ${source}`
  }
  if (!unconsciousCause) return potionStatusSource(source, english)
  const label = unconsciousCauseName(unconsciousCause, english)
  return source === unconsciousCause ? label : `${label} · ${source}`
}

export function remainingUnconsciousEffects(effects: ConditionEffect[] | undefined, event: 'damage' | 'wake' | 'rest') {
  if (!effects) return effects
  const causes: Record<typeof event, UnconsciousCause[]> = {
    damage: ['sleep-spell', 'until-damaged'], wake: ['natural-sleep', 'sleep-spell'], rest: ['natural-sleep'],
  }
  const surviving = effects.filter((effect) => !effect.unconsciousCause || !causes[event].includes(effect.unconsciousCause))
  return surviving.length === effects.length ? effects : surviving.length ? surviving : undefined
}
