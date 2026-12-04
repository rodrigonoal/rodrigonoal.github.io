import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { roundsPer } from '../src/domain/condition-effects'
import { applyPlayAction, guardianAttackPreview, initialPlay, isPlayState, playResources, spellCastPreview } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { guardianAttacks } from '../src/domain/assist-play'
import type { SpellCast } from '../src/domain/spell-casting'
import { serializeMarkdown } from '../src/export/sheet'
import { advancedPlayClass, supportCaster } from './fixtures/class-play'

const support = supportCaster()
const guardian: Decisions = { ...advancedPlayClass('gunslinger', 10), perks: { initial: { id: 'guardian-angel' } },
  purchases: [{ id: 'shortbow', quantity: 1 }], weapons: [{ item: 'shortbow', copy: 1, grip: '2h' }] }
const wizardry = advancedPlayClass('sorcerer', 10)
const harvest: Decisions = { ...wizardry, spells: { ...wizardry.spells, 'class-4': 'raise' }, perks: { initial: { id: 'grim-harvest' } } }
const attack = { type: 'guardian-angel', weapon: 'shortbow-1', ammo: 'arrow', outcome: 'hit' } as const
const spell: SpellCast = { type: 'cast-spell', spell: 'burn', delivery: 'cube', mode: 'both', outcome: 'passed',
  harvest: [{ damage: 4, count: 1 }, { damage: 3, count: 2 }] }
const start: PlayState = { ...initialPlay, hp: 4, luck: 4, mana: 8 }
const arrows: PlayState = { ...start, supplies: { arrow: { received: 5, usedReceived: 0, usedStarting: 0 } } }
const round = { type: 'resolve-round', round: 0, elapsed: 1 } as const

