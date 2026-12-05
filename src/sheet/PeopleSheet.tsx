import { Dices } from 'lucide-react'
import { perkTitles, titleCase, traitTitles } from '../catalog/editorial-names'
import classReference from '../catalog/class-reference.json'
import { rolledAncestry, rolledClass } from '../catalog/creation-rolls'
import { draconicElements, elementName, traitText } from '../catalog/draconic'
import { ancestries, classes, perks } from '../catalog/people'
import { describeAncestry, describeClass } from '../catalog/people-help'
import { characterName, englishPeopleNames } from '../catalog/character-names'
import { englishPeopleText } from '../catalog/people-en'
import { englishSkillDescriptions } from '../catalog/locale'
import type { Character } from '../domain/character'
import { deriveCharacter } from '../domain/character'
import { arrays, beingTypes, money, skillIds, skills, statIds, stats } from '../domain/choices'
import { assignClassAttributes, attributePriorities, suggestTrainings } from '../domain/creation-suggestions'
import type { Decisions, Issue, PerkDecision, Skill, Stat } from '../domain/choices'
import { perkById, perkSlotTrainings } from '../domain/abilities'
import { RandomSelectField, Section, SelectField, TextBlocks } from './controls'
import { assignedSpellIds, SpellPicker } from './SpellPicker'
import { MechanicalText } from './MechanicalText'
import { perkRequirementText } from './perk-text'
import { displayName, englishSkills, englishStats, englishTypes, useLanguage, useT } from './language'
import { ClassIndicators } from './ClassIndicators'

export type SheetProps = { state: Decisions; sheet: Character; change: (patch: Partial<Decisions>) => void }
export const statOptions = (english: boolean) => statIds.map((id) => ({ id, name: english ? englishStats[id] : stats[id] }))
export const statAbbreviations = {
  pt: { might: 'FOR', dexterity: 'DEX', awareness: 'PER', reason: 'RAZ', presence: 'CAR', luck: 'SOR' },
  en: { might: 'MGT', dexterity: 'DEX', awareness: 'AWR', reason: 'RSN', presence: 'PRE', luck: 'LCK' },
}
export const skillOptions = (english: boolean) => skillIds.map((id) => {
  const { name, stat } = skills[id]
  const abbreviation = statAbbreviations[english ? 'en' : 'pt'][stat]
  return { id, name: `${english ? englishSkills[id] : name} [${abbreviation}]` }
})

export function englishIssue({ area, field, severity }: Issue) {
  if (area === 'progressao') return `Review the advancement choice for level ${field.split('-')[1]}.`
  if (field === 'ancestry') return 'Choose an ancestry.'
  if (field === 'resistance') return 'Choose the Draken’s element.'
  if (field === 'heroClass') return 'Choose a class.'
  if (field === 'array') return 'Choose a stat array.'
  if (Object.hasOwn(englishStats, field)) return `Assign an available value to ${englishStats[field as Stat]}.`
  if (field === 'potential') return 'Choose a stat below 7 for Strong Potential.'
  if (field === 'ancestryTraining') return 'Choose an available ancestry training.'
  if (field === 'ancestryGrant') return 'Meet the training requirements of the ancestry perk or record your GM’s ruling.'
  if (field.startsWith('train-')) return severity === 'error' ? 'Review this training for duplicates or an unavailable slot.' : 'Choose an additional training.'
  if (field.startsWith('perk-')) return severity === 'error' ? 'Review this perk’s prerequisites and choices.' : 'Choose a perk.'
  if (field === 'damage-base') return 'At least one class spell needs a damage base.'
  if (field === 'spell-overlap') return 'Record the GM’s ruling for the redundant spell grant.'
  if (field.startsWith('spell-')) return 'Choose an available spell for this slot.'
  if (field === 'elfSkill') return 'Choose a casting skill for the elven spell.'
  if (field.startsWith('formula')) return 'Choose unique formulas within the limit and fill each available slot.'
  if (field === 'balance') return 'Purchases exceed available wealth.'
  if (field === 'capacity') return 'Reduce the inventory to fit within capacity.'
  if (field === 'wielding') return 'Use at most two hands and three slots for equipped weapons.'
  if (field === 'held-focus') return 'Choose a valid Trinket from your carried gear.'
  if (field === 'ritual-dagger') return 'The ritual dagger must be carried and requires the Athame perk.'
  if (field.startsWith('slots-')) return 'Enter the item’s slot cost as ruled by your GM.'
  if (field.startsWith('buy-')) return 'Review the item, metal and quantity for this purchase.'
  if (field.startsWith('metal-')) return 'Record the GM’s decision about this metal variant.'
  if (field === 'noble-ammo') return 'Record the GM’s decision about the Noble pack’s ammunition.'
  return 'Review this equipment selection.'
}

