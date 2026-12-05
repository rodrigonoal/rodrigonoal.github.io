import { useState } from 'react'
import { englishAlchemyItems } from '../catalog/magic-en'
import { statusRules } from '../catalog/status'
import { alchemicalEffectNote, exposureItems, exposureRule, isExposureItem, isTimedExposure, timedExposureName } from '../domain/alchemical-exposure'
import type { ReceiveAlchemical } from '../domain/alchemical-exposure'
import { alchemicalItems } from '../domain/alchemy-play'
import type { Character } from '../domain/character'
import { damageKindNames, damageKinds, isDamageKind } from '../domain/choices'
import type { DamageKind } from '../domain/choices'
import { damageAffinity } from '../domain/damage-play'
import { alchemicalExposurePreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { alchemicalPotency } from '../domain/potion-play'
import type { PotionPotency } from '../domain/potion-play'
import { moxieDamageDie, validMoxieRoll } from '../domain/pugilist-play'
import { QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { MoxieRollField } from './MoxieRollField'
import { useIncomingDefenses } from './PlayDefenses'

const circumstances: Record<string, [string, string]> = {
  flesh: ['Outro material', 'Other material'], 'wood-or-plant': ['Madeira ou planta', 'Wood or plant'], metal: ['Metal', 'Metal'],
  consumed: ['Ingerido', 'Consumed'], injury: ['Ferimento com arma envenenada', 'Injury from a poisoned weapon'],
  'vulnerable-being': ['Morto-Vivo ou Infernal', 'Undead or Hellspawn'], 'other-being': ['Outro tipo de ser', 'Other Being type'],
  'direct-hit': ['Alvo atingido', 'Direct hit'], 'close-splash': ['Ser em alcance Imediato do alvo', 'Being Close to the target'],
  dry: ['Fora da água', 'Out of water'], underwater: ['Debaixo d’água', 'Underwater'],
}
const quantity = (value: string) => value === '' ? -1 : Number(value)

export function PlayAlchemicalExposure({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const [picked, setPicked] = useState('')
  const [circumstance, setCircumstance] = useState('')
  const [source, setSource] = useState('')
  const [duringOwnTurn, setDuringOwnTurn] = useState(false)
  const [total, setTotal] = useState('')
  const [dice, setDice] = useState('1')
  const [potencyMode, setPotencyMode] = useState('')
  const [bonus, setBonus] = useState('1')
  const [relic, setRelic] = useState(false)
  const [affinity, setAffinity] = useState<'weak' | 'immune'>()
  const [kind, setKind] = useState<DamageKind>()
  const [weakDie, setWeakDie] = useState('')
  const [enemy, setEnemy] = useState(true)
  const [moxie, setMoxie] = useState('')
  const [note, setNote] = useState('')
  const item = isExposureItem(picked) ? picked : undefined
  const rule = item && exposureRule(item)
  const selectedCircumstance = rule && (!rule.circumstances || rule.circumstances.includes(circumstance))
  const damaging = rule && selectedCircumstance && rule.damage && (item !== 'holy-water' || circumstance === 'vulnerable-being') ? rule.damage : undefined
  const potencyAllowed = !!(damaging || rule && rule.countdown?.damage && item?.startsWith('poison-'))
  const ownPotency = alchemicalPotency(sheet.heroClass?.id, sheet.level)
  const potency: PotionPotency | undefined = potencyAllowed && potencyMode === 'self' ? { source: 'self' }
    : potencyAllowed && potencyMode === 'table' ? { source: 'table', bonus: quantity(bonus) } : undefined
  const defenseSource = damaging ? circumstance === 'close-splash' ? 'spell' : 'attack' : 'other'
  const reactions = useIncomingDefenses(sheet, state, current, defenseSource, false, 'play-exposure')
  const { weak } = damageAffinity({ kind: kind ?? damaging ?? 'other', source: 'attack', relic, affinity }, current.beast, current.gaseous, current.formProfile)
  const fighter = damaging && sheet.heroClass?.id === 'fighter'
  const action: ReceiveAlchemical | undefined = item && selectedCircumstance ? {
    type: 'receive-alchemical', item, circumstance: circumstance || undefined, source: source.trim() || undefined,
    duringOwnTurn: duringOwnTurn && !state.ownTurnEnded && rule?.turnEffect ? true : undefined, potency,
    hit: damaging ? { total: quantity(total), dice: quantity(dice), kind, relic, affinity, weakDie: weak ? quantity(weakDie) : undefined,
      weaponDefense: reactions.weaponDefense, shootingIrons: reactions.shootingIrons, enemyAttack: !!fighter && enemy } : undefined,
  } : undefined
  const preview = action && reactions.ready ? alchemicalExposurePreview(state, sheet, action, current) : undefined
  const moxieDie = moxieDamageDie(current, preview?.result?.damage ?? 0)
  const moxieRoll = moxieDie && moxie ? Number(moxie) : undefined
  const ready = preview && validMoxieRoll(moxieDie, moxieRoll)
  const name = (id: string) => displayName(language, alchemicalItems.get(id)!)
  const active = Object.entries(current.alchemicalExposures ?? {})
  if (current.hp === null) return null

  return <details className="reference play-recovery-source">
    <summary>{t('Exposição alquímica', 'Alchemical exposure')}{active.length ? ` · ${active.length}` : ''}</summary>
    <div className="play-tracker-body">
      {active.map(([id, turns]) => isTimedExposure(id) && <div className="play-condition-source" key={id}>
        <div><strong>{name(id)} · {id === 'levin-shell' && current.immune.includes('dazed')
          ? t('Atordoado suspenso pela imunidade', 'Dazed suspended by immunity') : timedExposureName(id, english)}</strong>
          <p className="quiet">{t(`Fins de turno restantes · ${turns}`, `Turn endings remaining · ${turns}`)}</p></div>
        <button type="button" className="text-button" aria-label={`${t('Encerrar', 'End')} ${name(id)}`}
          onClick={() => act({ type: 'end-alchemical-exposure', item: id })}>{t('Encerrar', 'End')}</button>
      </div>)}
      {active.length > 0 && !state.ownTurnEnded && <div className="play-tracker-buttons">
        <button type="button" className="button" onClick={() => act({ type: 'end-combat-turn' })}>
          {t('Registrar fim do meu turno', 'Record the end of my Turn')}
        </button>
      </div>}
      <SelectField id="play-exposure-item" label={t('Item ao qual fui exposto', 'Item I was exposed to')} value={picked}
        disabled={current.dead} options={exposureItems.map((id) => ({ id, name: name(id) })).sort((a, b) => a.name.localeCompare(b.name, language))}
        onChange={(value) => {
          setPicked(value); setCircumstance(''); setSource(''); setTotal(''); setDice('1'); setPotencyMode(''); setBonus('1'); setDuringOwnTurn(false)
          setAffinity(undefined); setKind(undefined); setWeakDie(''); setRelic(false); setEnemy(true); setMoxie(''); setNote(''); reactions.reset()
        }} />
      {item && rule && <>
        <p className="mechanics"><MechanicalText text={english ? englishAlchemyItems[item] : alchemicalItems.get(item)!.description} /></p>
        {rule.circumstances && <SelectField id="play-exposure-circumstance" label={t('Como fui exposto?', 'How was I exposed?')} value={circumstance}
          options={rule.circumstances.map((id) => ({ id, name: t(...circumstances[id]) }))} onChange={(value) => {
            setCircumstance(value); setTotal(''); setWeakDie(''); setMoxie(''); reactions.reset()
          }} />}
        {rule.countdown && <details className="reference play-recovery-source">
          <summary>{t('Identificar a origem', 'Identify the source')}</summary>
          <div className="play-tracker-body">
            <label className="field"><span>{t('Origem específica (opcional)', 'Specific source (optional)')}</span>
              <input type="text" maxLength={120} value={source} onChange={(event) => setSource(event.target.value)} />
            </label>
            <p className="quiet">{t('Use o mesmo nome se a exposição vier da mesma fonte.', 'Use the same name when the exposure comes from the same source.')}</p>
          </div>
        </details>}
        {rule.turnEffect && !state.ownTurnEnded && <label className="check-field">
          <input type="checkbox" checked={duringOwnTurn} onChange={(event) => setDuringOwnTurn(event.target.checked)} />
          {t('A exposição aconteceu durante o meu turno', 'The exposure happened during my Turn')}
        </label>}
        {potencyAllowed && <SelectField id="play-exposure-potency" label={t('Potência do item', 'Item Potency')} value={potencyMode}
          blank={t('Sem Potência', 'No Potency')} options={[...(ownPotency ? [{ id: 'self', name: t(`Minha Potência · +${ownPotency}`, `My Potency · +${ownPotency}`) }] : []),
            { id: 'table', name: t('Informada na mesa', 'From the table') }]}
          onChange={setPotencyMode} />}
        {potencyAllowed && potencyMode === 'table' && <QuantityField id="play-exposure-potency-bonus" label={t('Bônus de Potência por dado', 'Potency bonus per die')}
          min={1} value={bonus} onChange={setBonus} />}
        {damaging && <>
          <div className="play-healing-costs">
            <QuantityField id="play-exposure-damage" label={t('Dano rolado antes da Potência', 'Rolled damage before Potency')}
              min={0} value={total} onChange={setTotal} />
            <QuantityField id="play-exposure-dice" label={t('Dados de dano rolados', 'Damage dice rolled')}
              min={1} value={dice} onChange={setDice} />
          </div>
          <details className="reference play-recovery-source">
            <summary>{t('Defesas e afinidade', 'Defenses and affinity')}</summary>
            <div className="play-tracker-body">
              <SelectField id="play-exposure-kind" label={t('Tipo de dano confirmado pela mesa', 'Damage type confirmed by the table')}
                value={kind ?? ''} blank={t('Usar o tipo de dano do item', 'Use the item’s damage type')}
                options={damageKinds.map((id) => ({ id, name: t(damageKindNames[id][0], damageKindNames[id][1]) }))}
                onChange={(value) => { setKind(isDamageKind(value) ? value : undefined); setWeakDie('') }} />
              {current.gaseous && <label className="check-field"><input type="checkbox" checked={relic} onChange={(event) => setRelic(event.target.checked)} />
                {t('O ataque vem de uma Relíquia', 'The attack comes from a Relic')}</label>}
              {fighter && <label className="check-field"><input type="checkbox" checked={enemy} onChange={(event) => setEnemy(event.target.checked)} />
                {t('O ataque veio de um inimigo', 'An enemy made the attack')}</label>}
              <SelectField id="play-exposure-affinity" label={t('Defesa confirmada pela mesa', 'Defense confirmed by the table')} value={affinity ?? ''}
                blank={t('Usar as defesas da ficha', 'Use the sheet’s defenses')} options={[
                  { id: 'weak', name: t('Fraqueza a esta fonte', 'Weak to this source') }, { id: 'immune', name: t('Imune a esta fonte', 'Immune to this source') },
                ]} onChange={(value) => setAffinity(value === 'weak' || value === 'immune' ? value : undefined)} />
              {reactions.fields}
            </div>
          </details>
          {weak && <QuantityField id="play-exposure-weak" label={t('Resultado do dado extra da Fraqueza', 'Weakness extra damage die result')}
            min={1} value={weakDie} onChange={setWeakDie} />}
          <MoxieRollField id="play-exposure-moxie" sides={moxieDie} value={moxie} onChange={setMoxie} />
        </>}
        {preview && <p className="mechanics" aria-live="polite">{[
          preview.result && t(`Dano final · ${preview.result.damage} PV`, `Final damage · ${preview.result.damage} HP`),
          preview.effect && `${statusRules[preview.effect.id][language].name} · Cd${preview.effect.duration?.kind === 'countdown' ? preview.effect.duration.sides : ''}`,
          preview.timed && timedExposureName(preview.timed.item, english),
        ].filter(Boolean).join(' · ') || t('Sem efeito no personagem.', 'No effect on your character.')}</p>}
        <div className="play-tracker-buttons"><button type="button" className="button" disabled={!ready} onClick={() => {
          if (!action || !preview) return
          act({ ...action, ...(action.hit && { hit: { ...action.hit, moxieRoll } }) })
          setNote(name(action.item)); setPicked(''); setTotal(''); setCircumstance(''); setMoxie(''); reactions.reset()
        }}>{t('Registrar exposição', 'Record exposure')}</button></div>
      </>}
      {item && alchemicalEffectNote(item, english) && <p className="quiet">{alchemicalEffectNote(item, english)}</p>}
      {note && <p className="quiet" role="status">{t('Exposição registrada', 'Exposure recorded')} · {note}</p>}
    </div>
  </details>
}
