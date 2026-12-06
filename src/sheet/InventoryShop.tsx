import { useState } from 'react'
import Button from '@mui/material/Button'
import { CircleAlert, CircleCheck, Store } from 'lucide-react'
import { metals } from '../catalog/gear'
import type { GearItem } from '../catalog/gear'
import { money } from '../domain/choices'
import { itemCatalog, itemKey, metalById, needsSlotRuling, outsideInventory, purchasePrice } from '../domain/gear'
import { planInventoryPurchase } from '../domain/sheet-inventory'
import { currentResources } from '../domain/sheet-tracking'
import { contains, QuantityField, SelectField } from './controls'
import { EquipmentReference, groupedSlotLabel } from './EquipmentReference'
import { formatTravelDistance } from './distance'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

const shopItems = itemCatalog.filter(({ service }) => !service)

function shopCategory(item: GearItem) {
  if (item.weapon || item.ammunition) return 'weapons'
  if (item.armor) return 'armor'
  if (item.category === 'alchemy') return 'alchemy'
  return item.category === 'Animais, montarias e transporte' ? 'transport' : 'gear'
}

export function InventoryShop(props: SheetProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  return <>
    <button className="inventory-shop-trigger" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Store size={16} aria-hidden="true" />{t('Loja', 'Shop')}
    </button>
    {open && <ShopCatalog {...props} close={() => setOpen(false)} />}
  </>
}

