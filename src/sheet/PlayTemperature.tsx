import { useState } from 'react'
import type { Character } from '../domain/character'
import { iceSkinFits, temperatures } from '../domain/journey-play'
import type { Temperature } from '../domain/journey-play'
import type { PlayAction, playResources } from '../domain/play'
import { SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { formatSessionTime } from './session-time'

export function PlayTemperature({ sheet, current, act }: {
  sheet: Character; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [temperature, setTemperature] = useState<Temperature>()
  const [outcome, setOutcome] = useState('')
  const [result, setResult] = useState<'passed' | 'failed'>()
  const [dose, setDose] = useState('')
  const carried = sheet.gear.lines.find(({ key }) => key === 'ice-skin')?.carried ?? 0
  const remaining = current.potions.iceSkinRounds
  const protectedNow = temperature !== undefined && current.temperature[temperature]
  const endure = current.saves.find(({ id }) => id === 'endure')?.difficulty
  const fits = iceSkinFits(current.size)

  return <details className="reference play-recovery-source">
    <summary>{t('Frio e calor intensos', 'Extreme heat and cold')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Registre o teste de Fortitude quando a mesa pedir. Em geral, faça um teste por Jornada de exposição. Em temperaturas extremas, os testes podem ser mais frequentes. Se falhar, ganhe 1 Fadiga.',
        'Record the Endure Save when the table calls for it. Usually, make one Save per Shift of exposure. Extreme temperatures may call for more frequent Saves. On a failure, gain 1 Fatigue.',
      )} /></p>
      <SelectField id="play-temperature" label={t('Temperatura', 'Temperature')} value={temperature ?? ''}
        options={[
          { id: 'cold', name: t('Frio intenso', 'Bitter Cold') },
          { id: 'heat', name: t('Calor sufocante', 'Sweltering Heat') },
        ]} onChange={(value) => {
          setTemperature(temperatures.find((id) => id === value))
          setOutcome('')
          setResult(undefined)
        }} disabled={current.dead} />
      {temperature && (protectedNow
        ? <p className="quiet" role="status">{t('Protegido nesta temperatura. Você passa automaticamente no teste.',
          'Protected from this temperature. You pass the Save automatically.')}</p>
        : <SelectField id="play-temperature-outcome" label={t(`Resultado de Fortitude · ${endure ?? '—'}`, `Endure outcome · ${endure ?? '—'}`)}
          value={outcome} options={[
            { id: 'passed', name: t('Passei', 'Passed') },
            { id: 'failed', name: t('Falhei · +1 Fadiga', 'Failed · +1 Fatigue') },
          ]} onChange={setOutcome} disabled={current.dead} />)}
      {temperature && !protectedNow && <div className="play-tracker-buttons"><button className="button" type="button"
        disabled={current.dead || !outcome} onClick={() => {
          if (outcome !== 'passed' && outcome !== 'failed') return
          act({ type: 'temperature-save', temperature, outcome })
          setOutcome('')
          setResult(outcome)
        }}>{t('Registrar teste de temperatura', 'Record temperature Save')}</button></div>}
      {result && <p className="quiet" role="status">{result === 'failed' ? t('Falha registrada.', 'Failure recorded.')
        : t('Sucesso registrado.', 'Success recorded.')}</p>}
      <details className="reference play-recovery-source">
        <summary>{t('Pele de Gelo', 'Ice Skin')}</summary>
        <div className="play-tracker-body">
          <p className="mechanics"><MechanicalText text={t('Uma dose protege um ser Médio ou menor de frio intenso por uma Jornada.',
            'One dose protects a Medium or smaller being against Bitter Cold for one Shift.')} /></p>
          {remaining > 0 && <p className="quiet" role="status">{t('Tempo restante', 'Time left')} · {formatSessionTime(remaining, english)}</p>}
          {!fits && <p className="quiet">{t('Sua forma atual é grande demais para uma dose.', 'Your current form is too large for one dose.')}</p>}
          <SelectField id="play-ice-skin-source" label={t('Origem de Pele de Gelo', 'Source of Ice Skin')}
            value={dose} options={[
              ...(carried ? [{ id: 'carried', name: t(`Da carga · ${carried}`, `Carried · ${carried}`) }] : []),
              { id: 'provided', name: t('Recebida na mesa', 'Provided at the table') },
            ]} onChange={setDose} disabled={current.dead || !fits} />
          <div className="play-tracker-buttons"><button className="button" type="button"
            disabled={current.dead || !fits || !dose || dose === 'carried' && !carried} onClick={() => {
              act({ type: 'utility-potion', potion: { family: 'ice-skin' }, carried: dose === 'carried' })
              setDose('')
            }}>{t('Aplicar Pele de Gelo', 'Apply Ice Skin')}</button></div>
        </div>
      </details>
    </div>
  </details>
}
