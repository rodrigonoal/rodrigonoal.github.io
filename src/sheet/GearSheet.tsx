import { useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { HelperText } from './HelperText'
import { titleCase } from '../catalog/editorial-names'
import { equipmentRules, gearRulings, metals, startingPacks, commonPackItems, weaponProperties } from '../catalog/gear'
import { equipmentRulesEn, gearCategoriesEn, gearRulingsEn, metalsEn, weaponPropertiesEn } from '../catalog/gear-en'
import { alchemyItems, alchemyUseRules } from '../catalog/magic'
import { englishAlchemyUseRules } from '../catalog/magic-en'
import { traitText } from '../catalog/draconic'
import { attackCrit, itemById, itemCatalog, itemKey, metalById, needsSlotRuling, outsideInventory, preferredAttackSkill, purchasePrice } from '../domain/gear'
import type { GearAttack } from '../domain/gear'
import { money } from '../domain/choices'
import { equipInHand, handChoices, handIds, handLoadout } from '../domain/gear-actions'
import { FilterableSelectField, QuantityField, Section, SelectField } from './controls'
import { englishSource } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { EquipmentReference as ItemText } from './EquipmentReference'
import { MechanicalText } from './MechanicalText'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { formatDistance } from './distance'

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))
function Shop({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const [category, setCategory] = useState('')
  const [affordable, setAffordable] = useState(false)
  const [id, setId] = useState('')
  const [metal, setMetal] = useState('')
  const [quantity, setQuantity] = useState('1')
  const item = itemById.get(id)
  const metalRule = `metal-${itemKey({ id, metal, quantity: 1 })}`
  const price = item ? purchasePrice({ id, metal: metal || undefined, quantity: 1 }, state.rulings) : null
  const amount = Number(quantity)
  const buyTotal = price !== null && Number.isSafeInteger(amount) && amount >= 1 ? price * amount : null
  const buyIssue = price === null ? t('Preço de compra indisponível.', 'Purchase price unavailable.')
    : buyTotal === null || !Number.isSafeInteger(buyTotal) ? t('Informe uma quantidade inteira válida.', 'Enter a valid whole quantity.')
    : buyTotal > sheet.gear.balance ? t('Saldo insuficiente para essa compra.', 'Insufficient funds for this purchase.') : null
  const categories = [...new Set(itemCatalog.map(({ category }) => category))].map((id) => ({ id, name: english ? gearCategoriesEn[id] ?? id : id === 'alchemy' ? 'Alquimia' : id }))
  const options = itemCatalog.filter((entry) => !category || entry.category === category || entry.id === id)
    .map((entry) => ({ entry, price: purchasePrice({ id: entry.id, quantity: 1 }, state.rulings) }))
    .filter(({ entry, price }) => !affordable || entry.id === id || price !== null && price <= sheet.gear.balance)
    .map(({ entry, price }) => ({ id: entry.id, name: displayName(language, entry), hint: price === null ? (entry.ruling === 'bucket' ? t('Preço da mesa', 'GM price') : t('Sem preço avulso', 'No retail price')) : money(price, english) }))
    .sort((a, b) => a.name.localeCompare(b.name, english ? 'en' : 'pt-BR'))
  return <details className="picker" id="compras">
    <summary><span>{t('Compras avulsas', 'Individual purchases')}</span><strong>{t('Abrir catálogo', 'Open catalog')}</strong></summary>
    <div className="picker-body">
      <SelectField id="gear-category" label={t('Categoria', 'Category')} value={category} options={categories} blank={t('Todas', 'All')} onChange={setCategory} />
      <label className="check-field"><input type="checkbox" checked={affordable} onChange={(event) => setAffordable(event.target.checked)} />{t('Apenas dentro do saldo', 'Within budget only')}</label>
      <FilterableSelectField id="gear-option" label={t('Equipamento', 'Gear')} searchLabel={t('Buscar equipamento', 'Search gear')}
        value={id} options={options} onChange={(value) => { setId(value); setMetal(''); setQuantity('1') }} />
      {item && <article className="option-preview">
        <h4>{displayName(language, item)}</h4><ItemText item={item} />
        {item.metal && <SelectField id="gear-metal" label={t('Metal', 'Metal')} value={metal} blank={t('Comum', 'Mundane')} onChange={setMetal}
          options={metals.map((entry) => ({ id: entry.id, name: displayName(language, entry), hint: `×${entry.multiplier}` }))} />}
        {metal && <p>{english ? metalsEn[metal] : metals.find(({ id }) => id === metal)?.description}</p>}
        {metal && item.metal === 'table' && <>
          <p className="hint">{(english ? gearRulingsEn : gearRulings).metal.description}</p>
          <SelectField id={`shop-${metalRule}`} label={t('Variante metálica · decisão da mesa', 'Metal variant · GM ruling')}
            value={state.rulings[metalRule] ?? ''} options={[{ id: 'confirmed', name: t('A mesa confirmou esta variante', 'The GM confirmed this variant') }]}
            onChange={(value) => change({ rulings: { ...state.rulings, [metalRule]: value } })} />
        </>}
        {item.ruling === 'bucket' && <SelectField id="bucket-price" label={t('Preço do balde · decisão da mesa', 'Bucket price · GM ruling')} value={state.rulings['bucket-price'] ?? ''}
          options={[{ id: 'five-copper', name: t('5 cobres', '5 copper') }, { id: 'five-silver', name: t('5 pratas', '5 silver') }]}
          onChange={(value) => change({ rulings: { ...state.rulings, 'bucket-price': value } })} />}
        <div className="purchase-row">
          <QuantityField label={t('Quantidade', 'Quantity')} min={1} value={quantity} onChange={setQuantity} />
          <Button type="button" variant="contained" disabled={Boolean(buyIssue)} aria-describedby={buyIssue ? 'purchase-status' : undefined} onClick={() => {
            const entry = { id, quantity: amount, metal: metal || undefined }
            const existing = state.purchases.find((purchase) => itemKey(purchase) === itemKey(entry))
            const purchases = existing ? state.purchases.map((purchase) => purchase === existing ? { ...purchase, quantity: purchase.quantity + entry.quantity } : purchase) : [...state.purchases, entry]
            change({ purchases })
          }}>{t('Comprar', 'Buy')}{buyTotal !== null && Number.isSafeInteger(buyTotal) ? ` · ${money(buyTotal, english)}` : ''}</Button>
        </div>
        {buyIssue && <p className="unavailable-reason" id="purchase-status">{buyIssue}</p>}
      </article>}
    </div>
  </details>
}

export function Gear({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const { gear } = sheet
  const { pack } = gear
  const overloaded = gear.occupied !== null && gear.capacity !== null && gear.occupied > gear.capacity
  const carriedBackpacks = gear.lines.filter(({ item, carried }) => item.backpack && carried > 0)
  const readyBackpack = gear.rushBlockedByLoad && !gear.wornBackpack && carriedBackpacks.length === 1 ? carriedBackpacks[0] : undefined
  const pendingPurchases = state.purchases.filter((purchase) => gear.lines.find(({ key }) => key === itemKey(purchase))?.buyEach === undefined)
  const pendingKeys = new Set(pendingPurchases.map(itemKey))
  const packHint = (id: string) => sheet.heroClass?.recommended.includes(id) ? t('Sugerido pela classe', 'Suggested for class') : undefined
  const packOptions = startingPacks.map((entry) => ({ id: entry.id, name: displayName(language, entry), hint: packHint(entry.id) }))
  return <Section id="equipamento" title={t('Equipamento', 'Equipment')} lead={<strong id="balance">{money(gear.balance, english)}</strong>}>
    <div className="inventory-status" id="capacity">
      <span>{t('Ocupação', 'Carried slots')} <strong>{gear.occupied ?? '—'} / {gear.capacity ?? '—'}</strong></span>
      <span className="quiet">{t('Capacidade base', 'Base capacity')} {gear.capacityBase ?? '—'}{gear.slotBonus > 0 && ` + ${gear.slotBonus}`}</span>
    </div>
    {overloaded
      ? <p className="hint">{t('Carga acima do limite. Reduza a carga para começar a jogar.', 'Over capacity. Reduce your load to start playing.')}</p>
      : gear.rushBlockedByLoad && <p className="hint">{t('Inventário cheio. A ação Correr está indisponível.', 'Inventory full. You cannot take the Rush Action.')}</p>}
    {readyBackpack && <Button type="button" variant="outlined" size="small" onClick={() => change({ backpack: readyBackpack.key })}>
      {t('Vestir mochila da carga', 'Wear carried backpack')}
    </Button>}
    <div id="pack" className="starting-pack" data-selected-id={state.pack}>
      <FilterableSelectField id="pack-input" label={t('Pacote inicial', 'Starting pack')} searchLabel={t('Buscar pacote inicial', 'Search starting packs')}
        value={state.pack} options={packOptions} onChange={(id) => change({ pack: id })}
        roll={{ dice: 'd66', option: (result) => startingPacks.find(({ roll }) => Number(roll) === result)?.id }} />
      {pack && <details className="reference catalog-detail" key={pack.id}>
        <summary>{t('Descrição e requisitos', 'Description and requirements')}</summary>
        <article className="catalog-description">
          {packHint(pack.id) && <p className="quiet">{packHint(pack.id)}</p>}
          <p>{t('Saldo antes de compras avulsas', 'Wealth before individual purchases')} · {money(pack.balance, english)}</p>
          <ul className="plain-list">{[...pack.items, ...commonPackItems].map(({ id, quantity, materialValue }, index) => {
            const item = itemById.get(id)
            return <li key={`${id}-${index}`}>{quantity} × {item ? displayName(language, item) : id}{materialValue !== undefined && ` (${money(materialValue, english)})`}</li>
          })}</ul>
          <p className="quiet">{t('Selecionar este pacote substitui os itens e o saldo iniciais do pacote anterior. As compras avulsas continuam registradas.', 'Selecting this pack replaces the previous pack’s items and starting balance. Individual purchases stay on the sheet.')}</p>
        </article>
      </details>}
    </div>
    <Shop state={state} sheet={sheet} change={change} />
    <EquippedGear state={state} sheet={sheet} change={change} />
    {state.pack === 'noble' && <div className="field-grid wearing">
      <SelectField id="noble-ammo" label={t('Munição do Nobre · decisão da mesa', 'Noble ammunition · GM ruling')}
        value={state.rulings['noble-ammo'] ?? ''} options={[{ id: 'container', name: t('Caixa de balas', 'Box of bullets') }, { id: 'loose', name: t('Balas avulsas', 'Loose bullets') }]}
        onChange={(value) => change({ rulings: { ...state.rulings, 'noble-ammo': value } })} />
      {state.rulings['noble-ammo'] === 'loose' && <QuantityField label={t('Número de balas', 'Number of bullets')} min={1} value={state.rulings['noble-ammo-quantity'] ?? ''}
        onChange={(value) => change({ rulings: { ...state.rulings, 'noble-ammo-quantity': value } })} />}
    </div>}
    {gear.restrained && <p className="warning">{t('Contido: a Força é insuficiente para a armadura vestida. A velocidade é 0 e a vulnerabilidade afeta ataques e testes de resistência.', 'Restrained: Might is too low for the worn armor. Speed is 0 and Vulnerable affects attacks and saves.')}</p>}
    <div className="inventory-list text-blocks">{gear.lines.map((line) => {
      const { item } = line
      const bought = state.purchases.find((entry) => itemKey(entry) === line.key)
      const needsSlots = line.carried > 0 && !outsideInventory(item) && needsSlotRuling(item, line.materialValue)
      const worn = [gear.wornArmor?.key, gear.wornClothing?.key, gear.wornBackpack?.key].includes(line.key)
      const equipped = gear.equipped.filter((weapon) => weapon.line.key === line.key)
      return <details key={line.key} id={pendingKeys.has(line.key) ? undefined : `buy-${line.key}`}>
        <summary><strong>{line.quantity} × {displayName(language, item)}{line.metal && ` · ${displayName(language, line.metal)}`}</strong><small>
          {worn ? t('Vestido', 'Worn') : equipped.length || gear.heldFocus?.line.key === line.key ? t('Equipado', 'Equipped') : ''} {line.occupancy ?? '—'} {t('esp.', 'slots')}
        </small></summary>
        <ItemText item={item} metal={line.metal} />
        <p className="quiet">{line.sources.map(({ name, quantity }) => `${english ? startingPacks.find((pack) => pack.name === name)?.original ?? englishSource(name) : name} (${quantity})`).join(' · ')}</p>
        {line.buyEach !== undefined && <p>{t('Total pago', 'Total paid')} · {money(line.paid, english)}</p>}
        {line.materialValue !== undefined && <p>{t('Valor do lote', 'Lot value')} · {money(line.materialValue, english)}</p>}
        {bought && line.buyEach !== undefined && <QuantityField label={t('Quantidade comprada', 'Purchased quantity')} min={0} value={bought.quantity}
          onChange={(amount) => {
            const value = Number(amount)
            if (amount === '' || !Number.isSafeInteger(value) || value < 0) return
            change({ purchases: state.purchases.flatMap((purchase) => purchase !== bought ? [purchase] : value ? [{ ...purchase, quantity: value }] : []) })
          }} />}
        {needsSlots && <QuantityField id={`slots-${line.key}`} label={t('Espaços por unidade · decisão da mesa', 'Slots per unit · GM ruling')}
          min={0} value={state.rulings[`slots-${line.key}`] ?? ''}
          onChange={(value) => change({ rulings: { ...state.rulings, [`slots-${line.key}`]: value } })} />}
        {bought && line.buyEach !== undefined && <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.flatMap((entry) => entry === bought ? entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : [] : [entry]) })}>{t('Remover uma unidade comprada', 'Remove one purchased unit')}</button>}
        {bought && line.buyEach !== undefined && bought.quantity > 1 && <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.filter((entry) => entry !== bought) })}>{t('Remover compra inteira', 'Remove entire purchase')}</button>}
      </details>
    })}
      {pendingPurchases.map((purchase) => {
        const key = itemKey(purchase)
        const item = itemById.get(purchase.id)
        const metal = purchase.metal && metalById.get(purchase.metal)
        const issue = sheet.issues.find(({ field }) => field === `buy-${key}` || field === `metal-${key}`)
        return <details key={`pending-${key}`} id={issue?.field ?? `buy-${key}`}>
          <summary><strong>{purchase.quantity} × {item ? displayName(language, item) : purchase.id}{metal && ` · ${displayName(language, metal)}`}</strong><small>{t('Compra pendente', 'Pending purchase')}</small></summary>
          <p>{t('Confira a decisão da mesa no catálogo de compras ou retire a compra.', 'Check the GM ruling in the shop or remove the purchase.')}</p>
          <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.filter((entry) => entry !== purchase) })}>{t('Remover compra pendente', 'Remove pending purchase')}</button>
        </details>
      })}
    </div>
    <details className="reference"><summary>{t('Regras de inventário e equipamento', 'Inventory and equipment rules')}</summary>
      {(english ? equipmentRulesEn : equipmentRules).map(({ name, description }) => <p key={name}><strong>{name}</strong> · <MechanicalText text={description} /></p>)}
    </details>
    {gear.lines.some(({ item }) => alchemyById.has(item.id)) && <details className="reference">
      <summary>{t('Usar itens alquímicos', 'Using Alchemical Items')}</summary>
      {(english ? englishAlchemyUseRules : alchemyUseRules).map((text) => <p key={text}>{text}</p>)}
    </details>}
    {gear.metalConfirmations.map(({ id, pt, en }) => <p key={id} className="quiet">{t(pt, en)}</p>)}
  </Section>
}

