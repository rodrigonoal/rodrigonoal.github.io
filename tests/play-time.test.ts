import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { roundsPer } from '../src/domain/condition-effects'
import { applyCharacterPlay as act, applyPlayAction, downtimeBlock, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { finishResearch } from '../src/domain/research'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const breather = { type: 'breather', food: true, carriedRation: true } as const
const rest = { type: 'rest', carriedRation: true } as const
const travel = { type: 'next-shift', activity: 'travel' } as const
const study = { type: 'next-shift', activity: 'study' } as const
const nextDay = { type: 'next-day' } as const
const burning: PlayState['effects'] = [{ id: 'burning', source: 'Tocha', damage: 'countdown', duration: { kind: 'countdown', sides: 4 } }]
const wait = (round: number, elapsed: number): Extract<PlayAction, { type: 'resolve-round' }> =>
  ({ type: 'resolve-round', round, elapsed, effects: [] })

describe('Passagem do tempo e recuperação com pendências da rodada', () => {
  const wizard = advancedPlayClass('wizard', 4)
  const cleric = advancedPlayClass('luminary', 6)
  const pugilist = advancedPlayClass('pugilist', 4)
  const challenged: [string, Decisions, Partial<PlayState>][] = [
    ['Em Chamas com dado regressivo', buyer, { effects: burning }],
    ['Em Chamas com dano informado', buyer, { conditions: ['burning'] }],
    ['Regeneração', buyer, { regenerations: [4, 8] }],
    ['Poder avassalador', advancedPlayClass('sorcerer', 10), { sorcery: { spentHp: 1, powers: [4], burst: 0 } }],
    ['Coragem', pugilist, { hp: 0, moxie: { cause: 'damage', sides: 4 } }],
    ['Proteção', wizard, { focuses: ['ward'], wards: { next: 2, entries: [{ id: 1, count: 1, self: true, unwilling: false, focus: 'ward' }] } }],
    ['Reanimação em Concentração', cleric, { focuses: ['life'], healing: { revived: { hp: 1, fatigue: 1, pending: true } } }],
    ['Sufocando', buyer, { breath: 6 }],
  ]

  it.each(challenged)('protege o registro de %s antes de gastar ração, levar Fadiga ou avançar Estudo', (_name, hero, effect) => {
    const state: Decisions = { ...hero, play: {
      ...initialPlay, hp: 1, mana: hero.play?.mana, travelShifts: 2, studyDice: [1, 0, 0, 0],
      supplies: { rations: { received: 2, usedReceived: 0, usedStarting: 0 } }, ...effect,
    } }
    const sheet = deriveCharacter(state)
    const current = playResources(state.play!, sheet)
    expect(downtimeBlock(state.play!, current, roundsPer.scene)).toMatch(/^(round|air)$/)
    for (const action of [breather, rest, travel, study, wait(0, roundsPer.shift)]) {
      expect(act(state, action)).toBe(state)
    }
    const marked = act(state, nextDay)
    expect(marked.play?.effects).toEqual(state.play?.effects)
    expect(marked.play?.wards).toEqual(state.play?.wards)
    expect(marked.play?.healing).toEqual(state.play?.healing)
    expect(marked.play?.rounds).toBeUndefined()
    expect(isPlayState(JSON.parse(JSON.stringify(state.play)))).toBe(true)
  })

  it('conclui uma pesquisa apenas depois de resolver a rodada e conserva a revisão e os dados de Estudo', () => {
    const threatened: Decisions = { ...wizard, play: { ...initialPlay, hp: 7, effects: burning, studyDice: [1, 0, 0, 2] } }
    const change = { method: 'study', selection: { location: { kind: 'spell', slot: 'class-2' }, replacement: 'mend' } } as const
    expect(finishResearch(threatened, change)).toBe(threatened)
    const resolved = act(threatened, { ...wait(0, 1), effects: [{ key: 'burning/tocha', roll: 1 }] })
    expect(resolved.play).toMatchObject({ hp: 6, rounds: 1 })
    const done = finishResearch(resolved, change)
    expect(done.spells['class-2']).toBe('mend')
    expect(done.play).toMatchObject({ rounds: 2161, studyDice: [0, 0, 2, 2] })
    expect(done.progress?.revisions).toHaveLength(1)
  })

  it('envelhece efeitos temporários de forma equivalente ao cruzar uma Jornada por Pausa ou por tempo registrado', () => {
    const barbarian = advancedPlayClass('barbarian', 4)
    const setup: Decisions = { ...barbarian, play: {
      ...initialPlay, hp: 4, rounds: 2100, breatherUsed: true, secondWindUsed: true, medicUsed: true,
      fatigue: 1, studyDice: [2, 1, 0, 0], rage: { remaining: 6, exerted: true },
      utilityPotions: { speed: [{ rank: 1, remaining: 61 }] }, resistanceEffects: { fire: 60 },
      effects: [{ id: 'invisible', source: 'Relíquia', duration: { kind: 'rounds', remaining: 40 } }],
    } }
    const pause = act(setup, { type: 'breather', food: false })
    const elapsed = act(setup, wait(2100, 60))
    for (const result of [pause, elapsed]) {
      expect(result.play).toMatchObject({ rounds: 2160, breatherUsed: false, fatigue: 1, studyDice: [1, 0, 0, 0],
        utilityPotions: { speed: [{ rank: 1, remaining: 1 }] } })
      expect(result.play?.rage).toBeUndefined()
      expect(result.play?.effects).toBeUndefined()
      expect(result.play?.medicUsed).toBeUndefined()
      expect(result.play?.secondWindUsed).toBeUndefined()
      expect(result.play?.resistanceEffects).toBeUndefined()
      expect(act(result, wait(2100, 1))).toBe(result)
    }
  })

  it('fecha uma recarga de Reviver mesmo com o personagem morto e reabre o relógio no JSON', () => {
    const ready = { ...cleric, play: { ...initialPlay, hp: 1, rounds: 130 } }
    const revived = act(ready, { type: 'damage', amount: 1 })
    expect(revived.play).toMatchObject({ hp: 1, revivifyRounds: 8640 })
    const down = act(revived, { type: 'damage', amount: 1 })
    const marked = act(down, nextDay)
    expect(marked.play).toMatchObject({ hp: 0, rounds: 130, dayStartedAt: 130, revivifyRounds: 8640 })
    expect(JSON.parse(serializeSheet(marked)).recursos).toMatchObject({
      recargaDeReviver: { rodadasRestantes: 8640 }, rodadasRegistradas: 130,
    })
    expect(serializeMarkdown(marked, true)).toContain('**Time recorded** · 21 minutes + 4 rounds')
    expect(serializeMarkdown(marked, true)).toContain('Revivify cooldown · 1 Day')
    let restored = marked
    for (const rounds of [6480, 4320, 2160, undefined]) {
      const saved = JSON.parse(JSON.stringify(restored)) as Decisions
      expect(isPlayState(saved.play)).toBe(true)
      restored = act(saved, { type: 'next-shift' })
      expect(restored.play?.revivifyRounds).toBe(rounds)
      expect(restored.play?.hp).toBe(0)
    }
    expect(restored.play?.revivifyUsed).toBeUndefined()
    expect(isPlayState({ ...initialPlay, rounds: 3, dayStartedAt: 4 })).toBe(false)
    expect(isPlayState({ ...initialPlay, revivifyRounds: 1 })).toBe(false)
  })

  it('confere 8.192 avanços partidos e inteiros contra limites independentes de Jornada e dia', () => {
    const sheet = deriveCharacter(buyer)
    for (let encounter = 0; encounter < 1024; encounter++) {
      const dayStartedAt = 3 + encounter % 9
      const from = dayStartedAt + 1990 + encounter
      let state: PlayState = { ...initialPlay, rounds: from, dayStartedAt, staminaUsed: true, breatherUsed: true,
        studyDice: [1, 2, 3, 4], revivifyUsed: true, revivifyRounds: 8640 }
      let elapsed = 0
      for (let step = 0; step < 8; step++) {
        const increment = [1, 6, 60, 360, 2160, 1, 8640, 6][(step + encounter) % 8]
        const command: PlayAction = wait(from + elapsed, increment)
        state = JSON.parse(JSON.stringify(applyPlayAction(state, sheet, command)))
        elapsed += increment
        let crossed = 0
        for (let boundary = dayStartedAt + 2160; boundary <= from + elapsed; boundary += 2160) {
          if (boundary > from) crossed++
        }
        const remainingDice = [1, 2, 3, 4].slice(crossed)
        expect(state.rounds).toBe(from + elapsed)
        expect(isPlayState(state)).toBe(true)
        expect(state.breatherUsed).toBe(crossed === 0)
        expect(state.studyDice).toEqual(remainingDice.length ? [...remainingDice, ...[0, 0, 0, 0].slice(remainingDice.length)] : undefined)
        expect(!!state.staminaUsed).toBe(from + elapsed < dayStartedAt + 8640)
        expect(state.revivifyRounds).toBe(elapsed < 8640 ? 8640 - elapsed : undefined)
      }
    }
  })
})
