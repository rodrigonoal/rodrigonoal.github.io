import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { applyPlayAction, isPlayState, playResources, roundRequirements, spellCastPreview, wardReactionPreview } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import type { SpellCast } from '../src/domain/spell-casting'
import type { WardReaction } from '../src/domain/ward-play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const wizard = advancedPlayClass('wizard', 10)
const sheet = deriveCharacter(wizard)
const play: PlayState = { hp: 12, mana: 10, fatigue: 0, conditions: [], breatherUsed: false }
const glyph: SpellCast = { type: 'cast-spell', spell: 'burn', delivery: 'glyph', phase: 'prepare',
  outcome: 'passed', preparation: { label: 'Pórtico norte', clearSpace: true } }
const ward: SpellCast = { type: 'cast-spell', spell: 'ward', delivery: 'aura', mode: 'effect', outcome: 'passed',
  ward: { count: 2, self: true, unwilling: false }, focus: true }
const react: WardReaction = { type: 'ward-reaction', id: 1, source: 'attack', target: 'self',
  mana: 1, damage: 8, outcome: 'passed', reduction: 4 }

describe('Glifo e Imbuir na sessão', () => {
  it('paga o preparo uma vez, conserva o Glifo até acioná-lo e rejeita a confirmação repetida', () => {
    expect(applyPlayAction(play, sheet, { ...glyph, preparation: { label: 'Pórtico norte' } })).toBe(play)
    const placed = applyPlayAction(play, sheet, glyph)
    expect(placed).toMatchObject({ mana: 8, preparedSpells: { next: 2, entries: [{ id: 1, label: 'Pórtico norte', spell: 'burn', skills: ['arcana'] }] } })
    expect(applyPlayAction(placed, sheet, { ...glyph, preparation: { label: ' portico  norte ', clearSpace: true } })).toBe(placed)
    const shifted = applyPlayAction(placed, sheet, { type: 'rest' })
    const reloaded = JSON.parse(JSON.stringify(shifted)) as PlayState
    expect(isPlayState(reloaded)).toBe(true)
    const activate = { ...glyph, phase: 'trigger', mode: 'both', damageMana: 1, outcome: 'failed', preparation: { id: 1 } } as const
    expect(applyPlayAction(reloaded, sheet, { ...activate, spell: 'light', mode: 'effect' })).toBe(reloaded)
    expect(applyPlayAction(reloaded, sheet, { ...activate, preparation: { id: 9 } })).toBe(reloaded)
    const insufficient = { ...reloaded, mana: 1 }
    expect(applyPlayAction(insufficient, sheet, activate)).toBe(insufficient)
    const activated = applyPlayAction(reloaded, sheet, activate)
    expect(activated).toMatchObject({ mana: 38, preparedSpells: { next: 2, entries: [] } })
    expect(applyPlayAction(activated, sheet, activate)).toBe(activated)
    expect(applyPlayAction(activated, sheet, glyph).preparedSpells?.entries[0].id).toBe(2)
  })

  it('mantém a arma imbuída, usa os alvos do ataque e preserva o preparo nos formatos de leitura', () => {
    const prep = { ...glyph, delivery: 'imbue', preparation: { label: 'Lança da aliada' } }
    const imbued = applyPlayAction(play, sheet, prep)
    const weaponDrawn = deriveCharacter({ ...wizard, purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ grip: '1h', copy: 1, item: 'dagger' }] })
    expect(playResources(imbued, weaponDrawn).canCast).toBe(false)
    expect(applyPlayAction(imbued, weaponDrawn, prep)).toBe(imbued)
    const activate = { ...prep, phase: 'trigger', mode: 'effect', targets: 3, preparation: { id: 1 } } as const
    const critical = { ...activate, mode: 'damage', outcome: 'critical', critical: 'damage' } as const
    expect(spellCastPreview(imbued, weaponDrawn, { ...critical, criticalSkill: 'arcana' })).toBeUndefined()
    expect(spellCastPreview(imbued, weaponDrawn, { ...critical, criticalAttackStat: 7 })?.criticalDamage).toBe(7)
    const active = applyPlayAction(imbued, weaponDrawn, activate)
    expect(active).toMatchObject({ mana: 7, preparedSpells: { entries: [{ id: 1, delivery: 'imbue' }] } })
    const again = applyPlayAction(active, weaponDrawn, activate)
    expect(again.mana).toBe(4)
    const enraged: PlayState = { ...again, conditions: ['berserk'] }
    expect(applyPlayAction(enraged, weaponDrawn, activate)).toBe(enraged)
    const exported = JSON.parse(serializeSheet({ ...wizard, play: again }, true))
    expect(exported.recursos.preparosDeFeitico).toEqual([{ id: 1, feitico: 'burn', entrega: 'imbue', nome: 'Burn', localOuArma: 'Lança da aliada' }])
    expect(serializeMarkdown({ ...wizard, play: again }, true)).toContain('Lança da aliada · Imbue · Burn')
    const removed = applyPlayAction(again, sheet, { type: 'remove-preparation', id: 1 })
    expect(removed.preparedSpells).toMatchObject({ next: 2, entries: [] })
    expect(applyPlayAction(removed, sheet, activate)).toBe(removed)
  })

  it('distingue um Glifo aprendido durante Estudo de um preparo básico de Arquimago', () => {
    const student = advancedPlayClass('wizard', 2)
    const study: PlayState = { ...play, studyDice: [0, 0, 0, 1] }
    const learned = applyPlayAction(study, deriveCharacter(student), { type: 'learn-wizard-spell', spell: 'freeze' })
    const placed = applyPlayAction(learned, deriveCharacter({ ...student, play: learned }), { ...glyph, spell: 'freeze' })
    const expired = applyPlayAction(placed, deriveCharacter({ ...student, play: placed }), { type: 'next-shift' })
    const studentSheet = deriveCharacter({ ...student, play: expired })
    expect(studentSheet.spells.some(({ entry }) => entry.id === 'freeze')).toBe(false)
    const trigger = { ...glyph, spell: 'freeze', phase: 'trigger', mode: 'damage', damageMana: 1, focus: true, preparation: { id: 1 } } as const
    const released = applyPlayAction(expired, studentSheet, trigger)
    expect(playResources(released, studentSheet).focuses.map(({ id }) => id)).toEqual(['freeze'])
    expect(isPlayState(released)).toBe(true)
    const basic = applyPlayAction(play, sheet, { ...glyph, spell: 'freeze' })
    expect(basic.preparedSpells?.entries[0].basic).toBe(true)
    expect(applyPlayAction(basic, sheet, trigger)).toBe(basic)
    expect(applyPlayAction(basic, sheet, { ...trigger, damageMana: 0 }).preparedSpells?.entries).toEqual([])
  })

  it('sustenta mil sequências com custo, recarga, identidade e proteção contra reenvio', () => {
    const attack = { ...glyph, phase: 'trigger', mode: 'effect' } as const
    let active = play
    for (let id = 1; id <= 1000; id++) {
      active = applyPlayAction(active, sheet, { type: 'rest' })
      const placed = applyPlayAction(active, sheet, glyph)
      expect(placed.mana).toBe(38)
      expect(placed.preparedSpells?.entries[0].id).toBe(id)
      const snapshot = JSON.parse(JSON.stringify(placed)) as PlayState
      expect(isPlayState(snapshot)).toBe(true)
      const resolved = applyPlayAction(snapshot, sheet, { ...attack, preparation: { id } })
      expect(resolved.mana).toBe(38)
      expect(resolved.preparedSpells?.entries).toEqual([])
      expect(applyPlayAction(resolved, sheet, { ...attack, preparation: { id } })).toBe(resolved)
      active = resolved
    }
  })
})

