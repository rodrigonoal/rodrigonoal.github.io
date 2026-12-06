import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Minus, PencilLine, Plus } from 'lucide-react'
import { gmLimits, nextGmId } from '../domain/gm-table'
import type { GmCounter } from '../domain/gm-table'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'

export function GmCounters({ counters = [], onChange, compact = false, title }: {
  counters?: GmCounter[]; onChange: (apply: (current: GmCounter[]) => GmCounter[]) => void; compact?: boolean; title?: string
}) {
  const t = useT()
  const formId = useId()
  const [dialog, setDialog] = useState<{ counterId?: number }>()
  const [error, setError] = useState(false)
  const active = dialog?.counterId === undefined ? undefined : counters.find(({ id }) => id === dialog.counterId)
  const close = () => { setDialog(undefined); setError(false) }
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const value = Number(form.get('value'))
    const max = form.get('max') === '' ? undefined : Number(form.get('max'))
    if (!name || (max !== undefined && value > max)) {
      setError(true)
      return
    }
    onChange((items) => active
      ? items.map((counter) => counter.id === active.id ? { id: active.id, name, value, max } : counter)
      : items.length < gmLimits.counters ? [...items, { id: nextGmId(items), name, value, max }] : items)
    close()
  }
  const adjust = (id: number, delta: number) => onChange((items) => items.map((counter) => {
    if (counter.id !== id) return counter
    const value = Math.max(0, Math.min(counter.max ?? gmLimits.number, counter.value + delta))
    return value !== counter.value ? { ...counter, value } : counter
  }))
  const contents = <>
    <div className="gm-counter-list">
      {counters.map(({ id, name, value, max }) => <article className="gm-counter-entry" key={id} aria-label={name}>
        <h4>{name}</h4>
        <button type="button" className="gm-button" aria-label={t(`Diminuir ${name}`, `Decrease ${name}`)}
          disabled={value === 0} onClick={() => adjust(id, -1)}><Minus size={14} aria-hidden="true" /></button>
        <output aria-label={t('Valor', 'Value')}>{value}{max !== undefined && `/${max}`}</output>
        <button type="button" className="gm-button" aria-label={t(`Aumentar ${name}`, `Increase ${name}`)}
          disabled={value >= (max ?? gmLimits.number)} onClick={() => adjust(id, 1)}><Plus size={14} aria-hidden="true" /></button>
        <button type="button" className="icon-action" aria-label={t(`Editar ${name}`, `Edit ${name}`)}
          onClick={() => setDialog({ counterId: id })}><PencilLine size={15} aria-hidden="true" /></button>
      </article>)}
    </div>
    <button type="button" className="gm-button" disabled={counters.length >= gmLimits.counters} onClick={() => setDialog({})}>
      <Plus size={15} aria-hidden="true" />{t('Contador', 'Counter')}
    </button>
  </>
  return <>
    {compact ? <details className="gm-creature-actions"><summary>{title ?? t('Contadores', 'Counters')}{counters.length > 0 && ` (${counters.length})`}</summary>{contents}</details> : contents}
    {dialog && <PlayDialog title={active ? t('Editar contador', 'Edit counter') : t('Novo contador', 'New counter')}
      open onClose={close} footer={<>
        {active && <button className="gm-button" type="button" onClick={() => {
          onChange((items) => items.filter(({ id }) => id !== active.id))
          close()
        }}>{t('Retirar contador', 'Remove counter')}</button>}
        <button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>
      </>}>
      <form className="gm-form" id={formId} onSubmit={save}>
        <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name} defaultValue={active?.name} /></label>
        <div className="gm-fields">
          <label className="field">{t('Valor', 'Value')}<input name="value" type="number" min="0" max={gmLimits.number}
            required defaultValue={active?.value ?? 0} /></label>
          <label className="field">{t('Limite opcional', 'Optional limit')}<input name="max" type="number" min="0"
            max={gmLimits.number} defaultValue={active?.max} /></label>
        </div>
        {error && <p className="warning" role="alert">{t('Informe um nome e mantenha o valor dentro do limite.', 'Enter a name and keep the value within the limit.')}</p>}
      </form>
    </PlayDialog>}
  </>
}
