import { useState } from 'react'
import { spellById } from '../domain/abilities'
import type { Character } from '../domain/character'
import type { PlayAction, playResources } from '../domain/play'
import { SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function focusedSpellName(language: ReturnType<typeof useLanguage>, spell: ReturnType<typeof playResources>['focuses'][number]) {
  if (!spell.additionalEffect) return displayName(language, spell)
  return spell.primaryInactive ? displayName(language, spell.additionalEffect)
    : `${displayName(language, spell)} + ${displayName(language, spell.additionalEffect)}`
}

export function PlayFocus({ sheet, current, act }: {
  sheet: Character; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [usesAction, setUsesAction] = useState(false)
  const [maintenanceSpell, setMaintenanceSpell] = useState('')
  const [outcome, setOutcome] = useState('')
  const { focuses, preparedFocuses, focusUsed, focusLimit, focusNeedsAction, canFocus } = current
  const focusIds = focuses.map(({ id }) => id)
  const selfPolymorph = current.selfPolymorph && focusIds.includes('polymorph')
  const singleFocus = focusLimit === 1
  const selectingCurrent = singleFocus && !preparedFocuses.length
  const enabled = canFocus && (!focusNeedsAction || usesAction)
  const eligible = sheet.spells.map(({ entry }) => entry).filter(({ id }) => singleFocus || !focusIds.includes(id))
  const maintainable = focuses.filter(({ id }) => !current.wards.some(({ focus }) => focus === id))
  const chosen = maintainable.find(({ id }) => id === maintenanceSpell) ?? (maintainable.length === 1 ? maintainable[0] : undefined)

  if (!sheet.spells.length && !preparedFocuses.length) return null

  return <div className="play-focus">
    {focusNeedsAction && <label className="check-field">
      <input type="checkbox" checked={usesAction} onChange={(event) => setUsesAction(event.target.checked)} />
      {t('Gastar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}
    </label>}
    {!singleFocus && <>
      <p className="quiet">{t(`Feitiços em Concentração · ${focusUsed} / ${focusLimit}`, `Focused spells · ${focusUsed} / ${focusLimit}`)}</p>
      {focuses.length > 0 && <ul className="play-status-list">
        {focuses.map((spell) => <li className="play-focus-effect" key={spell.id}>
          <strong>{focusedSpellName(language, spell)}</strong>
          <button className="text-button play-focus-release" type="button"
            aria-label={t(`Encerrar Concentração · ${focusedSpellName(language, spell)}`, `End Focus · ${focusedSpellName(language, spell)}`)}
            onClick={() => act({ type: 'release-focus', spell: spell.id })}>
            {t('Encerrar', 'End')}
          </button>
        </li>)}
      </ul>}
    </>}
    {preparedFocuses.length > 0 && <ul className="play-status-list" aria-label={t('Preparos em Concentração', 'Focused preparations')}>
      {preparedFocuses.map(({ id, spell, label }) => <li className="play-focus-effect" key={id}>
        <strong>{displayName(language, spellById.get(spell)!)} · {label}</strong>
        <button className="text-button play-focus-release" type="button" onClick={() => act({ type: 'remove-preparation', id })}>
          {t('Encerrar preparo', 'End preparation')}
        </button>
      </li>)}
    </ul>}
    <SelectField id="play-focus" label={selectingCurrent ? t('Feitiço em Concentração', 'Focused spell')
      : singleFocus ? t('Trocar Concentração', 'Replace Focus') : t('Iniciar Concentração', 'Start Focus')}
      value={selectingCurrent ? focusIds[0] ?? '' : ''} disabled={!enabled || current.gaseous || !singleFocus && focusUsed >= focusLimit}
      blank={selectingCurrent ? t('Nenhum', 'None') : t('Selecione', 'Select')} options={eligible.map((spell) => ({
        id: spell.id, name: displayName(language, spell),
      }))} onChange={(spell) => {
        act({ type: 'focus', spell: spell || undefined, usesAction })
        setUsesAction(false)
      }} />
    {singleFocus && (focusNeedsAction || current.gaseous) && focuses[0] && <button className="text-button play-focus-release" type="button"
      onClick={() => act({ type: 'release-focus', spell: focuses[0].id })}>{t('Encerrar Concentração', 'End Focus')}</button>}
    {selfPolymorph && <p className="quiet">{t('Sua Metamorfose mantém a Concentração sem gastar Mana.',
      'Your own Polymorph maintains Focus without spending Mana.')}</p>}
    {maintainable.length > 0 && !selfPolymorph && <details className="reference play-recovery-source">
      <summary>{t('Manutenção de Concentração', 'Focus maintenance')}</summary>
      <div className="play-tracker-body">
        <p className="mechanics"><MechanicalText text={t(
          'Registre a manutenção quando a regra pedir. Contra alvos involuntários, gaste 1 Mana e passe no teste de conjuração a cada rodada e na primeira vez na rodada em que um ser involuntário se tornar alvo. Sem Mana suficiente, a Concentração acaba.',
          'Record maintenance when the rule calls for it. Against unwilling targets, spend 1 Mana and pass a Cast Check each round and the first time in the round an unwilling being becomes a target. Focus ends if you cannot pay.',
        )} /></p>
        {maintainable.length > 1 && <SelectField id="play-maintenance-spell" label={t('Feitiço a manter', 'Spell to maintain')}
          value={chosen?.id ?? ''} options={maintainable.map((spell) => ({ id: spell.id, name: focusedSpellName(language, spell) }))}
          onChange={setMaintenanceSpell} />}
        <SelectField id="play-maintenance-outcome" label={t('Manutenção exigida', 'Maintenance required')}
          value={outcome} options={[
            { id: 'mana', name: t('1 Mana', '1 Mana') },
            { id: 'passed', name: t('1 Mana e teste bem-sucedido', '1 Mana and passed check') },
            { id: 'failed', name: t('1 Mana e teste malsucedido', '1 Mana and failed check') },
          ]} onChange={setOutcome} />
        <div className="play-tracker-buttons"><button className="button" type="button" disabled={!enabled || !chosen || !outcome}
          onClick={() => {
            if (!chosen || (outcome !== 'mana' && outcome !== 'passed' && outcome !== 'failed')) return
            act({ type: 'maintain-focus', spell: chosen.id, outcome, usesAction })
            setOutcome('')
            setUsesAction(false)
          }}>{t('Resolver manutenção', 'Resolve maintenance')}</button></div>
      </div>
    </details>}
  </div>
}
