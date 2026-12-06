import { useState } from 'react'
import { PencilLine } from 'lucide-react'
import { alchemyItems } from '../catalog/magic'
import { coin, money } from '../domain/choices'
import { needsSlotRuling, outsideInventory } from '../domain/gear'
import { planCustomInventoryChange, planInventoryChange } from '../domain/sheet-inventory'
import type { InventoryChange } from '../domain/sheet-inventory'
import { currentResources } from '../domain/sheet-tracking'
import { QuantityField, Section } from './controls'
import { EquipmentReference } from './EquipmentReference'
import { EquippedGear } from './GearSheet'
import { InventoryShop } from './InventoryShop'
import { InventoryBalanceEditor, InventoryLootEditor } from './InventoryRecords'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import './manual-sheet.css'

const consumables = new Set([
  'rations', 'produce-single', 'produce-bag', 'oil-flask', 'candle', 'incense', 'torch-basic',
  ...alchemyItems.filter(({ singleUse }) => singleUse).map(({ id }) => id),
])
function InventoryNumber({ label, value, max = Number.MAX_SAFE_INTEGER, change }: {
  label: string; value: number; max?: number; change: (value: number) => void
}) {
  const [uncommitted, setUncommitted] = useState<{ baseline: number; text: string }>()
  return <div onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setUncommitted(undefined)
  }}>
    <QuantityField label={label} min={0} max={max} value={uncommitted?.baseline === value ? uncommitted.text : value}
      onChange={(text) => {
        const amount = Number(text)
        if (text !== '' && Number.isSafeInteger(amount) && amount >= 0 && amount <= max) {
          setUncommitted(undefined)
          change(amount)
        } else setUncommitted({ baseline: value, text })
      }} />
  </div>
}

