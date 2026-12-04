import { useEffect, useId, useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import type { ComponentProps, ReactNode } from 'react'
import type { Issue } from '../domain/choices'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'

export type Option = { id: string; name: string; hint?: string; indicators?: ReactNode }
type Dice = 'd4' | 'd8' | 'd20' | 'd66'
type OptionRoll = { dice: Dice; option: (result: number) => string | undefined }
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
export const contains = (text: string, search: string) => fold(text).includes(fold(search.trim()))

function useValueFlash<Element extends HTMLElement>(value: string) {
  const target = useRef<Element>(null)
  const previous = useRef(value)
  useEffect(() => {
    if (previous.current === value) return
    previous.current = value
    if (!value || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const flash = target.current?.animate?.([{ backgroundColor: 'var(--warm)' }, { backgroundColor: 'transparent' }], 520)
    return () => flash?.cancel()
  }, [value])
  return target
}

export function RollButton({ label, dice, onRoll, describe, disabled }: {
  label: string; dice: Dice; onRoll?: (result: number) => void; describe?: (result: number) => string | undefined; disabled?: boolean
}) {
  const t = useT()
  const [result, setResult] = useState<number>()
  const description = result === undefined ? undefined : describe?.(result)
  return <div className="dice-control">
    <button className="dice-button" type="button" disabled={disabled}
      aria-label={t(`Rolar ${dice} · ${label}`, `Roll ${dice} · ${label}`)} onClick={() => {
        const face = (sides: number) => Math.floor(Math.random() * sides) + 1
        const value = dice === 'd66' ? face(6) * 10 + face(6) : face(Number(dice.slice(1)))
        if (describe) setResult(value)
        onRoll?.(value)
      }}><Dices aria-hidden="true" size={17} /> {dice}</button>
    {describe && <small className="rolled-suggestion" role="status">{description}</small>}
  </div>
}

export function SelectField({ id, label, value, options, onChange, blank, disabled = false, descriptionId, roll, searchable }: {
  id: string; label: string; value: string; options: Option[]; onChange: (value: string) => void; blank?: string; disabled?: boolean; descriptionId?: string; roll?: OptionRoll; searchable?: boolean
}) {
  const invalidValue = value && !options.some((option) => option.id === value)
  const t = useT()
  const flash = useValueFlash<HTMLLabelElement>(value)
  const field = searchable ? <SearchField id={id} label={label} value={value}
    options={invalidValue ? [...options, { id: value, name: t('Escolha anterior indisponível', 'Previous choice unavailable') }] : options}
    onChange={onChange} disabled={disabled} descriptionId={descriptionId} /> : <label className="field" htmlFor={id} ref={flash}>
    <span>{label}</span>
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} aria-describedby={descriptionId}>
      <option value="">{blank ?? t('Selecione', 'Select')}</option>
      {invalidValue && <option value={value}>{t('Escolha anterior indisponível', 'Previous choice unavailable')}</option>}
      {options.map((option) => <option key={option.id} value={option.id}>{option.name}{option.hint ? ` · ${option.hint}` : ''}</option>)}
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
  randomLabel: string; randomChoices?: string[]
}) {
  const t = useT()
  const choices = (randomChoices ?? field.options.map(({ id }) => id)).filter((id) => id !== field.value)
  return <div className="rollable-field">
    <SelectField {...field} />
    <button type="button" className="dice-button" disabled={field.disabled || !choices.length}
      title={!choices.length ? t('Nenhuma outra opção disponível.', 'No other options available.') : undefined} onClick={() => {
      const choice = choices[Math.floor(Math.random() * choices.length)]
      field.onChange(choice)
    }}><Dices aria-hidden="true" size={17} />{randomLabel}</button>
  </div>
}

