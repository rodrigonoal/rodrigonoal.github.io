import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { countdownSizes, effectKey } from '../src/domain/condition-effects'
import type { ConditionEffect, EffectResult } from '../src/domain/condition-effects'
import { applyPlayAction, initialPlay, isPlayState, playResources, roundRequirements } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'

const caster = {
  ...buyer, heroClass: 'magus', trainings: { 0: 'brawl', 1: 'survival' } as const,
  spells: { 'class-1': 'burn', 'class-2': 'ward' },
  progress: { method: 'quick', xp: 0, milestones: 0, advances: [{ method: 'quick', choices: { stat: 'might' } }] } as const,
}
const sheet = deriveCharacter({
  ...caster, progress: { ...caster.progress, advances: [...caster.progress.advances] },
})
const act = (state: PlayState, action: PlayAction) => applyPlayAction(state, sheet, action)
const add = (state: PlayState, effect: ConditionEffect) => act(state, { type: 'add-effect', effect })
const round = (state: PlayState, effects: EffectResult[] = [], suffocation?: number, elapsed = 1) =>
  act(state, { type: 'resolve-round', round: state.rounds ?? 0, effects, suffocation, elapsed })
const fire: ConditionEffect = { id: 'burning', source: 'Combustão', duration: { kind: 'countdown', sides: 6 }, damage: 'countdown' }
const acid: ConditionEffect = { id: 'burning', source: 'Ácido', damage: 'table' }

