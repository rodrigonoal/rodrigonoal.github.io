import { initialDecisions } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { decodeDraftChoices } from '../domain/decisions-codec'

const key = 'vagabond-character-draft'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
export type DraftIssue = 'unreadable' | 'version' | 'unavailable'

export function loadDraft(): { state: Decisions; issue?: DraftIssue } {
  let contents: string | null
  try { contents = localStorage.getItem(key) } catch {
    return { state: initialDecisions, issue: 'unavailable' }
  }
  if (contents === null) return { state: initialDecisions }
  try {
    const stored: unknown = JSON.parse(contents)
    if (record(stored)) {
      if (stored.version !== 1 && stored.version !== 2) return { state: initialDecisions, issue: 'version' }
      const state = decodeDraftChoices(stored.choices, stored.version)
      if (state) return { state }
    }
  } catch { /* An unreadable draft must not prevent use of the builder. */ }
  return { state: initialDecisions, issue: 'unreadable' }
}

export function readDraft(): Decisions {
  return loadDraft().state
}

export function writeDraft(choices: Decisions) {
  try {
    if (choices === initialDecisions) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
    return true
  } catch {
    return false
  }
}
