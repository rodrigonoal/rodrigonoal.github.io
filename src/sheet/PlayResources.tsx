import { useState } from 'react'
import type { ReactNode } from 'react'
import { statusRules } from '../catalog/status'
import { elementName } from '../catalog/draconic'
import { resistanceElements } from '../domain/damage-play'
import { classFeatureTitles } from '../catalog/editorial-names'
import type { Character } from '../domain/character'
import { playResources, recoveryOptions, usedAttunement } from '../domain/play'
import type { PlayAction, PlayState } from '../domain/play'
import { moxieDamageDie, validMoxieRoll } from '../domain/pugilist-play'
import { regenerationNotation } from '../domain/potion-play'
import { studiedCount } from '../domain/study-play'
import { ResourceStrip } from './CharacterHeader'
import { QuantityField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { PlayRecovery } from './PlayRecovery'
import { PlayConditions } from './PlayConditions'
import { focusedSpellName } from './PlayFocus'
import { PlayClassActions } from './PlayClassActions'
import { PlayDamage, PlaySacrifice } from './PlayDamage'
import { PlaySpellCasting } from './PlaySpellCasting'
import { PlayHealing, ReceiveLife } from './PlayHealing'
import { ActiveBeastForm, PlayBeastForm } from './PlayBeastForm'
import { PlayResearch } from './PlayResearch'
import type { ResearchAccess } from './PlayResearch'
import { MoxieRollField } from './MoxieRollField'
import { PlayAllySupport } from './PlayAllySupport'
import { PlayHarvest } from './PlayHarvest'
import { PotionStatusChips } from './PlayUtilityPotions'
import { potionAnger, potionInvisibility } from '../domain/utility-potions'
import { formatSessionTime } from './session-time'
import { sizeName } from '../domain/size-play'
import { controlledBeing, mindPotionName } from '../domain/mind-potions'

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
  const [moxie, setMoxie] = useState('')
  const powers = state.sorcery?.powers.length ?? 0
  const studied = studiedCount(state.studyDice)
  const attuned = usedAttunement(state)
  const preparations = current.preparations.length
  const momentum = sheet.heroClass?.id === 'fighter' && state.momentum
  const deadeye = sheet.heroClass?.id === 'gunslinger' ? state.gunslinger?.deadeye ?? 0 : 0
  const resistances = resistanceElements.filter((element) => state.resistanceEffects?.[element])
  const potionSenses = current.potions.mindPotions.filter(({ family }) => family === 'clairaudience' || family === 'clairvoyance')
  const damage = Number(hpAmount)
  const manaChange = Number(manaAmount)
  const validDamage = Number.isSafeInteger(damage) && damage > 0
  const moxieDie = moxieDamageDie(current, damage)
  const moxieRoll = moxieDie && moxie ? Number(moxie) : undefined
  const validMana = Number.isSafeInteger(manaChange) && manaChange > 0
  const { rogue } = recoveryOptions(state, sheet, current)
  const { alchemicalExposures } = current
  const visibleStatuses = [...conditions].filter((id) => state.conditions.includes(id) || state.effects?.some((effect) => effect.id === id)
    || id === 'restrained' && !current.beast && sheet.gear.restrained || id === 'suffocating' || id === 'berserk' && current.rage
    || id === 'dazed' && alchemicalExposures?.['levin-shell'])

  return <section className="play-tracker" aria-label={t('Acompanhar a sessão', 'Track the session')}>
    <ResourceStrip sheet={sheet} current={current} fatigue={state.fatigue} />
    {state.sorcery?.vaporized ? <p className="warning" role="status">{t('Corpo vaporizado.', 'Body vaporized.')}</p>
      : dead && <p className="warning" role="status">{t('Personagem a 0 PV.', 'Character at 0 HP.')}</p>}
    {current.moxie && <p className="warning" role="status"><strong>{t('Coragem', 'Moxie')} · Cd{current.moxie.sides}</strong>
      {' · '}{t('Vivo a 0 PV. Registre a contagem a cada rodada e ao sofrer dano.', 'Alive at 0 HP. Record the countdown each Round and on taking damage.')}</p>}
    {dead && <ReceiveLife sheet={sheet} state={state} current={current} act={act} />}
    {state.sorcery?.doomed && <p className="warning" role="status">{t(
      'Poder avassalador mantém o personagem vivo até a contagem terminar.',
      'Overpowered keeps the character alive until the countdown ends.',
    )}</p>}
    {dead && state.forcePending && sheet.heroClass?.id === 'druid' &&
      <PlayBeastForm level={sheet.level} current={current} act={act} forced />}
    {(dead || current.moxie) && (state.plotArmorPending || state.forcePending) && <div className="play-tracker-buttons">
      {state.plotArmorPending && state.plotArmor && <button className="button" type="button" onClick={() => act({ type: 'plot-armor' })}>
        {t('Usar Proteção do Enredo', 'Use Plot Armor')}
      </button>}
      {dead && <button className="text-button" type="button" onClick={() => act({ type: 'accept-death' })}>
        {t('Encerrar resolução da queda', 'Resolve the fall')}
      </button>}
    </div>}
    {state.revivifyUsed && sheet.heroClass?.id === 'luminary' && <p className="quiet play-tracker-note" role="status">
      {state.revivifyRounds ? t('Reviver · recarga', 'Revivify · cooldown') + ` · ${formatSessionTime(state.revivifyRounds, language === 'en')}`
        : t('Reviver já foi usado neste dia.', 'Revivify has been used today.')}</p>}
    {state.healing?.revived?.pending && <p className="quiet play-tracker-note" role="status">
      {t('Reviver · reanimação no início do próximo turno', 'Life · revival at the start of your next Turn')}</p>}
    {state.lastHostile && <div className="play-tracker-buttons">
      <p className="quiet" role="status">{t('Controle encerrado', 'Control ended')} · {controlledBeing(state.lastHostile, language === 'en')} · <strong>{t('Hostil', 'Hostile')}</strong></p>
      <button className="text-button" type="button" onClick={() => act({ type: 'dismiss-hostile' })}>{t('Dispensar aviso', 'Dismiss notice')}</button>
    </div>}
    {rushBlocked && <p className="quiet play-tracker-note">{t('Correr indisponível.', 'Rush unavailable.')}</p>}
    {current.gaseous && <p className="mechanics play-tracker-note" role="status"><strong>{t('Forma Gasosa', 'Gaseous Form')}</strong>
      {' · '}{t('Atravesse frestas. Equipar, Atacar e Conjurar estão indisponíveis.', 'Pass through tiny gaps. You cannot Equip, Attack, or Cast.')}</p>}
    {current.size && (current.potions.growthRounds > 0 || current.potions.diminutionRounds > 0) && <p className="quiet play-tracker-note" role="status">
      {t('Tamanho atual', 'Current Size')} · <strong>{sizeName(current.size, language === 'en')}</strong>
      {current.sizeForGrapple && current.sizeForGrapple !== current.size &&
        ` · ${sizeName(current.sizeForGrapple, language === 'en')} ${t('para Agarrar e Empurrar', 'for Grappling and Shoving')}`}
    </p>}
    {(visibleStatuses.length > 0 || focuses.length > 0 || !!state.regenerations?.length || powers > 0 || !!state.sorcery?.spentHp
      || studied > 0 || !!state.alchemy?.mixtures?.length || attuned || preparations > 0 || current.wards.length > 0 || resistances.length > 0
      || current.potions.armoredRounds > 0 || current.potions.speedBonus > 0 || current.potions.freedomRounds > 0
      || current.potions.clearbreathRounds > 0 || current.potions.longbreathRounds > 0 || current.potions.flyingRounds > 0
      || current.potions.levitationRounds > 0 || current.potions.iceSkinRounds > 0 || current.potions.giantStrengthRounds > 0
      || current.potions.growthRounds > 0 || current.potions.diminutionRounds > 0 || current.gaseous
      || potionSenses.length > 0 || current.potionFocus || current.beast || momentum || deadeye > 0 || state.paragonUsed || alchemicalExposures)
      && <ul className="play-status-summary" aria-label={t('Efeitos ativos', 'Active effects')}>
      {visibleStatuses.map((id) => {
        const effects = state.effects?.filter((effect) => effect.id === id) ?? []
        const classRage = id === 'berserk' ? current.rage : undefined
        const sources = effects.length + Number(state.conditions.includes(id)) + Number(!!classRage)
        const potion = sources === 1 ? effects.find((effect) => potionAnger(effect) || potionInvisibility(effect))?.duration : undefined
        const rounds = classRage?.remaining ?? (potion?.kind === 'rounds' ? potion.remaining : undefined)
        return <li key={id}>{statusRules[id][language].name}{sources > 1 && ` · ${sources}`}
          {id === 'unconscious' && current.asleep && ` · ${t('Sono', 'Sleep')}`}
          {potion?.kind === 'countdown' && ` · Cd${potion.sides}`}
          {rounds && ` · ${rounds} ${t(rounds === 1 ? 'rodada' : 'rodadas', rounds === 1 ? 'round' : 'rounds')}`}</li>
      })}
      {focuses.map((spell) => <li key={spell.id}>{t('Concentração', 'Focus')} · {focusedSpellName(language, spell)}</li>)}
      {potionSenses.map(({ family }) => <li key={family}>{mindPotionName(family, language === 'en')} · {t('Distante', 'Far')}</li>)}
      {current.potionFocus && <li>{current.potionFocus.family === 'esp' ? t('Telepatia · Distante', 'Telepathy · Far')
        : `${mindPotionName(current.potionFocus.family, language === 'en')} · ${controlledBeing(current.potionFocus, language === 'en')}`}</li>}
      {current.beast && <li>{t('Forma de fera', 'Beast form')} · {displayName(language, current.beast)}</li>}
      {alchemicalExposures?.['frigid-azote'] && <li>{t('Velocidade pela metade', 'Half Speed')}</li>}
      {alchemicalExposures?.thunderstone && <li>{t('Sem audição', 'Cannot hear')}</li>}
      {state.regenerations?.length ? <li>{t('Regeneração', 'Regeneration')} · {state.regenerations.map(regenerationNotation).join(', ')}</li> : null}
      {studied > 0 && <li>{t('Estudo', 'Study')} · {studied}d6</li>}
      {attuned && <li>{t('Afinidade mágica usada nesta rodada', 'Naturally Attuned used this round')}</li>}
      {momentum && <li>{t('Ímpeto · Vantagem no próximo ataque', 'Momentum · Favor on next attack')}</li>}
      {deadeye > 0 && <li>{t('Mira letal', 'Deadeye')} · {deadeye}/3</li>}
      {resistances.map((element) => <li key={element}>{t('Poção de resistência', 'Resistance potion')} · {elementName(element, language === 'en')}</li>)}
      <PotionStatusChips effects={current.potions} />
      {preparations > 0 && <li>{t('Preparos de feitiço', 'Spell preparations')} · {preparations}</li>}
      {state.paragonUsed && <li>{t('Aura exemplar usada nesta rodada', 'Paragon’s Aura used this Round')}</li>}
      {current.wards.some(({ self }) => self) && <li>{t('Escudo Arcano · +1 Armadura', 'Ward · +1 Armor')}</li>}
      {!current.wards.some(({ self }) => self) && current.wards.length > 0 && <li>{t('Escudo Arcano ativo', 'Ward active')}</li>}
      {state.alchemy?.mixtures?.length ? <li>{t('Misturas ativas', 'Active mixtures')} · {state.alchemy.mixtures.length}</li> : null}
      {powers > 0 && <li>{t('Poder avassalador', 'Overpowered')} · {powers === 1 ? 'Cd4!' : `${powers} × Cd4!`}</li>}
      {state.sorcery?.spentHp ? <li>{t(`${classFeatureTitles.tap} · −${state.sorcery.spentHp} PV máximos`,
        `Tap · −${state.sorcery.spentHp} Max HP`)}</li> : null}
    </ul>}
    <div className="play-tracker-panels">
      <ActiveBeastForm current={current} state={state} druidLevel={sheet.heroClass?.id === 'druid' ? sheet.level : 0} act={act} />
      <PlaySpellCasting key={sheet.heroClass?.id} sheet={sheet} state={state} current={current} act={act} />
      <details className="reference play-tracker-panel">
        <summary>{t('Ajustar recursos', 'Adjust resources')}</summary>
        <div className="play-tracker-body">
          <PlayClassActions sheet={sheet} state={state} current={current} act={act} />
          <PlayDamage sheet={sheet} state={state} current={current} act={act} />
          <PlaySacrifice sheet={sheet} state={state} current={current} act={act} />
          <PlayHarvest sheet={sheet} current={current} act={act} />
          <PlayResearch research={research} method="recall" sheet={sheet} current={current} />
          <PlayHealing sheet={sheet} state={state} current={current} act={act} />
          {powers > 0 && <label className="check-field">
            <input type="checkbox" checked={fromAbility} onChange={(event) => setFromAbility(event.target.checked)} />
            {t('Próximo dano ou Fadiga vem de uma habilidade própria', 'Next damage or Fatigue comes from your own Ability')}
          </label>}
          {hp !== null && <div>
            <QuantityField label={t('PV a ajustar', 'HP to adjust')} min={1} value={hpAmount} onChange={setHpAmount} />
            <p className="quiet">{t('Registre o valor final de dano ou cura confirmado na mesa.', 'Record the final damage or healing confirmed at the table.')}</p>
            <MoxieRollField id="play-direct-moxie" sides={moxieDie} value={moxie} onChange={setMoxie} />
            <div className="play-tracker-buttons">
              <button className="button" type="button" disabled={dead || !validDamage || !validMoxieRoll(moxieDie, moxieRoll)} onClick={() => {
                act({ type: 'damage', amount: damage, fromAbility: powers > 0 && fromAbility, moxieRoll })
                setFromAbility(false)
                setMoxie('')
              }}>{t('Sofrer dano', 'Take damage')}</button>
              <button className="button" type="button" disabled={dead || hp === maxHp || !validDamage} onClick={() => {
                act({ type: 'heal', amount: damage })
                setMoxie('')
              }}>{t('Curar PV', 'Heal HP')}</button>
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
      <PlayAllySupport sheet={sheet} state={state} current={current} act={act} />
      <PlayRecovery sheet={sheet} state={state} current={current} act={act} research={research} />
      <PlayConditions sheet={sheet} state={state} current={current} act={act} />
      {children}
    </div>
  </section>
}
