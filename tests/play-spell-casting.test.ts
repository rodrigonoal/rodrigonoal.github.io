import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { applyPlayAction, isPlayState, playResources, spellCastPreview, usedAttunement } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import { spellCastCost } from '../src/domain/spell-casting'
import type { SpellCast } from '../src/domain/spell-casting'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const play: PlayState = { hp: 4, mana: 2, fatigue: 0, conditions: [], breatherUsed: false }
const cast: SpellCast = { type: 'cast-spell', spell: 'burn', delivery: 'cube', mode: 'both', outcome: 'passed' }
const elvenFighter = {
  ...buyer, ancestry: 'elf', resistance: '', ancestryTraining: 'arcana', elfSkill: 'arcana',
  trainings: { 0: 'sneak', 1: 'survival' }, spells: { elf: 'light' },
} as const

describe('Conjuração comum no Alpha 4', () => {
  it.each(['druid', 'luminary', 'revelator', 'sorcerer', 'wizard'] as const)('paga o custo e aplica Concentração para %s', (heroClass) => {
    const sheet = deriveCharacter(advancedPlayClass(heroClass, 4))
    expect(sheet.spells.some(({ entry }) => entry.id === 'burn')).toBe(true)
    const active = applyPlayAction(play, sheet, { ...cast, focus: true })
    expect(active).toMatchObject({ mana: 0, focuses: ['burn'] })
    expect(applyPlayAction(active, sheet, cast)).toBe(active)
    const failure = applyPlayAction(play, sheet, { ...cast, outcome: 'failed' })
    expect(failure.mana).toBe(0)
    expect(failure.focuses).toBeUndefined()
    expect(applyPlayAction(play, sheet, { ...cast, outcome: 'failed', focus: true })).toBe(play)
    expect(applyPlayAction(play, sheet, { ...cast, spell: 'freeze' })).toBe(play)
  })

  it('conjura sem reserva, limita Afinidade mágica à Rodada e aceita rascunhos anteriores', () => {
    const sheet = deriveCharacter(elvenFighter)
    expect(sheet.issues).toEqual([])
    expect(sheet.mana).toBeNull()
    const start = { ...play, mana: undefined }
    const light = { ...cast, spell: 'light', mode: 'effect', focus: true } as const
    expect(applyPlayAction(start, sheet, light)).toBe(start)
    expect(applyPlayAction(start, sheet, { ...light, delivery: 'touch' })).toMatchObject({ mana: undefined, focuses: ['light'] })
    const discounted = { ...light, attuned: true }
    const after = applyPlayAction(start, sheet, discounted)
    expect(after).toMatchObject({ mana: undefined, attunedUsed: true, focuses: ['light'] })
    expect(isPlayState(JSON.parse(JSON.stringify(after)))).toBe(true)
    expect(isPlayState({ ...after, attunedUsed: 'yes' })).toBe(false)
    expect(applyPlayAction(after, sheet, discounted)).toBe(after)
    for (const recorded of [after, { ...after, attunedUsed: undefined, wizard: { attunedUsed: true } }]) {
      expect(applyPlayAction(recorded, sheet, discounted)).toBe(recorded)
      const next = applyPlayAction(recorded, sheet, { type: 'resolve-round', round: 0, elapsed: 1, effects: [] })
      expect(usedAttunement(next)).toBe(false)
      expect(spellCastPreview(next, sheet, discounted)?.total).toBe(0)
    }
    expect(usedAttunement(applyPlayAction(after, sheet, { type: 'next-shift' }))).toBe(false)
  })

  it('usa Arma como Foco só com o talento aplicável e combina Segredo da Mana com Afinidade mágica', () => {
    const armed = { ...elvenFighter, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' as const }] }
    const light = { ...cast, spell: 'light', mode: 'effect', delivery: 'touch' } as const
    expect(applyPlayAction(play, deriveCharacter(armed), light)).toBe(play)
    expect(spellCastPreview(play, deriveCharacter({ ...armed, perks: { initial: { id: 'gish' } } }), light)?.total).toBe(0)
    const secret = deriveCharacter({ ...elvenFighter, perks: { initial: { id: 'secret-of-mana' } } })
    expect(secret.issues).toEqual([])
    expect(playResources(play, secret)).toMatchObject({ mana: 2, castMax: 1 })
    expect(spellCastPreview(play, secret, { ...light, delivery: 'aura', attuned: true })).toMatchObject({ total: 1, mana: 1, hp: 0 })
    expect(spellCastPreview(play, secret, { ...light, delivery: 'aura' })).toBeUndefined()
  })

  it('aplica Sacrifício vital, Conjuração rápida, Segredo da Mana e a Concentração no mesmo registro', () => {
    const sorcerer = advancedPlayClass('sorcerer', 10)
    const sheet = deriveCharacter({ ...sorcerer, perks: { initial: { id: 'secret-of-mana' } } })
    const spell = { ...cast, damageMana: 1, focus: true, sorcery: { hp: 2, quicken: true, empower: true } }
    expect(sheet.issues).toEqual([])
    expect(applyPlayAction(play, deriveCharacter(sorcerer), spell)).toBe(play)
    expect(spellCastPreview(play, sheet, spell)).toMatchObject({ total: 3, mana: 1, hp: 2 })
    const result = applyPlayAction(play, sheet, spell)
    expect(result).toMatchObject({ hp: 2, mana: 1, fatigue: 1, focuses: ['burn'], sorcery: { spentHp: 2, powers: [4] } })
    const dazed: PlayState = { ...play, conditions: ['dazed'] }
    expect(applyPlayAction(dazed, sheet, { ...spell, usesAction: true })).toBe(dazed)
    const doomed = { ...play, hp: 2 }
    const fatal = applyPlayAction(doomed, sheet, { ...spell, sorcery: { hp: 2 } })
    expect(fatal).toMatchObject({ hp: 0, mana: 1, sorcery: { vaporized: true } })
    expect(fatal.focuses).toBeUndefined()
  })

  it('resolve um benefício de crítico e dá a Sorte adicional de Talento natural', () => {
    const rogue = deriveCharacter({ ...advancedPlayClass('rogue', 4), ancestry: 'elf', resistance: '', ancestryTraining: 'arcana',
      elfSkill: 'arcana', spells: { elf: 'burn' } })
    const start = { ...play, luck: 4, mana: undefined }
    const hit = { ...cast, delivery: 'touch', mode: 'damage', outcome: 'critical' } as const
    expect(applyPlayAction(start, rogue, hit)).toBe(start)
    expect(applyPlayAction(start, rogue, { ...hit, critical: 'luck' })).toMatchObject({ luck: 6 })
    expect(applyPlayAction(start, rogue, { ...hit, mode: 'effect', critical: 'spell' })).toMatchObject({ luck: 5 })
    const damage = { ...hit, critical: 'damage', criticalSkill: 'arcana' } as const
    expect(spellCastPreview(start, rogue, damage)?.criticalDamage).toBe(3)
    expect(applyPlayAction(start, rogue, damage)).toMatchObject({ luck: 5 })
    expect(applyPlayAction(start, rogue, { ...damage, criticalSkill: 'influence' })).toBe(start)
    expect(applyPlayAction(start, rogue, { ...damage, mode: 'effect' })).toBe(start)
    expect(applyPlayAction(start, rogue, { ...damage, critical: 'luck' })).toBe(start)
    expect(applyPlayAction(start, rogue, { ...hit, outcome: 'passed', critical: 'luck' })).toBe(start)
  })

  it('usa o atributo da perícia escolhida com Segredo arcano sem uma classe conjuradora', () => {
    const sheet = deriveCharacter({ ...buyer, trainings: { 0: 'arcana', 1: 'survival' },
      perks: { initial: { id: 'magical-secret', variant: 'burn' } } })
    expect(sheet.issues).toEqual([])
    expect(sheet.mana).toBeNull()
    const start = { ...play, mana: undefined }
    const hit = { ...cast, delivery: 'touch', mode: 'damage', outcome: 'critical', critical: 'damage' } as const
    expect(spellCastPreview(start, sheet, { ...hit, criticalSkill: 'arcana' })?.criticalDamage).toBe(3)
    expect(spellCastPreview(start, sheet, { ...hit, criticalSkill: 'mysticism' })?.criticalDamage).toBe(6)
    expect(spellCastPreview(start, sheet, { ...hit, criticalSkill: 'survival' })).toBeUndefined()
  })

  it('distingue ampliação inicial, ampliação em reação e custos por item', () => {
    expect(spellCastCost({ ...cast, spell: 'ward', mode: 'effect', effectMana: 1 })).toBeUndefined()
    expect(spellCastCost({ ...cast, spell: 'enchant', mode: 'effect', effectMana: 1 })).toBeUndefined()
    expect(spellCastCost({ ...cast, spell: 'enchant', mode: 'effect', effectMana: 3 })?.total).toBe(4)
    expect(spellCastCost({ ...cast, spell: 'tempo', mode: 'effect', effectMana: 1 })?.total).toBe(2)
  })

  it('verifica 3.072 dimensões de Linha, arredondamento inválido e custos fora da faixa', () => {
    for (let length = 0; length < 16; length++) {
      for (let width = 0; width < 8; width++) {
        for (let height = 0; height < 8; height++) {
          for (const discount of [0, 1, 4]) {
            const result = spellCastCost({ ...cast, delivery: 'line', deliveryMana: length, lineWidth: width, lineHeight: height },
              { deliveryDiscount: discount })
            const expanded = (2 + length) * 2 ** (width + height)
            expect(result).toEqual({ deliveryCost: Math.max(2, expanded - discount), total: Math.max(2, expanded - discount) + 1 })
          }
        }
      }
    }
    expect(spellCastCost({ ...cast, lineWidth: 1 })).toBeUndefined()
    expect(spellCastCost({ ...cast, delivery: 'line', lineHeight: 0.5 })).toBeUndefined()
    expect(spellCastCost({ ...cast, delivery: 'line', lineWidth: 1024 })).toBeUndefined()
    expect(spellCastCost({ ...cast, delivery: 'line', lineWidth: 1 }, { canUpcast: false })).toBeUndefined()
  })
})
