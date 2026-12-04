import { BookMarked, Clover, Footprints, MessageCircle, Shield, Sword, WandSparkles } from 'lucide-react'
import type { Perk } from '../catalog/people'
import { purposeOfPerk } from '../catalog/perk-purposes'
import type { PerkPurpose } from '../catalog/perk-purposes'
import { useT } from './language'
import type { RuleMarker } from './RuleMarker'

export const isSpellRequirement = (rule: Perk['requires'][number]) => rule.kind === 'spell' || rule.kind === 'object-spell'

export function usePerkMarkers() {
  const t = useT()
  const purposes = {
    attack: { icon: Sword, tone: 'melee', label: t('Ataques e manobras', 'Attacks and maneuvers') },
    protection: { icon: Shield, tone: 'protection', label: t('Defesa, cura e proteção', 'Defense, healing and protection') },
    magic: { icon: WandSparkles, tone: 'magic', label: t('Conjuração e efeitos mágicos', 'Casting and magical effects') },
    exploration: { icon: Footprints, tone: 'exploration', label: t('Movimento e exploração', 'Movement and exploration') },
    resources: { icon: Clover, tone: 'buff', label: t('Sorte, recursos e equipamento', 'Luck, resources and gear') },
    social: { icon: MessageCircle, tone: 'social', label: t('Influência, atuação e liderança', 'Influence, performance and leadership') },
  } satisfies Record<PerkPurpose, RuleMarker>

  return (entry: Perk) => {
    const purpose = purposeOfPerk(entry.id)
    const markers: RuleMarker[] = purpose ? [purposes[purpose]] : []
    if (entry.requires.some(isSpellRequirement)) {
      markers.push({ icon: BookMarked, tone: 'requirement', label: t('Exige feitiço', 'Requires a spell') })
    }
    return markers
  }
}
