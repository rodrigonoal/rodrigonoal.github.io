import { describe, expect, it } from 'vitest'
import { currentGmEncounter, currentGmSession, gmBackup, initialGmTable, moveGmToken, readGmBackup } from '../src/domain/gm-table'
import type { GmHero, GmToken } from '../src/domain/gm-table'

const marker: GmToken = { id: 1, heroId: 1, name: '', kind: 'hero', color: 'blue', symbol: 'initials', x: 1, y: 1 }
const hero: GmHero = { id: 1, name: 'Lia', ancestry: '', heroClass: '', notes: '', archived: false,
  hp: 4, maxHp: 8, armor: 0, speed: 10, level: null, saves: { fortitude: null, reflex: 12, will: null },
  conditions: ['burning'], color: 'purple', symbol: 'shield' }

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
})
