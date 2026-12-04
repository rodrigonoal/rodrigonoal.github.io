import { useState } from 'react'
import type { ReactNode } from 'react'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import { playResources, trackedConditions } from '../domain/play'
import type { PlayAction, PlayState, TrackedCondition } from '../domain/play'
import { ResourceStrip } from './CharacterHeader'
import { QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function PlayResources({ sheet, state, act, children }: {
  sheet: Character; state: PlayState; act: (action: PlayAction) => void; children?: ReactNode
}) {
  const language = useLanguage()
  const t = useT()
  const current = playResources(state, sheet)
  const { hp, maxHp, mana, luck, dead, conditions, focus, rushBlocked, canFocus } = current
  const [hpAmount, setHpAmount] = useState('1')
  const [manaAmount, setManaAmount] = useState('1')
  const [condition, setCondition] = useState<TrackedCondition | ''>('')
  const damage = Number(hpAmount)
  const manaChange = Number(manaAmount)
  const validDamage = Number.isSafeInteger(damage) && damage > 0
  const validMana = Number.isSafeInteger(manaChange) && manaChange > 0
  const useStamina = sheet.countPerk('endless-stamina') > 0
  const statusOptions = trackedConditions.filter((id) => !state.conditions.includes(id))
    .map((id) => ({ id, name: statusRules[id][language].name }))
    .sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))
  const activeStatuses = [...conditions].map((id) => ({ id, ...statusRules[id][language] }))
  const visibleStatuses = activeStatuses.filter(({ id }) => state.conditions.includes(id) || id === 'restrained' && sheet.gear.restrained)

  return <section className="play-tracker" aria-label={t('Acompanhar a sessão', 'Track the session')}>
    <ResourceStrip sheet={sheet} current={current} fatigue={state.fatigue} />
    {dead && <p className="warning" role="status">{t('Personagem a 0 PV.', 'Character at 0 HP.')}</p>}
    {state.plotArmorPending && state.plotArmor && dead && <div className="play-tracker-buttons">
      <button className="button" type="button" onClick={() => act({ type: 'plot-armor' })}>
        {t('Usar Proteção do Enredo', 'Use Plot Armor')}
      </button>
      <button className="text-button" type="button" onClick={() => act({ type: 'accept-death' })}>
        {t('Encerrar resolução da queda', 'Resolve the fall')}
      </button>
    </div>}
    {rushBlocked && <p className="quiet play-tracker-note">{t('Correr indisponível.', 'Rush unavailable.')}</p>}
    {(visibleStatuses.length > 0 || focus) && <ul className="play-status-summary" aria-label={t('Efeitos ativos', 'Active effects')}>
      {visibleStatuses.map(({ id, name }) => <li key={id}>{name}</li>)}
      {focus && <li>{t('Concentração', 'Focus')} · {displayName(language, focus)}</li>}
    </ul>}
    <div className="play-tracker-panels">
      <details className="reference play-tracker-panel">
        <summary>{t('Ajustar recursos', 'Adjust resources')}</summary>
        <div className="play-tracker-body">
          {hp !== null && <div>
            <QuantityField label={t('PV a ajustar', 'HP to adjust')} min={1} value={hpAmount} onChange={setHpAmount} />
            <p className="quiet">{t('Registre o valor final de dano ou cura confirmado na mesa.', 'Record the final damage or healing confirmed at the table.')}</p>
            <div className="play-tracker-buttons">
              <button className="button" type="button" disabled={dead || !validDamage} onClick={() => act({ type: 'damage', amount: damage })}>{t('Sofrer dano', 'Take damage')}</button>
              <button className="button" type="button" disabled={dead || hp === maxHp || !validDamage} onClick={() => act({ type: 'heal', amount: damage })}>{t('Curar PV', 'Heal HP')}</button>
              {dead && maxHp !== 0 && <button className="button" type="button" disabled={!validDamage || state.plotArmorPending}
                onClick={() => act({ type: 'revive', amount: damage })}>{t('Registrar retorno à vida', 'Record revival')}</button>}
            </div>
          </div>}
          {mana !== null && <div>
            <QuantityField label={t('Mana a ajustar', 'Mana to adjust')} min={1} value={manaAmount} onChange={setManaAmount} />
            <div className="play-tracker-buttons">
              <button className="button" type="button" disabled={dead || !validMana || manaChange > mana} onClick={() => act({ type: 'spend-mana', amount: manaChange })}>{t('Gastar Mana', 'Spend Mana')}</button>
              <button className="button" type="button" disabled={dead || !validMana || mana === sheet.mana} onClick={() => act({ type: 'restore-mana', amount: manaChange })}>{t('Recuperar Mana', 'Recover Mana')}</button>
            </div>
          </div>}
          <div className="play-tracker-buttons">
            <button className="button" type="button" disabled={dead || !luck} onClick={() => act({ type: 'luck', delta: -1 })}>{t('Gastar 1 Sorte', 'Spend 1 Luck')}</button>
            <button className="button" type="button" disabled={dead || luck === null || luck === Number.MAX_SAFE_INTEGER} onClick={() => act({ type: 'luck', delta: 1 })}>{t('Ganhar 1 Sorte', 'Gain 1 Luck')}</button>
            <button className="button" type="button" disabled={dead || state.fatigue === 5} onClick={() => act({ type: 'fatigue', delta: 1 })}>{t('Ganhar 1 Fadiga', 'Gain 1 Fatigue')}</button>
            <button className="button" type="button" disabled={state.fatigue === 0} onClick={() => act({ type: 'fatigue', delta: -1 })}>{t('Remover 1 Fadiga', 'Remove 1 Fatigue')}</button>
          </div>
          <label className="check-field">
            <input type="checkbox" checked={state.plotArmor ?? false} onChange={(event) => act({ type: 'allow-plot-armor', enabled: event.target.checked })} />
            {t('Usar a variante Proteção do Enredo', 'Use the Plot Armor variant')}
          </label>
        </div>
      </details>
      <details className="reference play-tracker-panel">
        <summary>{t('Pausa e Descanso', 'Breather and Rest')}</summary>
        <div className="play-tracker-body">
          <p>{t('Uma vez por Jornada, coma uma ração e beba água durante uma Pausa para recuperar PV iguais à Força. Um Descanso exige uma Jornada de repouso e alimentação.',
            'Once per Shift, eat a ration and drink water during a Breather to recover HP equal to your Might. Resting takes a Shift with food and rest.')}</p>
          {state.breatherUsed && <p className="quiet">{t('A cura da Pausa já foi usada nesta Jornada.', 'Breather healing has been used this Shift.')}</p>}
          <div className="play-tracker-buttons">
            <button className="button" type="button" disabled={state.breatherUsed || hp === null || hp === maxHp || dead} onClick={() => act({ type: 'breather' })}>{t('Fazer Pausa com ração e água', 'Take a Breather with food and water')}</button>
            <button className="button" type="button" disabled={hp === null || dead} onClick={() => act({ type: 'rest' })}>{t('Concluir Descanso', 'Finish Rest')}</button>
            {useStamina && <button className="button" type="button" disabled={dead || state.staminaUsed || state.fatigue === 0}
              onClick={() => act({ type: 'stamina-breather' })}>{t('Pausa de Vigor sem fim', 'Endless Stamina Breather')}</button>}
            <button className="text-button" type="button" disabled={!state.breatherUsed} onClick={() => act({ type: 'next-shift' })}>{t('Iniciar nova Jornada', 'Start next Shift')}</button>
            {useStamina && <button className="text-button" type="button" disabled={!state.staminaUsed && !state.breatherUsed}
              onClick={() => act({ type: 'next-day' })}>{t('Iniciar novo dia', 'Start next day')}</button>}
          </div>
        </div>
      </details>
      <details className="reference play-tracker-panel">
        <summary>{t('Condições e Concentração', 'Statuses and Focus')}</summary>
        <div className="play-tracker-body">
          {activeStatuses.length > 0 && <ul className="play-status-list">{activeStatuses.map(({ id, name, text }) => <li key={id}>
            <strong>{name}</strong>
            <p><MechanicalText text={text} /></p>
            {state.conditions.includes(id) && <button className="text-button" type="button" onClick={() => act({ type: 'remove-condition', id })}>
              {t(`Remover ${name}`, `Remove ${name}`)}
            </button>}
          </li>)}</ul>}
          <SelectField id="play-condition" label={t('Condição a aplicar', 'Status to apply')} value={condition}
            options={statusOptions} onChange={(value) => setCondition(value as TrackedCondition | '')} />
          <div className="play-tracker-buttons">
            <button className="button" type="button" disabled={!condition} onClick={() => {
              if (!condition) return
              act({ type: 'add-condition', id: condition })
              setCondition('')
            }}>{t('Aplicar condição', 'Apply status')}</button>
          </div>
          {sheet.spells.length > 0 && <SelectField id="play-focus" label={t('Feitiço em Concentração', 'Focused spell')}
            value={focus?.id ?? ''} disabled={!canFocus} blank={t('Nenhum', 'None')}
            options={sheet.spells.map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))}
            onChange={(spell) => act({ type: 'focus', spell: spell || undefined })} />}
        </div>
      </details>
      {children}
    </div>
  </section>
}
