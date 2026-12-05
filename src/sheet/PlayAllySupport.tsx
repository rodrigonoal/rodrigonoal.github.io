import { useState } from 'react'
import { statusRules } from '../catalog/status'
import { rallyConditions } from '../domain/assist-play'
import type { Character } from '../domain/character'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { studiedCount } from '../domain/study-play'
import { integerOptions, SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayGuardianAngel } from './PlayGuardianAngel'

export function PlayAllySupport({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [effect, setEffect] = useState('')
  const [condition, setCondition] = useState('')
  const [incomingExpiry, setIncomingExpiry] = useState('')
  const [outgoingExpiry, setOutgoingExpiry] = useState('')
  const [given, setGiven] = useState<number>()
  const [received, setReceived] = useState<'rally' | 'sage'>()
  const canAct = !current.dead && !current.conditions.has('incapacitated')
  const hasRally = sheet.countPerk('rally') > 0
  const hasSage = sheet.countPerk('sage') > 0
  const removable = rallyConditions.filter((id) => state.conditions.includes(id) || state.effects?.some((entry) => entry.id === id))
  const remove = removable.find((id) => id === condition)
  const expiry = (shifts: number) => t(shifts === 1 ? '1 Jornada' : `${shifts} Jornadas`, shifts === 1 ? '1 Shift' : `${shifts} Shifts`)
  const outgoing = state.studyDice?.flatMap((quantity, index) => quantity ? [{ id: String(index + 1), name: `${quantity}d6 · ${expiry(index + 1)}` }] : []) ?? []
  const give = outgoing.find(({ id }) => id === outgoingExpiry) ?? (outgoing.length === 1 ? outgoing[0] : undefined)
  const canReceiveRally = !current.dead && current.luck !== null && (current.luck < Number.MAX_SAFE_INTEGER || !!remove)
  const canReceiveStudy = !current.dead && !!incomingExpiry && studiedCount(state.studyDice) < Number.MAX_SAFE_INTEGER

  return <details className="reference play-tracker-panel">
    <summary>{t('Apoio entre aliados', 'Ally support')}</summary>
    <div className="play-tracker-body">
      <PlayGuardianAngel sheet={sheet} state={state} current={current} act={act} />
      {hasRally && <fieldset className="play-round-effect">
        <legend>{t('Brado retumbante', 'Rally')}</legend>
        <p className="mechanics"><MechanicalText text={t(
          'Uma vez por Jornada, use uma Ação para dar 1 Sorte a cada aliado e remover Enfeitiçado ou Amedrontado de quem estiver afetado.',
          'Once per Shift, use an Action to grant each ally 1 Luck and end Charmed or Frightened on affected allies.',
        )} /></p>
        {state.rallyUsed ? <p role="status">{t('Brado usado nesta Jornada. Cada aliado registra o benefício na própria ficha.',
          'Rally used this Shift. Each ally records the benefit on their own sheet.')}</p>
          : <button className="button" type="button" disabled={!canAct} onClick={() => act({ type: 'rally' })}>
            {t('Usar Brado retumbante', 'Use Rally')}</button>}
      </fieldset>}
      {hasSage && <fieldset className="play-round-effect">
        <legend>{t('Sábio', 'Sage')}</legend>
        <p className="mechanics"><MechanicalText text={t(
          'Use uma Ação ou abra mão do Movimento para dar 1 dado de Estudo a um aliado que veja ou ouça você.',
          'Use an Action or skip your Move to give 1 Studied die to an ally who can see or hear you.',
        )} /></p>
        {outgoing.length > 0 && <SelectField id="play-sage-give" label={t('Dado de Estudo a entregar', 'Studied die to give')}
          value={give?.id ?? ''} options={outgoing} onChange={setOutgoingExpiry} />}
        <button className="button" type="button" disabled={!canAct || !give} onClick={() => {
          if (!give) return
          const shifts = Number(give.id)
          act({ type: 'give-study', shifts })
          setGiven(shifts)
          setOutgoingExpiry('')
        }}>{t('Entregar dado de Estudo', 'Give a Studied die')}</button>
        {given && <p role="status">{t(`Dado entregue · expira em ${expiry(given)}`, `Studied die given · expires in ${expiry(given)}`)}</p>}
      </fieldset>}
      <SelectField id="play-ally-effect" label={t('Efeito recebido de um aliado', 'Effect received from an ally')} value={effect}
        options={[{ id: 'rally', name: t('Brado retumbante', 'Rally') }, { id: 'sage', name: t('Dado de Estudo de Sábio', 'Studied die from Sage') }]}
        onChange={(value) => { setEffect(value); setCondition(''); setIncomingExpiry(''); setReceived(undefined) }} />
      {effect === 'rally' && <>
        {removable.length > 0 && <SelectField id="play-rally-condition" label={t('Condição removida pelo Brado', 'Status ended by Rally')}
          value={remove ?? ''} blank={t('Nenhuma', 'None')} options={removable.map((id) => ({ id, name: statusRules[id][language].name }))}
          onChange={setCondition} />}
        <button className="button" type="button" disabled={!canReceiveRally} onClick={() => {
          act({ type: 'receive-rally', condition: remove })
          setCondition('')
          setReceived('rally')
        }}>{t('Receber Brado · +1 Sorte', 'Receive Rally · +1 Luck')}</button>
      </>}
      {effect === 'sage' && <>
        <SelectField id="play-sage-receive" label={t('Jornadas até o dado expirar', 'Shifts until the die expires')}
          value={incomingExpiry} options={integerOptions(1, 4)} onChange={setIncomingExpiry} />
        <button className="button" type="button" disabled={!canReceiveStudy} onClick={() => {
          act({ type: 'receive-study', shifts: Number(incomingExpiry) })
          setIncomingExpiry('')
          setReceived('sage')
        }}>{t('Receber dado de Estudo', 'Receive Studied die')}</button>
      </>}
      {received && <p role="status">{received === 'rally' ? t('Brado recebido.', 'Rally received.')
        : t('Dado de Estudo recebido.', 'Studied die received.')}</p>}
    </div>
  </details>
}
