import { useState } from 'react'
import { englishAlchemyItems } from '../catalog/magic-en'
import { alchemicalItems, carriedMaterials, craftableAlchemy, formulaMaterialCost, hasMixtureEffect, mixturePotion, primaMateriaLimit } from '../domain/alchemy-play'
import { polymorphPotion } from '../domain/polymorph-potion'
import type { PolymorphChoice } from '../domain/polymorph-potion'
import { PolymorphFields } from './PlayPolymorphPotion'
import type { AlchemyCraft, Mixture, MixtureRolls } from '../domain/alchemy-play'
import type { Character } from '../domain/character'
import { money } from '../domain/choices'
import { alchemyCraftReady, canUseAlchemy, mixturePreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { regenerationNotation } from '../domain/potion-play'
import { studiedCount } from '../domain/study-play'
import { angerDie, utilityPotionByItem } from '../domain/utility-potions'
import { FilterableSelectField, integerOptions, QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

type Props = { sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void }

export function PlayAlchemy(props: Props) {
  return <>
    <Crafting {...props} />
    {props.sheet.level >= 6 && <Mixing {...props} />}
  </>
}

function Crafting({ sheet, state, current, act }: Props) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [method, setMethod] = useState<AlchemyCraft['method']>('catalyze')
  const [item, setItem] = useState('')
  const [tools, setTools] = useState('')
  const [materials, setMaterials] = useState('')
  const [crafted, setCrafted] = useState('')
  const actualMethod = sheet.level >= 10 ? method : 'catalyze'
  const prima = actualMethod === 'prima-materia'
  const options = craftableAlchemy(sheet, actualMethod).map((entry) => ({
    id: entry.id, name: displayName(language, entry), hint: entry.price === null ? undefined : money(entry.price, english),
  })).sort((a, b) => a.name.localeCompare(b.name, language))
  const carriedTools = sheet.gear.lines.some(({ item, carried }) => item.id === 'alchemy-tools' && carried > 0)
  const supply = carriedMaterials(sheet)
  const action: AlchemyCraft = { type: 'craft-alchemical', method: actualMethod, item,
    tools: tools === 'carried' ? 'carried' : 'provided', materials: materials === 'carried' ? 'carried' : 'provided' }
  const ready = !!tools && (prima || !!materials) && alchemyCraftReady(state, sheet, action, current)
  const field = {
    id: 'play-alchemy-item', label: t('Item a fabricar', 'Item to craft'), value: item, options,
    onChange: (id: string) => { setItem(id); setCrafted('') },
  }

  return <details className="reference play-recovery-source">
    <summary>{t('Fabricação alquímica', 'Alchemical crafting')}</summary>
    <div className="play-tracker-body">
      {sheet.level >= 10 && <SelectField id="play-alchemy-method" label={t('Método de fabricação', 'Crafting method')} value={actualMethod}
        options={[
          { id: 'catalyze', name: t('Catalisar · fórmula conhecida', 'Catalyze · known formula') },
          { id: 'prima-materia', name: t('Matéria-prima · dado de Estudo', 'Prima Materia · Studied die') },
        ]} onChange={(id) => {
          if (id === 'catalyze' || id === 'prima-materia') { setMethod(id); setItem(''); setCrafted('') }
        }} />}
      <p className="mechanics"><MechanicalText text={prima ? t(
        `Gaste 1 dado de Estudo e use a ação Usar para fabricar um item alquímico de até ${money(primaMateriaLimit)}. O dado cobre os materiais.`,
        `Spend 1 Studied die and take the Use Action to make an alchemical item worth up to ${money(primaMateriaLimit, true)}. The die covers the materials.`,
      ) : t(
        `Use a ação Usar e ${money(formulaMaterialCost)} de materiais para fabricar um item de uma fórmula conhecida.`,
        `Take the Use Action and spend ${money(formulaMaterialCost, true)} in materials to make an item from a known formula.`,
      )} /></p>
      {options.length > 12 ? <FilterableSelectField {...field} searchLabel={t('Buscar item alquímico', 'Search alchemical items')} />
        : <SelectField {...field} />}
      {item && <>
        <SelectField id="play-alchemy-tools" label={t('Ferramentas de alquimia equipadas', 'Equipped Alchemy Tools')} value={tools}
          options={[
            ...(carriedTools ? [{ id: 'carried', name: t('Da carga', 'From carried gear') }] : []),
            { id: 'provided', name: t('Disponíveis na mesa', 'Provided at the table') },
          ]} onChange={setTools} />
        {!prima && <SelectField id="play-alchemy-materials" label={t('Origem dos materiais', 'Material source')} value={materials}
          options={[
            ...(supply >= formulaMaterialCost ? [{ id: 'carried', name: t(`Da carga · ${money(supply)}`, `Carried · ${money(supply, true)}`) }] : []),
            { id: 'provided', name: t('Fornecidos na mesa', 'Provided at the table') },
          ]} onChange={setMaterials} />}
        {prima && <p className="quiet">{t(`Dados de Estudo disponíveis · ${studiedCount(state.studyDice)}`,
          `Studied dice available · ${studiedCount(state.studyDice)}`)}</p>}
      </>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        act(action)
        const entry = alchemicalItems.get(item)
        if (entry) setCrafted(displayName(language, entry))
        setItem('')
      }}>{t('Registrar fabricação', 'Record crafting')}</button></div>
      {crafted && <p role="status">{t(`Item fabricado e incluído na carga · ${crafted}`, `Item crafted and added to carried gear · ${crafted}`)}</p>}
    </div>
  </details>
}

