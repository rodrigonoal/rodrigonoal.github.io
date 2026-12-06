import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Star } from 'lucide-react'
import { ancestries, classes, perks } from '../catalog/people'
import { creatureProfiles } from '../catalog/creature-profiles'
import { characterName } from '../catalog/character-names'
import { describeClass } from '../catalog/people-help'
import { titleCase } from '../catalog/editorial-names'
import { equipment } from '../catalog/gear'
import { alchemyItems, spells } from '../catalog/magic'
import { englishPeopleText } from '../catalog/people-en'
import { relics } from '../catalog/relics'
import { playerGuide } from '../catalog/player-guide'
import { englishPlayerGuide } from '../catalog/player-guide-en'
import { eligibleBestiaryCreature } from '../domain/player-creatures'
import type { CharacterGender } from '../domain/choices'
import { AncestryReference } from './AdditionalReferences'
import { BookPages } from './BookPages'
import { ClassReference } from './ClassReference'
import { CreatureReference, creatureUses } from './CreatureReference'
import { EquipmentReference } from './EquipmentReference'
import { FormulaText } from './FormulaText'
import { MechanicalText } from './MechanicalText'
import { HomebrewPerkMarker } from './PerkIndicators'
import { SpellText } from './SpellText'
import { displayName, useLanguage, useT } from './language'
import type { Language } from './language'

