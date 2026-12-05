import { useState } from 'react'
import { Calculator, Star } from 'lucide-react'
import { englishSkillDescriptions } from '../catalog/locale'
import { englishPeopleText } from '../catalog/people-en'
import { traitText } from '../catalog/draconic'
import { glossary } from '../catalog/glossary'
import { spellById } from '../domain/abilities'
import type { Character } from '../domain/character'
import { beingTypes, money, skillIds, skills, stats } from '../domain/choices'
import type { Skill } from '../domain/choices'
import { Section, TextBlocks } from './controls'
import { MechanicalText } from './MechanicalText'
import { FormulaText, FormulaTitle } from './FormulaText'
import { englishSource, statAbbreviations } from './PeopleSheet'
import { SpellText } from './SpellText'
import { SpellTitle } from './SpellIndicators'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { BookPages } from './BookPages'
import { creatureReferencePages } from './reference-routes'
import { HelperText } from './HelperText'

const perkCreatureUse = { conjurer: 'summon', familiar: 'familiar', 'animal-companion': 'companion' } as const

const pinKey = 'vagabond-pinned-skills'

function storedPins(): Skill[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(pinKey) ?? '[]')
    if (Array.isArray(saved)) return [...new Set(saved.filter((id): id is Skill => skillIds.includes(id)))].slice(0, 3)
  } catch { /* Start with no pins when storage is unavailable or invalid. */ }
  return []
}

export function usePinnedSkills() {
  const [pins, setPins] = useState<readonly Skill[]>(storedPins)
  const savePins = (next: readonly Skill[]) => {
    setPins(next)
    try {
      if (next.length > 0) localStorage.setItem(pinKey, JSON.stringify(next))
      else localStorage.removeItem(pinKey)
    } catch { /* Keep this session’s pins. */ }
  }
  return [pins, savePins] as const
}

