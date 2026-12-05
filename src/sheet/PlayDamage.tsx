import { useState } from 'react'
import type { Character } from '../domain/character'
import { damageAffinity, damageSources } from '../domain/damage-play'
import type { IncomingDamage } from '../domain/damage-play'
import { damageKindNames, damageKinds, isDamageKind } from '../domain/choices'
import type { DamageKind } from '../domain/choices'
import { canSacrifice, incomingDamagePreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { moxieDamageDie, validMoxieRoll } from '../domain/pugilist-play'
import { QuantityField, SelectField } from './controls'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'
import { useIncomingDefenses } from './PlayDefenses'
import { MoxieRollField } from './MoxieRollField'

const sources: Record<IncomingDamage['source'], [string, string]> = {
  attack: ['Ataque', 'Attack'], spell: ['Feitiço', 'Spell'], status: ['Condição · ignora Armadura', 'Status · ignores Armor'], other: ['Outra fonte', 'Other source'],
}
const reductions = {
  armor: ['Armadura', 'Armor'], rage: ['Fúria', 'Rage'], 'rip-and-tear': ['Dilacerar', 'Rip and Tear'], tempest: ['Tempestade interior', 'Tempest Within'],
  mithridatism: ['Mitridatismo', 'Mithridatism'], potion: ['Poção de resistência', 'Resistance potion'],
  draconic: ['Resiliência dracônica', 'Draconic Resilience'], defense: ['Defesa', 'Defense'], 'shooting-irons': ['Tiro defensivo', 'Shooting Irons'],
} as const
const quantity = (value: string) => value === '' ? -1 : Number(value)

export function PlayDamage({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const [source, setSource] = useState<IncomingDamage['source']>('attack')
  const [kind, setKind] = useState<DamageKind>('other')
  const [total, setTotal] = useState('')
  const [dice, setDice] = useState('1')
  const [penetration, setPenetration] = useState('0')
  const [affinity, setAffinity] = useState<IncomingDamage['affinity']>()
  const [relic, setRelic] = useState(false)
  const [weakDie, setWeakDie] = useState('')
  const [fromAbility, setFromAbility] = useState(false)
  const [enemy, setEnemy] = useState(true)
  const [target, setTarget] = useState<IncomingDamage['target']>('self')
  const [passedSave, setPassedSave] = useState(false)
  const [moxie, setMoxie] = useState('')
  const [last, setLast] = useState<{ damage: number; ally: boolean }>()
  const canBeOwnAbility = !!state.sorcery?.powers.length
  const canProtect = sheet.countPerk('protector') > 0
  const protector = canProtect && target === 'close-ally'
  const incomingSource = protector ? 'attack' : source
  const gaseous = current.gaseous && !protector && incomingSource === 'attack'
  const { weak, immune } = damageAffinity({ kind, relic, affinity, source: incomingSource }, current.beast, gaseous, current.formProfile)
  const relicField = <label className="check-field"><input type="checkbox" checked={relic} onChange={(event) => setRelic(event.target.checked)} />
    {t('O dano vem de uma Relíquia', 'Damage comes from a Relic')}</label>
  const reactions = useIncomingDefenses(sheet, state, current, incomingSource, protector)
  const fighter = !protector && sheet.heroClass?.id === 'fighter' && source === 'attack'
  const action: IncomingDamage = { type: 'receive-damage', target: protector ? 'close-ally' : 'self', source: incomingSource,
    kind, total: quantity(total), dice: quantity(dice), relic, affinity,
    ignoresArmor: source === 'status' || weak ? undefined : quantity(penetration), weakDie: weak ? quantity(weakDie) : undefined,
    fromAbility: canBeOwnAbility && fromAbility, enemyAttack: fighter && enemy,
    passedSave: fighter && enemy && !reactions.usingDefense && passedSave,
    weaponDefense: reactions.weaponDefense, shootingIrons: reactions.shootingIrons }
  const result = reactions.ready ? incomingDamagePreview(state, sheet, action, current) : undefined
  const moxieDie = moxieDamageDie(current, protector ? 0 : result?.damage ?? 0)
  const moxieRoll = moxieDie && moxie ? Number(moxie) : undefined
  if (current.hp === null) return null

  return <details className="reference play-recovery-source">
    <summary>{t('Calcular dano recebido', 'Calculate incoming damage')}</summary>
    <div className="play-tracker-body">
      {canProtect && <SelectField id="play-damage-target" label={t('Quem recebe o dano?', 'Who takes the damage?')} value={target ?? 'self'}
        options={[{ id: 'self', name: t('Meu personagem', 'My character') }, { id: 'close-ally', name: t('Aliado Imediato · Protetor', 'Close ally · Protector') }]}
        onChange={(value) => {
          setTarget(value === 'close-ally' ? 'close-ally' : 'self')
          reactions.reset()
          setTotal('')
          setPassedSave(false)
          setMoxie('')
        }} />}
      {protector ? <p className="mechanics"><MechanicalText text={t('Após um aliado Imediato falhar em Reflexos, informe quanto dano ele sofreria e registre a Defesa feita em favor dele.',
        'After a Close ally fails a Reflex Save, enter the damage they would take and record the Defense you make for them.')} /></p> : <>
        <p className="mechanics"><MechanicalText text={t('Informe o total e quantos dados causaram o dano, incluindo dados extras por explosões. Registre cada fonte de dano separadamente.',
          'Enter total damage and the number of dice, including extra dice from explosions. Record each source of damage separately.')} /></p>
        <SelectField id="play-damage-source" label={t('Fonte do dano', 'Damage source')} value={source}
          options={damageSources.map((id) => ({ id, name: t(...sources[id]) }))} onChange={(value) => {
            const next = damageSources.find((id) => id === value)
            if (next) setSource(next)
          }} />
        <SelectField id="play-damage-kind" label={t('Tipo de dano', 'Damage type')} value={kind}
          options={damageKinds.map((id) => ({ id, name: t(damageKindNames[id][0], damageKindNames[id][1]) }))} onChange={(value) => {
            if (isDamageKind(value)) setKind(value)
          }} />
      </>}
      <QuantityField id="play-damage-total" label={protector ? t('Dano ao aliado antes da Defesa', 'Ally damage before Defense')
        : t('Dano rolado na mesa', 'Damage rolled at the table')} min={0} value={total} onChange={setTotal} />
      {!protector && <>
        <QuantityField id="play-damage-dice" label={t('Quantidade de dados de dano', 'Number of damage dice')} min={0} value={dice} onChange={setDice} />
        {gaseous && relicField}
        <details className="reference play-recovery-source">
          <summary>{t('Ajustes da fonte', 'Source adjustments')}</summary>
          <div className="play-tracker-body">
            {source !== 'status' && !weak && <QuantityField id="play-damage-penetration" label={t('Armadura ignorada pela fonte', 'Armor ignored by the source')}
              min={0} max={current.armor} value={penetration} onChange={setPenetration} />}
            {!gaseous && relicField}
            <SelectField id="play-damage-affinity" label={t('Defesa confirmada pela mesa', 'Defense confirmed by the table')} value={affinity ?? ''}
              blank={t('Usar as defesas da ficha', 'Use the sheet’s defenses')} options={[
                { id: 'weak', name: t('Fraqueza a esta fonte', 'Weak to this source') }, { id: 'immune', name: t('Imune a esta fonte', 'Immune to this source') },
              ]} onChange={(value) => setAffinity(value === 'weak' || value === 'immune' ? value : undefined)} />
            {canBeOwnAbility && <label className="check-field"><input type="checkbox" checked={fromAbility} onChange={(event) => setFromAbility(event.target.checked)} />
              {t('O dano vem de uma habilidade própria', 'Damage comes from your own Ability')}</label>}
            {fighter && <label className="check-field"><input type="checkbox" checked={enemy} onChange={(event) => setEnemy(event.target.checked)} />
              {t('O ataque veio de um inimigo', 'An enemy made the attack')}</label>}
            {fighter && enemy && !reactions.usingDefense && <label className="check-field"><input type="checkbox" checked={passedSave} onChange={(event) => setPassedSave(event.target.checked)} />
              {t('Passei na resistência contra o ataque', 'I passed the Save against the attack')}</label>}
          </div>
        </details>
      </>}
      {reactions.fields}
      {!protector && weak && <QuantityField id="play-damage-weak" label={t('Resultado do dado extra da Fraqueza', 'Weakness extra damage die result')}
        min={1} value={weakDie} onChange={setWeakDie} />}
      {!protector && immune && <p className="quiet">{t('Imune a esta fonte de dano.', 'Immune to this damage source.')}</p>}
      {result && <div aria-live="polite">
        <p className="mechanics"><strong className="mechanic-key">{t(`Dano final · ${result.damage} PV`, `Final damage · ${result.damage} HP`)}</strong></p>
        {result.reductions.length > 0 && <p className="quiet">{result.reductions.map(({ id, amount }) =>
          `${t(reductions[id][0], reductions[id][1])} −${amount}`).join(' · ')}</p>}
      </div>}
      <MoxieRollField id="play-damage-moxie" sides={moxieDie} value={moxie} onChange={setMoxie} />
      <div className="play-tracker-buttons"><button type="button" className="button" disabled={!result || !validMoxieRoll(moxieDie, moxieRoll)} onClick={() => {
        if (!result) return
        act({ ...action, moxieRoll })
        setLast({ damage: result.damage, ally: protector })
        setTotal('')
        setWeakDie('')
        setFromAbility(false)
        setPassedSave(false)
        setMoxie('')
        reactions.reset()
      }}>{protector ? t('Registrar Defesa do aliado', 'Record ally Defense') : t('Aplicar dano calculado', 'Apply calculated damage')}</button></div>
      {last && <p className="quiet" role="status">{last.ally ? t(`Dano para o aliado · ${last.damage} PV`, `Damage for the ally · ${last.damage} HP`)
        : t(`Dano registrado · ${last.damage} PV`, `Damage recorded · ${last.damage} HP`)}</p>}
    </div>
  </details>
}

export function PlaySacrifice({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const [total, setTotal] = useState('')
  const [recorded, setRecorded] = useState<number>()
  const [moxie, setMoxie] = useState('')
  if (!sheet.countPerk('selfless')) return null
  const amount = quantity(total)
  const moxieDie = moxieDamageDie(current, amount)
  const moxieRoll = moxieDie && moxie ? Number(moxie) : undefined
  const ready = canSacrifice(state, sheet, current) && Number.isSafeInteger(amount) && amount > 0 && validMoxieRoll(moxieDie, moxieRoll)

  return <details className="reference play-recovery-source">
    <summary>{t('Sacrifício', 'Selfless')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t(
        'Uma vez por turno, sofra o dano que um aliado Próximo receberia. Informe o dano final do aliado. A ficha desconta esse valor inteiro dos seus PV.',
        'Once per Turn, take the damage a Near ally would have taken. Enter the ally’s final damage. The sheet subtracts it from your HP without reduction.',
      )} /></p>
      {state.sacrificeUsed ? <p className="quiet">{t('Sacrifício já usado neste turno.', 'Selfless already used this Turn.')}</p>
        : <QuantityField id="play-sacrifice-damage" label={t('Dano final do aliado', 'Ally’s final damage')} min={1} value={total} onChange={setTotal} />}
      <MoxieRollField id="play-sacrifice-moxie" sides={moxieDie} value={moxie} onChange={setMoxie} />
      <div className="play-tracker-buttons">
        <button type="button" className="button" disabled={!ready} onClick={() => {
          if (!ready) return
          act({ type: 'sacrifice-damage', amount, moxieRoll })
          setRecorded(amount)
          setTotal('')
          setMoxie('')
        }}>{t('Assumir dano do aliado', 'Take the ally’s damage')}</button>
        {state.sacrificeUsed && <button type="button" className="text-button" onClick={() => act({ type: 'next-other-turn' })}>
          {t('Registrar próximo turno', 'Record next Turn')}</button>}
      </div>
      {recorded !== undefined && <p role="status">{t(`Dano assumido · ${recorded} PV`, `Damage taken for the ally · ${recorded} HP`)}</p>}
    </div>
  </details>
}
