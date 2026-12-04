import { glossary } from '../catalog/glossary'
import { spellReferences } from '../catalog/magic'
import type { Spell } from '../catalog/magic'
import { englishSpellReferences, englishSpells } from '../catalog/magic-en'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { distanceText } from './distance'

export function SpellText({ entry, showDamage = true }: { entry: Spell; showDamage?: boolean }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const spell = english ? englishSpells[entry.id] ?? entry : entry
  const references = english ? englishSpellReferences : spellReferences
  return <div className="spell-text">
    {showDamage && spell.damageBase && <p className="quiet">{t('Dano', 'Damage')}: {spell.damageBase}</p>}
    <p className="mechanics"><MechanicalText text={spell.description} /></p>
    {spell.duration && <p><strong>{t('Duração', 'Duration')}</strong> · <MechanicalText text={spell.duration} /></p>}
    {spell.critical && <p><strong>{t('Crítico', 'Critical')}</strong> · <MechanicalText text={spell.critical} /></p>}
    {spell.upcast && <p><strong>{t(glossary.casting.upcast, 'Upcast')}</strong> · <MechanicalText text={spell.upcast} /></p>}
    {entry.id === 'animate' && <p className="hint">{references.objectArmor}</p>}
    {['adhere', 'erupt', 'goop', 'sprout', 'terraform'].includes(entry.id) && <p className="hint">{distanceText(references.difficultTerrain, english)}</p>}
    {['bless', 'raise'].includes(entry.id) && <p className="hint">{references.silvered}</p>}
  </div>
}