export function PlaySkills({ sheet, pins, savePins, desktop }: {
  sheet: Character; pins: readonly Skill[]; savePins: (next: readonly Skill[]) => void; desktop: boolean
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const nameOf = (skill: Character['skillList'][number]) => english ? englishSkills[skill.id] : skill.name
  const pinRank = (id: Skill) => pins.includes(id) ? pins.indexOf(id) : pins.length
  const sortedSkills = [...sheet.skillList].sort((a, b) =>
    (desktop ? pinRank(a.id) - pinRank(b.id) : 0) || Number(b.trained) - Number(a.trained))
  const togglePin = (id: Skill) => {
    savePins(pins.includes(id) ? pins.filter((pin) => pin !== id) : [...pins, id].slice(0, 3))
  }
  const list = <>
      {pins.length >= 3 && <p className="unavailable-reason" id="skill-pin-status">
        {t('Desafixe uma perícia para fixar outra.', 'Unpin a skill to pin another.')}
      </p>}
      <ul className="play-skill-list">{sortedSkills.map((skill) => {
        const name = nameOf(skill)
        const pinned = pins.includes(skill.id)
        const label = pinned ? t(`Desafixar ${name}`, `Unpin ${name}`) : t(`Fixar ${name}`, `Pin ${name}`)
        return <li key={skill.id} data-pinned={desktop && pinned ? true : undefined}>
          <HelperText text={label}><button type="button" className="icon-action skill-pin" aria-label={label} aria-pressed={pinned}
            aria-describedby={!pinned && pins.length >= 3 ? 'skill-pin-status' : undefined}
            disabled={!pinned && pins.length >= 3} onClick={() => togglePin(skill.id)}>
            <Star aria-hidden="true" size={18} fill={pinned ? 'currentColor' : 'none'} />
          </button></HelperText>
          <details>
            <summary><strong>{name}</strong><small>{statAbbreviations[language][skill.stat]}</small>
              {skill.trained && <small className="play-skill-trained"><span className={desktop ? 'sr-only' : undefined}>
                {t('Treinada', 'Trained')}
              </span></small>}</summary>
            <p><MechanicalText text={english ? englishSkillDescriptions[skill.id] : skill.text} /></p>
            {skill.socialCrit !== undefined && <p>{t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} · {skill.socialCrit}+</p>}
            {skill.id === 'craft' && <p>{t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}</p>}
            {skill.sources.length > 0 && <small className="quiet">{skill.sources.map((source) => english ? englishSource(source) : source).join(' · ')}</small>}
            <BookPages pages={[20, 21]} />
          </details>
          <span className="skill-difficulty">{skill.difficulty ?? '—'}</span>
        </li>
      })}</ul>
  </>
  return <Section id="pericias-jogo" title={t('Perícias', 'Skills')}>
    {!desktop && pins.length > 0 && <dl className="pinned-skills" aria-label={t('Perícias fixadas', 'Pinned skills')}>
      {pins.map((id) => {
        const skill = sheet.skillList.find((entry) => entry.id === id)
        return skill && <div key={id}><dt><Star size={15} aria-hidden="true" fill="currentColor" />{nameOf(skill)}</dt><dd>{skill.difficulty ?? '—'}</dd></div>
      })}
    </dl>}
    {desktop ? <div className="play-skill-table">{list}</div> : <details className="reference play-skill-toggle">
      <summary>{t('Todas as perícias', 'All skills')}</summary>{list}
    </details>}
  </Section>
}

export function PlayMagic({ sheet, castMax, openCalculator }: {
  sheet: Character; castMax: number | null; openCalculator: () => void
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  return <Section id="magia-jogo" title={t('Feitiços', 'Spells')} lead={
    <button className="play-calculator-button" type="button" aria-haspopup="dialog"
      aria-label={t('Abrir calculadora de magia', 'Open spell calculator')} onClick={openCalculator}>
      <Calculator size={17} aria-hidden="true" />{t('Calculadora', 'Calculator')}
    </button>
  }>
    {castMax !== null && <p className="play-cast-limit">{t(glossary.casting.castMax, 'Max Mana per Spell')} <strong>{castMax}</strong></p>}
    <div className="text-blocks known-spells">{sheet.spells.map(({ entry, source, casts, temporary }) => <details key={entry.id}>
      <summary><SpellTitle entry={entry} /><small>{temporary ? t('Até o fim da Jornada', 'Until the end of the Shift') : english ? englishSource(source) : source}</small></summary>
      <SpellText entry={entry} />
      {casts.some(({ discount }) => discount) && <p className="quiet">
        <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} />
      </p>}
    </details>)}</div>
  </Section>
}

export function PlayAlchemy({ sheet }: { sheet: Character }) {
  const t = useT()
  return sheet.formulas.length > 0 && <Section id="alquimia-jogo" title={t('Fórmulas alquímicas', 'Alchemical formulas')}>
    <div className="text-blocks">{sheet.formulas.map((entry) => <details key={entry.id}>
      <summary><FormulaTitle entry={entry} /></summary><FormulaText entry={entry} />
    </details>)}</div>
  </Section>
}

export function PlayTraits({ sheet }: { sheet: Character }) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const ancestry = sheet.ancestry && displayName(language, sheet.ancestry)
  const heroClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const levelLabel = (level: number) => t(`Nv. ${level}`, `Lv. ${level}`)
  const source = (origin?: string, level?: number) => [origin, level && levelLabel(level)].filter(Boolean).join(' · ')
  const localize = (entry: Character['features'][number] | Character['perks'][number]['entry']) => ({
    name: displayName(language, entry), text: english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text,
  })
  const groupOrder = { class: 0, general: 1, ancestry: 2 }
  const perks = new Map<string, { name: string; text: string; group: keyof typeof groupOrder; origin?: string; level?: number;
    count: number; granted?: boolean; creatureUse?: typeof perkCreatureUse[keyof typeof perkCreatureUse] }>()
  for (const { entry, slot, decision } of sheet.perks) {
    const advance = /^level-(\d+)(-fighter)?$/.exec(slot)
    const ancestral = /^(?:replace-)?ancestry(?:-|$)/.test(slot)
    const classPerk = !!advance?.[2] || /^(?:replace-)?class-/.test(slot)
    const group = ancestral ? 'ancestry' : classPerk ? 'class' : 'general'
    const origin = ancestral ? ancestry : classPerk ? heroClass : undefined
    const level = advance ? Number(advance[1]) : classPerk ? 1 : undefined
    const variant = decision?.variant
    const key = `${entry.id}:${variant ?? ''}:${group}`
    const previous = perks.get(key)
    if (previous) {
      previous.count++
      if (level && (!previous.level || level > previous.level)) previous.level = level
      continue
    }
    const localized = localize(entry)
    const chosenSpell = variant && entry.choice === 'spell' ? spellById.get(variant) : undefined
    const choice = !variant ? undefined : entry.choice === 'attribute' ? (english ? englishStats : stats)[variant as keyof typeof stats]
      : entry.choice === 'training' ? (english ? englishSkills[variant as Skill] : skills[variant as Skill]?.name)
        : chosenSpell ? displayName(language, chosenSpell) : entry.choice === 'being-type' ? t(beingTypes[variant as keyof typeof beingTypes], variant) : undefined
    const creatureUse = perkCreatureUse[entry.id as keyof typeof perkCreatureUse]
    perks.set(key, { ...localized, name: [localized.name, choice].filter(Boolean).join(' · '), group, origin, level, count: 1,
      granted: slot.startsWith('ancestry-'), creatureUse })
  }
  const entries = [
    ...sheet.traits.map((entry) => ({ id: entry.id, name: displayName(language, entry),
      text: traitText(entry, sheet.draconicElement, english), source: ancestry, group: groupOrder.ancestry, sortLevel: 0 })),
    ...sheet.features.map((entry) => ({ id: entry.id, ...localize(entry), source: source(heroClass, entry.level),
      group: groupOrder.class, sortLevel: entry.level })),
    ...[...perks].map(([id, perk]) => ({ id, name: perk.count > 1 ? `${perk.name} ×${perk.count}` : perk.name,
      text: perk.text, source: perk.granted ? [t('Talento concedido', 'Granted perk'), perk.origin].filter(Boolean).join(' · ') : source(perk.origin, perk.level),
      group: groupOrder[perk.group],
      related: perk.creatureUse && <p><a href={`#${creatureReferencePages[perk.creatureUse]}`}>
        {t('Ver criaturas elegíveis', 'See eligible creatures')}</a></p>,
      sortLevel: perk.group === 'class' ? (perk.level ?? 1) : 0 })),
  ].sort((a, b) => a.group - b.group || a.sortLevel - b.sortLevel || a.name.localeCompare(b.name, language))
  return entries.length > 0 && <Section id="habilidades-jogo" title={t('Traços e habilidades', 'Traits and features')}>
    <TextBlocks entries={entries} />
  </Section>
}

export function PlayAttributes({ sheet, desktop }: { sheet: Character; desktop: boolean }) {
  const english = useLanguage() === 'en'
  const t = useT()
  return <details id="atributos-jogo" className="sheet-section reference play-attributes" open={desktop}>
    <summary><h2>{t('Atributos', 'Stats')}</h2></summary>
    <dl className="play-stats">{sheet.stats.map(({ id, name, value }) =>
      <div key={id}><dt>{english ? englishStats[id] : name}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
  </details>
}
