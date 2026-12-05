import { useState } from 'react'
import { guardianAttacks } from '../domain/assist-play'
import type { GuardianAttack } from '../domain/assist-play'
import type { Character } from '../domain/character'
import { guardianAttackPreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function PlayGuardianAngel({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [picked, setPicked] = useState('')
  const [ammo, setAmmo] = useState('')
  const [outcome, setOutcome] = useState<GuardianAttack['outcome']>()
  const [critical, setCritical] = useState<GuardianAttack['critical']>()
  const [favor, setFavor] = useState<boolean>()
  if (!sheet.countPerk('guardian-angel')) return null
  const weapons = guardianAttacks(sheet, current.beast, current.potions.giantStrengthRounds > 0)
  const selected = weapons.find(({ id }) => id === picked) ?? (weapons.length === 1 ? weapons[0] : undefined)
  const ammunition = selected?.ammo.find(({ key }) => key === ammo)
    ?? (selected?.ammo.length === 1 ? selected.ammo[0] : undefined)
  const action = selected && outcome ? { type: 'guardian-angel' as const, weapon: selected.id, ammo: ammunition?.key, outcome, critical } : undefined
  const ready = action && guardianAttackPreview(state, sheet, action, current)

  return <fieldset className="play-round-effect">
    <legend>{t('Anjo da guarda', 'Guardian Angel')}</legend>
    <p className="mechanics"><MechanicalText text={t(
      'Uma vez por rodada, quando um inimigo escolher um aliado como alvo, gaste 1 Sorte para atacar esse inimigo. Se acertar, o aliado tem Vantagem na resistência contra o ataque que provocou a reação.',
      'Once per Round, when an enemy targets an ally, spend 1 Luck to attack that enemy. On a hit, your ally has Favor on the Save against the triggering attack.',
    )} /></p>
    {state.guardianUsed ? <p className="quiet">{t('Anjo da guarda já usado nesta rodada.', 'Guardian Angel used this Round.')}</p> : <>
      <SelectField id="play-guardian-weapon" label={t('Ataque de reação', 'Reaction attack')} value={selected?.id ?? ''}
        options={weapons.map(({ id, name, original }) => ({ id, name: language === 'en' ? original : name }))}
        onChange={(value) => { setPicked(value); setAmmo(''); setOutcome(undefined); setCritical(undefined) }} />
      {selected?.needsAmmo && (selected.ammo.length ? <SelectField id="play-guardian-ammo" label={t('Munição da reação', 'Reaction ammunition')}
        value={ammunition?.key ?? ''} options={selected.ammo.map(({ key, item, carried }) => ({
          id: key, name: `${displayName(language, item)} · ${carried}`,
        }))} onChange={setAmmo} /> : <p className="quiet">{t('Esse ataque precisa de munição na carga.', 'This attack requires carried ammunition.')}</p>)}
      {selected && <SelectField id="play-guardian-result" label={t('Resultado de Anjo da guarda', 'Guardian Angel result')} value={outcome ?? ''}
        options={[
          { id: 'hit', name: t('Acerto', 'Hit') }, { id: 'miss', name: t('Falha', 'Miss') }, { id: 'kill', name: t('Abate', 'Kill') },
        ]} onChange={(value) => {
          setOutcome(value === 'hit' || value === 'miss' || value === 'kill' ? value : undefined)
          setCritical(undefined)
        }} />}
      {outcome && outcome !== 'miss' && <SelectField id="play-guardian-crit" label={t('Benefício do crítico', 'Critical benefit')}
        value={critical ?? ''} blank={t('Sem crítico', 'No critical')} options={[
          { id: 'luck', name: t('Ganhar 1 Sorte', 'Gain 1 Luck') },
          { id: 'damage', name: t('Somar atributo ao dano', 'Add Stat to damage') },
        ]} onChange={(value) => setCritical(value === 'luck' || value === 'damage' ? value : undefined)} />}
      <button className="button" type="button" disabled={!ready} onClick={() => {
        if (!action || !ready) return
        act(action)
        setFavor(action.outcome !== 'miss')
        setOutcome(undefined)
        setCritical(undefined)
      }}>{t('Registrar reação · 1 Sorte', 'Record reaction · 1 Luck')}</button>
    </>}
    {favor !== undefined && state.guardianUsed && <p role="status">{favor
      ? t('O aliado tem Vantagem na resistência contra o ataque.', 'Your ally has Favor on the Save against the attack.')
      : t('Falha registrada. A ação gastou 1 Sorte.', 'Miss recorded. The Action spent 1 Luck.')}</p>}
  </fieldset>
}