export function Identity({ state, sheet, change, selectClass }: SheetProps & { selectClass: (id: string) => void }) {
  const language = useLanguage()
  const t = useT()
  const ancestry = sheet.ancestry
  const heroClass = classes.find(({ id }) => id === state.heroClass)
  const gender = state.gender ?? 'masculine'
  const english = language === 'en'
  const genderChoice = <span className="gender-choice" role="radiogroup" aria-label={t('Gênero do personagem', 'Character gender')}>
    {(['masculine', 'feminine'] as const).map((value) => <label key={value}>
      <input type="radio" name="character-gender" value={value} className="sr-only" checked={gender === value}
        onChange={() => change({ gender: value })} />
      <span>{value === 'masculine' ? t('Masculino', 'Masculine') : t('Feminino', 'Feminine')}</span>
    </label>)}
  </span>
  return <Section id="identidade" title={t('Identidade', 'Identity')} lead={genderChoice}>
    <div className="field-grid identity-choices">
      <div>
        <SelectField id="ancestry" label={t('Ancestralidade', 'Ancestry')} value={state.ancestry}
          options={ancestries.map((entry) => ({ id: entry.id, name: titleCase(characterName(entry, gender, english)) }))}
          onChange={(id) => change({ ancestry: id })} descriptionId={ancestry ? 'ancestry-help' : undefined}
          roll={{ dice: 'd66', option: rolledAncestry }} />
        {ancestry && <div className="choice-description" id="ancestry-help">
          <p>{describeAncestry(ancestry.id, gender, english)}</p>
        </div>}
        {ancestry?.id === 'draken' && <div className="draconic-element">
          <SelectField id="resistance" label={t('Elemento dracônico', 'Draconic element')} value={sheet.draconicElement}
            options={draconicElements.map((id) => ({ id, name: elementName(id, language === 'en') }))}
            onChange={(id) => change({ resistance: id as Decisions['resistance'] })}
            roll={{ dice: 'd4', option: (result) => draconicElements[result - 1] }} />
        </div>}
      </div>
      <div>
        <SelectField id="heroClass" label={t('Classe', 'Class')} value={state.heroClass} options={classes.map((entry) => ({
          id: entry.id, name: titleCase(characterName(entry, gender, english)), indicators: <ClassIndicators entry={entry} />,
        }))} onChange={selectClass} descriptionId={sheet.heroClass ? 'class-help' : undefined}
          roll={{ dice: 'd66', option: rolledClass }} />
        {heroClass && <div className="choice-description" id="class-help">
          <p>{describeClass(heroClass, gender, english)}</p>
          <ClassIndicators entry={heroClass} />
        </div>}
      </div>
    </div>
    {(ancestry || sheet.heroClass) && <details className="identity-extra">
      <summary>{t('Traços e treinamentos', 'Traits and training')}</summary>
      {ancestry && <dl className="identity-facts">
        <div><dt>{t('Tipo', 'Being type')}</dt><dd>{t(ancestry.type, englishTypes[ancestry.type] ?? ancestry.type)}</dd></div>
        <div><dt>{t('Tamanho', 'Size')}</dt><dd>{t(ancestry.size, 'Medium')}</dd></div>
        <div><dt>XP</dt><dd>0</dd></div>
      </dl>}
      {sheet.heroClass && <p className="class-training quiet">{t('Treinamentos da classe', 'Class training')} · {sheet.heroClass.trainings.map((id) => (language === 'en' ? englishSkills[id as Skill] : skills[id as Skill]?.name)).join(', ')}</p>}
      <TextBlocks entries={sheet.traits.map((entry) => ({ ...entry, name: displayName(language, entry), text: traitText(entry, sheet.draconicElement, language === 'en') }))} />
    </details>}
  </Section>
}

