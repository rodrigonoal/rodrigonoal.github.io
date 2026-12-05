import { useState } from 'react'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import { damageKindNames, damageKinds, isDamageKind } from '../domain/choices'
import type { DamageKind } from '../domain/choices'
import { countdownSizes, effectKey, isConditionEffect, isUnconsciousCause, roundsPer, trackedCondition, trackedConditions, unconsciousCauses } from '../domain/condition-effects'
import type { ConditionEffect, CountdownDie, TrackedCondition, UnconsciousCause } from '../domain/condition-effects'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { conditionSourceName, smellingSalts, unconsciousCauseName } from '../domain/sleep-play'
import { alchemicalEffectNote } from '../domain/alchemical-exposure'
import { QuantityField, SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayFocus } from './PlayFocus'
import { PlayRound } from './PlayRound'
import { PlayWardReaction } from './PlayWardReaction'
import { PlayMindFocus } from './PlayMindFocus'
import { PlayUtilityPotions } from './PlayUtilityPotions'
import { PlayAlchemicalExposure } from './PlayAlchemicalExposure'

type Props = {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}

export function PlayConditions({ sheet, state, current, act }: Props) {
  const language = useLanguage()
  const t = useT()
  const statuses = [...new Set([...current.conditions, ...state.conditions, ...state.effects?.map(({ id }) => id) ?? []])]
    .filter((id) => !current.classImmune.includes(id))

  return <details className="reference play-tracker-panel">
    <summary>{t('Condições e Concentração', 'Statuses and Focus')}</summary>
    <div className="play-tracker-body">
      <PlayRound sheet={sheet} state={state} current={current} act={act} />
      {current.hp !== null && <PlayUtilityPotions sheet={sheet} current={current} act={act} group="mind">
        <PlayMindFocus state={state} current={current} act={act} />
      </PlayUtilityPotions>}
      <PlayWardReaction sheet={sheet} state={state} current={current} act={act} />
      <PlayAlchemicalExposure sheet={sheet} state={state} current={current} act={act} />
      <WakeFromSleep sheet={sheet} current={current} act={act} />
      {statuses.length > 0 && <ul className="play-status-list">
        {statuses.map((id) => {
          const { name, text } = statusRules[id][language]
          const effects = state.effects?.filter((effect) => effect.id === id) ?? []
          return <li key={id}>
            <strong>{name}</strong>
            <p><MechanicalText text={current.conditions.has(id) ? text : current.formImmune.includes(id)
              ? t('Efeito suspenso durante a forma de fera.', 'Effect suppressed during the Beast form.')
              : current.potions.freedomRounds && (id === 'restrained' || id === 'paralyzed')
                ? t('Efeito suspenso pela Poção de Liberdade.', 'Effect suppressed by the Freedom potion.')
              : t('Efeito suspenso enquanto estiver Em Fúria.', 'Effect suppressed while Berserk.')} /></p>
            {effects.map((effect) => <div className="play-condition-source" key={effectKey(effect)}>
              <div>
                <b>{conditionSourceName(effect, language === 'en')}</b>
                {effect.duration?.kind === 'countdown' && <p className="quiet">Cd{effect.duration.sides}{effect.damagePotency
                  ? `! (+${effect.damagePotency} ${t('por dado', 'per die')})` : ''}</p>}
                {effect.duration?.kind === 'rounds' && <p className="quiet">
                  {effect.duration.remaining === 1 ? t('1 rodada restante', '1 round left')
                    : t(`${effect.duration.remaining} rodadas restantes`, `${effect.duration.remaining} rounds left`)}
                </p>}
                {effect.detail && <p>{effect.detail}</p>}
                {effect.alchemicalSource && alchemicalEffectNote(effect.alchemicalSource, language === 'en') && <p>
                  {alchemicalEffectNote(effect.alchemicalSource, language === 'en')}</p>}
              </div>
              <button className="text-button play-focus-release" type="button"
                aria-label={`${t('Encerrar', 'End')} ${name} · ${conditionSourceName(effect, language === 'en')}`}
                onClick={() => act({ type: 'remove-effect', key: effectKey(effect) })}>{t('Encerrar', 'End')}</button>
            </div>)}
            {state.conditions.includes(id) && <button className="text-button play-focus-release" type="button"
              onClick={() => act({ type: 'remove-condition', id })}>{t(`Remover ${name}`, `Remove ${name}`)}</button>}
          </li>
        })}
      </ul>}
      {current.immune.length > 0 && <p className="quiet">{t('Imunidades', 'Immunities')} · {current.immune.map((id) => statusRules[id][language].name).join(', ')}</p>}
      {sheet.heroClass?.id === 'pugilist' && sheet.level >= 4 && <p className="mechanics">
        <strong className="mechanic-key">{t('Coragem', 'Moxie')}</strong>{' · '}<MechanicalText text={t(
          'Vantagem em resistências contra Atordoado, Amedrontado, ser agarrado e Contido.',
          'Favor on Saves against being Dazed, Frightened, Grappled, or Restrained.',
        )} /></p>}
      <ApplyCondition state={state} act={act} immune={current.immune} />
      <PlayFocus sheet={sheet} current={current} act={act} />
    </div>
  </details>
}

