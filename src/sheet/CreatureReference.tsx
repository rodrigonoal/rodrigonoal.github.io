import { druidLevelForBeast } from '../catalog/beasts'
import type { CreatureProfile } from '../catalog/creature-profiles'
import { creatureActions } from '../catalog/creature-actions'
import { perkTitles, spellTitles } from '../catalog/editorial-names'
import { BeastReference, beastSize, beastStatText, creatureStatLabels } from './BeastReference'
import { BookPages } from './BookPages'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export const creatureUses = {
  all: ['Todas as criaturas', 'All creatures'],
  druid: [spellTitles.polymorph, 'Polymorph'],
  summon: [perkTitles.conjurer, 'Conjurer'],
  companion: [perkTitles['animal-companion'], 'Animal Companion'],
  familiar: [perkTitles.familiar, 'Familiar'],
} satisfies Record<string, [string, string]>
export type BestiaryUse = keyof typeof creatureUses

const typeNames: Record<string, string> = {
  Artificial: 'Artificial', Beast: 'Fera', Cryptid: 'Criptídeo', Fae: 'Feérico', Humanlike: 'Humanoide',
  Outer: 'Extraplanar', Primordial: 'Primordial', Undead: 'Morto-vivo', All: 'Todos',
  Beyonder: 'Ser do Além', Divine: 'Divino', Djinn: 'Gênio', Hellspawn: 'Infernal', Plant: 'Planta',
  Shapechanger: 'Metamorfo', Slime: 'Limo', Wyrm: 'Dragão',
}
const typePattern = /[a-z]+/gi
export function creatureType(type: string, english: boolean) {
  return english ? type : type.replace(typePattern, (part) => typeNames[part] ?? part)
}

export function CreatureReference({ profile, use }: { profile: CreatureProfile; use: BestiaryUse }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  if (profile.beast) return <BeastReference beast={profile.beast} form={use === 'druid'} familiar={use === 'familiar'} />
  const facts = [
    [t('Dados de Vida', 'Hit Dice'), profile.hd],
    [t('Tamanho', 'Size'), beastSize(profile.size, english)],
    [t('Tipo', 'Type'), creatureType(profile.type, english)],
    [t('Pontos de vida da ficha de criatura', 'Creature stat block HP'), profile.hp],
    ...Object.entries(profile.stats).map(([label, value]) => [t(creatureStatLabels[label], label), beastStatText(value, english)]),
  ]
  const rules = creatureActions[profile.id]
  const groups = [
    { title: t('Ações', 'Actions'), entries: rules?.actions },
    { title: t('Habilidades', 'Abilities'), entries: rules?.abilities },
  ]
  return <article className="reference-entry">
    {use === 'druid' && <p className="beast-eligibility">{t('Metamorfose a partir do nível', 'Polymorph from level')} <strong>{druidLevelForBeast(profile.hd)}</strong></p>}
    {use === 'druid' && <p>{t('Por Metamorfose, o alvo conserva seus próprios PV.', 'With Polymorph, the Target keeps its own HP.')}</p>}
    {profile.type.includes('(All)') && <p className="hint">{t('O livro indica “All” no tipo adicional. Confirme com a mesa quais tipos isso abrange.',
      'The book lists “All” as an additional type. Confirm which types it covers with the table.')}</p>}
    <dl className="reference-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {groups.map(({ title, entries }) => entries && <section key={title}>
      <h3>{title}</h3>
      <dl className="reference-abilities">{entries.map(({ [language]: entry }) => <div key={entry.name}>
        <dt>{entry.name}</dt><dd><MechanicalText text={entry.text} /></dd>
      </div>)}</dl>
    </section>)}
    {!rules && <p>{t('Consulte a ficha da criatura na página indicada para ler suas ações e habilidades.', 'See the creature’s stat block on the cited page for its actions and abilities.')}</p>}
    <BookPages pages={[profile.page]} />
  </article>
}
