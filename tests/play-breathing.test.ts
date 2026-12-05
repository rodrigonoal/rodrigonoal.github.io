import { describe, expect, it } from 'vitest'
import { advanceBreath, breathing } from '../src/domain/breathing'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { roundsPer } from '../src/domain/condition-effects'
import type { ConditionEffect, TrackedCondition } from '../src/domain/condition-effects'
import { applyPlayAction, initialPlay, isPlayState, playResources, roundRequirements } from '../src/domain/play'
import type { PlayAction } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

function act(character: Decisions, action: PlayAction) {
  const previous = character.play ?? initialPlay
  const play = applyPlayAction(previous, deriveCharacter(character), action, character.rulings)
  return play === previous ? character : { ...character, play }
}

const current = (character: Decisions) => playResources(character.play ?? initialPlay, deriveCharacter(character))
const time = (character: Decisions, elapsed: number, suffocation?: number) =>
  act(character, { type: 'resolve-round', round: character.play?.rounds ?? 0, elapsed, effects: [], suffocation })
const hold = (character: Decisions) => act(character, { type: 'hold-breath' })
const resume = (character: Decisions) => act(character, { type: 'breathe' })
const swimmer: Decisions = { ...buyer, perks: { initial: { id: 'swimmer' } } }
const developed = advancedPlayClass('vanguard', 3)
const trained: Decisions = {
  ...developed, perks: swimmer.perks,
  progress: { ...developed.progress!, advances: [
    developed.progress!.advances[0], { method: 'quick', choices: { perk: { id: 'swimmer' } } },
  ] },
}
const timed = (id: TrackedCondition, remaining: number): ConditionEffect => ({
  id, source: id, duration: { kind: 'rounds', remaining },
})

