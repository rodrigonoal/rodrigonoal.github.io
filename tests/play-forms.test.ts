import { describe, expect, it } from 'vitest'
import { beastForms } from '../src/domain/beast-play'
import { deriveCharacter } from '../src/domain/character'
import { roundsPer } from '../src/domain/condition-effects'
import { applyPlayAction, initialPlay, isPlayState, playResources, roundRequirements } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const druidDecisions = advancedPlayClass('druid', 10)
const druid = deriveCharacter(druidDecisions)
const junior = deriveCharacter(advancedPlayClass('druid', 1))
const cleric = deriveCharacter(advancedPlayClass('luminary', 6))
const elderCleric = deriveCharacter(advancedPlayClass('luminary', 10))
const act = (state: PlayState, action: PlayAction) => applyPlayAction(state, druid, action)
const clericAct = (state: PlayState, action: PlayAction) => applyPlayAction(state, cleric, action)
const alligator = 'alligator-crocodile'
const force = { type: 'druid-force', beast: alligator } as const
const focused = { type: 'druid-form', beast: alligator, duration: 'focus', mana: 1 } as const
const lethal = { type: 'damage', amount: Number.MAX_SAFE_INTEGER } as const
const rollForward = { type: 'resolve-round', round: 0, elapsed: 1, effects: [] } as const

