import { useState } from 'react'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import { curableConditions, cureLimit, isLifeRoll } from '../domain/healing-play'
import type { CurableCondition, HealingAction, HealingChoices, HealingSource, LifeReturn, LifeRevivalAction } from '../domain/healing-play'
import { canReceiveLife, healingPreview, incomingLife, lifeRevivalPreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { integerOptions, QuantityField, SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

type Props = {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}

function quantity(value: string) {
  return value === '' ? -1 : Number(value)
}

function ManaCost({ id, label, value, min, max, onChange }: {
  id: string; label: string; value: string; min: number; max: number; onChange: (value: string) => void
}) {
  if (max > 24) return <QuantityField id={id} label={label} value={value} min={min} max={max} onChange={onChange} />
  return <SelectField id={id} label={label} value={value} disabled={max < min}
    options={integerOptions(min, max)} onChange={(amount) => { if (amount) onChange(amount) }} />
}

export function PlayHealing(props: Props) {
  const { sheet, state, act } = props
  const t = useT()
  const [mode, setMode] = useState('heal')
  if (!sheet.spells.some(({ entry }) => entry.id === 'life')) return null
  const active = state.healing
  const classHealing = sheet.heroClass?.id === 'luminary' && sheet.level >= 2

  return <details className="reference play-recovery-source">
    <summary>{t('Cura e Reviver', 'Healing and Life')}</summary>
    <div className="play-tracker-body play-healing-form">
      {active?.revived && <LifeResult result={active.revived} />}
      <SelectField id="play-heal-mode" label={t('O que registrar', 'What to record')} value={mode}
        options={[
          { id: 'heal', name: active?.life ? t('Mesma conjuração de Reviver', 'Same casting of Life')
            : t('Conjurar Reviver para curar', 'Cast Life to heal') },
          ...(classHealing ? [{ id: 'table', name: t('Outra cura que você realizou', 'Another healing effect you applied') }] : []),
          { id: 'revive', name: t('Reviver outro ser', 'Revive another Being') },
        ]} onChange={(value) => { if (value) setMode(value) }} />
      {mode === 'revive' ? <ReviveBeing {...props} /> : <RestoreHp {...props} tableHealing={mode === 'table'} />}
      <HealingTiming state={state} act={act} />
    </div>
  </details>
}

export function HealingTiming({ state, act, showLife = true }: Pick<Props, 'state' | 'act'> & { showLife?: boolean }) {
  const t = useT()
  const active = state.healing
  const life = showLife && active?.life
  if (!life && !active?.bonusUsed && !active?.overflowUsed) return null
  return <div>
    {life && <p className="quiet">{t('O resultado da conjuração pode ser aplicado aos demais alvos da mesma entrega.',
      'Apply the casting result to the remaining Targets of the same Delivery.')}</p>}
    {active?.bonusUsed && <p className="quiet">{t('O bônus de Cura excedente já foi aplicado nesta ação.',
      'The Overheal bonus has been applied this Action.')}</p>}
    {active?.overflowUsed && <p className="quiet">{t('A cura excedente já foi transferida neste turno.',
      'Excess healing has been redirected this Turn.')}</p>}
    <div className="play-tracker-buttons">
      {(life || active?.bonusUsed) && <button className="text-button" type="button"
        onClick={() => act({ type: 'next-healing-action' })}>{t('Começar outra ação', 'Start another Action')}</button>}
      {active?.overflowUsed && <button className="text-button" type="button"
        onClick={() => act({ type: 'next-other-turn' })}>{t('Registrar turno de outro ser', 'Record another Being’s Turn')}</button>}
    </div>
  </div>
}

export function ReceiveLife({ sheet, state, current, act }: Props) {
  const t = useT()
  const [source, setSource] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  if (!canReceiveLife(state, current)) return null
  const command = { type: 'receive-life', lifeGiver: source === 'life-giver', confirmed } as const
  const preview = source && incomingLife(state, sheet, { ...command, confirmed: true }, current)
  return <details className="reference play-tracker-panel play-receive-life">
    <summary>{t('Receber Reviver', 'Receive Life')}</summary>
    <div className="play-tracker-body">
      <SelectField id="play-receive-life-source" label={t('Origem da reanimação', 'Revival source')} value={source}
        options={[
          { id: 'life', name: t('Reviver · +1 Fadiga', 'Life · +1 Fatigue') },
          { id: 'life-giver', name: t('Doador de vida · até 4 de Fadiga', 'Life-Giver · up to 4 Fatigue') },
        ]} onChange={(value) => { setSource(value); setConfirmed(false) }} />
      {preview && <p className="quiet">{t(
        `Resultado previsto · ${preview.hp} PV e ${preview.fatigue} de Fadiga`,
        `Expected result · ${preview.hp} HP and ${preview.fatigue} Fatigue`,
      )}</p>}
      <label className="check-field"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
        {t('A mesa confirmou Reviver após morte por dano', 'The table confirmed Life after death from damage')}</label>
      <div className="play-tracker-buttons"><button className="button" type="button"
        disabled={!confirmed || !preview || preview.hp === 0 && preview.fatigue === state.fatigue} onClick={() => {
          act(command)
          setConfirmed(false)
        }}>{t('Aplicar Reviver nesta ficha', 'Apply Life to this character')}</button></div>
    </div>
  </details>
}

export function useHealingChoices({ sheet, state, current }: Omit<Props, 'act'>, command?: HealingAction) {
  const [bonusChecked, setBonus] = useState(true)
  const [cures, setCures] = useState<CurableCondition[]>([])
  const [overflow, setOverflow] = useState<HealingChoices['overflow']>()
  const level = sheet.heroClass?.id === 'luminary' ? sheet.level : 0
  const active = state.healing
  const base = command && healingPreview(state, sheet, command, current)
  const canBonus = level >= 2 && !active?.bonusUsed && (base?.base ?? 0) > 0
  const bonus = canBonus && bonusChecked
  const offered = command && healingPreview(state, sheet, { ...command, bonus }, current)
  const limit = cureLimit(level)
  const another = command?.target.type === 'other'
  const conditionOptions = limit && offered && offered.restored > 0 ? curableConditions.filter((id) =>
    another || current.conditions.has(id)) : []
  const cure = cures.filter((id) => conditionOptions.includes(id)).slice(0, limit)
  const excess = level >= 2 && !active?.overflowUsed ? offered?.excess ?? 0 : 0
  const canReceive = another && current.hp !== null && current.hp !== current.maxHp
  const destination = excess > 0 && (overflow === 'other' || overflow === 'self' && canReceive) ? overflow : undefined
  const choices: HealingChoices = { bonus, cure, overflow: destination }
  const action = command && { ...command, ...choices }
  const confirmed = action && healingPreview(state, sheet, action, current)
  const reset = () => { setCures([]); setOverflow(undefined) }
  return { level, choices, action, confirmed, canBonus, setBonus, limit, conditionOptions, setCures, excess, canReceive, setOverflow, reset }
}

export function HealingChoiceFields({ selection, id }: { selection: ReturnType<typeof useHealingChoices>; id: string }) {
  const t = useT()
  const language = useLanguage()
  const { level, choices, canBonus, setBonus, limit, conditionOptions, setCures, excess, canReceive, setOverflow } = selection
  return <>
    {level >= 2 && <label className="check-field"><input type="checkbox" checked={choices.bonus} disabled={!canBonus}
      onChange={(event) => setBonus(event.target.checked)} />
      {t(`Aplicar Cura excedente · +${Math.floor(level / 2)} PV`, `Apply Overheal · +${Math.floor(level / 2)} HP`)}</label>}
    {conditionOptions.length > 0 && <fieldset className="play-heal-cures">
      <legend>{t(`Cura de aflições · até ${limit}`, `Ever-Cure · up to ${limit}`)}</legend>
      {conditionOptions.map((id) => <label className="check-field" key={id}>
        <input type="checkbox" checked={choices.cure.includes(id)} disabled={!choices.cure.includes(id) && choices.cure.length >= limit}
          onChange={(event) => setCures(event.target.checked ? [...choices.cure, id] : choices.cure.filter((condition) => condition !== id))} />
        {statusRules[id][language].name}
      </label>)}
    </fieldset>}
    {excess > 0 && <SelectField id={`${id}-overflow`} label={t(`Transferir excedente · ${excess} PV`, `Redirect excess · ${excess} HP`)}
      value={choices.overflow ?? ''} blank={t('Descartar excedente', 'Discard excess')}
      options={[
        ...(canReceive ? [{ id: 'self', name: t('Para meu personagem', 'To my character') }] : []),
        { id: 'other', name: t('Para outro ser visível', 'To another visible Being') },
      ]} onChange={(value) => setOverflow(value === 'other' || value === 'self' ? value : undefined)} />}
  </>
}

function RestoreHp({ sheet, state, current, act, tableHealing }: Props & { tableHealing: boolean }) {
  const t = useT()
  const language = useLanguage()
  const [target, setTarget] = useState('')
  const [missing, setMissing] = useState('')
  const [sickened, setSickened] = useState(false)
  const [effort, setEffort] = useState('1')
  const [delivery, setDelivery] = useState('0')
  const [dice, setDice] = useState('')
  const [result, setResult] = useState('')
  const [tableHp, setTableHp] = useState('')
  const [applied, setApplied] = useState<{ hp: number; self: boolean; redirect: number; redirectTo: string; cured: CurableCondition[] }>()
  const level = sheet.heroClass?.id === 'luminary' ? sheet.level : 0
  const assured = sheet.countPerk('assured-healer') > 0
  const canExplode = assured || level > 0
  const active = state.healing
  const manaMax = Math.min(current.castMax ?? 0, current.mana ?? 0)
  const usedMode = tableHealing && level >= 2 ? 'table' : active?.life ? 'same-life' : 'life'
  const source: HealingSource = usedMode === 'table' ? { type: 'table', amount: quantity(tableHp) }
    : usedMode === 'same-life' ? { type: 'same-life' } : {
      type: 'life', mana: quantity(effort) + quantity(delivery), healingMana: quantity(effort),
      roll: { total: quantity(result), dice: quantity(canExplode ? dice : effort) },
    }
  const receiver: HealingAction['target'] = target === 'self' ? { type: 'self' } : { type: 'other', missing: quantity(missing), sickened }
  const command: HealingAction = { type: 'apply-healing', source, target: receiver, cure: [] }
  const valuesEntered = target !== '' && (usedMode !== 'life' || quantity(delivery) >= 0)
  const selection = useHealingChoices({ sheet, state, current }, valuesEntered ? command : undefined)
  const { action: fullAction, confirmed, choices } = selection
  const receiverCanBeSelf = !active?.life?.selfApplied || usedMode === 'table'
  const invalidRoll = source.type === 'life' && result !== '' && (!canExplode || dice !== '')
    && !isLifeRoll(source.roll, source.healingMana, assured, level > 0)

  return <>
    <SelectField id="play-heal-target" label={t('Alvo da cura', 'Healing target')} value={target === 'self' && !receiverCanBeSelf ? '' : target}
      options={[
        ...(receiverCanBeSelf ? [{ id: 'self', name: t('Meu personagem', 'My character') }] : []),
        { id: 'other', name: t('Outro ser vivo', 'Another living Being') },
      ]} onChange={(id) => { setTarget(id); selection.reset(); setApplied(undefined) }} />
    {target === 'other' && <>
      <QuantityField id="play-heal-missing" label={t('PV que faltam ao alvo', 'Target’s missing HP')} min={0} value={missing} onChange={setMissing} />
      {usedMode !== 'table' && <label className="check-field"><input type="checkbox" checked={sickened}
        onChange={(event) => setSickened(event.target.checked)} />{t('Alvo Enjoado antes da cura', 'Target Sickened before healing')}</label>}
    </>}
    {target && usedMode === 'life' && <>
      <p className="mechanics"><MechanicalText text={t(
        `Reviver cura 1d6 PV por Mana de cura. Informe a rolagem da mesa.${assured ? ' O dado explode em 1.' : ''}${level > 0 ? ' Pode explodir também em 6.' : ''}`,
        `Life heals 1d6 HP per Mana spent on healing. Enter the result rolled at the table.${assured ? ' It explodes on 1.' : ''}${level > 0 ? ' It can also explode on 6.' : ''}`,
      )} /></p>
      <div className="play-healing-costs">
        <ManaCost id="play-life-effort" label={t('Mana de cura', 'Healing Mana')} value={effort} min={1}
          max={Math.max(0, manaMax - Math.max(0, quantity(delivery)))} onChange={setEffort} />
        <ManaCost id="play-life-delivery" label={t('Mana de entrega', 'Delivery Mana')} min={0} value={delivery}
          max={Math.max(0, manaMax - Math.max(0, quantity(effort)))} onChange={setDelivery} />
      </div>
      <p className="quiet">{t(`Mana disponível para a conjuração · ${manaMax}`, `Mana available for the casting · ${manaMax}`)}</p>
      {canExplode && <QuantityField id="play-life-dice" label={t('Quantidade de dados rolados', 'Number of dice rolled')}
        min={Math.max(1, quantity(effort))} value={dice} onChange={setDice} />}
      <QuantityField id="play-life-roll" label={t('Soma dos dados de cura', 'Healing dice total')} min={1} value={result} onChange={setResult} />
      {invalidRoll && <p className="warning" role="status">{t('O total informado não corresponde aos dados de cura e às explosões.',
        'The entered total does not match the healing dice and explosions.')}</p>}
      {!current.canCast && <p className="warning">{t('Conjuração indisponível. Confira as condições e o foco empunhado.',
        'Casting is unavailable. Check your statuses and held Trinket.')}</p>}
    </>}
    {target && usedMode === 'table' && <>
      <p className="mechanics"><MechanicalText text={t(
        'Informe a cura que você realizou, já ajustada pela mesa para Enjoado e outros modificadores. O bônus de Cura excedente entra depois.',
        'Enter the healing you applied, already adjusted at the table for Sickened and other modifiers. The Overheal bonus is added afterward.',
      )} /></p>
      <QuantityField id="play-heal-table-total" label={t('PV de cura confirmados na mesa', 'Healing confirmed at the table')}
        min={1} value={tableHp} onChange={setTableHp} />
    </>}
    <HealingChoiceFields selection={selection} id="play-heal" />
    {confirmed && <p className="quiet">{t(`PV a restaurar no alvo · ${confirmed.restored}`, `HP to restore on the Target · ${confirmed.restored}`)}</p>}
    <div className="play-tracker-buttons"><button className="button" type="button" disabled={!confirmed} onClick={() => {
      if (!confirmed || !fullAction) return
      act(fullAction)
      setApplied({ hp: confirmed.restored, self: target === 'self', redirect: confirmed.redirected, redirectTo: choices.overflow ?? '', cured: choices.cure })
      setTarget('')
      setMissing('')
      setSickened(false)
      selection.reset()
      setDice('')
      setResult('')
      setTableHp('')
    }}>{t('Registrar cura', 'Record healing')}</button></div>
    {applied && <p role="status">{applied.self ? t(`Seu personagem recuperou ${applied.hp} PV.`, `Your character regained ${applied.hp} HP.`)
      : t(`Cura para o alvo · ${applied.hp} PV.`, `Target healing · ${applied.hp} HP.`)}
      {applied.redirect > 0 && (applied.redirectTo === 'self'
        ? t(` Seu personagem recebeu ${applied.redirect} PV do excedente.`, ` Your character received ${applied.redirect} HP from the excess.`)
        : t(` Ofereça ${applied.redirect} PV do excedente a outro ser.`, ` Give up to ${applied.redirect} excess HP to another Being.`))}
      {applied.cured.length > 0 && (applied.self
        ? t(' Condições encerradas · ', ' Ended statuses · ') : t(' Encerre no alvo · ', ' End on the Target · '))
        + `${applied.cured.map((id) => statusRules[id][language].name).join(', ')}.`}</p>}
  </>
}

function ReviveBeing({ sheet, state, current, act }: Props) {
  const t = useT()
  const [fatigue, setFatigue] = useState('')
  const [age, setAge] = useState('')
  const [damage, setDamage] = useState(false)
  const [focus, setFocus] = useState(false)
  const [action, setAction] = useState(false)
  const [mana, setMana] = useState('0')
  const level = sheet.heroClass?.id === 'luminary' ? sheet.level : 0
  const command: LifeRevivalAction = { type: 'revive-with-life', mana: quantity(mana), fatigue: quantity(fatigue),
    age: age === 'within-hour' ? age : 'last-turn', diedFromDamage: damage, focus, usesAction: action }
  const preview = age && lifeRevivalPreview(state, sheet, command, current)
  return <>
    <p className="mechanics"><MechanicalText text={t(
      'Reviver traz de volta outro ser morto por dano. A reanimação sob Concentração ocorre no início do seu próximo turno.',
      'Life revives another Being killed by damage. When Focused, revival occurs at the start of your next Turn.',
    )} /></p>
    {level >= 10 && <p className="mechanics"><MechanicalText text={t(
      'Doador de vida limita a Fadiga do alvo a 4 e dispensa a Fadiga da reanimação.',
      'Life-Giver caps the Target’s Fatigue at 4 and waives the Fatigue from revival.',
    )} /></p>}
    <label className="check-field"><input type="checkbox" checked={damage} onChange={(event) => setDamage(event.target.checked)} />
      {t('O alvo morreu por dano', 'The Target died from damage')}</label>
    <SelectField id="play-life-age" label={t('Quando o alvo morreu', 'When the Target died')} value={age}
      options={[
        { id: 'last-turn', name: t('Após o fim do meu último turno', 'After the end of my last Turn') },
        ...(level >= 6 ? [{ id: 'within-hour', name: t('Antes disso, há até 1 hora', 'Earlier, up to 1 Hour ago') }] : []),
      ]} onChange={setAge} />
    <SelectField id="play-life-fatigue" label={t('Fadiga do alvo antes da reanimação', 'Target Fatigue before revival')} value={fatigue}
      options={integerOptions(0, 5)} onChange={setFatigue} />
    {state.healing?.life && <p className="quiet">{t(
      'Se o alvo estiver na mesma entrega de Reviver já registrada, o custo adicional é 0 Mana.',
      'If the Target is in the Life Delivery already recorded, the additional cost is 0 Mana.',
    )}</p>}
    <ManaCost id="play-life-revival-mana" label={t('Custo de Mana confirmado na mesa', 'Mana cost confirmed at the table')}
      value={mana} min={0} max={Math.min(current.mana ?? 0, current.castMax ?? 0)} onChange={setMana} />
    <label className="check-field"><input type="checkbox" checked={focus} onChange={(event) => setFocus(event.target.checked)} />
      {t('Reanimar sob Concentração', 'Revive while Focusing')}</label>
    {focus && current.focusNeedsAction && <label className="check-field"><input type="checkbox" checked={action}
      onChange={(event) => setAction(event.target.checked)} />
      {t('Gastar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}</label>}
    {preview && <p className="quiet">{t(
      `Resultado previsto · ${preview.hp} PV e ${preview.fatigue} de Fadiga`,
      `Expected result · ${preview.hp} HP and ${preview.fatigue} Fatigue`,
    )}</p>}
    <div className="play-tracker-buttons"><button className="button" type="button" disabled={!preview} onClick={() => {
      act(command)
      setDamage(false)
      setAge('')
      setFatigue('')
      setMana('0')
      setFocus(false)
      setAction(false)
    }}>{t('Registrar reanimação', 'Record revival')}</button></div>
  </>
}

function LifeResult({ result }: { result: LifeReturn }) {
  const t = useT()
  return <p role="status">{result.pending
    ? t('Reanimação pendente para o início do seu próximo turno.', 'Revival pending until the start of your next Turn.')
    : result.hp === 0 ? t('O alvo continua a 0 PV com 5 de Fadiga.', 'The Target remains at 0 HP with 5 Fatigue.')
      : t(`Retorno à vida · 1 PV e ${result.fatigue} de Fadiga`, `Returned to life · 1 HP and ${result.fatigue} Fatigue`)}</p>
}