export function Attributes({ state, sheet, change }: SheetProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const array = state.array === null ? undefined : arrays[state.array]
  const heroClass = sheet.heroClass
  const priorities = classReference[heroClass?.id as keyof typeof classReference]?.stats as Stat[] | undefined
  const low = heroClass && attributePriorities[heroClass.id]?.low
  const nameOf = (id: Stat) => (english ? englishStats : stats)[id]
  const remaining: number[] = array ? [...array] : []
  for (const value of Object.values(state.base)) if (remaining.includes(value)) remaining.splice(remaining.indexOf(value), 1)
  return <Section id="atributos" title={t('Atributos', 'Stats')} lead={array && `${remaining.length} ${t('valores por distribuir', 'scores to assign')}`}>
    <div className="attribute-toolbar" data-has-array={Boolean(array)}>
      <SelectField id="array" label={t('Valores', 'Scores')} value={state.array === null ? '' : String(state.array)}
        options={arrays.map((entries, index) => ({ id: String(index), name: entries.join(' / ') }))}
        roll={{ dice: 'd8', option: (result) => String(result - 1) }}
        onChange={(value) => change({ array: value === '' ? null : Number(value) })} />
      <button className="dice-button" type="button" disabled={!array || !heroClass}
        aria-describedby={array && !heroClass ? 'attribute-suggestion-status' : undefined} onClick={() => {
          if (array && heroClass) change({ base: assignClassAttributes(array, heroClass, state.potential, Math.random) })
        }}><Dices aria-hidden="true" size={17} /> {t('Distribuir atributos', 'Assign stats')}</button>
    </div>
    {array && !heroClass && <p className="unavailable-reason" id="attribute-suggestion-status">
      {t('Escolha uma classe para usar a distribuição sugerida.', 'Choose a class to use the suggested allocation.')}
    </p>}
    <div className="stat-grid" data-has-array={Boolean(array)}>
      {sheet.stats.map(({ id, name, value, base }) => {
        const values = [...new Set(base === null ? remaining : [...remaining, base])].sort((a, b) => b - a)
        const hasBonus = base !== null && value !== base
        return <div key={id} className="stat-cell">
          <strong aria-hidden={!hasBonus}><span className="sr-only">{t('Total', 'Total')} </span>{value ?? '—'}</strong>
          <SelectField id={id} label={english ? englishStats[id] : name} value={base === null ? '' : String(base)} disabled={!array}
            blank={t('Base', 'Base')} options={values.map((n) => ({ id: String(n), name: String(n) }))}
            onChange={(next) => change({ base: { ...state.base, [id]: next === '' ? undefined : Number(next) } })} />
        </div>
      })}
    </div>
    {priorities && <small className="quiet attribute-priorities">
      {t('Atributos-chave da classe', 'Key class stats')} · {priorities.map(nameOf).join(', ')}
      {low && <> · {t('Menor prioridade sugerida', 'Suggested lowest priority')} · {nameOf(low)}</>}
    </small>}
    {state.ancestry === 'human' && <SelectField id="potential" label={t(`${traitTitles['strong-potential']} (+1)`, 'Strong Potential (+1)')} value={state.potential}
      options={statOptions(english).filter(({ id }) => (state.base[id] ?? 0) < 7)} onChange={(value) => change({ potential: value as Decisions['potential'] })} />}
  </Section>
}

