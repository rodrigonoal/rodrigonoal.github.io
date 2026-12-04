import { useState } from 'react'
import { classFeatureTitles } from '../catalog/editorial-names'
import type { Character } from '../domain/character'
import { layingOnHands, overtunedLuck, overtunedThreshold } from '../domain/class-play'
import { between } from '../domain/condition-effects'
import { sorceryCastLimit } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { integerOptions, QuantityField, SelectField } from './controls'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayBeastForm } from './PlayBeastForm'
import { PlayAlchemy } from './PlayAlchemy'
import { PlayWizard } from './PlayWizard'
import { PlayGunslinger, PlayMomentum } from './PlayDefenses'

type Props = {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}

export function PlayClassActions(props: Props) {
  const { sheet, current, act } = props
  const t = useT()
  switch (sheet.heroClass?.id) {
    case 'alchemist': return <PlayAlchemy {...props} />
    case 'barbarian': return <BarbarianRage {...props} />
    case 'fighter': return <PlayMomentum {...props} />
    case 'gunslinger': return <PlayGunslinger {...props} />
    case 'wizard': return <PlayWizard {...props} />
    case 'sorcerer': return <SorceryCasting {...props} />
    case 'druid': return <PlayBeastForm level={sheet.level} current={current} act={act} />
    case 'revelator': return sheet.level >= 2 ? <LayOnHands {...props} /> : null
    case 'bard': return sheet.level >= 2 ? <Overtuned {...props} /> : null
    case 'rogue': return sheet.level >= 10 ? <details className="reference play-recovery-source">
      <summary>{t('Tocaia', 'Waylay')}</summary>
      <div className="play-tracker-body">
        <p className="mechanics"><MechanicalText text={t('Após abater um inimigo ou usar Esquiva, gaste 1 Sorte para realizar uma ação imediata.',
          'After killing an enemy or using Evasive, spend 1 Luck to immediately take an Action.')} /></p>
        <div className="play-tracker-buttons">
          <button className="button" type="button" disabled={current.dead || !current.luck || current.conditions.has('incapacitated')}
            onClick={() => act({ type: 'waylay', trigger: 'kill' })}>{t('Gastar 1 Sorte após um abate', 'Spend 1 Luck after a kill')}</button>
          <button className="button" type="button" disabled={current.dead || !current.luck || current.conditions.has('incapacitated')}
            onClick={() => act({ type: 'waylay', trigger: 'evasive' })}>{t('Gastar 1 Sorte após Esquiva', 'Spend 1 Luck after Evasive')}</button>
        </div>
      </div>
    </details> : null
    default: return null
  }
}

function BarbarianRage({ sheet, state, current, act }: Props) {
  const t = useT()
  const rage = current.rage
  const ableToAttack = !current.dead && !current.conditions.has('incapacitated')
  const armor = sheet.gear.wornArmor?.item.id
  const reduction = Number(!armor || armor === 'light-armor') + Number(sheet.level >= 10)

  return <details className="reference play-recovery-source">
    <summary>{t(classFeatureTitles.rage, 'Rage')}{rage && ` · ${rage.remaining}`}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t('Entre em Fúria ao atacar um inimigo ou sofrer dano. A Fúria dura até 1 minuto. Registre o fim do turno para encerrá-la se você passou o turno sem atacar ou sofrer dano desde o turno anterior.',
        'Rage when you attack an enemy or take damage. Rage lasts up to 1 minute. Record the end of your Turn to end it if you have neither attacked nor taken damage since your last Turn.')} /></p>
      {rage && <p className="quiet" role="status">{rage.exerted ? t('Ataque ou dano registrado desde o turno anterior.', 'Attack or damage recorded since your last Turn.')
        : t('Até agora, nenhum ataque ou dano desde o turno anterior.', 'No attack or damage recorded since your last Turn.')}</p>}
      {reduction > 0 && <p className="mechanics"><MechanicalText text={t(`Em Fúria, reduza em ${reduction} o dano recebido por dado.`,
        `While Berserk, reduce damage taken by ${reduction} per damage die.`)} /></p>}
      <div className="play-tracker-buttons">
        <button type="button" className="button" disabled={!ableToAttack} onClick={() => act({ type: 'barbarian-rage', trigger: 'attack' })}>
          {rage ? t('Registrar ataque a inimigo', 'Record attack against an enemy') : t('Entrar em Fúria ao atacar', 'Rage when attacking')}</button>
        {!rage && <button type="button" className="text-button" disabled={current.dead || !state.barbarianHurt}
          onClick={() => act({ type: 'barbarian-rage', trigger: 'damage' })}>{t('Entrar em Fúria após sofrer dano', 'Rage after taking damage')}</button>}
        {(rage || state.barbarianHurt) && <button type="button" className="text-button" onClick={() => act({ type: 'end-barbarian-turn' })}>
          {t('Encerrar turno do Bárbaro', 'End Barbarian Turn')}</button>}
      </div>
    </div>
  </details>
}