const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
const termsOf = (value: string) => fold(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

export type LookupEntry = { id: string; title: string; category: string; keywords: string; content: () => ReactNode }
type NamedEntry = { id: string; name: string; original?: string; aliases?: readonly string[] }

function lookupEntries(language: Language, gender: CharacterGender, includePlayerCreatures: boolean): LookupEntry[] {
  const english = language === 'en'
  const label = (pt: string, en: string) => english ? en : pt
  const named = (entry: NamedEntry, category: string, content: () => ReactNode, extra?: string) => ({
    id: `${category}:${entry.id}`, title: displayName(language, entry), category, content,
    keywords: termsOf([entry.name, entry.original, ...(entry.aliases ?? []), extra].join(' ')).join(' '),
  })
  const formulas = new Set(alchemyItems.map(({ id }) => id))
  const englishTopics = new Map(englishPlayerGuide.flatMap(({ topics }) => topics.map((topic) => [topic.id, topic])))
  return [
    ...spells.map((entry) => named(entry, label('Feitiço', 'Spell'), () => <SpellText entry={entry} />)),
    ...perks.map((entry) => named(entry, label('Talento', 'Perk'), () => <>
      {entry.homebrew && <HomebrewPerkMarker />}
      <p><MechanicalText text={english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text} /></p>
      {!entry.homebrew && <BookPages pages={[entry.page]} />}
    </>)),
    ...classes.map((entry) => named({ ...entry, name: characterName(entry, gender, false) }, label('Classe', 'Class'),
      () => <ClassReference entry={entry} description={describeClass(entry, gender, english)} />)),
    ...ancestries.map((entry) => named({ ...entry, name: characterName(entry, gender, false) }, label('Ancestralidade', 'Ancestry'),
      () => <AncestryReference entry={entry} gender={gender} />)),
    ...alchemyItems.map((entry) => named(entry, label('Alquimia', 'Alchemy'), () => <FormulaText entry={entry} />)),
    ...equipment.filter(({ id }) => !formulas.has(id)).map((item) =>
      named(item, label('Equipamento', 'Equipment'), () => <EquipmentReference item={item} />)),
    ...relics.map((entry) => named(entry, label('Relíquia', 'Relic'), () => <>
      <p><MechanicalText text={entry.text[language]} /></p>
      <BookPages pages={entry.pages} />
    </>)),
    ...(includePlayerCreatures ? creatureProfiles : []).flatMap((entry) => {
      const use = (['druid', 'summon', 'familiar', 'companion'] as const).find((type) => eligibleBestiaryCreature(entry, type))
      if (!use) return []
      const [pt, en] = creatureUses[use]
      return [named(entry, label(pt, en), () => <CreatureReference profile={entry} use={use} />, entry.type)]
    }),
    ...playerGuide.flatMap(({ title: category, topics }) => topics.map((topic) => {
      const original = englishTopics.get(topic.id)!
      const displayed = english ? original : topic
      return named({ id: topic.id, name: topic.title, original: original.title }, label('Guia', 'Guide'), () => <>
        {displayed.paragraphs.map((paragraph, index) => typeof paragraph === 'string'
          ? <p key={index}><MechanicalText text={paragraph} /></p>
          : <section key={index}><h4>{titleCase(paragraph.heading)}</h4><p><MechanicalText text={paragraph.text} /></p>
            {paragraph.items && <ul>{paragraph.items.map((text) => <li key={text}><MechanicalText text={text} /></li>)}</ul>}
          </section>)}
        <BookPages pages={topic.pages} />
      </>, [category, topic.keywords, original.keywords, ...topic.text, ...original.text].join(' '))
    })),
  ]
}

export default function ReferenceLookup({ gender = 'masculine', extra, initialQuery = '', initialEntry, includePlayerCreatures = true, autoFocus = true, favorites }: {
  gender?: CharacterGender; extra?: LookupEntry[]; initialQuery?: string; initialEntry?: string; includePlayerCreatures?: boolean; autoFocus?: boolean
  favorites?: { ids: readonly string[]; limit: number; toggle: (id: string) => void }
}) {
  const t = useT()
  const language = useLanguage()
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [query, setQuery] = useState(initialQuery)
  const [readingId, setReadingId] = useState(initialEntry)
  useEffect(() => { if (autoFocus) search.current?.focus() }, [autoFocus])
  const index = useMemo(() => [
    ...(extra ?? []).map((entry) => ({ ...entry, keywords: fold(entry.keywords) })),
    ...lookupEntries(language, gender, includePlayerCreatures),
  ], [language, gender, extra, includePlayerCreatures])
  const reading = index.find(({ id }) => id === readingId)
  const terms = termsOf(query)
  const canSearch = terms.join('').length >= 2
  const results = !canSearch ? [] : index.filter(({ keywords }) => terms.every((term) =>
    keywords.includes(term) || term.length > 3 && term.endsWith('s') && keywords.includes(term.slice(0, -1))))
  const prefix = terms.join(' ')
  const rank = (title: string) => termsOf(title).join(' ').startsWith(prefix) ? 0 : 1
  results.sort((left, right) => rank(left.title) - rank(right.title) || left.title.localeCompare(right.title, language))

  if (reading) return <div className="reference-lookup">
    <Button onClick={() => { setReadingId(undefined); requestAnimationFrame(() => search.current?.focus()) }}>
      {t('Voltar à busca', 'Back to search')}
    </Button>
    <div className="lookup-detail-heading">
      <h3 ref={heading} tabIndex={-1}>{reading.title}</h3>
      {favorites && extra?.some(({ id }) => id === reading.id) && <button className="icon-action" type="button"
        aria-label={t('Favoritar consulta', 'Favorite reference')} aria-pressed={favorites.ids.includes(reading.id)}
        disabled={!favorites.ids.includes(reading.id) && favorites.ids.length >= favorites.limit} onClick={() => favorites.toggle(reading.id)}>
        <Star size={18} fill={favorites.ids.includes(reading.id) ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>}
    </div>
    {reading.content()}
  </div>

  return <div className="reference-lookup">
    <label className="field">
      <span>{t('Nome ou regra', 'Name or rule')}</span>
      <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
    </label>
    {canSearch && <p role="status" className="quiet">{results.length > 20
      ? t(`Mostrando 20 de ${results.length}. Refine a busca para ver outros resultados.`, `Showing 20 of ${results.length}. Refine your search to see other results.`)
      : results.length > 0 ? t(`${results.length} resultado(s)`, `${results.length} result(s)`)
        : t('Nenhum resultado encontrado.', 'No results found.')}</p>}
    {results.length > 0 && <ul className="reference-lookup-results">{results.slice(0, 20).map((entry) =>
      <li key={entry.id}><button type="button" onClick={() => { setReadingId(entry.id); requestAnimationFrame(() => heading.current?.focus()) }}>
        <strong>{entry.title}</strong><span>{entry.category}</span>
      </button></li>)}</ul>}
  </div>
}
