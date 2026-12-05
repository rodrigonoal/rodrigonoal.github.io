import { useRef, useState } from 'react'
import { LibraryBig, List, Search } from 'lucide-react'
import { glossary } from '../catalog/glossary'
import { deliveries } from '../catalog/magic'
import { englishSkills, englishStats } from '../catalog/locale'
import { playerGuide } from '../catalog/player-guide'
import { englishPlayerGuide } from '../catalog/player-guide-en'
import { statusRules } from '../catalog/status'
import { weaponPropertiesEn } from '../catalog/gear-en'
import { contains, SectionJump } from './controls'
import { LibraryHeader } from './LibraryHeader'
import { BookPages } from './BookPages'
import { SpellDeliveries, TimeUnits } from './GuideRuleBlocks'
import { distanceText } from './distance'
import { useLanguage, useT } from './language'

const reservedTerms = new Set([
  ...Object.values(glossary.stats), ...Object.values(glossary.saves), ...Object.values(glossary.skills), ...Object.values(glossary.resources),
  ...Object.values(glossary.rolls), ...Object.values(glossary.actions), ...Object.values(glossary.movement),
  ...Object.values(glossary.time), ...Object.values(glossary.casting), ...Object.values(glossary.properties),
  ...Object.values(statusRules).map(({ pt }) => pt.name),
])
const englishTerms = new Set([
  ...Object.values(englishStats), ...Object.values(englishSkills), ...Object.values(statusRules).map(({ en }) => en.name),
  ...Object.values(weaponPropertiesEn).map(({ name }) => name),
  'Endure', 'Reflex', 'Will', 'Favor', 'Hinder', 'Check', 'Crit', 'HP', 'Armor', 'Mana', 'Fatigue',
  'Attack', 'Cast', 'Hold', 'Jump', 'Rush', 'Use', 'Speed', 'Move', 'Round', 'Scene', 'Shift', 'Breather', 'Rest',
  'Delivery', 'Max Mana per Spell', 'Trinket', 'Focus', 'Upcast',
])
const patternFor = (words: Set<string>) => {
  const terms = [...words].sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(`(?<![\\p{L}\\p{N}])(${terms.join('|')})(?![\\p{L}\\p{N}])`, 'gu')
}
const patterns = { pt: patternFor(reservedTerms), en: patternFor(englishTerms) }
const guideSearch = (catalog: typeof playerGuide, english: boolean) => new Map(catalog.flatMap(({ title, topics }) => topics.map((topic) => [
  topic.id, distanceText([title, topic.title, topic.keywords, ...topic.text].join(' '), english),
])))
const ptSearch = guideSearch(playerGuide, false)
const enSearch = guideSearch(englishPlayerGuide, true)

export function PlayerGuide({ hidden }: { hidden: boolean }) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const words = distanceText(query, english).trim().split(/\s+/).filter(Boolean)
  const searching = words.length > 0
  const results = (english ? englishPlayerGuide : playerGuide).map((category) => ({
    ...category,
    topics: category.topics.filter(({ id }) => words.every((word) => contains(`${ptSearch.get(id)} ${enSearch.get(id)}`, word))),
  })).filter((category) => category.topics.length > 0)
  const count = results.reduce((total, category) => total + category.topics.length, 0)

  return <main className="library-page guide-page" id="guia" tabIndex={-1} hidden={hidden} lang={english ? 'en' : 'pt-BR'}>
    <LibraryHeader title={t('Guia do Jogador', 'Player Guide')} icon={<LibraryBig size={23} />} />
    {results.length > 0 && <SectionJump label={t('Ir para categoria', 'Jump to category')} links={results.map(({ id, title }) => [`guia-${id}`, title])} />}
    <div className="guide-grid">
      <nav className="guide-index" aria-label={t('Categorias do guia', 'Guide categories')}>
        <p><List size={17} aria-hidden="true" /> {t('Categorias', 'Categories')}</p>
        {results.map(({ id, title }) => <a key={id} href={`#guia-${id}`}>{title}</a>)}
      </nav>
      <div className="guide-reading">
        <div role="search" className="guide-search">
          <label className="field">
            <span>{t('Buscar regras', 'Search rules')}</span>
            <span className="library-search-field">
              <Search size={17} aria-hidden="true" />
              <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Ex.: Concentração, crítico, Fadiga', 'E.g. Focus, critical, Fatigue')} />
            </span>
          </label>
          {query && <button className="text-button" type="button" onClick={() => {
            setQuery('')
            search.current?.focus()
          }}>{t('Limpar busca', 'Clear search')}</button>}
        </div>
        <p className="guide-results" role="status">
          {searching && (count === 0 ? t('Nenhuma regra encontrada.', 'No rules found.')
            : `${count} ${count === 1 ? t('tópico encontrado', 'topic found') : t('tópicos encontrados', 'topics found')}`)}
        </p>
        {results.map(({ id, title, topics }) => <section key={id} id={`guia-${id}`} className="sheet-section guide-category">
          <h2>{title}</h2>
          {topics.map(({ id, title, text, pages }) => <details className="reference guide-topic" key={`${id}-${searching}`} open={searching}>
            <summary>{title}</summary>
            <div className="guide-text">
              {id === 'tempo' && <TimeUnits />}
              {id === 'entrega' && <SpellDeliveries />}
              {(id === 'entrega' ? text.slice(deliveries.length) : text).map((paragraph) => <p key={paragraph}>
                {distanceText(paragraph, english).split(patterns[language]).map((part, index) => index % 2 === 1 ? <strong key={index}>{part}</strong> : part)}
              </p>)}
              <BookPages pages={pages} />
            </div>
          </details>)}
        </section>)}
      </div>
    </div>
  </main>
}