function WakeFromSleep({ sheet, current, act }: Pick<Props, 'sheet' | 'current' | 'act'>) {
  const t = useT()
  const [pickedSource, setPickedSource] = useState('')
  const [usedOnAlly, setUsedOnAlly] = useState(false)
  const stock = sheet.gear.lines.find(({ key }) => key === smellingSalts)?.carried ?? 0
  if (current.dead || !current.asleep && !usedOnAlly && (!stock || current.conditions.has('incapacitated'))) return null
  const source = pickedSource || (stock ? 'carried' : 'provided')
  return <div className="play-tracker-body">
    {current.asleep && <fieldset className="play-round-effect">
      <legend>{t('Acordar do sono', 'Wake from sleep')}</legend>
      <p className="mechanics"><MechanicalText text={t(
        'Registre quando outro ser sacudir seu personagem ou administrar Sais aromáticos.',
        'Record when another Being shakes your character or administers Smelling Salts.',
      )} /></p>
      <div className="play-tracker-buttons"><button type="button" className="text-button" onClick={() => act({ type: 'shake-awake' })}>
        {t('Acordei ao ser sacudido', 'I was shaken awake')}</button></div>
      <SelectField id="play-salts-source" label={t('Origem dos Sais aromáticos', 'Source of Smelling Salts')} value={source}
        options={[
          ...(stock ? [{ id: 'carried', name: t(`Da carga · ${stock}`, `Carried · ${stock}`) }] : []),
          { id: 'provided', name: t('Recebidos na mesa', 'Provided at the table') },
        ]} onChange={(value) => { if (value) setPickedSource(value) }} />
      <div className="play-tracker-buttons"><button type="button" className="button" disabled={source === 'carried' && !stock} onClick={() => {
        act({ type: 'smelling-salts', target: 'self', carried: source === 'carried' })
        setPickedSource('')
      }}>{t('Acordei com Sais aromáticos', 'I woke up with Smelling Salts')}</button></div>
    </fieldset>}
    {!current.conditions.has('incapacitated') && stock > 0 && <div className="play-tracker-buttons">
      <button type="button" className="text-button" onClick={() => {
        act({ type: 'smelling-salts', target: 'ally', carried: true })
        setUsedOnAlly(true)
      }}>{t('Usar Sais aromáticos da carga em um aliado', 'Use carried Smelling Salts on an ally')}</button>
    </div>}
    {usedOnAlly && <p className="quiet" role="status">{t('Se o aliado estava dormindo, ele acorda de imediato.', 'If the ally was asleep, they wake immediately.')}</p>}
  </div>
}

