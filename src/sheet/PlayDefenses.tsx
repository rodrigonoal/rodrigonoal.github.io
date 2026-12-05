import { useState } from 'react'
import { classFeatureTitles } from '../catalog/editorial-names'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import type { Skill } from '../domain/choices'
import { attackDefenseOptions, gritConditions, gritCost, rangedWeaponOptions } from '../domain/defense-play'
import type { RangedShot, ShootingIrons, WeaponDefense } from '../domain/defense-play'
import { weaponDieText } from '../domain/gear'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { QuantityField, SelectField } from './controls'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

type Props = { sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void }
type RangedOptions = ReturnType<typeof rangedWeaponOptions>
type RangedChoice = { weapon: string; ammo?: string }
const emptyChoice: RangedChoice = { weapon: '' }

function attackLabel(sheet: Character, attack: Character['gear']['attacks'][number], english: boolean) {
  const found = sheet.gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
  if (!found) return attack.name
  return (english ? found.line.item.original : attack.name) + (found.line.quantity > 1 ? ` (${found.copy})` : '')
}

function rangedSelection(options: RangedOptions, choice: RangedChoice) {
  const chosen = options.find(({ attack }) => attack.id === choice.weapon) ?? (options.length === 1 ? options[0] : undefined)
  const ammo = chosen?.ammo.find(({ key }) => key === choice.ammo)?.key ?? (chosen?.ammo.length === 1 ? chosen.ammo[0].key : undefined)
  return { chosen, ammo }
}

function RangedWeaponFields({ sheet, prefix, options, choice, onChange, deadeye }: {
  sheet: Character; prefix: string; options: RangedOptions; choice: RangedChoice; onChange: (choice: RangedChoice) => void; deadeye: number
}) {
  const t = useT()
  const language = useLanguage()
  const { chosen, ammo } = rangedSelection(options, choice)
  return <>
    <SelectField id={`${prefix}-weapon`} label={t('Arma de Pontaria', 'Ranged weapon')} value={chosen?.attack.id ?? ''}
      options={options.map(({ attack }) => ({ id: attack.id, name: attackLabel(sheet, attack, language === 'en') }))}
      onChange={(weapon) => onChange({ weapon })} />
    {chosen && <p className="quiet">{t('Pontaria', 'Ranged')} {chosen.skill.difficulty ?? '—'} · {t('Crítico', 'Critical')} {chosen.attack.critic - deadeye}+</p>}
    {chosen?.ammoRequired && <SelectField id={`${prefix}-ammo`} label={t('Munição a gastar', 'Ammunition to spend')} value={ammo ?? ''}
      options={chosen.ammo.map(({ key, item, carried }) => ({ id: key, name: displayName(language, item), hint: String(carried) }))}
      blank={chosen.ammo.length ? undefined : t('Sem munição na carga', 'No carried ammunition')}
      onChange={(ammo) => onChange({ weapon: chosen.attack.id, ammo })} />}
  </>
}

