import { useState } from 'react'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import type { CurableCondition } from '../domain/healing-play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { alchemicalPotency, healingPotionHp, potionPotency } from '../domain/potion-play'
import type { PotionPotency } from '../domain/potion-play'
import { potionRanks, potionSupply } from '../domain/supplies'
import type { PotionRank } from '../domain/supplies'
import { integerOptions, QuantityField, SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { HealingChoiceFields, HealingTiming, useHealingChoices } from './PlayHealing'

export function PlayPotion({ family, sheet, state, current, enabled, waiting = false, act }: {
  family: 'mana' | 'healing' | 'regeneration'; sheet: Character; state: PlayState; current: ReturnType<typeof playResources>
  enabled: boolean; waiting?: boolean; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [rank, setRank] = useState<PotionRank>()
  const [dice, setDice] = useState('')
  const [carried, setCarried] = useState(false)
  const [origin, setOrigin] = useState('')
  const [tableBonus, setTableBonus] = useState('1')
  const [rolled, setRolled] = useState('')
  const [last, setLast] = useState<{ redirected: number; cure: CurableCondition[] }>()
  const mana = family === 'mana'
  const regeneration = family === 'regeneration'
  const title = mana ? t('Poção de Mana', 'Mana Potion') : regeneration ? t('Poção de regeneração', 'Regeneration Potion') : t('Poção de cura', 'Healing Potion')
  const potions = (rank: PotionRank) => sheet.gear.lines.find(({ key }) => key === potionSupply(family, rank))?.carried ?? 0
  const count = rank ? potions(rank) : 0
  const ownBonus = alchemicalPotency(sheet.heroClass?.id, sheet.level)
  const source: PotionPotency | undefined = origin === 'self' ? { source: 'self' }
    : origin === 'table' ? { source: 'table', bonus: Number(tableBonus) } : undefined
  const potency = mana ? 0 : potionPotency(source, sheet.heroClass?.id, sheet.level)
  const total = dice === '' ? -1 : Number(dice)
  const diceCount = potency && rolled !== '' ? Number(rolled) : rank
  const healing = !mana && !regeneration && rank && potency !== undefined && diceCount !== undefined && (!potency || rolled !== '')
    ? healingPotionHp(rank, total, diceCount, potency, current.conditions.has('sickened')) : undefined
  const validRoll = mana ? !!rank && total >= rank && total <= rank * 6 : healing !== undefined
  const selection = useHealingChoices({ sheet, state, current }, healing ? {
    type: 'apply-healing', source: { type: 'table', amount: healing }, target: { type: 'self' }, cure: [],
  } : undefined)
  const { choices, confirmed } = selection
  const cleric = confirmed && (choices.bonus || choices.cure.length || choices.overflow) ? choices : undefined
  const requiresOverflow = !mana && !regeneration && current.hp === current.maxHp

  return <details className="reference play-recovery-source">
    <summary>{title}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={mana ? t(
        'Some os d6 da poção antes de acrescentar o grau. Após recuperar Mana com a poção, você precisa recuperar Mana com um Descanso para voltar a se beneficiar dela.',
        'Enter the sum of the potion’s d6 rolls before adding its rank. After recovering Mana with a potion, you must recover Mana from a Rest before benefiting from it again.',
      ) : regeneration ? t(
        'Registre o resultado do dado regressivo de cura em Rodada e respiração. O grau da poção determina seu dado inicial.',
        'Enter each healing countdown result in Round and breathing. The potion rank sets the starting die.',
      ) : t(
        'Some os d6 da poção antes de acrescentar o grau. A ficha aplica a penalidade de Enjoado a cada dado de cura.',
        'Enter the sum of the potion’s d6 rolls before adding its rank. The sheet applies any Sickened penalty per healing die.',
      )} /></p>
      {waiting && <p className="quiet" role="status">{t('Aguarda reposição de Mana por Descanso.', 'Waiting for Mana recovery from a Rest.')}</p>}
      <SelectField id={`play-potion-${family}-rank`} label={t('Grau da poção', 'Potion rank')} value={rank?.toString() ?? ''}
        options={potionRanks.map((rank) => ({
          id: String(rank), name: `${['I', 'II', 'III'][rank - 1]} · ${regeneration ? `Cd${2 + 2 * rank}` : `${rank}d6+${rank}`}`,
          hint: potions(rank) ? t(`${potions(rank)} na carga`, `${potions(rank)} carried`) : undefined,
        }))} onChange={(id) => {
          const value = potionRanks.find((rank) => String(rank) === id)
          setRank(value)
          setCarried(value !== undefined && potions(value) > 0)
          setOrigin(!mana && ownBonus > 0 && value !== undefined && potions(value) > 0 ? 'self' : '')
          setDice('')
          setRolled(value === undefined ? '' : String(value))
          setLast(undefined)
          selection.reset()
        }} disabled={!enabled} />
      {rank && <>
        <SelectField id={`play-potion-${family}-source`} label={t('Origem da poção', 'Potion source')}
          value={carried ? 'carried' : 'provided'} options={[
            ...(count ? [{ id: 'carried', name: t(`Da carga · ${count}`, `Carried · ${count}`) }] : []),
            { id: 'provided', name: t('Recebida na mesa', 'Provided at the table') },
          ]} onChange={(value) => setCarried(value === 'carried')} disabled={!enabled} />
        {!mana && <SelectField id={`play-potion-${family}-potency`} label={t('Potência da dose', 'Dose Potency')} value={origin}
          blank={t('Dose comum', 'Standard dose')} options={[
            ...(ownBonus ? [{ id: 'self', name: t(`Seu item · +${ownBonus} por dado`, `Your item · +${ownBonus} per die`) }] : []),
            { id: 'table', name: t('Confirmada na mesa', 'Confirmed at the table') },
          ]} onChange={(id) => { setOrigin(id); setDice(''); setRolled(String(rank)); selection.reset() }} disabled={!enabled} />}
        {origin === 'table' && <QuantityField id={`play-potion-${family}-bonus`} label={t('Bônus de Potência por dado', 'Potency bonus per die')}
          value={tableBonus} min={1} onChange={setTableBonus} />}
        {regeneration && !!potency && <p className="mechanics"><MechanicalText text={t(
          'O primeiro resultado determina se o dado regressivo diminui. Some as explosões apenas à cura.',
          'The first result determines whether the countdown die shrinks. Add explosions to healing only.',
        )} /></p>}
        {!regeneration && (potency ? <>
          <p className="mechanics"><MechanicalText text={t('Os d6 podem explodir em 6. Inclua os dados extras na quantidade e na soma.',
            'The d6s can explode on 6. Include the extra dice in the count and total.')} /></p>
          <QuantityField id="play-potion-potent-dice" label={t('Quantidade de dados rolados', 'Number of dice rolled')}
            value={rolled} min={rank} onChange={setRolled} />
          <QuantityField id="play-potion-potent-total" label={t('Soma dos d6 com explosões', 'Sum of d6 rolls including explosions')}
            value={dice} min={rank} onChange={setDice} />
          {rolled !== '' && dice !== '' && !validRoll && <p className="warning" role="status">{t(
            'O total não corresponde à quantidade de dados e às explosões.', 'The total does not match the dice count and explosions.',
          )}</p>}
        </> : <SelectField id={`play-potion-${family}-dice`} label={t('Soma dos d6', 'Sum of d6 rolls')} value={dice}
          options={integerOptions(rank, rank * 6)} onChange={setDice} disabled={!enabled} />)}
        {!mana && !regeneration && selection.level >= 2 && <HealingChoiceFields selection={selection} id="play-potion-heal" />}
      </>}
      <div className="play-tracker-buttons"><button className="button" type="button"
        disabled={!enabled || !rank || potency === undefined || !regeneration && !validRoll || carried && !count || requiresOverflow && !cleric?.overflow}
        onClick={() => {
          if (!rank) return
          if (regeneration) act({ type: 'regeneration-potion', rank, potency: source, carried })
          else if (mana) act({ type: 'mana-potion', rank, roll: total, carried })
          else {
            act({ type: 'healing-potion', rank, roll: total, dice: diceCount, potency: source, cleric, carried })
            if (cleric && confirmed && (confirmed.redirected || cleric.cure.length)) setLast({ redirected: confirmed.redirected, cure: cleric.cure })
          }
          setRank(undefined)
          setDice('')
          setRolled('')
          setCarried(false)
          setOrigin('')
          selection.reset()
        }}>{t(`Registrar ${title}`, `Record ${title}`)}</button></div>
      {last && <p role="status">
        {last.cure.length > 0 && t(`Condições encerradas · ${last.cure.map((id) => statusRules[id][language].name).join(', ')}. `,
          `Ended statuses · ${last.cure.map((id) => statusRules[id][language].name).join(', ')}. `)}
        {last.redirected > 0 && t(`Ofereça ${last.redirected} PV de excedente a outro ser.`, `Give up to ${last.redirected} excess HP to another Being.`)}
      </p>}
      {!mana && !regeneration && selection.level >= 2 && <HealingTiming state={state} act={act} showLife={false} />}
    </div>
  </details>
}
