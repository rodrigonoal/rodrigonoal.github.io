import { useMemo, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { ChevronUp, PencilLine } from 'lucide-react'
import type { Perk } from '../catalog/people'
import { englishPeopleText } from '../catalog/people-en'
import { perkById } from '../domain/abilities'
import { deriveCharacter } from '../domain/character'
import type { Character } from '../domain/character'
import { beingTypes, money } from '../domain/choices'
import type { Decisions, PerkDecision } from '../domain/choices'
import { classGrowth, supportedLevel } from '../domain/progress'
import type { LevelChoices } from '../domain/progress'
import { currentResources } from '../domain/sheet-tracking'
import { trackedStatistics } from '../domain/tracked-statistics'
import { QuantityField, SelectField, TextBlocks } from './controls'
import { displayName, useLanguage, useT } from './language'
import { skillOptions, statOptions } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { SpellPicker } from './SpellPicker'

type ProgressProps = {
  state: Decisions; sheet: Character; onXp: (xp: number) => void
  onAdvance: (level: number, choices: LevelChoices) => void
}

export function PlayProgress({ state, sheet, onXp, onAdvance }: ProgressProps) {
  const t = useT()
  const xpButton = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState<'xp' | 'level'>()
  const xp = state.progress?.xp ?? 0
  const level = t(`Nível ${sheet.level}`, `Level ${sheet.level}`)
  const close = () => setDialog(undefined)
  return <div className="character-progress">
    {sheet.level < supportedLevel ? <button className="character-edition" type="button" aria-haspopup="dialog"
      onClick={() => setDialog('level')}>{level}<ChevronUp size={15} aria-hidden="true" /></button>
      : <span className="character-edition">{level}</span>}
    <button ref={xpButton} className="character-xp" type="button" aria-haspopup="dialog"
      aria-label={t(`Editar XP · ${xp} XP`, `Edit XP · ${xp} XP`)} onClick={() => setDialog('xp')}>
      {xp} XP<PencilLine size={13} aria-hidden="true" />
    </button>
    {dialog === 'xp' && <XpEditor xp={xp} close={close} save={onXp} />}
    {dialog === 'level' && <AdvanceEditor state={state} sheet={sheet} close={close} save={(choices) => {
      const next = sheet.level + 1
      onAdvance(next, choices)
      close()
      if (next === supportedLevel) requestAnimationFrame(() => xpButton.current?.focus())
    }} />}
  </div>
}

function XpEditor({ xp, close, save }: { xp: number; close: () => void; save: (value: number) => void }) {
  const t = useT()
  const [text, setText] = useState(String(xp))
  const value = Number(text)
  const valid = text !== '' && Number.isSafeInteger(value) && value >= 0
  return <PlayDialog title={t('Editar XP', 'Edit XP')} open onClose={close}>
    <form className="play-resource-form" noValidate onSubmit={(event) => {
      event.preventDefault()
      if (valid && value !== xp) {
        save(value)
        close()
      }
    }}>
      <QuantityField label={t('XP atual', 'Current XP')} min={0} value={text} onChange={setText}
        onStep={(next) => {
          if (!Number.isSafeInteger(next) || next < 0) return
          setText(String(next))
          if (next !== xp) save(next)
        }} />
      <Button type="submit" variant="contained" disabled={!valid || value === xp}>{t('Salvar', 'Save')}</Button>
    </form>
  </PlayDialog>
}

function AdvanceEditor({ state, sheet, close, save }: {
  state: Decisions; sheet: Character; close: () => void; save: (choices: LevelChoices) => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const level = sheet.level + 1
  const [choices, setChoices] = useState<LevelChoices>({})
  const preview = useMemo(() => deriveCharacter(state, choices), [state, choices])
  const options = preview.previewChoices!
  const update = (patch: Partial<LevelChoices>) => setChoices((prior) => {
    const updated = { ...prior, ...patch }
    if (updated.training && ('stat' in patch || 'perk' in patch || 'fightingStyle' in patch)) {
      const trainings = deriveCharacter(state, updated).previewChoices?.trainingOptions ?? []
      if (!trainings.includes(updated.training)) delete updated.training
    }
    return updated
  })
  const title = t(`Avançar para o nível ${level}`, `Advance to level ${level}`)
  const canAdvance = sheet.ready && preview.ready
  const advancePerkLabels = { perk: t('Talento', 'Perk'), fightingStyle: t('Estilo de combate', 'Fighting Style') }
  const classFeatures = preview.features.filter((feature) => feature.level === level)

  return <PlayDialog title={title} open wide onClose={close} footer={<>
    <Button type="button" onClick={close}>{t('Cancelar', 'Cancel')}</Button>
    <Button type="submit" form="advance-form" variant="contained" disabled={!canAdvance}>{t('Confirmar avanço', 'Confirm advancement')}</Button>
  </>}>
    <form className="advance-form" id="advance-form" noValidate onSubmit={(event) => {
      event.preventDefault()
      if (canAdvance) save(choices)
    }}>
      {sheet.heroClass && <p className="quiet">{displayName(language, sheet.heroClass)}</p>}
      {!sheet.ready ? <p>{t('Complete a ficha em Criar para avançar.', 'Complete the character in Create before advancing.')}</p> : <>
        <AdvanceGains sheet={sheet} preview={preview} state={state} />
        {options.statOptions.length > 0 && <SelectField id="advance-stat" label={t('Atributo a aumentar', 'Stat to increase')}
          value={choices.stat ?? ''} options={statOptions(english).filter(({ id }) => options.statOptions.includes(id))}
          onChange={(id) => update({ stat: (id || undefined) as LevelChoices['stat'] })} />}
        {options.spellOptions.length > 0 && <SpellPicker id="advance-spell" label={t('Novo feitiço de classe', 'New class spell')}
          value={choices.spell ?? ''} available={({ id }) => options.spellOptions.some((entry) => entry.id === id)}
          canRoll={() => true} onChange={(id) => update({ spell: id || undefined })} />}
        {!!preview.formulaOptions?.length && <SelectField id="advance-formula" label={t('Nova fórmula', 'New formula')}
          value={choices.formula ?? ''} options={preview.formulaOptions.map((entry) => ({ id: entry.id, name: displayName(language, entry), hint: money(entry.price, english) }))}
          onChange={(id) => update({ formula: id || undefined })} />}
        {options.perks.map(({ field, options: perks }) => <LevelPerk key={field} field={field} label={advancePerkLabels[field]}
          perks={perks} value={choices[field]} preview={preview} change={(value) => update({ [field]: value })} />)}
        {(options.trainingOptions.length > 0 || choices.training) && <SelectField id="advance-training" label={t('Novo treino de Razão', 'New Reason training')}
          value={choices.training ?? ''} options={skillOptions(english).filter(({ id }) => options.trainingOptions.includes(id))}
          onChange={(id) => update({ training: (id || undefined) as LevelChoices['training'] })} />}
        {classFeatures.length > 0 && <TextBlocks entries={classFeatures.map((feature) => ({
          id: feature.id, name: displayName(language, feature),
          text: english ? feature.englishText ?? englishPeopleText[`${feature.page}:${feature.original}`] ?? feature.text : feature.text,
        }))} />}
        {preview.issues.some(({ severity, area, field }) => severity === 'error' && area === 'progressao' && field.startsWith(`level-${level}-`)) &&
          <p role="status" className="warning">{t('Revise as escolhas indisponíveis para este nível.', 'Review the unavailable choices for this level.')}</p>}
      </>}
    </form>
  </PlayDialog>
}

function AdvanceGains({ sheet, preview, state }: { sheet: Character; preview: Character; state: Decisions }) {
  const t = useT()
  const resources = currentResources(sheet, state.tracking)
  const next = currentResources(preview, state.tracking)
  const castMax = trackedStatistics(sheet, state.tracking).castMax
  const nextCastMax = trackedStatistics(preview, state.tracking).castMax
  const rogue = sheet.heroClass?.id === 'rogue' ? classGrowth(sheet.heroClass, sheet.level).sneakAttackDice : undefined
  const nextRogue = sheet.heroClass?.id === 'rogue' ? classGrowth(sheet.heroClass, preview.level).sneakAttackDice : undefined
  const gains = [
    { name: t('PV máximos', 'Max HP'), before: resources.maxHp, after: next.maxHp },
    { name: t('Mana máxima', 'Max Mana'), before: resources.maxMana, after: next.maxMana },
    { name: t('Limite por feitiço', 'Casting limit'), before: castMax, after: nextCastMax },
    { name: t('Espaços na carga', 'Carrying slots'), before: sheet.gear.capacity, after: preview.gear.capacity },
    { name: t('Ataque furtivo', 'Sneak Attack'), before: rogue && `${rogue}d4`, after: nextRogue && `${nextRogue}d4` },
  ].filter(({ before, after }) => after != null && before !== after)
  return gains.length > 0 && <dl className="advance-gains">{gains.map(({ name, before, after }) => <div key={name}>
    <dt>{name}</dt><dd>{before ?? '—'} <span aria-hidden="true">→</span><strong>{after}</strong></dd>
  </div>)}</dl>
}

function LevelPerk({ field, label, perks, value, preview, change }: {
  field: 'perk' | 'fightingStyle'; label: string; perks: Perk[]
  value?: PerkDecision; preview: Character; change: (value: PerkDecision | undefined) => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const entry = value && perkById.get(value.id)
  const slot = `level-${preview.level}${field === 'fightingStyle' ? '-fighter' : ''}`
  const options = perks.map((item) => ({ id: item.id, name: displayName(language, item) }))
    .sort((a, b) => a.name.localeCompare(b.name, language))
  const variants = entry?.choice === 'attribute' ? statOptions(english).filter(({ id }) => id === value?.variant || (preview.attributes[id] ?? 7) < 7)
    : entry?.choice === 'training' ? skillOptions(english).filter(({ id }) => id === value?.variant || !preview.trainings.has(id))
      : entry?.choice === 'being-type' ? Object.entries(beingTypes).filter(([id]) => !preview.perks.some((perk) =>
        perk.slot !== slot && perk.entry.id === entry.id && perk.decision?.variant === id))
        .map(([id, name]) => ({ id, name: t(name, `${id[0].toUpperCase()}${id.slice(1)}`) })) : []
  const selectVariant = (variant: string) => { if (value) change({ ...value, variant: variant || undefined }) }
  return <div className="advance-perk">
    <SelectField id={`advance-${field}`} label={label} value={value?.id ?? ''} options={options}
      onChange={(id) => change(id ? { id } : undefined)} />
    {entry?.choice === 'spell' ? <SpellPicker id={`advance-${field}-variant`} label={t('Feitiço do talento', 'Perk spell')}
      value={value?.variant ?? ''} available={({ id }) => !preview.spells.some(({ entry }) => entry.id === id)}
      canRoll={() => true} onChange={selectVariant} />
      : entry?.choice && <SelectField id={`advance-${field}-variant`} label={t('Escolha do talento', 'Perk choice')}
        value={value?.variant ?? ''} options={variants} onChange={selectVariant} />}
    {entry && <TextBlocks entries={[{
      id: entry.id, name: t('Efeito do talento', 'Perk effect'),
      text: english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text,
    }]} />}
  </div>
}