describe('Proteção na sessão', () => {
  it('cobra 1 Mana por alvo voluntário ao iniciar e a cada rodada e aplica +1 Armadura própria', () => {
    expect(applyPlayAction({ ...play, mana: 2 }, sheet, ward).wards).toBeUndefined()
    const protectedState = applyPlayAction(play, sheet, ward)
    expect(protectedState).toMatchObject({ mana: 6, focuses: ['ward'], wards: { entries: [{ count: 2, self: true, focus: 'ward' }] } })
    expect(playResources(protectedState, sheet).armor).toBe(sheet.gear.armorRating + 1)
    const exported = JSON.parse(serializeSheet({ ...wizard, play: protectedState }))
    expect(exported.recursos.protecao).toEqual([{ id: 1, alvos: 2, incluiPersonagem: true, alvosInvoluntarios: false, concentracao: 'ward' }])
    expect(roundRequirements(protectedState, playResources(protectedState, sheet)).maxElapsed).toBe(1)
    const round = { type: 'resolve-round', round: 0, elapsed: 1, effects: [] } as const
    expect(applyPlayAction(protectedState, sheet, { ...round, effects: [] })).toBe(protectedState)
    const next = applyPlayAction(protectedState, sheet, { ...round, effects: [], wards: [{ id: 1, outcome: 'mana' }] })
    expect(next).toMatchObject({ mana: 4, focuses: ['ward'], rounds: 1 })
    expect(applyPlayAction(next, sheet, { ...round, effects: [], wards: [{ id: 1, outcome: 'mana' }] })).toBe(next)
    const broke = applyPlayAction({ ...next, mana: 1 }, sheet, { ...round, round: 1, effects: [], wards: [{ id: 1, outcome: 'mana' }] })
    expect(broke).toMatchObject({ mana: 1, focuses: undefined, wards: { entries: [] } })
    expect(playResources(broke, sheet).armor).toBe(sheet.gear.armorRating)
    const unaided = applyPlayAction(play, sheet, { ...ward, focus: false })
    expect(unaided.mana).toBe(8)
    expect(playResources(unaided, sheet).armor).toBe(sheet.gear.armorRating + 1)
    expect(applyPlayAction(unaided, sheet, { ...round, effects: [] }).wards?.entries).toEqual([])
    expect(applyPlayAction(protectedState, sheet, { type: 'next-shift' }).focuses).toBeUndefined()
  })

  it('paga a tentativa com alvo involuntário e só mantém a Concentração se passar', () => {
    const protectedState = applyPlayAction(play, sheet, { ...ward, ward: { count: 2, self: true, unwilling: true } })
    const dazed = applyPlayAction(protectedState, sheet, { type: 'add-condition', id: 'dazed' })
    const round = { type: 'resolve-round', round: 0, elapsed: 1 } as const
    expect(applyPlayAction(dazed, sheet, { ...round, effects: [], wards: [{ id: 1, outcome: 'mana', usesAction: true }] })).toBe(dazed)
    expect(applyPlayAction(dazed, sheet, { ...round, effects: [], wards: [{ id: 1, outcome: 'passed' }] })).toBe(dazed)
    const failure = applyPlayAction(dazed, sheet, { ...round, effects: [], wards: [{ id: 1, outcome: 'failed', usesAction: true }] })
    expect(failure).toMatchObject({ mana: 4, focuses: undefined, wards: { entries: [] } })
    expect(isPlayState(JSON.parse(JSON.stringify(failure)))).toBe(true)
    expect(applyPlayAction(dazed, sheet, { ...round, effects: [], wards: [{ id: 1, outcome: 'passed', usesAction: true }] }))
      .toMatchObject({ mana: 4, focuses: ['ward'] })
  })

  it('resolve o dano próprio uma vez e usa a instância reduzida para verificar perda de Concentração', () => {
    const protectedState = applyPlayAction(play, sheet, ward)
    expect(wardReactionPreview(protectedState, sheet, { ...react, reduction: 7 })).toBeUndefined()
    const defended = applyPlayAction(protectedState, sheet, react)
    expect(defended).toMatchObject({ hp: 8, mana: 5, focuses: ['ward'] })
    const defendedAlly = applyPlayAction(defended, sheet, { ...react, target: 'other' })
    expect(defendedAlly).toMatchObject({ hp: 8, mana: 4, focuses: ['ward'] })
    const failure = applyPlayAction(defendedAlly, sheet, { ...react, outcome: 'failed', reduction: undefined, damage: 5 })
    expect(failure).toMatchObject({ hp: 3, mana: 3, focuses: undefined, wards: { entries: [] } })
    expect(applyPlayAction(failure, sheet, react)).toBe(failure)
    expect(applyPlayAction(protectedState, sheet, { ...react, damage: 2 })).toMatchObject({ hp: 12, mana: 5, focuses: ['ward'] })
  })

  it('usa a mesma Concentração do efeito extracurricular sem confundir a origem de Proteção', () => {
    const before: PlayState = { ...play, studyDice: [0, 0, 0, 1] }
    const layered = applyPlayAction(before, sheet, { ...ward, spell: 'light', extra: 'ward' })
    expect(layered).toMatchObject({ mana: 6, focuses: ['light'], wards: { entries: [{ focus: 'light' }] } })
    expect(playResources(layered, sheet).focuses[0].additionalEffect?.id).toBe('ward')
    expect(applyPlayAction(layered, sheet, { type: 'release-focus', spell: 'light' }).wards?.entries).toEqual([])
    expect(spellCastPreview(before, sheet, { ...ward, delivery: 'touch' })).toBeUndefined()
  })
})
