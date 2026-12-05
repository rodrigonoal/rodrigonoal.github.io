import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { BicepsFlexed, BookOpen, Clover, Eye, FlaskConical, Leaf, Lightbulb, PawPrint, Shield, SlidersHorizontal, Sparkles, Star, Swords, Users, Wind, X } from 'lucide-react'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { alchemyItems, alchemyItemUse, spells } from '../catalog/magic'
import type { AlchemyKind } from '../catalog/magic'
import { englishSpells } from '../catalog/magic-en'
import { ancestries, classes, perks } from '../catalog/people'
import type { Perk } from '../catalog/people'
import { classHelp, describeAncestry, describeClass } from '../catalog/people-help'
import { characterName } from '../catalog/character-names'
import { maxBeastHitDice } from '../catalog/beasts'
import { creatureProfiles, eligibleCreature } from '../catalog/creature-profiles'
import { titleCase } from '../catalog/editorial-names'
import { creatureActions } from '../catalog/creature-actions'
import { englishPeopleText } from '../catalog/people-en'
import { effectsOfSpell, spellEffects } from '../catalog/spell-effects'
import { money, skillIds, skills, statIds, stats } from '../domain/choices'
import type { CharacterGender } from '../domain/choices'
import { spellById } from '../domain/abilities'
import { supportedLevel } from '../domain/progress'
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
import { beastSize, beastStatText } from './BeastReference'
import { useBeastMarkers } from './BeastIndicators'
import { isSpellRequirement, usePerkMarkers } from './PerkIndicators'
import { AncestryReference } from './AdditionalReferences'
import { CreatureReference, creatureType, creatureUses } from './CreatureReference'
import type { BestiaryUse } from './CreatureReference'
import { BookPages } from './BookPages'

export const referencePages = {
  ancestries: 'referencia-ancestralidades',
  classes: 'referencia-classes',
  perks: 'referencia-talentos',
  alchemy: 'referencia-alquimia',
  spells: 'referencia',
  bestiary: 'referencia-bestiario',
} as const

export type ReferenceCatalog = keyof typeof referencePages
const referenceCatalogs = Object.keys(referencePages) as ReferenceCatalog[]

export const referenceLabels: Record<ReferenceCatalog, readonly [string, string]> = {
  spells: ['Feitiços', 'Spells'], perks: ['Talentos', 'Perks'], alchemy: ['Alquimia', 'Alchemy'],
  classes: ['Classes', 'Classes'], ancestries: ['Ancestralidades', 'Ancestries'],
  bestiary: ['Bestiário', 'Bestiary'],
}

export function catalogForPage(page: string) {
  if (['referencia-feras', 'referencia-lacaios', 'referencia-invocacoes'].includes(page)) return 'bestiary'
  if (['referencia-equipamentos', 'referencia-reliquias', 'referencia-regras'].includes(page)) return 'spells'
  return referenceCatalogs.find((catalog) => referencePages[catalog] === page)
}

const referenceIcons = {
  spells: Sparkles, perks: Star, alchemy: FlaskConical, classes: Swords, bestiary: PawPrint, ancestries: Users,
}
const ancestryMarkers: Record<string, Pick<RuleMarker, 'icon' | 'tone'> & { feature: string }> = {
  human: { icon: Lightbulb, tone: 'social', feature: 'aptitude' },
  dwarf: { icon: Shield, tone: 'melee', feature: 'sturdy' },
  elf: { icon: Leaf, tone: 'exploration', feature: 'naturally-attuned' },
  halfling: { icon: Clover, tone: 'exploration', feature: 'tricksy' },
  draken: { icon: Wind, tone: 'magic', feature: 'breath-attack' },
  goblin: { icon: Eye, tone: 'magic', feature: 'darksight' },
  orc: { icon: BicepsFlexed, tone: 'melee', feature: 'hulking' },
}
const defaultPerkFilters = { training: '', stat: '', spell: '' }
const defaultSpellFilters = { damage: '', effect: '' }
const defaultAlchemyFilters = { kind: '', maxPrice: '' }
const alchemyKinds = Object.keys(alchemyItemUse) as AlchemyKind[]
const alchemyPriceLimits = [5_000, 10_000, 50_000]
const requiredSpellIds = new Set(perks.flatMap(({ requires }) => requires.flatMap((rule) => rule.kind === 'spell' ? rule.any : [])))
const bestiaryLimits: Record<BestiaryUse, number> = {
  druid: maxBeastHitDice(supportedLevel),
  summon: supportedLevel,
  companion: supportedLevel,
  familiar: 1,
}

