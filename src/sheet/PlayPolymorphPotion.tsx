import { useState } from 'react'
import { statusRules } from '../catalog/status'
import { beastForms } from '../domain/beast-play'
import type { Character } from '../domain/character'
import { damageKinds, damageKindNames } from '../domain/choices'
import { trackedConditions } from '../domain/condition-effects'
import type { PlayAction, playResources } from '../domain/play'
import { polymorphPotion, polymorphSource, polymorphTable, potionBeast } from '../domain/polymorph-potion'
import type { PolymorphChoice, TableBeastProfile } from '../domain/polymorph-potion'
import { sizeName, sizes } from '../domain/size-play'
import { FilterableSelectField, QuantityField, SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

type ProfileDraft = Record<'name' | 'hd' | 'size' | 'armor' | 'speed' | 'fly' | 'swim' | 'breathMinutes' | 'notes', string>
  & Pick<TableBeastProfile, 'immune' | 'weak' | 'statusImmunities'>
const emptyProfile: ProfileDraft = { name: '', hd: '', size: '', armor: '', speed: '', fly: '', swim: '', breathMinutes: '', notes: '' }
const numeric = (value: string) => value === '' ? -1 : Number(value)
const toggle = <T,>(entries: T[] | undefined, id: T) => entries?.includes(id) ? entries.filter((entry) => entry !== id) : [...entries ?? [], id]

export function PolymorphFields({ id, level, onChange, disabled = false }: {
  id: string; level: number; onChange: (choice: PolymorphChoice | undefined) => void; disabled?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [mode, setMode] = useState('')
  const [target, setTarget] = useState('')
  const [profile, setProfile] = useState(emptyProfile)
  const toChoice = (method: string, value: string): PolymorphChoice | undefined => !value ? undefined
    : method === 'chosen' ? { kind: 'chosen', beast: value } : method === 'rolled' ? { kind: 'rolled', roll: Number(value) } : undefined
  const choice = toChoice(mode, target)
  const source = choice && polymorphSource(choice)
  const assign = (next: ProfileDraft) => {
    setProfile(next)
    if (!choice || !source) return
    const size = sizes.find((entry) => entry === next.size)
    const candidate: PolymorphChoice | undefined = size ? { ...choice, profile: {
      name: source.custom ? next.name.trim() : undefined, hd: numeric(next.hd), size,
      armor: numeric(next.armor), speed: numeric(next.speed), fly: next.fly ? Number(next.fly) : undefined,
      swim: next.swim ? Number(next.swim) : undefined, notes: next.notes.trim() || undefined,
      breathMinutes: next.breathMinutes ? Number(next.breathMinutes) : undefined,
      immune: next.immune, weak: next.weak, statusImmunities: next.statusImmunities,
    } } : undefined
    onChange(candidate && potionBeast(candidate, level) ? candidate : undefined)
  }
  const update = (key: keyof ProfileDraft, value: ProfileDraft[typeof key]) => assign({ ...profile, [key]: value })
  const selectTarget = (value: string) => {
    setTarget(value)
    setProfile(emptyProfile)
    const candidate = toChoice(mode, value)
    onChange(candidate && potionBeast(candidate, level) ? candidate : undefined)
  }
  const names = mode === 'chosen' ? [
    ...beastForms.filter(({ hd }) => hd <= level).map((beast) => ({ id: beast.id,
      name: `${beast[english ? 'original' : 'name']} · ${beast.hd} ${t('DV', 'HD')}` })),
    ...polymorphTable.filter(({ reference }) => !reference).map((row) => ({ id: row.id, name: row[english ? 'original' : 'name'] })),
  ].sort((a, b) => a.name.localeCompare(b.name, language)) : []

  return <>
    <SelectField id={`${id}-method`} label={t('Como a forma foi definida?', 'How was the form determined?')}
      value={mode} options={[{ id: 'chosen', name: t('Escolhi a forma', 'I chose the form') },
        { id: 'rolled', name: t('A mesa rolou d66', 'The table rolled d66') }]}
      disabled={disabled} onChange={(value) => { setMode(value); selectTarget('') }} />
    {mode === 'chosen' && <FilterableSelectField id={`${id}-beast`} label={t('Forma escolhida', 'Chosen form')}
      searchLabel={t('Buscar fera', 'Search beasts')} value={target} disabled={disabled} onChange={selectTarget}
      options={[...names, { id: 'table', name: t('Outra fera definida pela mesa', 'Other table-defined Beast') }]} />}
    {mode === 'rolled' && <SelectField id={`${id}-roll`} label={t('Resultado do d66', 'd66 result')}
      value={target} onChange={selectTarget} disabled={disabled} options={polymorphTable.map((row) => ({
        id: String(row.roll), name: `${row.roll} · ${row[english ? 'original' : 'name']}`,
      }))} />}
    {source && !source.beast && <fieldset key={target} className="play-round-effect" disabled={disabled}>
      <legend>{t('Ficha da fera na mesa', 'Beast profile from the table')}</legend>
      <p className="mechanics">{t('Use os dados da fera confirmados pela mesa.',
        'Use the statistics for this Beast confirmed at the table.')}</p>
      {source.custom && <label className="field"><span>{t('Nome da fera', 'Beast name')}</span>
        <input type="text" maxLength={80} value={profile.name} onChange={(event) => update('name', event.target.value)} /></label>}
      <SelectField id={`${id}-size`} label={t('Tamanho da fera', 'Beast size')} value={profile.size}
        onChange={(value) => update('size', value)} options={sizes.map((size) => ({ id: size, name: sizeName(size, english) }))} />
      <div className="play-healing-costs">
        <QuantityField id={`${id}-hd`} label={t('Dados de Vida', 'Hit Dice')} min={1} max={mode === 'chosen' ? Math.min(level, 999) : 999}
          value={profile.hd} onChange={(value) => update('hd', value)} />
        <QuantityField id={`${id}-armor`} label={t('Armadura da fera', 'Beast Armor')} min={0} max={999}
          value={profile.armor} onChange={(value) => update('armor', value)} />
        <QuantityField id={`${id}-speed`} label={t('Velocidade terrestre em pés', 'Land Speed in feet')} min={0} max={999}
          value={profile.speed} onChange={(value) => update('speed', value)} />
      </div>
      <details className="reference play-recovery-source">
        <summary>{t('Movimento especial, defesas e habilidades', 'Special movement, defenses and abilities')}</summary>
        <div className="play-tracker-body">
          <div className="play-healing-costs">
            <QuantityField id={`${id}-fly`} label={t('Voo em pés (opcional)', 'Fly Speed in feet (optional)')} min={1} max={999}
              value={profile.fly} onChange={(value) => update('fly', value)} />
            <QuantityField id={`${id}-swim`} label={t('Natação em pés (opcional)', 'Swim Speed in feet (optional)')} min={1} max={999}
              value={profile.swim} onChange={(value) => update('swim', value)} />
            <QuantityField id={`${id}-breath`} label={t('Fôlego em minutos (opcional)', 'Breath in minutes (optional)')} min={1} max={120}
              value={profile.breathMinutes} onChange={(value) => update('breathMinutes', value)} />
          </div>
          {(['immune', 'weak'] as const).map((key) => <fieldset className="play-round-effect" key={key}>
            <legend>{key === 'immune' ? t('Imune a dano de', 'Immune to damage from') : t('Fraco contra dano de', 'Weak to damage from')}</legend>
            <div className="play-healing-costs">{damageKinds.map((damage) => <label className="check-field" key={damage}>
              <input type="checkbox" checked={!!profile[key]?.includes(damage)} onChange={() => update(key, toggle(profile[key], damage))} />
              {damageKindNames[damage][english ? 1 : 0]}
            </label>)}</div>
          </fieldset>)}
          <fieldset className="play-round-effect">
            <legend>{t('Imunidades a condições', 'Status immunities')}</legend>
            <div className="play-healing-costs">{trackedConditions.map((condition) => <label className="check-field" key={condition}>
              <input type="checkbox" checked={!!profile.statusImmunities?.includes(condition)}
                onChange={() => update('statusImmunities', toggle(profile.statusImmunities, condition))} />{statusRules[condition][language].name}
            </label>)}</div>
          </fieldset>
          <label className="field"><span>{t('Sentidos, ataques e habilidades (opcional)', 'Senses, attacks and abilities (optional)')}</span>
            <textarea rows={3} maxLength={1000} value={profile.notes} onChange={(event) => update('notes', event.target.value)} /></label>
        </div>
      </details>
    </fieldset>}
  </>
}

export function PlayPolymorphPotion({ sheet, current, act }: {
  sheet: Character; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const [choice, setChoice] = useState<PolymorphChoice>()
  const [provided, setProvided] = useState(false)
  const [reset, setReset] = useState(0)
  const count = sheet.gear.lines.find(({ key }) => key === polymorphPotion)?.carried ?? 0
  const disabled = current.dead
  const carried = count > 0 && !provided
  return <details className="reference play-recovery-source">
    <summary>{t('Poção de Metamorfose', 'Polymorph Potion')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Assuma uma forma de fera por 1 hora e conserve seus PV. Se escolher a forma, os Dados de Vida da fera devem caber no seu nível. Se bebeu sem saber ou deixou a forma ao acaso, registre o d66 da mesa.',
        'Take a Beast form for 1 hour and keep your HP. If you choose the form, its Hit Dice must fit your level. If you drank unknowingly or left the form to chance, record the table’s d66 result.',
      )} /></p>
      <PolymorphFields key={reset} id="play-polymorph-dose" level={sheet.level} onChange={setChoice} disabled={disabled} />
      <SelectField id="play-polymorph-dose-source" label={t('Origem da poção de Metamorfose', 'Source of the Polymorph Potion')}
        value={carried ? 'carried' : 'provided'} options={[
          ...(count ? [{ id: 'carried', name: t(`Da carga · ${count}`, `Carried · ${count}`) }] : []),
          { id: 'provided', name: t('Recebida na mesa', 'Provided at the table') },
        ]} onChange={(value) => { if (value) setProvided(value === 'provided') }} disabled={disabled} />
      <div className="play-tracker-buttons"><button type="button" className="button"
        disabled={disabled || !potionBeast(choice, sheet.level)} onClick={() => {
          if (!choice) return
          act({ type: 'polymorph-potion', choice, carried })
          setChoice(undefined)
          setProvided(false)
          setReset((version) => version + 1)
        }}>{t('Beber Poção de Metamorfose', 'Drink Polymorph Potion')}</button></div>
    </div>
  </details>
}
