import { useEffect, useRef, useState } from 'react'
import { BookOpen, List, Search, X } from 'lucide-react'
import { gmGuideSections } from '../catalog/gm-guide-content'
import type { GmGuideTopic } from '../catalog/gm-guide-content'
import { gmRandomTableById } from '../catalog/gm-random-tables'
import { gmRuleTables } from '../catalog/gm-rule-tables'
import { titleCase } from '../catalog/editorial-names'
import { BookPages } from './BookPages'
import { contains, SectionJump } from './controls'
import { HelperText } from './HelperText'
import { useLanguage, useT } from './language'
import { LibraryHeader } from './LibraryHeader'
import { MechanicalText } from './MechanicalText'
import { followGmLibraryEntry, gmLibraryHref, gmLibraryPages } from './reference-routes'

const staticTables = new Map(gmRuleTables.filter((table) => !table.dice).map((table) => [table.id, table]))
const headings = new Map(gmGuideSections.flatMap((section) => section.topics.map((topic) => [topic.id,
  `${section.title.join(' ')} ${topic.title.join(' ')} ${topic.paragraphs.flat().join(' ')} ${topic.tables?.flatMap((id) => gmRandomTableById.get(id)?.title ?? []).join(' ') ?? ''}`,
])))

function Topic({ topic, open }: { topic: GmGuideTopic; open: boolean }) {
  const index = useLanguage() === 'en' ? 1 : 0
  const t = useT()
  const external = topic.related ?? []
  const linked = (topic.tables ?? []).flatMap((id) => gmRandomTableById.get(id) ?? [])
  const staticContent = (topic.tables ?? []).flatMap((id) => staticTables.get(id) ?? [])
  return <details className="reference guide-topic" id={`${gmLibraryPages.guide}/${topic.id}`} open={open}>
    <summary>{titleCase(topic.title[index])}</summary>
    <div className="guide-text">
      {topic.paragraphs.map((paragraph, line) => <p key={line}><MechanicalText text={paragraph[index]} /></p>)}
      {staticContent.map((table) => <table className="rule-table" key={table.id}>
        <caption>{table.title[index]}</caption>
        <thead><tr><th scope="col">{t('Consulta', 'Reference')}</th></tr></thead>
        <tbody>{table.rows.map((row) => <tr key={row.first}><td><MechanicalText text={row.result[index]} /></td></tr>)}</tbody>
      </table>)}
      {(linked.length > 0 || external.length > 0) && <ul className="gm-library-links">
        {linked.map((table) => <li key={table.id}><a href={gmLibraryHref('tables', table.id)} onClick={followGmLibraryEntry}>{titleCase(table.title[index])} · {table.mode === 'cards'
          ? t('Baralho', 'Deck') : table.dice}</a></li>)}
        {external.map(({ href, label }) => <li key={href}><a href={href}>{label[index]}</a></li>)}
      </ul>}
      <BookPages pages={topic.pages} />
    </div>
  </details>
}

export function GmGuideLibrary({ active, entry }: { active: boolean; entry?: string }) {
  const t = useT()
  const index = useLanguage() === 'en' ? 1 : 0
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const words = query.trim().split(/\s+/).filter(Boolean)
  const sections = gmGuideSections.map((section) => ({ ...section, topics: section.topics.filter((topic) => topic.id === entry ||
    words.every((word) => contains(headings.get(topic.id) ?? '', word))) })).filter(({ topics }) => topics.length > 0)
  const count = sections.reduce((total, section) => total + section.topics.length, 0)
  const searching = words.length > 0
  const label = t('Limpar busca', 'Clear search')

  useEffect(() => {
    if (!active || !entry) return
    const target = document.getElementById(`${gmLibraryPages.guide}/${entry}`)
    if (!target) return
    const frame = requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [active, entry])

  return <main className="library-page guide-page gm-library-guide" id={gmLibraryPages.guide} tabIndex={-1} hidden={!active}>
    <LibraryHeader title={t('Guia do Mestre', 'GM Guide')} icon={<BookOpen size={23} />} />
    <div className="guide-grid">
      {sections.length > 0 && <nav className="guide-index" aria-label={t('Categorias do guia', 'Guide categories')}>
        <p><List size={17} aria-hidden="true" /> {t('Categorias', 'Categories')}</p>
        {sections.map((section) => <a key={section.id} href={gmLibraryHref('guide', section.id)}>{section.title[index]}</a>)}
      </nav>}
      <div className="guide-reading">
        <div className="guide-tools">
          <div className="guide-search" role="search">
            <label className="field"><span>{t('Buscar regras', 'Search rules')}</span>
              <span className="library-search-field"><Search size={17} aria-hidden="true" />
                <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('Ex.: Moral, rendição', 'E.g. morale, surrender')} />
              </span>
            </label>
            {query && <HelperText text={label}><button type="button" className="icon-action guide-clear-search" aria-label={label}
              onClick={() => { setQuery(''); search.current?.focus() }}><X size={18} aria-hidden="true" /></button></HelperText>}
          </div>
          {sections.length > 0 && <SectionJump label={t('Ir para categoria', 'Jump to category')}
            links={sections.map((section) => [gmLibraryHref('guide', section.id).slice(1), section.title[index]])} />}
          <p className="guide-results" role="status">{searching && (count ? t(`${count} tópicos encontrados`, `${count} topics found`)
            : t('Nenhuma regra encontrada.', 'No rules found.'))}</p>
        </div>
        {sections.map((section) => <section key={section.id} className="guide-category" id={`${gmLibraryPages.guide}/${section.id}`}>
          <h2>{section.title[index]}</h2>
          <div className="guide-topics">{section.topics.map((topic) => <Topic key={`${topic.id}-${searching}`} topic={topic} open={searching || entry === topic.id} />)}</div>
        </section>)}
      </div>
    </div>
  </main>
}