export function ManualInventory({ state, sheet, change, desktop }: SheetProps & { desktop: boolean }) {
  const t = useT()
  const language = useLanguage()
  const { gear } = sheet
  const { currency } = currentResources(sheet, state.tracking)
  const load = `${gear.occupied ?? '—'}/${gear.capacity ?? '—'} ${t('espaços', 'slots')}`
  const equipped = [...new Set([gear.wornArmor, gear.wornClothing, gear.wornBackpack,
    ...gear.equipped.map(({ line }) => line), gear.heldFocus?.line].flatMap((line) => line ? [line] : []))]
  const [feedback, setFeedback] = useState('')
  const [editing, setEditing] = useState<'balance' | 'loot'>()
  const closeEditor = () => setEditing(undefined)
  const errorText = {
    invalid: t('Confira o item e as quantidades.', 'Check the item and quantities.'),
    'unknown-load': t('Informe os espaços dos itens antes de acrescentá-los à carga.', 'Enter the items’ slot costs before adding them to your carried gear.'),
    capacity: t('Espaços insuficientes na carga.', 'Not enough carrying slots.'),
  }
  const apply = (result: ReturnType<typeof planInventoryChange> | ReturnType<typeof planCustomInventoryChange>) => {
    if (result.error) {
      setFeedback(result.error)
      return false
    }
    change(result.patch)
    setFeedback('')
    return true
  }
  const applyCatalog = (entry: InventoryChange) => apply(planInventoryChange(state, sheet, entry))
  return <Section id="inventario-jogo" title={t('Inventário', 'Inventory')} lead={<InventoryShop state={state} sheet={sheet} change={change} />}>
    <div className="inventory-overview">
      {desktop && <>
        <div className="inventory-overview-load">
          <strong>{load}</strong>
          {gear.occupied !== null && gear.capacity !== null && gear.capacity > 0 && <meter aria-hidden="true"
            value={gear.occupied} max={gear.capacity} data-overloaded={gear.occupied > gear.capacity || undefined} />}
        </div>
        <dl className="inventory-overview-kit">
          <dt>{t('Equipado', 'Equipped')}</dt>
          <dd>{equipped.length ? equipped.map(({ item, metal }) => [displayName(language, item),
            metal && displayName(language, metal)].filter(Boolean).join(' · ')).join(', ') : '—'}</dd>
        </dl>
      </>}
      <div className="inventory-balance-row">
        <p className="inventory-balance">{t('Saldo', 'Balance')} <strong>{money(currency, language === 'en')}</strong></p>
        <button type="button" className="icon-action" aria-label={t('Ajustar saldo', 'Adjust balance')} aria-haspopup="dialog"
          onClick={() => setEditing('balance')}><PencilLine size={14} aria-hidden="true" /></button>
      </div>
    </div>
    <details className="reference manual-panel" id="equipamento-jogo">
      <summary><span>{t('Equipamento', 'Equipment')}</span>{!desktop && <small>{load}</small>}</summary>
      <div className="manual-body">
        <EquippedGear state={state} sheet={sheet} change={change} play />
        {gear.occupied !== null && gear.capacity !== null && gear.occupied > gear.capacity && <p className="warning" role="status">
          {t('Carga acima do limite.', 'Carried gear exceeds capacity.')}
        </p>}
        {gear.rushBlockedByLoad && <p className="quiet">{t('O inventário cheio impede a ação Correr.', 'A full inventory prevents the Rush Action.')}</p>}
        {feedback && <p className="warning" role="alert">{errorText[feedback as keyof typeof errorText]}</p>}
        <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setEditing('loot')}>
          {t('Registrar item recebido', 'Record received item')}
        </button>
        {gear.lines.filter(({ quantity }) => quantity > 0).map((line) => {
          const { item, metal, materialValue, quantity, carried } = line
          const isExternal = outsideInventory(item)
          const consumable = consumables.has(item.id) || item.ammunition && !item.ammunition.container
          const edit = (nextQuantity: number, nextCarried: number) => applyCatalog({ id: item.id, metal: metal?.id, materialValue,
            quantity: nextQuantity, carried: nextCarried })
          const slotsKey = `slots-${line.key}`
          return <details className="reference manual-entry-details" key={line.key}>
            <summary><span>{quantity} × {displayName(language, item)}{metal && ` · ${displayName(language, metal)}`}</span>
              <small>{item.transport !== undefined ? t(`${item.transport} espaços de transporte`, `${item.transport} transport slots`)
                : isExternal ? t('Fora do inventário pessoal', 'Outside personal inventory')
                : carried !== quantity ? t(`${carried} na carga`, `${carried} carried`)
                : `${line.occupancy ?? '—'} ${t('esp.', 'slots')}`}</small></summary>
            <EquipmentReference item={item} metal={metal} />
            <label className="field">{t('Anotação do item', 'Item note')}
              <textarea rows={2} maxLength={1_000} value={state.tracking?.gearNotes?.[line.key] ?? ''} onChange={(event) => {
                const gearNotes = { ...state.tracking?.gearNotes }
                if (event.target.value === '') delete gearNotes[line.key]
                else gearNotes[line.key] = event.target.value
                change({ tracking: { ...state.tracking, gearNotes } })
              }} />
            </label>
            {line.materialsRemaining !== undefined && <p className="quiet">{t('Valor dos materiais', 'Material value')} · {money(line.materialsRemaining, language === 'en')}</p>}
            <div className="manual-grid">
              <InventoryNumber label={t('Quantidade total', 'Total quantity')} value={quantity} max={quantity}
                change={(amount) => edit(amount, Math.min(amount, carried))} />
              {line.materialsRemaining !== undefined && <InventoryNumber
                label={t('Valor restante de materiais (cobres)', 'Remaining material value (copper)')}
                value={line.materialsRemaining} max={line.materialsRemaining} change={(remainingValue) => {
                  const bundles = Math.ceil(remainingValue / (materialValue ?? coin.gold))
                  applyCatalog({ id: item.id, materialValue, quantity: bundles, carried: Math.min(carried, bundles), remainingValue })
                }} />}
            </div>
            {!isExternal && needsSlotRuling(item, materialValue) &&
              <QuantityField label={t('Espaços por unidade · decisão da mesa', 'Slots per unit · GM ruling')}
                min={0} max={item.ruling === 'sack' ? 1 : undefined} value={state.rulings[slotsKey] ?? ''} onChange={(value) => {
                  if (value !== '' && !/^\d+$/.test(value) || item.ruling === 'sack' && value !== '' && !['0', '1'].includes(value)) return
                  const rulings = { ...state.rulings }
                  if (value === '') delete rulings[slotsKey]
                  else rulings[slotsKey] = value
                  change({ rulings })
                  setFeedback('')
                }} />}
            {consumable && carried > 0 && <button className="text-button" type="button" onClick={() => edit(quantity - 1, carried - 1)}>
              {t('Retirar 1 consumível da carga', 'Remove 1 consumable from carried gear')}</button>}
          </details>
        })}
        {gear.customItems.map(({ occupancy, ...item }) => <details className="reference manual-entry-details" key={`custom-${item.id}`}>
          <summary><span>{item.quantity} × {item.name}</span><small>
            {t(`${item.carried} na carga · ${occupancy} esp.`, `${item.carried} carried · ${occupancy} ${occupancy === 1 ? 'slot' : 'slots'}`)}
          </small></summary>
          {item.note && <p className="inventory-legacy-note">{item.note}</p>}
          <button className="text-button" type="button"
            onClick={() => apply(planCustomInventoryChange(state, sheet, { ...item, quantity: 0, carried: 0 }))}>
            {t('Retirar item', 'Remove item')}</button>
        </details>)}
      </div>
    </details>
    {editing === 'balance' && <InventoryBalanceEditor balance={currency} close={closeEditor}
      save={(value) => change({ tracking: { ...state.tracking, currency: value } })} />}
    {editing === 'loot' && <InventoryLootEditor close={closeEditor} save={(item) => {
      const result = planCustomInventoryChange(state, sheet, item)
      if (result.error) return errorText[result.error]
      change(result.patch)
    }} />}
  </Section>
}