const creatureRuleSearch = new Map(creatureProfiles.map(({ id, beast }) => {
  const rules = creatureActions[id]
  const words = beast ? [...beast.actions, ...beast.abilities].flatMap(({ pt, en }) => [pt, en])
    : [...rules?.actions ?? [], ...rules?.abilities ?? []].flatMap(({ pt, en }) => [pt.name, pt.text, en.name, en.text])
  return [id, words]
}))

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
    bestiary: t('Ver ficha de', 'View stat block for'),
    ancestries: t('Ver ancestralidade', 'View ancestry'),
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
  const [queries, setQueries] = useState<Partial<Record<ReferenceCatalog, string>>>({})
  const [spellFilters, setSpellFilters] = useState(defaultSpellFilters)
  const [perkFilters, setPerkFilters] = useState(defaultPerkFilters)
  const [alchemyFilters, setAlchemyFilters] = useState(defaultAlchemyFilters)
  const [creatureUse, setCreatureUse] = useState<BestiaryUse>('druid')
  const [hitDice, setHitDice] = useState('')
  const [detail, setDetail] = useState<{ title: string; markers: RuleMarker[]; content: ReactNode }>()
  const [showFilters, setShowFilters] = useState(false)
  const detailTitle = useId()
  const filtersId = useId()
  const creatureUseHelp = useId()
  const fullScreen = useMediaQuery('(max-width: 42rem)')
  useEffect(() => { setDetail(undefined) }, [catalog, language])
  useEffect(() => { setShowFilters(false) }, [catalog])
  const searchLabel = {
    spells: t('Buscar feitiços', 'Search spells'),
    perks: t('Buscar talentos', 'Search perks'),
    alchemy: t('Buscar itens alquímicos', 'Search alchemical items'),
    bestiary: creatureUse !== 'familiar' ? t('Buscar criaturas', 'Search creatures') : undefined,
    classes: undefined,
    ancestries: undefined,
  }[catalog]
  const query = queries[catalog] ?? ''
  const words = distanceText(query, english).trim().split(/\s+/).filter(Boolean)
  const effectLabels = useSpellEffectLabels()
  const spellMarkersFor = useSpellMarkers()
  const perkMarkersFor = usePerkMarkers()
  const beastMarkersFor = useBeastMarkers()
  const markersFor = useFormulaMarkers()
  const classMarkersFor = useClassMarkers()
  const matches = (searchable: (string | null | undefined)[]) => {
    if (!words.length) return true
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
    entry, title: titleCase(characterName(entry, gender, english)), preview: describeClass(entry, gender, english),
  })).sort((a, b) => compare(a.title, b.title)) : []
  const ancestryResults = catalog === 'ancestries' ? ancestries.map((entry) => ({
    entry, title: titleCase(characterName(entry, gender, english)), preview: describeAncestry(entry.id, gender, english),
  })).sort((a, b) => compare(a.title, b.title)) : []
  const bestiaryProfiles = catalog === 'bestiary' ? creatureProfiles.filter((entry) =>
    eligibleCreature(entry, creatureUse, bestiaryLimits[creatureUse])
    && (creatureUse !== 'summon' || !/\bHumanlike\b/u.test(entry.type))) : []
  const bestiaryHelp = {
    druid: t(`Feras de até ${bestiaryLimits.druid} DV para um Druida de nível ${supportedLevel} com Selvageria.`,
      `Beasts up to ${bestiaryLimits.druid} HD for a level ${supportedLevel} Druid with Savagery.`),
    summon: t(`O nível limita os DV da invocação. Até ${bestiaryLimits.summon} DV nesta ficha, ao custo de 1 Mana por DV.`,
      `Your level caps the summon's HD. Up to ${bestiaryLimits.summon} HD on this sheet, at 1 Mana per HD.`),
    companion: t(`Feras com DV até o seu nível (máximo de ${bestiaryLimits.companion} nesta ficha). A fera precisa estar não hostil para ser treinada.`,
      `Beasts with HD up to your level (maximum ${bestiaryLimits.companion} on this sheet). The beast must be non-hostile for training.`),
    familiar: t('Seres Pequenos com 1 DV.', 'Small Beings with 1 HD.'),
  }[creatureUse]
  const hitDiceOptions = [...new Set(bestiaryProfiles.map(({ hd }) => hd))].sort((a, b) => a - b)
  const creatureResults = bestiaryProfiles
    .filter(({ hd }) => !hitDice || hd === Number(hitDice))
    .map((entry) => ({ entry, markers: beastMarkersFor(entry.beast ?? entry) }))
    .filter(({ entry, markers }) => {
      if (!words.length) return true
      const facts = Object.values(entry.stats).flatMap((value) => [value, beastStatText(value, false)])
      return matches([entry.name, entry.original, entry.type, creatureType(entry.type, false), entry.size, beastSize(entry.size, false),
        entry.beast?.description[language],
        ...facts, ...creatureRuleSearch.get(entry.id) ?? [], ...markers.map(({ label }) => label)])
    })
    .sort((a, b) => compare(displayName(language, a.entry), displayName(language, b.entry)))
  const hasResults = {
    spells: spellResults.length, perks: perkResults.length, alchemy: alchemyResults.length,
    classes: classResults.length, bestiary: creatureResults.length, ancestries: ancestryResults.length,
  }[catalog] > 0
  const filterValues = {
    spells: Object.values(spellFilters), perks: Object.values(perkFilters), alchemy: Object.values(alchemyFilters),
    bestiary: [], classes: undefined, ancestries: undefined,
  }[catalog]
  const hasActiveFilters = filterValues?.some(Boolean)
  const collapsibleFilters = fullScreen && Boolean(filterValues) && catalog !== 'bestiary'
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
    {(searchLabel || filterValues) && <div className="reference-toolbar" data-collapsible={collapsibleFilters}>
      {searchLabel && <div role="search" className="reference-search" aria-label={searchLabel}>
        <label className="field" htmlFor="reference-query">
          <span>{searchLabel}</span>
          <input name="reference-query" type="search" id="reference-query" value={query}
            onChange={(event) => setQueries({ ...queries, [catalog]: event.target.value })} />
        </label>
      </div>}
      {collapsibleFilters && <Button className="reference-filter-toggle" variant="outlined" aria-expanded={showFilters}
        aria-controls={filtersId} startIcon={<SlidersHorizontal size={16} aria-hidden="true" />} onClick={() => setShowFilters(!showFilters)}>
        {t('Filtros', 'Filters')}
      </Button>}
      {filterValues && <div id={filtersId} className="reference-filters" role="group"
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
        </> : catalog === 'bestiary' && <>
          <label className="field" htmlFor="reference-creature-use">
            <span>{t('Consultar', 'Browse')}</span>
            <select id="reference-creature-use" value={creatureUse} aria-describedby={creatureUseHelp} onChange={(event) => {
              setCreatureUse(event.target.value as BestiaryUse)
              setHitDice('')
              setQueries({ ...queries, bestiary: '' })
            }}>
              {Object.entries(creatureUses).map(([use, [pt, en]]) => <option key={use} value={use}>{t(pt, en)}</option>)}
            </select>
          </label>
          {creatureUse !== 'familiar' && <SelectField id="reference-hit-dice" label={t('Dados de Vida', 'Hit Dice')}
            value={hitDice} blank={t('Qualquer DV', 'Any HD')} onChange={setHitDice}
            options={hitDiceOptions.map((hd) => ({ id: String(hd), name: String(hd) }))} />}
        </>}
        {hasActiveFilters && <Button type="button" className="reference-clear-filters" onClick={() => {
          if (catalog === 'spells') setSpellFilters(defaultSpellFilters)
          else if (catalog === 'perks') setPerkFilters(defaultPerkFilters)
          else if (catalog === 'alchemy') setAlchemyFilters(defaultAlchemyFilters)
          document.getElementById('reference-query')?.focus()
        }}>{t('Limpar filtros', 'Clear filters')}</Button>}
      </div>}
    </div>}
    {catalog === 'bestiary' && <p className="quiet reference-use-hint" id={creatureUseHelp}>{bestiaryHelp}</p>}
    <p className={hasResults ? 'sr-only' : 'reference-empty quiet'} role="status">
      {!hasResults && t('Nenhum resultado encontrado.', 'No results found.')}
    </p>
    {hasResults && <ul className="reference-grid" aria-label={catalogLabel}>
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
          <BookPages pages={[entry.page]} />
        </> })} />)}
      {alchemyResults.map(({ entry, name, metadata, description }) => <ReferenceCard key={entry.id} title={name} preview={description}
        kind="alchemy" markers={markersFor(entry)} metadata={metadata} open={(markers) => setDetail({ title: name, markers, content: <FormulaText entry={entry} /> })} />)}
      {classResults.map(({ entry, title, preview }) =>
        <ReferenceCard key={entry.id} title={title} preview={preview} kind="classes" markers={classMarkersFor(entry)}
          metadata={<Complexity value={classHelp[entry.id].complexity} />}
          open={(markers) => setDetail({ title, markers, content: <ClassReference entry={entry} description={preview} /> })} />,
      )}
      {creatureResults.map(({ entry, markers }) => {
        const title = displayName(language, entry)
        const preview = `${creatureType(entry.type, english)} · ${beastSize(entry.size, english)}`
        return <ReferenceCard key={entry.id} title={title} kind={catalog} preview={preview} markers={markers}
          metadata={`${entry.hd} ${t('DV', 'HD')} · ${entry.hp} ${t('PV', 'HP')}`}
          open={(markers) => setDetail({ title, markers, content: <CreatureReference profile={entry} use={creatureUse} /> })} />
      })}
      {ancestryResults.map(({ entry, title, preview }) => {
        const marker = ancestryMarkers[entry.id]
        const trait = entry.features.find(({ id }) => id === marker?.feature)
        const markers = marker && trait ? [{ icon: marker.icon, tone: marker.tone, label: displayName(language, trait) }] : []
        return <ReferenceCard key={entry.id} title={title} kind="ancestries" preview={preview} markers={markers}
          open={(markers) => setDetail({ title, markers, content: <AncestryReference entry={entry} gender={gender} /> })} />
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
