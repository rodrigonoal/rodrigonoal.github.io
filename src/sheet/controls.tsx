import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Dices, Minus, Plus } from 'lucide-react'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import { titleCase } from '../catalog/editorial-names'
import type { ComponentProps, ReactNode } from 'react'
import type { Issue } from '../domain/choices'
import { rollDice } from '../domain/roll-dice'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'
import { HelperText } from './HelperText'

export type Option = { id: string; name: string; hint?: string; indicators?: ReactNode }
export const integerOptions = (min: number, max: number): Option[] => Array.from({ length: max - min + 1 }, (_, index) => {
  const value = String(min + index)
  return { id: value, name: value }
})
type CreationDie = 'd4' | 'd8' | 'd20' | 'd66'
type OptionRoll = { dice: CreationDie; option: (result: number) => string | undefined }
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
export const contains = (text: string, search: string) => fold(text).includes(fold(search.trim()))

function useValueFlash(value: string) {
  const target = useRef<HTMLElement>(null)
  const previous = useRef(value)
  useEffect(() => {
    if (previous.current === value) return
    previous.current = value
    if (!value || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const flash = target.current?.animate?.([{ backgroundColor: 'var(--warm)' }, { backgroundColor: 'transparent' }], 520)
    return () => flash?.cancel()
  }, [value])
  return useCallback((element: HTMLElement | null) => { target.current = element }, [])
}

export function RollButton({ label, dice, onRoll, describe, disabled }: {
  label: string; dice: CreationDie; onRoll?: (result: number) => void; describe?: (result: number) => string | undefined; disabled?: boolean
}) {
  const t = useT()
  const [result, setResult] = useState<number>()
  const description = result === undefined ? undefined : describe?.(result)
  return <div className="dice-control">
    <button className="dice-button" type="button" disabled={disabled}
      aria-label={t(`Rolar ${dice} · ${label}`, `Roll ${dice} · ${label}`)} onClick={() => {
        const { value } = rollDice(dice)
        if (describe) setResult(value)
        onRoll?.(value)
      }}><Dices aria-hidden="true" size={17} /> {dice}</button>
    {describe && <small className="rolled-suggestion" role="status">{description}</small>}
  </div>
}

export function SelectField({ id, label, value, options, onChange, blank, disabled = false, descriptionId, roll }: {
  id: string; label: string; value: string; options: Option[]; onChange: (value: string) => void; blank?: string; disabled?: boolean; descriptionId?: string; roll?: OptionRoll
}) {
  const invalidValue = value && !options.some((option) => option.id === value)
  const t = useT()
  const flash = useValueFlash(value)
  const choices = [{ id: '', name: blank ?? t('Selecione', 'Select') }, ...options]
  if (invalidValue) choices.splice(1, 0, { id: value, name: t('Escolha anterior indisponível', 'Previous choice unavailable') })
  const field = options.some((option) => option.indicators) ? <div className="field" ref={flash}>
    <span id={`${id}-label`}>{label}</span>
    <Select id={id} labelId={`${id}-label`} className="select-with-indicators" size="small" displayEmpty
      value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} aria-describedby={descriptionId}
      renderValue={(selected) => choices.find((option) => option.id === selected)?.name}>
      {choices.map((option) => <MenuItem key={option.id} value={option.id} data-option-id={option.id}>
        <span className="catalog-option"><strong>{option.name}</strong>{option.indicators}{option.hint && <small>{option.hint}</small>}</span>
      </MenuItem>)}
    </Select>
  </div> : <label className="field" htmlFor={id} ref={flash}>
    <span>{label}</span>
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} aria-describedby={descriptionId}>
      {choices.map((option) => <option key={option.id} value={option.id}>{option.name}{option.hint ? ` · ${option.hint}` : ''}</option>)}
    </select>
  </label>
  return roll ? <div className="rollable-field">
    {field}
    <RollButton label={label} dice={roll.dice} disabled={disabled} onRoll={(result) => {
      const option = roll.option(result)
      if (option !== undefined) onChange(option)
    }} />
  </div> : field
}

export function RandomSelectField({ randomLabel, randomChoices, ...field }: ComponentProps<typeof SelectField> & {
  randomLabel: string; randomChoices?: readonly string[]
}) {
  const t = useT()
  const choices = (randomChoices ?? field.options.map(({ id }) => id)).filter((id) => id !== field.value)
  return <div className="rollable-field">
    <SelectField {...field} />
    <HelperText text={!choices.length ? t('Nenhuma outra opção disponível.', 'No other options available.') : undefined}><span>
    <button type="button" className="dice-button" aria-label={randomLabel} disabled={field.disabled || !choices.length} onClick={() => {
      const choice = choices[Math.floor(Math.random() * choices.length)]
      field.onChange(choice)
    }}><Dices aria-hidden="true" size={17} /><span className="dice-label">{randomLabel}</span></button>
    </span></HelperText>
  </div>
}

export function FilterableSelectField({ searchLabel, options, ...field }: ComponentProps<typeof SelectField> & {
  searchLabel: string
}) {
  const t = useT()
  const [query, setQuery] = useState('')
  const search = query.trim()
  const matches = search ? options.filter(({ name, hint }) => contains(`${name} ${hint ?? ''}`, search)) : options
  const selected = options.find(({ id }) => id === field.value)
  const choices = selected && !matches.includes(selected) ? [selected, ...matches] : matches
  return <div className="filterable-select">
    <details className="catalog-search" onToggle={(event) => { if (!event.currentTarget.open) setQuery('') }}>
      <summary className="text-button">{searchLabel}</summary>
      <label className="field">
        <span className="sr-only">{searchLabel}</span>
        <input type="search" value={query} aria-controls={field.id} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {search && !matches.length && <p className="quiet" role="status">{t('Nenhuma opção nesta busca.', 'No matching options.')}</p>}
    </details>
    <SelectField {...field} options={choices} blank={choices.length ? field.blank : t('Nenhuma opção disponível', 'No options available')}
      onChange={(value) => { setQuery(''); field.onChange(value) }} />
  </div>
}