export function Training({ state, sheet, change }: SheetProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const count = sheet.trainingCount ?? 0
  const options = skillOptions(english)
  const orphaned = Object.keys(state.trainings).map(Number).filter((slot) => slot >= count)
  const remaining = sheet.issues.filter(({ field }) => field.startsWith('train-') && Number(field.slice(6)) < count).length
  const ancestryPending = ['human', 'elf'].includes(state.ancestry) && !state.ancestryTraining
  const hasOpenTraining = ancestryPending || Array.from({ length: count }, (_, index) => !state.trainings[index]).some(Boolean)
  const fillUnavailable = !sheet.heroClass || sheet.stats.some(({ value }) => value === null)
    ? t('Escolha a classe e complete os atributos.', 'Choose a class and finish assigning stats.')
    : !hasOpenTraining ? t('Nenhuma vaga de treino livre.', 'No open training slots.') : null
  return <Section id="treinos" title={t('Treinamentos e perícias', 'Training and skills')} lead={sheet.trainingCount === null ? t('Razão pendente', 'Reason pending') : `${remaining} ${t('escolhas de Razão restantes', 'Reason choices remaining')}`}>
    <div className="dice-control suggestion-controls">
      <button className="dice-button" type="button" disabled={Boolean(fillUnavailable)}
        aria-describedby={fillUnavailable ? 'training-suggestion-status' : undefined} onClick={() => {
          const result = suggestTrainings(state, sheet, Math.random)
          change({ trainings: result.trainings, ancestryTraining: result.ancestryTraining })
        }}><Dices aria-hidden="true" size={17} /> {t('Preencher treinos livres', 'Fill open training slots')}</button>
      {fillUnavailable && <small className="unavailable-reason" id="training-suggestion-status">{fillUnavailable}</small>}
    </div>
    {['human', 'elf'].includes(state.ancestry) && <SelectField id="ancestryTraining" label={t('Treinamento de ancestralidade', 'Ancestry training')} value={state.ancestryTraining}
      options={options.filter(({ id }) => !sheet.trainings.has(id) || state.ancestryTraining === id)} onChange={(id) => change({ ancestryTraining: id as Skill | '' })} />}
    <div className="field-grid">
      {Array.from({ length: count }, (_, index) => <SelectField key={index} id={`train-${index}`} label={`${t('Treinamento de Razão', 'Reason training')} ${index + 1}`} value={state.trainings[index] ?? ''}
        options={options.filter(({ id }) => !sheet.trainings.has(id) || state.trainings[index] === id)}
        onChange={(id) => {
          const trainings = { ...state.trainings }
          if (id) trainings[index] = id as Skill
          else delete trainings[index]
          change({ trainings })
        }} />)}
    </div>
    {orphaned.map((index) => <button key={index} id={`train-${index}`} className="text-button" type="button" onClick={() => {
      const trainings = { ...state.trainings }
      delete trainings[index]
      change({ trainings })
    }}>{t('Retirar treino sem vaga', 'Remove training without a slot')} {index + 1}</button>)}
    {(sheet.issues.some((issue) => issue.field === 'ancestryGrant') || state.rulings.ancestryGrant) && <details className="reference ancestry-ruling">
      <summary>{t('Treino do talento ancestral', 'Training for the ancestry perk')}</summary>
      <p className="quiet" id="ancestry-grant-help">{t(
        'O traço de ancestralidade dispensa o requisito de atributo do talento. Pela regra padrão, o treino na perícia indicada continua obrigatório.',
        'The ancestry trait waives the perk’s stat requirement. By default, you still need training in the listed skill.',
      )}</p>
      <label className="check-field"><input id="ancestryGrant" type="checkbox" aria-describedby="ancestry-grant-help"
        checked={state.rulings.ancestryGrant === 'grant-without-training'} onChange={(event) => {
          const rulings = { ...state.rulings }
          if (event.target.checked) rulings.ancestryGrant = 'grant-without-training'
          else delete rulings.ancestryGrant
          change({ rulings })
        }} />{t('A mesa dispensa o treino para este talento', 'The GM waives training for this perk')}</label>
    </details>}
    <details className="reference skill-reference"><summary>{t('Perícias', 'Skills')}</summary>
      <table className="rule-table"><thead><tr><th>{t('Perícia', 'Skill')}</th><th>{t('Base', 'Base')}</th><th>{t('Efetiva', 'Effective')}</th></tr></thead>
        <tbody>{sheet.skillList.map(({ id, name, stat, base, difficulty, trained, text, sources, socialCrit }) => <tr key={id}>
          <td><details><summary><strong>{english ? englishSkills[id] : name}</strong>{trained && <small>{t('Treinada', 'Trained')}</small>}</summary>
            <p>{english ? englishSkillDescriptions[id] : text}</p>
            {socialCrit !== undefined && <p>{t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} · {socialCrit}+</p>}
            {id === 'craft' && <p>{t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}. {t('Use ferramentas ou um ambiente adequado e materiais no valor de pelo menos metade do valor dos itens.', 'Use suitable tools or a workspace and materials worth at least half the value of the items.')}</p>}
            <small>{english ? englishStats[stat] : stats[stat]}{sources.length > 0 && ` · ${english ? sources.map(englishSource).join(', ') : sources.join(', ')}`}</small></details></td>
          <td>{base ?? '—'}</td><td>{difficulty ?? '—'}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </Section>
}

const localizedPerkSlots: Record<string, string> = { initial: 'Starting perk', ancestry: 'Aptitude perk' }
export function englishSource(source: string): string {
  return englishPeopleNames.get(source)
    ?? ({ 'Razão': 'Reason', 'Gratuito': 'Free', 'Compra avulsa': 'Purchase', 'Recebido em jogo': 'Received in play',
      'Fabricado em jogo': 'Crafted in play', 'Lembrado com Sempre preparado': 'Recalled with Resourceful',
      'Talento inicial': 'Starting perk', 'Talento de Aptidão': 'Aptitude perk' } as Record<string, string>)[source]
    ?? (source.startsWith('Talento de ') ? `Class perk (${englishSource(source.slice('Talento de '.length))})`
      : source.replace('Estilo de combate · ', 'Fighting Style · ').replace('Razão · ', 'Reason · ').replace(/Nível (?=\d)/, 'Level '))
}

export function Abilities({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const setPerk = (slot: string, value: PerkDecision | undefined) => {
    const perks = { ...state.perks }
    if (value) perks[slot] = value
    else delete perks[slot]
    change({ perks })
  }
  const pending = sheet.perkSlots.filter(({ id }) => !sheet.perks.some(({ slot }) => slot === id)).length
  const skillName = (id: Skill) => english ? englishSkills[id] : skills[id].name
  const assignedSpells = assignedSpellIds(state, sheet)
  return <Section id="habilidades" title={t('Talentos e habilidades', 'Perks and features')} lead={`${pending} ${t('talentos por resolver', 'perks remaining')}`}>
    <TextBlocks entries={sheet.features.map((entry) => ({ ...entry, name: displayName(language, entry), text: t(entry.text, englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text) }))} />
    <TextBlocks entries={sheet.perks.filter(({ decision }) => !decision).map(({ entry, source }) => ({ ...entry, name: displayName(language, entry), text: t(entry.text, englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text), source: english ? englishSource(source) : source }))} />
    {sheet.heroClass?.id === 'bard' && <p className="quiet">{t(
      'Versatilidade dispensa os pré-requisitos de atributo dos talentos.',
      'Well-Versed waives perk stat prerequisites.',
    )}</p>}
    {sheet.objectRulingCandidates.length > 0 && <details className="reference">
      <summary>{t('Arma Instantânea · Decisão Da Mesa', 'Instant Weapon · GM Ruling')}</summary>
      {sheet.objectRulingCandidates.map(({ entry: spell, pt, en }) => {
        const key = `object-spell-${spell.id}`
        return <div key={key} className="catalog-description">
          <p className="quiet">{t(pt, en)}</p>
          <SelectField id={key} label={`${displayName(language, spell)} · ${t('decisão da mesa', 'GM ruling')}`} value={state.rulings[key] ?? ''}
            options={[{ id: 'confirmed', name: t('A mesa confirmou que este feitiço cria um Objeto', 'The GM ruled that this spell creates an Object') }]}
            onChange={(value) => change({ rulings: { ...state.rulings, [key]: value } })} />
        </div>
      })}
    </details>}
    <div className="choice-list">
      {sheet.perkSlots.map((slot) => {
        const decision = state.perks[slot.id]
        const entry = decision && perkById.get(decision.id)
        const label = english ? localizedPerkSlots[slot.id] ?? englishSource(slot.label) : slot.label
        const fieldId = `perk-${slot.id}`
        const training = slot.mode === 'normal' ? undefined : perkSlotTrainings[slot.mode]
        const otherRequirements = slot.mode === 'witch'
          ? t('Os demais pré-requisitos do talento também se aplicam.', 'The other perk prerequisites also apply.')
          : t('A vaga dispensa os demais pré-requisitos.', 'This slot waives the other prerequisites.')
        const otherPerks = { ...state.perks }
        delete otherPerks[slot.id]
        const preview = decision ? deriveCharacter({ ...state, perks: otherPerks }) : sheet
        const eligible = perks.filter((item) => item.id !== entry?.id && preview.perkReasons(item, slot).length === 0)
        const options = (entry ? [...eligible, entry] : eligible).map((item) => ({ id: item.id, name: displayName(language, item) }))
          .sort((a, b) => a.name.localeCompare(b.name, english ? 'en' : 'pt-BR'))
        const requirements = entry && entry.requires.map((rule) => perkRequirementText(rule, language))
        const variantOptions = entry?.choice === 'attribute' ? statOptions(english)
          : entry?.choice === 'training' ? optionsTraining()
          : entry?.choice === 'being-type' ? Object.entries(beingTypes).map(([id, name]) => ({ id, name: english ? `${id[0].toUpperCase()}${id.slice(1)}` : name }))
          : []
        function optionsTraining() {
          return skillOptions(english).filter(({ id }) => !sheet.trainings.has(id) || decision?.variant === id)
        }
        return <div key={slot.id}>
          <div className="perk-picker" id={fieldId} data-selected-id={decision?.id ?? ''}>
            {training && <p id={`${fieldId}-training`} className="perk-slot-requirement">
              <strong>{t('Treinamento', 'Training')}: {training.map(skillName).join(t(' ou ', ' or '))}</strong>
              {' '}<span>{otherRequirements}</span>
            </p>}
            <RandomSelectField id={`${fieldId}-input`} label={label} value={decision?.id ?? ''} options={options}
              blank={options.length ? undefined : t('Nenhum talento elegível', 'No eligible perks')}
              randomLabel={t('Sortear talento', 'Randomize perk')}
              descriptionId={training ? `${fieldId}-training` : undefined}
              onChange={(id) => setPerk(slot.id, id ? { id } : undefined)} />
            {entry && <details key={entry.id} className="reference catalog-detail">
              <summary>{t('Descrição e pré-requisitos', 'Description and prerequisites')}</summary>
              <div className="catalog-description">
                <p className="mechanics"><MechanicalText text={t(entry.text, englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text)} /></p>
                {requirements?.length ? <p className="quiet">{requirements.join(' · ')}</p> : null}
              </div>
            </details>}
          </div>
          {entry && decision && entry.choice === 'spell' && <SpellPicker id={`perk-spell-${slot.id}`} label={t(`Feitiço de ${titleCase(perkTitles['magical-secret'])}`, 'Magical Secret spell')} value={decision.variant ?? ''}
            available={(spell) => !sheet.spells.some(({ entry }) => entry.id === spell.id) || spell.id === sheet.heroClass?.casting?.requiredSpell}
            canRoll={(spell) => !assignedSpells.has(spell.id)}
            onChange={(id) => setPerk(slot.id, { ...decision, variant: id || undefined })} />}
          {entry && decision && variantOptions.length > 0 && <SelectField id={`variant-${slot.id}`} label={`${t('Escolha de', 'Choice for')} ${displayName(language, entry)}`} value={decision.variant ?? ''}
            options={variantOptions} onChange={(id) => setPerk(slot.id, { ...decision, variant: id || undefined })} />}
        </div>
      })}
    </div>
  </Section>
}