describe('Respiração durante a sessão no Alpha 4', () => {
  it('estende o limite com duas concessões de Natação e conserva o tempo ao trocar de forma', () => {
    expect(current(hold(swimmer)).breathing.limit).toBe(6)
    const hero = hold(trained)
    expect(deriveCharacter(hero).countPerk('swimmer')).toBe(2)
    expect(current(hero).breathing.limit).toBe(60)
    const last = time(hero, 59)
    expect(current(last).conditions.has('suffocating')).toBe(false)
    expect(time(last, 2)).toBe(last)
    const exhausted = time(last, 1)
    expect(current(exhausted).conditions.has('suffocating')).toBe(true)
    expect(time(exhausted, 1, 8).play?.fatigue).toBe(1)
    expect(time(exhausted, 1, 8).play?.breath).toBe(60)
    expect(isPlayState(JSON.parse(JSON.stringify(exhausted.play)))).toBe(true)
    const hunter: Decisions = { ...advancedPlayClass('vanguard', 2), heroClass: 'hunter',
      perks: swimmer.perks, trainings: { 0: 'brawl', 1: 'detect' } }
    expect(current(hunter).breathing.limit).toBe(60)
    expect(current({ ...hunter, perks: buyer.perks }).breathing.limit).toBe(6)
    const druid: Decisions = { ...advancedPlayClass('druid', 6), perks: swimmer.perks,
      play: { ...initialPlay, breath: 20, beastForm: { beast: 'frog-toad', duration: 'continual' } } }
    expect(current(druid).breathing.limit).toBe(60)
    const returned = act(druid, { type: 'end-form' })
    expect(returned.play?.breath).toBe(20)
    expect(current(returned).conditions.has('suffocating')).toBe(true)
    expect(current(resume(returned)).conditions.has('suffocating')).toBe(false)
  })

  it('usa Fôlego Longo recuperado com Sempre preparado e retoma a contagem no ponto em que parou', () => {
    const rogue: Decisions = { ...advancedPlayClass('rogue', 1), trainings: { 0: 'brawl', 1: 'survival' } }
    const held = time(hold(rogue), 3)
    const inhale = { type: 'utility-potion', potion: { family: 'longbreath' }, carried: true } as const
    expect(act(held, inhale)).toBe(held)
    const stocked = act(held, { type: 'remember-item', item: { id: 'longbreath' } })
    const inhaled = act(stocked, inhale)
    expect(inhaled.play).toMatchObject({ luck: 3, breath: 3, utilityPotions: { longbreath: roundsPer.hour } })
    expect(deriveCharacter(inhaled).gear.lines.find(({ key }) => key === 'longbreath')).toMatchObject({
      quantity: 0, spent: 1, sources: [{ name: 'Lembrado com Sempre preparado', quantity: 1 }],
    })
    expect(act(inhaled, inhale)).toBe(inhaled)
    expect(time(inhaled, 364)).toBe(inhaled)
    const expired = time(inhaled, 360)
    expect(expired.play?.breath).toBe(3)
    expect(current(expired).breathing).toMatchObject({ protectedNow: false, safeElapsed: 3 })
    const last = time(expired, 3)
    expect(current(last).conditions.has('suffocating')).toBe(true)
    expect(time(last, 1)).toBe(last)
    expect(time(last, 1, 4).play?.fatigue).toBe(1)
    expect(resume(last).play?.breath).toBeUndefined()
    const exposed = time(hold(rogue), 6)
    const relieved = act(exposed, { ...inhale, carried: false })
    expect(current(relieved).conditions.has('suffocating')).toBe(false)
    expect(current(time(relieved, 360)).conditions.has('suffocating')).toBe(true)
  })

  it('resolve os limites quando Liberdade acaba antes de Paralisado e Fôlego Longo volta a proteger', () => {
    const hero: Decisions = { ...buyer, play: {
      ...initialPlay, breath: 2, effects: [timed('paralyzed', 7)], utilityPotions: { longbreath: 9, freedom: 2 },
    } }
    expect(current(hero).breathing).toMatchObject({ protectedNow: true, safeElapsed: 6 })
    expect(time(hero, 7)).toBe(hero)
    const vulnerable = time(hero, 6)
    expect(vulnerable.play?.breath).toBe(6)
    expect(current(vulnerable).conditions).toEqual(new Set(['paralyzed', 'incapacitated', 'vulnerable', 'suffocating']))
    expect(roundRequirements(vulnerable.play!, current(vulnerable)).maxElapsed).toBe(1)
    expect(time(vulnerable, 1)).toBe(vulnerable)
    const freeAgain = time(vulnerable, 1, 4)
    expect(freeAgain.play).toMatchObject({ fatigue: 1, breath: 7 })
    expect(freeAgain.play?.effects).toBeUndefined()
    expect(current(freeAgain).conditions.size).toBe(0)
    expect(current(freeAgain).breathing).toMatchObject({ protectedNow: true, safeElapsed: 2 })
    expect(time(freeAgain, 2).play?.breath).toBe(7)
    expect(current(time(freeAgain, 2)).conditions.has('suffocating')).toBe(true)
  })

  it('conclui uma Pausa que cabe no fôlego e exige registros por rodada quando o tempo exige Fadiga', () => {
    const hero = hold(trained)
    const breather = { type: 'breather', food: false } as const
    const paused = act(hero, breather)
    expect(paused.play?.breath).toBe(60)
    expect(current(paused).conditions.has('suffocating')).toBe(true)
    expect(act(paused, breather)).toBe(paused)
    expect(act(paused, { type: 'rest' })).toBe(paused)
    expect(act(paused, { type: 'next-shift', activity: 'study' })).toBe(paused)
    const protectedHero = act(hold(buyer), { type: 'utility-potion', potion: { family: 'longbreath' } })
    const protectedPause = act(protectedHero, breather)
    expect(protectedPause.play).toMatchObject({ breath: 0, utilityPotions: { longbreath: 300 } })
    expect(act(protectedPause, { type: 'next-shift' })).toBe(protectedPause)
    expect(act(resume(protectedPause), { type: 'rest' }).play?.utilityPotions).toBeUndefined()
  })

  it('aplica Respiração Limpa e Fôlego Longo em Mistura e exporta duração e limite', () => {
    let caster: Decisions = { ...advancedPlayClass('alchemist', 6), perks: swimmer.perks,
      play: { ...initialPlay, breath: 0, studyDice: [1, 0, 0, 0] } }
    for (const id of ['clearbreath', 'longbreath']) caster = act(caster, { type: 'receive-supply', id, quantity: 1 })
    caster = act(caster, { type: 'make-mixture', first: 'clearbreath', second: 'longbreath' })
    const used = act(caster, { type: 'use-mixture', id: 0, self: [undefined, undefined] })
    expect(used.play?.utilityPotions).toMatchObject({ clearbreath: 360, longbreath: 360 })
    expect(current(used).saves).toEqual(deriveCharacter(used).saves)
    const exported = JSON.parse(serializeSheet(used, true))
    expect(exported.recursos).toMatchObject({ rodadasSemRespirar: 0, limiteSemArEmRodadas: 6, pocoesAtivas: [
      { id: 'clearbreath', rodadasRestantes: 360, efeito: 'Favor on Saves against foul smells and gases' },
      { id: 'longbreath', rodadasRestantes: 360, efeito: 'Time without air is paused' },
    ] })
    expect(serializeMarkdown(used, true)).toContain('**Rounds without air** · 0 / 6')
    expect(isPlayState({ ...initialPlay, breath: 721 })).toBe(false)
    expect(isPlayState({ ...initialPlay, utilityPotions: { longbreath: 361 } })).toBe(false)
  })

  it('confere 8.000 combinações com um contador independente de cada rodada', () => {
    for (let index = 0; index < 8000; index++) {
      const limit = index % 2 === 0 ? 6 : 60
      const breath = (index * 27) % 61
      const longbreath = (index * 71) % 361
      const freedom = (index * 23) % 361
      const paralyzed = index % 11 === 0 ? Infinity : (index * 177) % 431
      const incapacitated = index % 7 === 0 ? Infinity : (index * 35) % 331
      const conditions: TrackedCondition[] = []
      const effects: ConditionEffect[] = []
      for (const [id, remaining] of [['paralyzed', paralyzed], ['unconscious', incapacitated]] as const) {
        if (remaining === Infinity) conditions.push(id)
        else if (remaining) effects.push(timed(id, remaining))
      }
      const report = breathing({ conditions, effects }, breath, limit, longbreath, freedom, [])
      let elapsed = 0
      let spent = breath
      while (elapsed <= 420) {
        const protectedNow = elapsed < longbreath && elapsed >= incapacitated && !(elapsed < paralyzed && elapsed >= freedom)
        if (!elapsed) expect(report.protectedNow).toBe(protectedNow)
        if (!protectedNow && spent >= limit) break
        if (!protectedNow) spent++
        elapsed++
      }
      expect(report.untilSuffocation).toBe(elapsed)
      expect(advanceBreath(breath, elapsed, report.covered)).toBe(spent)
    }
  })
})
