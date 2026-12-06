import { useEffect, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { Bookmark, Dices, PawPrint } from 'lucide-react'
import { GmBestiaryLibrary } from './GmBestiaryLibrary'
import { GmGuideLibrary } from './GmGuideLibrary'
import { GmTableLibrary } from './GmTableLibrary'
import { LibraryHeader } from './LibraryHeader'
import { useT } from './language'
import { gmLibraryHref, gmLibraryPages, gmLibraryRoute } from './reference-routes'
import type { GmLibraryPage } from './reference-routes'
import './gm.css'
import './gm-library.css'

const tabs = [
  { id: 'bestiary' as const, icon: PawPrint, label: ['Bestiário', 'Bestiary'] as const },
  { id: 'tables' as const, icon: Dices, label: ['Tabelas', 'Tables'] as const },
]

export default function GmLibrary({ route }: { route: ReturnType<typeof gmLibraryRoute> }) {
  const t = useT()
  const category = route?.category
  const entry = route?.entry
  const [visited, setVisited] = useState<GmLibraryPage[]>(() => category ? [category] : [])
  const lastCategory = useRef<GmLibraryPage | undefined>(category)
  const positions = useRef<Partial<Record<GmLibraryPage, number>>>({})
  const lastRoute = useRef(route)

  useEffect(() => {
    lastRoute.current = category ? { category, entry } : undefined
  }, [category, entry])

  useEffect(() => {
    if (!category) { lastCategory.current = undefined; return }
    setVisited((items) => items.includes(category) ? items : [...items, category])
    const root = document.getElementById(gmLibraryPages[category])
    const frame = requestAnimationFrame(() => {
      if (lastCategory.current !== category) window.scrollTo(0, positions.current[category] ?? 0)
      if (!lastRoute.current?.entry) root?.focus({ preventScroll: true })
      lastCategory.current = category
    })
    const record = () => { positions.current[category] = window.scrollY }
    window.addEventListener('scroll', record, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', record) }
  }, [category])

  const close = () => {
    if (category !== 'bestiary' && category !== 'tables') return
    if (window.history.state?.gmLibraryEntry === window.location.hash) window.history.back()
    else window.location.replace(gmLibraryHref(category))
  }
  const reference = category === 'bestiary' || category === 'tables'

  return <>
    {(visited.includes('guide') || category === 'guide') && <GmGuideLibrary active={category === 'guide'} entry={category === 'guide' ? entry : undefined} />}
    {(reference || visited.some((item) => item !== 'guide')) && <main className="library-page reference-page gm-library-reference"
      id={category === 'tables' ? gmLibraryPages.tables : gmLibraryPages.bestiary} tabIndex={-1} hidden={!reference}>
      <LibraryHeader title={t('Referência do Mestre', 'GM Reference')} icon={<Bookmark size={23} />} />
      <nav className="reference-nav" aria-label={t('Catálogos do mestre', 'GM catalogs')}>
        {tabs.map(({ id, icon: Icon, label }) => <Button key={id} href={gmLibraryHref(id)} variant={category === id ? 'contained' : 'text'}
          aria-current={category === id ? 'page' : undefined} startIcon={<Icon size={16} aria-hidden="true" />}>{t(label[0], label[1])}</Button>)}
      </nav>
      {(category === 'bestiary' || visited.includes('bestiary')) && <GmBestiaryLibrary active={category === 'bestiary'} entry={category === 'bestiary' ? entry : undefined} close={close} />}
      {(category === 'tables' || visited.includes('tables')) && <GmTableLibrary active={category === 'tables'} entry={category === 'tables' ? entry : undefined} close={close} />}
    </main>}
  </>
}
