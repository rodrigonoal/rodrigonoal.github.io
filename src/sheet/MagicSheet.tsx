import { perkTitles, traitTitles } from '../catalog/editorial-names'
import { alchemyRules, castingLimitReference, castingRules, deliveries, trinketRules, trinketSuggestions } from '../catalog/magic'
import { englishAlchemyRules, englishCastingRules, englishDeliveries, englishTrinketRules, englishTrinketSuggestions } from '../catalog/magic-en'
import { classCastingSkills, spellById } from '../domain/abilities'
import { money } from '../domain/choices'
import type { Skill } from '../domain/choices'
import { RandomSelectField, RollButton, Section, SelectField } from './controls'
import { englishSource, skillOptions } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { SpellText } from './SpellText'
import { SpellTitle } from './SpellIndicators'
import { assignedSpellIds, SpellPicker } from './SpellPicker'
import { alchemyKindName, FormulaText, FormulaTitle } from './FormulaText'
import { referencePages } from './RulesReference'

const overlapOptions = [
  { id: 'class-replacement', pt: `Preservar a ${traitTitles['naturally-attuned']} no feitiço obrigatório e substituir a concessão da classe.`, en: 'Keep Naturally Attuned on the mandatory spell and replace the class grant.' },
  { id: 'elf-replacement', pt: 'Preservar o feitiço obrigatório da classe e substituir a concessão élfica.', en: 'Keep the mandatory class spell and replace the elven grant.' },
]
const secretOverlapOption = { id: 'class-replacement', pt: `Preservar ${perkTitles['magical-secret']} no feitiço obrigatório e substituir a concessão da classe.`, en: 'Keep Magical Secret on the mandatory spell and replace the class grant.' }
const multipleOverlapOption = { id: 'class-and-elf-replacement', pt: `Preservar ${perkTitles['magical-secret']} e substituir as concessões da classe e do elfo.`, en: 'Keep Magical Secret and replace the class and elven grants.' }

