import { useState } from 'react'
import { perkById } from '../domain/abilities'
import type { Character } from '../domain/character'
import { recoveryOptions } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { integerOptions, QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayPotion } from './PlayPotion'
import { PlayResistance } from './PlayResistance'
import { PlayUtilityPotions } from './PlayUtilityPotions'
import { PlayPolymorphPotion } from './PlayPolymorphPotion'
import { PlayTemperature } from './PlayTemperature'
import { PlayStudy } from './PlayStudy'
import type { ResearchAccess } from './PlayResearch'
import { timedPassiveEffect } from '../domain/condition-effects'
import { travelShiftsBeforeFatigue } from '../domain/journey-play'

export function PlayRecovery({ sheet, state, current, act, research }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void; research: ResearchAccess
}) {
  const language = useLanguage()
  const t = useT()
  const options = recoveryOptions(state, sheet, current)
  const perkName = (id: string) => displayName(language, perkById.get(id)!)
  const [food, setFood] = useState(false)
  const [carriedFood, setCarriedFood] = useState(false)
  const [restRation, setRestRation] = useState(false)
  const [stamina, setStamina] = useState(false)
  const [activity, setActivity] = useState('')
  const [windDie, setWindDie] = useState('')
  const [medicHp, setMedicHp] = useState('0')
  const [medicStatus, setMedicStatus] = useState('')
  const rations = sheet.gear.lines.find(({ key }) => key === 'rations')?.carried ?? 0
  const antitoxins = sheet.gear.lines.find(({ key }) => key === 'antitoxin')?.carried ?? 0
  const timedStatus = state.effects?.some(timedPassiveEffect)
  const { breatherBlock, shiftBlock } = options
  const travelShifts = state.travelShifts ?? 0
  const canTravel = !current.dead && travelShifts < Number.MAX_SAFE_INTEGER
  const canBreather = !current.dead && !breatherBlock && (!food || !carriedFood || rations > 0)
    && (options.breatherLuck || food && options.breatherFood || stamina && options.stamina || !!state.utilityPotions
      || !!state.resistanceEffects || state.beastForm?.duration === 'potion' || state.breath !== undefined || timedStatus)
  const medicHealing = Number(medicHp)
  const removable = [{ id: 'blinded', name: t('Cego', 'Blinded') }, { id: 'sickened', name: t('Enjoado', 'Sickened') }]
    .filter(({ id }) => state.conditions.some((condition) => condition === id) || state.effects?.some((effect) => effect.id === id))

  return <details className="reference play-tracker-panel">
    <summary>{t('Pausa e Descanso', 'Breather and Rest')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Uma Pausa dura uma Cena. Uma vez por Jornada, coma uma ração e beba água durante a Pausa para recuperar PV iguais à sua Força. Um Descanso exige uma Jornada de repouso e alimentação.',
        'A Breather takes a Scene. Once per Shift, eat a ration and drink water during the Breather to recover HP equal to your Might. Resting takes a Shift with food and rest.',
      )} /></p>
      {options.breatherFood && <label className="check-field"><input type="checkbox" checked={food}
        onChange={(event) => { setFood(event.target.checked); setCarriedFood(rations > 0) }} />{t('Consumir ração e água', 'Use a ration and water')}</label>}
      {food && options.breatherFood && (rations > 0 || carriedFood) && <SelectField id="play-breather-ration" label={t('Origem da ração', 'Ration source')}
        value={carriedFood ? 'carried' : 'provided'} options={[
          ...(rations > 0 ? [{ id: 'carried', name: t(`Da carga · ${rations}`, `Carried · ${rations}`) }] : []),
          { id: 'provided', name: t('Recebida na mesa', 'Provided at the table') },
        ]} onChange={(value) => setCarriedFood(value === 'carried')} />}
      {sheet.countPerk('endless-stamina') > 0 && <label className="check-field"><input type="checkbox"
        checked={stamina && options.stamina} disabled={!options.stamina} onChange={(event) => setStamina(event.target.checked)} />
        {perkName('endless-stamina')} · {t('Remover 1 Fadiga', 'Remove 1 Fatigue')}</label>}
      {state.breatherUsed && <p className="quiet">{t('A cura da Pausa já foi usada nesta Jornada.', 'Breather healing has been used this Shift.')}</p>}
      {state.forceUsed && <p className="quiet">{t('Força da natureza já foi usada nesta Jornada.', 'Force of Nature has been used this Shift.')}</p>}
      {options.breatherLuck && <p className="quiet">{t('Sua classe concede 1 Sorte por Pausa.', 'Your class grants 1 Luck per Breather.')}</p>}
      {shiftBlock && !current.dead && <div className="play-tracker-buttons">
        <p className="quiet" role="status">{shiftBlock === 'air' ? t(
          breatherBlock ? 'Resolva a falta de ar antes de concluir a Pausa ou a Jornada.' : 'Resolva a falta de ar antes de concluir a Jornada.',
          breatherBlock ? 'Resolve time without air before finishing the Breather or Shift.' : 'Resolve time without air before finishing the Shift.',
        ) : shiftBlock === 'round' ? t(
          'Registre os efeitos pendentes da rodada antes de concluir a Pausa ou a Jornada.',
          'Resolve the pending Round effects before finishing the Breather or Shift.',
        ) : t('O relógio da ficha atingiu seu limite.', 'The sheet’s clock has reached its limit.')}</p>
        {shiftBlock !== 'clock' && <button className="text-button" type="button" onClick={() => {
          const tracker = document.getElementById('play-round-tracker')
          if (!(tracker instanceof HTMLDetailsElement)) return
          const parent = tracker.closest('.play-tracker-panel')
          if (parent instanceof HTMLDetailsElement) parent.open = true
          tracker.open = true
          const summary = tracker.querySelector('summary')
          summary?.focus({ preventScroll: true })
          summary?.scrollIntoView({ block: 'center' })
        }}>{t('Ir para Rodada e respiração', 'Go to Round and breathing')}</button>}
      </div>}
      {(rations > 0 || restRation) && <label className="check-field"><input type="checkbox" checked={restRation}
        onChange={(event) => setRestRation(event.target.checked)} />{t('Usar 1 ração da carga no Descanso', 'Use 1 carried ration for Rest')}</label>}
      <div className="play-tracker-buttons">
        <button className="button" type="button" disabled={!canBreather} onClick={() => {
          act({ type: 'breather', food, stamina, carriedRation: food && carriedFood })
          setFood(false)
          setStamina(false)
        }}>{t('Concluir Pausa', 'Finish Breather')}</button>
        <button className="button" type="button" disabled={!options.canRest || restRation && rations === 0}
          onClick={() => {
            act({ type: 'rest', carriedRation: restRation })
            setRestRation(false)
          }}>{t('Concluir Descanso', 'Finish Rest')}</button>
      </div>
      <SelectField id="play-shift-activity" label={t('Atividade da Jornada', 'Shift activity')}
        value={activity} blank={t('Outra atividade', 'Other activity')} options={[
          ...(canTravel ? [{ id: 'travel', name: options.merchant ? t('Viajar · +1 Sorte', 'Travel · +1 Luck') : t('Viajar', 'Travel') }] : []),
          ...(options.merchant ? [{ id: 'craft', name: t('Fabricar · +1 Sorte', 'Craft · +1 Luck') }] : []),
        ]} onChange={setActivity} />
      {(travelShifts > 0 || activity === 'travel') && <p className="quiet" aria-live="polite">
        {t(`Jornadas de viagem desde o Descanso · ${travelShifts}`, `Travel Shifts since Rest · ${travelShifts}`)}
        {travelShifts >= travelShiftsBeforeFatigue && <> · <strong>{t('Próxima viagem +1 Fadiga', 'Next travel Shift +1 Fatigue')}</strong></>}
      </p>}
      <div className="play-tracker-buttons">
        <button className="text-button" type="button" disabled={!!shiftBlock || activity === 'travel' && !canTravel} onClick={() => {
          act({ type: 'next-shift', activity: activity === 'craft' || activity === 'travel' ? activity : undefined })
          setActivity('')
        }}>{t('Concluir Jornada', 'Finish Shift')}</button>
        <button className="text-button" type="button" disabled={!!current.moxie}
          onClick={() => act({ type: 'next-day' })}>{t('Marcar início do dia', 'Mark start of day')}</button>
      </div>
      <PlayStudy sheet={sheet} state={state} current={current} act={act} research={research} />
      {sheet.countPerk('second-wind') > 0 && <details className="reference play-recovery-source">
        <summary>{perkName('second-wind')}</summary>
        <div className="play-tracker-body">
          <p className="mechanics"><MechanicalText text={t(
            'Uma vez por Jornada, use uma Ação ou abra mão do Movimento para recuperar PV iguais a 1d6 mais sua Força.',
            'Once per Shift, use an Action or skip your Move to regain 1d6 plus your Might in HP.',
          )} /></p>
          {state.secondWindUsed && <p className="quiet" role="status">{t('Já usado nesta Jornada.', 'Already used this Shift.')}</p>}
          <SelectField id="play-second-wind" label={t('Resultado do d6', 'd6 result')} value={windDie}
            options={integerOptions(1, 6)} onChange={setWindDie} disabled={!options.secondWind} />
          <div className="play-tracker-buttons"><button className="button" type="button" disabled={!options.secondWind || !windDie}
            onClick={() => { act({ type: 'second-wind', roll: Number(windDie) }); setWindDie('') }}>
            {t('Aplicar cura', 'Apply healing')}
          </button></div>
        </div>
      </details>}
      <details className="reference play-recovery-source">
        <summary>{perkName('medic')}</summary>
        <div className="play-tracker-body">
          <p className="mechanics"><MechanicalText text={t(
            'Registre a cura de Curandeiro recebida durante uma Pausa ou após um teste bem-sucedido de Medicina ou Sobrevivência. Informe os PV finais, já com o ajuste de Enjoado quando aplicável.',
            'Record Medic healing received during a Breather or after a successful Medicine or Survival check. Enter the final HP after any Sickened penalty.',
          )} /></p>
          {state.medicUsed && <p className="quiet" role="status">{t('Já recebeu esta cura na Jornada.', 'Already received this healing this Shift.')}</p>}
          <QuantityField id="play-medic-hp" label={t('PV recebidos', 'HP received')} min={0} value={medicHp} onChange={setMedicHp} />
          {removable.length > 0 && <SelectField id="play-medic-status" label={t('Condição removida', 'Removed status')}
            value={medicStatus} blank={t('Nenhuma', 'None')} options={removable} onChange={setMedicStatus} disabled={!options.medic} />}
          <div className="play-tracker-buttons"><button className="button" type="button"
            disabled={!options.medic || !Number.isSafeInteger(medicHealing) || medicHealing < 0 || !medicHealing && !medicStatus}
            onClick={() => {
              const remove = medicStatus === 'blinded' || medicStatus === 'sickened' ? medicStatus : undefined
              act({ type: 'medic', healing: medicHealing, remove })
              setMedicHp('0')
              setMedicStatus('')
            }}>{t('Registrar cura de Curandeiro', 'Record Medic healing')}</button></div>
        </div>
      </details>
      {current.mana !== null && <PlayPotion family="mana" sheet={sheet} state={state} current={current}
        enabled={options.manaPotion} waiting={state.manaPotionUsed} act={act} />}
      {current.hp !== null && <PlayPotion family="healing" sheet={sheet} state={state} current={current}
        enabled={!current.dead && (current.hp !== current.maxHp || sheet.heroClass?.id === 'luminary' && sheet.level >= 2 && !state.healing?.overflowUsed)} act={act} />}
      {current.hp !== null && <PlayPotion family="regeneration" sheet={sheet} state={state} current={current} enabled={!current.dead} act={act} />}
      {current.hp !== null && <PlayResistance sheet={sheet} state={state} current={current} act={act} />}
      {current.hp !== null && <PlayTemperature sheet={sheet} current={current} act={act} />}
      {current.hp !== null && <PlayUtilityPotions sheet={sheet} current={current} act={act} />}
      {current.hp !== null && <PlayPolymorphPotion sheet={sheet} current={current} act={act} />}
      {!current.dead && antitoxins > 0 && removable.some(({ id }) => id === 'sickened') && <div className="play-tracker-buttons">
        <button className="button" type="button" onClick={() => act({ type: 'antitoxin', carried: true })}>
          {t(`Usar Antitoxina da carga · ${antitoxins}`, `Use carried Antitoxin · ${antitoxins}`)}
        </button>
      </div>}
    </div>
  </details>
}
