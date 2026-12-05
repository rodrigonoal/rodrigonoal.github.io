import { useState } from 'react'
import type { Character } from '../domain/character'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { downtimeBlock } from '../domain/play'
import { eurekaMargin, studiedCount } from '../domain/study-play'
import { roundsPer } from '../domain/condition-effects'
import { QuantityField, SelectField } from './controls'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayResearch } from './PlayResearch'
import type { ResearchAccess } from './PlayResearch'

export function PlayStudy({ sheet, state, current, act, research }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void; research: ResearchAccess
}) {
  const t = useT()
  const [picked, setPicked] = useState('')
  const [total, setTotal] = useState('')
  const count = studiedCount(state.studyDice)
  const studyGain = 1 + sheet.countPerk('bookworm')
  const eureka = sheet.heroClass?.id === 'alchemist' ? eurekaMargin(sheet.level) : null
  const diplomat = sheet.countPerk('diplomat') > 0
  const checks = [
    ...(eureka !== null ? [{ id: 'craft' as const, name: t('Eureca · Ofício', 'Eureka · Craft'), margin: eureka }] : []),
    ...(diplomat ? [{ id: 'leadership' as const, name: t('Diplomata · Liderança', 'Diplomat · Leadership'), margin: 10 }] : []),
  ]
  const check = checks.find(({ id }) => id === picked) ?? checks[0]
  const difficulty = sheet.skillList.find(({ id }) => id === check?.id)?.difficulty
  const minimum = check && typeof difficulty === 'number' ? difficulty + check.margin : undefined
  const canAct = !current.dead && !current.conditions.has('incapacitated')
  const passed = canAct && minimum !== undefined && total !== '' && Number.isSafeInteger(Number(total)) && Number(total) >= minimum
    && (check.id !== 'leadership' || !state.diplomatUsed)

  return <details className="reference play-recovery-source">
    <summary>{t('Estudo', 'Study')}{count > 0 && ` · ${count}d6`}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Estude por uma Jornada para ganhar um dado de Estudo. Gaste um dado para ter Vantagem em um teste de d20. Cada dado expira após quatro Jornadas.',
        'Study for a Shift to gain a Studied die. Spend a die to gain Favor on a d20 roll. Each die expires after four Shifts.',
      )} /></p>
      {count > 0 && <p className="quiet">{t('Expiração', 'Expiry')} · {state.studyDice!.flatMap((quantity, index) => quantity ? [
        index === 0 ? t(`${quantity}d6 em 1 Jornada`, `${quantity}d6 in 1 Shift`)
          : t(`${quantity}d6 em ${index + 1} Jornadas`, `${quantity}d6 in ${index + 1} Shifts`),
      ] : []).join(' · ')}</p>}
      <div className="play-tracker-buttons">
        <button className="button" type="button" disabled={!canAct || !!downtimeBlock(state, current, roundsPer.shift)} onClick={() => act({ type: 'next-shift', activity: 'study' })}>
          {t(`Concluir Jornada de Estudo · +${studyGain}d6`, `Finish a Shift of Study · +${studyGain}d6`)}</button>
        <button className="button" type="button" disabled={current.dead || count === 0} onClick={() => act({ type: 'spend-study' })}>
          {t('Gastar 1 dado de Estudo', 'Spend 1 Studied die')}</button>
      </div>
      <PlayResearch research={research} method="study" sheet={sheet} current={current} />
      {checks.length > 1 && <SelectField id="play-study-trigger" label={t('Origem do dado', 'Die source')} value={check?.id ?? ''}
        options={checks} onChange={(value) => { setPicked(value); setTotal('') }} />}
      {check && minimum !== undefined && <>
        <p className="quiet">{check.id === 'craft' ? t(`Eureca · ganhe 1d6 com resultado final de ${minimum} ou mais em Ofício.`,
          `Eureka · gain 1d6 with a final Craft result of ${minimum} or higher.`)
          : t(`Diplomata · ganhe 1d6 se obtiver ${minimum} ou mais em Liderança ao negociar uma trégua ou encerrar o combate pacificamente.`,
            `Diplomat · gain 1d6 with ${minimum} or higher on Leadership to parley or end combat peacefully.`)}</p>
        {check.id === 'leadership' && state.diplomatUsed && <p className="quiet">{t('Diplomata já foi usado nesta Jornada.',
          'Diplomat has been used this Shift.')}</p>}
        <QuantityField id="play-study-roll" label={t('Resultado final confirmado na mesa', 'Final result confirmed at the table')}
          min={0} value={total} onChange={setTotal} />
        <div className="play-tracker-buttons"><button className="button" type="button" disabled={!passed} onClick={() => {
          act({ type: 'study-check', skill: check.id, total: Number(total) })
          setTotal('')
        }}>{t('Registrar ganho de 1 dado de Estudo', 'Record gain of 1 Studied die')}</button></div>
      </>}
    </div>
  </details>
}