export function useIncomingDefenses(sheet: Character, state: PlayState, current: ReturnType<typeof playResources>, source: string, protector: boolean, prefix = 'play') {
  const t = useT()
  const language = useLanguage()
  const [picked, setPicked] = useState('')
  const [skill, setSkill] = useState<Skill>()
  const [outcome, setOutcome] = useState<WeaponDefense['outcome']>()
  const [benefit, setBenefit] = useState<WeaponDefense['benefit']>()
  const [rolls, setRolls] = useState<Record<string, string>>({})
  const [rangedChoice, setRangedChoice] = useState<RangedChoice>(emptyChoice)
  const [ironsOutcome, setIronsOutcome] = useState<ShootingIrons['outcome']>()
  const [ironsDamage, setIronsDamage] = useState('')
  const [ironsLuck, setIronsLuck] = useState(false)
  const able = current.canAttack && !current.beast
  const defenses = able && (source === 'attack' || source === 'spell')
    ? attackDefenseOptions(sheet, current.conditions.has('berserk'), current.attackDice.smaller) : []
  const attack = defenses.find(({ attack }) => attack.id === picked)?.attack ?? (defenses.length === 1 ? defenses[0].attack : undefined)
  const chosenSkill = attack?.skills.find(({ id }) => id === skill)?.id ?? (attack?.skills.length === 1 ? attack.skills[0].id : undefined)
  const ranged = able && !protector && source === 'attack' && sheet.heroClass?.id === 'gunslinger' ? rangedWeaponOptions(sheet) : []
  const ironsAvailable = ranged.length > 0 && !state.gunslinger?.ironsUsed
  const shot = rangedSelection(ranged, rangedChoice)

  const weaponDefense: WeaponDefense | undefined = defenses.length && outcome && attack && chosenSkill ? {
    weapon: attack.id, skill: chosenSkill, outcome, benefit: outcome === 'critical' ? benefit : undefined,
    dice: outcome === 'failed' ? undefined : defenses.map(({ attack }) => ({ weapon: attack.id, roll: Number(rolls[attack.id] || 0) })),
  } : undefined
  const shootingIrons: ShootingIrons | undefined = ironsAvailable && ironsOutcome && shot.chosen ? {
    weapon: shot.chosen.attack.id, ammo: shot.ammo, outcome: ironsOutcome,
    damage: ironsOutcome === 'hit' && ironsDamage !== '' ? Number(ironsDamage) : undefined,
    ...(ironsOutcome === 'hit' && ironsLuck && { criticalLuck: true }),
  } : undefined

  const contents = <div className="play-tracker-body">
      {defenses.length > 0 && <fieldset className="play-round-effect">
        <legend>{t('Defesa com arma', 'Weapon Defense')}</legend>
        <SelectField id={`${prefix}-defense-result`} label={t('Teste no lugar de Reflexos', 'Check in place of a Reflex Save')}
          value={outcome ?? ''} blank={t('Sem usar Defesa', 'No weapon Defense')} options={[
            { id: 'passed', name: t('Sucesso', 'Success') }, { id: 'failed', name: t('Falha', 'Failure') }, { id: 'critical', name: t('Crítico', 'Critical') },
          ]} onChange={(value) => {
            setOutcome(value === 'passed' || value === 'failed' || value === 'critical' ? value : undefined)
            setBenefit(undefined)
            setRolls({})
          }} />
        {outcome && <>
          <SelectField id={`${prefix}-defense-weapon`} label={t('Arma usada no teste', 'Weapon used for the Check')}
            value={attack?.id ?? ''} options={defenses.map(({ attack }) => ({ id: attack.id, name: attackLabel(sheet, attack, language === 'en') }))}
            onChange={(value) => { setPicked(value); setSkill(undefined) }} />
          {attack && <SelectField id={`${prefix}-defense-skill`} label={t('Perícia de Defesa', 'Defense Skill')}
            value={chosenSkill ?? ''} options={attack.skills.map(({ id, name, difficulty }) => ({ id, name: `${language === 'en' ? englishSkills[id] : name} · ${difficulty ?? '—'}` }))}
            onChange={(value) => setSkill(attack.skills.find(({ id }) => id === value)?.id)} />}
          {outcome === 'critical' && <SelectField id={`${prefix}-defense-critical`} label={t('Benefício do crítico de Defesa', 'Defense critical benefit')}
            value={benefit ?? ''} options={[
              { id: 'luck', name: t('Ganhar 1 Sorte', 'Gain 1 Luck') }, { id: 'stat', name: t('Somar atributo à redução', 'Add Stat to the reduction') },
            ]} onChange={(value) => setBenefit(value === 'luck' || value === 'stat' ? value : undefined)} />}
          {outcome !== 'failed' && defenses.map(({ attack, die }) => <QuantityField key={attack.id} id={`${prefix}-defense-roll-${attack.id}`}
            label={`${attackLabel(sheet, attack, language === 'en')} · ${t('resultado bruto', 'raw roll')} (${weaponDieText(die)})`}
            min={1} max={die.exploding ? undefined : die.sides} value={rolls[attack.id] ?? ''}
            onChange={(value) => setRolls((previous) => ({ ...previous, [attack.id]: value }))} />)}
        </>}
      </fieldset>}
      {ranged.length > 0 && <fieldset className="play-round-effect">
        <legend>{t(classFeatureTitles['shooting-irons'], 'Shooting Irons')}</legend>
        {state.gunslinger?.ironsUsed ? <p className="quiet">{t('Já usado nesta rodada.', 'Already used this round.')}</p> : <>
          <SelectField id={`${prefix}-irons-result`} label={t('Tiro contra um ataque que acertaria', 'Shot against an attack that would hit')}
            value={ironsOutcome ?? ''} blank={t('Sem usar Tiro defensivo', 'No Shooting Irons')} options={[
              { id: 'hit', name: t('Acerto', 'Hit') }, { id: 'miss', name: t('Erro', 'Miss') },
            ]} onChange={(value) => {
              setIronsOutcome(value === 'hit' || value === 'miss' ? value : undefined)
              setIronsLuck(false)
            }} />
          {ironsOutcome && <RangedWeaponFields sheet={sheet} prefix={`${prefix}-irons`} options={ranged} choice={rangedChoice}
            onChange={setRangedChoice} deadeye={state.gunslinger?.deadeye ?? 0} />}
          {ironsOutcome === 'hit' && <QuantityField id={`${prefix}-irons-damage`} label={t('Dano do tiro confirmado na mesa', 'Shot damage confirmed at the table')}
            min={0} value={ironsDamage} onChange={setIronsDamage} />}
          {ironsOutcome === 'hit' && <label className="check-field"><input type="checkbox" checked={ironsLuck}
            onChange={(event) => setIronsLuck(event.target.checked)} />{t('O crítico do tiro concedeu 1 Sorte', 'The shot’s critical granted 1 Luck')}</label>}
        </>}
      </fieldset>}
  </div>
  const fields = (defenses.length > 0 || ranged.length > 0) && (protector ? contents : <details className="reference play-recovery-source">
    <summary>{t('Reações ao dano', 'Damage reactions')}</summary>{contents}
  </details>)

  return { fields, weaponDefense, shootingIrons, usingDefense: defenses.length > 0 && !!outcome,
    ready: (!defenses.length || !outcome || !!weaponDefense) && (!ironsAvailable || !ironsOutcome || !!shootingIrons),
    reset: () => { setOutcome(undefined); setBenefit(undefined); setRolls({}); setIronsOutcome(undefined); setIronsDamage(''); setIronsLuck(false) },
  }
}

