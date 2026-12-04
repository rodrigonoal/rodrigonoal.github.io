import { useState } from 'react'
import { alchemyItems } from '../catalog/magic'
import type { Character } from '../domain/character'
import { equippedItems } from '../domain/gear-actions'
import type { PlayAction, playResources } from '../domain/play'
import { angerDie, utilityPotionByItem } from '../domain/utility-potions'
import { integerOptions, SelectField } from './controls'
import { formatDistance } from './distance'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

const potions = alchemyItems.filter(({ id }) => utilityPotionByItem(id))
const breathingItems = new Set(['clearbreath', 'longbreath'])
const rules = {
  anger: [
    'A poção causa Em Fúria e encerra a Concentração. Registre o dado regressivo em Rodada e respiração ou informe a duração rolada pela mesa.',
    'The potion makes you Berserk and ends Focus. Record the countdown under Round and breathing, or enter the duration rolled at the table.',
  ],
  freedom: [
    'Por 1 hora, fique imune a Contido e Paralisado.',
    'For 1 hour, become immune to Restrained and Paralyzed.',
  ],
  clearbreath: [
    'Por 1 hora após inalar, ganhe Vantagem em testes de resistência contra odores nocivos e gases.',
    'For 1 hour after inhaling, gain Favor on Saves against foul smells and gases.',
  ],
  longbreath: [
    'Por 1 hora após inalar, prender a respiração suspende a contagem de falta de ar. A condição Incapacitado suspende a proteção.',
    'For 1 hour after inhaling, holding your breath pauses the time without air. The Incapacitated status suspends protection.',
  ],
  invulnerability: [
    'Por 1 minuto, some o grau da poção à Armadura e aos testes de resistência. Depois, espere 1 dia para receber o efeito de outra dose.',
    'For 1 minute, add the potion’s rank to Armor and Saves. Then wait 1 day before benefiting from another dose.',
  ],
  invisibility: [
    'Por até 1 hora, você e seus itens vestidos e carregados ficam Invisíveis. Tentar ferir outro ser encerra a invisibilidade da poção.',
    'For up to 1 hour, you and your worn and carried gear are Invisible. Attempting to harm another Being ends the potion’s invisibility.',
  ],
  speed: [
    'Por 1 hora, aumente a Velocidade conforme o grau. Cada dose tem sua própria duração.',
    'For 1 hour, increase Speed by 5 feet per rank. Each dose has its own duration.',
  ],
  flying: [
    'Por 1 hora, ganhe Velocidade de Voo de 37 m por turno.',
    'For 1 hour, gain a Fly Speed of 120 ft per Turn.',
  ],
  levitation: [
    'Por 1 hora, voe na vertical. Para se deslocar na horizontal, você precisa de impulso.',
    'For 1 hour, fly vertically. Horizontal movement requires momentum.',
  ],
  gaseous: [
    'Por 1 hora, atravesse frestas e fique imune ao dano de Ataques feitos sem Relíquias. Você derruba o equipamento e fica sem poder equipar, Atacar ou Conjurar.',
    'For 1 hour, pass through tiny gaps and become immune to damage from Attacks made without Relics. You drop equipped items and cannot Equip, Attack, or Cast.',
  ],
} as const

type PotionView = ReturnType<typeof playResources>['potions']

export function PotionStatusChips({ effects }: { effects: PotionView }) {
  const t = useT()
  return <>
    {effects.armoredRounds > 0 && <li>{t('Invulnerabilidade', 'Invulnerability')} · +{effects.armorAndSaveBonus}</li>}
    {effects.speedBonus > 0 && <li>{t('Velocidade', 'Speed')} · +{t(formatDistance(effects.speedBonus, false, true), formatDistance(effects.speedBonus, true, true))}</li>}
    {effects.freedomRounds > 0 && <li>{t('Liberdade', 'Freedom')}</li>}
    {effects.clearbreathRounds > 0 && <li>{t('Respiração Limpa', 'Clearbreath')}</li>}
    {effects.longbreathRounds > 0 && <li>{t('Fôlego Longo', 'Longbreath')}</li>}
    {effects.flyingRounds > 0 && <li>{t('Voo', 'Flying')}</li>}
    {effects.levitationRounds > 0 && <li>{t('Levitação', 'Levitation')}</li>}
    {effects.gaseousRounds > 0 && <li>{t('Forma Gasosa', 'Gaseous Form')}</li>}
  </>
}

