import { describe, expect, it } from 'vitest'
import { carriedMaterials, mixtureRecovery } from '../src/domain/alchemy-play'
import type { AlchemyCraft } from '../src/domain/alchemy-play'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { applyPlayAction, initialPlay, isPlayState, playResources, roundRequirements } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { eurekaMargin, studiedCount } from '../src/domain/study-play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'

const alchemist: Decisions = { ...advancedPlayClass('alchemist', 10), pack: 'alchemist', play: { ...initialPlay, hp: 2 } }
const craft: AlchemyCraft = { type: 'craft-alchemical', method: 'catalyze', item: 'acid-basic', tools: 'carried', materials: 'carried' }
const line = (character: Decisions, key: string) => deriveCharacter(character).gear.lines.find((entry) => entry.key === key)
const study = { type: 'next-shift', activity: 'study' } as const
const shift = { type: 'next-shift' } as const
const stepRound = (round: number): PlayAction => ({ type: 'resolve-round', round, elapsed: 1, effects: [] })

function act(character: Decisions, action: PlayAction) {
  const previous = character.play ?? initialPlay
  const play = applyPlayAction(previous, deriveCharacter(character), action)
  return play === previous ? character : { ...character, play }
}

describe('Estudo e alquimia durante a sessão no Alpha 4', () => {
  it('ganha um dado por Estudo mais as cópias de Rato de biblioteca e gasta primeiro os dados que vencem antes', () => {
    const bard: Decisions = { ...advancedPlayClass('bard', 1),
      perks: { initial: { id: 'bookworm' }, 'class-bard': { id: 'bookworm' } }, play: { ...initialPlay, hp: 2 } }
    expect(deriveCharacter(bard).issues).toEqual([])
    expect(act(bard, { type: 'spend-study' })).toBe(bard)
    const first = act(bard, study)
    expect(first.play?.studyDice).toEqual([0, 0, 0, 3])
    const second = act(first, study)
    expect(second.play?.studyDice).toEqual([0, 0, 3, 3])
    const spent = act(second, { type: 'spend-study' })
    expect(spent.play?.studyDice).toEqual([0, 0, 2, 3])
    expect(act(spent, { type: 'next-day' }).play?.studyDice).toEqual(spent.play?.studyDice)
    const resting = act(spent, { type: 'rest' })
    expect(resting.play?.studyDice).toEqual([0, 2, 3, 0])
    const after = act(act(resting, shift), shift)
    expect(after.play?.studyDice).toEqual([3, 0, 0, 0])
    expect(studiedCount(act(after, shift).play?.studyDice)).toBe(0)
    expect(isPlayState({ ...initialPlay, studyDice: [0, 0, 1, -2] })).toBe(false)
  })

  it('confere a margem de Eureca no nível e limita Diplomata a um uso por Jornada', () => {
    expect([1, 2, 5, 6, 9, 10, 14].map(eurekaMargin)).toEqual([null, 10, 10, 9, 9, 8, 7])
    const raw = deriveCharacter(alchemist).skillList.find(({ id }) => id === 'craft')!.difficulty!
    expect(act(alchemist, { type: 'study-check', skill: 'craft', total: raw + 7 })).toBe(alchemist)
    expect(act(alchemist, { type: 'study-check', skill: 'craft', total: raw + 8 }).play?.studyDice).toEqual([0, 0, 0, 1])
    const envoy: Decisions = { ...advancedPlayClass('bard', 1), trainings: { 0: 'leadership', 1: 'survival' },
      perks: { initial: { id: 'diplomat' }, 'class-bard': { id: 'bookworm' } }, play: { ...initialPlay, hp: 2 } }
    expect(deriveCharacter(envoy).countPerk('diplomat')).toBe(1)
    const target = deriveCharacter(envoy).skillList.find(({ id }) => id === 'leadership')!.difficulty!
    const test = { type: 'study-check', skill: 'leadership', total: target + 10 } as const
    const won = act(envoy, test)
    expect(won.play).toMatchObject({ diplomatUsed: true, studyDice: [0, 0, 0, 1] })
    expect(act(won, test)).toBe(won)
    expect(studiedCount(act(act(won, shift), test).play?.studyDice)).toBe(2)
    const journey = act(won, { type: 'resolve-round', round: 0, elapsed: 2160, effects: [] })
    expect(journey.play).toMatchObject({ diplomatUsed: undefined, studyDice: [0, 0, 1, 0] })
  })

  it('consome 5 pratas de materiais da carga por fórmula e mantém o item fabricado no inventário', () => {
    expect(deriveCharacter(alchemist).issues).toEqual([])
    const before = deriveCharacter(alchemist)
    expect(carriedMaterials(before)).toBe(10000)
    const crafted = act(alchemist, craft)
    const gear = deriveCharacter(crafted).gear
    expect(carriedMaterials(deriveCharacter(crafted))).toBe(9500)
    expect(gear.balance).toBe(before.gear.balance)
    expect(line(crafted, 'materials:10000')).toMatchObject({ quantity: 1, carriedMaterials: 9500, materialsRemaining: 9500 })
    expect(line(crafted, 'acid-basic')).toMatchObject({ quantity: 1, sources: [{ name: 'Fabricado em jogo', quantity: 1 }] })
    expect(act(alchemist, { ...craft, item: 'potion-mana-i' })).toBe(alchemist)
    const toolLess = { ...alchemist, stored: { 'alchemy-tools': 1 } }
    expect(act(toolLess, craft)).toBe(toolLess)
    expect(act(toolLess, { ...craft, tools: 'provided' }).play?.supplies?.['acid-basic']?.crafted).toBe(1)
    expect(JSON.parse(serializeSheet(crafted, true)).inventario).toMatchObject({
      materiaisNaCargaCobre: 9500, itens: expect.arrayContaining([expect.objectContaining({ id: 'acid-basic', origens: [{ name: 'Crafted in play', quantity: 1 }] })]),
    })
    expect(serializeMarkdown(crafted, true)).toContain('**Carried materials** · 95 s')
  })

  it('retira materiais de lotes diferentes e rejeita a fabricação quando o valor restante está guardado', () => {
    const prepared: Decisions = { ...alchemist, purchases: [{ id: 'materials', quantity: 1 }],
      play: { ...initialPlay, hp: 1, alchemy: { materialSpent: { 'materials:10000': 9700 } } } }
    const stored = { ...prepared, stored: { materials: 1 } }
    expect(act(stored, craft)).toBe(stored)
    const made = act(prepared, craft)
    expect(made.play?.alchemy?.materialSpent).toEqual({ 'materials:10000': 10000, materials: 200 })
    expect(line(made, 'materials:10000')).toMatchObject({ quantity: 0, carriedMaterials: 0 })
    expect(line(made, 'materials')).toMatchObject({ quantity: 1, carriedMaterials: 9800 })
    expect(act(stored, { ...craft, materials: 'provided' }).play?.alchemy?.materialSpent).toEqual({ 'materials:10000': 9700 })
  })

  it('libera Matéria-prima no nível 10 para um item de até 10 ouros e cobra só o dado de Estudo', () => {
    const recipe = { ...craft, method: 'prima-materia', item: 'potion-mana-i' } as const
    expect(act(alchemist, recipe)).toBe(alchemist)
    const studied = act(alchemist, study)
    expect(act(studied, { ...recipe, item: 'potion-healing-ii' })).toBe(studied)
    const made = act(studied, recipe)
    expect(made.play?.supplies?.['potion-mana-i']).toMatchObject({ received: 1, crafted: 1 })
    expect(studiedCount(made.play?.studyDice)).toBe(0)
    expect(carriedMaterials(deriveCharacter(made))).toBe(10000)
    const ninth = act({ ...advancedPlayClass('alchemist', 9), pack: 'alchemist' }, study)
    expect(act(ninth, recipe)).toBe(ninth)
  })

  it('prepara e usa uma mistura uma vez, respeitando o Enjoado inicial ao aplicar os efeitos juntos', () => {
    const sick: Decisions = { ...alchemist, play: { ...alchemist.play!, conditions: ['sickened'] } }
    const prepared = act(act(act(sick, study), { type: 'receive-supply', id: 'antitoxin', quantity: 1 }),
      { type: 'receive-supply', id: 'potion-healing-i', quantity: 1 })
    const mix = { type: 'make-mixture', first: 'potion-healing-i', second: 'antitoxin' } as const
    expect(act(prepared, { ...mix, second: 'potion-healing-i' })).toBe(prepared)
    const active = act(prepared, mix)
    expect(active.play?.alchemy?.mixtures).toEqual([{ id: 0, items: ['potion-healing-i', 'antitoxin'], potency: 2 }])
    expect(studiedCount(active.play?.studyDice)).toBe(0)
    expect(line(active, 'potion-healing-i')).toMatchObject({ quantity: 0, spent: 1 })
    expect(line(active, 'antitoxin')).toMatchObject({ quantity: 0, spent: 1 })
    const playable = JSON.parse(JSON.stringify(active.play))
    expect(isPlayState(playable)).toBe(true)
    expect(serializeMarkdown(active)).toContain('Misturas ativas')
    const use: PlayAction = { type: 'use-mixture', id: 0, self: [{ total: 7, dice: 2 }, undefined] }
    expect(act(active, { ...use, self: [{ total: 6, dice: 2 }, undefined] })).toBe(active)
    const consumed = act(active, use)
    expect(consumed.play).toMatchObject({ hp: 10, conditions: [], alchemy: { mixtures: undefined } })
    expect(act(consumed, use)).toBe(consumed)
    const next = act(active, stepRound(active.play?.rounds ?? 0))
    expect(next.play?.alchemy?.mixtures).toBeUndefined()
    expect(line(next, 'antitoxin')?.quantity).toBe(0)
    expect(act(next, use)).toBe(next)
    expect(roundRequirements(active.play!, playResources(active.play!, deriveCharacter(active))).maxElapsed).toBe(1)
  })

  it('mantém resultados, caps e dados válidos em 12.000 preparos com poções de graus diversos', () => {
    for (let index = 0; index < 12_000; index++) {
      const rank = 1 + index % 3
      const grade = ['i', 'ii', 'iii'][rank - 1]
      const extra = index % 10
      const total = 3 * rank + 6 * extra
      const potency = 1 + index % 4
      const manaPotionUsed = index % 2 !== 0
      const sickened = index % 3 !== 0
      const outcome = mixtureRecovery({ id: index, items: [`potion-healing-${grade}`, `potion-mana-${grade}`], potency },
        [{ dice: rank + extra, total }, { total: rank }], { hp: 2, maxHp: 40, mana: 1, maxMana: 4, sickened, manaPotionUsed })
      const healing = Math.min(38, total + rank + (rank + extra) * (potency - (sickened ? 2 : 0)))
      if (!outcome || outcome.healing !== healing || outcome.mana !== (manaPotionUsed ? 0 : Math.min(3, rank * 2))) {
        throw Error(`Recuperação inválida na mistura ${index}`)
      }
    }
  })

  it('conserva os materiais e a riqueza em 1.000 fabricações seguidas de consumo', () => {
    let character = alchemist
    let expectedMaterials = 10000
    const wealth = deriveCharacter(character).gear.balance
    for (let index = 0; index < 1000; index++) {
      if (expectedMaterials === 0) {
        character = act(character, { type: 'receive-supply', id: 'materials', quantity: 1 })
        expectedMaterials += 10000
      }
      const made = act(character, craft)
      const used = act(made, { type: 'spend-supply', id: 'acid-basic', quantity: 1 })
      const current = deriveCharacter(used)
      expectedMaterials -= 500
      if (carriedMaterials(current) !== expectedMaterials || current.gear.balance !== wealth
        || used.play?.supplies?.['acid-basic']?.crafted !== index + 1 || line(used, 'acid-basic')?.quantity !== 0
        || !isPlayState(used.play)) throw Error(`Estoque inconsistente após a fabricação ${index}`)
      character = used
    }
  })
})
