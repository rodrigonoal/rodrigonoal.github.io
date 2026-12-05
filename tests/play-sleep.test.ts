import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { effectKey, isConditionEffect } from '../src/domain/condition-effects'
import type { ConditionEffect, UnconsciousCause } from '../src/domain/condition-effects'
import { applyCharacterPlay, applyPlayAction, initialPlay, isPlayState, playResources, spellCastPreview } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import type { SpellCast } from '../src/domain/spell-casting'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const wizard = advancedPlayClass('wizard', 6)
const sheet = deriveCharacter(wizard)
const act = (state: PlayState, action: PlayAction) => applyPlayAction(state, sheet, action)
const add = (effect: ConditionEffect): PlayAction => ({ type: 'add-effect', effect })
const unconscious = (unconsciousCause: UnconsciousCause, source = unconsciousCause, rounds?: number): ConditionEffect =>
  ({ id: 'unconscious', source, unconsciousCause, ...(rounds && { duration: { kind: 'rounds', remaining: rounds } }) })
const sleepSpell = unconscious('sleep-spell', 'Sono do círculo')
const damage = { type: 'damage', amount: 1 } as const
const round = { type: 'resolve-round', round: 0, elapsed: 1, effects: [] } as const
const sleep = { type: 'cast-spell', spell: 'sleep', delivery: 'touch', mode: 'effect', outcome: 'passed' } as const satisfies SpellCast

