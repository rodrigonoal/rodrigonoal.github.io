import { useState } from 'react'
import type { Character } from '../domain/character'
import { between } from '../domain/condition-effects'
import type { PlayAction } from '../domain/play'
import { carriesAmmoContainer, consumableSupply, supplyCatalog } from '../domain/supplies'
import type { SupplyMove } from '../domain/supplies'
import { FilterableSelectField, QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'

type Activity = 'receive' | 'spend' | SupplyMove['destination']

export function PlaySupplies({ sheet, act, move }: { sheet: Character; act: (action: PlayAction) => void; move: (entry: SupplyMove) => void }) {
  const t = useT()
  const language = useLanguage()
  const [activity, setActivity] = useState<Activity>('receive')
  const [id, setId] = useState('')
  const [amount, setAmount] = useState('1')
  const lines = sheet.gear.lines.filter(({ item }) => supplyCatalog.has(item.id))
  const item = lines.find(({ key }) => key === id)
  const options = activity === 'receive' ? [...supplyCatalog.values()].map((item) => ({ id: item.id, name: displayName(language, item) }))
    : lines.filter((line) => (activity === 'carry' ? line.quantity > line.carried : line.carried > 0)
      && (activity !== 'spend' || consumableSupply(line.item) && !carriesAmmoContainer(line, lines))).map(({ item, key, carried, quantity }) => ({
      id: key, name: displayName(language, item),
      hint: activity === 'carry' ? t(`${quantity - carried} fora da carga`, `${quantity - carried} stored`) : t(`${carried} na carga`, `${carried} carried`),
    }))
  options.sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))
  const max = activity === 'receive' ? Number.MAX_SAFE_INTEGER - (item?.quantity ?? 0)
    : activity === 'carry' ? (item?.quantity ?? 0) - (item?.carried ?? 0) : item?.carried ?? 0
  const entry = {
    id: 'play-supply', label: t('Suprimento', 'Supply'), value: id, options,
    onChange: (value: string) => { setId(value); setAmount('1') },
  }
  const quantity = Number(amount)
  const allowed = options.some((option) => option.id === id) && between(quantity, 1, max)

  return <details className="reference play-supply-editor">
    <summary>{t('Movimentar suprimentos', 'Manage supplies')}</summary>
    <div className="play-tracker-body">
      <SelectField id="play-supply-activity" label={t('Movimentação', 'Supply movement')} value={activity} options={[
        { id: 'receive', name: t('Entrada na carga', 'Receive into carried gear') },
        { id: 'spend', name: t('Gastar da carga', 'Spend from carried gear') },
        { id: 'carry', name: t('Trazer para a carga', 'Take from storage') },
        { id: 'store', name: t('Deixar fora da carga', 'Place in storage') },
      ]} onChange={(value) => {
        setActivity(value === 'spend' || value === 'carry' || value === 'store' ? value : 'receive')
        setId('')
        setAmount('1')
      }} />
      {activity === 'receive' ? <FilterableSelectField {...entry} searchLabel={t('Buscar suprimento', 'Search supplies')} />
        : <SelectField {...entry} />}
      {id && <QuantityField label={t('Quantidade', 'Quantity')} min={1} max={max} value={amount} onChange={setAmount} />}
      {activity === 'spend' && <p className="quiet">{t(
        'Use para munição avulsa ou para registrar um gasto já resolvido pela mesa. Um recipiente na carga dispensa a contagem da munição correspondente.',
        'Use this for loose ammunition or to record an expenditure already resolved at the table. A carried container covers its ammunition type without counting individual pieces.',
      )}</p>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!allowed} onClick={() => {
        if (activity === 'carry' || activity === 'store') move({ id, quantity, destination: activity })
        else act({ type: activity === 'receive' ? 'receive-supply' : 'spend-supply', id, quantity })
        setAmount('1')
        if (activity !== 'receive') setId('')
      }}>{t('Confirmar movimentação', 'Confirm movement')}</button></div>
    </div>
  </details>
}
