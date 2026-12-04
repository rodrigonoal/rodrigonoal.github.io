import { useRef, useState } from 'react'
import { LibraryBig, List, Search } from 'lucide-react'
import { glossary } from '../catalog/glossary'
import { playerGuide } from '../catalog/player-guide'
import { statusRules } from '../catalog/status'
import { contains, SectionJump } from './controls'
import { LibraryHeader } from './LibraryHeader'
import { distanceText } from './distance'

const reservedTerms = new Set([
  ...Object.values(glossary.stats), ...Object.values(glossary.saves), ...Object.values(glossary.skills), ...Object.values(glossary.resources),
  ...Object.values(glossary.rolls), ...Object.values(glossary.actions), ...Object.values(glossary.movement),
  ...Object.values(glossary.time), ...Object.values(glossary.casting), ...Object.values(glossary.properties),
  ...Object.values(statusRules).map(({ pt }) => pt.name),
])
const terms = [...reservedTerms].sort((a, b) => b.length - a.length)
  .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const termsPattern = new RegExp(`(?<![\\p{L}\\p{N}])(${terms.join('|')})(?![\\p{L}\\p{N}])`, 'gu')

export function PlayerGuide({ hidden }: { hidden: boolean }) {
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const words = distanceText(query, false).trim().split(/\s+/).filter(Boolean)
  const searching = words.length > 0
  const results = playerGuide.map((category) => ({
    ...category,
    topics: category.topics.filter((topic) => {
      const content = [category.title, topic.title, topic.keywords, ...topic.text.map((paragraph) => distanceText(paragraph, false))].join(' ')
      return words.every((word) => contains(content, word))
    }),
  })).filter((category) => category.topics.length > 0)
  const count = results.reduce((total, category) => total + category.topics.length, 0)

  return <main className="library-page guide-page" id="guia" tabIndex={-1} hidden={hidden} lang="pt-BR">
    <LibraryHeader title="Guia do Jogador" icon={<LibraryBig size={23} />} />
    {results.length > 0 && <SectionJump label="Ir para categoria" links={results.map(({ id, title }) => [`guia-${id}`, title])} />}
    <div className="guide-grid">
      <nav className="guide-index" aria-label="Categorias do guia">
        <p><List size={17} aria-hidden="true" /> Categorias</p>
        {results.map(({ id, title }) => <a key={id} href={`#guia-${id}`}>{title}</a>)}
      </nav>
      <div className="guide-reading">
        <div role="search" className="guide-search">
          <label className="field">
            <span>Buscar regras</span>
            <span className="library-search-field">
              <Search size={17} aria-hidden="true" />
              <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: Concentração, crítico, Fadiga" />
            </span>
          </label>
          {query && <button className="text-button" type="button" onClick={() => {
            setQuery('')
            search.current?.focus()
          }}>Limpar busca</button>}
        </div>
        <p className="guide-results" role="status">
          {searching && (count === 0 ? 'Nenhuma regra encontrada.' : `${count} ${count === 1 ? 'tópico encontrado' : 'tópicos encontrados'}`)}
        </p>
        {results.map(({ id, title, topics }) => <section key={id} id={`guia-${id}`} className="sheet-section guide-category">
          <h2>{title}</h2>
          {topics.map(({ id, title, text }) => <details className="reference guide-topic" key={`${id}-${searching}`} open={searching}>
            <summary>{title}</summary>
            <div className="guide-text">{text.map((paragraph) => <p key={paragraph}>
              {distanceText(paragraph, false).split(termsPattern).map((part, index) => index % 2 === 1 ? <strong key={index}>{part}</strong> : part)}
            </p>)}</div>
          </details>)}
        </section>)}
      </div>
    </div>
  </main>
}
