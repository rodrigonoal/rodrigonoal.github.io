import { useState } from 'react'
import { deliveries } from '../catalog/magic'
import { englishDeliveries, englishSpells } from '../catalog/magic-en'
import { spellById } from '../domain/abilities'
import { damageRollText } from '../domain/attack-dice'
import type { Character } from '../domain/character'
import { paragonDamage, sorceryCastLimit, spellCastPreview, spellCheckProfiles, twinnedSpellFavored, usedAttunement } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { imbuedWeaponLine, isDelayedDelivery, preparationDurationName } from '../domain/prepared-spells'
import type { PreparationDuration } from '../domain/prepared-spells'
import { skills } from '../domain/choices'
import type { Skill } from '../domain/choices'
import { initialEffectManaStep, sleepHitDiceLimit, spellCastCost, spellDeliveryDiscounts } from '../domain/spell-casting'
import type { SpellCast } from '../domain/spell-casting'
import { studiedCount } from '../domain/study-play'
import { FilterableSelectField, integerOptions, QuantityField, SelectField } from './controls'
import { formatDistance } from './distance'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { HarvestFields, initialHarvestDraft, reportedDefeats } from './PlayHarvest'

type Props = { sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void }

const quantity = (value: string) => value === '' ? -1 : Number(value)
const emptyPreparation = { label: '', clearSpace: false, item: '', copy: '1', duration: 'round' as PreparationDuration }
const anotherWeapon = 'another-weapon'