function ApplyCondition({ state, act, immune }: Pick<Props, 'state' | 'act'> & { immune: readonly TrackedCondition[] }) {
  const language = useLanguage()
  const t = useT()
  const [condition, setCondition] = useState<TrackedCondition | ''>('')
  const [hasSource, setHasSource] = useState(false)
  const [source, setSource] = useState('')
  const [duration, setDuration] = useState('')
  const [durationCount, setDurationCount] = useState('1')
  const [die, setDie] = useState('')
  const [damage, setDamage] = useState('')
  const [damageType, setDamageType] = useState<DamageKind>()
  const [detail, setDetail] = useState('')
  const [cause, setCause] = useState<UnconsciousCause>()
  const burning = condition === 'burning'
  const sickened = condition === 'sickened'
  const unconsciousCause = condition === 'unconscious' ? cause : undefined
  const sourceRequired = burning || hasSource || !!unconsciousCause
  const timed = duration !== '' && duration !== 'countdown'
  const remaining = timed ? Number(durationCount) * roundsPer[duration as keyof typeof roundsPer] : 0
  const recurringDamage = burning ? duration === 'countdown' && damage !== 'table' ? 'countdown' : 'table'
    : sickened && (damage === 'table' || damage === 'countdown') ? damage : undefined
  const effect: ConditionEffect | undefined = condition ? {
    id: condition, source: source.trim() || unconsciousCause || '', detail: detail.trim() || undefined, unconsciousCause,
    duration: timed ? { kind: 'rounds', remaining }
      : duration === 'countdown' ? { kind: 'countdown', sides: Number(die) as CountdownDie } : undefined,
    damage: recurringDamage, damageType: recurringDamage === 'countdown' ? damageType : undefined,
  } : undefined
  const duplicate = sourceRequired && effect
    ? state.effects?.some((existing) => effectKey(existing) === effectKey(effect))
    : condition !== '' && state.conditions.includes(condition)
  const ready = !!condition && !immune.includes(condition) && !duplicate && (!sourceRequired || isConditionEffect(effect))
  const options = trackedConditions.filter((id) => !immune.includes(id)).map((id) => ({ id, name: statusRules[id][language].name }))
    .sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))

  return <div className="play-condition-entry">
    <SelectField id="play-condition" label={t('Condição a aplicar', 'Status to apply')} value={condition}
      options={options} onChange={(value) => {
        setCondition(trackedCondition(value) ? value : '')
        setDamage('')
        setDamageType(undefined)
        setCause(undefined)
      }} />
    {condition === 'unconscious' && <SelectField id="play-unconscious-cause" label={t('Causa da inconsciência', 'Cause of unconsciousness')}
      value={cause ?? ''} blank={t('Outra causa ou causa indefinida', 'Other or unspecified cause')}
      options={unconsciousCauses.map((id) => ({ id, name: unconsciousCauseName(id, language === 'en') }))}
      onChange={(value) => {
        setCause(isUnconsciousCause(value) ? value : undefined)
        setDuration(value === 'sleep-spell' ? 'round' : '')
        setDurationCount('1')
        setSource('')
      }} />}
    {condition && !burning && !unconsciousCause && <label className="check-field"><input type="checkbox" checked={hasSource}
      onChange={(event) => setHasSource(event.target.checked)} />{t('Registrar fonte ou duração', 'Record source or duration')}</label>}
    {condition && sourceRequired && <>
      <label className="field">
        <span>{unconsciousCause ? t('Origem ou conjurador (opcional)', 'Source or caster (optional)') : t('Fonte da condição', 'Status source')}</span>
        <input type="text" value={source} onChange={(event) => setSource(event.target.value)} />
      </label>
      <SelectField id="play-condition-duration" label={t('Duração da condição', 'Status duration')} value={duration}
        blank={unconsciousCause === 'sleep-spell' ? t('Até a mesa encerrar a Concentração', 'Until the table ends Focus')
          : t('Até encerrar na mesa', 'Until ended at the table')} options={[
          { id: 'round', name: t('Em rodadas', 'In rounds') }, { id: 'minute', name: t('Em minutos', 'In minutes') },
          { id: 'scene', name: t('Em Cenas', 'In Scenes') }, { id: 'hour', name: t('Em horas', 'In hours') },
          { id: 'shift', name: t('Em Jornadas', 'In Shifts') }, { id: 'countdown', name: t('Dado regressivo', 'Countdown die') },
        ]} onChange={(value) => {
          setDuration(value)
          setDamage('')
        }} />
      {timed && <QuantityField label={t('Quantidade da duração', 'Duration amount')} min={1} value={durationCount} onChange={setDurationCount} />}
      {duration === 'countdown' && <SelectField id="play-condition-die" label={t('Dado inicial', 'Starting die')}
        value={die} options={countdownSizes.map((sides) => ({ id: String(sides), name: `Cd${sides}` }))} onChange={setDie} />}
      {(sickened || burning && duration === 'countdown') && <SelectField id="play-condition-damage"
        label={t('Dano por rodada', 'Damage per round')} value={damage}
        blank={burning ? t('Igual ao resultado do dado regressivo', 'Use the countdown die result') : t('Nenhum', 'None')}
        options={[
          { id: 'table', name: t('Valor final informado pela mesa', 'Final amount from the table') },
          ...(sickened && duration === 'countdown' ? [{ id: 'countdown', name: t('Igual ao resultado do dado regressivo', 'Use the countdown die result') }] : []),
        ]} onChange={setDamage} />}
      {recurringDamage === 'countdown' && <SelectField id="play-condition-damage-kind" label={t('Tipo de dano da condição', 'Status damage type')}
        value={damageType ?? ''} blank={t('Sem tipo definido', 'No specific type')}
        options={damageKinds.filter((id) => id !== 'other').map((id) => ({ id, name: t(damageKindNames[id][0], damageKindNames[id][1]) }))}
        onChange={(value) => setDamageType(isDamageKind(value) ? value : undefined)} />}
      {burning && duration !== 'countdown' && <p className="quiet">{t('Informe o dano final desta fonte ao registrar a rodada.', 'Enter this source’s final damage when recording the round.')}</p>}
      <label className="field">
        <span>{t('Efeito adicional (opcional)', 'Additional effect (optional)')}</span>
        <input type="text" value={detail} onChange={(event) => setDetail(event.target.value)} />
      </label>
    </>}
    {duplicate && <p className="quiet" role="status">{t('Esta fonte já está registrada.', 'This source is already recorded.')}</p>}
    <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
      if (!condition || !effect) return
      act(sourceRequired ? { type: 'add-effect', effect } : { type: 'add-condition', id: condition })
      setCondition('')
      setHasSource(false)
      setSource('')
      setDuration('')
      setDurationCount('1')
      setDie('')
      setDamage('')
      setDamageType(undefined)
      setDetail('')
      setCause(undefined)
    }}>{t('Aplicar condição', 'Apply status')}</button></div>
  </div>
}
