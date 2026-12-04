import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { roundsPer } from '../src/domain/condition-effects'
import { applyPlayAction, isPlayState, playResources, spellCastPreview } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { finishResearch } from '../src/domain/research'
import { spellCastCost } from '../src/domain/spell-casting'
import type { SpellCast } from '../src/domain/spell-casting'
import { wizardDeliveryDiscount } from '../src/domain/wizard-play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const wizard = advancedPlayClass('wizard', 10)
const studying: PlayState = {
  hp: 12, mana: 8, fatigue: 0, conditions: [], breatherUsed: false, studyDice: [1, 0, 0, 1], focuses: ['ward'],
}
const conjure: SpellCast = { type: 'cast-spell', spell: 'freeze', delivery: 'touch', mode: 'effect', outcome: 'passed' }
const learn = { type: 'learn-wizard-spell', spell: 'freeze' } as const
const currentSheet = (play: PlayState) => deriveCharacter({ ...wizard, play })

describe('Mestre dos grimórios e conjuração do Mago no Alpha 4', () => {
  it('gasta o dado mais antigo, distingue feitiço temporário e mantém os permanentes ao concluir a Jornada', () => {
    expect(currentSheet(studying).issues).toEqual([])
    const apprentice = deriveCharacter(advancedPlayClass('wizard', 1))
    const learned = applyPlayAction(studying, apprentice, learn)
    expect(learned).toMatchObject({ studyDice: [0, 0, 0, 1], wizard: { learned: ['freeze'] } })
    const withFreeze = currentSheet(learned)
    expect(withFreeze.spells.find(({ entry }) => entry.id === 'freeze')).toMatchObject({ temporary: true, source: 'Mestre dos grimórios' })
    expect(withFreeze.spells.filter(({ temporary }) => !temporary)).toHaveLength(currentSheet(studying).spells.length)
    for (const spell of ['freeze', 'burn', 'invalid']) {
      expect(applyPlayAction(learned, withFreeze, { ...learn, spell })).toBe(learned)
    }
    expect(applyPlayAction(studying, deriveCharacter(advancedPlayClass('sorcerer', 10)), learn)).toBe(studying)

    const focus = applyPlayAction(learned, withFreeze, { ...conjure, focus: true })
    const endings: PlayAction[] = [{ type: 'next-shift' }, { type: 'rest' }, {
      type: 'resolve-round', round: 0, elapsed: roundsPer.shift, effects: [],
    }]
    for (const action of endings) {
      const ended = applyPlayAction(focus, currentSheet(focus), action)
      expect(ended.focuses).toEqual(['ward'])
      expect(currentSheet(ended).spells.some(({ entry }) => entry.id === 'freeze')).toBe(false)
    }
  })

  it('torna permanente um feitiço temporário quando a mesa conclui um Estudo com troca', () => {
    const learned = applyPlayAction(studying, currentSheet(studying), learn)
    const result = finishResearch({ ...wizard, play: learned }, {
      method: 'study', selection: { location: { kind: 'spell', slot: 'class-4' }, replacement: 'freeze' },
    })
    expect(result.spells['class-4']).toBe('freeze')
    expect(result.play?.wizard?.learned).toBeUndefined()
    expect(deriveCharacter(result).spells.find(({ entry }) => entry.id === 'freeze')?.temporary).toBeUndefined()
  })

  it('reserva uma só Concentração para o efeito extracurricular e restaura a informação exportada', () => {
    const learned = applyPlayAction(studying, currentSheet(studying), learn)
    const upgraded = { ...conjure, delivery: 'cube', deliveryMana: 2, extra: 'light', focus: true }
    const cast = applyPlayAction(learned, currentSheet(learned), upgraded)
    expect(cast).toMatchObject({ mana: 7, studyDice: [0, 0, 0, 0], focuses: ['ward', 'freeze'],
      wizard: { focused: [{ spell: 'freeze', extra: 'light' }] } })
    expect(isPlayState(JSON.parse(JSON.stringify(cast)))).toBe(true)
    expect(isPlayState({ ...cast, wizard: { ...cast.wizard, focused: [{ spell: 'ward', extra: 'ward' }] } })).toBe(false)
    expect(playResources(cast, currentSheet(cast)).focuses[1].additionalEffect?.id).toBe('light')
    const payload = JSON.parse(serializeSheet({ ...wizard, play: cast }, true))
    expect(payload.recursos.feiticosEmConcentracao[1]).toMatchObject({ id: 'freeze', efeitoAdicional: { id: 'light', nome: 'Light' } })
    expect(payload.magia.feiticos.find(({ id }: { id: string }) => id === 'freeze')).toMatchObject({ origem: 'Page Master', temporario: true })
    expect(serializeMarkdown({ ...wizard, play: cast }, true)).toContain('Freeze + Light')
    for (const action of [{ ...upgraded, outcome: 'failed' } as const, { ...upgraded, extra: 'invalid' }]) {
      expect(applyPlayAction(learned, currentSheet(learned), action)).toBe(learned)
    }
    expect(applyPlayAction({ ...learned, mana: 0 }, currentSheet(learned), upgraded).mana).toBe(0)
    expect(applyPlayAction(learned, currentSheet(learned), { ...upgraded, outcome: 'failed', focus: false, extra: undefined })).toMatchObject({
      mana: 7, studyDice: learned.studyDice, focuses: ['ward'],
    })
  })

  it('permite o básico de um feitiço desconhecido no nível 10 e aplica as regras normais de Concentração', () => {
    const blindCast = { ...conjure, delivery: 'cube', focus: true }
    expect(applyPlayAction(studying, deriveCharacter(advancedPlayClass('wizard', 9)), blindCast)).toBe(studying)
    expect(applyPlayAction(studying, currentSheet(studying), { ...blindCast, deliveryMana: 2 })).toBe(studying)
    const dazed: PlayState = { ...studying, conditions: ['dazed'] }
    expect(applyPlayAction(dazed, currentSheet(dazed), blindCast)).toBe(dazed)
    const cast = applyPlayAction(dazed, currentSheet(dazed), { ...blindCast, usesAction: true })
    expect(cast).toMatchObject({ mana: 7, wizard: { focused: [{ spell: 'freeze', unknown: true }] } })
    const sheet = currentSheet(cast)
    const later = applyPlayAction(cast, sheet, { type: 'next-shift' })
    expect(playResources(later, sheet).focuses.map(({ id }) => id)).toEqual(['ward', 'freeze'])
    const damaged = applyPlayAction(later, sheet, { type: 'damage', amount: 5 })
    expect(playResources(damaged, sheet).focuses).toEqual([])
    expect(damaged.wizard?.focused).toEqual([])
  })

  it('cobra Glifo no preparo e Imbuir ao atingir os alvos, com limite de conjuração', () => {
    const apprentice = deriveCharacter(advancedPlayClass('wizard', 1))
    const base = { ...conjure, spell: 'burn' }
    const placed = applyPlayAction(studying, apprentice, { ...base, delivery: 'glyph', phase: 'prepare', mode: undefined,
      preparation: { label: 'Alpendre', clearSpace: true } })
    expect(placed).toMatchObject({ mana: 2, preparedSpells: { entries: [{ id: 1, spell: 'burn' }] } })
    expect(spellCastPreview(placed, apprentice, { ...base, delivery: 'glyph', phase: 'trigger', preparation: { id: 1 } })?.total).toBe(0)
    const imbued = applyPlayAction(studying, apprentice, { ...base, delivery: 'imbue', phase: 'prepare', mode: undefined,
      preparation: { label: 'Lança da aliada' } })
    expect(imbued).toMatchObject({ mana: 4, preparedSpells: { entries: [{ id: 1, spell: 'burn', delivery: 'imbue' }] } })
    const trigger = { ...base, delivery: 'imbue', phase: 'trigger', preparation: { id: 1 } } as const
    expect(spellCastPreview(imbued, apprentice, { ...trigger, targets: 3 })?.total).toBe(3)
    expect(spellCastPreview(imbued, apprentice, { ...trigger, targets: 8 })).toBeUndefined()
    expect(spellCastPreview(imbued, apprentice, { ...trigger, targets: 0 })).toBeUndefined()
  })

  it('confere patamares, 12.096 combinações de Mana e o desconto de Afinidade mágica', () => {
    expect([1, 3, 4, 8, 12].map(wizardDeliveryDiscount)).toEqual([0, 0, 1, 2, 3])
    const shapes = [['aura', 2], ['cone', 2], ['cube', 1], ['line', 2], ['remote', 0], ['sphere', 2]] as const
    for (let level = 1; level <= 14; level++) {
      for (const [delivery, base] of shapes) {
        for (let deliveryMana = 0; deliveryMana <= 11; deliveryMana++) {
          for (let damageMana = 0; damageMana <= 11; damageMana++) {
            const cost = spellCastCost({ ...conjure, spell: 'burn', delivery, mode: 'both', deliveryMana, damageMana },
              { deliveryDiscount: wizardDeliveryDiscount(level) })
            const expected = base + Math.max(0, deliveryMana - Math.floor(level / 4)) + damageMana + 1
            expect(cost?.total).toBe(delivery === 'cone' && deliveryMana % 2 ? undefined : expected)
          }
        }
      }
    }
    const elf = deriveCharacter({ ...wizard, ancestry: 'elf', resistance: '', ancestryTraining: 'detect', spells: { ...wizard.spells, elf: 'freeze' } })
    const attuned = { ...conjure, delivery: 'cube', deliveryMana: 2, attuned: true }
    const cast = applyPlayAction(studying, elf, attuned)
    expect(cast).toMatchObject({ mana: 8, attunedUsed: true })
    expect(applyPlayAction(cast, elf, attuned)).toBe(cast)
    const next = applyPlayAction(cast, elf, { type: 'resolve-round', round: 0, elapsed: 1, effects: [] })
    expect(spellCastPreview(next, elf, attuned)?.total).toBe(0)
  })
})
