import { druidLevelForBeast } from '../catalog/beasts'
import type { Beast } from '../catalog/beasts'
import { titleCase } from '../catalog/editorial-names'
import { useLanguage, useT } from './language'
import { formatDistance } from './distance'
import { MechanicalText } from './MechanicalText'

const sizes: Record<string, string> = {
  Small: 'Pequeno', Medium: 'Médio', Large: 'Grande', Huge: 'Enorme', Giant: 'Gigante',
  Colossal: 'Colossal', '[Small/Medium]': 'Pequeno ou médio',
}

export const creatureStatLabels: Record<string, string> = {
  Speed: 'Velocidade', Senses: 'Sentidos', Armor: 'Armadura', Immune: 'Imunidade', Weak: 'Fraqueza',
  'Status Immunities': 'Imunidade a condições',
}

const terms: Record<string, string> = {
  'as Unarmored plus Shield': 'sem armadura + escudo', 'as Chain plus Shield': 'como cota de malha + escudo',
  Unarmored: 'sem armadura', Leather: 'couro', Chain: 'cota de malha', Plate: 'placas', as: 'como',
  'with Glide': 'ao planar', Climb: 'Escalar', Cling: 'Aderir', Fly: 'Voar', Swim: 'Nadar',
  Echolocation: 'Ecolocalização', Darksight: 'Visão no escuro', Sickened: 'Enjoado',
  'Blunt from non-Relics': 'Contusão de fontes que não sejam relíquias',
  'Physical from non-Relics': 'Dano físico de fontes que não sejam relíquias',
  'Physical from Silvered Weapons': 'Dano físico de armas prateadas',
  'Damage from Silvered Weapons': 'Dano de armas prateadas',
  'damage from axes': 'dano de machados', 'See table below': 'Consulte a tabela na página indicada',
  'only in labyrinth mushrooms': 'somente nos cogumelos do labirinto',
  Allsight: 'Visão total', Blindsight: 'Visão cega', Seismicsense: 'Sentido sísmico', Telepathy: 'Telepatia',
  Far: 'Distante', Near: 'Próximo', Phase: 'Movimento em fase', Shield: 'escudo', Hide: 'peles', Bark: 'casca',
  plus: '+', Acid: 'Ácido', Blunt: 'Contusão', Cold: 'Frio', Fire: 'Fogo', Magic: 'Magia', Physical: 'Físico',
  Pierce: 'Perfuração', Poison: 'Veneno', Shock: 'Choque', Slash: 'Corte',
  Berserk: 'Em Fúria', Blinded: 'Cego', Blindness: 'Cegueira', Charmed: 'Enfeitiçado', Confused: 'Confuso',
  Dazed: 'Atordoado', Fatigued: 'Fadiga', Fatigue: 'Fadiga', Frightened: 'Amedrontado', Incapacitated: 'Incapacitado',
  Paralyzed: 'Paralisado', Prone: 'Caído', Restrained: 'Contido', Suffocating: 'Sufocando',
  Sufffocating: 'Sufocando', Unconscious: 'Inconsciente',
}
const statPattern = new RegExp(`\\b(?:${Object.keys(terms).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g')

export function beastSize(size: string, english: boolean) {
  return english ? size : sizes[size] ?? size
}

export function beastStatText(value: string, english: boolean) {
  const distances = value.replace(/(\d+)['’′]/g, (_, feet: string) => formatDistance(Number(feet), english, true))
  return english ? distances : distances.replace(statPattern, (term) => terms[term])
}

export function BeastReference({ beast, form = true, familiar = false }: { beast: Beast; form?: boolean; familiar?: boolean }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const facts = [
    [t('Tamanho', 'Size'), beastSize(beast.size, english)],
    [t('Dados de Vida', 'Hit Dice'), beast.hitDice],
    [t('Pontos de vida da ficha de fera', 'Beast stat block HP'), beast.hp],
    ...Object.entries(beast.stats).filter(([label]) => Object.hasOwn(creatureStatLabels, label))
      .map(([label, value]) => [t(creatureStatLabels[label], label), beastStatText(value, english)]),
  ]
  return <article className="reference-entry">
    {form && <p className="beast-eligibility">{t('Metamorfose a partir do nível', 'Polymorph from level')} <strong>{druidLevelForBeast(beast.hd)}</strong></p>}
    {form && <p>{t('Por Metamorfose, o alvo conserva seus próprios PV.', 'With Polymorph, the Target keeps its own HP.')}</p>}
    {familiar && beast.size === '[Small/Medium]' && <p>{t('Para um Familiar, use os valores da variante Pequena.', 'For a Familiar, use the Small variant’s values.')}</p>}
    {beast.description[language] && <p><MechanicalText text={beast.description[language]} /></p>}
    <dl className="reference-facts">
      {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {[{ title: t('Ações', 'Actions'), entries: beast.actions }, { title: t('Habilidades', 'Abilities'), entries: beast.abilities }]
      .filter(({ entries }) => entries.length > 0).map(({ title, entries }) => <section key={title}>
        <h3>{title}</h3>
        <dl className="reference-abilities">
          {entries.map((entry) => {
            const text = entry[language]
            const separator = text.indexOf(':')
            return <div key={text}>
              <dt><MechanicalText text={titleCase(text.slice(0, separator))} /></dt>
              <dd><MechanicalText text={text.slice(separator + 1).trim()} /></dd>
            </div>
          })}
        </dl>
      </section>)}
    <small className="quiet">{t('pág.', 'p.')} {beast.page}</small>
  </article>
}