function SearchField<T extends Option>({ id, label, value, options, onChange, disabled, descriptionId, reason, inspect, chips }: {
  id: string; label: string; value: string; options: T[]; onChange: (id: string) => void; disabled?: boolean;
  descriptionId?: string; reason?: (option: T) => string | undefined; inspect?: (option: T) => void; chips?: boolean
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const highlighted = useRef<T | null>(null)
  const flash = useValueFlash<HTMLDivElement>(value)
  function showUnavailable(item: T) {
    setOpen(false)
    highlighted.current = null
    inspect?.(item)
  }
  return <Autocomplete
    ref={flash} className="catalog-autocomplete" id={id} fullWidth openOnFocus disabled={disabled}
    open={open} onOpen={() => setOpen(true)} onClose={() => {
      setOpen(false)
      highlighted.current = null
    }}
    options={options} value={options.find((item) => item.id === value) ?? null}
    getOptionLabel={(item) => item.name} getOptionKey={(item) => item.id}
    isOptionEqualToValue={(item, selected) => item.id === selected.id}
    getOptionDisabled={(item) => Boolean(reason?.(item))} disabledItemsFocusable
    filterOptions={(choices, { inputValue }) => choices.filter((item) => contains(`${item.name} ${item.hint ?? ''}`, inputValue))}
    onChange={(_, item) => onChange(item?.id ?? '')}
    onHighlightChange={(_, item) => { highlighted.current = item }}
    onKeyDown={(event) => {
      const item = highlighted.current
      if (event.key !== 'Enter' || !open || !item || !reason?.(item) || !inspect) return
      event.preventDefault()
      event.defaultMuiPrevented = true
      showUnavailable(item)
    }}
    renderValue={chips ? (item, getItemProps) => <Chip {...getItemProps()} size="small" label={item.name} /> : undefined}
    renderOption={({ key, ...props }, item) => {
      const blocked = reason?.(item)
      const description = blocked ?? item.hint
      return <li key={key} {...props} data-option-id={item.id}
        onClick={blocked ? () => showUnavailable(item) : props.onClick}>
        <span className="catalog-option"><strong>{item.name}</strong>
          {item.indicators}
          {description && <small className={blocked ? 'catalog-blocked' : undefined}>
            {blocked && `${t('Indisponível', 'Unavailable')} · `}{description}
          </small>}
        </span>
      </li>
    }}
    renderInput={(props) => <TextField {...props} label={label}
      slotProps={{ ...props.slotProps, htmlInput: { ...props.slotProps.htmlInput, 'aria-describedby': descriptionId } }} />}
    clearText={t('Limpar', 'Clear')} openText={t('Abrir opções', 'Open options')} closeText={t('Fechar opções', 'Close options')}
    noOptionsText={t('Nenhuma opção nesta busca.', 'No matching options.')}
  />
}

export function CatalogPicker<T extends Option>({ id, label, value, options, onChange, detail, hint, disabledOption, roll, chips = true }: {
  id: string; label: string; value: string; options: T[]; onChange: (id: string) => void;
  detail: (option: T) => ReactNode; hint?: (option: T) => string | undefined
  disabledOption?: (option: T) => string | undefined; roll?: OptionRoll; chips?: boolean
}) {
  const t = useT()
  const [unavailable, setUnavailable] = useState(false)
  const [inspected, setInspected] = useState<T>()
  const selected = options.find((option) => option.id === value)
  const blocked = new Map(options.map((option) => [option.id, disabledOption?.(option)]))
  const excluded = [...blocked.values()].filter(Boolean).length
  const getReason = (option: T) => blocked.get(option.id) ?? disabledOption?.(option)
  const choices = options.filter((option) => option.id === value || unavailable || !blocked.get(option.id))
    .map((option) => ({ ...option, hint: hint?.(option) ?? option.hint }))
  const shownDetail = unavailable && inspected ? inspected : selected
  const choose = (choice: string) => {
    setInspected(undefined)
    onChange(choice)
  }
  const field = <SearchField id={`${id}-input`} label={label} value={value} options={choices} onChange={choose} chips={chips}
    reason={getReason} inspect={setInspected} />
  return <div className="catalog-picker" id={id} data-selected-id={value}>
    {roll ? <div className="rollable-field">
      {field}
      <RollButton label={label} dice={roll.dice} onRoll={(result) => {
        const choice = roll.option(result)
        if (choice !== undefined) choose(choice)
      }} />
    </div> : field}
    {excluded > 0 && <div className="catalog-actions">
      <Button type="button" className="catalog-unavailable" size="small" aria-pressed={unavailable}
        onClick={() => {
          if (unavailable) setInspected(undefined)
          setUnavailable(!unavailable)
        }}>
        {unavailable ? t('Só disponíveis', 'Available only') : t(`Consultar indisponíveis (${excluded})`, `View unavailable (${excluded})`)}
      </Button>
    </div>}
    {unavailable && <p className="hint">{t('Abra uma opção indisponível para ler a descrição completa.', 'Open an unavailable option to read its full description.')}</p>}
    {shownDetail && <details className="reference catalog-detail" key={shownDetail.id} open={unavailable && Boolean(inspected) ? true : undefined}>
      <summary>{unavailable && inspected ? inspected.name : t('Descrição e requisitos', 'Description and requirements')}</summary>
      <article className="catalog-description">{detail(shownDetail)}</article>
      {getReason(shownDetail) && <p className="hint">{getReason(shownDetail)}</p>}
    </details>}
  </div>
}

export function Section({ id, title, lead, children }: { id: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return <Paper component="section" elevation={0} className="sheet-section" id={id} aria-labelledby={`${id}-heading`}>
    <div className="section-heading"><h2 id={`${id}-heading`}>{title}</h2>{lead && <span className="quiet">{lead}</span>}</div>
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
  const target = destination.matches('.catalog-picker, .perk-picker, .spell-picker, .formula-picker') ? destination.querySelector<HTMLElement>('input, select') ?? destination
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

export function TextBlocks({ entries, defaultOpen = false }: { entries: { id?: string; name: string; text: string; source?: string }[]; defaultOpen?: boolean }) {
  const id = useId()
  return <div className="text-blocks">{entries.map((entry, index) =>
    <details key={`${entry.id ?? entry.name}-${index}`} open={defaultOpen || undefined}>
      <summary><strong>{entry.name}</strong>{entry.source && <small>{entry.source}</small>}</summary>
      <p className="mechanics" id={`${id}-${index}`}><MechanicalText text={entry.text} /></p>
    </details>)}</div>
}