describe('Sono e Inconsciente do Alpha 4', () => {
  it('mantém independentes as fontes ao acordar com dano, sacudida, sais ou Descanso', () => {
    const natural = unconscious('natural-sleep')
    const poison = unconscious('until-damaged', 'Mordida do homúnculo')
    const unspecified = { id: 'unconscious', source: 'Desmaio da mesa' } as const
    const start: PlayState = { ...initialPlay, hp: 8, focuses: ['burn', 'light'], conditions: ['unconscious'] }
    const asleep = [natural, sleepSpell, poison, unspecified].reduce((state, effect) => act(state, add(effect)), start)
    expect(playResources(asleep, sheet)).toMatchObject({ asleep: true, canAttack: false, canCast: false, canFocus: false })
    expect(asleep.focuses).toBeUndefined()
    expect(playResources(asleep, sheet).conditions).toEqual(new Set(['unconscious', 'blinded', 'prone', 'incapacitated', 'vulnerable']))
    expect(act(asleep, { type: 'receive-damage', source: 'attack', kind: 'other', total: 0, dice: 0 })).toBe(asleep)
    expect(act(asleep, damage).effects).toEqual([natural, unspecified])
    expect(act(asleep, { type: 'shake-awake' }).effects).toEqual([poison, unspecified])
    expect(act(asleep, { type: 'smelling-salts', target: 'self' }).effects).toEqual([poison, unspecified])
    expect(act(asleep, { type: 'rest' }).effects).toEqual([sleepSpell, poison, unspecified])
    expect(act(asleep, { type: 'smelling-salts', target: 'ally', carried: true })).toBe(asleep)
    expect(act(asleep, { type: 'smelling-salts', target: 'self', carried: true })).toBe(asleep)
    const attachedToWrongStatus = { ...sleepSpell, id: 'prone' }
    expect(isConditionEffect(attachedToWrongStatus)).toBe(false)
    expect(isPlayState({ ...initialPlay, effects: [attachedToWrongStatus] })).toBe(false)
    expect(isPlayState(JSON.parse(JSON.stringify(asleep)))).toBe(true)
    const exported = JSON.parse(serializeSheet({ ...wizard, play: asleep }, true))
    expect(exported.recursos.fontesDeCondicao).toEqual(expect.arrayContaining([
      expect.objectContaining({ fonte: 'Sleep Spell · Sono do círculo', causaDaInconsciencia: 'sleep-spell', ativa: true }),
    ]))
    expect(serializeMarkdown({ ...wizard, play: asleep })).toContain('Feitiço Sono · Sono do círculo')
  })

  it('desconta exatamente um preparado da carga e não desconta uma dose inválida', () => {
    const stocked = applyCharacterPlay(wizard, { type: 'receive-supply', id: 'smelling-salts', quantity: 2 })
    const use = { type: 'smelling-salts', target: 'self', carried: true } as const
    expect(applyCharacterPlay(stocked, use)).toBe(stocked)
    const asleep = applyCharacterPlay(stocked, add(sleepSpell))
    const awake = applyCharacterPlay(asleep, use)
    expect(awake.play).toMatchObject({ effects: undefined, supplies: { 'smelling-salts': { usedReceived: 1 } } })
    expect(applyCharacterPlay(awake, use)).toBe(awake)
    const ally = applyCharacterPlay(awake, { ...use, target: 'ally' })
    expect(ally.play?.supplies?.['smelling-salts'].usedReceived).toBe(2)
    expect(applyCharacterPlay(ally, { ...use, target: 'ally' })).toBe(ally)
    const otherCause = applyCharacterPlay(stocked, add(unconscious('until-damaged')))
    expect(applyCharacterPlay(otherCause, use)).toBe(otherCause)
    const empty = applyCharacterPlay(ally, add(sleepSpell))
    expect(applyCharacterPlay(empty, { ...use, carried: false }).play?.supplies).toEqual(ally.play?.supplies)
  })

  it('aplica dano periódico sem restaurar o Sono encerrado e deixa outros efeitos continuarem', () => {
    const burning: ConditionEffect = { id: 'burning', source: 'Alquimia', damage: 'table', duration: { kind: 'rounds', remaining: 3 } }
    const unconsciousFromSpell = unconscious('sleep-spell', 'Conjurador', 3)
    const other = { id: 'prone', source: 'Queda' } as const
    const start: PlayState = { ...initialPlay, hp: 8, effects: [burning, unconsciousFromSpell, other] }
    const zero = act(start, { ...round, effects: [{ key: effectKey(burning), damage: 0 }] })
    expect(playResources(zero, sheet).asleep).toBe(true)
    const after = act(zero, { ...round, round: 1, effects: [{ key: effectKey(burning), damage: 1 }] })
    expect(after).toMatchObject({ hp: 7, effects: [{ ...burning, duration: { kind: 'rounds', remaining: 1 } }, other] })
    expect(playResources(after, sheet).conditions).toEqual(new Set(['burning', 'prone']))
    const expired = act({ ...start, effects: [unconscious('sleep-spell', 'Fim de rodada', 1)] }, round)
    expect(expired.effects).toBeUndefined()
  })

  it('cobra o feitiço, aplica limite de Dados de Vida e trata o efeito extracurricular separadamente', () => {
    const spellcaster = deriveCharacter({ ...advancedPlayClass('sorcerer', 10), perks: { initial: { id: 'quality-assurance' } } })
    const start = { ...initialPlay, mana: 8 }
    const cast = { ...sleep, effectMana: 2, sleepHitDice: 13 }
    expect(spellCastPreview(start, spellcaster, cast)).toMatchObject({ sleep: { limit: 13, affected: true }, refund: 0, mana: 2 })
    expect(applyPlayAction(start, spellcaster, { ...cast, focus: true })).toMatchObject({ mana: 6, focuses: ['sleep'] })
    expect(applyPlayAction(start, spellcaster, { ...cast, sleepHitDice: 14, focus: true })).toBe(start)
    expect(applyPlayAction(start, spellcaster, { ...cast, sleepHitDice: 14 })).toMatchObject({ mana: 7 })
    expect(applyPlayAction(start, spellcaster, { ...cast, sleepHitDice: undefined })).toBe(start)
    expect(applyPlayAction(start, spellcaster, { ...cast, sleepHitDice: Number.NaN })).toBe(start)
    expect(spellCastPreview(start, spellcaster, { ...sleep, effectMana: 2, unaffected: true })?.refund).toBe(1)
    const w: PlayState = { ...start, studyDice: [1, 0, 0, 0] }
    const extra = { ...sleep, spell: 'burn', mode: 'both', damageMana: 1, extra: 'sleep', sleepHitDice: 8, focus: true } as const
    expect(spellCastPreview(w, sheet, extra)).toMatchObject({ sleep: { limit: 7, hitDice: 8, affected: false }, refund: 0 })
    expect(act(w, extra)).toMatchObject({ mana: 6, focuses: ['burn'], studyDice: [0, 0, 0, 0], wizard: { focused: [] } })
    const focusLight = act(w, { ...sleep, sleepHitDice: 8, extra: 'light', focus: true })
    expect(playResources(focusLight, sheet).focuses).toMatchObject([{ id: 'sleep', additionalEffect: { id: 'light' }, primaryInactive: true }])
    expect(isPlayState(JSON.parse(JSON.stringify(focusLight)))).toBe(true)
    expect(serializeMarkdown({ ...wizard, play: focusLight }, true)).toContain('**Focus** · Light')
    expect(spellCastPreview(w, sheet, { ...extra, extra: undefined })).toBeUndefined()
    const glyph = act(start, { ...sleep, mode: undefined, delivery: 'glyph', phase: 'prepare',
      preparation: { label: 'No piso', clearSpace: true } })
    const trigger = { ...sleep, delivery: 'glyph', phase: 'trigger', preparation: { id: 1 }, effectMana: 1, sleepHitDice: 8 } as const
    expect(spellCastPreview(glyph, sheet, trigger)).toMatchObject({ sleep: { limit: 8, affected: true }, mana: 1 })
    expect(act(glyph, trigger).preparedSpells?.entries).toEqual([])
  })

  it('verifica 4.096 transições com múltiplas origens e a tabela da p. 97 em 1.280 custos', () => {
    for (let seed = 0; seed < 256; seed++) {
      let state: PlayState = { ...initialPlay, hp: sheet.hp ?? 15 }
      let predicted = { natural: 0, spell: 0, poison: 0 }
      let random = seed + 1
      for (let i = 0; i < 16; i++) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        const key = (random >>> 20) % 7
        if (key < 3) {
          const cause = (['natural-sleep', 'sleep-spell', 'until-damaged'] as const)[key]
          const group = (['natural', 'spell', 'poison'] as const)[key]
          const duration = random % 8 + 1
          if (!predicted[group]) predicted[group] = duration
          state = act(state, add(unconscious(cause, cause, duration)))
        } else if (key === 3) {
          state = act(state, { type: 'shake-awake' })
          predicted = { ...predicted, natural: 0, spell: 0 }
        } else if (key === 4) {
          state = act(state, { type: 'smelling-salts', target: 'self' })
          predicted = { ...predicted, natural: 0, spell: 0 }
        } else if (key === 5 && (state.hp ?? 0) > 1) {
          state = act(state, damage)
          predicted = { ...predicted, spell: 0, poison: 0 }
        } else {
          const elapsed = random % 5 + 1
          predicted = { natural: Math.max(0, predicted.natural - elapsed), spell: Math.max(0, predicted.spell - elapsed), poison: Math.max(0, predicted.poison - elapsed) }
          state = act(state, { ...round, round: state.rounds ?? 0, elapsed })
        }
        state = JSON.parse(JSON.stringify(state))
        expect(isPlayState(state)).toBe(true)
        expect(state.effects?.map(({ duration }) => duration?.kind === 'rounds' ? duration.remaining : undefined).sort() ?? [])
          .toEqual(Object.values(predicted).filter(Boolean).sort())
        expect(playResources(state, sheet).asleep).toBe(predicted.natural > 0 || predicted.spell > 0)
      }
    }
    for (let level = 4; level < 12; level++) {
      const caster = deriveCharacter(advancedPlayClass('wizard', level))
      for (let mana = 0; mana < 4; mana++) {
        for (let hitDice = 1; hitDice <= 40; hitDice++) {
          const preview = spellCastPreview(initialPlay, caster, { ...sleep, effectMana: mana, sleepHitDice: hitDice })
          expect(preview?.sleep?.affected).toBe(hitDice <= level + 1 + mana)
          expect(preview?.mana).toBe(mana)
        }
      }
    }
  })
})
