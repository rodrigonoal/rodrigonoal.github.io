import { spells } from '../catalog/magic'
import type { Spell } from '../catalog/magic'
import { englishSpells } from '../catalog/magic-en'
import type { Character } from '../domain/character'
import type { Decisions } from '../domain/choices'
import { RandomSelectField } from './controls'
import { displayName, useLanguage, useT } from './language'

export function assignedSpellIds(state: Decisions, sheet: Character) {
  const secrets = sheet.perkSlots.flatMap(({ id }) => {
    const perk = state.perks[id]
    return perk?.id === 'magical-secret' && perk.variant ? [perk.variant] : []
  })
  return new Set([...Object.values(state.spells), ...sheet.spells.map(({ entry }) => entry.id), ...secrets])
}

export function SpellPicker({ id, label, value, available, canRoll, onChange, descriptionId }: {
  id: string; label: string; value: string; available: (spell: Spell) => boolean;
  canRoll: (spell: Spell) => boolean; onChange: (id: string) => void; descriptionId?: string
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const choices = spells.filter((spell) => spell.id === value || available(spell))
    .sort((a, b) => displayName(language, a).localeCompare(displayName(language, b), english ? 'en' : 'pt-BR'))
  const options = choices.map((spell) => ({
    id: spell.id,
    name: displayName(language, spell),
    hint: spell.damageBase ? `${t('Dano', 'Damage')}: ${english ? englishSpells[spell.id]?.damageBase ?? spell.damageBase : spell.damageBase}` : undefined,
  }))
  return <div id={id} className="spell-picker" data-selected-id={value}>
    <RandomSelectField id={`${id}-input`} label={label} value={value} options={options} onChange={onChange}
      blank={options.length ? undefined : t('Nenhum feitiço elegível', 'No eligible spells')}
      descriptionId={descriptionId} randomLabel={t('Sortear feitiço', 'Randomize spell')}
      randomChoices={choices.filter(canRoll).map(({ id }) => id)} />
  </div>
}