export function PlayUtilityPotions({ sheet, current, act, inhalants = false }: {
  sheet: Character; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void; inhalants?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [id, setId] = useState('')
  const [carried, setCarried] = useState(false)
  const [angerDuration, setAngerDuration] = useState('')
  const potion = utilityPotionByItem(id)
  const angerSides = potion?.family === 'anger' ? angerDie(potion.rank) : null
  const effects = current.potions
  const count = (key: string) => sheet.gear.lines.find((line) => line.key === key)?.carried ?? 0
  const available = count(id)
  const prefix = inhalants ? 'play-breathing-potion' : 'play-utility-potion'
  const blocked = potion?.family === 'invulnerability' && !!effects.invulnerabilityRank
  const dropped = potion?.family === 'gaseous' && !current.gaseous ? equippedItems(sheet.gear) : []
  const rounds = (remaining: number) => t(
    `${remaining.toLocaleString('pt-BR')} ${remaining === 1 ? 'rodada restante' : 'rodadas restantes'}`,
    `${remaining.toLocaleString('en')} ${remaining === 1 ? 'round left' : 'rounds left'}`,
  )

  return <details className="reference play-recovery-source">
    <summary>{inhalants ? t('Preparados respiratórios', 'Breathing preparations') : t('Poções de combate e movimento', 'Combat and movement potions')}</summary>
    <div className="play-tracker-body">
      {inhalants ? <>
        {effects.clearbreathRounds > 0 && <p className="quiet">{t('Respiração Limpa', 'Clearbreath')} · {rounds(effects.clearbreathRounds)}</p>}
        {effects.longbreathRounds > 0 && <p className="quiet">{t('Fôlego Longo', 'Longbreath')} · {rounds(effects.longbreathRounds)}</p>}
      </> : <>
        {effects.armoredRounds > 0 && <p className="quiet">{t('Invulnerabilidade', 'Invulnerability')} · {rounds(effects.armoredRounds)}</p>}
        {effects.waitRounds > 0 && <p className="quiet" role="status">{t('Recarga de Invulnerabilidade', 'Invulnerability cooldown')} · {rounds(effects.waitRounds)}</p>}
        {effects.freedomRounds > 0 && <p className="quiet">{t('Liberdade', 'Freedom')} · {rounds(effects.freedomRounds)}</p>}
        {effects.flyingRounds > 0 && <p className="quiet">{t('Voo', 'Flying')} · {rounds(effects.flyingRounds)}</p>}
        {effects.levitationRounds > 0 && <p className="quiet">{t('Levitação', 'Levitation')} · {rounds(effects.levitationRounds)}</p>}
        {effects.gaseousRounds > 0 && <p className="quiet">{t('Forma Gasosa', 'Gaseous Form')} · {rounds(effects.gaseousRounds)}</p>}
        {effects.speedDoses.map(({ rank, remaining }, index) => <p className="quiet" key={index}>
          {t('Velocidade', 'Speed')} · +{t(formatDistance(rank * 5, false, true), formatDistance(rank * 5, true, true))} · {rounds(remaining)}
        </p>)}
      </>}
      <SelectField id={prefix} label={inhalants ? t('Preparado inalado', 'Inhaled preparation') : t('Poção consumida', 'Potion consumed')} value={id}
        options={potions.filter((entry) => breathingItems.has(entry.id) === inhalants).map((entry) => ({ id: entry.id, name: displayName(language, entry) }))}
        onChange={(value) => { setId(value); setCarried(count(value) > 0); setAngerDuration('') }} disabled={current.dead} />
      {potion && <>
        <p className="mechanics"><MechanicalText text={t(rules[potion.family][0], rules[potion.family][1])} /></p>
        {dropped.length > 0 && <div>
          <p className="quiet">{t('Estes itens caem e ficam fora da carga até serem recolhidos.', 'These items fall and stay out of your load until picked up.')}</p>
          <ul className="plain-list">{dropped.map(({ line, quantity }) => <li key={line.key}>{quantity} × {displayName(language, line.item)}</li>)}</ul>
        </div>}
        {angerSides && <SelectField id="play-anger-duration" label={t('Duração da Fúria da poção', 'Anger potion duration')}
          value={angerDuration} blank={t(`Cd${angerSides} por rodada`, `Cd${angerSides} each Round`)}
          options={integerOptions(1, angerSides).map((option) => ({
            ...option, name: option.id === '1' ? t('1 rodada', '1 round') : t(`${option.id} rodadas`, `${option.id} rounds`),
          }))} onChange={setAngerDuration} />}
        {potion.family === 'speed' && <p className="quiet">{t('Bônus desta dose', 'Bonus from this dose')} · +{formatDistance(5 * potion.rank, language === 'en', true)}</p>}
        <SelectField id={`${prefix}-source`} label={t('Origem desta dose', 'Source of this dose')}
          value={carried ? 'carried' : 'provided'} options={[
            ...(available ? [{ id: 'carried', name: t(`Da carga · ${available}`, `Carried · ${available}`) }] : []),
            { id: 'provided', name: t('Recebida na mesa', 'Provided at the table') },
          ]} onChange={(value) => setCarried(value === 'carried')} disabled={current.dead || blocked} />
      </>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={current.dead || !potion || blocked || carried && !available}
        onClick={() => {
          if (!potion) return
          act({ type: 'utility-potion', potion, carried, durationRoll: angerDuration ? Number(angerDuration) : undefined })
          setId('')
          setCarried(false)
          setAngerDuration('')
        }}>{t('Registrar dose', 'Record dose')}</button></div>
    </div>
  </details>
}
