import { useEffect, useId, useState } from 'react'
import { deliveries, spells } from '../catalog/magic'
import { englishDeliveries } from '../catalog/magic-en'
import { perkTitles, spellTitles, traitTitles } from '../catalog/editorial-names'
import type { Character } from '../domain/character'
import { castingOptions, deliveryIds, estimateSpell, spellForCalculator } from '../domain/spell-calculator'
import type { CastingResources, DeliveryId, SpellMode } from '../domain/spell-calculator'
import { QuantityField, SelectField } from './controls'
import { feetPerSquare, formatDistance, formatGridDistance } from './distance'
import { displayName, useLanguage, useT } from './language'
import { ResourceEditor } from './PlayResources'
import { SpellText } from './SpellText'
import { DeliveryDiagram } from './DeliveryDiagram'
import './spell-calculator.css'

type Props = CastingResources & { sheet: Character; onManaChange?: (mana: number) => void }
type Cost = NonNullable<ReturnType<typeof estimateSpell>>['cast']

export function SpellDeliveryCalculator({ sheet, onManaChange, ...resources }: Props) {
  const t = useT()
  const language = useLanguage()
  const [spellId, setSpell] = useState('')
  const [delivery, setDelivery] = useState<DeliveryId>()
  const [showUnknown, setShowUnknown] = useState(false)
  const [editingMana, setEditingMana] = useState(false)
  const canEditMana = onManaChange !== undefined && resources.currentMana != null
  useEffect(() => { if (!canEditMana) setEditingMana(false) }, [canEditMana])
  const archwizard = sheet.heroClass?.id === 'wizard' && sheet.level >= 10
  const selected = spellForCalculator(sheet, spellId)
  const known = sheet.spells.map(({ entry }) => entry)
  if (!known.length && !archwizard) return null

  const knownIds = new Set(known.map(({ id }) => id))
  const options = (showUnknown && archwizard ? spells : known).map((entry) => ({
    id: entry.id,
    name: displayName(language, entry),
    hint: knownIds.has(entry.id) ? undefined : t('Arquimago', 'Archwizard'),
  })).sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))
  const deliveryRules = language === 'en' ? englishDeliveries : deliveries
  const maxMana = resources.maximumMana ?? sheet.mana ?? 0

  return <div className="spell-calculator" id="spell-calculator">
      <div className="spell-calculator-pool">
        <span>{t('Mana disponível', 'Available Mana')} <strong>{resources.currentMana ?? maxMana} / {maxMana}</strong></span>
        {canEditMana && <button type="button" className="spell-mana-edit"
          aria-haspopup="dialog" onClick={() => setEditingMana(true)}>{t('Ajustar Mana', 'Adjust Mana')}</button>}
      </div>
      {archwizard && <label className="check-field">
        <input type="checkbox" checked={showUnknown} onChange={(event) => {
          setShowUnknown(event.target.checked)
          if (!event.target.checked && selected?.archwizard) setSpell('')
        }} />
        {t('Incluir feitiços do Arquimago', 'Include Archwizard spells')}
      </label>}
      <div className="spell-calculator-fields">
        <SelectField id="calculator-spell" label={t('Feitiço', 'Spell')} value={spellId} options={options}
          onChange={(id) => { setSpell(id); setDelivery(undefined) }} />
        <SelectField id="calculator-delivery" label={t('Forma de Entrega', 'Delivery')} value={delivery ?? ''}
          disabled={!selected} options={deliveryRules.map(({ id, name, cost }) => ({ id, name, hint: `${cost} Mana` }))}
          onChange={(id) => setDelivery(deliveryIds.find((entry) => entry === id))} />
      </div>
      {selected && delivery && <DeliveryEstimate key={`${spellId}/${delivery}`} sheet={sheet} spellId={spellId} delivery={delivery} resources={resources} />}
      {selected && delivery && <details className="reference calculator-spell-description">
        <summary>{t('Diagrama da entrega base', 'Base delivery diagram')}</summary>
        <DeliveryDiagram delivery={delivery} />
      </details>}
      {selected && <details className="reference calculator-spell-description">
        <summary>{t('Descrição do feitiço', 'Spell description')}</summary>
        <SpellText entry={selected.entry} />
      </details>}
      {editingMana && onManaChange && resources.currentMana != null && <ResourceEditor title="Mana" initial={resources.currentMana} limit={maxMana}
        onClose={() => setEditingMana(false)} onSave={onManaChange} />}
  </div>
}

type NumberField = 'delivery' | 'width' | 'height' | 'targets' | 'damage' | 'effect' | 'push' | 'relic1' | 'relic2' | 'relic3'
  | 'hp' | 'prepHp' | 'ward'

