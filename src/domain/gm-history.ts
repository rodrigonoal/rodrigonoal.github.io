import { patchGmEncounter, patchGmSession } from './gm-table'
import type { GmTable } from './gm-table'

export type GmHistoryEntry = { scope: string; label: string; undo: EditTable; redo: EditTable }
type EditTable = (table: GmTable) => GmTable

function changedFields<T extends object>(current: T, before: T, after: T, skip: (keyof T)[] = []): T {
  const keys = new Set<keyof T>([...Object.keys(before), ...Object.keys(after)] as (keyof T)[])
  const next = { ...current }
  for (const key of keys) {
    if (skip.includes(key) || before[key] === after[key]) continue
    if (Object.hasOwn(after, key)) next[key] = after[key]
    else delete next[key]
  }
  return next
}

function changedRows<T extends { id: number }>(current: T[], before: T[], after: T[]): T[] {
  if (before === after) return current
  const oldRows = new Map(before.map((item) => [item.id, item]))
  const newRows = new Map(after.map((item) => [item.id, item]))
  const currentRows = new Map(current.map((item) => [item.id, item]))
  const remaining = current.filter(({ id }) => !newRows.has(id) && !oldRows.has(id))
  return [...after.flatMap((next) => {
    const old = oldRows.get(next.id)
    const live = currentRows.get(next.id)
    if (!old) return [next]
    if (!live) return []
    return [old === next ? live : changedFields(live, old, next)]
  }), ...remaining]
}

function replay(scope: string, before: GmTable, after: GmTable): EditTable {
  if (scope === 'global') return (current) => ({ ...current,
    heroes: changedRows(current.heroes, before.heroes, after.heroes),
    clocks: changedRows(current.clocks, before.clocks, after.clocks),
  })

  const [sessionId, encounterId] = scope.split(':').map(Number)
  const priorSession = before.sessions.find(({ id }) => id === sessionId)
  const nextSession = after.sessions.find(({ id }) => id === sessionId)
  if (!priorSession || !nextSession) return (current) => current

  if (encounterId) {
    const prior = priorSession.encounters.find(({ id }) => id === encounterId)
    const next = nextSession.encounters.find(({ id }) => id === encounterId)
    if (!prior || !next) return (current) => current
    return (current) => {
      const table = patchGmEncounter(current, sessionId, encounterId, (live) => changedFields(live, prior, next, ['notes']))
      if (before.heroes === after.heroes || table === current) return table
      return { ...table, heroes: table.heroes.map((live) => {
        const old = before.heroes.find(({ id }) => id === live.id)
        const changed = after.heroes.find(({ id }) => id === live.id)
        return old && changed && old !== changed ? changedFields(live, old, changed) : live
      }) }
    }
  }

  return (current) => patchGmSession(current, sessionId, (live) => {
    const encounters = changedRows(live.encounters, priorSession.encounters, nextSession.encounters)
    if (!encounters.length) return live
    const activeEncounter = encounters.some(({ id }) => id === live.activeEncounter) ? live.activeEncounter : encounters[0].id
    return { ...changedFields(live, priorSession, nextSession, ['notes', 'nextEncounterId', 'encounters', 'activeEncounter']), encounters, activeEncounter }
  })
}

export function gmHistoryEntry(scope: string, label: string, before: GmTable, after: GmTable): GmHistoryEntry {
  return { scope, label, undo: replay(scope, after, before), redo: replay(scope, before, after) }
}