describe('Metamorfose e Reviver em Jogar no Alpha 4', () => {
  it('limita as formas por Dados de Vida, espécie e duração e mantém os PV do Druida', () => {
    expect(druid.issues).toEqual([])
    expect(junior.issues).toEqual([])
    const state = { ...initialPlay, hp: 12, mana: 2 }
    expect(act(state, { ...focused, beast: alligator + '-giant' })).toBe(state)
    expect(act(state, { ...focused, mana: 3 })).toBe(state)
    expect(applyPlayAction(state, junior, focused)).toBe(state)
    const weakForm = { ...focused, beast: 'badger', duration: 'continual' } as const
    expect(applyPlayAction(state, junior, weakForm)).toBe(state)
    expect(playResources({ ...state, beastForm: { beast: 'badger', duration: 'continual' } }, junior).beast).toBeUndefined()
    const cast = act(state, focused)
    expect(cast).toMatchObject({ hp: 12, mana: 1, focuses: ['polymorph'], beastForm: { beast: alligator, duration: 'focus' } })
    expect(playResources(cast, druid)).toMatchObject({ hp: 12, maxHp: druid.hp, armor: 2, speed: 30, beast: { id: alligator } })
    expect(isPlayState(JSON.parse(JSON.stringify(cast)))).toBe(true)
    expect(isPlayState({ ...cast, beastForm: { ...cast.beastForm, beast: 'inventada' } })).toBe(false)
  })

  it('mantém a Concentração da própria forma sem Mana e encerra com 5 de dano, novo foco ou Paralisado', () => {
    const state = { ...initialPlay, hp: 12, mana: 1, conditions: ['dazed'] } satisfies PlayState
    expect(act(state, focused)).toBe(state)
    const cast = act(state, { ...focused, usesAction: true })
    expect(act(cast, { type: 'maintain-focus', outcome: 'mana', spell: 'polymorph', usesAction: true })).toBe(cast)
    expect(act(cast, { type: 'damage', amount: 4 }).beastForm?.beast).toBe(alligator)
    expect(act(cast, { type: 'damage', amount: 5 }).beastForm).toBeUndefined()
    expect(act(cast, { type: 'focus', spell: 'burn', usesAction: true }).beastForm).toBeUndefined()
    expect(act(cast, { type: 'add-condition', id: 'paralyzed' }).beastForm).toBeUndefined()
    const changed = act(cast, { ...focused, duration: 'continual', mana: 0 })
    expect(changed.focuses).toBeUndefined()
    expect(act(changed, { type: 'damage', amount: 5 }).beastForm?.beast).toBe(alligator)
    expect(act(changed, { type: 'end-form' }).beastForm).toBeUndefined()
  })

  it('encerra a forma de uma rodada no avanço do tempo e aplica a imunidade do Texugo', () => {
    const affected: PlayState = { ...initialPlay, conditions: ['sickened'],
      effects: [{ id: 'sickened', source: 'Veneno', duration: { kind: 'rounds', remaining: 2 }, damage: 'table' }],
    }
    const cast = act(affected, { ...focused, beast: 'badger', duration: 'round', mana: 0 })
    const current = playResources(cast, druid)
    expect(current).toMatchObject({ immune: ['sickened'], armor: 0, speed: 25 })
    expect(current.conditions.has('sickened')).toBe(false)
    expect(roundRequirements(cast, current).maxElapsed).toBe(1)
    expect(act(cast, { type: 'add-condition', id: 'sickened' })).toBe(cast)
    const ended = act(cast, { ...rollForward, effects: [] })
    expect(ended.beastForm).toBeUndefined()
    expect(ended.effects?.[0].duration).toEqual({ kind: 'rounds', remaining: 1 })
    expect(playResources(ended, druid).conditions.has('sickened')).toBe(true)
    expect(playResources(ended, druid).armor).toBe(druid.gear.armorRating)
  })

  it('usa os PV e a velocidade da variante escolhida no bloco de Cão', () => {
    const down = act({ ...initialPlay, hp: 1 }, lethal)
    const small = act(down, { type: 'druid-force', beast: 'dog-small' })
    const medium = act(down, { type: 'druid-force', beast: 'dog-medium' })
    expect(playResources(small, druid)).toMatchObject({ hp: 1, speed: 30, beast: { size: 'Small' } })
    expect(playResources(medium, druid)).toMatchObject({ hp: 4, speed: 40, beast: { size: 'Medium' } })
  })

  it('mantém Vigor incansável e os usos da Jornada durante a forma de fera', () => {
    const tireless = deriveCharacter({ ...druidDecisions, perks: { initial: { id: 'endless-stamina' } } })
    expect(tireless.issues).toEqual([])
    const fall = applyPlayAction({ ...initialPlay, hp: 1, fatigue: 4 }, tireless, lethal)
    const beast = applyPlayAction(fall, tireless, force)
    expect(playResources(beast, tireless).rushBlocked).toBe(false)
    const paused = applyPlayAction(beast, tireless, { type: 'breather', food: false, stamina: true })
    expect(paused).toMatchObject({ fatigue: 3, staminaUsed: true, forceUsed: true, beastForm: { beast: alligator } })
    const shifted = applyPlayAction(paused, tireless, { type: 'next-shift' })
    expect(shifted).toMatchObject({ staminaUsed: true, forceUsed: undefined, beastForm: { beast: alligator } })
  })

  it('resolve Força da natureza uma vez por Jornada e respeita os limites da Proteção do Enredo', () => {
    const state = { ...initialPlay, hp: 1, luck: 4, plotArmor: true }
    expect(applyPlayAction(state, junior, lethal).forcePending).toBeUndefined()
    const down = act(state, lethal)
    expect(down).toMatchObject({ hp: 0, forcePending: true, plotArmorPending: true })
    expect(act(down, { type: 'revive', amount: 20 })).toBe(down)
    expect(act(down, { ...force, beast: alligator + '-giant' })).toBe(down)
    const protectedByPlot = act(down, { type: 'plot-armor' })
    expect(protectedByPlot).toMatchObject({ hp: 3, luck: 3, forcePending: undefined })
    const downAgain = act(protectedByPlot, lethal)
    const revived = act(downAgain, force)
    expect(revived).toMatchObject({ hp: 13, luck: 3, forceUsed: true, forcePending: undefined, plotArmorPending: false })
    expect(act(revived, force)).toBe(revived)
    const exhausted = act(revived, lethal)
    expect(exhausted.forcePending).toBeFalsy()
    expect(act(exhausted, force)).toBe(exhausted)
    const nextShift = act(revived, { type: 'next-shift' })
    expect(act(nextShift, lethal).forcePending).toBe(true)
    const noHpPool = act({ ...state, fatigue: 4 }, { type: 'fatigue', delta: 1 })
    expect(noHpPool).toMatchObject({ hp: 0, fatigue: 5 })
    expect(noHpPool.forcePending).toBeFalsy()
    expect(act(noHpPool, force)).toBe(noHpPool)
    const exported = JSON.parse(serializeSheet({ ...druidDecisions, play: revived }))
    expect(exported.recursos).toMatchObject({ armadura: 2, formaDeFera: { id: alligator, duracao: 'continual' } })
    expect(exported.movimento.efetivoPes).toBe(30)
    expect(serializeMarkdown({ ...druidDecisions, play: revived })).toContain('Forma de fera · Jacaré ou crocodilo')
  })

  it('recarrega Reviver um dia após o uso e resolve a Fadiga com Doador de vida a partir do nível 10', () => {
    expect(cleric.issues).toEqual([])
    expect(elderCleric.issues).toEqual([])
    const start = { ...initialPlay, hp: 1, fatigue: 3, mana: 3, luck: 4 }
    const revived = clericAct(start, lethal)
    expect(revived).toMatchObject({ hp: 1, fatigue: 3, mana: 3, luck: 4, revivifyUsed: true, revivifyRounds: roundsPer.day })
    expect(clericAct(clericAct(revived, { type: 'next-shift' }), lethal).hp).toBe(0)
    expect(clericAct(clericAct(revived, { type: 'next-day' }), lethal).hp).toBe(0)
    const lastRound = clericAct(revived, { ...rollForward, elapsed: roundsPer.day - 1 })
    expect(lastRound.revivifyRounds).toBe(1)
    expect(clericAct(lastRound, lethal).hp).toBe(0)
    const ready = clericAct(lastRound, { ...rollForward, round: roundsPer.day - 1 })
    expect(clericAct(ready, lethal)).toMatchObject({ hp: 1, revivifyRounds: roundsPer.day })
    const down = clericAct({ ...start, plotArmor: true }, lethal)
    expect(down).toMatchObject({ hp: 0, plotArmorPending: true })
    expect(clericAct(down, { type: 'accept-death' })).toMatchObject({ hp: 1, revivifyUsed: true })
    expect(clericAct(down, { type: 'plot-armor' })).toMatchObject({ hp: 3, luck: 3, plotArmorPending: false })
    const gainFatigue = { type: 'fatigue', delta: 1 } as const
    expect(clericAct({ ...start, fatigue: 4 }, gainFatigue)).toMatchObject({ hp: 0, fatigue: 5, revivifyUsed: true })
    expect(applyPlayAction({ ...start, fatigue: 4 }, elderCleric, gainFatigue)).toMatchObject({ hp: 1, fatigue: 4, revivifyUsed: true })
  })

  it('preserva os limites de volta à vida em 10.000 sequências de dano com formas variadas', () => {
    const eligible = beastForms.filter(({ hd }) => hd <= 13)
    for (let index = 0; index < 10_000; index++) {
      const beast = eligible[index % eligible.length]
      const luck = index % 8
      const state = { ...initialPlay, hp: 1, luck, fatigue: index % 5, plotArmor: index % 2 === 0 }
      const down = act(state, lethal)
      const raised = act(down, { type: 'druid-force', beast: beast.id })
      const current = playResources(raised, druid)
      if (current.hp !== Math.min(druid.hp!, Number(beast.hp)) || current.luck !== luck || current.beast?.id !== beast.id
        || !Number.isSafeInteger(current.armor) || !Number.isSafeInteger(current.speed)
        || raised.plotArmorPending || !raised.forceUsed || !isPlayState(raised)) throw Error(`Forma inválida na queda ${index}`)
      const second = act(raised, lethal)
      if (!playResources(second, druid).dead || second.forcePending || second.beastForm) throw Error(`Uso repetido na queda ${index}`)
    }
  })
})
