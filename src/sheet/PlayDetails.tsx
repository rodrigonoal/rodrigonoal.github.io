import { useState } from 'react'
import { Calculator, Star } from 'lucide-react'
import { englishSkillDescriptions } from '../catalog/locale'
import { englishPeopleText } from '../catalog/people-en'
import { traitText } from '../catalog/draconic'
import { glossary } from '../catalog/glossary'
import type { Character } from '../domain/character'
import { money, skillIds } from '../domain/choices'
import type { Skill } from '../domain/choices'
import { Section, TextBlocks } from './controls'
import { MechanicalText } from './MechanicalText'
import { FormulaText, FormulaTitle } from './FormulaText'
import { englishSource, statAbbreviations } from './PeopleSheet'
import { SpellText } from './SpellText'
import { SpellTitle } from './SpellIndicators'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { BookPages } from './BookPages'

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

export function PlaySkills({ sheet, pins, savePins }: { sheet: Character; pins: readonly Skill[]; savePins: (next: readonly Skill[]) => void }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const nameOf = (skill: Character['skillList'][number]) => english ? englishSkills[skill.id] : skill.name
  const sortedSkills = [...sheet.skillList].sort((a, b) => Number(b.trained) - Number(a.trained))
  const togglePin = (id: Skill) => {
    savePins(pins.includes(id) ? pins.filter((pin) => pin !== id) : [...pins, id].slice(0, 3))
  }
  return <Section id="pericias-jogo" title={t('Perícias', 'Skills')}>
    {pins.length > 0 && <dl className="pinned-skills" aria-label={t('Perícias fixadas', 'Pinned skills')}>
      {pins.map((id) => {
        const skill = sheet.skillList.find((entry) => entry.id === id)
        return skill && <div key={id}><dt><Star size={15} aria-hidden="true" fill="currentColor" />{nameOf(skill)}</dt><dd>{skill.difficulty ?? '—'}</dd></div>
      })}
    </dl>}
    <details className="reference play-skill-toggle">
      <summary>{t('Todas as perícias', 'All skills')}</summary>
      {pins.length >= 3 && <p className="unavailable-reason" id="skill-pin-status">
        {t('Desafixe uma perícia para fixar outra.', 'Unpin a skill to pin another.')}
      </p>}
      <ul className="play-skill-list">{sortedSkills.map((skill) => {
        const name = nameOf(skill)
        const pinned = pins.includes(skill.id)
        const label = pinned ? t(`Desafixar ${name}`, `Unpin ${name}`) : t(`Fixar ${name}`, `Pin ${name}`)
        return <li key={skill.id}>
          <button type="button" className="icon-action skill-pin" aria-label={label} aria-pressed={pinned} title={label}
            aria-describedby={!pinned && pins.length >= 3 ? 'skill-pin-status' : undefined}
            disabled={!pinned && pins.length >= 3} onClick={() => togglePin(skill.id)}>
            <Star aria-hidden="true" size={18} fill={pinned ? 'currentColor' : 'none'} />
          </button>
          <details>
            <summary><strong>{name}</strong><small>{statAbbreviations[language][skill.stat]}</small>
              {skill.trained && <small className="play-skill-trained">{t('Treinada', 'Trained')}</small>}</summary>
            <p><MechanicalText text={english ? englishSkillDescriptions[skill.id] : skill.text} /></p>
            {skill.socialCrit !== undefined && <p>{t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} · {skill.socialCrit}+</p>}
            {skill.id === 'craft' && <p>{t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}</p>}
            <BookPages pages={[20, 21]} />
          </details>
          <span className="skill-difficulty">{skill.difficulty ?? '—'}</span>
        </li>
      })}</ul>
    </details>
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
  const entries = [
    ...sheet.traits.map((entry) => {
      return { ...entry, name: displayName(language, entry), text: traitText(entry, sheet.draconicElement, english) }
    }),
    ...[...sheet.features, ...sheet.perks.map(({ entry }) => entry)].map((entry) =>
      ({ ...entry, name: displayName(language, entry), text: english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text })),
  ]
  return entries.length > 0 && <Section id="habilidades-jogo" title={t('Traços e habilidades', 'Traits and features')}>
    <TextBlocks entries={entries} />
  </Section>
}

export function PlayAttributes({ sheet }: { sheet: Character }) {
  const english = useLanguage() === 'en'
  const t = useT()
  return <details id="atributos-jogo" className="sheet-section reference play-attributes">
    <summary><h2>{t('Atributos', 'Stats')}</h2></summary>
    <dl className="play-stats">{sheet.stats.map(({ id, name, value }) =>
      <div key={id}><dt>{english ? englishStats[id] : name}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
  </details>
}
