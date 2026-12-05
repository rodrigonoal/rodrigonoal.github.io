import { useState } from 'react'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import { isOverpowerRoll } from '../domain/class-play'
import { between, natural, roundsPer } from '../domain/condition-effects'
import { damageAffinity } from '../domain/damage-play'
import { roundMoxieInputs, roundRequirements } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { conditionSourceName } from '../domain/sleep-play'
import type { Moxie } from '../domain/pugilist-play'
import { regenerationPotency, regenerationSides, resolveRegeneration } from '../domain/potion-play'
import { validWardUpkeep } from '../domain/ward-play'
import type { WardUpkeep } from '../domain/ward-play'
import { integerOptions, QuantityField, SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { MoxieRollField } from './MoxieRollField'
import { PlayUtilityPotions } from './PlayUtilityPotions'
import { formatSessionTime } from './session-time'
import { mindPotionName } from '../domain/mind-potions'

type Answers = Record<string, { roll?: string; damage?: string; weakDie?: string; rolledDamage?: string }>
const resultNumber = (value?: string) => value ? Number(value) : undefined

export function PlayRound({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const language = useLanguage()
  const t = useT()
  const [results, setResults] = useState<Answers>({})
  const [airDie, setAirDie] = useState('')
  const [healingDice, setHealingDice] = useState<{ first?: string; total?: string }[]>([])
  const [powerDice, setPowerDice] = useState<{ first?: string; total?: string }[]>([])
  const [time, setTime] = useState('')
  const [wardResults, setWardResults] = useState<Record<number, Omit<WardUpkeep, 'id'>>>({})
  const [potionDecision, setPotionDecision] = useState('')
  const [moxieResults, setMoxieResults] = useState<Partial<Record<'round' | number, string>>>({})
  const [usePlotArmorAfter, setUsePlotArmorAfter] = useState<number[]>([])
  const round = state.rounds ?? 0
  const { effects, regenerations, powers, suffocating, maxElapsed, wardUpkeep, potionUpkeep } = roundRequirements(state, current)
  const potionFocus = potionUpkeep && (potionDecision === 'action' || potionDecision === 'end') ? potionDecision : undefined
  const wards = wardUpkeep.flatMap(({ id }) => wardResults[id] ? [{ id, ...wardResults[id] }] : [])
  const change = (key: string, field: keyof Answers[string], value: string) =>
    setResults((previous) => ({ ...previous, [key]: { ...previous[key], [field]: value } }))
  const needsWeakDie = effects.map(({ key, damage, damageType }) => damage === 'countdown' && !results[key]?.damage
    && damageAffinity({ kind: damageType ?? 'other' }, current.beast, false, current.formProfile).weak)
  const explodes = effects.map(({ key, damage, sides, damagePotency }) => damage === 'countdown' && !results[key]?.damage
    && !!damagePotency && Number(results[key]?.roll) === sides)
  const answers = effects.map(({ key, sides, damage }, index) => ({
    key, roll: sides ? resultNumber(results[key]?.roll) : undefined,
    damage: damage ? resultNumber(results[key]?.damage) : undefined,
    weakDie: needsWeakDie[index] ? resultNumber(results[key]?.weakDie) : undefined,
    rolledDamage: explodes[index] ? resultNumber(results[key]?.rolledDamage) : undefined,
  }))
  const moxieRound = current.moxie ? resultNumber(moxieResults.round) : undefined
  const moxieHits = Object.fromEntries(Object.entries(moxieResults)
    .filter(([id, value]) => id !== 'round' && value).map(([id, value]) => [id, Number(value)]))
  const { checks: moxieChecks, plotArmor } = roundMoxieInputs(state, sheet, answers, {
    round: moxieRound, hits: moxieHits, plotArmorAfter: usePlotArmorAfter,
  }, current)
  const plotArmorAfter = usePlotArmorAfter.filter((source) => plotArmor.some((hit) => hit.source === source))
  const damageChecks = moxieChecks.filter((check): check is { source: number; sides: Moxie['sides'] } => typeof check.source === 'number')
  const damageOrder = new Map(effects.filter(({ damage }) => !!damage).map(({ key }, index) => [key, index]))
  const checkedHits = Object.fromEntries(damageChecks.map(({ source }) => [source, moxieHits[source]]))
  const complete = effects.every(({ sides, damage }, index) => (
    (!sides || between(answers[index].roll, 1, sides))
      && (damage === 'table' ? natural(answers[index].damage) : answers[index].damage === undefined || natural(answers[index].damage))
      && (!needsWeakDie[index] || between(answers[index].weakDie, 1, Number.MAX_SAFE_INTEGER))
      && (!explodes[index] || between(answers[index].rolledDamage, sides! + 1, Number.MAX_SAFE_INTEGER)
        && answers[index].rolledDamage! % sides! !== 0)
  ))
  const healing = regenerations.map((effect, index) => {
    const first = Number(healingDice[index]?.first)
    return regenerationPotency(effect) && first === regenerationSides(effect)
      ? { first, total: Number(healingDice[index]?.total || first) } : first
  })
  const changeHealing = (index: number, patch: { first?: string; total?: string }) => {
    setHealingDice((previous) => {
      const next = [...previous]
      next[index] = { ...next[index], ...patch }
      return next
    })
  }
  const powerResults = Array.from({ length: powers }, (_, index) => {
    const first = Number(powerDice[index]?.first)
    return { first, total: first === 4 ? Number(powerDice[index]?.total) : first }
  })
  const changePower = (index: number, patch: { first?: string; total?: string }) => {
    setPowerDice((previous) => {
      const next = [...previous]
      next[index] = { ...previous[index], ...patch }
      return next
    })
  }
  const ready = complete && powerResults.every(isOverpowerRoll) && regenerations.every((effect, index) => resolveRegeneration(effect, healing[index], false))
    && (!suffocating || sheet.attributes.might !== undefined && between(Number(airDie), 1, 8))
    && validWardUpkeep(wardUpkeep, wards, !!current.focusNeedsAction)
    && (!potionUpkeep || !!potionFocus)
    && moxieChecks.every(({ source, sides }) => between(resultNumber(moxieResults[source]), 1, sides))
  const standardTimes = [
    { id: String(roundsPer.minute), name: t('1 minuto · 6 rodadas', '1 minute · 6 rounds') },
    { id: String(roundsPer.scene), name: t('1 Cena · 60 rodadas', '1 Scene · 60 rounds') },
    { id: String(roundsPer.hour), name: t('1 hora · 360 rodadas', '1 hour · 360 rounds') },
    { id: String(roundsPer.shift), name: t('1 Jornada · 2.160 rodadas', '1 Shift · 2,160 rounds') },
    { id: String(roundsPer.day), name: t('1 dia · 4 Jornadas', '1 Day · 4 Shifts') },
  ]
  const longbreath = current.potions.longbreathRounds
  const elapsedOptions = maxElapsed <= 1 ? [] : state.breath !== undefined ? [
    ...(longbreath > 1 && longbreath < maxElapsed ? [{
      id: String(longbreath), name: t(`Até o Fôlego Longo terminar · ${longbreath} rodadas`, `Until Longbreath ends · ${longbreath} rounds`),
    }] : []),
    ...standardTimes.filter(({ id }) => Number(id) < maxElapsed && Number(id) !== longbreath),
    { id: String(maxElapsed), name: current.breathing.formEndsBeforeAir
      ? t(`Até a forma de fera acabar · ${maxElapsed} rodadas`, `Until the Beast form ends · ${maxElapsed} rounds`)
      : t(`Até começar a sufocar · ${maxElapsed} rodadas`, `Until suffocating begins · ${maxElapsed} rounds`) },
  ] : standardTimes
  const selectedTime = elapsedOptions.find(({ id }) => id === time)?.id ?? ''
  const elapsed = selectedTime ? Number(selectedTime) : 1

  return <details className="reference play-recovery-source" id="play-round-tracker">
    <summary>{t('Rodada e respiração', 'Round and breathing')}</summary>
    <div className="play-tracker-body">
      {round > 0 && <p className="quiet" role="status">{t('Tempo registrado', 'Time recorded')} · {formatSessionTime(round, language === 'en')}</p>}
      <div className="play-tracker-buttons">
        {state.breath !== undefined || suffocating
          ? <button className="text-button" type="button" onClick={() => { act({ type: 'breathe' }); setAirDie(''); setTime('') }}>
            {t('Voltei a respirar', 'Resume breathing')}
          </button>
          : <button className="text-button" type="button" disabled={current.dead} onClick={() => { act({ type: 'hold-breath' }); setTime('') }}>
            {t('Registrar falta de ar', 'Start tracking time without air')}
          </button>}
      </div>
      {state.breath !== undefined && <p className="quiet" role="status">
        {t('Sem respirar', 'Without air')} · {Math.min(state.breath, current.breathing.limit)} / {current.breathing.limit} {t('rodadas', 'rounds')}
      </p>}
      {longbreath > 0 && <p className="quiet" role="status">{current.breathing.protectedNow
        ? state.breath === undefined ? t('Fôlego Longo · proteção disponível.', 'Longbreath · protection available.')
          : t('Fôlego Longo · contagem de falta de ar suspensa.', 'Longbreath · time without air is paused.')
        : t('Fôlego Longo · proteção suspensa enquanto Incapacitado.', 'Longbreath · protection suspended while Incapacitated.')}</p>}
      {current.moxie && <MoxieRollField id="play-round-moxie" sides={current.moxie.sides}
        label={t(`Coragem na rodada · Cd${current.moxie.sides}`, `Moxie this Round · Cd${current.moxie.sides}`)}
        value={moxieResults.round ?? ''} onChange={(value) => setMoxieResults((previous) => ({ ...previous, round: value }))} />}
      {effects.some(({ id }) => id === 'burning') && <p className="mechanics">
        <MechanicalText text={t('Aplique Em Chamas no início do turno.', 'Apply Burning at the start of your Turn.')} />
      </p>}
      {effects.some(({ sides }) => sides) && <p className="mechanics"><MechanicalText text={t(
        'Use o resultado da mesa. No dado regressivo, 1 reduz o dado. No Cd4, 1 encerra o efeito.',
        'Use the result from the table. A 1 shrinks a countdown die. On a Cd4, a 1 ends the effect.',
      )} /></p>}
      {(effects.length > 0 || regenerations.length > 0 || powers > 0) && <div className="play-round-effects">{effects.map(({ id, source, unconsciousCause, alchemicalSource, key, sides, damage, damagePotency }, index) => {
        const label = source ? `${statusRules[id][language].name} · ${conditionSourceName({ source, unconsciousCause, alchemicalSource }, language === 'en')}` : statusRules[id][language].name
        const inputId = `play-round-effect-${index}`
        const damageIndex = damageOrder.get(key) ?? -1
        const moxieDie = damageChecks.find(({ source }) => source === damageIndex)?.sides
        const plot = plotArmor.find((choice) => choice.source === damageIndex)
        return <fieldset className="play-round-effect" key={key}>
          <legend>{label}</legend>
          {sides && <SelectField id={`${inputId}-die`} label={t(`Resultado do Cd${sides}`, `Cd${sides} result`)}
            value={results[key]?.roll ?? ''} options={integerOptions(1, sides)} onChange={(value) => change(key, 'roll', value)} />}
          {damage && damagePotency && <p className="quiet">{t(`Potência · +${damagePotency} por dado. O dado pode explodir.`,
            `Potency · +${damagePotency} per die. The die can explode.`)}</p>}
          {explodes[index] && <QuantityField id={`${inputId}-explosion`} label={t('Soma dos dados antes da Potência', 'Sum of dice before Potency')}
            min={sides! + 1} value={results[key]?.rolledDamage ?? ''} onChange={(value) => change(key, 'rolledDamage', value)} />}
          {damage === 'table' && <QuantityField id={`${inputId}-damage`} label={t('Dano final', 'Final damage')} min={0}
            value={results[key]?.damage ?? ''} onChange={(value) => change(key, 'damage', value)} />}
          {needsWeakDie[index] && <QuantityField id={`${inputId}-weak-die`} label={t('Resultado do dado extra da Fraqueza', 'Weakness extra damage die result')}
            min={1} value={results[key]?.weakDie ?? ''} onChange={(value) => change(key, 'weakDie', value)} />}
          {damage === 'countdown' && <details className="reference play-recovery-source">
            <summary>{t('Ajustar dano', 'Adjust damage')}</summary>
            <div className="play-tracker-body">
              <QuantityField id={`${inputId}-damage`} label={t('Dano final ajustado', 'Adjusted final damage')} min={0}
                value={results[key]?.damage ?? ''} onChange={(value) => change(key, 'damage', value)} />
            </div>
          </details>}
          <MoxieRollField id={`${inputId}-moxie`} sides={moxieDie} value={moxieResults[damageIndex] ?? ''}
            onChange={(value) => setMoxieResults((previous) => ({ ...previous, [damageIndex]: value }))} />
          {plot && <label className="check-field"><input type="checkbox" checked={plotArmorAfter.includes(damageIndex)}
            onChange={(event) => {
              const checked = event.target.checked
              setUsePlotArmorAfter((previous) => checked ? [...previous, damageIndex] : previous.filter((source) => source !== damageIndex))
            }} />{t(`Proteção do Enredo · 1 Sorte para recuperar ${plot.healed} PV`,
              `Plot Armor · Spend 1 Luck to recover ${plot.healed} HP`)}</label>}
        </fieldset>
      })}
        {regenerations.map((effect, index) => {
          const sides = regenerationSides(effect)
          const potency = regenerationPotency(effect)
          const first = healingDice[index]?.first ?? ''
          return <fieldset className="play-round-effect" key={index}>
            <legend>{t('Regeneração', 'Regeneration')}{regenerations.length > 1 && ` · ${index + 1}`}</legend>
            {potency > 0 && <p className="quiet">{t(`Potência · +${potency} PV por dado`, `Potency · +${potency} HP per die`)}</p>}
            <SelectField id={`play-regeneration-${index}`} label={t(`Cura · resultado do Cd${sides}`, `Healing · Cd${sides} result`)}
              value={first} options={integerOptions(1, sides)} onChange={(value) => changeHealing(index, { first: value, total: value })} />
            {potency > 0 && Number(first) === sides && <QuantityField id={`play-regeneration-total-${index}`}
              label={t(`Total do Cd${sides} com explosões`, `Cd${sides} total including explosions`)}
              min={sides} value={healingDice[index]?.total ?? ''} onChange={(value) => changeHealing(index, { total: value })} />}
          </fieldset>
        })}
        {powerResults.map(({ first }, index) => <fieldset className="play-round-effect" key={`overpower-${index}`}>
          <legend>{t('Poder avassalador', 'Overpowered')}{powers > 1 && ` · ${index + 1}`}</legend>
          <SelectField id={`play-overpower-first-${index}`} label={t('Primeiro resultado do Cd4!', 'First Cd4! result')}
            value={powerDice[index]?.first ?? ''} options={integerOptions(1, 4)}
            onChange={(value) => changePower(index, { first: value, total: '' })} />
          {first === 4 && <QuantityField id={`play-overpower-total-${index}`} label={t('Total com explosões', 'Total with explosions')}
            min={5} value={powerDice[index]?.total ?? ''} onChange={(value) => changePower(index, { total: value })} />}
          {state.sorcery?.doomed && first === 1 && <p className="warning" role="status">{t(
            'A contagem termina. O personagem morre e seu corpo é vaporizado.', 'The countdown ends. The character dies and their body is vaporized.',
          )}</p>}
        </fieldset>)}
      </div>}
      {suffocating && <div>
        <p className="quiet">{t('Sufocando. Ganhe 1 Fadiga se o d8 igualar ou superar sua Força.', 'Suffocating. Gain 1 Fatigue if the d8 meets or exceeds your Might.')}</p>
        <SelectField id="play-suffocation" label={t('Resultado do d8 de sufocamento', 'Suffocation d8 result')}
          value={airDie} options={integerOptions(1, 8)} onChange={setAirDie} disabled={current.dead || sheet.attributes.might === undefined} />
      </div>}
      {wardUpkeep.map(({ id, count, unwilling }, index) => <fieldset className="play-round-effect" key={id}>
        <legend>{t('Manter Escudo Arcano', 'Maintain Ward')}{wardUpkeep.length > 1 && ` · ${index + 1}`}</legend>
        <p className="quiet">{t(`Custo nesta rodada · ${count} Mana`, `Cost this round · ${count} Mana`)}</p>
        <SelectField id={`play-round-ward-${id}`} label={t('Decisão sobre Escudo Arcano', 'Ward decision')}
          value={wardResults[id]?.outcome ?? ''} options={[
            ...(unwilling ? [{ id: 'passed', name: t('Manter · teste bem-sucedido', 'Maintain · passed check') },
              { id: 'failed', name: t('Falha no teste', 'Failed check') }]
              : [{ id: 'mana', name: t('Manter', 'Maintain') }]),
            { id: 'end', name: t('Encerrar Concentração', 'End Focus') },
          ]} onChange={(value) => {
            const outcome = value === 'mana' || value === 'passed' || value === 'failed' || value === 'end' ? value : undefined
            setWardResults((previous) => {
              const next = { ...previous }
              if (outcome) next[id] = { outcome }
              else delete next[id]
              return next
            })
          }} />
        {current.focusNeedsAction && wardResults[id] && wardResults[id].outcome !== 'end' && <label className="check-field">
          <input type="checkbox" checked={!!wardResults[id].usesAction} onChange={(event) => {
            const usesAction = event.target.checked
            setWardResults((previous) => ({ ...previous, [id]: { ...previous[id], usesAction } }))
          }} />{t('Usar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}</label>}
      </fieldset>)}
      {potionUpkeep && <SelectField id="play-round-potion-focus"
        label={`${t('Concentração com Atordoado', 'Focus while Dazed')} · ${mindPotionName(potionUpkeep.family, language === 'en')}`}
        value={potionFocus ?? ''} options={[
          { id: 'action', name: t('Gastar uma ação para manter', 'Use an Action to maintain') },
          { id: 'end', name: t('Encerrar Concentração', 'End Focus') },
        ]} onChange={setPotionDecision} />}
      {elapsedOptions.length > 0 && <SelectField id="play-round-elapsed" label={t('Tempo transcorrido', 'Elapsed time')}
        value={selectedTime} blank={t('1 rodada', '1 round')} options={elapsedOptions} onChange={setTime} disabled={current.dead} />}
      <div className="play-tracker-buttons">
        <button className="button" type="button" disabled={!ready || current.dead || !between(elapsed, 1, Number.MAX_SAFE_INTEGER - round)}
          onClick={() => {
            act({ type: 'resolve-round', round, elapsed, effects: answers, suffocation: suffocating ? Number(airDie) : undefined,
              regeneration: healing, overpower: powerResults, wards, potionFocus,
              moxie: moxieChecks.length || plotArmorAfter.length ? { round: moxieRound, hits: checkedHits, plotArmorAfter } : undefined })
            setResults({})
            setAirDie('')
            setHealingDice([])
            setPowerDice([])
            setTime('')
            setWardResults({})
            setPotionDecision('')
            setMoxieResults({})
            setUsePlotArmorAfter([])
          }}>{elapsed === 1 ? t('Registrar rodada', 'Record round') : t('Registrar tempo', 'Record elapsed time')}</button>
      </div>
      {current.hp !== null && <PlayUtilityPotions sheet={sheet} current={current} act={act} group="breathing" />}
    </div>
  </details>
}
