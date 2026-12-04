// @vitest-environment jsdom

import { afterEach, expect, it } from 'vitest'
import { initialDecisions } from '../src/domain/choices'
import { readDraft, writeDraft } from '../src/sheet/draft'
import { buyer } from './fixtures/purchases'

const key = 'vagabond-character-draft'
const play = {
  hp: 2, fatigue: 1, conditions: ['prone'] as ['prone'], breatherUsed: true, secondWindUsed: true, manaPotionUsed: true,
  rounds: 11, breath: 4, effects: [{ id: 'burning', source: 'Combustão', duration: { kind: 'countdown', sides: 4 }, damage: 'countdown' }] as const,
  supplies: { rations: { received: 2, usedReceived: 1, usedStarting: 0 } },
}
const progress = { method: 'epic' as const, xp: 8, milestones: 1 }

afterEach(() => localStorage.clear())

it('abre rascunhos anteriores com as escolhas intactas e salva o estado de sessão no mesmo registro', () => {
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: buyer }))
  expect(readDraft()).toEqual(buyer)
  expect(writeDraft({ ...readDraft(), play: { ...play, effects: [...play.effects] }, progress })).toBe(true)
  expect(readDraft()).toEqual({ ...buyer, play, progress })
  expect(writeDraft(initialDecisions)).toBe(true)
  expect(localStorage.getItem(key)).toBeNull()
})

it('descarta somente o bloco inválido ao recuperar uma sessão ou progressão corrompida', () => {
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: { ...buyer, play: { ...play, fatigue: 6 }, progress } }))
  expect(readDraft()).toEqual({ ...buyer, progress })
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: { ...buyer, play, progress: { ...progress, xp: -1 } } }))
  expect(readDraft()).toEqual({ ...buyer, play })
})
