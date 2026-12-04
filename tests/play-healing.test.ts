import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { isLifeRoll } from '../src/domain/healing-play'
import type { HealingAction, LifeRevivalAction } from '../src/domain/healing-play'
import { applyPlayAction, healingPreview, initialPlay, isPlayState, playResources, roundRequirements } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const elder = advancedPlayClass('luminary', 10)
const sheet = deriveCharacter(elder)
const novice = deriveCharacter(advancedPlayClass('luminary', 1))
const sixth = deriveCharacter(advancedPlayClass('luminary', 6))
const act = (state: PlayState, action: PlayAction) => applyPlayAction(state, sheet, action)
const injured: PlayState = { ...initialPlay, hp: 2, mana: 4 }
const own = { type: 'self' } as const
const ally = { type: 'other', missing: 2, sickened: false } as const
const spell: HealingAction = {
  type: 'apply-healing', target: own, cure: [],
  source: { type: 'life', mana: 3, healingMana: 1, roll: { dice: 3, total: 9 } },
}
const table: HealingAction = { type: 'apply-healing', target: ally, source: { type: 'table', amount: 5 }, cure: [], bonus: true }
const revive: LifeRevivalAction = { type: 'revive-with-life', mana: 1, fatigue: 2, age: 'last-turn', diedFromDamage: true }

