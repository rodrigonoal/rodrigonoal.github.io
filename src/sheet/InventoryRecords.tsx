import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import { coin } from '../domain/choices'
import type { CustomInventoryChange } from '../domain/sheet-inventory'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'

export function InventoryBalanceEditor({ balance, close, save }: {
  balance: number; close: () => void; save: (value: number) => void
}) {
  const t = useT()
  const formId = useId()
  const [invalid, setInvalid] = useState(false)
  const denominations = [
    { key: 'gold', label: t('Ouros', 'Gold'), factor: coin.gold },
    { key: 'silver', label: t('Pratas', 'Silver'), factor: coin.silver },
    { key: 'copper', label: t('Cobres', 'Copper'), factor: 1 },
  ]
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = denominations.reduce((total, { key, factor }) => total + Number(data.get(key)) * factor, 0)
    if (!Number.isSafeInteger(value) || value < 0) { setInvalid(true); return }
    save(value)
    close()
  }
  return <PlayDialog title={t('Ajustar saldo', 'Adjust balance')} open onClose={close}
    footer={<Button variant="contained" type="submit" form={formId}>{t('Salvar', 'Save')}</Button>}>
    <form id={formId} onSubmit={submit} className="inventory-record-form">
      <div className="inventory-balance-fields">
        {denominations.map(({ key, label, factor }, index) => {
          const unit = index === 0 ? balance : balance % denominations[index - 1].factor
          return <label key={key} className="field">{label}
            <input name={key} type="number" min={0} step={1} required defaultValue={Math.floor(unit / factor)} />
          </label>
        })}
      </div>
      {invalid && <p className="warning" role="alert">{t('O saldo informado é grande demais.', 'The entered balance is too large.')}</p>}
    </form>
  </PlayDialog>
}

export function InventoryLootEditor({ close, save }: {
  close: () => void; save: (item: CustomInventoryChange) => string | undefined
}) {
  const t = useT()
  const formId = useId()
  const [feedback, setFeedback] = useState('')
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const quantity = Number(data.get('quantity'))
    const error = save({ name: String(data.get('name')), quantity, carried: data.has('stored') ? 0 : quantity,
      slots: Number(data.get('slots')), note: String(data.get('note')) })
    if (error) setFeedback(error)
    else close()
  }
  return <PlayDialog title={t('Registrar item recebido', 'Record received item')} open onClose={close}
    footer={<Button variant="contained" type="submit" form={formId}>{t('Salvar', 'Save')}</Button>}>
    <form id={formId} onSubmit={submit} className="inventory-record-form">
      <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={120} /></label>
      <div className="inventory-record-quantity">
        <label className="field">{t('Quantidade', 'Quantity')}<input name="quantity" type="number" min={1} step={1} required defaultValue={1} /></label>
        <label className="field">{t('Espaços por unidade', 'Slots per unit')}<input name="slots" type="number" min={0} step={1} required defaultValue={1} /></label>
      </div>
      <label className="check-field"><input name="stored" type="checkbox" />{t('Guardar fora da carga', 'Store outside carried gear')}</label>
      <label className="field">{t('Anotação', 'Note')}<textarea name="note" rows={2} maxLength={1000} /></label>
      {feedback && <p className="warning" role="alert">{feedback}</p>}
    </form>
  </PlayDialog>
}
