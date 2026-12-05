import { useState } from 'react'
import { controlledBeing, controlTargetName, controlTargets, isControlOutcome, isControlPotion, isControlTarget, mindPotionName, perceptionBenefit, targetLabelLimit } from '../domain/mind-potions'
import type { ControlOutcome, ControlPotionFamily } from '../domain/mind-potions'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { SelectField } from './controls'

export function PlayMindFocus({ state, current, act }: {
  state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [picked, setPicked] = useState<ControlPotionFamily>()
  const [target, setTarget] = useState('')
  const [label, setLabel] = useState('')
  const [visible, setVisible] = useState(false)
  const [usesAction, setUsesAction] = useState(false)
  const [outcome, setOutcome] = useState('')
  const [last, setLast] = useState<{ family: ControlPotionFamily; outcome: Exclude<ControlOutcome, 'passed'> }>()
  const { mindPotions } = current.potions
  const { potionFocus } = current
  const espAvailable = mindPotions.some(({ family }) => family === 'esp') && potionFocus?.family !== 'esp'
  const controls = mindPotions.flatMap(({ family }) =>
    isControlPotion(family) && !state.controlAttempts?.includes(family) ? [family] : [])
  const selected = picked && controls.includes(picked) ? picked : controls.length === 1 ? controls[0] : undefined
  const targetKinds = selected ? controlTargets[selected] : []
  const targetKind = selected && isControlTarget(selected, target) ? target : targetKinds.length === 1 ? targetKinds[0] : undefined
  const will = current.saves.find(({ id }) => id === 'will')?.difficulty
  const mayFocus = current.canFocus && (!current.focusNeedsAction || usesAction)
  const confirm = mayFocus && selected && targetKind && visible && isControlOutcome(outcome)
    && (outcome === 'immune' || will !== null && will !== undefined)
  const clearTarget = () => { setTarget(''); setLabel(''); setVisible(false); setOutcome('') }

  if (!espAvailable && !controls.length && !potionFocus && !state.controlAttempts?.length) return null

  return <div className="play-tracker-body">
    {potionFocus && <div className="play-tracker-buttons">
      <p className="mechanics" role="status">
        <strong>{mindPotionName(potionFocus.family, english)}</strong> · {potionFocus.family === 'esp'
          ? perceptionBenefit('esp', english)
          : <>{controlledBeing(potionFocus, english)} · {t('Encantado sob seu controle', 'Charmed under your control')}</>}
      </p>
      <button className="button" type="button" onClick={() => act({ type: 'end-potion-focus' })}>
        {t('Encerrar Concentração da poção', 'End potion Focus')}</button>
    </div>}
    {(espAvailable || controls.length > 0) && <>
      <p className="quiet">{t('Concentrar-se em uma poção encerra a Concentração em outros efeitos.',
        'Focusing on a potion ends Focus on other effects.')}</p>
      {current.focusNeedsAction && <label className="check-field"><input type="checkbox" checked={usesAction}
        onChange={(event) => setUsesAction(event.target.checked)} />
        {t('Gastar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}</label>}
    </>}
    {espAvailable && <div className="play-tracker-buttons">
      <button className="button" type="button" disabled={!mayFocus} onClick={() => {
        act({ type: 'focus-esp', usesAction })
        setUsesAction(false)
      }}>{t('Ativar Telepatia', 'Activate Telepathy')}</button>
    </div>}
    {state.controlAttempts?.filter((family) => family !== potionFocus?.family).map((family) => <p className="quiet" key={family}>
      {mindPotionName(family, english)} · {last?.family === family && last.outcome === 'immune' ? t('alvo imune', 'immune target')
        : last?.family === family ? t('falha no teste', 'failed Save') : t('alvo já escolhido', 'target already chosen')}</p>)}
    {controls.length > 0 && <fieldset className="play-round-effect">
      <legend>{t('Escolher alvo de Controle', 'Choose control target')}</legend>
      <p className="mechanics"><MechanicalText text={t(
        'Escolha um ser visível do tipo indicado, depois registre seu teste de Vontade. Em caso de sucesso, o alvo fica Encantado e sob seu controle. Ele recusa ordens que o prejudiquem claramente.',
        'Choose a visible being of the listed type, then record your Will Save. On a success, the target is Charmed and under your control. It refuses commands that clearly harm it.',
      )} /></p>
      {controls.length > 1 ? <SelectField id="play-control-potion" label={t('Poção de Controle ativa', 'Active Control potion')}
        value={selected ?? ''} options={controls.map((family) => ({ id: family, name: mindPotionName(family, english) }))}
        onChange={(value) => { setPicked(isControlPotion(value) ? value : undefined); clearTarget() }} disabled={!current.canFocus} />
        : <p className="quiet">{mindPotionName(controls[0], english)}</p>}
      {selected && <>
        {targetKinds.length > 1 && <SelectField id="play-control-target" label={t('Tipo do alvo', 'Target type')}
          value={targetKind ?? ''} options={targetKinds.map((id) => ({ id, name: controlTargetName(id, english) }))}
          onChange={setTarget} disabled={!current.canFocus} />}
        <label className="field" htmlFor="play-control-name"><span>{t('Identificação do alvo (opcional)', 'Target name (optional)')}</span>
          <input id="play-control-name" type="text" value={label} maxLength={targetLabelLimit}
            onChange={(event) => setLabel(event.target.value)} disabled={!current.canFocus} />
        </label>
        <label className="check-field"><input type="checkbox" checked={visible} disabled={!current.canFocus}
          onChange={(event) => setVisible(event.target.checked)} />{t('Vejo o alvo', 'I can see the target')}</label>
        <SelectField id="play-control-will" label={t(`Resultado de Vontade · ${will ?? '—'}`, `Will Save outcome · ${will ?? '—'}`)}
          value={outcome} options={[
            { id: 'passed', name: t('Passei', 'Passed') },
            { id: 'failed', name: t('Falhei', 'Failed') },
            { id: 'immune', name: t('Alvo imune a Encantado', 'Target immune to Charmed') },
          ]}
          onChange={setOutcome} disabled={!current.canFocus} />
        <div className="play-tracker-buttons"><button className="button" type="button" disabled={!confirm}
          onClick={() => {
            if (!selected || !targetKind || !isControlOutcome(outcome)) return
            act({ type: 'control-potion-target', target: { family: selected, target: targetKind, label: label.trim() || undefined },
              visible, outcome, usesAction })
            clearTarget()
            setLast(outcome === 'passed' ? undefined : { family: selected, outcome })
            setUsesAction(false)
          }}>{t('Registrar teste de Controle', 'Record Control Save')}</button></div>
      </>}
    </fieldset>}
  </div>
}