export function EquippedGear({ state, sheet, change, play = false }: SheetProps & { play?: boolean }) {
  const language = useLanguage()
  const t = useT()
  const { gear } = sheet
  const loadout = handLoadout(state, gear)
  const handLabels = { left: t('Mão esquerda', 'Left hand'), right: t('Mão direita', 'Right hand') }
  const wornFields = [
    { key: 'armor', label: t('Armadura vestida', 'Worn armor') },
    { key: 'backpack', label: t('Mochila vestida', 'Worn backpack') },
    { key: 'clothing', label: t('Roupas vestidas', 'Worn clothing') },
  ] as const
  const itemName = ({ item, metal }: Pick<SheetProps['sheet']['gear']['lines'][number], 'item' | 'metal'>) =>
    `${displayName(language, item)}${metal ? ` · ${displayName(language, metal)}` : ''}`
  return <section className="equipped-gear" aria-label={play ? t('Equipado', 'Equipped') : undefined}
    aria-labelledby={play ? undefined : 'equipped-gear-heading'}>
    {!play && <h3 id="equipped-gear-heading">{t('Equipado', 'Equipped')}</h3>}
    {play && <p className="mechanics"><MechanicalText text={t(
      'Trocar armas equipadas exige uma Ação ou abrir mão do Movimento. Vestir ou tirar armadura leva 1 Cena (10 minutos).',
      'Changing equipped weapons takes an Action or skipping your Move. Donning or removing armor takes 1 Scene (10 minutes).',
    )} /></p>}
    <div className="field-grid" id="wielding">
      {handIds.map((hand) => {
        const choices = handChoices(gear, loadout, hand)
        const options = choices.map((choice) => {
          const { id, line, kind, hands } = choice
          const copy = choice.kind === 'weapon' ? choice.copy : undefined
          const name = `${itemName(line)}${copy && line.carried > 1 ? ` (${copy})` : ''}`
          const hint = hands === 2 ? t('Duas mãos', 'Two hands')
            : kind === 'weapon' && line.item.weapon?.grip === 'versatile' ? t('Uma mão', 'One hand') : undefined
          return { id, name, hint }
        })
        return <SelectField key={hand} id={`hand-${hand}`} label={handLabels[hand]} value={loadout[hand]?.id ?? ''}
          options={options} blank={t('Livre', 'Free')} onChange={(id) => change(equipInHand(loadout, hand, choices.find((choice) => choice.id === id)))} />
      })}
    </div>
    <div className="field-grid wearing">{wornFields.map(({ key, label }) => <SelectField key={key} id={key} label={label} value={state[key]} blank={t('Nenhuma', 'None')}
      options={gear.lines.filter(({ item, carried }) => item[key] && carried).map((line) => ({ id: line.key, name: itemName(line) }))}
      onChange={(value) => change({ [key]: value })} />)}</div>
    {gear.castingEquipment && <CastingEquipment sheet={sheet} change={change} />}
  </section>
}