function ShopCatalog({ state, sheet, change, close }: SheetProps & { close: () => void }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState('')
  const [metal, setMetal] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; message: string } | null>(null)
  const { currency } = currentResources(sheet, state.tracking)
  const categoryLabels = {
    weapons: t('Armas', 'Weapons'), armor: t('Armaduras', 'Armor'), alchemy: t('Alquimia', 'Alchemy'),
    gear: t('Equipamentos', 'Gear'), transport: t('Animais e transporte', 'Animals and transport'),
  }
  const words = query.trim().split(/\s+/).filter(Boolean)
  const items = shopItems.filter((item) => (!category || category === shopCategory(item))
    && words.every((word) => contains(`${item.name} ${item.original}`, word)))
    .sort((a, b) => displayName(language, a).localeCompare(displayName(language, b), language))
  const errors = {
    price: t('Preço de compra indisponível.', 'Purchase price unavailable.'),
    funds: t('Saldo insuficiente.', 'Insufficient funds.'),
    invalid: t('Confira a quantidade da compra.', 'Check the purchase quantity.'),
    capacity: t('Carga insuficiente para essa compra.', 'Not enough carrying capacity for this purchase.'),
    'unknown-load': t('Confirme os espaços dos itens antes de comprar.', 'Confirm item slot costs before buying.'),
  }
  const setRuling = (key: string, value: string) => {
    change({ rulings: { ...state.rulings, [key]: value } })
    setFeedback(null)
  }
  return <PlayDialog title={t('Loja', 'Shop')} open onClose={close} wide footer={<>
    <p className="inventory-shop-feedback" role="status" data-tone={feedback?.tone}>
      {feedback && <>{feedback.tone === 'error' ? <CircleAlert size={16} aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />}
        {feedback.message}</>}
    </p>
    <Button type="button" variant="contained" onClick={close}>{t('Concluir', 'Done')}</Button>
  </>}>
    <div className="inventory-shop-toolbar">
      <label className="field">{t('Buscar itens', 'Search items')}<input type="search" value={query} onChange={(event) => {
        setQuery(event.target.value)
        setFeedback(null)
      }} /></label>
      <div className="inventory-shop-filters" role="group" aria-label={t('Categorias da loja', 'Shop categories')}>
        {Object.entries({ '': t('Todos', 'All'), ...categoryLabels }).map(([id, label]) => <button key={id}
          type="button" aria-pressed={id === category} onClick={() => { setCategory(id); setFeedback(null) }}>{label}</button>)}
      </div>
      <p className="inventory-shop-balance">{t('Saldo', 'Balance')} <strong>{money(currency, english)}</strong></p>
    </div>
    {items.length > 0 ? <ul className="inventory-shop-list">
      {items.map((item) => {
        const selected = item.id === expanded
        const name = displayName(language, item)
        const purchase = { id: item.id, quantity: selected ? Number(quantity) : 1, metal: selected && metal ? metal : undefined }
        const ruleKey = itemKey(purchase)
        const unit = purchasePrice(purchase, state.rulings)
        const total = unit === null ? null : purchase.quantity * unit
        const price = total !== null && Number.isSafeInteger(total) && Number.isSafeInteger(purchase.quantity)
          && purchase.quantity >= 1 ? money(total, english) : null
        const slots = item.transport ?? (outsideInventory(item) ? null : item.slots)
        const slotLabel = slots === null ? null : slots === 0
          ? groupedSlotLabel(t)
          : t(`${slots} ${slots === 1 ? 'espaço' : 'espaços'}`, `${slots} ${slots === 1 ? 'slot' : 'slots'}`)
        const metadata = [categoryLabels[shopCategory(item)], slotLabel,
          item.travelSpeed === undefined ? null : `${formatTravelDistance(item.travelSpeed, english)}/${t('jornada', 'shift')}`].filter(Boolean).join(' · ')
        return <li key={item.id}>
          <div className="inventory-shop-row">
            <button type="button" className="inventory-shop-item" aria-expanded={selected} onClick={() => {
              setExpanded(selected ? '' : item.id)
              setMetal('')
              setQuantity('1')
              setFeedback(null)
            }}><strong>{name}</strong><small>{metadata}</small></button>
            <div className="inventory-shop-purchase">
              <span>{price ?? (unit === null ? t('Preço a definir', 'Price to confirm') : '—')}</span>
              <button type="button" className="inventory-shop-buy" aria-label={t(`Comprar ${name}`, `Buy ${name}`)}
                disabled={price === null || total === null || total > currency} onClick={() => {
                  const result = planInventoryPurchase(state, sheet, purchase)
                  if (result.error) setFeedback({ tone: 'error', message: errors[result.error] })
                  else {
                    change(result.patch)
                    setFeedback({ tone: 'success', message: t(`Compra registrada · ${purchase.quantity} × ${name}`, `Purchased · ${purchase.quantity} × ${name}`) })
                  }
                }}>{t('Comprar', 'Buy')}</button>
            </div>
          </div>
          {selected && <div className="inventory-shop-options">
            <EquipmentReference item={item} metal={metalById.get(metal)} />
            {item.metal && <SelectField id="shop-metal" label={t('Metal', 'Metal')} value={metal}
              options={metals.map((entry) => ({ id: entry.id, name: displayName(language, entry) }))}
              blank={t('Comum', 'Mundane')} onChange={setMetal} />}
            {metal && item.metal === 'table' && <SelectField id="shop-metal-ruling"
              label={t('Variante metálica · decisão da mesa', 'Metal variant · GM ruling')}
              value={state.rulings[`metal-${ruleKey}`] ?? ''}
              options={[{ id: 'confirmed', name: t('Variante confirmada', 'Variant confirmed') }]}
              onChange={(value) => setRuling(`metal-${ruleKey}`, value)} />}
            {item.ruling === 'bucket' && <SelectField id="shop-bucket" label={t('Preço do balde · decisão da mesa', 'Bucket price · GM ruling')}
              value={state.rulings['bucket-price'] ?? ''} options={[
                { id: 'five-copper', name: money(5, english) }, { id: 'five-silver', name: money(500, english) },
              ]} onChange={(value) => setRuling('bucket-price', value)} />}
            {!outsideInventory(item) && needsSlotRuling(item) && <QuantityField label={t('Espaços por unidade · decisão da mesa', 'Slots per unit · GM ruling')}
              min={0} max={item.ruling === 'sack' ? 1 : undefined} value={state.rulings[`slots-${ruleKey}`] ?? ''}
              onChange={(value) => {
                if (value === '' || /^\d+$/.test(value) && (item.ruling !== 'sack' || value === '0' || value === '1')) {
                  setRuling(`slots-${ruleKey}`, value)
                }
              }} />}
            <QuantityField label={t('Quantidade', 'Quantity')} min={1} value={quantity} onChange={setQuantity} />
          </div>}
        </li>
      })}
    </ul> : <p role="status">{t('Nenhum item encontrado.', 'No items found.')}</p>}
  </PlayDialog>
}
