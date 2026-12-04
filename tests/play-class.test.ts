import { describe, expect, it } from 'vitest'
import { confirmAdvance } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import { layingOnHands, overtunedThreshold, quickeningLimit, resolveOverpower } from '../src/domain/class-play'
import type { OverpowerRoll } from '../src/domain/class-play'
import { applyPlayAction, initialPlay, isPlayState, playResources, roundRequirements } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const sorcerer = advancedPlayClass('sorcerer', 1)
const sheet = deriveCharacter(sorcerer)
const elder = advancedPlayClass('sorcerer', 10)
const elderSheet = deriveCharacter(elder)
const act = (state: PlayState, action: PlayAction) => applyPlayAction(state, elderSheet, action)
const turn = (state: PlayState, overpower: OverpowerRoll[]) =>
  act(state, { type: 'resolve-round', round: state.rounds ?? 0, elapsed: 1, effects: [], overpower })

describe('Recursos de classe em Jogar no Alpha 4', () => {
  it('paga uma conjuração com Mana e PV, preserva a perda de máximo na cura e levanta o custo no Descanso', () => {
    expect(sheet.issues).toEqual([])
    expect(applyPlayAction(initialPlay, sheet, { type: 'sorcery-cast', mana: 2, hp: 2 })).toBe(initialPlay)
    const cast = applyPlayAction(initialPlay, sheet, { type: 'sorcery-cast', mana: 1, hp: 2 })
    expect(playResources(cast, sheet)).toMatchObject({ hp: 2, maxHp: 2, mana: 3 })
    const hit = applyPlayAction(cast, sheet, { type: 'damage', amount: 1 })
    const healed = applyPlayAction(hit, sheet, { type: 'heal', amount: 20 })
    expect(playResources(healed, sheet)).toMatchObject({ hp: 2, maxHp: 2 })
    expect(playResources(applyPlayAction(healed, sheet, { type: 'rest' }), sheet)).toMatchObject({ hp: 4, maxHp: 4, mana: 4 })
    const payload = JSON.parse(serializeSheet({ ...sorcerer, play: cast }))
    expect(payload.recursos).toMatchObject({ pv: { atual: 2, maximo: 2 }, feiticaria: { pvMaximosSacrificados: 2 } })
    expect(serializeMarkdown({ ...sorcerer, play: cast }, true)).toContain('Tap reduces Max HP by 2 until Rest')
  })

  it('vaporiza somente a conjuração fatal por Sacrifício vital e respeita os gatilhos da Proteção do Enredo', () => {
    const injured = { ...initialPlay, hp: 1, plotArmor: true }
    const cast = applyPlayAction(injured, sheet, { type: 'sorcery-cast', mana: 0, hp: 1 })
    expect(cast).toMatchObject({ hp: 0, sorcery: { vaporized: true }, plotArmorPending: false })
    expect(applyPlayAction(cast, sheet, { type: 'revive', amount: 4 })).toBe(cast)
    const ordinary = applyPlayAction(injured, sheet, { type: 'damage', amount: 1 })
    expect(ordinary.plotArmorPending).toBe(true)
    expect(ordinary.sorcery?.vaporized).toBeUndefined()
  })

  it('distingue Sacrifício vital de uma instância de dano para Concentração', () => {
    const focused = act({ ...initialPlay, hp: 12 }, { type: 'focus', spell: 'ward' })
    const paid = act(focused, { type: 'sorcery-cast', mana: 0, hp: 5 })
    expect(paid).toMatchObject({ hp: 7, focuses: ['ward'], sorcery: { spentHp: 5 } })
    expect(act(paid, { type: 'damage', amount: 5 })).toMatchObject({ hp: 2, focuses: undefined })
  })

  it('confere os patamares da Conjuração rápida e bloqueia a confirmação quando o movimento foi impedido', () => {
    expect([1, 2, 5, 6, 9, 10, 14].map(quickeningLimit)).toEqual([null, 0, 0, 1, 1, 2, 3])
    const second = deriveCharacter(advancedPlayClass('sorcerer', 2))
    const cast = { type: 'sorcery-cast', mana: 1, hp: 0, quicken: true } as const
    expect(applyPlayAction(initialPlay, second, cast)).toBe(initialPlay)
    const secret = deriveCharacter({ ...advancedPlayClass('sorcerer', 2), perks: { initial: { id: 'secret-of-mana' } } })
    expect(secret.issues).toEqual([])
    expect(playResources(initialPlay, secret)).toMatchObject({ castMax: 5, fastCastMax: 1 })
    expect(applyPlayAction(initialPlay, secret, cast).mana).toBe(9)
    expect(applyPlayAction(initialPlay, elderSheet, cast).mana).toBe(39)
    for (const id of ['restrained', 'dazed', 'incapacitated', 'berserk'] as const) {
      const affected = { ...initialPlay, conditions: [id] }
      expect(act(affected, cast)).toBe(affected)
    }
    const armed = deriveCharacter({ ...sorcerer, purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] })
    expect(applyPlayAction(initialPlay, armed, { type: 'sorcery-cast', mana: 1, hp: 0 })).toBe(initialPlay)
  })

  it('usa o primeiro dado para encerrar o Poder e o total para recuperar o máximo e ampliar os limites', () => {
    const cast = act({ ...initialPlay, hp: 5, conditions: ['sickened'] }, { type: 'sorcery-cast', mana: 1, hp: 2, empower: true })
    expect(cast).toMatchObject({ hp: 3, fatigue: 1, sorcery: { powers: [4], spentHp: 2 } })
    expect(turn(cast, [])).toBe(cast)
    expect(turn(cast, [{ first: 4, total: 8 }])).toBe(cast)
    const growing = turn(cast, [{ first: 4, total: 9 }])
    expect(growing).toMatchObject({ hp: 6, rounds: 1, sorcery: { spentHp: 0, powers: [4], burst: 9 } })
    expect(playResources(growing, elderSheet)).toMatchObject({ maxHp: elderSheet.hp, castMax: 21, fastCastMax: 11 })
    const last = turn(growing, [{ first: 1, total: 1 }])
    expect(last).toMatchObject({ hp: 6, sorcery: { powers: [], burst: 1 } })
    expect(playResources(turn(last, []), elderSheet)).toMatchObject({ castMax: 12, fastCastMax: 2 })
  })

  it('adia a morte por Fadiga da habilidade, deixa registrar o turno a 0 PV e vaporiza ao encerrar', () => {
    const risk = { ...initialPlay, hp: 5, fatigue: 4, plotArmor: true }
    const doomed = act(risk, { type: 'sorcery-cast', mana: 0, hp: 0, empower: true })
    expect(doomed).toMatchObject({ hp: 0, fatigue: 5, sorcery: { powers: [4], doomed: true } })
    expect(playResources(doomed, elderSheet)).toMatchObject({ dead: false, hp: 0, maxHp: 0 })
    expect(act(doomed, { type: 'rest' })).toBe(doomed)
    expect(act(doomed, { type: 'sorcery-cast', mana: 1, hp: 0, empower: true })).toBe(doomed)
    const next = turn(doomed, [{ first: 3, total: 3 }])
    expect(playResources(next, elderSheet)).toMatchObject({ hp: 3, maxHp: 3, dead: false })
    const end = turn(next, [{ first: 1, total: 1 }])
    expect(end).toMatchObject({ hp: 0, sorcery: { vaporized: true, powers: [] }, plotArmorPending: false })
    expect(isPlayState(JSON.parse(JSON.stringify(end)))).toBe(true)
    expect(playResources(end, elderSheet).dead).toBe(true)
  })

  it('adia custo letal de uma habilidade própria e permite dano comum matar durante o Poder', () => {
    const powered = act({ ...initialPlay, hp: 3 }, { type: 'sorcery-cast', mana: 0, hp: 0, empower: true })
    const blood = act(powered, { type: 'sorcery-cast', mana: 0, hp: 3 })
    expect(playResources(blood, elderSheet).dead).toBe(false)
    expect(blood.sorcery?.doomed).toBe(true)
    expect(act(powered, { type: 'damage', amount: 3, fromAbility: true }).sorcery?.doomed).toBe(true)
    const enemy = act({ ...powered, plotArmor: true }, { type: 'damage', amount: 3 })
    expect(enemy).toMatchObject({ plotArmorPending: true, sorcery: { powers: [] } })
    expect(playResources(enemy, elderSheet).dead).toBe(true)
  })

  it('gasta 1 Mana em Imposição de mãos, cresce até d12 e aplica imunidades ao chegar ao nível 6', () => {
    expect([2, 6, 10, 14, 18, 22].map((level) => layingOnHands(level))).toEqual([
      { sides: 4, modifier: 2 }, { sides: 6, modifier: 6 }, { sides: 8, modifier: 10 },
      { sides: 10, modifier: 14 }, { sides: 12, modifier: 18 }, { sides: 12, modifier: 23 },
    ])
    const second = deriveCharacter(advancedPlayClass('revelator', 2))
    const injured = { ...initialPlay, hp: 1, conditions: ['sickened'] } satisfies PlayState
    const healed = applyPlayAction(injured, second, { type: 'lay-on-hands', roll: 4, target: 'self' })
    expect(healed).toMatchObject({ hp: 5, mana: 3 })
    expect(applyPlayAction(initialPlay, second, { type: 'lay-on-hands', roll: 1, target: 'ally' })).toMatchObject({ mana: 3 })
    const before = { ...advancedPlayClass('revelator', 5), play: { ...injured, conditions: ['paralyzed', 'sickened'],
      effects: [{ id: 'blinded', source: 'Feitiço', duration: { kind: 'countdown', sides: 6 } }] } satisfies PlayState }
    const advanced = confirmAdvance(before, 6, { stat: 'dexterity' })
    const immune = deriveCharacter(advanced)
    const current = playResources(advanced.play!, immune)
    expect(immune.level).toBe(6)
    expect([...current.conditions]).toEqual([])
    expect(roundRequirements(advanced.play!, current).effects).toEqual([])
    expect(applyPlayAction(initialPlay, immune, { type: 'add-condition', id: 'paralyzed' })).toBe(initialPlay)
    expect([...playResources({ ...initialPlay, conditions: ['unconscious'] }, immune).conditions]).toEqual([
      'unconscious', 'prone', 'incapacitated', 'vulnerable',
    ])
    expect(JSON.parse(serializeSheet(advanced)).imunidades).toEqual(['Cego', 'Paralisado', 'Enjoado'])
  })

  it('verifica o limiar de Sorte do Bardo e cobra o custo da Tocaia do Ladino', () => {
    const chance = [1, 2, 6, 10, 14].map(overtunedThreshold)
    expect(chance).toEqual([null, 21, 20, 19, 18])
    const second = deriveCharacter(advancedPlayClass('bard', 2))
    const tenth = deriveCharacter(advancedPlayClass('bard', 10))
    const bonus = { type: 'overtuned', before: 14, bonus: 7 } as const
    expect(applyPlayAction(initialPlay, second, bonus)).toBe(initialPlay)
    expect(applyPlayAction(initialPlay, second, { ...bonus, before: 15, bonus: 6 }).luck).toBe(5)
    expect(applyPlayAction(initialPlay, tenth, bonus).luck).toBe(tenth.luck! + 1)
    expect(applyPlayAction(initialPlay, tenth, { ...bonus, before: 20 })).toBe(initialPlay)
    const rogue = deriveCharacter(advancedPlayClass('rogue', 10))
    expect(applyPlayAction(initialPlay, rogue, { type: 'waylay', trigger: 'evasive' }).luck).toBe(rogue.luck! - 1)
    const spent = { ...initialPlay, luck: 0 }
    expect(applyPlayAction(spent, rogue, { type: 'waylay', trigger: 'kill' })).toBe(spent)
  })

  it('preserva limites e morte adiada em 10.000 contagens com estados reinicializados', () => {
    let seed = 13471
    for (let index = 0; index < 10_000; index++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const first = 1 + seed % 4
      const total = first === 4 ? 5 + 4 * (seed % 70) : first
      const doomed = index % 2 === 0
      const sorcery = { spentHp: 14, powers: [4, 4] as 4[], burst: 0, doomed }
      const result = resolveOverpower(sorcery, [{ first, total }, { first: 2, total: 2 }], 40, 4, false)
      if (!result || !isPlayState({ ...initialPlay, sorcery: result.sorcery })) throw Error(`Estado inválido na rodada ${index}`)
      if (doomed && first === 1) {
        if (!result.sorcery.vaporized) throw Error(`Morte não resolvida na rodada ${index}`)
      } else if (result.sorcery.powers.length !== (first === 1 ? 1 : 2) || result.sorcery.burst !== total + 2
        || result.sorcery.spentHp !== Math.max(0, 12 - total)) throw Error(`Efeito incorreto na rodada ${index}`)
    }
  })
})