function Mixing({ sheet, state, current, act }: Props) {
  const t = useT()
  const language = useLanguage()
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [used, setUsed] = useState<{ items: [string, string]; recovery?: ReturnType<typeof mixturePreview> }>()
  const count = studiedCount(state.studyDice)
  const lines = sheet.gear.lines.filter(({ item, carried }) => alchemicalItems.has(item.id) && carried > 0)
  const choices = (exclude = '') => lines.filter(({ key, carried }) => key !== exclude || carried >= 2).map(({ key, item }) => ({
    id: key, name: displayName(language, item),
  })).sort((a, b) => a.name.localeCompare(b.name, language))
  const possible = canUseAlchemy(current) && count > 0 && choices().some(({ id }) => id === first)
    && choices(first).some(({ id }) => id === second)
  const mixtureName = (items: [string, string]) => items.map((id) => displayName(language, alchemicalItems.get(id)!)).join(' + ')
  const manual = used?.items.filter((id) => !used.recovery || !hasMixtureEffect(id))

  return <details className="reference play-recovery-source">
    <summary>{t('Mistura', 'Mix')}{state.alchemy?.mixtures?.length ? ` · ${state.alchemy.mixtures.length}` : ''}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Use a ação Usar e gaste 1 dado de Estudo para combinar dois itens da carga. A mistura aplica os dois efeitos juntos e perde a potência no início do seu próximo turno.',
        'Take the Use Action and spend 1 Studied die to combine two carried items. Both effects occur together, and the mixture goes inert at the start of your next Turn.',
      )} /></p>
      <p className="quiet">{t(`Dados de Estudo disponíveis · ${count}`, `Studied dice available · ${count}`)}</p>
      <SelectField id="play-mix-first" label={t('Primeiro item', 'First item')} value={first}
        options={choices()} onChange={(value) => { setFirst(value); setSecond(''); setUsed(undefined) }} />
      <SelectField id="play-mix-second" label={t('Segundo item', 'Second item')} value={second}
        options={choices(first)} disabled={!first} onChange={setSecond} />
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!possible} onClick={() => {
        act({ type: 'make-mixture', first, second })
        setFirst('')
        setSecond('')
        setUsed(undefined)
      }}>{t('Preparar mistura', 'Prepare mixture')}</button></div>
      {state.alchemy?.mixtures?.map((mixture) => <PendingMixture key={mixture.id} {...{ sheet, state, current, act }}
        mixture={mixture} name={mixtureName(mixture.items)} onUsed={(recovery) => setUsed({ items: mixture.items, recovery })} />)}
      {used && <div role="status">
        {used.recovery && <p>{mixtureResult(used.recovery, language, t, false)}</p>}
        {!!manual?.length && <><strong>{t('Resolva estes efeitos em conjunto', 'Resolve these effects together')}</strong>
        <ul>{manual.map((id, index) => <li key={index}><MechanicalText text={language === 'en'
          ? englishAlchemyItems[id] ?? alchemicalItems.get(id)!.description : alchemicalItems.get(id)!.description} /></li>)}</ul>
        </>}
      </div>}
    </div>
  </details>
}

function mixtureResult(recovery: NonNullable<ReturnType<typeof mixturePreview>>, language: ReturnType<typeof useLanguage>, t: ReturnType<typeof useT>, preview: boolean) {
  const utility = recovery.appliedPotions.length > 0 || recovery.blockedPotions.length > 0
  const label = preview ? utility ? t('Efeitos previstos', 'Expected effects') : t('Recuperação prevista', 'Expected recovery')
    : utility ? t('Efeitos da mistura', 'Mixture effects') : t('Recuperações aplicadas', 'Recoveries applied')
  const potionName = (id: string) => displayName(language, alchemicalItems.get(id)!)
  const results = [
    recovery.healing > 0 && t(`${recovery.healing} PV`, `${recovery.healing} HP`),
    recovery.mana > 0 && `${recovery.mana} Mana`,
    recovery.antitoxin && t('Antitoxina', 'Antitoxin'),
    ...recovery.regeneration.map(regenerationNotation),
    ...recovery.appliedPotions.map(potionName),
    ...recovery.blockedPotions.map((id) => `${potionName(id)} (${id === 'ice-skin' ? t('tamanho incompatível', 'incompatible size') : t('em recarga', 'on cooldown')})`),
  ].filter(Boolean)
  return [label, ...(results.length ? results : [t('Nenhuma recuperação disponível', 'No recovery available')])].join(' · ')
}

