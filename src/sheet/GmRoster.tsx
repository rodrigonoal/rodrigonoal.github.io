import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Circle, CircleCheck } from 'lucide-react'
import { HelperText } from './HelperText'
import { useT } from './language'

export function GmActedButton({ acted, onToggle }: { acted: boolean; onToggle: () => void }) {
  const t = useT()
  const label = t('Ação realizada', 'Action taken')
  const Symbol = acted ? CircleCheck : Circle
  return <HelperText text={label}>
    <button className="gm-button gm-action-flag" type="button" aria-label={label} aria-pressed={acted}
      onClick={onToggle}><Symbol size={15} aria-hidden="true" /></button>
  </HelperText>
}

export function GmRoster<Entry extends { id: number; group?: string }>({ items, selected, placed, render }: {
  items: Entry[]; selected?: number; placed: (item: Entry) => boolean; render: (item: Entry) => ReactNode
}) {
  const t = useT()
  const [filter, setFilter] = useState<'all' | 'placed' | 'reserve'>('all')
  const list = useRef<HTMLDivElement>(null)
  const hasPlaced = items.some(placed)
  const hasReserve = items.some((item) => !placed(item))
  const showFilter = hasPlaced && hasReserve
  const groups = new Map<string, Entry[]>()
  for (const item of items) {
    if (showFilter && filter !== 'all' && item.id !== selected && placed(item) !== (filter === 'placed')) continue
    const name = item.group ?? ''
    const members = groups.get(name)
    if (members) members.push(item)
    else groups.set(name, [item])
  }
  const hasGroups = [...groups.keys()].some(Boolean)

  useLayoutEffect(() => {
    if (selected === undefined) return
    const card = list.current?.querySelector(`article[data-roster-id="${selected}"]`)
    const group = card?.closest('details')
    if (group) group.open = true
  }, [selected])

  return <>
    {showFilter && <div className="gm-roster-scope">
      <label className="field"><span className="sr-only">{t('Filtrar participantes', 'Filter participants')}</span>
        <select value={filter} onChange={(event) => setFilter(event.currentTarget.value as typeof filter)}>
          <option value="all">{t('Todos', 'All')}</option>
          <option value="placed">{t('No mapa', 'On the map')}</option>
          <option value="reserve">{t('Fora do mapa', 'Off the map')}</option>
        </select>
      </label>
    </div>}
    <div className="gm-participant-list" ref={list}>
      {[...groups].map(([name, members]) => hasGroups
        ? <details className="gm-roster-group" key={name} open>
          <summary>{name || t('Sem grupo', 'Ungrouped')}</summary><div>{members.map(render)}</div>
        </details>
        : members.map(render))}
    </div>
  </>
}
