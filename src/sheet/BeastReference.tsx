import { druidLevelForBeast } from '../catalog/beasts'
import type { Beast } from '../catalog/beasts'
import { useLanguage, useT } from './language'
import { formatDistance } from './distance'
import { MechanicalText } from './MechanicalText'
import { beastDamageText } from '../domain/attack-dice'
import type { AttackDiceModifiers } from '../domain/attack-dice'
import type { CreatureSize } from '../domain/size-play'
import { damageKindNames } from '../domain/choices'
import type { TableBeastProfile } from '../domain/polymorph-potion'
import { statusRules } from '../catalog/status'

const sizes: Record<string, string> = {
  Small: 'Pequeno', Medium: 'Médio', Large: 'Grande', Huge: 'Enorme', Giant: 'Gigante',
  Colossal: 'Colossal', '[Small/Medium]': 'Pequeno ou médio',
}

const statLabels: Record<string, string> = {
  Speed: 'Velocidade', Zone: 'Zona', Morale: 'Moral', '# Appearing': 'Quantidade encontrada',
  Senses: 'Sentidos', Armor: 'Armadura', Immune: 'Imunidade', Weak: 'Fraqueza',
  'Status Immunities': 'Imunidade a condições',
}

const terms: Record<string, string> = {
  Frontline: 'Linha de frente', Midline: 'Linha intermediária', Backline: 'Retaguarda',
  'as Unarmored plus Shield': 'sem armadura + escudo', 'as Chain plus Shield': 'como cota de malha + escudo',
  Unarmored: 'sem armadura', Leather: 'couro', Chain: 'cota de malha', Plate: 'placas', as: 'como',
  'with Glide': 'ao planar', Climb: 'Escalar', Cling: 'Aderir', Fly: 'Voar', Swim: 'Nadar',
  Echolocation: 'Ecolocalização', Darksight: 'Visão no escuro', Sickened: 'Enjoado',
  'Blunt from non-Relics': 'Contusão de fontes que não sejam relíquias', Cold: 'Frio', Fire: 'Fogo',
}
const statPattern = new RegExp(`\\b(?:${Object.keys(terms).join('|')})\\b`, 'g')

export function beastSize(size: string, english: boolean) {
  return english ? size : sizes[size]
}

export function beastStatText(value: string, english: boolean) {
  const distances = value.replace(/(\d+)'/g, (_, feet: string) => formatDistance(Number(feet), english, true))
  return english ? distances : distances.replace(statPattern, (term) => terms[term])
}

export function BeastReference({ beast, inPlay = false, size, dice, tableProfile }: {
  beast: Beast; inPlay?: boolean; size?: CreatureSize; dice?: AttackDiceModifiers; tableProfile?: TableBeastProfile
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const facts = [
    [t('Tamanho', 'Size'), beastSize(size ?? beast.size, english)],
    [t('Dados de Vida', 'Hit Dice'), beast.hitDice],
    ...(!inPlay ? [
      [t('Pontos de vida', 'Hit points'), beast.hp],
      [t('Nível de ameaça', 'Threat level'), english ? beast.threat : beast.threat.replace('.', ',')],
    ] : []),
    ...Object.entries(beast.stats).filter(([label]) => !inPlay || !['Zone', 'Morale', '# Appearing'].includes(label))
      .map(([label, value]) => [t(statLabels[label], label), beastStatText(value, english)]),
    ...(tableProfile?.immune?.length ? [[t('Imunidade', 'Immunity'), tableProfile.immune.map((id) => damageKindNames[id][english ? 1 : 0]).join(', ')]] : []),
    ...(tableProfile?.weak?.length ? [[t('Fraqueza', 'Weakness'), tableProfile.weak.map((id) => damageKindNames[id][english ? 1 : 0]).join(', ')]] : []),
    ...(tableProfile?.statusImmunities?.length ? [[t('Imunidade a condições', 'Status immunities'), tableProfile.statusImmunities.map((id) => statusRules[id][language].name).join(', ')]] : []),
  ]
  return <article className="reference-entry">
    {!inPlay && <p className="beast-eligibility">{t('Metamorfose a partir do nível', 'Polymorph from level')} <strong>{druidLevelForBeast(beast.hd)}</strong></p>}
    {!inPlay && beast.description[language] && <p>{beast.description[language]}</p>}
    <dl className="reference-facts">
      {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {[{ title: t('Ações', 'Actions'), entries: beast.actions }, { title: t('Habilidades', 'Abilities'), entries: beast.abilities }]
      .filter(({ entries }) => entries.length > 0).map(({ title, entries }) => <section key={title}>
        <h3>{title}</h3>
        <dl className="reference-abilities">
          {entries.map((entry) => {
            const text = dice && /\[(?:(?:Melee|Ranged) )?Attack\b/i.test(entry.en)
              ? beastDamageText(entry[language], dice) : entry[language]
            const separator = text.indexOf(':')
            return <div key={text}>
              <dt><MechanicalText text={text.slice(0, separator)} /></dt>
              <dd><MechanicalText text={text.slice(separator + 1).trim()} /></dd>
            </div>
          })}
        </dl>
      </section>)}
    {tableProfile ? <>
      {tableProfile.notes && <p className="mechanics"><MechanicalText text={tableProfile.notes} /></p>}
      <small className="quiet">{t('Ficha confirmada pela mesa', 'Profile confirmed at the table')}</small>
    </> : <small className="quiet">Alpha 4 · {t('pág.', 'p.')} {beast.page}</small>}
  </article>
}
