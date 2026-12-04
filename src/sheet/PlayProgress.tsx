import { useEffect, useMemo, useRef, useState } from 'react'
import { spells } from '../catalog/magic'
import type { Perk } from '../catalog/people'
import { perkById } from '../domain/abilities'
import { deriveCharacter } from '../domain/character'
import type { Character } from '../domain/character'
import { beingTypes, money } from '../domain/choices'
import type { Decisions, PerkDecision } from '../domain/choices'
import { advanceCost, destinyMilestones, xpPaces, xpQuestions, xpToAdvance } from '../domain/progress'
import type { LevelChoices, LevelingMethod, ProgressAction, ProgressState, XpQuestion } from '../domain/progress'
import { SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { skillOptions, statOptions } from './PeopleSheet'
import { MechanicalText } from './MechanicalText'
import { englishPeopleText } from '../catalog/people-en'

export function PlayProgress({ state, character, sheet, act, confirm }: {
  state: ProgressState; character: Decisions; sheet: Character; act: (action: ProgressAction) => void
  confirm: (level: number, choices: LevelChoices) => void
}) {
  const t = useT()
  const summaryRef = useRef<HTMLElement>(null)
  const [answers, setAnswers] = useState<XpQuestion[]>([])
  const [draft, setDraft] = useState<{ level: number; choices: LevelChoices }>()
  const nextLevel = sheet.level + 1
  const choices = draft?.level === nextLevel ? draft.choices : undefined
  const cost = advanceCost(state, nextLevel)
  const preview = useMemo(() => choices ? deriveCharacter(character, choices) : undefined, [character, choices])
  const methodTitle = state.method === 'destiny'
    ? t(`${state.milestones} / ${destinyMilestones} marcos`, `${state.milestones} / ${destinyMilestones} milestones`) : `${state.xp} XP`
  const methods = {
    quick: t('XP · Rápido', 'XP · Quick'), normal: t('XP · Normal', 'XP · Normal'),
    epic: t('XP · Épico', 'XP · Epic'), saga: 'XP · Saga', destiny: t('Destino', 'Destiny'),
  }
  const questions = {
    quest: t('Concluíram uma missão?', 'Did you complete a Quest?'),
    failure: t('Falharam e deixaram a falha se resolver?', 'Did you fail and let the failure resolve?'),
    boss: t('Derrotaram um chefe inimigo?', 'Did you defeat a Boss Enemy?'),
    hindered: t('Passaram em um teste com Desvantagem?', 'Did you pass a Hindered Check?'),
    discovery: t('Fizeram uma descoberta?', 'Did you make a discovery?'),
    treasure: t('Saquearam pelo menos 50 ouros?', 'Did you loot at least 50 gold?'),
  }

  return <details className="reference play-tracker-panel">
    <summary ref={summaryRef}>{t('Progresso', 'Progress')}{state.method && <span>{methodTitle}</span>}</summary>
    <div className="play-tracker-body">
      <SelectField id="play-leveling-method" label={t('Método de progressão da mesa', 'Table’s leveling method')}
        value={state.method ?? ''} options={[...xpPaces, 'destiny' as const].map((id) => ({ id, name: methods[id] }))}
        onChange={(method) => {
          setAnswers([])
          setDraft(undefined)
          act({ type: 'method', method: method ? method as LevelingMethod : undefined })
        }} />
      {state.method === 'destiny' && <div>
        <p>{t('Registre cada marco do Destino confirmado para o grupo.', 'Record each confirmed Destiny milestone for the party.')}</p>
        <button className="button" type="button" disabled={state.milestones >= destinyMilestones}
          onClick={() => act({ type: 'milestone' })}>{t('Registrar marco', 'Record milestone')}</button>
      </div>}
      {state.method && state.method !== 'destiny' && <div>
        <p className="quiet">{t(`XP para chegar ao nível ${nextLevel}`, `XP to reach level ${nextLevel}`)} · {xpToAdvance(state.method, nextLevel)}</p>
        <fieldset className="play-xp-questions">
          <legend>{t('O grupo ao fim da sessão', 'The party at the end of the session')}</legend>
          {xpQuestions.map((question) => <label key={question} className="check-field">
            <input type="checkbox" checked={answers.includes(question)} onChange={(event) => {
              const { checked } = event.target
              setAnswers((current) => checked ? [...current, question] : current.filter((answer) => answer !== question))
            }} />{questions[question]}
          </label>)}
        </fieldset>
        <button className="button" type="button" disabled={answers.length === 0} onClick={() => {
          act({ type: 'session', answers })
          setAnswers([])
        }}>{t('Registrar XP da sessão', 'Record session XP')}{answers.length > 0 && ` · +${answers.length} XP`}</button>
      </div>}
      {state.method && !choices && <div className="play-tracker-buttons">
        <button className="button" type="button" disabled={cost === null || !sheet.ready}
          onClick={() => setDraft({ level: nextLevel, choices: {} })}>
          {t(`Preparar nível ${nextLevel}`, `Prepare level ${nextLevel}`)}
        </button>
        {!sheet.ready && <p className="quiet">{t('Resolva as pendências da ficha para avançar.', 'Resolve the sheet’s pending choices to advance.')}</p>}
      </div>}
      {choices && preview && <LevelForm sheet={sheet} preview={preview} choices={choices} cost={cost}
        change={(patch) => setDraft((current) => current && ({ ...current, choices: { ...current.choices, ...patch } }))}
        cancel={() => { setDraft(undefined); summaryRef.current?.focus() }}
        confirm={() => { confirm(nextLevel, choices); setDraft(undefined); summaryRef.current?.focus() }} />}
    </div>
  </details>
}

function LevelForm({ sheet, preview, choices, cost, change, cancel, confirm }: {
  sheet: Character; preview: Character; choices: LevelChoices; cost: number | null
  change: (patch: Partial<LevelChoices>) => void; cancel: () => void; confirm: () => void
}) {
  const t = useT()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus() }, [])
  const language = useLanguage()
  const english = language === 'en'
  const options = preview.previewChoices!
  const existing = new Set(sheet.features.map(({ id }) => id))
  const gained = preview.features.filter(({ id }) => !existing.has(id))
  const pending = preview.issues.filter(({ area }) => area === 'progressao').length
  const typeNames = { perk: t('Talento', 'Perk'), fightingStyle: t('Estilo de combate', 'Fighting Style') }

  return <section className="play-level-form" aria-labelledby="advance-level-title">
    <h3 id="advance-level-title" tabIndex={-1} ref={headingRef}>{t(`Nível ${preview.level}`, `Level ${preview.level}`)}</h3>
    <dl className="play-level-gains">
      <div><dt>{t('PV máximos', 'Max HP')}</dt><dd>{sheet.hp} → {preview.hp}</dd></div>
      {preview.mana !== null && <div><dt>{t('Mana máxima', 'Max Mana')}</dt><dd>{sheet.mana ?? 0} → {preview.mana}</dd></div>}
      {preview.castMax !== null && <div><dt>{t('Mana Máx. por Feitiço', 'Max Mana per Spell')}</dt><dd>{sheet.castMax ?? 0} → {preview.castMax}</dd></div>}
    </dl>
    {gained.map((feature) => <details key={feature.id} className="reference">
      <summary>{displayName(language, feature)}</summary>
      <p className="mechanics"><MechanicalText text={english ? feature.englishText ?? feature.text : feature.text} /></p>
    </details>)}
    {options.statOptions.length > 0 && <SelectField id="advance-stat" label={t('Atributo a aumentar', 'Stat to increase')}
      value={choices.stat ?? ''} options={statOptions(english).filter(({ id }) => options.statOptions.includes(id))}
      onChange={(id) => change({ stat: id ? id as LevelChoices['stat'] : undefined })} />}
    {options.spellOptions.length > 0 && <SelectField id="advance-spell" label={t('Novo feitiço de classe', 'New class spell')}
      value={choices.spell ?? ''} options={options.spellOptions.map((entry) => ({ id: entry.id, name: displayName(language, entry) }))}
      onChange={(id) => change({ spell: id || undefined })} />}
    {(preview.formulaOptions?.length ?? 0) > 0 && <SelectField id="advance-formula" label={t('Nova fórmula', 'New formula')}
      value={choices.formula ?? ''} options={preview.formulaOptions!.map((entry) => ({ id: entry.id, name: displayName(language, entry), hint: money(entry.price, english) }))}
      onChange={(id) => change({ formula: id || undefined })} />}
    {options.perks.map(({ field, options: perks }) => <LevelPerk key={field} field={field} label={typeNames[field]}
      perks={perks} value={choices[field]} preview={preview} change={(value) => change({ [field]: value })} />)}
    {(options.trainingOptions.length > 0 || choices.training) && <SelectField id="advance-training" label={t('Novo treino de Razão', 'New Reason training')}
      value={choices.training ?? ''} options={skillOptions(english).filter(({ id }) => options.trainingOptions.includes(id))}
      onChange={(id) => change({ training: id ? id as LevelChoices['training'] : undefined })} />}
    <p className="quiet" role="status">{pending ? t(`Escolhas a resolver · ${pending}`, `Choices to resolve · ${pending}`)
      : cost === 0 ? t('Usa um marco registrado de Destino.', 'Uses one recorded Destiny milestone.')
        : cost !== null ? t(`XP consumido ao confirmar · ${cost}`, `XP spent on confirmation · ${cost}`) : t('Progresso insuficiente para avançar.', 'Insufficient progress to advance.')}</p>
    <div className="play-tracker-buttons">
      <button className="button" type="button" disabled={!preview.ready || cost === null} onClick={confirm}>{t('Confirmar avanço', 'Confirm advancement')}</button>
      <button className="text-button" type="button" onClick={cancel}>{t('Cancelar', 'Cancel')}</button>
    </div>
  </section>
}