function CastingEquipment({ sheet, change }: Pick<SheetProps, 'sheet' | 'change'>) {
  const language = useLanguage()
  const t = useT()
  const { gear } = sheet
  const daggers = gear.equipped.filter(({ line }) => line.item.id === 'dagger')
  const currentDagger = gear.ritualDagger
  const daggerChoices = currentDagger && !daggers.some(({ line, copy }) => line === currentDagger.line && copy === currentDagger.copy)
    ? [...daggers, currentDagger] : daggers
  const ritualOptions = daggerChoices.map(({ line, copy }) => ({
    id: `${line.key}|${copy}`, item: line.key, copy,
    name: `${displayName(language, line.item)}${line.metal ? ` · ${displayName(language, line.metal)}` : ''}${line.carried > 1 ? ` (${copy})` : ''}`,
  }))
  return <div id="casting-equipment" className="casting-equipment">
    {sheet.countPerk('athame') > 0 && <SelectField id="ritual-dagger" label={t('Adaga designada no ritual', 'Dagger designated in the Ritual')}
      value={currentDagger ? `${currentDagger.line.key}|${currentDagger.copy}` : ''} options={ritualOptions}
      blank={ritualOptions.length ? t('Nenhuma', 'None') : t('Equipe uma adaga', 'Equip a dagger')} disabled={!ritualOptions.length}
      onChange={(id) => {
        const dagger = ritualOptions.find((option) => option.id === id)
        change({ ritualDagger: dagger && { item: dagger.item, copy: dagger.copy } })
      }} />}
    <div id="held-focus"><CastingEquipmentStatus sheet={sheet} /></div>
  </div>
}