describe('Condições por fonte e tempo no Alpha 4', () => {
  it('acumula fontes de Em Chamas, aplica dano por instância e reduz cada dado até terminar', () => {
    expect(sheet.issues).toEqual([])
    const focused = act(initialPlay, { type: 'focus', spell: 'ward' })
    const burning = add(add(focused, fire), acid)
    expect(add(burning, { ...acid, source: '  ACIDO  ' })).toBe(burning)
    expect(roundRequirements(burning, playResources(burning, sheet)).effects.map(({ key }) => key)).toEqual([effectKey(fire), effectKey(acid)])
    const outcomes = [{ key: effectKey(fire), roll: 3 }, { key: effectKey(acid), damage: 3 }]
    expect(round(burning, [outcomes[0], outcomes[0]])).toBe(burning)
    expect(round(burning, [outcomes[0]])).toBe(burning)
    expect(round(burning, [{ ...outcomes[0], roll: 7 }, outcomes[1]])).toBe(burning)
    expect(round(burning, outcomes, undefined, 6)).toBe(burning)
    const scorched = round(burning, outcomes)
    expect(scorched).toMatchObject({ hp: 4, rounds: 1, focuses: ['ward'] })
    expect(act(scorched, { type: 'resolve-round', round: 0, elapsed: 1, effects: outcomes })).toBe(scorched)
    const doused = act(scorched, { type: 'remove-effect', key: effectKey(acid) })
    expect(doused.effects?.map(({ source }) => source)).toEqual(['Combustão'])
    const smaller = round(doused, [{ key: effectKey(fire), roll: 1 }])
    expect(smaller).toMatchObject({ hp: 3, effects: [{ duration: { kind: 'countdown', sides: 4 } }] })
    const ended = round(smaller, [{ key: effectKey(fire), roll: 1 }])
    expect(ended).toMatchObject({ hp: 2, rounds: 3, effects: undefined })
    expect(playResources(ended, sheet).conditions.has('burning')).toBe(false)
  })

  it('aceita ajuste de dano confirmado pela mesa e preserva foco perdido ou Proteção do Enredo', () => {
    const focused = act(initialPlay, { type: 'focus', spell: 'ward' })
    const burning = add(focused, fire)
    const unharmed = round(burning, [{ key: effectKey(fire), roll: 5, damage: 0 }])
    expect(playResources(unharmed, sheet)).toMatchObject({ hp: 10, focuses: [{ id: 'ward' }] })
    expect(round(burning, [{ key: effectKey(fire), roll: 1, damage: 5 }])).toMatchObject({ focuses: undefined, hp: 5 })
    const fallen = round({ ...burning, hp: 1, luck: 3, plotArmor: true }, [{ key: effectKey(fire), roll: 4 }])
    expect(fallen).toMatchObject({ hp: 0, plotArmorPending: true, rounds: 1 })
    expect(act(fallen, { type: 'plot-armor' })).toMatchObject({ hp: 2, luck: 2 })
  })

  it('mantém condições diretas e compostas até expirar ou remover a sua própria fonte', () => {
    const stunned = add(initialPlay, { source: 'Armadilha', id: 'paralyzed', duration: { kind: 'rounds', remaining: 6 } })
    const alsoBlind = add(stunned, { source: 'Luz', id: 'blinded', duration: { kind: 'rounds', remaining: 2 } })
    expect(playResources(alsoBlind, sheet).conditions).toEqual(new Set(['paralyzed', 'blinded', 'incapacitated', 'vulnerable']))
    expect(act(alsoBlind, { type: 'remove-condition', id: 'paralyzed' })).toBe(alsoBlind)
    expect(round(alsoBlind).effects?.map(({ duration }) => duration)).toEqual([
      { kind: 'rounds', remaining: 5 }, { kind: 'rounds', remaining: 1 },
    ])
    const cleared = round(alsoBlind, [], undefined, 6)
    expect(cleared.rounds).toBe(6)
    expect(playResources(cleared, sheet).conditions).toEqual(new Set())
  })

  it('registra a descrição de Enjoado e permite a Curandeiro remover duas fontes da condição', () => {
    const poison: ConditionEffect = { id: 'sickened', source: 'Soro da verdade',
      duration: { kind: 'countdown', sides: 8 }, detail: 'Não pode mentir deliberadamente.' }
    const gas: ConditionEffect = { ...poison, source: 'Gás', damage: 'countdown', duration: { kind: 'countdown', sides: 4 } }
    const sick = add(add(initialPlay, poison), gas)
    const renewed = round(sick, [{ key: effectKey(poison), roll: 8 }, { key: effectKey(gas), roll: 1 }])
    expect(renewed).toMatchObject({ hp: 9, effects: [poison] })
    const next = add(renewed, gas)
    const cured = act(next, { type: 'medic', healing: 1, remove: 'sickened' })
    expect(cured).toMatchObject({ hp: 10, effects: [], medicUsed: true })
    expect(playResources(cured, sheet).conditions.has('sickened')).toBe(false)
  })

  it('começa a sufocar após seis rodadas e usa o resultado do d8 para mudar Fadiga', () => {
    let breath = act(initialPlay, { type: 'hold-breath' })
    expect(round(breath, [], undefined, 7)).toBe(breath)
    expect(round(breath, [], undefined, 6)).toMatchObject({ breath: 6, rounds: 6, fatigue: 0 })
    for (let turn = 1; turn <= 6; turn++) {
      expect(playResources(breath, sheet).conditions.has('suffocating')).toBe(false)
      breath = round(breath)
      expect(breath).toMatchObject({ rounds: turn, breath: turn, fatigue: 0 })
    }
    expect(playResources(breath, sheet).conditions.has('suffocating')).toBe(true)
    expect(round(breath)).toBe(breath)
    expect(round(breath, [], 9)).toBe(breath)
    expect(round(breath, [], 4)).toMatchObject({ fatigue: 0, rounds: 7 })
    expect(round(breath, [], 5)).toMatchObject({ fatigue: 1, rounds: 7 })
    const fatal = round({ ...breath, fatigue: 4, focus: 'ward' }, [], 8)
    expect(fatal).toMatchObject({ fatigue: 5, hp: 0, focus: undefined })
    const after = act(breath, { type: 'breathe' })
    expect(after).toMatchObject({ breath: undefined, rounds: 6 })
    expect(round(after, [], 8)).toBe(after)
    expect(playResources(after, sheet).conditions.has('suffocating')).toBe(false)
  })

  it('mantém Em Chamas de rascunhos antigos e exporta fonte, duração e respiração', () => {
    const legacy = { ...initialPlay, conditions: ['burning'] } satisfies PlayState
    const dealt = round(legacy, [{ key: 'burning/', damage: 2 }])
    expect(dealt).toMatchObject({ hp: 8, conditions: ['burning'], rounds: 1 })
    const tracked = add(act(dealt, { type: 'hold-breath' }), fire)
    const decisions = { ...caster, progress: { ...caster.progress, advances: [...caster.progress.advances] }, play: tracked }
    const exported = JSON.parse(serializeSheet(decisions))
    expect(exported.recursos).toMatchObject({
      rodadasRegistradas: 1, rodadasSemRespirar: 0,
      fontesDeCondicao: [{ id: 'burning', fonte: 'Combustão', duracao: { kind: 'countdown', sides: 6 } }],
    })
    expect(serializeMarkdown(decisions)).toContain('Combustão · Cd6 · Dano do dado regressivo')
    expect(serializeMarkdown(decisions)).toContain('**Rodadas sem respirar** · 0')
  })

  it('mantém a contagem com 1.800 sequências completas de dados regressivos e fontes sobrepostas', () => {
    const sources: ConditionEffect[] = countdownSizes.map((sides) => ({
      id: 'blinded', source: `Luz ${sides}`, duration: { kind: 'countdown', sides },
    }))
    let seed = 124821
    for (let encounter = 0; encounter < 1800; encounter++) {
      let state = sources.reduce(add, initialPlay)
      let remaining = [1, 2, 3, 4, 5]
      for (let turn = 0; turn < 13; turn++) {
        const check = roundRequirements(state, playResources(state, sheet))
        const answers = check.effects.map((effect) => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          const roll = turn >= 8 || seed % 4 === 1 ? 1 : 2
          if (roll === 1) remaining[sources.findIndex((source) => source.source === effect.source)]--
          return { key: effect.key, roll }
        })
        state = JSON.parse(JSON.stringify(round(state, answers)))
        const expected = remaining.flatMap((count) => count > 0 ? [count * 2 + 2] : [])
        if (!isPlayState(state) || JSON.stringify(state.effects?.map(({ duration }) => duration?.kind === 'countdown' ? duration.sides : null) ?? [])
          !== JSON.stringify(expected) || state.rounds !== turn + 1) throw Error(`Rodada ${turn + 1} da sequência ${encounter + 1}`)
      }
      if (state.effects) throw Error(`Condições restantes na sequência ${encounter + 1}`)
    }
  })
})
