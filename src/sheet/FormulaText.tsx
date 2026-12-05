import { ArrowDown, ArrowUp, Compass, Dices, HeartPulse, Shield, Sparkles } from 'lucide-react'
import { alchemyDamage, effectOfAlchemyItem } from '../catalog/alchemy-effects'
import { alchemyItemUse } from '../catalog/magic'
import type { AlchemyItem, AlchemyKind } from '../catalog/magic'
import { englishAlchemyItems, englishAlchemyItemUse } from '../catalog/magic-en'
import { money } from '../domain/choices'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { BookPages } from './BookPages'

export function alchemyKindName(kind: AlchemyKind, english: boolean) {
  return english ? englishAlchemyItemUse[kind].name : kind
}

export function alchemyDescription(entry: AlchemyItem, english: boolean) {
  return english ? englishAlchemyItems[entry.id] ?? entry.description : entry.description
}

export function useFormulaMarkers() {
  const t = useT()
  const effects = {
    healing: { icon: HeartPulse, label: t('Recupera PV', 'Restores HP'), tone: 'healing' },
    mana: { icon: Sparkles, label: t('Recupera Mana', 'Restores Mana'), tone: 'mana' },
    protection: { icon: Shield, label: t('Proteção', 'Protection'), tone: 'protection' },
    buff: { icon: ArrowUp, label: t('Fortalecimento', 'Buff'), tone: 'healing' },
    debuff: { icon: ArrowDown, label: t('Enfraquecimento', 'Debuff'), tone: 'fire' },
    utility: { icon: Compass, label: t('Utilidade', 'Utility'), tone: 'blunt' },
  }
  const damageLabels = {
    hit: t('Dano', 'Damage'),
    contact: t('Dano ao tocar as chamas', 'Damage on contact with flames'),
    countdown: t('Dano da condição', 'Condition damage'),
  }
  return (entry: AlchemyItem): RuleMarker[] => {
    const damage = alchemyDamage[entry.id]
    const effect = effectOfAlchemyItem(entry.id)
    const markers: RuleMarker[] = []
    if (damage) {
      const style = damage.type && damageTypes[damage.type]
      const type = damage.type && style ? `${t(damage.type, style.name)} · ` : ''
      markers.push({ icon: style ? style.icon : Dices, tone: style ? style.tone : 'blunt',
        label: `${damageLabels[damage.trigger ?? 'hit']}: ${type}${damage.dice}`, amount: damage.dice })
    }
    if (effect) markers.push(effects[effect])
    return markers
  }
}

export function FormulaTitle({ entry }: { entry: AlchemyItem }) {
  const language = useLanguage()
  const markersFor = useFormulaMarkers()
  return <span className="formula-title"><strong>{displayName(language, entry)}</strong><RuleMarkers markers={markersFor(entry)} /></span>
}

export function FormulaText({ entry }: { entry: AlchemyItem }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const kind = entry.kind
  return <div className="spell-text">
    <p className="quiet">{kind && `${alchemyKindName(kind, english)} · `}{money(entry.price, english)}{entry.singleUse ? ` · ${t('Uso único', 'Single use')}` : ''}</p>
    <p><MechanicalText text={alchemyDescription(entry, english)} /></p>
    {kind && <p><MechanicalText text={t(alchemyItemUse[kind], englishAlchemyItemUse[kind].description)} /></p>}
    <BookPages pages={[entry.page]} />
  </div>
}