function SorceryCasting({ sheet, state, current, act }: Props) {
  const t = useT()
  const [mana, setMana] = useState('0')
  const [hp, setHp] = useState('0')
  const [quicken, setQuicken] = useState(false)
  const [empower, setEmpower] = useState(false)
  const limit = sorceryCastLimit(current, quicken)
  const manaAmount = mana === '' ? -1 : Number(mana)
  const hpAmount = hp === '' ? -1 : Number(hp)
  const manaMax = Math.min(limit ?? 0, current.mana ?? 0)
  const hpMax = Math.min(Math.max(0, (limit ?? 0) - Math.max(0, manaAmount)), current.hp ?? 0)
  const ready = limit !== null && between(manaAmount, 0, manaMax) && between(hpAmount, 0, hpMax) && (!empower || state.fatigue < 5)

  return <details className="reference play-recovery-source">
    <summary>{t('Conjuração do Feiticeiro', 'Sorcerer casting')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        `${classFeatureTitles.tap} permite pagar Mana com PV. Cada PV gasto reduz também os PV máximos até o Descanso. Informe o custo confirmado na mesa.`,
        'Tap lets you pay Mana costs with HP. Each HP spent also reduces your Max HP until you Rest. Enter the cost confirmed at the table.',
      )} /></p>
      {current.fastCastMax !== null && <label className="check-field"><input type="checkbox" checked={quicken}
        onChange={(event) => setQuicken(event.target.checked)} />
        {t(`Conjuração rápida · abrir mão do movimento · limite ${current.fastCastMax}`, `Quickening · skip Move · limit ${current.fastCastMax}`)}</label>}
      {sheet.level >= 10 && <label className="check-field"><input type="checkbox" checked={empower} disabled={state.fatigue === 5 && !empower}
        onChange={(event) => setEmpower(event.target.checked)} />{t('Ativar Poder avassalador · +1 Fadiga', 'Activate Overpowered · +1 Fatigue')}</label>}
      <p className="quiet">{limit === null ? quicken && current.canCast
        ? t('Conjuração rápida exige movimento disponível.', 'Quickening requires available movement.')
        : t('Verifique as condições e o foco empunhado para conjurar.', 'Check your statuses and held Trinket before casting.')
        : t(`Limite desta conjuração · ${limit}`, `Cast limit · ${limit}`)}</p>
      <QuantityField id="play-sorcery-mana" label={t('Mana a gastar', 'Mana to spend')} min={0} max={manaMax} value={mana} onChange={setMana} />
      <QuantityField id="play-sorcery-hp" label={t('PV a gastar como Mana', 'HP to spend as Mana')} min={0} max={hpMax} value={hp} onChange={setHp} />
      {ready && (hpAmount > 0 && current.hp === hpAmount || empower && state.fatigue === 4) && <p className="warning" role="status">{t(
        'Esta conjuração deixa o personagem a 0 PV.', 'This casting drops your character to 0 HP.',
      )}</p>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        act({ type: 'sorcery-cast', mana: manaAmount, hp: hpAmount, quicken, empower })
        setMana('0')
        setHp('0')
        setQuicken(false)
        setEmpower(false)
      }}>{t('Registrar conjuração', 'Record casting')}</button></div>
    </div>
  </details>
}

