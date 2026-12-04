import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { handChoices, handLoadout } from '../src/domain/gear-actions'
import { serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'

const dagger = { item: 'dagger', copy: 1, grip: '1h' } as const
const wizard: Decisions = {
  ...buyer,
  heroClass: 'wizard',
  perks: { initial: { id: 'resourceful' } },
  spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
  purchases: [{ id: 'dagger', quantity: 2 }, { id: 'trinket', quantity: 1 }, { id: 'playing-cards', quantity: 1 }],
}

describe('conjuração e equipamento em mãos', () => {
  it('exige as duas mãos livres ou um Foco empunhado e contabiliza a mão ocupada', () => {
    expect(deriveCharacter(wizard).gear.castingEquipment).toMatchObject({ ready: true, focus: undefined })
    const armed = { ...wizard, weapons: [dagger] }
    const unready = deriveCharacter(armed)
    expect(unready.gear.castingEquipment).toMatchObject({ ready: false, focus: undefined })
    expect(unready.ready).toBe(true)

    const usingFocus = { ...armed, heldFocus: 'trinket' }
    const sheet = deriveCharacter(usingFocus)
    expect(sheet.gear).toMatchObject({ hands: 2, weaponSlots: 1, castingEquipment: { ready: true, focus: { key: 'trinket' } } })
    const hands = handLoadout(usingFocus, sheet.gear)
    expect(hands.left?.id).toBe('weapon:dagger|1|1h')
    expect(hands.right?.id).toBe('focus:trinket')
    expect(handChoices(sheet.gear, hands, 'right').map(({ id }) => id)).not.toContain('weapon:dagger|1|1h')
    const exported = JSON.parse(serializeSheet(usingFocus))
    expect(exported.escolhas.focoEmpunhado).toBe('trinket')
    expect(exported.inventario.itens.find(({ id }: { id: string }) => id === 'trinket').equipado).toBe(1)

    const overloaded = deriveCharacter({ ...usingFocus, weapons: [dagger, { ...dagger, copy: 2 }] })
    expect(overloaded.gear.castingEquipment?.ready).toBe(false)
    expect(overloaded.issues).toContainEqual(expect.objectContaining({ field: 'wielding', severity: 'error' }))
    const stored = deriveCharacter({ ...usingFocus, stored: { trinket: 1 } })
    expect(stored.gear.castingEquipment?.ready).toBe(false)
    expect(stored.issues).toContainEqual(expect.objectContaining({ field: 'held-focus', severity: 'error' }))
  })

  it('conta uma arma de duas mãos como Foco de um Cavaleiro Arcano', () => {
    const armed: Decisions = {
      ...wizard, heroClass: 'magus', spells: { 'class-1': 'burn', 'class-2': 'ward' },
      purchases: [{ id: 'longsword', quantity: 1 }], weapons: [{ item: 'longsword', copy: 1, grip: '2h' }],
    }
    expect(deriveCharacter(armed).gear).toMatchObject({ hands: 2, castingEquipment: { ready: true, focus: { key: 'longsword' } } })
  })

  it('só conta a adaga designada no ritual enquanto essa cópia estiver equipada', () => {
    const state = { ...wizard, perks: { initial: { id: 'athame' } }, ritualDagger: { item: 'dagger', copy: 2 }, weapons: [dagger] }
    expect(deriveCharacter(state).gear.castingEquipment?.ready).toBe(false)
    const holding = { ...state, weapons: [{ ...dagger, copy: 2 }] }
    expect(deriveCharacter(holding).gear.castingEquipment).toMatchObject({ ready: true, focus: { key: 'dagger' } })
    expect(JSON.parse(serializeSheet(holding)).escolhas.adagaRitual).toEqual({ item: 'dagger', copy: 2 })
  })

  it('aceita um baralho somente com Cartomagia', () => {
    const state = { ...wizard, heldFocus: 'playing-cards', weapons: [dagger] }
    expect(deriveCharacter(state).gear.castingEquipment?.ready).toBe(false)
    const cardistry = { ...state, perks: { initial: { id: 'cardistry' } } }
    expect(deriveCharacter(cardistry).gear).toMatchObject({ hands: 2, weaponSlots: 1, castingEquipment: { ready: true, focus: { key: 'playing-cards' } } })
  })

  it('aceita instrumentos com Ressonância harmônica e aplica o custo em mãos', () => {
    const state: Decisions = {
      ...wizard, pack: 'musician', purchases: [], heldFocus: 'lute', trainings: { 0: 'performance', 1: 'detect' },
      perks: { initial: { id: 'harmonic-resonance' } },
    }
    const sheet = deriveCharacter(state)
    expect(sheet.gear).toMatchObject({ hands: 2, weaponSlots: 0, castingEquipment: { ready: true, focus: { key: 'lute' } } })
    expect(sheet.gear.castingEquipment?.focusOptions.map(({ line }) => line.key)).toEqual(['lute'])
  })

  it('verifica a magia élfica em classes sem conjuração própria', () => {
    const state: Decisions = { ...buyer, weapons: [dagger], purchases: [{ id: 'dagger', quantity: 1 }] }
    expect(deriveCharacter(state).gear.castingEquipment).toBeUndefined()
    expect(deriveCharacter({ ...state, ancestry: 'elf' }).gear.castingEquipment?.ready).toBe(false)
  })
})