describe('Recuperações e apoio entre aliados no Alpha 4', () => {
  it('cura o resultado de Colheita sombria durante a conjuração e respeita os PV máximos', () => {
    const sheet = deriveCharacter(harvest)
    expect(sheet.issues).toEqual([])
    const sickened: PlayState = { ...start, conditions: ['sickened'] }
    expect(spellCastPreview(sickened, sheet, spell)).toMatchObject({ mana: 2, harvest: 10 })
    expect(applyPlayAction(sickened, sheet, { ...spell, focus: true }))
      .toMatchObject({ hp: 14, mana: 6, focuses: ['burn'], conditions: ['sickened'] })
    const almost = { ...sickened, hp: sheet.hp! - 1 }
    expect(applyPlayAction(almost, sheet, spell)).toMatchObject({ hp: sheet.hp, mana: 6 })
    expect(applyPlayAction(start, deriveCharacter(wizardry), spell)).toBe(start)
    expect(applyPlayAction(start, sheet, { ...spell, outcome: 'failed' })).toBe(start)
    expect(applyPlayAction(start, sheet, { ...spell, unaffected: true })).toBe(start)
    expect(applyPlayAction(start, sheet, { ...spell, harvest: [{ damage: 0, count: 1 }] })).toBe(start)
    expect(applyPlayAction(start, sheet, { ...spell, harvest: [{ damage: Number.MAX_SAFE_INTEGER, count: 2 }] })).toBe(start)
    const doomed = { ...start, hp: 1 }
    expect(applyPlayAction(doomed, sheet, { ...spell, sorcery: { hp: 1 } }))
      .toMatchObject({ hp: 0, mana: 7, sorcery: { vaporized: true } })
    const delayed = { type: 'grim-harvest', spell: 'burn', defeats: [{ damage: 6, count: 1 }] } as const
    expect(applyPlayAction(sickened, sheet, { ...delayed, defeats: [...delayed.defeats] })).toMatchObject({ hp: 10, mana: 8 })
    expect(applyPlayAction(start, sheet, { ...delayed, spell: 'missing', defeats: [...delayed.defeats] })).toBe(start)
  })

  it('consome uma ação de Brado por Jornada e aplica o benefício na ficha do aliado', () => {
    const sheet = deriveCharacter(support)
    expect(sheet.issues).toEqual([])
    const rally = { type: 'rally' } as const
    const gave = applyPlayAction(start, sheet, rally)
    expect(gave).toMatchObject({ rallyUsed: true, luck: 4 })
    expect(applyPlayAction(gave, sheet, rally)).toBe(gave)
    expect(serializeMarkdown({ ...support, play: gave }, true)).toContain('Rally used this Shift')
    const resets: PlayAction[] = [{ type: 'rest' }, { type: 'next-shift', activity: 'travel' }, { type: 'next-day' },
      { ...round, elapsed: roundsPer.shift, effects: [] }]
    for (const action of resets) expect(applyPlayAction(gave, sheet, action).rallyUsed).toBeUndefined()
    const nextRound = applyPlayAction(gave, sheet, { ...round, effects: [] })
    expect(nextRound.rallyUsed).toBe(true)
    const loaded = JSON.parse(JSON.stringify(nextRound)) as PlayState
    expect(isPlayState(loaded)).toBe(true)
    expect(isPlayState({ ...loaded, rallyUsed: 1 })).toBe(false)
    const ally: PlayState = { ...start, conditions: ['charmed', 'frightened'], effects: [
      { id: 'charmed', source: 'Feitiço', duration: { kind: 'rounds', remaining: 3 } },
      { id: 'dazed', source: 'Ataque' },
    ] }
    const affected = deriveCharacter(guardian)
    const received = applyPlayAction(ally, affected, { type: 'receive-rally', condition: 'charmed' })
    expect(received).toMatchObject({ luck: 5, conditions: ['frightened'], effects: [{ id: 'dazed' }] })
    expect(applyPlayAction(received, affected, { type: 'receive-rally', condition: 'charmed' })).toBe(received)
    expect(applyPlayAction(received, affected, { type: 'receive-rally' }).luck).toBe(6)
    const incapacitated: PlayState = { ...start, conditions: ['paralyzed'] }
    expect(applyPlayAction(incapacitated, sheet, rally)).toBe(incapacitated)
  })

  it('transfere o dado escolhido com o prazo de expiração original e conserva o total do grupo', () => {
    const sheet = deriveCharacter(support)
    const ally = deriveCharacter(guardian)
    const source: PlayState = { ...start, studyDice: [2, 1, 0, 3] }
    const result = applyPlayAction(source, sheet, { type: 'give-study', shifts: 2 })
    expect(result.studyDice).toEqual([2, 0, 0, 3])
    expect(applyPlayAction(result, sheet, { type: 'give-study', shifts: 2 })).toBe(result)
    expect(applyPlayAction(source, sheet, { type: 'give-study', shifts: 5 })).toBe(source)
    expect(applyPlayAction(source, ally, { type: 'give-study', shifts: 2 })).toBe(source)
    const received = applyPlayAction(start, ally, { type: 'receive-study', shifts: 2 })
    expect(received.studyDice).toEqual([0, 1, 0, 0])
    const next = applyPlayAction(received, ally, { type: 'next-shift' })
    expect(next.studyDice).toEqual([1, 0, 0, 0])
    expect(applyPlayAction(next, ally, { type: 'next-shift' }).studyDice).toBeUndefined()
    const maxed: PlayState = { ...start, studyDice: [Number.MAX_SAFE_INTEGER, 0, 0, 0] }
    expect(applyPlayAction(maxed, ally, { type: 'receive-study', shifts: 4 })).toBe(maxed)
  })

  it('debita Sorte e munição na reação, atualiza Mira letal e bloqueia uma segunda reação na rodada', () => {
    const sheet = deriveCharacter({ ...guardian, play: arrows })
    expect(sheet.issues).toEqual([])
    expect(guardianAttackPreview(arrows, sheet, attack)?.needsAmmo).toBe(true)
    expect(applyPlayAction(arrows, sheet, { ...attack, ammo: undefined })).toBe(arrows)
    expect(applyPlayAction(arrows, sheet, { ...attack, outcome: 'miss', critical: 'luck' })).toBe(arrows)
    const hit = applyPlayAction(arrows, sheet, { ...attack, outcome: 'kill', critical: 'luck' })
    expect(hit).toMatchObject({ guardianUsed: true, luck: 4, gunslinger: { deadeye: 3, hit: true }, supplies: { arrow: { usedReceived: 1 } } })
    expect(applyPlayAction(hit, deriveCharacter({ ...guardian, play: hit }), attack)).toBe(hit)
    const next = applyPlayAction(hit, sheet, { ...round, effects: [] })
    expect(next.guardianUsed).toBeUndefined()
    const missed = applyPlayAction(next, deriveCharacter({ ...guardian, play: next }), { ...attack, outcome: 'miss' })
    expect(missed).toMatchObject({ guardianUsed: true, luck: 3, supplies: { arrow: { usedReceived: 2 } } })
    expect(serializeMarkdown({ ...guardian, play: missed }, true)).toContain('Guardian Angel used this Round')
  })

  it('usa o ataque da forma viva em Anjo da guarda quando o Druida está em Metamorfose', () => {
    const hero: Decisions = { ...advancedPlayClass('druid', 10), trainings: { 0: 'brawl', 1: 'melee' },
      perks: { initial: { id: 'guardian-angel' } }, purchases: [{ id: 'dagger', quantity: 1 }, { id: 'trinket', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' }], heldFocus: 'trinket' }
    const sheet = deriveCharacter(hero)
    expect(sheet.issues).toEqual([])
    const transformed = applyPlayAction(start, sheet, { type: 'druid-form', beast: 'wolf-winter', duration: 'continual', mana: 0 })
    const current = playResources(transformed, sheet)
    expect(current.beast?.id).toBe('wolf-winter')
    const bite = guardianAttacks(sheet, current.beast).find(({ original }) => original === 'Bite')
    expect(bite?.id).toBeDefined()
    expect(applyPlayAction(transformed, sheet, { type: 'guardian-angel', weapon: 'dagger-1', outcome: 'hit' })).toBe(transformed)
    expect(applyPlayAction(transformed, sheet, { type: 'guardian-angel', weapon: bite!.id, outcome: 'hit' }))
      .toMatchObject({ luck: 3, guardianUsed: true, beastForm: { beast: 'wolf-winter' } })
    const slug = applyPlayAction(start, sheet, { type: 'druid-form', beast: 'slug-giant', duration: 'continual', mana: 0 })
    expect(guardianAttacks(sheet, playResources(slug, sheet).beast).map(({ original }) => original)).toContain('Acid Spit')
    const eel = applyPlayAction(start, sheet, { type: 'druid-form', beast: 'electric-eel', duration: 'continual', mana: 0 })
    expect(guardianAttacks(sheet, playResources(eel, sheet).beast).map(({ original }) => original)).toContain('Shock')
  })

  it('percorre 1.000 rodadas de reações com aljava e limita os usos após recarregar', () => {
    const supplied = { ...guardian, purchases: [...guardian.purchases, { id: 'quiver', quantity: 1 }] }
    const sheet = deriveCharacter(supplied)
    const reaction = { ...attack, ammo: undefined, critical: 'luck' } as const
    let active = start
    for (let index = 0; index < 1000; index++) {
      const reacted = applyPlayAction(active, sheet, reaction)
      expect(reacted).toMatchObject({ luck: 4, guardianUsed: true })
      expect(reacted.supplies).toBeUndefined()
      const snapshot = JSON.parse(JSON.stringify(reacted)) as PlayState
      expect(isPlayState(snapshot)).toBe(true)
      expect(applyPlayAction(snapshot, sheet, reaction)).toBe(snapshot)
      active = applyPlayAction(snapshot, sheet, { ...round, round: index, effects: [] })
      expect(active.rounds).toBe(index + 1)
    }
  })
})
