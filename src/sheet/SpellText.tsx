import { glossary } from '../catalog/glossary'
import { spellReferences } from '../catalog/magic'
import type { Spell } from '../catalog/magic'
import { englishSpellReferences, englishSpells } from '../catalog/magic-en'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { BookPages } from './BookPages'
import { creatureReferencePages } from './reference-routes'

export function SpellText({ entry, showDamage = true }: { entry: Spell; showDamage?: boolean }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const spell = english ? englishSpells[entry.id] ?? entry : entry
  const references = english ? englishSpellReferences : spellReferences
  const facts = [
    { label: t('Duração', 'Duration'), text: spell.duration },
    { label: t('Crítico', 'Critical'), text: spell.critical },
    { label: t(glossary.casting.upcast, 'Upcast'), text: spell.upcast },
  ].filter(({ text }) => text)
  return <div className="spell-text">
    {showDamage && spell.damageBase && <p><strong>{t('Dano', 'Damage')}</strong> · <strong className="mechanic-key">{spell.damageBase}</strong></p>}
    <p className="mechanics"><MechanicalText text={spell.description} /></p>
    {facts.length > 0 && <dl className="spell-facts">{facts.map(({ label, text }) => text && <div key={label}>
      <dt>{label}</dt><dd><MechanicalText text={text} /></dd>
    </div>)}</dl>}
    {entry.id === 'animate' && <p className="hint"><MechanicalText text={references.objectArmor} /></p>}
    {['adhere', 'erupt', 'goop', 'sprout', 'terraform'].includes(entry.id) && <p className="hint"><MechanicalText text={references.difficultTerrain} /></p>}
    {['bless', 'raise'].includes(entry.id) && <p className="hint"><MechanicalText text={references.silvered} /></p>}
    {entry.id === 'polymorph' && <p><a href={`#${creatureReferencePages.druid}`}>
      {t('Ver formas de Metamorfose', 'See Polymorph forms')}</a></p>}
    <BookPages pages={[entry.page]} />
  </div>
}