function LayOnHands({ sheet, current, act }: Props) {
  const t = useT()
  const { sides, modifier } = layingOnHands(sheet.level)
  const [target, setTarget] = useState('')
  const [roll, setRoll] = useState('')
  const [sickenedAlly, setSickenedAlly] = useState(false)
  const [healing, setHealing] = useState<number>()
  const sickened = target === 'ally' ? sickenedAlly : current.conditions.has('sickened')
  const ready = !!current.mana && !current.dead && !current.conditions.has('incapacitated') && between(Number(roll), 1, sides)
    && (target === 'ally' || target === 'self' && current.hp !== null && current.hp !== current.maxHp)

  return <details className="reference play-recovery-source">
    <summary>{t('Imposição de mãos', 'Lay on Hands')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        `Gaste 1 Mana e sua ação ou abra mão do movimento para curar d${sides} + ${modifier} PV.`,
        `Spend 1 Mana and an Action or skip your Move to heal d${sides} + ${modifier} HP.`,
      )} /></p>
      {current.immune.length > 0 && <p className="mechanics"><MechanicalText text={t(
        'Determinação divina concede imunidade a Cego, Paralisado e Enjoado. A cura remove as três condições do alvo.',
        'Divine Resolve grants immunity to Blinded, Paralyzed, and Sickened. The healing removes all three from its target.',
      )} /></p>}
      <SelectField id="play-lay-target" label={t('Alvo da cura', 'Healing target')} value={target}
        options={[{ id: 'self', name: t('Meu personagem', 'My character') }, { id: 'ally', name: t('Outro ser Imediato', 'Another Close being') }]}
        onChange={(value) => { setTarget(value); setSickenedAlly(false); setHealing(undefined) }} />
      {target === 'ally' && <label className="check-field"><input type="checkbox" checked={sickenedAlly}
        onChange={(event) => setSickenedAlly(event.target.checked)} />{t('Alvo Enjoado antes da cura', 'Target Sickened before healing')}</label>}
      <SelectField id="play-lay-roll" label={t(`Resultado do d${sides}`, `d${sides} result`)}
        value={roll} options={integerOptions(1, sides)} onChange={setRoll} />
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        if (target !== 'self' && target !== 'ally') return
        act({ type: 'lay-on-hands', roll: Number(roll), target })
        setHealing(target === 'ally' ? Math.max(0, Number(roll) + modifier - (sickened ? 2 : 0)) : undefined)
        setRoll('')
      }}>{t('Registrar Imposição de mãos', 'Record Lay on Hands')}</button></div>
      {healing !== undefined && <p role="status">{t(
        `Cura para o alvo · ${healing} PV${current.immune.length ? ' · remova Cego, Paralisado e Enjoado' : ''}`,
        `Target healing · ${healing} HP${current.immune.length ? ' · remove Blinded, Paralyzed, and Sickened' : ''}`,
      )}</p>}
    </div>
  </details>
}

function Overtuned({ sheet, current, act }: Props) {
  const t = useT()
  const [before, setBefore] = useState('')
  const [bonus, setBonus] = useState('')
  const threshold = overtunedThreshold(sheet.level)
  const ready = !current.dead && current.luck !== null && overtunedLuck(sheet.level, Number(before), Number(bonus))
  return <details className="reference play-recovery-source">
    <summary>{t('Afinação perfeita', 'Overtuned')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        `Ganhe 1 Sorte quando um bônus de d6 que você concede elevar o resultado do d20 a ${threshold} ou mais.`,
        `Gain 1 Luck when a d6 bonus you grant raises the d20 result to ${threshold} or higher.`,
      )} /></p>
      <SelectField id="play-overtuned-before" label={t('Resultado antes do bônus', 'Result before the bonus')} value={before}
        options={integerOptions(1, 20)} onChange={setBefore} />
      {sheet.level >= 10 ? <QuantityField id="play-overtuned-bonus" label={t('Total do bônus de d6', 'd6 bonus total')}
        min={1} value={bonus} onChange={setBonus} />
        : <SelectField id="play-overtuned-bonus" label={t('Bônus de d6', 'd6 bonus')} value={bonus}
          options={integerOptions(1, 6)} onChange={setBonus} />}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        act({ type: 'overtuned', before: Number(before), bonus: Number(bonus) })
        setBefore('')
        setBonus('')
      }}>{t('Registrar 1 Sorte por Afinação', 'Record 1 Luck from Overtuned')}</button></div>
    </div>
  </details>
}