export function QuantityField({ id, label, value, min, max, step = 1, onChange, onStep }: {
  id?: string; label: string; value: string | number; min: number; max?: number; step?: number; onChange: (value: string) => void
  onStep?: (value: number) => void
}) {
  const t = useT()
  const generatedId = useId()
  const inputId = id ?? generatedId
  const stepper = useRef<HTMLDivElement>(null)
  const amount = Number(value)
  const hasAmount = value !== '' && Number.isSafeInteger(amount)
  const steps = (amount - min) / step
  const next = !hasAmount || amount < min ? min : step === 1 ? amount + 1 : min + (Math.floor(steps) + 1) * step
  const previous = step === 1 ? amount - 1 : min + (Math.ceil(steps) - 1) * step
  const maximum = max ?? Number.MAX_SAFE_INTEGER
  const adjust = (value: number, button: HTMLButtonElement, atLimit: boolean) => {
    // Keep keyboard focus inside the modal when the focused button becomes disabled.
    if (atLimit && button === document.activeElement) stepper.current?.focus()
    if (onStep) onStep(value)
    else onChange(String(value))
  }
  return <div className="field quantity-field">
    <label htmlFor={inputId}>{label}</label>
    <div className="quantity-stepper" ref={stepper} tabIndex={-1}>
      <button type="button" aria-label={`${t('Diminuir', 'Decrease')} · ${label}`} disabled={!hasAmount || amount <= min}
        onClick={(event) => adjust(previous, event.currentTarget, previous <= min)}><Minus size={17} aria-hidden="true" /></button>
      <input id={inputId} type="number" inputMode="numeric" min={min} max={max} step={step} value={value}
        onChange={(event) => onChange(event.target.value)} />
      <button type="button" aria-label={`${t('Aumentar', 'Increase')} · ${label}`} disabled={next > maximum}
        onClick={(event) => adjust(next, event.currentTarget, next + step > maximum)}><Plus size={17} aria-hidden="true" /></button>
    </div>
  </div>
}

export function Section({ id, title, icon, lead, children }: { id: string; title: string; icon?: ReactNode; lead?: ReactNode; children: ReactNode }) {
  return <Paper component="section" elevation={0} className="sheet-section" id={id} aria-labelledby={`${id}-heading`}>
    <div className="section-heading"><h2 id={`${id}-heading`}>{icon}{titleCase(title)}</h2>{lead && <span className="quiet">{lead}</span>}</div>
    {children}
  </Paper>
}

export function SectionJump({ label, links }: { label: string; links: readonly (readonly string[])[] }) {
  return <label className="field section-jump">
    <span className="sr-only">{label}</span>
    <select value="" onChange={(event) => {
      const id = event.target.value
      const section = document.getElementById(id)
      if (!id || !section) return
      if (section instanceof HTMLDetailsElement) section.open = true
      const target = section.querySelector<HTMLElement>('h2, :scope > summary') ?? section
      if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1
      window.location.hash = id
      target.focus({ preventScroll: true })
      section.scrollIntoView()
    }}>
      <option value="" disabled>{label}…</option>
      {links.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </label>
}

export function FieldIssues({ issues }: { issues: Issue[] }) {
  const t = useT()
  if (!issues.length) return null
  return <ul className="field-issues">{issues.map(({ area, field, text, severity }, index) =>
    <li key={`${field}-${index}`} className={severity}>
      <a href={`#${field}`} onClick={(event) => {
        if (focusIssue({ field, area })) event.preventDefault()
      }}>{severity === 'error' && <strong>{t('Erro', 'Error')} · </strong>}{text}</a>
    </li>)}</ul>
}

export function focusIssue({ field, area }: Pick<Issue, 'field' | 'area'>) {
  const destination = document.getElementById(field === 'damage-base' ? 'spell-class-1' : field)
    ?? (area === 'equipamento' ? document.getElementById('compras') : null)
    ?? document.getElementById(`${area}-heading`)
  if (!destination) return false
  const target = destination.matches('.perk-picker, .spell-picker, .formula-picker') ? destination.querySelector<HTMLElement>('select') ?? destination
    : destination.matches('details') ? destination.querySelector<HTMLElement>(':scope > summary') ?? destination
    : destination.matches('label, #wielding') ? destination.querySelector<HTMLElement>('input, select, button') ?? destination
      : destination
  for (let ancestor = target.parentElement; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor instanceof HTMLDetailsElement && !ancestor.querySelector(':scope > summary')?.contains(target)) ancestor.open = true
  }
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'center' })
  return true
}

export function TextBlocks({ entries, defaultOpen = false }: { entries: {
  id?: string; name: string; text: string; source?: string; related?: ReactNode; indicator?: ReactNode; hidden?: boolean
}[]; defaultOpen?: boolean }) {
  const id = useId()
  return <div className="text-blocks">{entries.map((entry, index) => entry.hidden ? null :
    <details key={`${entry.id ?? entry.name}-${index}`} open={defaultOpen || undefined}>
      <summary><strong className={entry.indicator ? 'marked-title' : undefined}>
        {entry.indicator ? <><span>{titleCase(entry.name)}</span>{entry.indicator}</> : titleCase(entry.name)}
      </strong>{entry.source && <small>{entry.source}</small>}</summary>
      <p className="mechanics" id={`${id}-${index}`}><MechanicalText text={entry.text} /></p>
      {entry.related}
    </details>)}</div>
}
