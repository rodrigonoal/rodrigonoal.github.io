import { describe, expect, it } from 'vitest'
import { ancestries, classes } from '../src/catalog/people'
import { currentGmEncounter, currentGmSession, encounterSnapshot, gmBackup, gmHeroAppearance, gmStoredImageIds, gmStoredTable, initialGmTable, moveGmToken, readGmBackup } from '../src/domain/gm-table'
import type { GmHero, GmToken } from '../src/domain/gm-table'
import { gmCellAt, gmCellCenter, gmHexDistance } from '../src/domain/gm-grid'
import { gmHistoryEntry } from '../src/domain/gm-history'

const marker: GmToken = { id: 1, heroId: 1, name: '', kind: 'hero', color: 'blue', symbol: 'initials', x: 1, y: 1 }
const hero: GmHero = { id: 1, name: 'Lia', ancestry: '', heroClass: '', notes: '', archived: false,
  hp: 4, maxHp: 8, armor: 0, speed: 10, level: null, saves: { fortitude: null, reflex: 12, will: null },
  conditions: ['burning'], color: 'purple', symbol: 'shield' }
const raster = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg=='

it('atribui uma cor distinta a cada classe e um símbolo distinto a cada ancestralidade', () => {
  expect(new Set(classes.map(({ id }) => gmHeroAppearance(id).color)).size).toBe(classes.length)
  expect(new Set(ancestries.map(({ id }) => gmHeroAppearance(undefined, id).symbol)).size).toBe(ancestries.length)
  expect(gmHeroAppearance('wizard', 'elf')).toEqual({ color: 'indigo', symbol: 'leaf' })
  expect(gmHeroAppearance()).toEqual({ color: 'blue', symbol: 'initials' })
})

