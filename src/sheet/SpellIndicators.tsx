import { ArrowDown, ArrowUp, Compass } from 'lucide-react'
import type { Spell } from '../catalog/magic'
import { effectsOfSpell } from '../catalog/spell-effects'
import type { SpellEffect } from '../catalog/spell-effects'
import { displayName, useLanguage, useT } from './language'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'

const effectIcons = { buff: ArrowUp, debuff: ArrowDown, utility: Compass }

export function useSpellEffectLabels(): Record<SpellEffect, string> {
  const t = useT()
  return {
    buff: t('Fortalecimento (buff)', 'Buff'),
    debuff: t('Enfraquecimento (debuff)', 'Debuff'),
    utility: t('Utilidade', 'Utility'),
  }
}

export function useSpellMarkers() {
  const t = useT()
  const labels = useSpellEffectLabels()
  return ({ id, damageBase }: Spell) => {
    const markers: RuleMarker[] = []
    if (damageBase) {
      const style = damageTypes[damageBase]
      markers.push({ ...style, label: `${t('Dano', 'Damage')}: ${t(damageBase, style.name)}` })
    }
    for (const effect of effectsOfSpell(id)) {
      markers.push({ icon: effectIcons[effect], tone: effect, label: labels[effect] })
    }
    return markers
  }
}

export function SpellTitle({ entry }: { entry: Spell }) {
  const language = useLanguage()
  const markersFor = useSpellMarkers()
  return <span className="spell-title">
    <strong>{displayName(language, entry)}</strong><RuleMarkers markers={markersFor(entry)} />
  </span>
}
