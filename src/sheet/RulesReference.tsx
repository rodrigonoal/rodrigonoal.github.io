import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, FlaskConical, PawPrint, SlidersHorizontal, Sparkles, Star, Swords, X } from 'lucide-react'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import useMediaQuery from '@mui/material/useMediaQuery'
import { alchemyItems, alchemyItemUse, spells } from '../catalog/magic'
import type { AlchemyKind } from '../catalog/magic'
import { englishSpells } from '../catalog/magic-en'
import { classes, perks } from '../catalog/people'
import type { Perk } from '../catalog/people'
import { classHelp, describeClass } from '../catalog/people-help'
import { characterName } from '../catalog/character-names'
import { beasts, druidLevelForBeast, highestBeastLevel, maxBeastHitDice } from '../catalog/beasts'
import { englishPeopleText } from '../catalog/people-en'
import { effectsOfSpell, spellEffects } from '../catalog/spell-effects'
import { money, skillIds, skills, statIds, stats } from '../domain/choices'
import type { CharacterGender } from '../domain/choices'
import { spellById } from '../domain/abilities'
import { contains, SelectField } from './controls'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { perkRequirementText } from './perk-text'
import { SpellText } from './SpellText'
import { useSpellEffectLabels, useSpellMarkers } from './SpellIndicators'
import { LibraryHeader } from './LibraryHeader'
import { distanceText } from './distance'
import { alchemyDescription, alchemyKindName, FormulaText, useFormulaMarkers } from './FormulaText'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { ClassReference } from './ClassReference'
import { Complexity, useClassMarkers } from './ClassIndicators'
import { BeastReference, beastSize } from './BeastReference'
import { useBeastMarkers } from './BeastIndicators'
import { isSpellRequirement, usePerkMarkers } from './PerkIndicators'

const referenceCatalogs = ['spells', 'perks', 'alchemy', 'classes', 'beasts'] as const
export type ReferenceCatalog = typeof referenceCatalogs[number]

export const referencePages = {
  spells: 'referencia',
  perks: 'referencia-talentos',
  alchemy: 'referencia-alquimia',
  classes: 'referencia-classes',
  beasts: 'referencia-feras',
} as const

export const referenceLabels: Record<ReferenceCatalog, readonly [string, string]> = {
  spells: ['Feitiços', 'Spells'], perks: ['Talentos', 'Perks'], alchemy: ['Alquimia', 'Alchemy'],
  classes: ['Classes', 'Classes'], beasts: ['Feras', 'Beasts'],
}

export function catalogForPage(page: string) {
  return referenceCatalogs.find((catalog) => referencePages[catalog] === page)
}

const referenceIcons = { spells: Sparkles, perks: Star, alchemy: FlaskConical, classes: Swords, beasts: PawPrint }
const defaultPerkFilters = { training: '', stat: '', spell: '' }
const defaultSpellFilters = { damage: '', effect: '' }
const defaultAlchemyFilters = { kind: '', maxPrice: '' }
const alchemyKinds = Object.keys(alchemyItemUse) as AlchemyKind[]
const alchemyPriceLimits = [5_000, 10_000, 50_000]
const requiredSpellIds = new Set(perks.flatMap(({ requires }) => requires.flatMap((rule) => rule.kind === 'spell' ? rule.any : [])))

function matchesPerkFilters({ requires }: Perk, filters: typeof defaultPerkFilters) {
  const { training, stat, spell } = filters
  const matchingTraining = !training || requires.some((rule) => rule.kind === 'training' && (training === 'required' || rule.any.includes(training)))
  const matchingStat = !stat || requires.some((rule) => {
    if (stat === 'required') return rule.kind === 'stat' || rule.kind === 'chosen-stat'
    return rule.kind === 'stat' && rule.stat === stat
  })
  const matchingSpell = !spell || requires.some((rule) => {
    if (spell === 'required') return isSpellRequirement(rule)
    if (spell === 'creates-object') return rule.kind === 'object-spell'
    if (rule.kind !== 'spell') return false
    return spell === 'any-known' ? rule.any.length === 0 : rule.any.includes(spell)
  })
  return matchingTraining && matchingStat && matchingSpell
}