function PendingMixture({ sheet, state, current, act, mixture, name, onUsed }: Props & {
  mixture: Mixture; name: string; onUsed: (recovery?: ReturnType<typeof mixturePreview>) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [target, setTarget] = useState('table')
  const [totals, setTotals] = useState<Record<number, string>>({})
  const [dice, setDice] = useState<Record<number, string>>({})
  const [form, setForm] = useState<PolymorphChoice>()
  const canApplyOnSheet = mixture.items.some(hasMixtureEffect)
  const self = target === 'self' && canApplyOnSheet
  const potency = mixture.potency ?? 0
  const roll = (index: number) => {
    const item = mixture.items[index]
    const potion = mixturePotion(item)
    if (utilityPotionByItem(item)?.family === 'anger') return totals[index] ? { total: Number(totals[index]) } : undefined
    if (!potion || potion.family === 'regeneration') return
    const total = totals[index] ? Number(totals[index]) : -1
    return { total, ...(potion.family === 'healing' && potency > 0 && { dice: Number(dice[index] || potion.rank) }) }
  }
  const rolls: MixtureRolls = [roll(0), roll(1)]
  const recovery = self ? mixturePreview(state, sheet, mixture.id, rolls, current, form) : undefined
  return <fieldset className="play-round-effect">
    <legend>{name}</legend>
    {canApplyOnSheet && <SelectField id={`play-mixture-${mixture.id}-target`} label={t('Aplicação da mistura', 'Apply mixture')} value={target}
      options={[
        { id: 'table', name: t('Na mesa', 'At the table') },
        { id: 'self', name: t('Na minha ficha', 'On my sheet') },
      ]} onChange={(value) => { if (value) setTarget(value); setForm(undefined) }} />}
    {self && mixture.items.includes(polymorphPotion) && <PolymorphFields id={`play-mixture-${mixture.id}-form`}
      level={sheet.level} onChange={setForm} disabled={!canUseAlchemy(current)} />}
    {self && mixture.items.map((id, index) => {
      const idPrefix = `play-mixture-${mixture.id}-${index}`
      const save = (value: string) => setTotals((prior) => ({ ...prior, [index]: value }))
      const utility = utilityPotionByItem(id)
      if (utility?.family === 'anger') {
        const sides = angerDie(utility.rank)
        return <SelectField key={idPrefix} id={`${idPrefix}-anger`} label={t(`Duração da Fúria da poção · ${index + 1}`, `Anger potion duration · ${index + 1}`)}
          value={totals[index] ?? ''} blank={t(`Cd${sides} por rodada`, `Cd${sides} each Round`)}
          options={integerOptions(1, sides)} onChange={save} />
      }
      const potion = mixturePotion(id)
      if (!potion || potion.family === 'regeneration') return null
      const rolledLabel = potion.family === 'mana' ? t('Soma dos d6 de Mana', 'Sum of Mana d6 rolls')
        : t('Soma dos d6 de cura', 'Sum of healing d6 rolls')
      const name = `${rolledLabel} · ${index + 1}`
      return potion.family === 'healing' && potency > 0 ? <div className="play-healing-costs" key={idPrefix}>
        <QuantityField id={`${idPrefix}-dice`} label={t(`Dados de cura rolados · ${index + 1}`, `Healing dice rolled · ${index + 1}`)}
          value={dice[index] ?? String(potion.rank)} min={potion.rank} onChange={(value) => setDice((prior) => ({ ...prior, [index]: value }))} />
        <QuantityField id={`${idPrefix}-total`} label={name} value={totals[index] ?? ''} min={potion.rank} onChange={save} />
      </div> : <SelectField key={idPrefix} id={`${idPrefix}-total`} label={name}
        value={totals[index] ?? ''} options={integerOptions(potion.rank, potion.rank * 6)} onChange={save} />
    })}
    {recovery && <p className="quiet">{mixtureResult(recovery, language, t, true)}</p>}
    <div className="play-tracker-buttons"><button className="button" type="button" disabled={!canUseAlchemy(current) || self && !recovery} onClick={() => {
      act({ type: 'use-mixture', id: mixture.id, self: self ? rolls : undefined, polymorph: self ? form : undefined })
      onUsed(recovery)
    }}>{t('Usar mistura', 'Use mixture')}</button></div>
  </fieldset>
}