export function Magic({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  if (!sheet.spellSlots.length && !sheet.spells.length) return null
  const selected = new Set(sheet.spells.map(({ entry }) => entry.id))
  const assigned = assignedSpellIds(state, sheet)
  const classSlots = sheet.spellSlots.filter(({ id }) => id.startsWith('class-'))
  const needsDamage = (id: string) => {
    if (!sheet.heroClass?.casting?.damageBase || !id.startsWith('class-')) return false
    const otherChoices = classSlots.filter((slot) => slot.id !== id).map((slot) => state.spells[slot.id])
    const otherDamage = otherChoices.some((choice) => selected.has(choice) && spellById.get(choice)?.damageBase)
    const replacesDamage = Boolean(spellById.get(state.spells[id])?.damageBase)
    return !otherDamage && (replacesDamage || otherChoices.every(Boolean))
  }
  const slotsLeft = sheet.issues.filter(({ field }) => field.startsWith('spell-') && field !== 'spell-overlap').length
  const damagePending = sheet.issues.some(({ field }) => field === 'damage-base')
  const replacements = sheet.overlapSource === 'elf'
    ? [...overlapOptions, ...(sheet.multipleOverlap ? [multipleOverlapOption] : [])] : [secretOverlapOption]
  const rules = english ? englishCastingRules : castingRules
  const setSpell = (slot: string, id: string) => {
    const spells = { ...state.spells }
    if (id) spells[slot] = id
    else delete spells[slot]
    change({ spells })
  }
  return <Section id="magia" title={t('Feitiços', 'Spells')} lead={`${slotsLeft} ${t('escolhas restantes', 'choices remaining')}`}>
    {damagePending && <p id="damage-base" className="quiet spell-requirement"><MechanicalText text={t('Pelo menos um feitiço de classe precisa ter base de dano.', 'At least one class spell must have a damage base.')} /></p>}
    {state.ancestry === 'elf' && !sheet.heroClass?.casting && <SelectField id="elfSkill" label={t(`Perícia de conjuração élfica (${traitTitles['naturally-attuned']})`, 'Elven casting skill (Naturally Attuned)')}
      value={state.elfSkill} options={skillOptions(english).filter(({ id }) => classCastingSkills.has(id))
        .sort((a, b) => a.name.localeCompare(b.name, english ? 'en' : 'pt-BR'))}
      onChange={(id) => change({ elfSkill: id as Skill | '' })} />}
    <div className="choice-list">{sheet.spellSlots.map(({ id, label }) => {
      const requireDamage = needsDamage(id)
      return <SpellPicker key={id} id={`spell-${id}`}
        label={english ? ({ elf: 'Naturally Attuned spell', 'elf-replacement': 'Elven replacement spell', 'class-replacement': 'Class replacement spell' }[id] ?? `Class spell ${id.split('-').at(-1)}`) : label}
        value={state.spells[id] ?? ''}
        descriptionId={damagePending && id.startsWith('class-') ? 'damage-base' : undefined}
        available={(entry) => !selected.has(entry.id) || id === 'elf' && sheet.heroClass?.casting?.requiredSpell === entry.id}
        canRoll={(entry) => !assigned.has(entry.id) && (!requireDamage || Boolean(entry.damageBase))}
        onChange={(value) => setSpell(id, value)} />
    })}</div>
    {sheet.overlap && <SelectField id="spell-overlap" label={t('Substituição de feitiço · decisão da mesa', 'Redundant spell · GM ruling')}
      value={sheet.overlapRuling ?? ''} options={replacements.map((option) => ({ id: option.id, name: t(option.pt, option.en) }))}
      onChange={(id) => change({ rulings: { ...state.rulings, 'spell-overlap': id } })} />}
    {sheet.spells.length > 0 && <h3 className="known-spells-heading">{t('Feitiços aprendidos', 'Known spells')}</h3>}
    <div className="text-blocks known-spells">
      {sheet.spells.map(({ entry, source, casts }) => <details key={entry.id}>
        <summary><SpellTitle entry={entry} /><small>{english ? englishSource(source) : source}</small></summary>
        <SpellText entry={entry} />
        {casts.map((cast, index) => <p key={`${cast.id}-${index}`} className="quiet"><strong>{english ? englishSkills[cast.id] : cast.name}</strong> · {t('Dificuldade', 'Difficulty')} <strong>{cast.difficulty ?? '—'}</strong> · {english ? englishSource(cast.source) : cast.source}
          {cast.discount && <> · <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} /></>}</p>)}
      </details>)}
    </div>
    <details className="reference casting-guidance"><summary>{t('Conjuração, Concentração e Formas de Entrega', 'Casting, Focus and Deliveries')}</summary>
      <div className="casting-rules">
        <section>
          <h3>{t('Como conjurar', 'Casting a spell')}</h3>
          {rules.slice(0, 3).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
          {sheet.castMax !== null && <p><MechanicalText text={t(castingLimitReference.pt, castingLimitReference.en)} /></p>}
        </section>
        <section>
          <h3>{t('Concentração e duração', 'Focus and duration')}</h3>
          {rules.slice(3, 6).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
        </section>
        <section>
          <h3>{t('Formas de entrega', 'Deliveries')}</h3>
          {rules.slice(6).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
          <dl className="delivery-grid">{(english ? englishDeliveries : deliveries).map((delivery) => <div key={delivery.id}>
            <dt>{delivery.name} · <strong className="mechanic-key">{delivery.cost} Mana</strong></dt>
            <dd><MechanicalText text={delivery.description} />{delivery.upcast && <> <MechanicalText text={delivery.upcast} /></>}</dd>
          </div>)}</dl>
        </section>
        <section>
          <h3>{t('Focos de conjuração', 'Casting Trinkets')}</h3>
          {(english ? englishTrinketRules : trinketRules).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
        </section>
      </div>
      <details className="reference"><summary>{t('Exemplos de Focos', 'Trinket examples')}</summary>
        <dl className="delivery-grid">{(english ? englishTrinketSuggestions : trinketSuggestions).map(({ name, options }, index) => <div key={trinketSuggestions[index].name}>
          <dt>{name}</dt><dd>
            <RollButton label={t(`Foco ${name.toLocaleLowerCase('pt-BR')}`, `${name} trinket`)} dice="d20" describe={(result) => options[result - 1]} />
            <p>{options.join(', ')}</p>
          </dd>
        </div>)}</dl>
      </details>
    </details>
  </Section>
}

export function Alchemy({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  if (!sheet.maxFormulas) return null
  const count = sheet.maxFormulas - sheet.formulas.length
  const formatFormula = (entry: typeof sheet.formulas[number]) => ({
    id: entry.id,
    name: displayName(language, entry),
    hint: [entry.kind && alchemyKindName(entry.kind, english), money(entry.price, english)].filter(Boolean).join(' · '),
  })
  const options = sheet.eligible.map(formatFormula).sort((a, b) => a.name.localeCompare(b.name, english ? 'en' : 'pt-BR'))
  const chosen = new Set(state.formulas)
  return <Section id="alquimia" title={t('Fórmulas alquímicas', 'Alchemical formulas')} lead={`${count} ${t('escolhas restantes', 'choices remaining')}`}>
    <p id="formula-limit" className="quiet">{t('Valor máximo por fórmula', 'Maximum value per formula')} · {money(sheet.maxPrice, english)} · <a href={`#${referencePages.alchemy}`}>{t('Consultar alquimia', 'Browse alchemy')}</a></p>
    {sheet.craftLimit !== null && <p className="quiet">{t('Valor que Ofício permite fabricar por Jornada', 'Value Craft can make per Shift')} · {money(sheet.craftLimit, english)}</p>}
    <div className="choice-list formula-picker" id="formulas">{Array.from({ length: sheet.maxFormulas }, (_, index) => {
      const value = state.formulas[index] ?? ''
      const available = options.filter(({ id }) => id === value || !chosen.has(id))
      const current = sheet.formulas.find(({ id }) => id === value)
      if (current && !available.some(({ id }) => id === value)) available.unshift(formatFormula(current))
      return <div className="formula-picker" id={`formula-${index}`} key={index} data-selected-id={value}>
        <RandomSelectField id={`formula-${index}-input`} label={`${t('Fórmula', 'Formula')} ${index + 1}`}
          value={value} options={available} descriptionId="formula-limit" randomLabel={t('Sortear fórmula', 'Randomize formula')}
          blank={available.length ? undefined : t('Nenhuma fórmula elegível', 'No eligible formulas')}
          onChange={(id) => change({ formulas: Array.from({ length: Math.max(state.formulas.length, index + 1) },
            (_, slot) => slot === index ? id : state.formulas[slot] ?? '') })} />
      </div>
    })}</div>
    {sheet.formulas.length > 0 && <>
      <h3 className="known-spells-heading">{t('Fórmulas conhecidas', 'Known formulas')}</h3>
      <div className="text-blocks">
        {sheet.formulas.map((entry) => <details key={entry.id}>
          <summary><FormulaTitle entry={entry} /><small>{money(entry.price, english)}</small></summary>
          <FormulaText entry={entry} />
        </details>)}
      </div>
    </>}
    <details className="reference"><summary>{t('Preparar e usar itens alquímicos', 'Crafting and using alchemical items')}</summary>
      {(english ? englishAlchemyRules : alchemyRules).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
    </details>
  </Section>
}
