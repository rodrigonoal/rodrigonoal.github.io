import { useState } from 'react'
import { Star } from 'lucide-react'
import { englishSkillDescriptions } from '../catalog/locale'
import { englishPeopleText } from '../catalog/people-en'
import { traitText } from '../catalog/draconic'
import type { Character } from '../domain/character'
import { money, skillIds } from '../domain/choices'
import type { Skill } from '../domain/choices'
import type { PlayAction, playResources } from '../domain/play'
import type { SupplyMove } from '../domain/supplies'
import { Section, TextBlocks } from './controls'
import { MechanicalText } from './MechanicalText'
import { FormulaText, FormulaTitle } from './FormulaText'
import { englishSource } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { SpellText } from './SpellText'
import { SpellTitle } from './SpellIndicators'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { PlaySupplies } from './PlaySupplies'
import { PlayResourceful } from './PlayResourceful'
import { EquippedGear } from './GearSheet'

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
  const english = useLanguage() === 'en'
  const t = useT()
  const nameOf = (skill: Character['skillList'][number]) => english ? englishSkills[skill.id] : skill.name
  const sortedSkills = [...sheet.skillList].sort((a, b) => Number(b.trained) - Number(a.trained))
  const togglePin = (id: Skill) => {
    savePins(pins.includes(id) ? pins.filter((pin) => pin !== id) : [...pins, id].slice(0, 3))
  }
  return <Section id="pericias-jogo" title={t('Perícias', 'Skills')} lead={pins.length > 0 && t(`${pins.length}/3 fixadas`, `${pins.length}/3 pinned`)}>
    {pins.length > 0 && <dl className="pinned-skills" aria-label={t('Perícias fixadas', 'Pinned skills')}>
      {pins.map((id) => {
        const skill = sheet.skillList.find((entry) => entry.id === id)
        return skill && <div key={id}><dt><Star size={15} aria-hidden="true" fill="currentColor" />{nameOf(skill)}</dt><dd>{skill.difficulty ?? '—'}</dd></div>
      })}
    </dl>}
    <details className="reference play-skill-details">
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
            <summary><strong>{name}</strong>{skill.trained && <small>{t('Treinada', 'Trained')}</small>}</summary>
            <p><MechanicalText text={english ? englishSkillDescriptions[skill.id] : skill.text} /></p>
            {skill.socialCrit !== undefined && <p>{t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} · {skill.socialCrit}+</p>}
            {skill.id === 'craft' && <p>{t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}</p>}
          </details>
          <span className="skill-difficulty">{skill.difficulty ?? '—'}</span>
        </li>
      })}</ul>
    </details>
  </Section>
}

export function PlayMagic({ sheet }: { sheet: Character }) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  return <>
    {sheet.spells.length > 0 && <Section id="magia-jogo" title={t('Feitiços', 'Spells')}>
      <div className="text-blocks known-spells">{sheet.spells.map(({ entry, source, casts, temporary }) => <details key={entry.id}>
        <summary><SpellTitle entry={entry} /><small>{temporary ? t('Até o fim da Jornada', 'Until the end of the Shift') : english ? englishSource(source) : source}</small></summary>
        <SpellText entry={entry} />
        {casts.some(({ discount }) => discount) && <p className="quiet">
          <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} />
        </p>}
      </details>)}</div>
    </Section>}
    {sheet.formulas.length > 0 && <Section id="alquimia-jogo" title={t('Fórmulas alquímicas', 'Alchemical formulas')}>
      <div className="text-blocks">{sheet.formulas.map((entry) => <details key={entry.id}>
        <summary><FormulaTitle entry={entry} /></summary><FormulaText entry={entry} />
      </details>)}</div>
    </Section>}
  </>
}

export function PlayDetails({ state, sheet, change, current, act, move }: SheetProps & {
  current: ReturnType<typeof playResources>; act: (action: PlayAction) => void; move: (entry: SupplyMove) => void
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const entries = [
    ...sheet.traits.map((entry) => ({ ...entry, name: displayName(language, entry), text: traitText(entry, sheet.draconicElement, english) })),
    ...[...sheet.features, ...sheet.perks.map(({ entry }) => entry)].map((entry) =>
      ({ ...entry, name: displayName(language, entry), text: english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text })),
  ]
  return <div className="play-details">
    <details className="reference" id="equipamento-jogo">
      <summary>
        <span>{t('Inventário', 'Inventory')}</span>
        <small>{t('Ocupação', 'Carried slots')} {sheet.gear.occupied ?? '—'} / {sheet.gear.capacity ?? '—'} · {money(sheet.gear.balance, english)}</small>
      </summary>
      <p className="play-inventory-weapons quiet">{sheet.gear.hands}/2 {t('mãos', 'hands')} · {sheet.gear.weaponSlots}/3 {t('espaços de armas', 'weapon slots')}</p>
      {sheet.gear.occupied !== null && sheet.gear.capacity !== null && sheet.gear.occupied > sheet.gear.capacity &&
        <p className="warning play-inventory-warning" role="status">{t('Carga acima do limite. Deixe suprimentos fora da carga.',
          'Carried gear exceeds capacity. Place supplies in storage.')}</p>}
      <ul className="play-inventory">{sheet.gear.lines.filter(({ quantity }) => quantity > 0).map((line) => <li key={line.key}>
        <span>{line.quantity} × {displayName(language, line.item)}{line.metal && ` · ${displayName(language, line.metal)}`}
          {line.carriedMaterials !== undefined && <small className="play-carried-count">
            {t(`${money(line.carriedMaterials)} em materiais na carga`, `${money(line.carriedMaterials, true)} in carried materials`)}
          </small>}
          {line.quantity !== line.carried && !line.item.service && line.item.transport === undefined && <small className="play-carried-count">
            {t(`${line.carried} na carga`, `${line.carried} carried`)}
          </small>}</span>
        {line.key === sheet.gear.wornArmor?.key || line.key === sheet.gear.wornBackpack?.key || line.key === sheet.gear.wornClothing?.key
          ? <small>{t('Vestido', 'Worn')}</small>
          : (sheet.gear.heldFocus?.line.key === line.key || sheet.gear.equipped.some(({ line: equipped }) => equipped.key === line.key)) && <small>{t('Equipado', 'Equipped')}</small>}
      </li>)}</ul>
      {sheet.countPerk('resourceful') > 0 && <PlayResourceful state={state} sheet={sheet} change={change} act={act} current={current} />}
      <PlaySupplies state={state} sheet={sheet} act={act} move={move} />
      {(sheet.gear.castingEquipment?.focusOptions.length || sheet.gear.lines.some(({ carried, item }) =>
        carried > 0 && (item.weapon || item.armor || item.backpack || item.clothing))) &&
        !current.beast && current.canAttack &&
        <details className="reference play-supply-editor">
          <summary>{t('Equipar e vestir', 'Equip and wear')}</summary>
          <div className="play-tracker-body"><EquippedGear state={state} sheet={sheet} change={change} play /></div>
        </details>}
    </details>
    {entries.length > 0 && <details className="reference" id="habilidades-jogo">
      <summary>{t('Traços e habilidades', 'Traits and features')}</summary><TextBlocks entries={entries} />
    </details>}
    {sheet.stats.some(({ value }) => value !== null) && <details className="reference" id="atributos-jogo">
      <summary>{t('Atributos', 'Stats')}</summary>
      <dl className="play-stats">{sheet.stats.map(({ id, name, value }) =>
        <div key={id}><dt>{english ? englishStats[id] : name}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
    </details>}
  </div>
}