describe('Backup da Mesa do Mestre', () => {
  it('migra a mesa da versão 1 sem apagar posições, PV ou detalhes do encontro', () => {
    const creature = { id: 1, name: 'Gárgula', hp: 2, maxHp: 8, armor: 1, morale: 12, attacks: '', conditions: [] }
    const state = { columns: 12, rows: 9, time: { round: 3, scene: 2, shift: 1 }, enemies: [creature],
      tokens: [{ ...marker, kind: 'enemy', name: creature.name, heroId: undefined, enemyId: 1 }] }
    const table = { activeSession: 1, sessions: [{ id: 1, name: 'Ruínas', notes: 'Portão fechado', activeEncounter: 1, clocks: [],
      encounters: [{ ...state, id: 1, name: 'Pátio', prepared: state }] }] }
    const migrated = readGmBackup(JSON.stringify({ format: 'vagabond-gm-table', version: 1, table }))!
    const session = currentGmSession(migrated)
    expect(session.time).toEqual({ round: 3, scene: 2, shift: 1 })
    expect(session.nextEncounterId).toBe(2)
    expect(currentGmEncounter(session)).toMatchObject({ name: 'Pátio', heroIds: [], notes: '', enemies: [creature],
      tokens: [{ x: 1, y: 1, enemyId: 1 }], prepared: { heroIds: [] } })
    expect(readGmBackup(gmBackup(migrated))).toEqual(migrated)
  })

  it('valida protagonistas, presenças e os vínculos da preparação durante a importação', () => {
    const table = initialGmTable()
    table.heroes = [hero]
    const encounter = currentGmEncounter(currentGmSession(table))
    encounter.heroIds = [hero.id]
    encounter.tokens = [marker]
    expect(readGmBackup(gmBackup(table))).toEqual(table)
    encounter.prepared = { ...encounter, heroIds: [9], tokens: [{ ...marker, heroId: 9 }] }
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
    encounter.prepared = undefined
    encounter.tokens.push({ ...marker, id: 2 })
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
  })

  it('impede que uma parede ultrapasse a grade e mantém o estado em um movimento cancelado', () => {
    const table = initialGmTable()
    const encounter = currentGmEncounter(currentGmSession(table))
    encounter.tokens = [{ ...marker, heroId: undefined, kind: 'object', symbol: 'wall', width: 3, height: 2 }]
    expect(moveGmToken(encounter, 1, 10, 4)).toBe(encounter)
    expect(moveGmToken(encounter, 1, 9, 7).tokens[0]).toMatchObject({ x: 9, y: 7 })
  })

  it('preserva a imagem ajustada na preparação e valida o formato e as coordenadas do backup', () => {
    const table = initialGmTable()
    const encounter = currentGmEncounter(currentGmSession(table))
    const underlay = { src: raster, width: 12, height: 9, x: -1.5, y: .25, scale: 125 }
    encounter.underlay = underlay
    encounter.prepared = encounterSnapshot(encounter)
    encounter.underlay = undefined
    expect(currentGmEncounter(currentGmSession(readGmBackup(gmBackup(table))!)).prepared?.underlay).toEqual(underlay)
    encounter.underlay = { ...underlay, src: 'https://example.com/image.png' }
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
    encounter.underlay = { ...underlay, scale: 0 }
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
  })

  it('preserva a escala de Jornada, a velocidade de viagem e a Mana no backup', () => {
    const table = initialGmTable()
    table.heroes = [{ ...hero, mana: 2, maxMana: 5, travelSpeed: 14.5 }]
    const encounter = currentGmEncounter(currentGmSession(table))
    encounter.grid = { mode: 'hex', hexKm: 7.5 }
    encounter.prepared = encounterSnapshot(encounter)
    expect(readGmBackup(gmBackup(table))).toEqual(table)
    table.heroes[0].mana = 6
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
  })

  it('exporta um mapa reutilizado uma vez e valida referências antes de carregar', () => {
    const table = initialGmTable()
    const encounter = currentGmEncounter(currentGmSession(table))
    const id = 'a'.repeat(64)
    table.mapLibrary = [{ id, name: 'Cisterna', src: raster }]
    table.favorites = ['conduzir-inimigos']
    encounter.underlay = { src: raster, assetId: id, width: 12, height: 9, x: 0, y: 0, scale: 100, locked: true }
    encounter.prepared = encounterSnapshot(encounter)

    const portable = gmBackup(table)
    expect(portable.split(raster)).toHaveLength(2)
    expect(readGmBackup(portable)).toEqual(table)
    const stored = gmStoredTable(table)
    expect(stored).not.toContain(raster)
    expect(gmStoredImageIds(stored)).toEqual([id])
    expect(readGmBackup(stored)).toBeUndefined()
    expect(readGmBackup(stored, new Map([[id, raster]]))).toEqual(table)
    expect(readGmBackup(portable.replace(`"assetId": "${id}"`, `"assetId": "${'b'.repeat(64)}"`))).toBeUndefined()
  })
})

it('projeta e seleciona hexes em linhas alternadas, medindo os seis vizinhos como um passo', () => {
  const center = { x: 1, y: 1 }
  const neighbors = [{ x: 0, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 2 }]
  for (const cell of [center, ...neighbors]) expect(gmCellAt(gmCellCenter(cell, true), true)).toEqual(cell)
  for (const cell of neighbors) expect(gmHexDistance(center, cell)).toBe(1)
  expect(gmHexDistance({ x: 0, y: 0 }, { x: 2, y: 1 })).toBe(3)
  expect(gmCellAt({ x: 0, y: 0 }, true).x).toBeLessThan(0)
})

it('desfaz e refaz campos do encontro sem voltar as notas ou outro encontro', () => {
  const before = initialGmTable()
  before.sessions[0].encounters.push({ ...before.sessions[0].encounters[0], id: 2, name: 'Pátio' })
  const after = structuredClone(before)
  after.sessions[0].encounters[0].columns = 20
  const history = gmHistoryEntry('1:1', 'Largura', before, after)
  const current = structuredClone(after)
  current.sessions[0].encounters[0].notes = 'Porta trancada.'
  current.sessions[0].encounters[1].columns = 14
  const undone = history.undo(current)
  expect(undone.sessions[0].encounters.map(({ columns, notes }) => [columns, notes])).toEqual([[12, 'Porta trancada.'], [14, '']])
  expect(history.redo(undone)).toEqual(current)
})