function CastingEquipmentStatus({ sheet }: Pick<SheetProps, 'sheet'>) {
  const t = useT()
  const language = useLanguage()
  const { castingEquipment, hands } = sheet.gear
  if (!castingEquipment) return null
  const { ready, focus } = castingEquipment
  return <p role="status" className={ready ? 'quiet' : 'warning'}>
    {hands > 2 ? t('O equipamento em mãos excede o limite de duas mãos.', 'Held equipment exceeds the two-hand limit.')
      : ready ? focus ? <>{t('Foco de conjuração em uso', 'Casting Trinket in use')} · {displayName(language, focus.item)}</>
        : t('As duas mãos estão livres para conjurar.', 'Both hands are free for casting.')
        : t('Para conjurar, libere as duas mãos ou segure um Foco válido.', 'To cast, free both hands or hold a valid Trinket.')}
  </p>
}

export function Combat({ sheet, play = false }: Pick<SheetProps, 'sheet'> & { play?: boolean }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const breathRange = t(`Cone de ${formatDistance(15, false)}`, '15 ft cone')
  const breathCheck = sheet.saves.filter(({ id }) => id === 'endure' || id === 'will').map(({ id, name, difficulty }) =>
    <div key={id}>{t(name, id === 'endure' ? 'Endure' : 'Will')} <strong>{difficulty ?? '—'}</strong></div>)
  const { gear } = sheet
  const attacks = [...gear.attacks].sort((a, b) => Number(a.id === 'unarmed') - Number(b.id === 'unarmed'))
  const badMedicine = sheet.heroClass?.id === 'gunslinger' ? Math.floor((sheet.level + 2) / 4) : 0
  const attackName = (attack: GearAttack) => {
    if (!english) return titleCase(attack.name)
    if (attack.id === 'unarmed') return 'Unarmed'
    const weapon = gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
    if (!weapon) return titleCase(attack.name)
    const { line, copy } = weapon
    return `${displayName(language, line.item)}${line.quantity > 1 ? ` (${copy})` : ''}`
  }
  const properties = language === 'en' ? weaponPropertiesEn : weaponProperties
  const casting = sheet.skillList.find(({ id }) => id === sheet.castingSkill)
  const castTitle = t('Conjurar', 'Cast')
  const castingCheck = casting && <div>{english ? englishSkills[casting.id] : casting.name} <strong>{casting.difficulty ?? '—'}</strong></div>
  return <Section id="combate" title={play ? t('Ataques', 'Attacks') : t('Combate', 'Combat')} lead={`${gear.hands}/2 ${t('mãos', 'hands')} · ${gear.weaponSlots}/3 ${t('espaços', 'slots')}`}>
    {gear.castingEquipment?.ready === false && <CastingEquipmentStatus sheet={sheet} />}
    {play ? <ul className="play-attacks" aria-label={t('Ataques disponíveis', 'Available attacks')}>
      {attacks.map((attack) => <li key={attack.id}>
        <div className="play-attack-profile">
          <h3>{attackName(attack)}</h3>
          <p className="play-attack-damage">{t('Dano', 'Damage')} <strong>{attack.damage}</strong>
            {attack.alternativeDamage && ` · ${attack.alternativeDamage}`}</p>
        </div>
        <div className="play-attack-checks"><AttackChecks attack={attack} compact /></div>
        <div className="play-attack-tags">
          <span>{t('Crítico', 'Critical')} {attack.critic}+</span>
          <span>{attack.rangeFeet === null ? t('Distante, à vista', 'Far, within sight') : formatDistance(attack.rangeFeet, english)}</span>
          {attack.grip && <span>{attack.grip === 'Uma mão' ? t('Uma mão', 'One hand') : t('Duas mãos', 'Two hands')}</span>}
          {attack.properties.map(({ id, active }) => {
            const note = id === 'thrown' ? attack.notes.find(({ id }) => id === 'knife-juggler') : undefined
            return <AttackProperty key={id} name={`${properties[id].name}${active ? '' : ` (${t('inativa', 'inactive')})`}`} hint={<>
              {properties[id].description}
              {note && <p>{t(note.pt, note.en)}</p>}
              {!active && <p>{t('Inativa sem treino.', 'Inactive without training.')}</p>}
            </>} />
          })}
          {attack.notes.filter(({ id }) => id === 'blessed-weapon' || id === 'silver').slice(0, 1).map(({ id, pt, en }) =>
            <AttackProperty key={id} name={t('Prateada', 'Silvered')} hint={t(pt, en)} />)}
        </div>
        {attack.notes.filter(({ id }) => id === 'exalted-damage' || id === 'title-holder')
          .map(({ id, pt, en }) => <p className="play-attack-tags quiet" key={id}>{t(pt, en)}</p>)}
        {badMedicine > 0 && attack.skills.some(({ id }) => id === 'ranged') && <p className="play-attack-tags quiet">
          {t('Crítico de Pontaria', 'Ranged critical')} · +{badMedicine} {t(badMedicine === 1 ? 'dado' : 'dados', badMedicine === 1 ? 'die' : 'dice')}
          {sheet.level >= 6 && ` · ${t('dados explosivos', 'exploding dice')}`}</p>}
        {attack.ammunition && <div className="play-ammunition"><p className="quiet">
          {attack.ammunition.length ? attack.ammunition.map(({ name, quantity, unlimitedTracking }) => {
            const item = gear.lines.find((line) => line.item.name === name)?.item
            const label = item ? displayName(language, item) : name
            return unlimitedTracking ? label : `${quantity} × ${label}`
          }).join(' · ') : t('Sem munição na carga.', 'No carried ammunition.')}
        </p></div>}
      </li>)}
      {sheet.natural && <li>
        <div className="play-attack-profile">
          <h3>{displayName(language, sheet.natural)}</h3>
          <p className="play-attack-damage">{t('Dano', 'Damage')} <strong>2d6!</strong></p>
        </div>
        {sheet.heroClass?.id === 'revelator' && sheet.level >= 10 && <p className="play-attack-tags quiet">
          {t('Exaltar · +1 por dado, ou +2 contra Infernais e Mortos-Vivos.', 'Exalt · +1 per die, or +2 against Hellspawn and Undead.')}</p>}
        <div className="play-attack-checks">{breathCheck}</div>
        <p className="play-attack-tags"><span>{breathRange}</span></p>
      </li>}
      {castingCheck && <li className="play-attack-magic">
        <div className="play-attack-profile"><h3>{castTitle}</h3></div>
        <div className="play-attack-checks play-magic-checks">{castingCheck}</div>
      </li>}
    </ul> : <div className="attack-table-scroll" role="region" aria-label={t('Especificações dos ataques', 'Attack specifications')} tabIndex={0}>
      <table className="attack-table" aria-label={t('Ataques disponíveis', 'Available attacks')}>
        <thead><tr>
          {[t('Ataque', 'Attack'), t('Dano', 'Damage'), t('Crítico', 'Critical'), t('Alcance', 'Range'),
            t('Empunhadura', 'Grip'), t('Teste', 'Check'), t('Propriedades', 'Properties')].map((heading) => <th scope="col" key={heading}>{heading}</th>)}
        </tr></thead>
        <tbody>
          {attacks.map((attack) => <tr key={attack.id}>
            <th scope="row">{attackName(attack)}</th>
            <td>{attack.damage}{attack.alternativeDamage && <small>{attack.alternativeDamage}</small>}</td>
            <td>{attack.critic}+</td>
            <td>{attack.rangeFeet === null ? t('Distante, à vista', 'Far, within sight') : formatDistance(attack.rangeFeet, english)}</td>
            <td>{attack.grip === 'Uma mão' ? t('Uma mão', 'One hand') : t('Duas mãos', 'Two hands')}</td>
            <td><AttackChecks attack={attack} /></td>
            <td>{attack.properties.length ? attack.properties.map(({ id, active }) => <div key={id}>
              {properties[id].name}{!active && <small>{t('Inativa', 'Inactive')}</small>}
            </div>) : '—'}</td>
          </tr>)}
          {sheet.natural && <tr>
            <th scope="row">{displayName(language, sheet.natural)}</th>
            <td>2d6!</td><td>—</td>
            <td>{breathRange}</td><td>—</td>
            <td>{breathCheck}</td><td>—</td>
          </tr>}
          {castingCheck && <tr>
            <th scope="row">{castTitle}</th>
            <td colSpan={4} /><td>{castingCheck}</td><td />
          </tr>}
        </tbody>
      </table>
    </div>}
    {!play && <details className="reference attack-rules">
      <summary>{t('Regras dos ataques', 'Attack rules')}</summary>
      <p><MechanicalText text={t(attackCrit.pt, attackCrit.en)} /></p>
      {attacks.filter((attack) => attack.properties.length || attack.ammunition?.length || attack.notes.length).map((attack) => <div key={attack.id}>
        <h3>{attackName(attack)}</h3>
        {attack.properties.map(({ id, active }) => <p key={id}><strong><MechanicalText text={properties[id].name} /></strong> · {active ? '' : `${t('Inativa sem treino.', 'Inactive without training.')} `}<MechanicalText text={properties[id].description} /></p>)}
        {attack.ammunition?.map(({ name, quantity, unlimitedTracking }) => <p key={name}>{quantity} × {language === 'en' ? gear.lines.find(({ item }) => item.name === name)?.item.original ?? name : name}{unlimitedTracking && ` · ${t('Recipiente cheio', 'Full container')}`}</p>)}
        {attack.notes.map(({ id, pt, en }) => <p className="hint" key={id}><MechanicalText text={t(pt, en)} /></p>)}
      </div>)}
      {sheet.natural && <div>
        <h3>{displayName(language, sheet.natural)}</h3>
        <p><MechanicalText text={traitText(sheet.natural, sheet.draconicElement, english)} /></p>
      </div>}
    </details>}
  </Section>
}

function AttackProperty({ name, hint }: { name: string; hint: ReactNode }) {
  return <HelperText text={hint} toggle>
    <button type="button" className="attack-property">{name}</button>
  </HelperText>
}

function AttackChecks({ attack, compact = false }: { attack: Pick<GearAttack, 'skills' | 'properties'>; compact?: boolean }) {
  const language = useLanguage()
  const t = useT()
  const best = preferredAttackSkill(attack.skills)
  if (!best) return '—'
  const maneuvers = { thrown: t('Arremesso', 'Throw'), grapple: t('Agarrar', 'Grapple'), defense: t('Defesa', 'Defense') }
  const extra = attack.properties.flatMap(({ id, active }) => active && id in maneuvers ? [maneuvers[id as keyof typeof maneuvers]] : [])
  const checkLabel = <>{language === 'en' ? englishSkills[best.id] : best.name} <strong>{best.difficulty ?? '—'}</strong></>
  return <>
    <div>{checkLabel}{compact && best.trained && <small className="attack-training">{t('Treinada', 'Trained')}</small>}</div>
    {!compact && extra.map((name) => <div className="attack-maneuver" key={name}><small>{name}</small>{checkLabel}</div>)}
  </>
}