function LevelPerk({ field, label, perks, value, preview, change }: {
  field: 'perk' | 'fightingStyle'; label: string; perks: Perk[]; value?: PerkDecision; preview: Character
  change: (value: PerkDecision | undefined) => void
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const selected = value && perkById.get(value.id)
  const variant = value?.variant
  const slot = `level-${preview.level}${field === 'fightingStyle' ? '-fighter' : ''}`
  const variants = selected?.choice === 'attribute' ? statOptions(english).filter(({ id }) => id === variant || (preview.attributes[id] ?? 7) < 7)
    : selected?.choice === 'training' ? skillOptions(english).filter(({ id }) => id === variant || !preview.trainings.has(id))
      : selected?.choice === 'spell' ? spells.filter(({ id }) => id === variant || !preview.spells.some(({ entry }) => entry.id === id))
        .map((entry) => ({ id: entry.id, name: displayName(language, entry) }))
        : selected?.choice === 'being-type' ? Object.entries(beingTypes).filter(([id]) => !preview.perks.some((perk) =>
          perk.slot !== slot && perk.entry.id === selected.id && perk.decision?.variant === id))
          .map(([id, name]) => ({ id, name: t(name, `${id[0].toUpperCase()}${id.slice(1)}`) })) : []

  return <div className="play-level-perk">
    <SelectField id={`advance-${field}`} label={label} value={value?.id ?? ''}
      options={perks.map((entry) => ({ id: entry.id, name: displayName(language, entry) }))}
      onChange={(id) => change(id ? { id } : undefined)} />
    {selected && value && <>
      <p className="mechanics"><MechanicalText text={english ? englishPeopleText[`${selected.page}:${selected.original}`] ?? selected.text : selected.text} /></p>
      {selected.choice && <SelectField id={`advance-${field}-variant`} label={t('Escolha do talento', 'Perk choice')}
        value={value.variant ?? ''} options={variants} onChange={(variant) => change({ id: value.id, variant: variant || undefined })} />}
    </>}
  </div>
}
