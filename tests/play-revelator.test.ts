import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { applyPlayAction, initialPlay, isPlayState, paragonDamage, playResources, reconcilePlay, spellCastPreview } from '../src/domain/play'
import type { PlayState } from '../src/domain/play'
import { spellCastCost, spellDeliveryDiscounts } from '../src/domain/spell-casting'
import type { SpellCast } from '../src/domain/spell-casting'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const start: PlayState = { ...initialPlay, hp: 12, mana: 8, focuses: ['burn'] }
const turn = { type: 'resolve-round', round: 0, elapsed: 1, effects: [] } as const
const aura: SpellCast = { type: 'cast-spell', spell: 'burn', delivery: 'aura', mode: 'effect', outcome: 'passed' }
const hero: Decisions = { ...advancedPlayClass('revelator', 10),
  purchases: [{ id: 'shortsword', quantity: 1 }, { id: 'dagger', quantity: 1 }],
  weapons: [{ item: 'shortsword', copy: 1, grip: '1h' }],
}
const sheet = deriveCharacter(hero)
const nimbus: SpellCast = { type: 'cast-spell', spell: 'ward', delivery: 'imbue', phase: 'prepare', outcome: 'passed',
  preparation: { weapon: { item: 'shortsword', copy: 1 }, duration: 'nimbus' } }
const strike: SpellCast = { ...nimbus, phase: 'trigger', preparation: { id: 1 }, targets: 1, mode: 'effect',
  ward: { self: false, unwilling: true, count: 1 }, paragon: true }

