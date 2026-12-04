import { useState } from 'react'
import type { ReactNode } from 'react'
import { statusRules } from '../catalog/status'
import { classFeatureTitles } from '../catalog/editorial-names'
import type { Character } from '../domain/character'
import { playResources, recoveryOptions } from '../domain/play'
import type { PlayAction, PlayState } from '../domain/play'
import { regenerationNotation } from '../domain/potion-play'
import { studiedCount } from '../domain/study-play'
import { ResourceStrip } from './CharacterHeader'
import { QuantityField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { PlayRecovery } from './PlayRecovery'
import { PlayConditions } from './PlayConditions'
import { PlayClassActions } from './PlayClassActions'
import { PlayHealing, ReceiveLife } from './PlayHealing'
import { ActiveBeastForm, PlayBeastForm } from './PlayBeastForm'
import { PlayResearch } from './PlayResearch'
import type { ResearchAccess } from './PlayResearch'

export function PlayResources({ sheet, state, act, children, research }: {
  sheet: Character; state: PlayState; act: (action: PlayAction) => void; children?: ReactNode; research: ResearchAccess
}) {
  const language = useLanguage()
  const t = useT()
  const current = playResources(state, sheet)
  const { hp, maxHp, mana, luck, dead, conditions, focuses, rushBlocked } = current
  const [hpAmount, setHpAmount] = useState('1')
  const [manaAmount, setManaAmount] = useState('1')
  const [fromAbility, setFromAbility] = useState(false)
  const powers = state.sorcery?.powers.length ?? 0
  const studied = studiedCount(state.studyDice)
  const damage = Number(hpAmount)
  const manaChange = Number(manaAmount)
  const validDamage = Number.isSafeInteger(damage) && damage > 0
  const validMana = Number.isSafeInteger(manaChange) && manaChange > 0
  const { rogue } = recoveryOptions(state, sheet, current)
  const visibleStatuses = [...conditions].filter((id) => state.conditions.includes(id) || state.effects?.some((effect) => effect.id === id)
    || id === 'restrained' && !current.beast && sheet.gear.restrained || id === 'suffocating')

  return <section className="play-tracker" aria-label={t('Acompanhar a sessão', 'Track the session')}>
    <ResourceStrip sheet={sheet} current={current} fatigue={state.fatigue} />
    {state.sorcery?.vaporized ? <p className="warning" role="status">{t('Corpo vaporizado.', 'Body vaporized.')}</p>
      : dead && <p className="warning" role="status">{t('Personagem a 0 PV.', 'Character at 0 HP.')}</p>}
    {dead && <ReceiveLife sheet={sheet} state={state} current={current} act={act} />}
    {state.sorcery?.doomed && <p className="warning" role="status">{t(
      'Poder avassalador mantém o personagem vivo até a contagem terminar.',
      'Overpowered keeps the character alive until the countdown ends.',
    )}</p>}
    {dead && state.forcePending && sheet.heroClass?.id === 'druid' &&
      <PlayBeastForm level={sheet.level} current={current} act={act} forced />}
    {dead && (state.plotArmorPending || state.forcePending) && <div className="play-tracker-buttons">
      {state.plotArmorPending && state.plotArmor && <button className="button" type="button" onClick={() => act({ type: 'plot-armor' })}>
        {t('Usar Proteção do Enredo', 'Use Plot Armor')}
      </button>}
      <button className="text-button" type="button" onClick={() => act({ type: 'accept-death' })}>
        {t('Encerrar resolução da queda', 'Resolve the fall')}
      </button>
    </div>}
    {state.revivifyUsed && sheet.heroClass?.id === 'luminary' && <p className="quiet play-tracker-note" role="status">
      {t('Reviver já foi usado neste dia.', 'Revivify has been used today.')}</p>}
    {state.healing?.revived?.pending && <p className="quiet play-tracker-note" role="status">
      {t('Reviver · reanimação no início do próximo turno', 'Life · revival at the start of your next Turn')}</p>}
    {rushBlocked && <p className="quiet play-tracker-note">{t('Correr indisponível.', 'Rush unavailable.')}</p>}
    {(visibleStatuses.length > 0 || focuses.length > 0 || !!state.regenerations?.length || powers > 0 || !!state.sorcery?.spentHp
      || studied > 0 || !!state.alchemy?.mixtures?.length)
      && <ul className="play-status-summary" aria-label={t('Efeitos ativos', 'Active effects')}>
      {visibleStatuses.map((id) => {
        const sources = (state.effects?.filter((effect) => effect.id === id).length ?? 0) + Number(state.conditions.includes(id))
        return <li key={id}>{statusRules[id][language].name}{sources > 1 && ` · ${sources}`}</li>
      })}
      {focuses.map((spell) => <li key={spell.id}>{t('Concentração', 'Focus')} · {displayName(language, spell)}
        {spell.additionalEffect && ` + ${displayName(language, spell.additionalEffect)}`}</li>)}
      {state.regenerations?.length ? <li>{t('Regeneração', 'Regeneration')} · {state.regenerations.map(regenerationNotation).join(', ')}</li> : null}
      {studied > 0 && <li>{t('Estudo', 'Study')} · {studied}d6</li>}
      {state.alchemy?.mixtures?.length ? <li>{t('Misturas ativas', 'Active mixtures')} · {state.alchemy.mixtures.length}</li> : null}
      {powers > 0 && <li>{t('Poder avassalador', 'Overpowered')} · {powers === 1 ? 'Cd4!' : `${powers} × Cd4!`}</li>}
      {state.sorcery?.spentHp ? <li>{t(`${classFeatureTitles.tap} · −${state.sorcery.spentHp} PV máximos`,
        `Tap · −${state.sorcery.spentHp} Max HP`)}</li> : null}
    </ul>}
    <div className="play-tracker-panels">
      <ActiveBeastForm current={current} state={state} level={sheet.level} act={act} />
      <details className="reference play-tracker-panel">
        <summary>{t('Ajustar recursos', 'Adjust resources')}</summary>
        <div className="play-tracker-body">
          <PlayClassActions sheet={sheet} state={state} current={current} act={act} />
          <PlayResearch research={research} method="recall" sheet={sheet} current={current} />
          <PlayHealing sheet={sheet} state={state} current={current} act={act} />
          {powers > 0 && <label className="check-field">
            <input type="checkbox" checked={fromAbility} onChange={(event) => setFromAbility(event.target.checked)} />
            {t('Próximo dano ou Fadiga vem de uma habilidade própria', 'Next damage or Fatigue comes from your own Ability')}
          </label>}
          {hp !== null && <div>
            <QuantityField label={t('PV a ajustar', 'HP to adjust')} min={1} value={hpAmount} onChange={setHpAmount} />
            <p className="quiet">{t('Registre o valor final de dano ou cura confirmado na mesa.', 'Record the final damage or healing confirmed at the table.')}</p>
            <div className="play-tracker-buttons">
              <button className="button" type="button" disabled={dead || !validDamage} onClick={() => {
                act({ type: 'damage', amount: damage, fromAbility: powers > 0 && fromAbility })
                setFromAbility(false)
              }}>{t('Sofrer dano', 'Take damage')}</button>
              <button className="button" type="button" disabled={dead || hp === maxHp || !validDamage} onClick={() => act({ type: 'heal', amount: damage })}>{t('Curar PV', 'Heal HP')}</button>
              {dead && maxHp !== 0 && <button className="button" type="button" disabled={!validDamage || state.plotArmorPending || state.forcePending}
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
            <button className="button" type="button" disabled={dead || state.fatigue === 5} onClick={() => {
              act({ type: 'fatigue', delta: 1, fromAbility: powers > 0 && fromAbility })
              setFromAbility(false)
            }}>{t('Ganhar 1 Fadiga', 'Gain 1 Fatigue')}</button>
            <button className="button" type="button" disabled={state.fatigue === 0} onClick={() => act({ type: 'fatigue', delta: -1 })}>{t('Remover 1 Fadiga', 'Remove 1 Fatigue')}</button>
          </div>
          {rogue && <div>
            <p className="quiet">{t('Talento natural concede 1 Sorte em todo crítico, além do benefício escolhido.', 'Knack grants 1 Luck on every critical, in addition to the selected benefit.')}</p>
            <div className="play-tracker-buttons">
              <button className="button" type="button" disabled={dead || luck === null}
                onClick={() => act({ type: 'critical', gainLuck: true })}>{t('Crítico com Sorte · +2', 'Critical with Luck · +2')}</button>
              <button className="button" type="button" disabled={dead || luck === null}
                onClick={() => act({ type: 'critical', gainLuck: false })}>{t('Crítico com outro benefício · +1', 'Critical with another benefit · +1')}</button>
            </div>
          </div>}
          <label className="check-field">
            <input type="checkbox" checked={state.plotArmor ?? false} onChange={(event) => act({ type: 'allow-plot-armor', enabled: event.target.checked })} />
            {t('Usar a variante Proteção do Enredo', 'Use the Plot Armor variant')}
          </label>
        </div>
      </details>
      <PlayRecovery sheet={sheet} state={state} current={current} act={act} research={research} />
      <PlayConditions sheet={sheet} state={state} current={current} act={act} />
      {children}
    </div>
  </section>
}
