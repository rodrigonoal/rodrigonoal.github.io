import { useState } from 'react'
import { money } from '../domain/choices'
import { between } from '../domain/condition-effects'
import { exceedsCarryingCapacity } from '../domain/gear'
import type { PlayAction } from '../domain/play'
import { carriesAmmoContainer, consumableSupply, movableSupply, supplyCatalog } from '../domain/supplies'
import type { SupplyMove } from '../domain/supplies'
import { FilterableSelectField, QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'

type Activity = 'receive' | 'spend' | SupplyMove['destination']

export function PlaySupplies({ state, sheet, act, move }: Pick<SheetProps, 'state' | 'sheet'> & {
  act: (action: PlayAction) => void; move: (entry: SupplyMove) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [activity, setActivity] = useState<Activity>('receive')
  const [id, setId] = useState('')
  const [amount, setAmount] = useState('1')
  const lines = sheet.gear.lines.filter(movableSupply)
  const item = lines.find(({ key }) => key === id)
  const options = activity === 'receive' ? [...supplyCatalog.values()].map((item) => ({ id: item.id, name: displayName(language, item) }))
    : lines.filter((line) => (activity === 'carry' ? line.quantity > line.carried : line.carried > 0)
      && (activity !== 'spend' || consumableSupply(line.item) && !carriesAmmoContainer(line, lines))).map(({ item, key, carried, quantity, metal, materialValue }) => ({
      id: key, name: [displayName(language, item), metal && displayName(language, metal), materialValue !== undefined && money(materialValue, language === 'en')].filter(Boolean).join(' · '),
      hint: activity === 'carry' ? t(`${quantity - carried} fora da carga`, `${quantity - carried} stored`) : t(`${carried} na carga`, `${carried} carried`),
    }))
  options.sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))
  const max = activity === 'receive' ? Number.MAX_SAFE_INTEGER - (item?.quantity ?? 0)
    : activity === 'carry' ? (item?.quantity ?? 0) - (item?.carried ?? 0) : item?.carried ?? 0
  const entry = {
    id: 'play-supply', label: t('Item', 'Item'), value: id, options,
    onChange: (value: string) => { setId(value); setAmount('1') },
  }
  const quantity = Number(amount)
  const validQuantity = between(quantity, 1, max)
  const overload = activity === 'carry' && item && validQuantity &&
    exceedsCarryingCapacity(sheet.gear, item, quantity, state.rulings, sheet.countPerk('knife-juggler') > 0)
  const allowed = options.some((option) => option.id === id) && validQuantity && !overload

  return <details className="reference play-supply-editor">
    <summary>{t('Movimentar itens', 'Manage items')}</summary>
    <div className="play-tracker-body">
      <SelectField id="play-supply-activity" label={t('Movimentação', 'Item movement')} value={activity} options={[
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
      {overload && <p className="quiet" role="status">{t('Essa quantidade ultrapassa sua capacidade de carga.', 'This quantity exceeds your carrying capacity.')}</p>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!allowed} onClick={() => {
        if (activity === 'carry' || activity === 'store') move({ id, quantity, destination: activity })
        else act({ type: activity === 'receive' ? 'receive-supply' : 'spend-supply', id, quantity })
        setAmount('1')
        if (activity !== 'receive') setId('')
      }}>{t('Confirmar movimentação', 'Confirm movement')}</button></div>
    </div>
  </details>
}
