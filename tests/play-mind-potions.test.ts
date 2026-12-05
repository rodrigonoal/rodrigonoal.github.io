import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { controlTargets } from '../src/domain/mind-potions'
import type { ControlFocus } from '../src/domain/mind-potions'
import { applyCharacterPlay as act, applyPlayAction, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const esp = { type: 'utility-potion', potion: { family: 'esp' } } as const
const clairvoyance = { ...esp, potion: { family: 'clairvoyance' } } as const
const clairaudience = { ...esp, potion: { family: 'clairaudience' } } as const
const person = { ...esp, potion: { family: 'control-person' } } as const
const beast = { ...esp, potion: { family: 'control-beast' } } as const
const focus = { type: 'focus-esp' } as const
const release = { type: 'end-potion-focus' } as const
const time = (round: number, elapsed: number, potionFocus?: 'action' | 'end'): PlayAction =>
  ({ type: 'resolve-round', round, elapsed, effects: [], potionFocus })
const current = (state: Decisions) => playResources(state.play ?? initialPlay, deriveCharacter(state))
const ward = { id: 1, count: 1, self: true, unwilling: false, focus: 'ward' }
const personTarget: ControlFocus = { family: 'control-person', target: 'human', label: 'Capitã' }
const control = { type: 'control-potion-target', target: personTarget, visible: true, outcome: 'passed' } as const

describe('Poções de percepção e controle durante a sessão no Alpha 4', () => {
  it('desconta as doses da carga e mantém sentidos passivos com prazos independentes e Concentração já existente', () => {
    const wizard: Decisions = { ...advancedPlayClass('wizard', 4), play: { ...initialPlay, hp: 18, mana: 4, focuses: ['light'] } }
    expect(act(wizard, { ...clairaudience, carried: true })).toBe(wizard)
    const supplied = act(wizard, { type: 'receive-supply', id: 'potion-clairaudience', quantity: 1 })
    const hearing = act(supplied, { ...clairaudience, carried: true })
    expect(hearing.play?.supplies?.['potion-clairaudience']).toMatchObject({ usedReceived: 1 })
    const both = act(act(hearing, time(0, 10)), clairvoyance)
    expect(current(both).focuses.map(({ id }) => id)).toEqual(['light'])
    expect(current(both).potions.mindPotions.map(({ family, remaining }) => [family, remaining]))
      .toEqual([['clairaudience', 350], ['clairvoyance', 360]])
    expect(current(act(both, time(10, 350))).potions.mindPotions.map(({ family, remaining }) => [family, remaining]))
      .toEqual([['clairvoyance', 10]])
    expect(serializeMarkdown(both, true)).toContain('Dense stone and metal block this sense.')
  })

  it('ativa Telepatia sem Mana, substitui feitiços do Mago e retoma o sentido enquanto a dose durar', () => {
    const wizard: Decisions = { ...advancedPlayClass('wizard', 4), play: { ...initialPlay, hp: 18, mana: 4,
      focuses: ['ward', 'light'], wards: { next: 2, entries: [ward] },
    } }
    const consumed = act(wizard, esp)
    expect(current(consumed).focuses.map(({ id }) => id)).toEqual(['ward', 'light'])
    const telepathy = act(consumed, focus)
    expect(telepathy.play).toMatchObject({ potionFocus: { family: 'esp' }, mana: 4, wards: { entries: [] } })
    expect(current(telepathy).focuses).toEqual([])
    const reduced = act(telepathy, { type: 'receive-damage', source: 'attack', kind: 'other', total: 5, dice: 1 })
    expect(reduced.play).toMatchObject({ hp: 14, potionFocus: { family: 'esp' } })
    const afterSmallHits = [4, 4].reduce((state, amount) => act(state, { type: 'damage', amount }), telepathy)
    expect(current(afterSmallHits).potionFocus?.family).toBe('esp')
    const interrupted = act(afterSmallHits, { type: 'damage', amount: 5 })
    expect(interrupted.play).toMatchObject({ hp: 5, utilityPotions: { esp: 360 } })
    expect(current(interrupted).potionFocus).toBeUndefined()
    const restarted = act(interrupted, focus)
    expect(current(restarted).potionFocus?.family).toBe('esp')
    const prepared = act(restarted, { type: 'cast-spell', spell: 'light', delivery: 'glyph', phase: 'prepare',
      outcome: 'passed', preparation: { label: 'Entrada', duration: 'focus', clearSpace: true } })
    expect(current(prepared).preparedFocuses).toHaveLength(1)
    expect(current(prepared).potionFocus).toBeUndefined()
    expect(current(act(prepared, focus)).preparedFocuses).toHaveLength(0)
    expect(act(act(restarted, time(0, 360)), focus).play?.potionFocus).toBeUndefined()
  })

  it('aplica Vontade uma vez a um alvo visível, conserva o efeito em uma falha e registra Hostil quando o controle acaba', () => {
    const started = act(act(act(buyer, esp), focus), person)
    const noSight = { ...control, visible: false }
    const wrongTarget = { ...control, target: { ...personTarget, target: 'undead' } } as const
    expect(act(started, noSight)).toBe(started)
    expect(act(started, wrongTarget)).toBe(started)
    const failed = act(started, { ...control, outcome: 'failed' })
    expect(failed.play).toMatchObject({ controlAttempts: ['control-person'], potionFocus: { family: 'esp' } })
    expect(act(failed, control)).toBe(failed)
    const immune = act(started, { ...control, outcome: 'immune' })
    expect(immune.play).toMatchObject({ controlAttempts: ['control-person'], potionFocus: { family: 'esp' } })
    expect(act(immune, control)).toBe(immune)
    const refreshed = act(failed, person)
    const bound = act(refreshed, control)
    expect(bound.play?.potionFocus).toEqual(personTarget)
    const exported = JSON.parse(serializeSheet(bound))
    expect(exported.recursos).toMatchObject({ concentracaoDePocao: { id: 'control-person', alvo: 'Capitã', tipoDeAlvo: 'human' } })
    expect(serializeMarkdown(bound)).toContain('Capitã · Encantado')
    const released = act(bound, release)
    expect(released.play?.lastHostile).toEqual(personTarget)
    expect(act(released, control)).toBe(released)
    expect(serializeMarkdown(released, true)).toContain('**Control ended** · Capitã · Hostile')
    const dismissed = act(released, { type: 'dismiss-hostile' })
    expect(dismissed.play?.lastHostile).toBeUndefined()
    const lateControl = act(act(refreshed, time(0, 359)), control)
    const after = act(lateControl, time(359, 1))
    expect(after.play).toMatchObject({ lastHostile: personTarget, utilityPotions: undefined, potionFocus: undefined, controlAttempts: undefined })
    expect(isPlayState(JSON.parse(JSON.stringify(after.play)))).toBe(true)
  })

  it('combina Controle e ESP em Mistura e exige a ação de manter Concentração enquanto Atordoado', () => {
    const alchemist: Decisions = { ...advancedPlayClass('alchemist', 6), play: { ...initialPlay, hp: 10,
      alchemy: { mixtures: [{ id: 0, items: ['potion-control-beast', 'potion-esp'] }] },
    } }
    const mixed = act(alchemist, { type: 'use-mixture', id: 0, self: [undefined, undefined] })
    expect(mixed.play?.utilityPotions).toMatchObject({ 'control-beast': 360, esp: 360 })
    const dazed = act(mixed, { type: 'add-condition', id: 'dazed' })
    expect(act(dazed, focus)).toBe(dazed)
    const sensing = act(dazed, { ...focus, usesAction: true })
    expect(act(sensing, { type: 'rest' })).toBe(sensing)
    expect(act(sensing, time(0, 1))).toBe(sensing)
    expect(act(sensing, time(0, 6, 'action'))).toBe(sensing)
    expect(current(act(sensing, time(0, 1, 'action'))).potionFocus?.family).toBe('esp')
    const beastControl: PlayAction = { ...control, target: { family: 'control-beast', target: 'beast', label: 'Lobo' }, usesAction: true }
    const bound = act(sensing, beastControl)
    const ended = act(bound, time(0, 1, 'end'))
    expect(ended.play?.lastHostile?.label).toBe('Lobo')
    const stunned = act(bound, { type: 'add-condition', id: 'paralyzed' })
    expect(stunned.play?.lastHostile?.label).toBe('Lobo')
    expect(stunned.play?.potionFocus).toBeUndefined()
    const enraged = act(bound, { ...esp, potion: { family: 'anger', rank: 1 } })
    expect(enraged.play?.lastHostile?.label).toBe('Lobo')
    expect(current(enraged).potionFocus).toBeUndefined()
    expect(act(dazed, { ...beastControl, usesAction: false })).toBe(dazed)
  })

  it('valida o conjunto exato de alvos de Controle e 8.192 transições com reposição, perda de foco e expiração', () => {
    expect(controlTargets).toEqual({ 'control-beast': ['beast'], 'control-person': ['dwarf', 'elf', 'human', 'goblin'],
      'control-monster': ['dragon', 'plant', 'giant', 'undead'] })
    const sheet = deriveCharacter(buyer)
    const action = { ...control, target: { family: 'control-beast', target: 'beast' } } as const
    for (let encounter = 0; encounter < 1024; encounter++) {
      let state: PlayState = initialPlay
      let round = 0
      let espEndsAt = 0
      let controlEndsAt = 0
      let alreadyTried = false
      let active: 'esp' | 'control-beast' | undefined
      let random = encounter + 1
      for (let step = 0; step < 8; step++) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        let command: PlayAction
        switch ((random >>> 28) % 6) {
          case 0:
            command = esp
            espEndsAt = round + 360
            break
          case 1:
            command = beast
            controlEndsAt = round + 360
            alreadyTried = false
            if (active === 'control-beast') active = undefined
            break
          case 2:
            command = focus
            if (round < espEndsAt) active = 'esp'
            break
          case 3:
            command = action
            if (round < controlEndsAt && !alreadyTried) {
              active = 'control-beast'
              alreadyTried = true
            }
            break
          case 4:
            command = release
            active = undefined
            break
          default: {
            const elapsed = 1 + random % 420
            command = time(round, elapsed)
            round += elapsed
            if (round >= controlEndsAt) alreadyTried = false
            if (active === 'esp' && round >= espEndsAt || active === 'control-beast' && round >= controlEndsAt) active = undefined
          }
        }
        state = JSON.parse(JSON.stringify(applyPlayAction(state, sheet, command)))
        expect(isPlayState(state)).toBe(true)
        expect(state.potionFocus?.family).toBe(active)
        expect(state.controlAttempts?.includes('control-beast') ?? false).toBe(alreadyTried)
      }
    }
    expect(isPlayState({ ...initialPlay, potionFocus: { family: 'esp' } })).toBe(false)
    expect(isPlayState({ ...initialPlay, utilityPotions: { esp: 1 }, focuses: ['light'], potionFocus: { family: 'esp' } })).toBe(false)
  })
})
