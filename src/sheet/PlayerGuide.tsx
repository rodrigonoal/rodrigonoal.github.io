import { memo, useRef, useState } from 'react'
import { LibraryBig, List, Search, X } from 'lucide-react'
import { glossary } from '../catalog/glossary'
import { titleCase } from '../catalog/editorial-names'
import { deliveries } from '../catalog/magic'
import { englishSkills, englishStats } from '../catalog/locale'
import { playerGuide } from '../catalog/player-guide'
import { englishPlayerGuide } from '../catalog/player-guide-en'
import { statusRules } from '../catalog/status'
import { weaponPropertiesEn } from '../catalog/gear-en'
import { contains, SectionJump } from './controls'
import { LibraryHeader } from './LibraryHeader'
import { BookPages } from './BookPages'
import { BaseSpeeds, CombatRanges, SpellDeliveries, TimeUnits } from './GuideRuleBlocks'
import { distanceText } from './distance'
import { useLanguage, useT } from './language'
import { HelperText } from './HelperText'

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
const guideSearch = (catalog: typeof playerGuide, english: boolean) => new Map(catalog.flatMap(({ title, topics }) => topics.map((topic) => {
  const headings = topic.paragraphs.flatMap((paragraph) => typeof paragraph === 'string' ? [] : [paragraph.heading])
  return [topic.id, distanceText([title, topic.title, topic.keywords, ...headings, ...topic.text].join(' '), english)]
})))
const ptSearch = guideSearch(playerGuide, false)
const enSearch = guideSearch(englishPlayerGuide, true)

export const PlayerGuide = memo(function PlayerGuide({ hidden }: { hidden: boolean }) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const words = distanceText(query, english).trim().split(/\s+/).filter(Boolean)
  const searching = words.length > 0
  const results = (english ? englishPlayerGuide : playerGuide).map((category) => ({
    ...category,
    title: titleCase(category.title),
    topics: category.topics.filter(({ id }) => words.every((word) => contains(`${ptSearch.get(id)} ${enSearch.get(id)}`, word))),
  })).filter((category) => category.topics.length > 0)
  const count = results.reduce((total, category) => total + category.topics.length, 0)
  const clearLabel = t('Limpar busca', 'Clear search')
  const emphasize = (text: string) => distanceText(text, english).split(patterns[language])
    .map((part, index) => index % 2 === 1 ? <strong key={index}>{part}</strong> : part)

  return <main className="library-page guide-page" id="guia" tabIndex={-1} hidden={hidden} lang={english ? 'en' : 'pt-BR'}>
    <LibraryHeader title={t('Guia do Jogador', 'Player Guide')} icon={<LibraryBig size={23} />} />
    <div className="guide-grid">
      {results.length > 0 && <nav className="guide-index" aria-label={t('Categorias do guia', 'Guide categories')}>
        <p><List size={17} aria-hidden="true" /> {t('Categorias', 'Categories')}</p>
        {results.map(({ id, title }) => <a key={id} href={`#guia-${id}`}>{title}</a>)}
      </nav>}
      <div className="guide-reading">
        <div className="guide-tools">
          <div role="search" className="guide-search">
            <label className="field">
              <span>{t('Buscar regras', 'Search rules')}</span>
              <span className="library-search-field">
                <Search size={17} aria-hidden="true" />
                <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('Ex.: crítico, Fadiga', 'E.g. critical, Fatigue')} />
              </span>
            </label>
            {query && <HelperText text={clearLabel}><button className="icon-action guide-clear-search" type="button" aria-label={clearLabel}
              onClick={() => { setQuery(''); search.current?.focus() }}>
              <X size={18} aria-hidden="true" />
            </button></HelperText>}
          </div>
          {results.length > 0 && <SectionJump label={t('Ir para categoria', 'Jump to category')}
            links={results.map(({ id, title }) => [`guia-${id}`, title])} />}
          <p className="guide-results" role="status">
            {searching && (count === 0 ? t('Nenhuma regra encontrada.', 'No rules found.')
              : `${count} ${count === 1 ? t('tópico encontrado', 'topic found') : t('tópicos encontrados', 'topics found')}`)}
          </p>
        </div>
        {results.map(({ id, title, topics }) => <section key={id} id={`guia-${id}`} className="guide-category" aria-labelledby={`guia-${id}-heading`}>
          <h2 id={`guia-${id}-heading`}>{title}</h2>
          <div className="guide-topics">
            {topics.map(({ id, title, paragraphs, pages }) => <details className="reference guide-topic" key={`${id}-${searching}`} open={searching}>
              <summary>{titleCase(title)}</summary>
              <div className="guide-text">
                {id === 'tempo' && <TimeUnits />}
                {id === 'deslocar' && <BaseSpeeds />}
                {id === 'alvos' && <CombatRanges />}
                {id === 'entrega' && <SpellDeliveries />}
                {(id === 'entrega' ? paragraphs.slice(deliveries.length) : paragraphs).map((paragraph, index) => (
                  typeof paragraph === 'string' ? <p key={index}>{emphasize(paragraph)}</p>
                    : <div className="guide-rule" key={index}>
                      <h3>{titleCase(paragraph.heading)}</h3>
                      <p>{emphasize(paragraph.text)}</p>
                      {paragraph.items && <ul>{paragraph.items.map((item) => <li key={item}>{emphasize(item)}</li>)}</ul>}
                    </div>
                ))}
                <BookPages pages={pages} />
              </div>
            </details>)}
          </div>
        </section>)}
      </div>
    </div>
  </main>
})