function DeliveryEstimate({ sheet, spellId, delivery, resources }: {
  sheet: Character; spellId: string; delivery: DeliveryId; resources: CastingResources
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const prefix = useId()
  const [mode, setMode] = useState<SpellMode>('effect')
  const [numbers, setNumbers] = useState<Partial<Record<NumberField, string>>>({})
  const [elvenDiscount, setElvenDiscount] = useState(false)
  const [snareroot, setSnareroot] = useState(false)
  const [arcaneSurge, setArcaneSurge] = useState(false)
  const [quickening, setQuickening] = useState(false)
  const choices = castingOptions(sheet, spellId, delivery, mode)
  const { spell, effect, delayed } = choices
  if (!spell) return null

  const number = (id: NumberField, fallback = 0) => numbers[id] === undefined ? fallback : numbers[id] === '' ? NaN : Number(numbers[id])
  const distance = (feet: number) => formatDistance(feet, english)
  const targets = delivery === 'imbue' ? number('targets', 1) : 1
  const quote = estimateSpell(sheet, {
    spellId, delivery, mode, deliverySteps: choices.deliveryUpcast && number('delivery'),
    lineWidthSteps: choices.deliveryUpcast && delivery === 'line' ? number('width') : undefined,
    lineHeightSteps: choices.deliveryUpcast && delivery === 'line' ? number('height') : undefined,
    imbueTargets: targets,
    damageSteps: choices.damage && !spell.archwizard ? number('damage') : undefined,
    effectSteps: effect === 'linear' || effect === 'push' ? number('effect') : undefined,
    pushDistanceSteps: effect === 'push' ? number('push') : undefined,
    enchantedItems: effect === 'enchant' ? [number('relic1'), number('relic2'), number('relic3')] : undefined,
    elvenDiscount, snareroot, arcaneSurge: targets === 1 && arcaneSurge, quickening,
    hpPayment: choices.isSorcerer ? number('hp') : undefined,
    prepHpPayment: choices.isSorcerer && delivery === 'glyph' ? number('prepHp') : undefined,
    wardReaction: effect === 'ward' ? number('ward') : undefined,
  }, resources)

  const quantity = (id: NumberField, label: string, min = 0) => <QuantityField key={id} id={`${prefix}-${id}`}
    min={min} label={label} value={numbers[id] ?? String(min)} onChange={(value) => setNumbers((current) => ({ ...current, [id]: value }))} />
  const step = choices.deliveryUpcast?.step ?? 0
  const deliveryLabel = {
    aura: t(`Raio · +${distance(step)}`, `Radius · +${distance(step)}`),
    cone: t(`Comprimento · +${distance(step)}`, `Length · +${distance(step)}`),
    cube: t('Cubos adicionais', 'Additional cubes'),
    line: t(`Comprimento · +${distance(step)}`, `Length · +${distance(step)}`),
    remote: t('Alvos adicionais', 'Additional targets'),
    sphere: t(`Raio · +${distance(step)}`, `Radius · +${distance(step)}`),
    touch: '', glyph: '', imbue: '',
  }
  const sizeText = quote?.size === undefined && (delivery !== 'glyph' || !quote) ? undefined : {
    aura: t('Raio', 'Radius'),
    sphere: t('Raio', 'Radius'),
    cone: t('Comprimento', 'Length'),
    cube: t('Cubos', 'Cubes'),
    line: t('Comprimento × largura × altura', 'Length × width × height'),
    remote: t('Alvos', 'Targets'),
    touch: '', glyph: t('Lado', 'Side'), imbue: '',
  }[delivery]
  let sizeValue: string | number | undefined
  if (quote && delivery === 'glyph') sizeValue = formatGridDistance(feetPerSquare, english)
  else if (quote?.size !== undefined) {
    if (delivery === 'cube') sizeValue = t(`${quote.size} · ${distance(feetPerSquare)} de lado`, `${quote.size} · ${distance(feetPerSquare)} per side`)
    else if (delivery === 'remote') sizeValue = quote.size
    else if (delivery === 'line' && quote.width !== undefined && quote.height !== undefined) {
      sizeValue = [quote.size, quote.width, quote.height].map((feet) => formatDistance(feet, english, true)).join(' × ')
    } else sizeValue = formatGridDistance(quote.size, english)
  }
  const stages = [quote?.prep, quote?.cast]
  const warning = stages.some((cost) => cost?.exceedsLimit)
    ? t('Excede o limite por conjuração.', 'Exceeds the casting limit.')
    : stages.some((cost) => cost && (cost.exceedsPool || cost.missingMana > 0)) || (quote?.wardReaction?.missingMana ?? 0) > 0
      ? t('Excede a Mana disponível.', 'Exceeds available Mana.')
      : stages.some((cost) => cost && cost.missingHp > 0)
        ? t('Excede os PV disponíveis.', 'Exceeds available HP.')
        : undefined

  return <div className="spell-calculator-estimate">
    <div className="spell-calculator-fields">
      {spell.entry.damageBase && <SelectField id={`${prefix}-mode`} label={t('Aplicação do feitiço', 'Spell application')} value={mode}
        options={[
          { id: 'effect', name: t('Efeito', 'Effect') },
          { id: 'damage', name: t('Dano', 'Damage') },
          { id: 'both', name: t('Dano e efeito · +1 Mana', 'Damage and effect · +1 Mana') },
        ]} onChange={(value) => {
          if (value === 'effect' || value === 'damage' || value === 'both') setMode(value)
        }} />}
      {choices.deliveryUpcast && quantity('delivery', deliveryLabel[delivery])}
      {choices.deliveryUpcast && delivery === 'line' && <>
        {quantity('width', t(`Largura · +${distance(5)}`, 'Width · +5 ft'))}
        {quantity('height', t(`Altura · +${distance(5)}`, 'Height · +5 ft'))}
      </>}
      {delivery === 'imbue' && quantity('targets', t('Alvos do ataque', 'Attack targets'), 1)}
      {choices.damage && !spell.archwizard && quantity('damage', t('Dados adicionais de dano', 'Additional damage dice'))}
      {effect === 'linear' && quantity('effect', t('Mana para amplificar o efeito', 'Mana to upcast the effect'))}
      {effect === 'push' && <>
        {quantity('effect', t('Mana para ampliar o limite de Espaços, nível ou DV', 'Mana to raise the Slots, Level or HD limit'))}
        {quantity('push', t('Mana para aumentar a distância do empurrão', 'Mana to push farther'))}
      </>}
      {effect === 'enchant' && <>
        {quantity('relic1', t('Itens com Bônus +1 · 3 Mana por item', 'Items with +1 Bonus · 3 Mana per item'))}
        {quantity('relic2', t('Itens com Bônus +2 · 6 Mana por item', 'Items with +2 Bonus · 6 Mana per item'))}
        {quantity('relic3', t('Itens com Bônus +3 · 12 Mana por item', 'Items with +3 Bonus · 12 Mana per item'))}
      </>}
      {choices.isSorcerer && <>
        {delivery === 'glyph' && quantity('prepHp', t('PV no lugar de Mana para o preparo', 'HP in place of Mana for preparation'))}
        {quantity('hp', delayed ? t('PV no lugar de Mana no acionamento', 'HP in place of Mana on triggering')
          : t('PV no lugar de Mana', 'HP in place of Mana'))}
      </>}
      {effect === 'ward' && quantity('ward', t(`Mana na reação de ${spellTitles.ward}`, 'Mana for the Ward reaction'))}
    </div>
    {choices.elven && delivery !== 'touch' && <label className="check-field">
      <input type="checkbox" checked={elvenDiscount} onChange={(event) => setElvenDiscount(event.target.checked)} />
      {t(`${traitTitles['naturally-attuned']} disponível · −1 Mana na Entrega`, 'Naturally Attuned available · −1 Delivery Mana')}
    </label>}
    {choices.snareroot && <label className="check-field">
      <input type="checkbox" checked={snareroot} onChange={(event) => setSnareroot(event.target.checked)} />
      {t(`Usar ${perkTitles['snareroot-trapper']} · Glifo sem custo de Entrega`, 'Use Snareroot trapper · no Glyph Delivery cost')}
    </label>}
    {choices.surge > 0 && <label className="check-field">
      <input type="checkbox" checked={targets === 1 && arcaneSurge} disabled={targets !== 1}
        onChange={(event) => setArcaneSurge(event.target.checked)} />
      {t(`Surto arcano disponível · −${choices.surge} Mana contra um alvo`, `Arcane Surge available · −${choices.surge} Mana against one target`)}
    </label>}
    {choices.quickening !== undefined && <label className="check-field">
      <input type="checkbox" checked={quickening} onChange={(event) => setQuickening(event.target.checked)} />
      {delayed ? t('Conjuração rápida no preparo', 'Quickening on preparation') : t('Conjuração rápida', 'Quickening')}
    </label>}
    <div className="spell-calculator-cost">
      {sizeText && <p className="quiet">{sizeText} · <strong>{sizeValue}</strong></p>}
      {quote?.damageDice && <p className="quiet">{t('Dano', 'Damage')} · <strong>{quote.damageDice.count}d{quote.damageDice.sides}</strong>
        {quote.damageDice.explodesOnOne && t(' · explode no 1', ' · explodes on a 1')}</p>}
      <dl>
        {delayed && <CostEstimate title={t('Preparo', 'Preparation')} quote={quote?.prep} />}
        <CostEstimate title={delayed ? t('Acionamento', 'Triggering') : t('Custo', 'Cost')} quote={quote?.cast} />
        {quote?.wardReaction && <CostEstimate title={t('Reação', 'Reaction')} quote={{ mana: quote.wardReaction.mana, hp: 0 }} />}
      </dl>
      {warning && <p role="alert" className="warning">{warning}</p>}
    </div>
  </div>
}

function CostEstimate({ title, quote }: { title: string; quote?: Pick<Cost, 'mana' | 'hp'> }) {
  const t = useT()
  return <div>
    <dt>{title}</dt>
    <dd role="status">{quote ? `${quote.mana} Mana${quote.hp > 0 ? ` + ${quote.hp} ${t('PV', 'HP')}` : ''}` : '—'}</dd>
  </div>
}
