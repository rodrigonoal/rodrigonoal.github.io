import { useMemo, useState } from 'react'
import { Crown, Feather, Search, Shield } from 'lucide-react'
import { creatureDamage, creatureMovement, creatureStatNames, creatureZones, gmReferenceProfileById, gmReferenceProfiles } from '../catalog/gm-reference-profiles'
import type { GmReferenceProfile, GmProfileNumber } from '../catalog/gm-reference-profiles'
import { gmRandomTableById } from '../catalog/gm-random-tables'
import { titleCase } from '../catalog/editorial-names'
import { statusRules } from '../catalog/status'
import { beastSize, beastStatText } from './BeastReference'
import { BookPages } from './BookPages'
import { fold } from './controls'
import { creatureType } from './CreatureReference'
import { GmLibraryPanel } from './GmLibraryPanel'
import { displayName, LanguageContext, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { ReferenceCard } from './RulesReference'
import type { RuleMarker } from './RuleMarker'
import { followGmLibraryEntry, gmLibraryHref, openGmLibraryEntry } from './reference-routes'

const types = [...new Set(gmReferenceProfiles.flatMap((profile) => profile.types))].sort()
const sizes = ['Small', 'Medium', 'Large', 'Huge', 'Giant', 'Colossal']
const numberKeys = ['hd', 'hp', 'threat', 'armor', 'morale'] as const
type Range = { min?: string; max?: string }
type ProfileFilters = { type: string; size: string; movement: string; damage: string; immune: string; status: string;
  weak: string; trait: string; ranges: Partial<Record<GmProfileNumber, Range>> }
const initialFilters: ProfileFilters = { type: '', size: '', movement: '', damage: '', immune: '', status: '', weak: '', trait: '', ranges: {} }
const hasWord = (text: string | undefined, term: string) => Boolean(text && new RegExp(`\\b${term}\\b`, 'i').test(text))
const statText = (key: string, value: string, english: boolean) => key === 'Zone' && !english ? creatureZones[value] ?? value
  : value === '-' ? '—' : beastStatText(english ? value : value.replace(/\bAdamant Weapons\b/g, 'Armas de Adamante'), english)
const keywords = new Map(gmReferenceProfiles.map((entry) => [entry.id, fold([entry.name, entry.original, entry.id, entry.type, creatureType(entry.type, false),
  entry.size, beastSize(entry.size, false), entry.threat, entry.description, ...Object.entries(entry.stats).flatMap(([key, value]) => [key, creatureStatNames[key], value, statText(key, value, false)]),
  ...entry.actions, ...entry.translation, ...creatureDamage.filter(([id]) => entry.damage.includes(id)).flat(),
  ...creatureMovement.filter(([id]) => entry.moves.includes(id)).flat(),
].filter(Boolean).join(' '))]))

const traits = {
  cast: ['Conjuração', 'Spellcasting'], ranged: ['Ataque à distância', 'Ranged attack'],
  magic: ['Proteção ou resistência à magia', 'Magic ward or resistance'], boss: ['Chefe em aventura publicada', 'Boss in a published quest'],
} as const
type Trait = keyof typeof traits
const hasTrait = (entry: GmReferenceProfile, trait: Trait) => trait === 'boss' ? entry.boss
  : entry.actions.some((action) => (trait === 'cast' ? /\[Cast\b/i : trait === 'ranged' ? /\[Ranged(?: Attack)?\b/i : /\bMagic (?:Ward|Resistance)\b/i).test(action))

function originalActions(lines: string[]) {
  const sections: { title: string; entries: string[] }[] = [{ title: 'Actions and Abilities', entries: [] }]
  for (const line of lines) {
    if (['ACTIONS', 'ABILITIES', 'VARIANTS'].includes(line)) sections.push({ title: titleCase(line.toLowerCase()), entries: [] })
    else sections[sections.length - 1].entries.push(line)
  }
  return sections.filter(({ entries }) => entries.length)
}

function ActionText({ text }: { text: string }) {
  const divider = text.indexOf(':')
  return divider > 0 && divider < 90 ? <><strong>{text.slice(0, divider)}</strong> · <MechanicalText text={text.slice(divider + 1).trim()} /></>
    : <MechanicalText text={text} />
}

function ProfileReader({ profile }: { profile: GmReferenceProfile }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const threat = english ? profile.threat : profile.threat.replaceAll('.', ',')
  const name = displayName(english ? 'en' : 'pt', profile)
  const hp = profile.id === 'grim-reaper' ? t('Metade dos PV de quem o invocou', 'Half its summoner’s HP') : profile.hp
  const groups = originalActions(profile.actions)
  const printed = <LanguageContext.Provider value="en"><div lang="en" className="gm-library-printed">
    {(profile.beast?.description.en || profile.description) && <p>{profile.beast?.description.en || profile.description}</p>}
    {groups.map(({ title, entries }, group) => <section key={`${title}-${group}`}>
      <h3>{title}</h3>
      <ul className="gm-profile-actions">{entries.map((text, index) => <li key={index}><ActionText text={text} /></li>)}</ul>
    </section>)}
  </div></LanguageContext.Provider>

  return <article className="reference-entry gm-profile-reader">
    {!english && name !== profile.original && <p className="quiet" lang="en">{profile.original}</p>}
    {!english && profile.beast?.description.pt && <p><MechanicalText text={profile.beast.description.pt} /></p>}
    <dl className="reference-facts">
      <div><dt>{t('Tipo', 'Type')}</dt><dd>{creatureType(profile.type, english)}</dd></div>
      <div><dt>{t('Tamanho', 'Size')}</dt><dd>{beastSize(profile.size, english)}</dd></div>
      {profile.stats.HD && <div><dt>{t('Dados de Vida', 'Hit Dice')}</dt><dd>{profile.stats.HD.split(' ')[0]}</dd></div>}
      {hp !== null && <div><dt>{t('Pontos de Vida', 'Hit Points')}</dt><dd>{hp}</dd></div>}
      {threat && <div><dt>{t('Nível de Ameaça', 'Threat Level')}</dt><dd>{threat}</dd></div>}
      {Object.entries(profile.stats).filter(([key]) => key !== 'HD').map(([key, value]) => <div key={key} data-wide={value.length > 38 || undefined}>
        <dt>{english ? key : creatureStatNames[key] ?? key}</dt><dd>{statText(key, value, english)}</dd>
      </div>)}
    </dl>
    {profile.boss && <p><a href={gmLibraryHref('guide', 'liga-confrontacao')}>{t('Confrontação da Liga Ruinosa', 'Ruinous League confrontation')}</a></p>}
    {english ? printed : <>
      {profile.translation.length > 0 && <section><h3>{t('Ações e Habilidades', 'Actions and Abilities')}</h3>
        <ul className="gm-profile-actions">{profile.translation.map((text, index) => <li key={index}><ActionText text={text} /></li>)}</ul></section>}
      <details className="reference gm-profile-original" open={!profile.translation.length || undefined}>
        <summary>Perfil original em inglês</summary>
        {printed}
      </details>
    </>}
    {profile.links.length > 0 && <ul className="gm-library-links">{profile.links.map((id) => <li key={id}>
      <a href={gmLibraryHref('tables', id)} onClick={followGmLibraryEntry}>{titleCase(gmRandomTableById.get(id)!.title[english ? 1 : 0])}</a>
    </li>)}</ul>}
    {profile.stats['Status Immunities'] && <p><a href="#guia-condicoes">{t('Estados no Guia do Jogador', 'Statuses in the Player Guide')}</a></p>}
    <BookPages pages={[profile.page]} />
  </article>
}

export function GmBestiaryLibrary({ active, entry, close }: { active: boolean; entry?: string; close: () => void }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ProfileFilters>(initialFilters)
  const [sort, setSort] = useState<GmProfileNumber | 'name'>('name')
  const [descending, setDescending] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const names: Record<GmProfileNumber, string> = { hd: t('Dados de Vida', 'Hit Dice'), hp: t('Pontos de Vida', 'Hit Points'),
    threat: t('Nível de Ameaça', 'Threat Level'), armor: t('Armadura', 'Armor'), morale: t('Moral', 'Morale') }
  const chosen = active && entry ? gmReferenceProfileById.get(entry) : undefined
  const filterCount = Object.entries(filters).filter(([key, value]) => key !== 'ranges' && value).length
    + Object.values(filters.ranges).filter((range) => range.min || range.max).length
  const patch = <K extends keyof ProfileFilters>(key: K, value: ProfileFilters[K]) => setFilters((state) => ({ ...state, [key]: value }))

  const results = useMemo(() => {
    const words = query.trim().split(/\s+/).filter(Boolean).map(fold)
    return gmReferenceProfiles.filter((profile) => (!filters.type || profile.types.includes(filters.type))
      && (!filters.size || profile.size.split(/[\[\]/]/).includes(filters.size))
      && (!filters.movement || profile.moves.some((type) => type === filters.movement))
      && (!filters.damage || profile.damage.some((type) => type === filters.damage))
      && (!filters.immune || hasWord(profile.stats.Immune, filters.immune))
      && (!filters.status || hasWord(profile.stats['Status Immunities'], filters.status === 'Charmed' ? 'Charm(?:ed)?'
        : filters.status === 'Fatigued' ? 'Fatigue(?:d)?' : filters.status))
      && (!filters.weak || hasWord(profile.stats.Weak, filters.weak))
      && (!filters.trait || hasTrait(profile, filters.trait as Trait))
      && numberKeys.every((key) => {
        const range = filters.ranges[key]
        return !range || !range.min && !range.max || profile.numbers[key].some((value) =>
          (!range.min || value >= Number(range.min)) && (!range.max || value <= Number(range.max)))
      }) && words.every((word) => (keywords.get(profile.id) ?? '').includes(word)))
      .sort((left, right) => {
        const alphabetical = displayName(language, left).localeCompare(displayName(language, right), language)
        const order = descending ? -1 : 1
        if (sort === 'name') return alphabetical * order
        const a = left.numbers[sort][0]
        const b = right.numbers[sort][0]
        if (a === undefined || b === undefined) return Number(a === undefined) - Number(b === undefined) || alphabetical
        return (a - b) * order || alphabetical
      })
  }, [query, filters, language, sort, descending])

  const damageOptions = creatureDamage.map(([id, pt]) => <option value={id} key={id}>{english ? id : pt}</option>)
  return <section hidden={!active} aria-label={t('Catálogo de criaturas do mestre', 'GM creature catalog')}>
    <div className="reference-tools gm-library-tools">
      <label className="field"><span>{t('Buscar criaturas', 'Search creatures')}</span>
        <span className="library-search-field"><Search size={16} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Ex.: golem, fogo, voar', 'E.g. golem, fire, fly')} />
        </span></label>
      <label className="field">{t('Tipo de criatura', 'Creature type')}<select value={filters.type} onChange={(event) => patch('type', event.target.value)}>
        <option value="">{t('Qualquer tipo', 'Any type')}</option>{types.map((value) => <option value={value} key={value}>{creatureType(value, english)}</option>)}
      </select></label>
      <label className="field">{t('Tamanho', 'Size')}<select value={filters.size} onChange={(event) => patch('size', event.target.value)}>
        <option value="">{t('Qualquer tamanho', 'Any size')}</option>{sizes.map((value) => <option value={value} key={value}>{beastSize(value, english)}</option>)}
      </select></label>
      <label className="field">{t('Ordenar por', 'Sort by')}<select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
        <option value="name">{t('Nome', 'Name')}</option>{numberKeys.map((key) => <option value={key} key={key}>{names[key]}</option>)}
      </select></label>
      <label className="field">{t('Ordem', 'Order')}<select value={descending ? 'desc' : 'asc'} onChange={(event) => setDescending(event.target.value === 'desc')}>
        <option value="asc">{t('Crescente', 'Ascending')}</option><option value="desc">{t('Decrescente', 'Descending')}</option>
      </select></label>
    </div>
    <details className="reference gm-library-filters" open={advanced} onToggle={(event) => setAdvanced(event.currentTarget.open)}>
      <summary>{t('Filtros avançados', 'Advanced filters')}</summary>
      <div className="gm-library-ranges">
        {numberKeys.map((key) => <fieldset key={key}><legend>{names[key]}</legend>
          {(['min', 'max'] as const).map((edge) => <label key={edge} className="field">{edge === 'min' ? t('Mínimo', 'Minimum') : t('Máximo', 'Maximum')}
            <input aria-label={`${names[key]} · ${edge === 'min' ? t('mínimo', 'minimum') : t('máximo', 'maximum')}`} type="number" min="0" step={key === 'threat' ? '.1' : '1'}
              value={filters.ranges[key]?.[edge] ?? ''} onChange={(event) => patch('ranges', {
                ...filters.ranges, [key]: { ...filters.ranges[key], [edge]: event.target.value },
              })} />
          </label>)}
        </fieldset>)}
      </div>
      <div className="reference-filters gm-library-advanced">
        <label className="field">{t('Modo de movimento', 'Movement mode')}<select value={filters.movement} onChange={(event) => patch('movement', event.target.value)}>
          <option value="">{t('Qualquer modo', 'Any mode')}</option>{creatureMovement.map(([value, pt]) => <option value={value} key={value}>{english ? value : pt}</option>)}
        </select></label>
        <label className="field">{t('Dano indicado nas ações', 'Damage named in actions')}<select value={filters.damage} onChange={(event) => patch('damage', event.target.value)}>
          <option value="">{t('Qualquer dano', 'Any damage')}</option>{damageOptions}
        </select></label>
        <label className="field">{t('Imunidade', 'Immunity')}<select value={filters.immune} onChange={(event) => patch('immune', event.target.value)}>
          <option value="">{t('Qualquer', 'Any')}</option>{damageOptions}
        </select></label>
        <label className="field">{t('Imunidade a estado', 'Status immunity')}<select value={filters.status} onChange={(event) => patch('status', event.target.value)}>
          <option value="">{t('Qualquer estado', 'Any status')}</option>{Object.values(statusRules).map((status) =>
            <option value={status.en.name} key={status.en.name}>{status[language].name}</option>)}
        </select></label>
        <label className="field">{t('Fraqueza', 'Weakness')}<select value={filters.weak} onChange={(event) => patch('weak', event.target.value)}>
          <option value="">{t('Qualquer', 'Any')}</option>{damageOptions}
        </select></label>
        <label className="field">{t('Capacidade ou papel', 'Capability or role')}<select value={filters.trait} onChange={(event) => patch('trait', event.target.value)}>
          <option value="">{t('Qualquer', 'Any')}</option>{Object.entries(traits).map(([id, label]) => <option value={id} key={id}>{label[english ? 1 : 0]}</option>)}
        </select></label>
      </div>
    </details>
    <div className="gm-library-count">
      <p className="quiet" role="status">{t(`${results.length} de ${gmReferenceProfiles.length} criaturas`, `${results.length} of ${gmReferenceProfiles.length} creatures`)}
        {filterCount > 0 && ` · ${t(`${filterCount} filtros ativos`, `${filterCount} active filters`)}`}</p>
      {(query || filterCount > 0 || sort !== 'name' || descending) && <button className="text-button" type="button" onClick={() => {
        setQuery(''); setFilters(initialFilters); setSort('name'); setDescending(false)
      }}>{t('Limpar filtros', 'Clear filters')}</button>}
    </div>
    {results.length > 0 ? <ul className="reference-grid" aria-label={t('Criaturas', 'Creatures')}>
      {results.map((profile) => {
        const markers: RuleMarker[] = []
        if (profile.boss) markers.push({ icon: Crown, tone: 'melee', label: traits.boss[english ? 1 : 0] })
        if (profile.moves.some((move) => move === 'Fly')) markers.push({ icon: Feather, tone: 'exploration', label: t('Voo', 'Flight') })
        if (profile.stats.Immune || profile.stats['Status Immunities']) markers.push({ icon: Shield, tone: 'magic', label: t('Imunidades', 'Immunities') })
        const metadata = [profile.hd === null ? '' : `${profile.stats.HD?.split(' ')[0] ?? profile.hd} ${t('DV', 'HD')}`,
          profile.hp === null ? t('PV variáveis', 'Variable HP') : `${profile.hp} ${t('PV', 'HP')}`,
          profile.threat && `${t('NA', 'TL')} ${english ? profile.threat : profile.threat.replaceAll('.', ',')}`].filter(Boolean).join(' · ')
        return <ReferenceCard key={profile.id} title={displayName(language, profile)} kind="bestiary" markers={markers} metadata={metadata}
          preview={`${creatureType(profile.type, english)} · ${beastSize(profile.size, english)}`}
          open={() => openGmLibraryEntry(gmLibraryHref('bestiary', profile.id))} />
      })}
    </ul> : <p>{t('Nenhuma criatura corresponde aos filtros atuais.', 'No creatures match the current filters.')}</p>}
    <GmLibraryPanel title={chosen && displayName(language, chosen)} close={close}>
      {chosen && <ProfileReader profile={chosen} />}
    </GmLibraryPanel>
  </section>
}