export function PlayMomentum({ state, current, act }: Props) {
  const t = useT()
  const able = !current.dead && !current.conditions.has('incapacitated')

  return <details className="reference play-recovery-source">
    <summary>{t(classFeatureTitles.momentum, 'Momentum')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t('Passe em uma resistência contra um ataque inimigo ou reduza o dano dele a 0 para ganhar Vantagem no próximo ataque até o fim do turno.',
        'Pass a Save against an enemy attack or reduce its damage to 0 to gain Favor on your next attack before the end of your Turn.')} /></p>
      <div className="play-tracker-buttons">
        <button type="button" className="button" disabled={!able || !!state.momentum} onClick={() => act({ type: 'fighter-save' })}>
          {t('Registrar resistência bem-sucedida', 'Record passed Save')}</button>
        {state.momentum && <>
          <button type="button" className="button" disabled={!able} onClick={() => act({ type: 'use-momentum' })}>
            {t('Usar Ímpeto no próximo ataque', 'Use Momentum on the next attack')}</button>
          <button type="button" className="text-button" onClick={() => act({ type: 'end-combat-turn' })}>{t('Encerrar turno do Guerreiro', 'End Fighter Turn')}</button>
        </>}
      </div>
    </div>
  </details>
}

export function PlayGunslinger({ sheet, state, current, act }: Props) {
  const t = useT()
  const language = useLanguage()
  const [choice, setChoice] = useState<RangedChoice>(emptyChoice)
  const [outcome, setOutcome] = useState<RangedShot['outcome']>()
  const [criticalLuck, setCriticalLuck] = useState(false)
  const [attemptHarm, setAttemptHarm] = useState(false)
  const [condition, setCondition] = useState('')
  const options = rangedWeaponOptions(sheet)
  const { chosen, ammo } = rangedSelection(options, choice)
  const ready = current.canAttack && !current.beast
  const deadeye = state.gunslinger?.deadeye ?? 0
  const cost = gritCost(sheet.level)
  const curable = gritConditions.filter((id) => state.conditions.includes(id) || state.effects?.some((effect) => effect.id === id)
    || id === 'dazed' && current.alchemicalExposures?.['levin-shell'])
  const remove = curable.find((id) => id === condition)

  return <details className="reference play-recovery-source" id="play-gunslinger">
    <summary>{t(classFeatureTitles.deadeye, 'Deadeye')} · {deadeye}/3</summary>
    <div className="play-tracker-body">
      {options.length > 0 && <>
        <RangedWeaponFields sheet={sheet} prefix="play-deadeye" options={options} choice={choice}
          onChange={(value) => { setChoice(value); setAttemptHarm(false) }} deadeye={deadeye} />
        <SelectField id="play-deadeye-result" label={t('Resultado do ataque à distância', 'Ranged attack result')} value={outcome ?? ''}
          options={[
            { id: 'hit', name: t('Acerto', 'Hit') }, { id: 'miss', name: t('Erro', 'Miss') },
            ...(sheet.level >= 10 ? [{ id: 'kill', name: t('Abate', 'Kill') }] : []),
          ]} onChange={(value) => {
            setOutcome(value === 'hit' || value === 'miss' || value === 'kill' ? value : undefined)
            setCriticalLuck(false)
          }} />
        {outcome && outcome !== 'miss' && <label className="check-field"><input type="checkbox" checked={criticalLuck}
          onChange={(event) => setCriticalLuck(event.target.checked)} />{t('O crítico do ataque concedeu 1 Sorte', 'The attack’s critical granted 1 Luck')}</label>}
        {outcome && outcome !== 'kill' && current.invisibleByPotion && <label className="check-field"><input type="checkbox"
          checked={attemptHarm} onChange={(event) => setAttemptHarm(event.target.checked)} />
          {t('Tentei ferir outro ser com este ataque', 'I tried to harm another Being with this attack')}</label>}
        <div className="play-tracker-buttons"><button type="button" className="button" disabled={!ready || !outcome || !chosen || chosen.ammoRequired && !ammo}
          onClick={() => {
            if (!chosen || !outcome) return
            act({ type: 'gunslinger-shot', weapon: chosen.attack.id, ammo, outcome,
              ...(outcome !== 'miss' && criticalLuck && { criticalLuck: true }),
              ...(current.invisibleByPotion && attemptHarm && { attemptHarm: true }),
            })
            setOutcome(undefined)
            setCriticalLuck(false)
            setAttemptHarm(false)
          }}>{t('Registrar ataque à distância', 'Record ranged attack')}</button></div>
      </>}
      {cost !== undefined && curable.length > 0 && <fieldset className="play-round-effect">
        <legend>{t('Fibra', 'Grit')} · {cost} {t('acúmulos', 'stacks')}</legend>
        <SelectField id="play-grit-condition" label={t('Condição a remover no início do turno', 'Status to remove at the start of your Turn')}
          value={remove ?? ''} options={curable.map((id) => ({ id, name: statusRules[id][language].name }))} onChange={setCondition} />
        <div className="play-tracker-buttons"><button type="button" className="button" disabled={!ready || !remove || deadeye < cost || state.gunslinger?.gritUsed}
          onClick={() => { if (remove) act({ type: 'gunslinger-grit', id: remove }); setCondition('') }}>{t('Usar Fibra', 'Use Grit')}</button></div>
      </fieldset>}
      <div className="play-tracker-buttons">
        {sheet.level >= 10 && <button type="button" className="text-button" disabled={current.dead || deadeye === 3}
          onClick={() => act({ type: 'gunslinger-kill' })}>{t('Registrar outro abate', 'Record another kill')}</button>}
        {state.gunslinger && <button type="button" className="text-button" onClick={() => act({ type: 'end-combat-turn' })}>
          {t('Encerrar turno do Pistoleiro', 'End Gunslinger Turn')}</button>}
      </div>
    </div>
  </details>
}