export function PlaySpellCasting({ sheet, state, current, act }: Props) {
  const t = useT()
  const language = useLanguage()
  const [pickedSpell, setSpell] = useState('')
  const [pickedDelivery, setDelivery] = useState('')
  const [draft, setDraft] = useState(emptyPreparation)
  const [preparationId, setPreparationId] = useState<number>()
  const [mode, setMode] = useState<NonNullable<SpellCast['mode']>>('effect')
  const [deliveryMana, setDeliveryMana] = useState('0')
  const [damageMana, setDamageMana] = useState('0')
  const [effectMana, setEffectMana] = useState('0')
  const [lineWidth, setLineWidth] = useState('0')
  const [lineHeight, setLineHeight] = useState('0')
  const [targets, setTargets] = useState('1')
  const [wardCount, setWardCount] = useState('1')
  const [wardSelf, setWardSelf] = useState(false)
  const [wardUnwilling, setWardUnwilling] = useState(false)
  const [sleepHitDice, setSleepHitDice] = useState('')
  const [outcome, setOutcome] = useState('')
  const [unaffected, setUnaffected] = useState(false)
  const [attemptHarm, setAttemptHarm] = useState(false)
  const [critical, setCritical] = useState<SpellCast['critical']>()
  const [criticalSkill, setCriticalSkill] = useState<Skill>()
  const [attackStat, setAttackStat] = useState('')
  const [extra, setExtra] = useState('')
  const [attuned, setAttuned] = useState(false)
  const [focus, setFocus] = useState(false)
  const [usesAction, setUsesAction] = useState(false)
  const [tap, setTap] = useState('0')
  const [quicken, setQuicken] = useState(false)
  const [empower, setEmpower] = useState(false)
  const [paragon, setParagon] = useState(false)
  const [harvest, setHarvest] = useState(false)
  const [harvestDraft, setHarvestDraft] = useState(initialHarvestDraft)
  const [bonus, setBonus] = useState<string>()
  const [last, setLast] = useState<{ spell: string; mana: number; refund: number; hp: number; prepared: boolean; extra?: string;
    sleep?: NonNullable<ReturnType<typeof spellCastPreview>>['sleep']; focus?: boolean }>()
  const wizard = sheet.heroClass?.id === 'wizard'
  const sorcerer = sheet.heroClass?.id === 'sorcerer'
  const revelator = sheet.heroClass?.id === 'revelator'
  const archwizard = wizard && sheet.level >= 10
  const preparations = current.preparations
  const preparation = preparations.find(({ id }) => id === preparationId)
  if (!archwizard && !sheet.spells.length && !preparations.length) return null
  const spell = preparation?.spell ?? pickedSpell
  const delivery = preparation?.delivery ?? pickedDelivery
  const known = sheet.spells.find(({ entry }) => entry.id === spell)
  const entry = known?.entry ?? (archwizard || preparation ? spellById.get(spell) : undefined)
  const spellOptions = (archwizard ? [...spellById.values()] : sheet.spells.map(({ entry }) => entry))
    .map((entry) => ({ id: entry.id, name: displayName(language, entry) })).sort((a, b) => a.name.localeCompare(b.name, language))
  const chosenDelivery = deliveries.find(({ id }) => id === delivery)
  const deliveryReference = language === 'en' ? englishDeliveries.find(({ id }) => id === delivery) : chosenDelivery
  const delayed = isDelayedDelivery(delivery)
  const prepared = delayed && !preparation
  const weapons = prepared && delivery === 'imbue' ? sheet.gear.lines.filter(({ item, quantity }) => item.weapon && quantity > 0) : []
  const selectedWeapon = draft.item || (weapons.length === 1 ? weapons[0].key : '')
  const weapon = weapons.find(({ key }) => key === selectedWeapon)
  const needsPreparationLabel = delivery === 'glyph' || !weapons.length || selectedWeapon === anotherWeapon
  const nimbus = revelator && !!weapon && !preparations.some(({ duration }) => duration === 'nimbus')
  const snareroot = delivery === 'glyph' && spell === 'sprout' && sheet.countPerk('snareroot-trapper') > 0
    && !preparations.some(({ duration }) => duration === 'snareroot')
  const preparationDuration = draft.duration === 'nimbus' && !nimbus || draft.duration === 'snareroot' && !snareroot ? 'round' : draft.duration
  const preparingFocus = prepared && preparationDuration === 'focus'
  const usingAttackCheck = preparation?.delivery === 'imbue'
  const canUpcast = !!known || !!preparation && !preparation.basic
  const spellMode = entry?.damageBase ? mode : 'effect'
  const enlarging = !!chosenDelivery?.upcast && canUpcast
  const damage = !!entry?.damageBase && canUpcast && spellMode !== 'effect' && !prepared
  const damageDice = 1 + (damage ? quantity(damageMana) : 0)
  const reducedSpellDamage = current.attackDice.smaller && !prepared && spellMode !== 'effect'
    && Number.isSafeInteger(damageDice) && damageDice > 0
    ? damageRollText({ base: 6, die: true, count: damageDice }, { smaller: true }) : undefined
  const effectStep = initialEffectManaStep(spell)
  const effect = effectStep > 0 && canUpcast && spellMode !== 'damage' && !prepared
  const line = enlarging && delivery === 'line'
  const passed = outcome === 'passed' || outcome === 'critical'
  const hasRefund = sheet.countPerk('quality-assurance') > 0
  const noAffectedTargets = !prepared && passed && unaffected && (hasRefund || spell === 'sleep')
  const succeeded = passed && !noAffectedTargets
  const twinned = !prepared && twinnedSpellFavored(state, sheet, spell)
  const canAdd = wizard && sheet.level >= 6 && !prepared && succeeded && studiedCount(state.studyDice) > 0
  const extras = sheet.spells.filter(({ entry }) => entry.id !== spell).map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))
  const profiles = spellCheckProfiles(sheet, spell, preparation)
  const criticalOptions = [
    { id: 'luck', name: t('Ganhar 1 Sorte', 'Gain 1 Luck') },
    ...(spellMode !== 'effect' || usingAttackCheck ? [{ id: 'damage', name: t('Somar atributo ao dano', 'Add Stat to damage') }] : []),
    ...(entry?.critical ? [{ id: 'spell', name: t('Usar o crítico do feitiço', 'Use the spell’s critical effect') }] : []),
  ]
  const benefit = !prepared && outcome === 'critical' && criticalOptions.some(({ id }) => id === critical) ? critical : undefined
  const profile = benefit === 'damage' && !usingAttackCheck && (profiles.length === 1 ? profiles[0] : profiles.find(({ id }) => id === criticalSkill))
  const criticalDamage = profile ? sheet.attributes[skills[profile.id].stat] : usingAttackCheck && benefit === 'damage' && attackStat ? Number(attackStat) : undefined
  const includedExtra = canAdd && extra ? extra : undefined
  const appliesSleep = !prepared && succeeded && (spell === 'sleep' || includedExtra === 'sleep')
  const sleepLimit = !prepared && (spell === 'sleep' || includedExtra === 'sleep')
    ? sleepHitDiceLimit(sheet.level, spell === 'sleep' && effect ? quantity(effectMana) : 0) : undefined
  const sleepingTotal = quantity(sleepHitDice)
  const overSleepLimit = appliesSleep && sleepLimit !== undefined && sleepingTotal > sleepLimit
  const canFocus = !prepared && succeeded && current.canFocus && !(overSleepLimit && spell === 'sleep' && !includedExtra)
  const needsAction = (preparingFocus || canFocus && focus) && current.focusNeedsAction
  const appliesWard = !prepared && succeeded && (spell === 'ward' || includedExtra === 'ward')
  const canWardUnwilling = !wardSelf || quantity(wardCount) > 1
  const paragonDie = preparation && succeeded ? paragonDamage(state, sheet, preparation.id, current) : undefined
  const canHarvest = !prepared && succeeded && sheet.countPerk('grim-harvest') > 0
    && current.hp !== null && current.hp !== current.maxHp
  const configuration: SpellCast = {
    type: 'cast-spell', spell, delivery,
    phase: preparation ? 'trigger' : delayed ? 'prepare' : undefined, mode: prepared ? undefined : spellMode,
    preparation: preparation ? { id: preparation.id } : prepared ? {
      label: needsPreparationLabel ? draft.label : undefined, clearSpace: draft.clearSpace, duration: preparationDuration,
      weapon: weapon && { item: weapon.key, copy: quantity(draft.copy) },
    } : undefined,
    deliveryMana: enlarging ? quantity(deliveryMana) : 0, damageMana: damage ? quantity(damageMana) : 0,
    effectMana: effect ? quantity(effectMana) : 0, lineWidth: line ? quantity(lineWidth) : 0, lineHeight: line ? quantity(lineHeight) : 0,
    targets: delivery === 'imbue' && preparation ? quantity(targets) : undefined,
    outcome: prepared || outcome === 'passed' ? 'passed' : outcome === 'critical' ? 'critical' : 'failed',
    unaffected: noAffectedTargets ? true : undefined,
    critical: benefit, criticalSkill: profile ? profile.id : undefined,
    criticalAttackStat: usingAttackCheck && benefit === 'damage' && attackStat ? Number(attackStat) : undefined,
    extra: includedExtra,
    ward: appliesWard ? { count: quantity(wardCount), self: wardSelf, unwilling: canWardUnwilling && wardUnwilling } : undefined,
    focus: canFocus && focus, usesAction,
    paragon: paragonDie && paragon ? true : undefined,
    harvest: canHarvest && harvest ? reportedDefeats(harvestDraft) : undefined,
    sleepHitDice: appliesSleep ? sleepingTotal : undefined,
  }
  const pricing = { canUpcast, ...spellDeliveryDiscounts(sheet, configuration) }
  const forPrice = { ...configuration, outcome: 'passed' as const, unaffected: undefined, critical: undefined, criticalSkill: undefined, criticalAttackStat: undefined }
  const beforeDiscount = spellCastCost(forPrice, pricing)
  const canAttune = !!beforeDiscount?.deliveryCost && !usedAttunement(state) && !!known?.casts.some(({ discount }) => discount)
  const action = { ...configuration, attuned: canAttune && attuned,
    attemptHarm: attemptHarm && current.invisibleByPotion && !prepared ? true as const : undefined,
    sorcery: sorcerer ? { hp: quantity(tap), quicken, empower } : undefined }
  const price = spellCastCost({ ...forPrice, attuned: action.attuned }, { ...pricing, attunedEligible: canAttune })
  const ready = (prepared || outcome) && spellCastPreview(state, sheet, action, current)
  const limit = sorcerer ? sorceryCastLimit({ ...current, canCast: preparation ? current.canFocus && !current.gaseous : current.canCast }, quicken) : current.castMax
  const wardFocusMana = appliesWard && canFocus && focus ? Math.max(0, quantity(wardCount)) : 0
  const shortOnMana = price && price.total - (sorcerer ? Math.max(0, quantity(tap)) : 0) + wardFocusMana > (current.mana ?? 0)
  const freesFocus = current.focuses.some(({ id }) => id === spell) || preparation?.delivery === 'glyph' && preparation.duration === 'focus'
  const lacksCapacity = (preparingFocus || canFocus && focus) && current.focusLimit > 1 && current.focusUsed >= current.focusLimit
    && (preparingFocus || !freesFocus)
  const spellField = {
    id: 'play-cast-spell', label: t('Feitiço', 'Spell'), value: spell, options: spellOptions, disabled: !current.canCast,
    onChange: (value: string) => {
      setSpell(value)
      setDraft(emptyPreparation)
      setDelivery('')
      setOutcome('')
      setUnaffected(false)
      setAttemptHarm(false)
      setExtra('')
      setFocus(false)
      setUsesAction(false)
      setHarvest(false)
      setHarvestDraft(initialHarvestDraft)
      setAttuned(false)
      setDamageMana('0')
      setEffectMana('0')
      setDeliveryMana('0')
      setMode('effect')
      setWardCount('1')
      setWardSelf(false)
      setWardUnwilling(false)
      setSleepHitDice('')
    },
  }
  const nameOf = (id: string) => displayName(language, spellById.get(id)!)
  const prepName = ({ weapon, label }: typeof preparations[number]) => {
    const line = weapon && imbuedWeaponLine(sheet, weapon)
    return line && language === 'en' ? `${line.item.original}${line.quantity > 1 ? ` (${weapon.copy})` : ''}` : label
  }
  const durationName = (duration: PreparationDuration) => preparationDurationName(duration, language === 'en')

  return <details className="reference play-tracker-panel play-spell-casting">
    <summary>{wizard ? t('Conjuração do Mago', 'Wizard casting') : t('Conjurar feitiço', 'Cast a spell')}</summary>
    <div className="play-tracker-body play-healing-form">
      {last && <p role="status">{last.prepared ? t('Preparo registrado', 'Preparation recorded') : t('Conjuração registrada', 'Casting recorded')}
        {' · '}{displayName(language, spellById.get(last.spell)!)} · {last.mana} Mana{last.hp > 0 && ` + ${last.hp} ${t('PV', 'HP')}`}
        {last.refund > 0 && ` · ${last.refund} Mana ${t('recuperada', 'recovered')}`}
        {last.extra && ` · ${t('Efeito adicional', 'Additional effect')} · ${displayName(language, spellById.get(last.extra)!)}`}</p>}
      {last?.sleep && <p className="mechanics" role="status"><MechanicalText text={last.sleep.affected
        ? last.focus ? t('Sono · alvos Inconscientes enquanto durar a Concentração. Dano ou um sacudão os acorda. Com alvos involuntários, gaste 1 Mana e passe no teste de Conjuração a cada rodada.',
          'Sleep · targets are Unconscious while Focus lasts. Damage or being shaken wakes them. With unwilling targets, spend 1 Mana and pass a Cast Check each Round.')
          : t('Sono · alvos Inconscientes até o fim da rodada. Dano ou um sacudão os acorda.',
            'Sleep · targets are Unconscious until the end of the Round. Damage or being shaken wakes them.')
        : t('Sono · o total de Dados de Vida excedeu o limite.', 'Sleep · total Hit Dice exceeded the limit.')} /></p>}
      {bonus && <p className="mechanics" role="status"><strong className="mechanic-key">{t('Aura exemplar', 'Paragon’s Aura')}</strong>
        {' · '}{t(`Dado extra de dano · ${bonus}`, `Extra damage die · ${bonus}`)}</p>}
      {state.turnCasts && <div className="play-tracker-buttons"><button className="text-button" type="button" onClick={() => act({ type: 'end-combat-turn' })}>
        {t('Encerrar turno de conjuração', 'End casting Turn')}</button></div>}
      {preparations.length > 0 && <ul className="play-status-list" aria-label={t('Preparos de feitiço', 'Spell preparations')}>
        {preparations.map((entry) => {
          const { id, delivery, spell, duration } = entry
          const label = prepName(entry)
          const extraDie = paragonDamage(state, sheet, id, current)
          return <li key={id}>
          <strong>{label}</strong>
          <p>{delivery === 'glyph' ? t('Glifo', 'Glyph') : t('Imbuir', 'Imbue')} · {nameOf(spell)}
            {duration && ` · ${durationName(duration)}`}</p>
          <div className="play-tracker-buttons">
            <button type="button" className="text-button" aria-label={t(`Acionar preparo · ${label}`, `Trigger preparation · ${label}`)}
              disabled={!current.canFocus || current.gaseous || preparation?.id === id} onClick={() => {
                setPreparationId(id)
                setParagon(false)
                setHarvest(false)
                setHarvestDraft(initialHarvestDraft)
                setOutcome('')
                setUnaffected(false)
                setAttemptHarm(false)
                setAttuned(false)
                setMode('effect')
                setDamageMana('0')
                setEffectMana('0')
                setTargets('1')
                setFocus(false)
                setExtra('')
                setWardCount('1')
                setWardSelf(false)
                setWardUnwilling(false)
                setSleepHitDice('')
              }}>{t('Acionar', 'Trigger')}</button>
            <button type="button" className="text-button" aria-label={t(`Remover preparo · ${label}`, `Remove preparation · ${label}`)}
              onClick={() => {
                if (preparationId === id) setPreparationId(undefined)
                act({ type: 'remove-preparation', id })
              }}>{t('Remover', 'Remove')}</button>
            {extraDie && <button type="button" className="text-button" onClick={() => {
              act({ type: 'paragon-hit', id })
              setBonus(extraDie)
            }}>{t('Registrar dano a inimigo na Aura', 'Record damage to an enemy in your Aura')}</button>}
          </div>
        </li>})}
      </ul>}
      {preparation ? <div className="play-tracker-buttons">
        <strong>{t('Acionando', 'Triggering')} · {prepName(preparation)} · {nameOf(spell)}</strong>
        <button type="button" className="text-button" onClick={() => { setPreparationId(undefined); setAttemptHarm(false) }}>{t('Cancelar acionamento', 'Cancel trigger')}</button>
      </div> : <>
        {!current.canCast && <p className="quiet">{current.gaseous
          ? t('Conjuração indisponível em Forma Gasosa.', 'Casting is unavailable in Gaseous Form.')
          : t('Confira as condições e o foco empunhado para conjurar.', 'Check your statuses and held Trinket before casting.')}</p>}
        {spellOptions.length > 10 ? <FilterableSelectField {...spellField} searchLabel={t('Buscar feitiço', 'Search spells')} />
          : <SelectField {...spellField} />}
      </>}
      {usingAttackCheck ? <p className="quiet">{t('Use o teste de ataque da arma.', 'Use the weapon’s Attack Check.')}</p>
        : profiles.length ? <p className="quiet">{t('Teste de conjuração', 'Cast Check')} · {profiles.map(({ id, name, difficulty }) =>
        `${language === 'en' ? englishSkills[id] : name} ${difficulty ?? '—'}`).join(' · ')}
        {sorcerer && sheet.level >= 4 && ` · ${t('Crítico', 'Critical')} ${20 - Math.floor(sheet.level / 4)}+`}</p> : null}
      {archwizard && entry && !canUpcast && <p className="mechanics">{t('Arquimago · use a entrega e os efeitos básicos do feitiço desconhecido.',
        'Archwizard · use the unknown Spell’s basic Delivery and effects.')}</p>}
      {entry && !preparation && <SelectField id="play-cast-delivery" label={t('Forma de Entrega', 'Delivery')} value={delivery}
        options={language === 'en' ? englishDeliveries : deliveries}
        onChange={(value) => {
          setDelivery(value)
          setOutcome('')
          setUnaffected(false)
          setAttemptHarm(false)
          setDeliveryMana('0')
          setLineWidth('0')
          setLineHeight('0')
          setDraft(emptyPreparation)
          setTargets('1')
          setAttuned(false)
          setUsesAction(false)
        }} />}
      {deliveryReference && <p className="mechanics"><MechanicalText text={deliveryReference.description} />
        {enlarging && deliveryReference.upcast && <> <MechanicalText text={deliveryReference.upcast} /></>}</p>}
      {prepared && <>
        {weapons.length > 0 && <SelectField id="play-preparation-weapon" label={t('Arma a imbuir', 'Weapon to imbue')} value={selectedWeapon}
          options={[...weapons.map(({ key, item }) => ({ id: key, name: displayName(language, item) })),
            { id: anotherWeapon, name: t('Outra arma', 'Another weapon') }]}
          onChange={(item) => setDraft({ ...draft, item, copy: '1', duration: draft.duration === 'nimbus' && item === anotherWeapon ? 'round' : draft.duration })} />}
        {weapon && weapon.quantity > 1 && (weapon.quantity <= 12
          ? <SelectField id="play-preparation-copy" label={t('Cópia da arma', 'Weapon copy')} value={draft.copy}
            options={integerOptions(1, weapon.quantity)} onChange={(copy) => setDraft({ ...draft, copy })} />
          : <QuantityField id="play-preparation-copy" label={t('Cópia da arma', 'Weapon copy')}
            value={draft.copy} min={1} max={weapon.quantity} onChange={(copy) => setDraft({ ...draft, copy })} />)}
        {needsPreparationLabel && <label className="field" htmlFor="play-cast-preparation">
          <span>{delivery === 'glyph' ? t('Local do Glifo', 'Glyph location') : t('Arma imbuída', 'Imbued weapon')}</span>
          <input id="play-cast-preparation" type="text" maxLength={120} value={draft.label}
            onChange={(event) => setDraft({ ...draft, label: event.target.value })} />
        </label>}
        {delivery === 'glyph' && <label className="check-field"><input type="checkbox" checked={draft.clearSpace}
          onChange={(event) => setDraft({ ...draft, clearSpace: event.target.checked })} />
          {t('A mesa confirmou que o local está livre de outro Glifo Imediato.', 'The table confirmed there is no other Glyph within Close.')}</label>}
        <SelectField id="play-preparation-duration" label={t('Duração do preparo', 'Preparation duration')} value={preparationDuration}
          options={(['round', 'focus', ...(nimbus ? ['nimbus'] as const : []), ...(snareroot ? ['snareroot'] as const : [])] as const)
            .map((id) => ({ id, name: durationName(id) }))}
          onChange={(value) => {
            if (value === 'round' || value === 'focus' || value === 'nimbus' || value === 'snareroot') setDraft({ ...draft, duration: value })
          }} />
      </>}
      {chosenDelivery && <>
        {delivery === 'imbue' && preparation && <QuantityField id="play-cast-targets" label={t('Alvos do ataque', 'Attack targets')}
          min={1} value={targets} onChange={setTargets} />}
        {enlarging && <QuantityField id="play-cast-upcast" label={line ? t('Mana para alongar a linha', 'Mana to lengthen the line') : t('Mana de ampliação da entrega', 'Delivery upcast Mana')}
          min={0} step={delivery === 'cone' ? 2 : 1} value={deliveryMana} onChange={setDeliveryMana} />}
        {line && <>
          <QuantityField id="play-cast-line-width" label={t(`Acréscimos de ${formatDistance(5, false)} na largura`, '5-foot increases in width')}
            min={0} value={lineWidth} onChange={setLineWidth} />
          <QuantityField id="play-cast-line-height" label={t(`Acréscimos de ${formatDistance(5, false)} na altura`, '5-foot increases in height')}
            min={0} value={lineHeight} onChange={setLineHeight} />
        </>}
        {enlarging && pricing.deliveryDiscount > 0 && <p className="quiet">{t(`Esculpir feitiço reduz a ampliação em até ${pricing.deliveryDiscount} Mana.`,
          `Sculpt Spell reduces Delivery upcasting by up to ${pricing.deliveryDiscount} Mana.`)}</p>}
        {pricing.auraDiscount > 0 && <p className="mechanics"><strong className="mechanic-key">
          {t('Desconto na entrega Aura', 'Aura Delivery discount')} · −{pricing.auraDiscount} Mana</strong></p>}
        {canAttune && <label className="check-field"><input type="checkbox" checked={attuned} onChange={(e) => setAttuned(e.target.checked)} />
          {t('Afinidade mágica · −1 Mana na entrega', 'Naturally Attuned · −1 Delivery Mana')}</label>}
        {!prepared && entry?.damageBase && <SelectField id="play-cast-mode" label={t('O que aplicar', 'What to apply')} value={mode}
          options={[
            { id: 'effect', name: t('Efeito', 'Effect') }, { id: 'damage', name: t('Dano', 'Damage') },
            { id: 'both', name: t('Dano e efeito · +1 Mana', 'Damage and effect · +1 Mana') },
          ]} onChange={(value) => { if (value === 'effect' || value === 'damage' || value === 'both') setMode(value) }} />}
        {!prepared && spellMode !== 'effect' && revelator && sheet.level >= 10 && <p className="mechanics"><MechanicalText text={t(
          'Exaltar · +1 por dado de dano, ou +2 contra Infernais e Mortos-Vivos.',
          'Exalt · +1 per damage die, or +2 against Hellspawn and Undead.',
        )} /></p>}
        {damage && <QuantityField id="play-cast-damage" label={t('Mana para dano extra', 'Mana for extra damage')}
          min={0} value={damageMana} onChange={setDamageMana} />}
        {reducedSpellDamage && <p className="mechanics">{t('Dano direto com Diminuição', 'Direct damage with Diminution')} · <strong>{reducedSpellDamage}</strong></p>}
        {effect && entry && <>
          <p className="mechanics"><MechanicalText text={(language === 'en' ? englishSpells[entry.id]?.upcast : entry.upcast) ?? ''} /></p>
          <QuantityField id="play-cast-effect" label={t('Mana para ampliar o efeito', 'Mana to upcast effect')}
            min={0} step={effectStep} value={effectMana} onChange={setEffectMana} />
        </>}
        {sleepLimit !== undefined && <p className="mechanics" aria-live="polite">
          <strong className="mechanic-key">{t('Sono · Dados de Vida máximos dos alvos', 'Sleep · maximum combined target Hit Dice')} · {sleepLimit}</strong>
        </p>}
        {sorcerer && <>
          {current.fastCastMax !== null && <label className="check-field"><input type="checkbox" checked={quicken} onChange={(e) => setQuicken(e.target.checked)} />
            {t('Conjuração rápida · abrir mão do movimento', 'Quickening · skip Move')}</label>}
          {sheet.level >= 10 && <label className="check-field"><input type="checkbox" checked={empower} onChange={(e) => setEmpower(e.target.checked)} />
            {t('Ativar Poder avassalador · +1 Fadiga', 'Activate Overpowered · +1 Fatigue')}</label>}
          <QuantityField id="play-cast-tap" label={t('PV a gastar como Mana', 'HP to spend as Mana')} min={0}
            max={Math.min(current.hp ?? 0, price?.total ?? 0)} value={tap} onChange={setTap} />
          {(quantity(tap) > 0 && current.hp === quantity(tap) || empower && state.fatigue === 4) && <p className="warning" role="status">{t(
            'Esta conjuração deixa o personagem a 0 PV.', 'This casting drops your character to 0 HP.',
          )}</p>}
        </>}
        {price && <p className="mechanics" aria-live="polite"><strong className="mechanic-key">
          {t(`Custo total · ${price.total} Mana`, `Total cost · ${price.total} Mana`)}</strong>
          {sorcerer && quantity(tap) > 0 && quantity(tap) <= price.total &&
            ` (${price.total - quantity(tap)} Mana + ${quantity(tap)} ${t('PV', 'HP')})`}</p>}
        <p className="quiet">{quicken && limit === null
          ? t('Conjuração rápida exige movimento disponível.', 'Quickening requires available movement.')
          : t(`Limite desta conjuração · ${limit ?? 0}`, `Cast limit · ${limit ?? 0}`)}</p>
        {shortOnMana && <p className="warning">{t('Mana disponível insuficiente para este custo.', 'There is not enough Mana available to cover this cost.')}</p>}
        {twinned && <p className="mechanics" role="status"><MechanicalText text={t(
          'Feitiço gêmeo · Vantagem se esta conjuração exigir um teste.',
          'Twinned Spell · Favor if this casting calls for a Check.',
        )} /></p>}
        {!prepared && <SelectField id="play-cast-outcome" label={t('Resultado na mesa', 'Table result')} value={outcome}
          options={[
            { id: 'passed', name: t('Sucesso ou sem teste', 'Success or no check') },
            { id: 'failed', name: t('Falha', 'Failure') },
            { id: 'critical', name: t('Crítico', 'Critical') },
          ]} onChange={(value) => {
            setOutcome(value)
            setUnaffected(false)
            setCritical(undefined)
            setCriticalSkill(undefined)
            setAttackStat('')
          }} />}
        {!prepared && passed && (hasRefund || spell === 'sleep') && <label className="check-field"><input type="checkbox" checked={unaffected}
          onChange={(event) => setUnaffected(event.target.checked)} />
          {t('Nenhum alvo foi afetado', 'No targets were affected')}</label>}
        {paragonDie && <label className="check-field"><input type="checkbox" checked={paragon} onChange={(event) => setParagon(event.target.checked)} />
          {t(`Primeiro dano a inimigo na Aura · dado extra ${paragonDie}`, `First damage to an enemy in your Aura · extra die ${paragonDie}`)}</label>}
        {canHarvest && <label className="check-field"><input type="checkbox" checked={harvest} onChange={(event) => setHarvest(event.target.checked)} />
          {t('Registrar abates com Colheita sombria', 'Record kills with Grim Harvest')}</label>}
        {canHarvest && harvest && <HarvestFields draft={harvestDraft} missingHp={(current.maxHp ?? 0) - (current.hp ?? 0)} onChange={setHarvestDraft} />}
        {!!ready && ready.refund > 0 && <p className="mechanics" aria-live="polite"><strong className="mechanic-key">
          {t('Recuperação de Mana', 'Quality Assurance')} · +{ready.refund} Mana</strong></p>}
        {!prepared && outcome === 'critical' && <SelectField id="play-cast-critical" label={t('Benefício do crítico', 'Critical benefit')}
          value={benefit ?? ''} options={criticalOptions} onChange={(value) => {
            if (value === 'luck' || value === 'damage' || value === 'spell') setCritical(value)
          }} />}
        {benefit === 'damage' && usingAttackCheck && <SelectField id="play-cast-critical-attack-stat" label={t('Atributo usado no ataque', 'Stat used for the attack')}
          value={attackStat} options={integerOptions(2, 7)} onChange={setAttackStat} />}
        {benefit === 'damage' && !usingAttackCheck && profiles.length > 1 && <SelectField id="play-cast-critical-skill" label={t('Perícia usada', 'Skill used')}
          value={criticalSkill ?? ''} options={profiles.map(({ id, name }) => ({ id, name: language === 'en' ? englishSkills[id] : name }))}
          onChange={(value) => setCriticalSkill(profiles.find(({ id }) => id === value)?.id)} />}
        {criticalDamage !== undefined && <p className="quiet">{t('Dano do crítico', 'Critical damage')} · +{criticalDamage}</p>}
        {benefit === 'spell' && entry && <p className="mechanics"><MechanicalText text={(language === 'en' ? englishSpells[entry.id]?.critical : entry.critical) ?? ''} /></p>}
        {canAdd && <SelectField id="play-wizard-extra" label={t('Efeito extracurricular · 1 dado de Estudo', 'Extracurricular effect · 1 Studied die')}
          value={extra} blank={t('Nenhum', 'None')} options={extras} onChange={setExtra} />}
        {appliesSleep && <QuantityField id="play-sleep-hd" label={t('Dados de Vida somados dos alvos', 'Combined target Hit Dice')}
          value={sleepHitDice} min={1} onChange={setSleepHitDice} />}
        {overSleepLimit && <p className="warning">{t('Sono falha quando a soma dos Dados de Vida excede o limite.',
          'Sleep fails when the combined Hit Dice exceed the limit.')}</p>}
        {appliesWard && <fieldset className="play-round-effect">
          <legend>{t('Alvos de Escudo Arcano', 'Ward targets')}</legend>
          <QuantityField id="play-ward-targets" label={t('Quantidade de alvos', 'Number of targets')} min={1}
            max={delivery === 'touch' ? 1 : delivery === 'remote' ? 1 + Math.max(0, quantity(deliveryMana))
              : delivery === 'imbue' ? Math.max(1, quantity(targets)) : undefined}
            value={wardCount} onChange={setWardCount} />
          <label className="check-field"><input type="checkbox" checked={wardSelf} onChange={(event) => setWardSelf(event.target.checked)} />
            {t('Meu personagem está entre os alvos', 'My character is one of the targets')}</label>
          {canWardUnwilling && <label className="check-field"><input type="checkbox" checked={wardUnwilling} onChange={(event) => setWardUnwilling(event.target.checked)} />
            {t('Há alvos involuntários', 'At least one target is unwilling')}</label>}
          {wardFocusMana > 0 && <p className="mechanics"><MechanicalText text={t(
            `Concentração · ${wardFocusMana} Mana agora e por rodada.`, `Focus · ${wardFocusMana} Mana now and each round.`,
          )} /></p>}
        </fieldset>}
        {canFocus && <label className="check-field"><input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} />
          {t('Manter Concentração', 'Maintain Focus')}</label>}
        {needsAction && <label className="check-field"><input type="checkbox" checked={usesAction} onChange={(e) => setUsesAction(e.target.checked)} />
          {t('Usar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}</label>}
        {lacksCapacity && <p className="warning">{t('Encerre uma Concentração ativa para manter este feitiço.', 'End an active Focus to maintain this spell.')}</p>}
      </>}
      {spell && !prepared && current.invisibleByPotion && <label className="check-field"><input type="checkbox"
        checked={attemptHarm} onChange={(event) => setAttemptHarm(event.target.checked)} />
        {t('Tentei ferir outro ser com este feitiço', 'I tried to harm another Being with this spell')}</label>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        if (!ready) return
        act(action)
        setLast({ spell, mana: ready.mana + ready.wardFocusMana, refund: ready.refund, hp: ready.hp, prepared, extra: action.extra,
          sleep: ready.sleep, focus: action.focus })
        if (prepared) setDraft(emptyPreparation)
        if (ready.paragon) setBonus(ready.paragon)
        if (preparation?.delivery === 'glyph') setPreparationId(undefined)
        setOutcome('')
        setUnaffected(false)
        setAttemptHarm(false)
        setParagon(false)
        setHarvest(false)
        setHarvestDraft(initialHarvestDraft)
        setExtra('')
        setSleepHitDice('')
        setAttuned(false)
        setFocus(false)
        setUsesAction(false)
        setTap('0')
        setQuicken(false)
        setEmpower(false)
      }}>{preparation ? t('Registrar acionamento', 'Record trigger') : prepared ? t('Registrar preparo', 'Record preparation') : wizard ? t('Registrar conjuração do Mago', 'Record Wizard casting')
        : t('Registrar feitiço', 'Record spell')}</button></div>
    </div>
  </details>
}