describe('Reviver e curas de classe do Alpha 4', () => {
  it('cobra uma única conjuração, reutiliza o resultado para outros alvos e aplica Enjoado a cada dado', () => {
    expect(sheet.issues).toEqual([])
    expect(sheet.countPerk('assured-healer')).toBe(1)
    const state: PlayState = { ...injured, conditions: ['sickened'] }
    const first = act(state, { ...spell, target: { ...ally, sickened: true } })
    expect(first).toMatchObject({ mana: 1, hp: 2, healing: { life: { roll: { dice: 3, total: 9 }, selfApplied: false } } })
    expect(healingPreview(state, sheet, { ...spell, target: { ...ally, sickened: true } })).toMatchObject({ base: 3, restored: 2, excess: 1 })
    const another: HealingAction = { ...spell, source: { type: 'same-life' }, target: own }
    const self = act(first, another)
    expect(self).toMatchObject({ mana: 1, hp: 5, healing: { life: { selfApplied: true } } })
    expect(act(self, another)).toBe(self)
    expect(act(self, spell)).toBe(self)
    expect(isPlayState(JSON.parse(JSON.stringify(self)))).toBe(true)
    expect(healingPreview(self, sheet, { ...another, target: { ...ally, missing: 20 } })).toMatchObject({ base: 9, restored: 9, paid: 0 })
  })

  it('valida os totais de dados normais e explosivos e impede custo excedente ou conjuração sem mãos disponíveis', () => {
    expect(isLifeRoll({ dice: 1, total: 1 }, 1, false, false)).toBe(true)
    expect(isLifeRoll({ dice: 2, total: 7 }, 1, false, false)).toBe(false)
    expect(isLifeRoll({ dice: 1, total: 1 }, 1, true, true)).toBe(false)
    expect(isLifeRoll({ dice: 2, total: 7 }, 1, true, false)).toBe(true)
    expect(isLifeRoll({ dice: 2, total: 12 }, 1, true, false)).toBe(false)
    expect(isLifeRoll({ dice: 2, total: 12 }, 1, true, true)).toBe(true)
    for (const [mana, healingMana] of [[5, 1], [1, 2], [3, 0]]) {
      expect(act(injured, { ...spell, source: { type: 'life', mana, healingMana, roll: { dice: 3, total: 9 } } })).toBe(injured)
    }
    const loaded = deriveCharacter({ ...elder, purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] })
    expect(playResources(injured, loaded).canCast).toBe(false)
    expect(applyPlayAction(injured, loaded, spell)).toBe(injured)
    expect(applyPlayAction(injured, loaded, revive)).toBe(injured)
  })

  it('confere o validador de somas contra faces possíveis de cada dado de cura', () => {
    for (const [assured, radiant] of [[false, false], [true, false], [true, true], [false, true]] as const) {
      for (let base = 1; base <= 4; base++) {
        for (let extra = 0; extra <= 5; extra++) {
          const endingFaces = assured ? [2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6]
          const explosionFaces = [...(assured ? [1] : []), ...(radiant ? [6] : [])]
          const faces = [...Array.from({ length: base }, () => endingFaces), ...Array.from({ length: extra }, () => explosionFaces)]
          const reachable = faces.reduce((sums, die) => new Set([...sums].flatMap((sum) => die.map((face) => sum + face))), new Set([0]))
          for (let total = 0; total <= 6 * (base + extra) + 1; total++) {
            expect(isLifeRoll({ dice: base + extra, total }, base, assured, radiant)).toBe(reachable.has(total))
          }
        }
      }
    }
  })

  it('aplica Cura excedente uma vez por ação e transfere uma vez por turno, inclusive a si mesmo', () => {
    const overflow: HealingAction = { ...table, overflow: 'self' }
    expect(healingPreview(injured, sheet, overflow)).toMatchObject({ total: 10, restored: 2, excess: 8, redirected: 8 })
    const first = act(injured, overflow)
    expect(first).toMatchObject({ hp: 10, mana: 4, healing: { bonusUsed: true, overflowUsed: true } })
    expect(act(first, table)).toBe(first)
    const action = act(first, { type: 'next-healing-action' })
    expect(healingPreview(action, sheet, table)?.total).toBe(10)
    expect(act(action, overflow)).toBe(action)
    const foreignTurn = act(action, { type: 'next-other-turn' })
    expect(act(foreignTurn, overflow).hp).toBe(18)
    const full = { ...initialPlay, hp: sheet.hp! - 1 }
    expect(act(full, overflow).hp).toBe(sheet.hp)
    expect(applyPlayAction(injured, novice, table)).toBe(injured)
    const caps = JSON.parse(serializeSheet({ ...elder, play: first })).recursos
    expect(caps.limitesDeRecuperacao).toContain('Cura excedente transferida no turno')
  })

  it('remove as condições elegíveis somente se houver PV recuperados, com o limite do nível', () => {
    const state: PlayState = { ...injured, conditions: ['sickened', 'prone'],
      effects: [{ id: 'blinded', source: 'Feitiço', duration: { kind: 'rounds', remaining: 2 } }] }
    const selected: HealingAction = { ...spell, bonus: true, cure: ['sickened', 'blinded'] }
    expect(applyPlayAction(state, sixth, selected)).toBe(state)
    expect(act(state, { ...selected, cure: ['sickened', 'sickened'] })).toBe(state)
    expect(act(state, { ...selected, cure: ['paralyzed'] })).toBe(state)
    const cured = act(state, selected)
    expect(cured).toMatchObject({ hp: 10, conditions: ['prone'], effects: [] })
    const full = { ...state, hp: sheet.hp! }
    expect(act(full, selected)).toBe(full)
    const allNegated: HealingAction = { ...spell, source: { type: 'life', mana: 1, healingMana: 1, roll: { dice: 1, total: 2 } } }
    expect(act(state, { ...allNegated, cure: ['sickened'] })).toBe(state)
    expect(act(state, allNegated)).toMatchObject({ hp: 2, mana: 3, conditions: state.conditions })
  })

  it('admite o uso de Reviver com Cura aprimorada fora da classe de Clérigo', () => {
    const paladin = advancedPlayClass('revelator', 2)
    const healingPaladin = deriveCharacter({
      ...paladin, spells: { ...paladin.spells, 'class-2': 'life' }, perks: { initial: { id: 'assured-healer' } },
    })
    expect(healingPaladin.issues).toEqual([])
    expect(healingPaladin.countPerk('assured-healer')).toBe(1)
    const selected: HealingAction = { ...spell, source: { type: 'life', mana: 1, healingMana: 1, roll: { dice: 2, total: 7 } } }
    expect(applyPlayAction(injured, healingPaladin, selected)).toMatchObject({ hp: 9, mana: 3 })
    expect(applyPlayAction(injured, healingPaladin, { ...selected, bonus: true })).toBe(injured)
    const highest: HealingAction = { ...selected, source: { type: 'life', mana: 1, healingMana: 1, roll: { dice: 2, total: 12 } } }
    expect(applyPlayAction(injured, healingPaladin, highest)).toBe(injured)
  })

  it('rejeita morte sem dano, verifica a janela da reanimação e aplica Doador de vida só a partir do nível 10', () => {
    expect(act(injured, { ...revive, diedFromDamage: false })).toBe(injured)
    expect(applyPlayAction(injured, novice, { ...revive, age: 'within-hour' })).toBe(injured)
    const usual = applyPlayAction(injured, novice, { ...revive, mana: 0 })
    expect(usual).toMatchObject({ hp: 2, mana: 4, fatigue: 0, healing: { revived: { hp: 1, fatigue: 3 } } })
    const exhausted = applyPlayAction(injured, sixth, { ...revive, age: 'within-hour', fatigue: 4 })
    expect(exhausted.healing?.revived).toEqual({ hp: 0, fatigue: 5 })
    expect(act(injured, { ...revive, age: 'within-hour', fatigue: 5 }).healing?.revived).toEqual({ hp: 1, fatigue: 4 })
    expect(act(injured, revive).healing?.revived).toEqual({ hp: 1, fatigue: 2 })
  })

  it('recebe Reviver em outra ficha e conserva a causa da queda enquanto o alvo continua a 0 PV', () => {
    const target = deriveCharacter(advancedPlayClass('revelator', 2))
    const receive = { type: 'receive-life', lifeGiver: false, confirmed: true } as const
    const play = (state: PlayState, action: PlayAction) => applyPlayAction(state, target, action)
    const start = { ...injured, hp: 1, fatigue: 4 }
    const down = play(start, { type: 'damage', amount: 1 })
    expect(down).toMatchObject({ hp: 0, deathCause: 'damage' })
    expect(play(down, { ...receive, confirmed: false })).toBe(down)
    const exhausted = play(down, receive)
    expect(exhausted).toMatchObject({ hp: 0, fatigue: 5, mana: 4, deathCause: 'damage' })
    expect(play(exhausted, receive)).toBe(exhausted)
    const restored = play(exhausted, { ...receive, lifeGiver: true })
    expect(restored).toMatchObject({ hp: 1, fatigue: 4, mana: 4, deathCause: undefined })
    const priorDraft = { ...start, hp: 0, fatigue: 1 }
    expect(play(priorDraft, receive)).toMatchObject({ hp: 1, fatigue: 2 })
    const fatigueDeath = play(start, { type: 'fatigue', delta: 1 })
    expect(fatigueDeath.deathCause).toBe('fatigue')
    expect(play(fatigueDeath, { ...receive, lifeGiver: true })).toBe(fatigueDeath)
    const plotPending = play({ ...start, plotArmor: true }, { type: 'damage', amount: 1 })
    expect(play(plotPending, receive)).toBe(plotPending)
  })

  it('resolve reanimação focada no turno próprio, preserva a fila no turno alheio e cancela ao perder Concentração', () => {
    const dazed: PlayState = { ...injured, hp: 12, conditions: ['dazed'] }
    expect(act(dazed, { ...revive, focus: true })).toBe(dazed)
    const pending = act(dazed, { ...revive, focus: true, usesAction: true })
    expect(pending).toMatchObject({ mana: 3, focuses: ['life'], healing: { revived: { pending: true } } })
    expect(roundRequirements(pending, playResources(pending, sheet)).maxElapsed).toBe(1)
    expect(act(pending, revive)).toBe(pending)
    expect(act(pending, { type: 'next-other-turn' }).healing?.revived?.pending).toBe(true)
    expect(act(pending, { type: 'release-focus', spell: 'life' }).healing?.revived).toBeUndefined()
    expect(act(pending, { type: 'damage', amount: 5 }).healing?.revived).toBeUndefined()
    expect(act(pending, { type: 'damage', amount: 4 }).healing?.revived?.pending).toBe(true)
    expect(isPlayState({ ...pending, focuses: [] })).toBe(false)
    const loaded = JSON.parse(JSON.stringify(pending))
    expect(isPlayState(loaded)).toBe(true)
    expect(serializeMarkdown({ ...elder, play: pending }, true)).toContain('Life revival pending')
    const next = act(loaded, { type: 'resolve-round', round: 0, elapsed: 1, effects: [] })
    expect(next.healing?.revived).toEqual({ hp: 1, fatigue: 2, pending: undefined })
    expect(next.mana).toBe(3)
  })

  it('preserva os limites e a identidade do alvo em 10.000 conjurações com dados e aflições variados', () => {
    for (let index = 0; index < 10_000; index++) {
      const base = 1 + index % 8
      const extra = index % 20
      const dice = base + extra
      const total = 4 * base + extra * (index % 2 ? 6 : 1)
      const sickened = index % 3 === 0
      const missing = index % 15
      const state: PlayState = { ...initialPlay, mana: base, hp: 1 }
      const cast: HealingAction = {
        type: 'apply-healing', target: { type: 'other', missing, sickened }, cure: [],
        source: { type: 'life', mana: base, healingMana: base, roll: { dice, total } },
      }
      const preview = healingPreview(state, sheet, cast)
      const expected = Math.max(0, total - (sickened ? 2 * dice : 0))
      const after = act(state, cast)
      if (!preview || preview.restored !== Math.min(missing, expected) || preview.excess !== Math.max(0, expected - missing)
        || after.mana !== 0 || after.hp !== 1 || !isPlayState(after)) throw Error(`Cura inválida na conjuração ${index}`)
      const same: HealingAction = { ...cast, source: { type: 'same-life' }, target: own }
      const received = act(after, same)
      if (received.mana !== 0 || received.hp !== Math.min(sheet.hp!, 1 + total) || act(received, same) !== received) {
        throw Error(`Alvo duplicado ou Mana debitada na conjuração ${index}`)
      }
    }
  })
})
