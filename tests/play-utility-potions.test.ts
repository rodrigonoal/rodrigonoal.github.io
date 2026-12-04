import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { roundsPer } from '../src/domain/condition-effects'
import { incomingDamagePreview, initialPlay, isPlayState, mixturePreview, playResources, applyPlayAction } from '../src/domain/play'
import type { PlayAction } from '../src/domain/play'
import { potionRanks } from '../src/domain/supplies'
import type { UtilityPotion } from '../src/domain/utility-potions'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

function act(character: Decisions, action: PlayAction) {
  const previous = character.play ?? initialPlay
  const play = applyPlayAction(previous, deriveCharacter(character), action, character.rulings)
  return play === previous ? character : { ...character, play }
}

const current = (character: Decisions) => playResources(character.play ?? initialPlay, deriveCharacter(character))
const use = (character: Decisions, potion: UtilityPotion, carried = false) => act(character, { type: 'utility-potion', potion, carried })
const time = (character: Decisions, elapsed: number) =>
  act(character, { type: 'resolve-round', round: character.play?.rounds ?? 0, elapsed, effects: [] })

describe('Poções de proteção e movimento no Alpha 4', () => {
  it('soma a Invulnerabilidade à Armadura e às Salvaguardas e desconta a dose da carga uma só vez', () => {
    const stock: Decisions = { ...buyer, armor: 'heavy-armor', purchases: [{ id: 'heavy-armor', quantity: 1 }],
      play: { ...initialPlay, wards: { next: 2, entries: [{ id: 1, count: 1, self: true, unwilling: false }] } } }
    const dose = { family: 'invulnerability', rank: 3 } as const
    const id = 'potion-invulnerability-iii'
    expect(use(stock, dose, true)).toBe(stock)
    const supplied = act(stock, { type: 'receive-supply', id, quantity: 2 })
    const active = use(supplied, dose, true)
    const sheet = deriveCharacter(active)
    expect(current(active).armor).toBe(8)
    expect(current(active).saves.map(({ difficulty }) => difficulty)).toEqual(sheet.saves.map(({ difficulty }) => difficulty! - 3))
    expect(sheet.gear.lines.find(({ key }) => key === id)).toMatchObject({ carried: 1, spent: 1 })
    const hit = { type: 'receive-damage', kind: 'fire', total: 9, dice: 1, source: 'attack' } as const
    expect(incomingDamagePreview(active.play!, sheet, hit)?.damage).toBe(1)
    expect(incomingDamagePreview(active.play!, sheet, { ...hit, source: 'status' })?.damage).toBe(9)
    expect(incomingDamagePreview(active.play!, sheet, { ...hit, affinity: 'weak', weakDie: 1 })?.damage).toBe(10)
    expect(use(active, { ...dose, rank: 2 })).toBe(active)
    expect(use(active, dose, true)).toBe(active)
    const exported = JSON.parse(serializeSheet(active, true))
    expect(exported.recursos).toMatchObject({ armadura: 8, pocoesAtivas: [
      { id: 'invulnerability', rodadasRestantes: 6, bonusDeArmadura: 3, bonusDeResistencia: 3 },
    ] })
    expect(exported.salvaguardas.map(({ difficulty }: { difficulty: number }) => difficulty))
      .toEqual(current(active).saves.map(({ difficulty }) => difficulty))
    expect(serializeMarkdown(active, true)).toContain('+3 Armor and Saves')
    expect(isPlayState(JSON.parse(JSON.stringify(active.play)))).toBe(true)
  })

  it('inicia a recarga no fim dos seis primeiros rounds e libera outra dose no limite exato de quatro Jornadas', () => {
    const dose = { family: 'invulnerability', rank: 1 } as const
    const active = use(buyer, dose)
    const almost = time(active, roundsPer.minute - 1)
    expect(current(almost).potions).toMatchObject({ armoredRounds: 1, armorAndSaveBonus: 1, waitRounds: 0 })
    const ended = time(almost, 1)
    expect(current(ended).potions).toMatchObject({ armoredRounds: 0, armorAndSaveBonus: 0, waitRounds: roundsPer.day })
    expect(current(ended).saves).toEqual(deriveCharacter(ended).saves)
    expect(serializeMarkdown(ended)).toContain('Recarga de Invulnerabilidade')
    expect(current(act(ended, { type: 'next-day' })).potions.waitRounds).toBe(roundsPer.day)
    const last = time(ended, roundsPer.day - 1)
    expect(use(last, dose)).toBe(last)
    const ready = time(last, 1)
    expect(ready.play?.utilityPotions).toBeUndefined()
    expect(current(use(ready, dose)).potions.armoredRounds).toBe(roundsPer.minute)
    const fourShifts = [
      { type: 'next-shift' }, { type: 'rest' }, { type: 'next-shift' }, { type: 'next-shift' },
    ] satisfies PlayAction[]
    const waited = fourShifts.reduce(act, ended)
    expect(waited.play?.utilityPotions).toBeUndefined()
    expect(current(time(active, roundsPer.day)).potions.waitRounds).toBe(roundsPer.minute)
  })

  it('suprime restrições e seus efeitos derivados enquanto Liberdade está ativa, inclusive com armadura pesada', () => {
    const restrained: Decisions = { ...buyer, armor: 'heavy-armor', purchases: [{ id: 'heavy-armor', quantity: 1 }],
      play: { ...initialPlay, conditions: ['paralyzed'], effects: [
        { id: 'restrained', source: 'Rede', duration: { kind: 'rounds', remaining: 20 } },
      ] } }
    const speedy = use(restrained, { family: 'speed', rank: 2 })
    expect(current(speedy).speed).toBe(0)
    expect(current(speedy).conditions).toEqual(new Set(['paralyzed', 'restrained', 'incapacitated', 'vulnerable']))
    const free = use(speedy, { family: 'freedom' })
    const options = current(free)
    expect(options.conditions.size).toBe(0)
    expect(options.speed).toBe(45)
    expect(options.canFocus).toBe(true)
    expect(options.immune).toEqual(expect.arrayContaining(['paralyzed', 'restrained']))
    expect(options.saves).toEqual(deriveCharacter(restrained).saves)
    expect(act(free, { type: 'add-condition', id: 'restrained' })).toBe(free)
    expect(act(free, { type: 'add-effect', effect: { id: 'paralyzed', source: 'Magia' } })).toBe(free)
    const exported = JSON.parse(serializeSheet(free))
    expect(exported.recursos.condicoes).toEqual([])
    expect(exported.recursos.fontesDeCondicao).toEqual([expect.objectContaining({ fonte: 'Rede', ativa: false })])
    expect(exported.combate.ataques.every(({ notes }: { notes: string[] }) => !notes.some((note) => note.includes('Contido')))).toBe(true)
    const expired = time(free, roundsPer.hour)
    expect(expired.play?.effects).toBeUndefined()
    expect(current(expired).conditions).toEqual(new Set(['paralyzed', 'restrained', 'incapacitated', 'vulnerable']))
    expect(current(expired).speed).toBe(0)
    expect(current(use({ ...buyer, play: { ...initialPlay, hp: 0 } }, { family: 'freedom' })).potions.freedomRounds).toBe(0)
  })

  it('mantém doses de Velocidade com seus próprios prazos e usa a Velocidade da forma de fera', () => {
    const druid: Decisions = { ...advancedPlayClass('druid', 6),
      play: { ...initialPlay, beastForm: { beast: 'dog-medium', duration: 'continual' } } }
    expect(current(druid).speed).toBe(40)
    const fast = use(druid, { family: 'speed', rank: 2 })
    const paused = act(fast, { type: 'breather', food: false })
    expect(current(paused).potions.speedDoses).toEqual([{ rank: 2, remaining: 300 }])
    const faster = use(paused, { family: 'speed', rank: 3 })
    expect(current(faster).speed).toBe(65)
    const oneDose = time(faster, 300)
    expect(current(oneDose).speed).toBe(55)
    expect(current(oneDose).potions.speedDoses).toEqual([{ rank: 3, remaining: 60 }])
    expect(current(time(oneDose, 60)).speed).toBe(40)
    expect(current(act(faster, { type: 'rest' })).speed).toBe(40)
  })

  it('mistura Velocidade com Invulnerabilidade em recarga e aplica somente o benefício disponível', () => {
    let alchemist: Decisions = { ...advancedPlayClass('alchemist', 6), play: { ...initialPlay, studyDice: [1, 0, 0, 0] } }
    alchemist = time(use(alchemist, { family: 'invulnerability', rank: 1 }), roundsPer.minute)
    for (const id of ['potion-invulnerability-ii', 'potion-speed-ii']) {
      alchemist = act(alchemist, { type: 'receive-supply', id, quantity: 1 })
    }
    const mixed = act(alchemist, { type: 'make-mixture', first: 'potion-invulnerability-ii', second: 'potion-speed-ii' })
    const sheet = deriveCharacter(mixed)
    const result = mixturePreview(mixed.play!, sheet, 0, [undefined, undefined])
    expect(result).toMatchObject({ appliedPotions: ['potion-speed-ii'], blockedPotions: ['potion-invulnerability-ii'] })
    const used = act(mixed, { type: 'use-mixture', id: 0, self: [undefined, undefined] })
    expect(used.play?.alchemy?.mixtures).toBeUndefined()
    expect(current(used).potions).toMatchObject({ speedBonus: 10, waitRounds: roundsPer.day })
    expect(deriveCharacter(used).gear.lines.filter(({ key }) => key.startsWith('potion-')).map(({ spent }) => spent)).toEqual([1, 1])
    expect(act(used, { type: 'use-mixture', id: 0, self: [undefined, undefined] })).toBe(used)
  })

  it('cruza 4.608 sequências de graus e duração, com recarga de rascunho e verificações de limites', () => {
    for (const rank of potionRanks) for (const second of potionRanks) {
      const base = use(use(buyer, { family: 'invulnerability', rank }), { family: 'speed', rank: second })
      for (let index = 0; index < 512; index++) {
        const pre = index % (roundsPer.hour + 1)
        const elapsed = index * 19 % (roundsPer.day + roundsPer.minute) + 1
        let hero = pre ? time(base, pre) : base
        hero = use(hero, { family: 'speed', rank })
        hero = time(hero, elapsed)
        expect(isPlayState(JSON.parse(JSON.stringify(hero.play)))).toBe(true)
        const potions = current(hero).potions
        const invulnerability = roundsPer.minute - pre - elapsed
        expect(potions.armoredRounds).toBe(Math.max(0, invulnerability))
        expect(potions.waitRounds).toBe(invulnerability > 0 ? 0 : Math.max(0, roundsPer.day + invulnerability))
        const speed = Number(pre + elapsed < roundsPer.hour) * second + Number(elapsed < roundsPer.hour) * rank
        expect(potions.speedBonus).toBe(5 * speed)
      }
    }
    for (const utilityPotions of [
      { freedom: 0 }, { freedom: roundsPer.hour + 1 }, { invulnerability: { rank: 4, remaining: 1 } },
      { invulnerability: { rank: 1, remaining: roundsPer.day + roundsPer.minute + 1 } },
      { speed: [{ rank: 1, remaining: -1 }] },
    ]) expect(isPlayState({ ...initialPlay, utilityPotions })).toBe(false)
  })
})
