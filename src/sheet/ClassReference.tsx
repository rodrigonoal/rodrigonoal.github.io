import classReference from '../catalog/class-reference.json'
import { titleCase } from '../catalog/editorial-names'
import { startingPacks } from '../catalog/gear'
import type { HeroClass } from '../catalog/people'
import { coin, money, skills, stats } from '../domain/choices'
import type { Skill, Stat } from '../domain/choices'
import { classGrowth } from '../domain/progress'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { Complexity } from './ClassIndicators'
import { classHelp } from '../catalog/people-help'
import { MechanicalText } from './MechanicalText'

const actions: Record<string, string> = {
  'Use (Craft & Attack)': 'Usar (fabricar e atacar)',
  'Attack (Melee)': 'Atacar (Armas Brancas)',
  Virtuoso: 'Virtuoso',
  Attack: 'Atacar',
  'Cast or Beast Attacks': 'Conjurar ou atacar como fera',
  Cast: 'Conjurar',
  'Attack/Cast': 'Atacar ou conjurar',
  Use: 'Usar',
  'Attack (Brawl)': 'Atacar (Briga)',
  'Shove (Attack)': 'Empurrar (atacar)',
}

const positions: Record<string, string> = {
  Frontline: 'Linha de frente',
  Midline: 'Linha intermediária',
  Backline: 'Retaguarda',
  'Midline/Backline': 'Linha intermediária ou retaguarda',
  'Midline (Step Up)': 'Linha intermediária (Passo inspirador)',
  Flexible: 'Flexível',
  'Flexible (skip to Use)': 'Flexível (abra mão do movimento para Usar)',
}

const advancementNotes: Record<string, string> = {
  alchemy: 'O valor máximo de cada fórmula é seu nível × 50 pratas. Aprenda mais uma a cada 3 níveis.',
  'fighting-style': 'Escolha outro talento de Estilo de combate no nível 4 e a cada 4 níveis daí em diante.',
  'deep-pockets': 'Ganhe mais 2 espaços a cada 3 níveis.',
  'primal-mystic': 'Aprenda mais um feitiço a cada 3 níveis.',
  arcanum: 'Aprenda mais um feitiço a cada 3 níveis.',
  righteous: 'Aprenda mais um feitiço a cada 3 níveis.',
  theurgy: 'Aprenda mais um feitiço a cada 2 níveis.',
  glamour: 'Aprenda mais um feitiço a cada 2 níveis.',
  occultist: 'Aprenda mais um feitiço a cada 2 níveis.',
  spellcaster: 'Aprenda mais um feitiço a cada 2 níveis.',
}

export function ClassReference({ entry, description }: { entry: HeroClass; description: string }) {
  const t = useT()
  const language = useLanguage()
  const data = classReference[entry.id as keyof typeof classReference]
  const nameOfSkill = (skill: string) => t(skills[skill as Skill].name, englishSkills[skill as Skill])
  const facts = [
    [t('Ação típica', 'Typical action'), t(actions[data.action], data.action)],
    [t('Posição em combate', 'Combat position'), t(positions[data.move], data.move)],
    [t('Atributos-chave', 'Key stats'), data.stats.map((stat) => t(stats[stat as Stat], englishStats[stat as Stat])).join(', ')],
    [t('Treinamentos', 'Training'), entry.trainings.map(nameOfSkill).join(', ')],
    [t('Pacotes iniciais sugeridos', 'Suggested starting packs'), startingPacks.filter(({ id }) => entry.recommended.includes(id))
      .map((pack) => displayName(language, pack)).join(', ')],
  ]
  if (entry.casting) facts.push([t('Perícia de conjuração', 'Casting skill'), nameOfSkill(entry.casting.skill)])
  const features = data.features.map((feature) => {
    const initial = entry.features.find(({ original }) => original === feature.name)
    const note = initial && advancementNotes[initial.id]
    return {
      levels: feature.levels,
      title: titleCase(t(initial?.name ?? feature.title ?? feature.name, feature.name)),
      description: t(initial ? [initial.text, note].filter(Boolean).join(' ') : feature.pt ?? feature.en, feature.en),
    }
  })

  const columns = entry.casting ? [t('Feitiços', 'Spells'), 'Mana', t('Mana Máx. por Feitiço', 'Cast max')]
    : entry.formulae ? [t('Fórmulas', 'Formulas'), t('Valor máximo', 'Max value')]
    : entry.id === 'rogue' ? [t('Ataque furtivo', 'Sneak Attack')] : []
  return <article className="reference-entry">
    <Complexity value={classHelp[entry.id].complexity} />
    <p>{description}</p>
    <dl className="reference-facts">
      {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <section>
      <h3>{t('Progressão', 'Advancement')}</h3>
      <div className="reference-table-scroll" tabIndex={0} role="region" aria-label={t('Progressão por nível', 'Level progression')}>
        <table className="reference-progression">
          <thead><tr><th scope="col">{t('Nível', 'Level')}</th><th scope="col">{t('Ganhos', 'Gains')}</th>
            {columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
          <tbody>{data.progression.map(({ level }) => {
            const { casting, formulae, sneakAttackDice } = classGrowth(entry, level)
            const gains = features.filter(({ levels }) => levels.includes(level)).map(({ title }) => title)
            if (level > 1 && level % 2 === 1) gains.push(t('Talento à escolha', 'Perk of your choice'))
            return <tr key={level}><th scope="row">{level}</th><td>{gains.join(' · ')}</td>
              {casting && <><td>{casting.spells}</td><td>{casting.mana}</td><td>{casting.castMax}</td></>}
              {formulae && <><td>{formulae.count}</td><td>{money(formulae.maxSilver * coin.silver, language === 'en')}</td></>}
              {sneakAttackDice !== undefined && <td>{sneakAttackDice}d4</td>}
            </tr>
          })}</tbody>
        </table>
      </div>
      <p className="progression-note quiet">{t(
        'PV máximos são iguais a Força × nível. Nos níveis pares, aumente um atributo em 1, até 7. Nos ímpares após o 1, escolha um talento para o qual cumpra os pré-requisitos.',
        'Max HP equals Might × level. At even levels, increase one stat by 1, up to 7. At odd levels after level 1, choose a perk whose prerequisites you meet.',
      )}</p>
    </section>
    <section>
      <h3>{t('Habilidades De Classe', 'Class Features')}</h3>
      <dl className="reference-abilities">
        {features.map(({ levels, title, description }) => <div key={title}>
          <dt>{title} <small>{t(levels.length === 1 ? 'Nível' : 'Níveis', levels.length === 1 ? 'Level' : 'Levels')} {levels.join(', ')}</small></dt>
          <dd><MechanicalText text={description} /></dd>
        </div>)}
      </dl>
    </section>
    <small className="quiet">{t('págs. 20, 27 e', 'pp. 20, 27 and')} {entry.page}</small>
  </article>
}
