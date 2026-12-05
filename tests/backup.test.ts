import { describe, expect, it } from 'vitest'
import sampleV1 from '../docs/example-hazel.json'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { maxBackupBytes, readCharacterBackup } from '../src/export/backup'
import { serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const wizard: Decisions = {
  ...advancedPlayClass('wizard', 10), name: 'Érica', gender: 'feminine',
  purchases: [{ id: 'dagger', quantity: 1 }],
  weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
  tracking: {
    hp: 4, hpMaxOffset: -1, mana: 3, luck: 8, fatigue: 2, currency: 8_100,
    conditions: [{ id: 'prone', note: 'Escadaria' }],
    modifiers: [{ kind: 'speed', amount: -5, note: 'Piso liso' }],
    temporarySpells: ['freeze', 'burn'], concentration: ['freeze', 'burn'],
    preparations: [{ delivery: 'glyph', spell: 'freeze', note: 'Porta' }],
    counters: { study: 2 }, gearNotes: { dagger: 'Emprestada' },
    customInventory: [{ id: 8, name: 'Brasão', quantity: 1, carried: 1, slots: 1, note: 'Família' }],
    nextCustomItemId: 12, inventory: [{ id: 'rations', quantity: 2 }],
  },
}

function serializedLegacy(state: Decisions, english: boolean) {
  const { estado: _state, ...report } = JSON.parse(serializeSheet(state, english))
  return JSON.stringify({ ...report, schemaVersion: 1 })
}

describe('cópias JSON de personagens', () => {
  it.each([false, true])('restaura as escolhas, a progressão e o estado de jogo sem perda (EN=%s)', (english) => {
    const raw = serializeSheet(wizard, english)
    const result = readCharacterBackup(raw)
    expect(result).toMatchObject({ backup: { legacy: false, state: JSON.parse(raw).estado, character: { level: 10 } } })
    if ('backup' in result) expect(JSON.parse(serializeSheet(result.backup.state, english))).toEqual(JSON.parse(raw))
  })

  it('migra a ficha Hazel publicada no formato 1', () => {
    expect(readCharacterBackup(JSON.stringify(sampleV1))).toMatchObject({ backup: {
      legacy: true, state: { name: 'Hazel', heroClass: 'rogue', ancestry: 'dwarf', armor: 'light-armor', tracking: { hp: 5 } },
      character: { level: 1, gear: { armorRating: 1 } },
    } })
  })

  it.each([false, true])('migra registros exportados de jogo e fórmulas de avanço (EN=%s)', (english) => {
    const caster = readCharacterBackup(serializedLegacy(wizard, english))
    expect(caster).toMatchObject({ backup: { legacy: true, state: { tracking: {
      temporarySpells: ['freeze'], concentration: ['freeze', 'burn'],
      preparations: [{ delivery: 'glyph', spell: 'freeze', note: 'Porta' }],
      hp: 4, mana: 3, luck: 8, currency: 8_100, gearNotes: { dagger: 'Emprestada' },
      inventory: [{ id: 'rations', quantity: 2 }],
    } } } })
    const alchemist = advancedPlayClass('alchemist', 10)
    const restored = readCharacterBackup(serializedLegacy(alchemist, english))
    expect(restored).toMatchObject({ backup: { state: { formulas: alchemist.formulas },
      character: { level: 10, formulas: [{ id: 'acid-basic' }, { id: 'acid-oxidizing' }, { id: 'oil-basic' },
        { id: 'oil-anointing' }, { id: 'alchemists-fire' }, { id: 'antitoxin' }, { id: 'acid-defoliator' }] } } })
  })

  it('preserva uma sobrecarga causada por Fadiga em uma ficha válida', () => {
    const state: Decisions = { ...buyer, tracking: { fatigue: 1, customInventory: [
      { id: 1, name: 'Bagagem', quantity: 1, carried: 1, slots: 13, note: '' },
    ] } }
    expect(deriveCharacter(state)).toMatchObject({ ready: false, issues: [{ field: 'capacity' }] })
    expect(readCharacterBackup(serializeSheet(state))).toMatchObject({ backup: {
      state: { tracking: state.tracking }, character: { gear: { occupied: 15, capacity: 14 } },
    } })
  })

  it('rejeita formatos incompatíveis, dados malformados e escolhas mecânicas inválidas', () => {
    const valid = JSON.parse(serializeSheet(wizard))
    expect(readCharacterBackup('{')).toEqual({ error: 'json' })
    expect(readCharacterBackup('[]')).toEqual({ error: 'format' })
    expect(readCharacterBackup('x'.repeat(maxBackupBytes + 1))).toEqual({ error: 'size' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, schemaVersion: 999 }))).toEqual({ error: 'version' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, rulesetVersion: 'A different game' }))).toEqual({ error: 'version' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, name: 7 } }))).toEqual({ error: 'data' })
    const badTracking = { ...valid.estado.tracking, conditions: [{ id: 'made-up', note: 'x' }] }
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, tracking: badTracking } }))).toEqual({ error: 'data' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, heroClass: 'made-up' } }))).toEqual({ error: 'choices' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado,
      weapons: [{ item: 'dagger', copy: 2, grip: '1h', hand: 'left' }] } }))).toEqual({ error: 'choices' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, tracking: {
      ...valid.estado.tracking, inventory: [{ id: 'rations', quantity: -9999 }],
    } } }))).toEqual({ error: 'choices' })
    expect(readCharacterBackup(JSON.stringify({ ...sampleV1, inventario: { ...sampleV1.inventario, itens: [] } })))
      .toEqual({ error: 'choices' })
    expect(readCharacterBackup(serializeSheet(wizard).replace('"estado": {', '"estado": {"__proto__":{},'))).toEqual({ error: 'data' })
  })
})