describe('Paladino em sessão no Alpha 4', () => {
  it('aplica o desconto total de Aura por nível e permite que a Afinidade mágica abata o custo restante', () => {
    for (const [level, discount] of [[1, 1], [4, 2], [8, 3], [12, 4]] as const) {
      const current = deriveCharacter(advancedPlayClass('revelator', level))
      expect(spellCastPreview(start, current, aura)?.total).toBe(Math.max(0, 2 - discount))
      expect(spellCastCost({ ...aura, deliveryMana: 3 }, spellDeliveryDiscounts(current, aura))?.total).toBe(5 - discount)
      expect(spellCastPreview(start, current, { ...aura, delivery: 'touch' })?.total).toBe(0)
    }
    const elf = deriveCharacter({ ...advancedPlayClass('revelator', 8), ancestry: 'elf', resistance: '',
      ancestryTraining: 'arcana', elfSkill: 'arcana', spells: { ...advancedPlayClass('revelator', 8).spells, elf: 'light' } })
    expect(elf.issues).toEqual([])
    const blessed = { ...aura, spell: 'light', deliveryMana: 2, attuned: true }
    expect(applyPlayAction(start, elf, blessed)).toMatchObject({ mana: 8, attunedUsed: true })
    expect(applyPlayAction(start, elf, { ...blessed, deliveryMana: 1 })).toBe(start)
    expect(spellCastPreview(start, elf, { ...blessed, delivery: 'cone', deliveryMana: 2 })?.total).toBe(3)
  })

  it('registra uma arma própria com Nimbus, preserva a duração contínua e separa a Concentração', () => {
    expect(sheet.issues).toEqual([])
    expect(applyPlayAction(start, sheet, { ...nimbus, preparation: { duration: 'nimbus', label: 'Arma externa' } })).toBe(start)
    expect(applyPlayAction(start, sheet, { ...nimbus, preparation: { duration: 'nimbus', weapon: { item: 'shortsword', copy: 2 } } })).toBe(start)
    const prepared = applyPlayAction(start, sheet, nimbus)
    expect(prepared).toMatchObject({ mana: 8, focuses: ['burn'],
      preparedSpells: { entries: [{ id: 1, duration: 'nimbus', spell: 'ward', weapon: { item: 'shortsword', copy: 1 } }] } })
    const reloaded = JSON.parse(JSON.stringify(prepared)) as PlayState
    expect(isPlayState(reloaded)).toBe(true)
    expect(applyPlayAction(reloaded, sheet, nimbus)).toBe(reloaded)
    const elapsed = applyPlayAction(reloaded, sheet, { ...turn, effects: [], elapsed: 6 })
    const harmed = applyPlayAction(elapsed, sheet, { type: 'damage', amount: 5 })
    expect(harmed.focuses).toBeUndefined()
    expect(harmed.preparedSpells).toEqual(reloaded.preparedSpells)
    expect(applyPlayAction(harmed, sheet, { type: 'rest' }).preparedSpells).toEqual(reloaded.preparedSpells)
    expect(applyPlayAction(harmed, sheet, { type: 'damage', amount: 999 }).preparedSpells?.entries).toEqual([])
    expect(reconcilePlay(harmed, deriveCharacter({ ...hero, weapons: [] })).preparedSpells).toEqual(reloaded.preparedSpells)
    expect(reconcilePlay(harmed, deriveCharacter({ ...hero, weapons: [], purchases: [] })).preparedSpells?.entries).toEqual([])
    const exported = JSON.parse(serializeSheet({ ...hero, play: prepared }, true))
    expect(exported.recursos.preparosDeFeitico).toMatchObject([{ nome: 'Ward', localOuArma: 'Shortsword', duracao: 'nimbus' }])
    expect(serializeMarkdown({ ...hero, play: prepared }, true)).toContain('Shortsword · Imbue · Ward · Continual · Nimbus')
  })

  it('concede um dado de Aura exemplar por rodada, com ou sem acionar o feitiço da arma', () => {
    const active = applyPlayAction(start, sheet, nimbus)
    expect(paragonDamage(active, sheet, 1)).toMatch(/\+ 1$/)
    expect(paragonDamage(active, deriveCharacter({ ...hero, weapons: [] }), 1)).toBeUndefined()
    expect(applyPlayAction(active, sheet, { type: 'paragon-hit', id: 100 })).toBe(active)
    const first = applyPlayAction(active, sheet, { type: 'paragon-hit', id: 1 })
    expect(first).toMatchObject({ mana: 8, paragonUsed: true })
    expect(applyPlayAction(first, sheet, { type: 'paragon-hit', id: 1 })).toBe(first)
    expect(applyPlayAction(first, sheet, strike)).toBe(first)
    const next = applyPlayAction(first, sheet, { ...turn, effects: [] })
    expect(next.paragonUsed).toBeUndefined()
    expect(spellCastPreview(next, sheet, strike)).toMatchObject({ total: 1, paragon: paragonDamage(next, sheet, 1) })
    expect(applyPlayAction(next, sheet, { ...strike, outcome: 'failed', ward: undefined })).toBe(next)
    expect(applyPlayAction(next, sheet, strike)).toMatchObject({ mana: 7, paragonUsed: true, preparedSpells: first.preparedSpells })
  })

  it('mantém Bênção e Exaltação em Graça divina com os modificadores de dano e resistência', () => {
    const earlier = deriveCharacter({ ...advancedPlayClass('revelator', 9), purchases: hero.purchases, weapons: hero.weapons })
    const earlyAttack = earlier.gear.attacks.find(({ id }) => id === 'shortsword-1')!
    const attack = sheet.gear.attacks.find(({ id }) => id === 'shortsword-1')!
    expect(attack.damage).toBe(`${earlyAttack.damage} + 1`)
    expect(attack.notes.map(({ id }) => id)).toEqual(expect.arrayContaining(['blessed-weapon', 'exalted-damage']))
    expect(sheet.saves.every(({ modifiers }) => modifiers.some((note) => note.includes('Bênção · +d4')))).toBe(true)
    expect(sheet.saves.find(({ id }) => id === 'will')?.modifiers).toContainEqual(expect.stringContaining('Exaltação · +1'))
    expect(earlier.saves.some(({ modifiers }) => modifiers.some((note) => note.includes('Bênção')))).toBe(false)
  })

  it('confere 1.440 preços e limites de Mana em entregas por Aura', () => {
    for (const level of [1, 2, 4, 8, 12]) {
      const caster = deriveCharacter(advancedPlayClass('revelator', level))
      for (let stock = 0; stock < 16; stock++) for (let size = 0; size < 9; size++) {
        for (const mode of ['effect', 'both'] as const) {
          const before = { ...start, mana: stock }
          const cost = Math.max(0, 1 + size - Math.floor(level / 4)) + Number(mode === 'both')
          const available = Math.min(stock, caster.mana ?? 0)
          const action = { ...aura, mode, deliveryMana: size }
          const result = applyPlayAction(before, caster, action)
          if (cost > Math.min(available, caster.castMax ?? 0)) expect(result).toBe(before)
          else expect(result.mana).toBe(available - cost)
        }
      }
    }
  })
})
