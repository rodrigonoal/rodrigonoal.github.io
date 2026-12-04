import { useState } from 'react'
import { classFeatureTitles } from '../catalog/editorial-names'
import { deliveries } from '../catalog/magic'
import type { Character } from '../domain/character'
import { wizardCastPreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { studiedCount } from '../domain/study-play'
import { wizardDeliveryDiscount, wizardSpells } from '../domain/wizard-play'
import type { WizardCast } from '../domain/wizard-play'
import { FilterableSelectField, QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

type Props = { sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void }

const englishDelivery: Record<string, string> = {
  aura: 'Aura', cone: 'Cone', cube: 'Cube', glyph: 'Glyph', imbue: 'Imbue', line: 'Line', remote: 'Remote', sphere: 'Sphere', touch: 'Touch',
}
const quantity = (value: string) => value === '' ? -1 : Number(value)

export function PlayWizard(props: Props) {
  return <>
    <WizardStudy {...props} />
    <WizardCasting {...props} />
  </>
}

function WizardStudy({ sheet, state, current, act }: Props) {
  const t = useT()
  const language = useLanguage()
  const [picked, setPicked] = useState('')
  const known = new Set(sheet.spells.map(({ entry }) => entry.id))
  const options = [...wizardSpells.values()].filter(({ id }) => !known.has(id)).map((spell) => ({
    id: spell.id, name: displayName(language, spell),
  })).sort((a, b) => a.name.localeCompare(b.name, language))
  const studied = studiedCount(state.studyDice)
  const available = studied > 0 && !current.dead && !current.conditions.has('incapacitated')
  const learned = sheet.spells.filter(({ temporary }) => temporary)

  return <details className="reference play-recovery-source">
    <summary>{t(classFeatureTitles['page-master'], 'Page Master')}</summary>
    <div className="play-tracker-body play-healing-form">
      <p className="mechanics"><MechanicalText text={t('Gaste 1 dado de Estudo para aprender um feitiço até o fim da Jornada.',
        'Spend 1 Studied die to learn a Spell until the end of the Shift.')} /></p>
      <p className="quiet">{t(`Dados de Estudo disponíveis · ${studied}`, `Studied dice available · ${studied}`)}</p>
      <FilterableSelectField id="play-wizard-learn" label={t('Feitiço a aprender', 'Spell to learn')} value={picked}
        searchLabel={t('Buscar feitiço', 'Search spells')} options={options} disabled={!available} onChange={setPicked} />
      <div className="play-tracker-buttons"><button className="button" type="button"
        disabled={!available || !options.some(({ id }) => id === picked)} onClick={() => {
          act({ type: 'learn-wizard-spell', spell: picked })
          setPicked('')
        }}>{t('Aprender pela Jornada', 'Learn for the Shift')}</button></div>
      {learned.length > 0 && <p role="status">{t('Até o fim da Jornada', 'Until the end of the Shift')} · {learned.map(({ entry }) =>
        displayName(language, entry)).join(', ')}</p>}
    </div>
  </details>
}

function WizardCasting({ sheet, state, current, act }: Props) {
  const t = useT()
  const language = useLanguage()
  const [spell, setSpell] = useState('')
  const [delivery, setDelivery] = useState('')
  const [phase, setPhase] = useState<'prepare' | 'trigger'>('prepare')
  const [mode, setMode] = useState<NonNullable<WizardCast['mode']>>('effect')
  const [deliveryMana, setDeliveryMana] = useState('0')
  const [damageMana, setDamageMana] = useState('0')
  const [effectMana, setEffectMana] = useState('0')
  const [targets, setTargets] = useState('1')
  const [outcome, setOutcome] = useState('')
  const [extra, setExtra] = useState('')
  const [attuned, setAttuned] = useState(false)
  const [focus, setFocus] = useState(false)
  const [usesAction, setUsesAction] = useState(false)
  const [last, setLast] = useState<{ spell: string; mana: number; extra?: string }>()
  const entry = wizardSpells.get(spell)
  const known = sheet.spells.find(({ entry }) => entry.id === spell)
  const spellOptions = (sheet.level >= 10 ? [...wizardSpells.values()] : sheet.spells.map(({ entry }) => entry))
    .map((entry) => ({ id: entry.id, name: displayName(language, entry) })).sort((a, b) => a.name.localeCompare(b.name, language))
  const chosenDelivery = deliveries.find(({ id }) => id === delivery)
  const delayed = delivery === 'glyph' || delivery === 'imbue'
  const prepared = delayed && phase === 'prepare'
  const isTrigger = delayed && phase === 'trigger'
  const spellMode = entry?.damageBase ? mode : 'effect'
  const enlarging = !!chosenDelivery?.upcast && !!known
  const damage = !!entry?.damageBase && !!known && spellMode !== 'effect' && !prepared
  const effect = !!entry?.upcast && !!known && spellMode !== 'damage' && !prepared
  const baseDelivery = isTrigger ? delivery === 'imbue' ? quantity(targets) : 0 : chosenDelivery?.cost ?? 0
  const upcastDelivery = enlarging ? quantity(deliveryMana) : 0
  const sculpt = wizardDeliveryDiscount(sheet.level)
  const anyDeliveryMana = baseDelivery + Math.max(0, upcastDelivery - sculpt) > 0
  const canAttune = anyDeliveryMana && !state.wizard?.attunedUsed && !!known?.casts.some(({ discount }) => discount)
  const canAdd = sheet.level >= 6 && !prepared && outcome === 'passed' && studiedCount(state.studyDice) > 0
  const extras = sheet.spells.filter(({ entry }) => entry.id !== spell).map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))
  const canFocus = !prepared && outcome === 'passed' && current.canFocus
  const needsAction = canFocus && focus && current.focusNeedsAction
  const action: WizardCast = {
    type: 'wizard-cast', spell, delivery,
    phase: delayed ? phase : undefined, mode: prepared ? undefined : spellMode,
    deliveryMana: upcastDelivery, damageMana: damage ? quantity(damageMana) : 0, effectMana: effect ? quantity(effectMana) : 0,
    targets: delivery === 'imbue' && isTrigger ? quantity(targets) : undefined,
    outcome: prepared || outcome === 'passed' ? 'passed' : 'failed',
    extra: canAdd && extra ? extra : undefined,
    attuned: canAttune && attuned, focus: canFocus && focus, usesAction,
  }
  const ready = (prepared || outcome) && wizardCastPreview(state, sheet, action, current)

  return <details className="reference play-recovery-source">
    <summary>{t('Conjuração do Mago', 'Wizard casting')}</summary>
    <div className="play-tracker-body play-healing-form">
      {last && <p role="status">{t('Conjuração registrada', 'Casting recorded')} · {displayName(language, wizardSpells.get(last.spell)!)} · {last.mana} Mana
        {last.extra && ` · ${t('Efeito adicional', 'Additional effect')} · ${displayName(language, wizardSpells.get(last.extra)!)}`}</p>}
      <FilterableSelectField id="play-wizard-spell" label={t('Feitiço', 'Spell')} value={spell} options={spellOptions}
        searchLabel={t('Buscar feitiço', 'Search spells')} onChange={(value) => {
          setSpell(value); setDelivery(''); setOutcome(''); setExtra(''); setFocus(false)
          setDamageMana('0'); setEffectMana('0'); setDeliveryMana('0'); setMode('effect')
        }} disabled={!current.canCast} />
      {entry && !known && <p className="mechanics">{t('Arquimago · use a entrega e os efeitos básicos do feitiço desconhecido.',
        'Archwizard · use the unknown Spell’s basic Delivery and effects.')}</p>}
      {entry && <SelectField id="play-wizard-delivery" label={t('Forma de Entrega', 'Delivery')} value={delivery}
        options={deliveries.map(({ id, name }) => ({ id, name: language === 'en' ? englishDelivery[id] : name }))}
        onChange={(value) => { setDelivery(value); setDeliveryMana('0'); setPhase('prepare'); setTargets('1'); setAttuned(false) }} />}
      {delayed && <SelectField id="play-wizard-phase" label={t('Etapa', 'Stage')} value={phase}
        options={[
          { id: 'prepare', name: t('Preparar na mesa', 'Prepare at the table') },
          { id: 'trigger', name: t('Acionar preparo', 'Trigger preparation') },
        ]} onChange={(value) => { if (value === 'prepare' || value === 'trigger') setPhase(value) }} />}
      {chosenDelivery && <>
        {delivery === 'imbue' && isTrigger && <QuantityField id="play-wizard-targets" label={t('Alvos atingidos', 'Targets hit')}
          min={1} value={targets} onChange={setTargets} />}
        {enlarging && <QuantityField id="play-wizard-sculpt" label={t('Mana de ampliação da entrega', 'Delivery upcast Mana')}
          min={0} step={delivery === 'cone' ? 2 : 1} value={deliveryMana} onChange={setDeliveryMana} />}
        {enlarging && sculpt > 0 && <p className="quiet">{t(`Esculpir feitiço reduz a ampliação em até ${sculpt} Mana.`,
          `Sculpt Spell reduces Delivery upcasting by up to ${sculpt} Mana.`)}</p>}
        {canAttune && <label className="check-field"><input type="checkbox" checked={attuned} onChange={(e) => setAttuned(e.target.checked)} />
          {t('Afinidade mágica · −1 Mana na entrega', 'Naturally Attuned · −1 Delivery Mana')}</label>}
        {!prepared && entry?.damageBase && <SelectField id="play-wizard-mode" label={t('O que aplicar', 'What to apply')} value={mode}
          options={[
            { id: 'effect', name: t('Efeito', 'Effect') }, { id: 'damage', name: t('Dano', 'Damage') },
            { id: 'both', name: t('Dano e efeito · +1 Mana', 'Damage and effect · +1 Mana') },
          ]} onChange={(value) => { if (value === 'effect' || value === 'damage' || value === 'both') setMode(value) }} />}
        {damage && <QuantityField id="play-wizard-damage" label={t('Mana para dano extra', 'Mana for extra damage')}
          min={0} value={damageMana} onChange={setDamageMana} />}
        {effect && <QuantityField id="play-wizard-effect" label={t('Mana para ampliar o efeito', 'Mana to upcast effect')}
          min={0} value={effectMana} onChange={setEffectMana} />}
        {!prepared && <SelectField id="play-wizard-outcome" label={t('Resultado na mesa', 'Table result')} value={outcome}
          options={[
            { id: 'passed', name: t('Sucesso ou sem teste', 'Success or no check') },
            { id: 'failed', name: t('Falha', 'Failure') },
          ]} onChange={setOutcome} />}
        {canAdd && <SelectField id="play-wizard-extra" label={t('Efeito extracurricular · 1 dado de Estudo', 'Extracurricular effect · 1 Studied die')}
          value={extra} blank={t('Nenhum', 'None')} options={extras} onChange={setExtra} />}
        {canFocus && <label className="check-field"><input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} />
          {t('Manter Concentração', 'Maintain Focus')}</label>}
        {needsAction && <label className="check-field"><input type="checkbox" checked={usesAction} onChange={(e) => setUsesAction(e.target.checked)} />
          {t('Usar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}</label>}
      </>}
      {ready && <p className="quiet">{t(`Custo total · ${ready.total} Mana`, `Total cost · ${ready.total} Mana`)}</p>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        if (!ready) return
        act(action)
        setLast({ spell, mana: ready.total, extra: action.extra })
        setOutcome('')
        setExtra('')
        setAttuned(false)
        setFocus(false)
        setUsesAction(false)
      }}>{prepared ? t('Registrar preparo', 'Record preparation') : t('Registrar conjuração do Mago', 'Record Wizard casting')}</button></div>
    </div>
  </details>
}