function ReferenceCard({ title, preview, kind, markers = [], metadata, open }: {
  title: string; preview: string; kind: ReferenceCatalog;
  markers?: RuleMarker[]; metadata?: ReactNode; open: (markers: RuleMarker[]) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const markerId = useId()
  const metadataId = useId()
  const descriptions = markers.map(({ label }) => label)
  const action = {
    spells: t('Ler feitiço', 'Read spell'),
    perks: t('Ler talento', 'Read perk'),
    alchemy: t('Ler item alquímico', 'Read alchemical item'),
    classes: t('Ver classe', 'View class'),
    beasts: t('Ver ficha de', 'View stat block for'),
  }[kind]
  return <Card component="li" variant="outlined" className="reference-card">
    <div className="reference-title-line">
      <h2 className="reference-card-title">{title}</h2>
      <RuleMarkers markers={markers} id={markerId} />
    </div>
    <p className="reference-preview">{distanceText(preview, english)}</p>
    {metadata && <div className="reference-metadata" id={metadataId}>{metadata}</div>}
    <button className="reference-card-action" type="button" aria-haspopup="dialog"
      aria-label={`${action} ${title}`}
      aria-describedby={[markers.length && markerId, metadata && metadataId].filter(Boolean).join(' ') || undefined}
      title={descriptions.join(' · ') || action}
      onClick={() => open(markers)}><BookOpen size={17} aria-hidden="true" /></button>
  </Card>
}

export function RulesReference({ catalog, gender }: { catalog: ReferenceCatalog; gender?: CharacterGender }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [queries, setQueries] = useState({ spells: '', perks: '', alchemy: '', classes: '', beasts: '' })
  const [spellFilters, setSpellFilters] = useState(defaultSpellFilters)
  const [perkFilters, setPerkFilters] = useState(defaultPerkFilters)
  const [alchemyFilters, setAlchemyFilters] = useState(defaultAlchemyFilters)
  const [druidLevel, setDruidLevel] = useState(1)
  const [detail, setDetail] = useState<{ title: string; markers: RuleMarker[]; content: ReactNode }>()
  const [showFilters, setShowFilters] = useState(false)
  const detailTitle = useId()
  const filtersId = useId()
  const fullScreen = useMediaQuery('(max-width: 42rem)')
  useEffect(() => { setDetail(undefined) }, [catalog, language])
  useEffect(() => { setShowFilters(false) }, [catalog])
  const query = queries[catalog]
  const words = distanceText(query, english).trim().split(/\s+/).filter(Boolean)
  const effectLabels = useSpellEffectLabels()
  const spellMarkersFor = useSpellMarkers()
  const perkMarkersFor = usePerkMarkers()
  const beastMarkersFor = useBeastMarkers()
  const markersFor = useFormulaMarkers()
  const classMarkersFor = useClassMarkers()
  const matches = (searchable: (string | null | undefined)[]) => {
    const text = distanceText(searchable.join(' '), english)
    return words.every((word) => contains(text, word))
  }
  const compare = (a: string, b: string) => a.localeCompare(b, english ? 'en' : 'pt-BR')
  const sortOptions = (options: { id: string; name: string }[]) => options.sort((a, b) => compare(a.name, b.name))
  const spellResults = catalog === 'spells' ? spells.filter((entry) => {
    const { damage, effect } = spellFilters
    if (damage && (damage === 'none' ? entry.damageBase !== null : entry.damageBase !== damage)) return false
    const effects = effectsOfSpell(entry.id)
    if (effect && !effects.some((id) => effect === id)) return false
    const spell = english ? englishSpells[entry.id] ?? entry : entry
    return matches([entry.name, entry.original, ...(entry.aliases ?? []), spell.damageBase,
      spell.description, spell.duration, spell.critical, spell.upcast, ...effects.map((id) => effectLabels[id])])
  }).sort((a, b) => compare(displayName(language, a), displayName(language, b))) : []
  const perkResults = catalog === 'perks' ? perks.filter((entry) => matchesPerkFilters(entry, perkFilters)).map((entry) => {
    const description = english ? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text
    const requirements = entry.requires.map((rule) => perkRequirementText(rule, language))
    const requiredSpellNames = entry.requires.flatMap((rule) => rule.kind === 'spell' ? rule.any : []).flatMap((id) => {
      const spell = spellById.get(id)
      return spell ? [spell.name, spell.original, ...(spell.aliases ?? [])] : []
    })
    return { entry, name: displayName(language, entry), description, requirements, requiredSpellNames }
  }).filter(({ entry, description, requirements, requiredSpellNames }) =>
    matches([entry.name, entry.original, ...(entry.aliases ?? []), description, ...requirements, ...requiredSpellNames]))
    .sort((a, b) => compare(a.name, b.name)) : []
  const alchemyResults = catalog === 'alchemy' ? alchemyItems.filter((entry) => {
    const { kind, maxPrice } = alchemyFilters
    return (!kind || entry.kind === kind) && (!maxPrice || entry.price <= Number(maxPrice))
  }).map((entry) => {
    const name = displayName(language, entry)
    const description = alchemyDescription(entry, english)
    const metadata = [entry.kind && alchemyKindName(entry.kind, english), money(entry.price, english)].filter(Boolean).join(' · ')
    return { entry, name, description, metadata }
  }).filter(({ entry, description, metadata }) => matches([entry.name, entry.original, description, metadata]))
    .sort((a, b) => compare(a.name, b.name)) : []
  const classResults = catalog === 'classes' ? classes.map((entry) => ({
    entry, title: characterName(entry, gender, english), preview: describeClass(entry, gender, english),
  })).filter(({ entry, preview }) => matches([
    characterName(entry, 'masculine'), characterName(entry, 'feminine'), entry.original, preview,
    ...entry.trainings.map((id) => t(skills[id as keyof typeof skills].name, englishSkills[id as keyof typeof englishSkills])),
  ])).sort((a, b) => compare(a.title, b.title)) : []
  const hitDiceLimit = maxBeastHitDice(druidLevel)
  const firstNewHitDice = druidLevel === 1 ? 1 : maxBeastHitDice(druidLevel - 1) + 1
  const newHitDice = firstNewHitDice === hitDiceLimit ? String(hitDiceLimit) : `${firstNewHitDice}–${hitDiceLimit}`
  const matchingBeasts = catalog === 'beasts' ? beasts.map((entry) => ({ entry, markers: beastMarkersFor(entry) }))
    .filter(({ entry, markers }) => matches([entry.name, entry.original, beastSize(entry.size, english), entry.description[language],
      ...markers.map(({ label }) => label)])) : []
  const beastResults = matchingBeasts.filter(({ entry }) => entry.hd >= firstNewHitDice && entry.hd <= hitDiceLimit)
    .sort((a, b) => compare(displayName(language, a.entry), displayName(language, b.entry)))
  const otherBeastLevels = words.length && !beastResults.length
    ? [...new Set(matchingBeasts.map(({ entry }) => druidLevelForBeast(entry.hd)))].filter((level) => level <= highestBeastLevel).sort((a, b) => a - b)
    : []
  const count = {
    spells: spellResults.length, perks: perkResults.length, alchemy: alchemyResults.length,
    classes: classResults.length, beasts: beastResults.length,
  }[catalog]
  const label = {
    spells: t('Buscar feitiços', 'Search spells'),
    perks: t('Buscar talentos', 'Search perks'),
    alchemy: t('Buscar itens alquímicos', 'Search alchemical items'),
    classes: t('Buscar classes', 'Search classes'),
    beasts: t('Buscar feras', 'Search beasts'),
  }[catalog]
  const countText = {
    spells: t(count === 1 ? 'feitiço' : 'feitiços', count === 1 ? 'spell' : 'spells'),
    perks: t(count === 1 ? 'talento' : 'talentos', count === 1 ? 'perk' : 'perks'),
    alchemy: t(count === 1 ? 'item alquímico' : 'itens alquímicos', count === 1 ? 'alchemical item' : 'alchemical items'),
    classes: t(count === 1 ? 'classe' : 'classes', count === 1 ? 'class' : 'classes'),
    beasts: t(count === 1 ? 'fera' : 'feras', count === 1 ? 'beast' : 'beasts'),
  }[catalog]
  const filterCount = Object.values({ spells: spellFilters, perks: perkFilters, alchemy: alchemyFilters, classes: {}, beasts: {} }[catalog]).filter(Boolean).length
  const collapsibleFilters = fullScreen && catalog !== 'classes' && catalog !== 'beasts'
  const HeaderIcon = referenceIcons[catalog]
  const catalogLabel = t(...referenceLabels[catalog])
  return <main className="library-page reference-page" id={referencePages[catalog]} tabIndex={-1}>
    <LibraryHeader title={catalogLabel} icon={<HeaderIcon size={23} />}>
      <nav className="reference-nav" aria-label={t('Catálogos de regras', 'Rules catalogs')}>
        {referenceCatalogs.map((page) => {
          const Icon = referenceIcons[page]
          return <Button key={page} component="a" href={`#${referencePages[page]}`}
            variant={catalog === page ? 'contained' : 'text'} aria-current={catalog === page ? 'page' : undefined}
            startIcon={<Icon size={16} aria-hidden="true" />}>
            {t(...referenceLabels[page])}
          </Button>
        })}
      </nav>
    </LibraryHeader>
    <div className="reference-toolbar" data-collapsible={collapsibleFilters}>
      <div role="search" className="reference-search" aria-label={label}>
        <TextField name="reference-query" type="search" id="reference-query" label={label} value={query} fullWidth
          onChange={(event) => setQueries({ ...queries, [catalog]: event.target.value })} />
      </div>
      {collapsibleFilters && <Button className="reference-filter-toggle" variant="outlined" aria-expanded={showFilters}
        aria-controls={filtersId} startIcon={<SlidersHorizontal size={16} aria-hidden="true" />} onClick={() => setShowFilters(!showFilters)}>
        {t('Filtros', 'Filters')}{filterCount > 0 && ` (${filterCount})`}
      </Button>}
      {catalog !== 'classes' && <div id={filtersId} className="reference-filters" role="group"
        hidden={collapsibleFilters && !showFilters} aria-label={t('Filtros da referência', 'Reference filters')}>
        {catalog === 'spells' ? <>
          <SelectField id="reference-damage" label={t('Tipo de dano', 'Damage type')} value={spellFilters.damage}
            blank={t('Todos os tipos', 'All damage types')} options={[
              ...sortOptions(Object.entries(damageTypes).map(([id, { name }]) => ({ id, name: t(id, name) }))),
              { id: 'none', name: t('Sem dano direto', 'No direct damage') },
            ]} onChange={(damage) => setSpellFilters({ ...spellFilters, damage })} />
          <SelectField id="reference-effect" label={t('Efeito do feitiço', 'Spell effect')} value={spellFilters.effect}
            blank={t('Todos os efeitos', 'All effects')} options={spellEffects.map((id) => ({ id, name: effectLabels[id] }))}
            onChange={(effect) => setSpellFilters({ ...spellFilters, effect })} />
        </> : catalog === 'perks' ? <>
          <SelectField id="reference-training" label={t('Treinamento exigido', 'Required training')} value={perkFilters.training}
            blank={t('Todos os talentos', 'All perks')} options={[
              { id: 'required', name: t('Exige algum treino', 'Requires training') },
              ...sortOptions(skillIds.map((id) => ({ id, name: t(skills[id].name, englishSkills[id]) }))),
            ]} onChange={(training) => setPerkFilters({ ...perkFilters, training })} />
          <SelectField id="reference-stat" label={t('Atributo exigido', 'Required stat')} value={perkFilters.stat}
            blank={t('Todos os talentos', 'All perks')} options={[
              { id: 'required', name: t('Exige algum atributo', 'Requires a stat') },
              ...sortOptions(statIds.map((id) => ({ id, name: t(stats[id], englishStats[id]) }))),
            ]} onChange={(stat) => setPerkFilters({ ...perkFilters, stat })} />
          <SelectField id="reference-spell" label={t('Feitiço exigido', 'Required spell')} value={perkFilters.spell}
            blank={t('Todos os talentos', 'All perks')} options={[
              { id: 'required', name: t('Tem pré-requisito de feitiço', 'Has a spell prerequisite') },
              { id: 'any-known', name: t('Aceita qualquer feitiço conhecido', 'Accepts any known spell') },
              { id: 'creates-object', name: t('Exige um feitiço que crie objetos', 'Requires a spell that creates objects') },
              ...sortOptions(spells.filter(({ id }) => requiredSpellIds.has(id)).map((entry) => ({ id: entry.id, name: displayName(language, entry) }))),
            ]} onChange={(spell) => setPerkFilters({ ...perkFilters, spell })} />
        </> : catalog === 'alchemy' ? <>
          <SelectField id="reference-alchemy-kind" label={t('Tipo de item', 'Item type')} value={alchemyFilters.kind}
            blank={t('Todos os tipos', 'All item types')} options={sortOptions(alchemyKinds.map((id) => ({ id, name: alchemyKindName(id, english) })))}
            onChange={(kind) => setAlchemyFilters({ ...alchemyFilters, kind })} />
          <SelectField id="reference-alchemy-price" label={t('Valor máximo', 'Maximum price')} value={alchemyFilters.maxPrice}
            blank={t('Qualquer valor', 'Any price')} options={alchemyPriceLimits.map((price) => ({ id: String(price), name: money(price, english) }))}
            onChange={(maxPrice) => setAlchemyFilters({ ...alchemyFilters, maxPrice })} />
        </> : catalog === 'beasts' && <>
          <label className="field" htmlFor="reference-druid-level">
            <span>{t('Nível do druida', 'Druid level')}</span>
            <select id="reference-druid-level" value={druidLevel} aria-describedby="beast-level-help"
              onChange={(event) => setDruidLevel(Number(event.target.value))}>
              {Array.from({ length: highestBeastLevel }, (_, index) => <option key={index}>{index + 1}</option>)}
            </select>
          </label>
          <p className="beast-filter-help quiet" id="beast-level-help">
            {t(`Formas liberadas neste nível · ${newHitDice} DV`, `Forms unlocked at this level · ${newHitDice} HD`)}
          </p>
        </>}
        {filterCount > 0 && <Button type="button" className="reference-clear-filters" onClick={() => {
          if (catalog === 'spells') setSpellFilters(defaultSpellFilters)
          else if (catalog === 'perks') setPerkFilters(defaultPerkFilters)
          else setAlchemyFilters(defaultAlchemyFilters)
          document.getElementById('reference-query')?.focus()
        }}>{t('Limpar filtros', 'Clear filters')}</Button>}
      </div>}
      <p className="reference-count" role="status">{count ? `${count} ${countText}` : otherBeastLevels.length > 0
        ? t('Há resultados em outros níveis de druida.', 'Matches are available at other druid levels.')
        : t('Nenhum resultado encontrado.', 'No results found.')}</p>
    </div>
    {otherBeastLevels.length > 0 && <div className="beast-level-suggestions">
      {otherBeastLevels.map((level) => <Button key={level} variant="outlined" onClick={() => {
        document.getElementById('reference-druid-level')?.focus()
        setDruidLevel(level)
      }}>{t(`Ver nível ${level}`, `View level ${level}`)}</Button>)}
    </div>}
    {count > 0 && <ul className="reference-grid" aria-label={catalogLabel}>
      {spellResults.map((entry) => {
        const spell = english ? englishSpells[entry.id] ?? entry : entry
        const title = displayName(language, entry)
        return <ReferenceCard key={entry.id} title={title} preview={spell.description} kind="spells" markers={spellMarkersFor(entry)}
          open={(markers) => setDetail({ title, markers, content: <SpellText entry={entry} showDamage={false} /> })} />
      })}
      {perkResults.map(({ entry, name, requirements, description }) => <ReferenceCard key={entry.id} title={name} preview={description} kind="perks"
        markers={perkMarkersFor(entry)}
        open={(markers) => setDetail({ title: name, markers, content: <>
          <p className="mechanics"><MechanicalText text={description} /></p>
          {requirements.length > 0 && <p className="reference-requirements">
            <strong>{t('Pré-requisitos', 'Prerequisites')}</strong> · {requirements.join(' · ')}
          </p>}
        </> })} />)}
      {alchemyResults.map(({ entry, name, metadata, description }) => <ReferenceCard key={entry.id} title={name} preview={description}
        kind="alchemy" markers={markersFor(entry)} metadata={metadata} open={(markers) => setDetail({ title: name, markers, content: <FormulaText entry={entry} /> })} />)}
      {classResults.map(({ entry, title, preview }) =>
        <ReferenceCard key={entry.id} title={title} preview={preview} kind="classes" markers={classMarkersFor(entry)}
          metadata={<Complexity value={classHelp[entry.id].complexity} />}
          open={(markers) => setDetail({ title, markers, content: <ClassReference entry={entry} description={preview} /> })} />,
      )}
      {beastResults.map(({ entry, markers }) => {
        const title = displayName(language, entry)
        const type = `${t('Fera', 'Beast')} · ${beastSize(entry.size, english)}`
        return <ReferenceCard key={entry.id} title={title} kind="beasts" preview={entry.description[language] || type} markers={markers}
          metadata={`${entry.hitDice} ${t('DV', 'HD')} · ${entry.hp} ${t('PV', 'HP')}`}
          open={(markers) => setDetail({ title, markers, content: <BeastReference beast={entry} /> })} />
      })}
    </ul>}
    <Dialog open={Boolean(detail)} fullScreen={fullScreen} aria-labelledby={detailTitle}
      className="reference-dialog" onClose={() => setDetail(undefined)}>
      <DialogTitle component="div" id={`${detailTitle}-header`} className="reference-dialog-title">
        <h2 id={detailTitle}>{detail?.title}</h2>
        <button className="icon-action" type="button" aria-label={t('Fechar descrição', 'Close description')}
          autoFocus onClick={() => setDetail(undefined)}><X size={21} aria-hidden="true" /></button>
      </DialogTitle>
      <DialogContent dividers>
        {detail && detail.markers.length > 0 && <ul className="reference-detail-markers" aria-label={t('Marcadores', 'Markers')}>
          {detail.markers.map(({ icon: Icon, tone, label }) => <li key={label}>
            <Icon className={`reference-marker reference-marker-${tone}`} size={16} aria-hidden="true" />{label}
          </li>)}
        </ul>}
        {detail?.content}
      </DialogContent>
    </Dialog>
  </main>
}
