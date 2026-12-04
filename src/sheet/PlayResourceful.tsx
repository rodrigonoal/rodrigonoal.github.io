import { useState } from 'react'
import { coinValues, metals } from '../catalog/gear'
import type { GearItem } from '../catalog/gear'
import { money } from '../domain/choices'
import { itemById, itemCatalog, itemKey, needsSlotRuling, rememberedItemPreview, resourcefulLimit, resourcefulValue } from '../domain/gear'
import type { ResourcefulItem } from '../domain/gear'
import type { PlayAction, playResources } from '../domain/play'
import { FilterableSelectField, integerOptions, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import type { SheetProps } from './PeopleSheet'

const maximumSilver = resourcefulLimit / coinValues.silver
const catalog = itemCatalog.flatMap((item) => {
  const value = resourcefulValue({ id: item.id, ...(item.id === 'materials' && { materialValue: resourcefulLimit }) })
  return value === null ? [] : [{ item, value }]
})

export function PlayResourceful({ state, sheet, change, act, current }: SheetProps & {
  act: (action: PlayAction) => void; current: ReturnType<typeof playResources>
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [id, setId] = useState('')
  const [metal, setMetal] = useState('')
  const [silver, setSilver] = useState(maximumSilver)
  const [copper, setCopper] = useState(0)
  const [notice, setNotice] = useState<{ key: string; count: number; name: string }>()
  const options = catalog.map(({ item, value }) => {
    const name = displayName(language, item)
    const price = item.id === 'materials' ? t('Até 50 pratas', 'Up to 50 silver')
      : item.ruling === 'bucket' ? t('Preço da mesa', 'GM price') : money(value, english)
    return { id: item.id, name, hint: price }
  }).sort((a, b) => a.name.localeCompare(b.name, english ? 'en' : 'pt-BR'))
  const item = itemById.get(id)
  const variants = item?.metal ? metals.flatMap((entry) => {
    const value = resourcefulValue({ id, metal: entry.id })
    return value === null ? [] : [{ entry, value }]
  }) : []
  const variant = variants.find(({ entry }) => entry.id === metal)?.entry
  const choice: ResourcefulItem = id === 'materials' ? { id, materialValue: silver * coinValues.silver + copper } : { id, metal: variant?.id }
  const preview = item ? rememberedItemPreview(sheet.gear, choice, state.rulings, sheet.countPerk('knife-juggler') > 0) : undefined
  const key = itemKey({ ...choice, quantity: 1 })
  const metalRule = `metal-${key}`
  const needsPrice = item?.ruling === 'bucket' || item?.metal === 'table' && !!variant
  const unresolved = sheet.gear.lines.filter((line) => line.carried > 0 && line.occupancy === null && line.key !== key)
  const canAct = !current.dead && !current.conditions.has('incapacitated')
  const hasLuck = (current.luck ?? 0) > 0
  const success = notice && sheet.gear.lines.some((line) => line.key === notice.key && (line.remembered ?? 0) >= notice.count)
  const reviseRuling = (rule: string, value: string) => change({ rulings: { ...state.rulings, [rule]: value } })
  const slotSelect = (entry: GearItem, itemKey: string, name: string) => {
    const rule = `slots-${itemKey}`
    return <SelectField id={`remember-${rule}`} label={t(`Espaços · ${name} (decisão da mesa)`, `Slots · ${name} (GM ruling)`)}
      value={state.rulings[rule] ?? ''} options={integerOptions(0, entry.ruling === 'sack' ? 1 : sheet.gear.capacity ?? 0)}
      onChange={(value) => reviseRuling(rule, value)} />
  }
  const name = item ? displayName(language, item) : ''
  const issue = !canAct ? t('O personagem precisa poder agir.', 'Your character must be able to act.')
    : !hasLuck ? t('Você precisa de 1 Sorte.', 'You need 1 Luck.')
    : preview?.error === 'item' ? t('Escolha um item de até 50 pratas.', 'Choose an item worth up to 50 silver.')
    : preview?.error === 'price' ? t('Confirme a decisão da mesa para calcular o valor.', 'Confirm the GM ruling to calculate the value.')
    : preview?.error === 'item-slots' ? t('Confirme quantos espaços o item ocupa.', 'Confirm how many slots the item occupies.')
    : preview?.error === 'load-unknown' ? t('Complete a ocupação e a capacidade antes de registrar o item.', 'Confirm carried slots and capacity before recording the item.')
    : preview?.error === 'capacity' ? t('O item ultrapassa sua capacidade de carga.', 'This item exceeds your carrying capacity.') : null
  const after = preview?.after

  return <details className="reference play-supply-editor">
    <summary>{t('Sempre preparado', 'Resourceful')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Use uma Ação ou abra mão do Movimento e gaste 1 Sorte para lembrar de um único item de até 50 pratas que você já tinha na carga.',
        'Use an Action or skip your Move and spend 1 Luck to recall one item worth up to 50 silver that you packed.',
      )} /></p>
      <FilterableSelectField id="play-remember-item" label={t('Item guardado', 'Packed item')} searchLabel={t('Buscar item guardado', 'Search packed items')}
        value={id} options={options} onChange={(value) => {
          setId(value)
          setMetal('')
          setSilver(maximumSilver)
          setCopper(0)
          setNotice(undefined)
        }} />
      {id === 'materials' && <div className="field-grid">
        <SelectField id="play-remember-silver" label={t('Pratas em materiais', 'Silver in materials')}
          value={String(silver)} options={integerOptions(0, maximumSilver)} onChange={(value) => {
            const next = Number(value)
            setSilver(next)
            if (next === maximumSilver) setCopper(0)
          }} />
        {silver < maximumSilver && <SelectField id="play-remember-copper" label={t('Cobres em materiais', 'Copper in materials')}
          value={String(copper)} options={integerOptions(0, 99)} onChange={(value) => setCopper(Number(value))} />}
      </div>}
      {variants.length > 0 && <SelectField id="play-remember-metal" label={t('Metal', 'Metal')} value={metal}
        blank={t('Padrão', 'Standard')} options={variants.map(({ entry, value }) =>
          ({ id: entry.id, name: displayName(language, entry), hint: money(value, english) }))}
        onChange={setMetal} />}
      {needsPrice && item && <div>
        {item.ruling === 'bucket' ? <SelectField id="play-remember-bucket" label={t('Preço do balde · decisão da mesa', 'Bucket price · GM ruling')}
          value={state.rulings['bucket-price'] ?? ''} options={[
            { id: 'five-copper', name: t('5 cobres', '5 copper') }, { id: 'five-silver', name: t('5 pratas', '5 silver') },
          ]} onChange={(value) => reviseRuling('bucket-price', value)} />
          : <SelectField id="play-remember-confirm-metal" label={t('Variante · decisão da mesa', 'Variant · GM ruling')}
            value={state.rulings[metalRule] ?? ''} options={[{ id: 'confirmed', name: t('Variante confirmada', 'Variant confirmed') }]}
            onChange={(value) => reviseRuling(metalRule, value)} />}
      </div>}
      {item && preview?.error !== 'item' && needsSlotRuling(item, choice.materialValue) && slotSelect(item, key, name)}
      {item && unresolved.map((line) => <div key={line.key}>{slotSelect(line.item, line.key, displayName(language, line.item))}</div>)}
      {preview?.price !== undefined && <p className="quiet">
        {t('Valor', 'Value')} <strong>{money(preview.price, english)}</strong>
        {after !== undefined && <> · {t('Carga após registrar', 'Carried slots after recording')} <strong>{after}/{sheet.gear.capacity}</strong></>}
      </p>}
      {issue && <p className="quiet" role="status">{issue}</p>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!preview || !!issue} onClick={() => {
        const count = (sheet.gear.lines.find((line) => line.key === key)?.remembered ?? 0) + 1
        setNotice({ key, count, name: variant ? `${name} · ${displayName(language, variant)}` : name })
        act({ type: 'remember-item', item: choice })
        setId('')
        setMetal('')
      }}>{t('Registrar item · 1 Sorte', 'Record item · 1 Luck')}</button></div>
      {success && <p role="status">{t(`Item registrado · ${notice.name}. 1 Sorte gasta.`, `Item recorded · ${notice.name}. 1 Luck spent.`)}</p>}
    </div>
  </details>
}
