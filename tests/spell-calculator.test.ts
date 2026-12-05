import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import type { RecordedAdvance } from '../src/domain/progress'
import { estimateSpell, spellForCalculator } from '../src/domain/spell-calculator'
import type { DeliveryId, SpellEstimate } from '../src/domain/spell-calculator'
import { buyer } from './fixtures/purchases'

function caster(heroClass: 'wizard' | 'sorcerer' | 'magus' | 'revelator', level = 1, patch: Partial<Decisions> = {}) {
  const startsWithTwo = heroClass === 'magus' || heroClass === 'revelator'
  const spells = { 'class-1': 'burn', 'class-2': 'ward', ...(!startsWithTwo && { 'class-3': 'enchant', 'class-4': 'gust' }) }
  const stats = ['might', 'dexterity', 'reason', 'might', 'might'] as const
  const newSpells = ['freeze', 'aqua', 'life', 'sprout', 'sleep']
  let spellIndex = 0
  const advances: RecordedAdvance[] = Array.from({ length: level - 1 }, (_, index) => {
    const here = index + 2
    const choices: RecordedAdvance['choices'] = here % 2 === 0 ? { stat: stats[here / 2 - 1] } : { perk: { id: 'pack-mule' } }
    if ((here - 1) % (startsWithTwo ? 3 : 2) === 0) choices.spell = newSpells[spellIndex++]
    return { method: 'quick', choices }
  })
  return deriveCharacter({ ...buyer, heroClass, spells, trainings: { 0: 'brawl', 1: 'detect' },
    progress: { method: 'quick', milestones: 0, xp: 0, advances }, ...patch })
}

describe('estimativa de magia · Core Rulebook v3 Alpha 4', () => {
  const wizard = caster('wizard')
  const burn = { spellId: 'burn', mode: 'effect' } as const

  it.each([
    ['aura', 2, undefined], ['cone', 2, undefined], ['cube', 1, undefined],
    ['imbue', 1, 0], ['glyph', 0, 2], ['line', 2, undefined],
    ['remote', 0, undefined], ['sphere', 2, undefined], ['touch', 0, undefined],
  ] as const)('p. 91 · Entrega %s, custos base de conjuração e preparo', (delivery, cast, prep) => {
    const quote = estimateSpell(wizard, { ...burn, delivery })
    expect(quote?.cast.total).toBe(cast)
    expect(quote?.prep?.total).toBe(prep)
  })

  it('p. 91 · compõe os três custos do exemplo de Esfera de 15 pés', () => {
    const hero = caster('wizard', 5)
    const snapshot = { currentMana: 4, maximumMana: 20 }
    const quoted = estimateSpell(hero, { spellId: 'freeze', delivery: 'sphere', mode: 'both', deliverySteps: 2, damageSteps: 2 }, snapshot)
    expect(quoted?.size).toBe(15)
    expect(quoted?.damageDice).toMatchObject({ count: 3, sides: 6 })
    // Sculpt Spell discounts 1 of the 2 Mana spent to enlarge the Delivery at level 5.
    expect(quoted?.cast).toMatchObject({ base: 2, deliveryUpcast: 2, discount: 1, damage: 2, both: 1, total: 6,
      exceedsLimit: false, exceedsPool: false, missingMana: 2 })
    expect(snapshot).toEqual({ currentMana: 4, maximumMana: 20 })
    const unmodified = estimateSpell(wizard, { ...burn, delivery: 'sphere', mode: 'both', deliverySteps: 2, damageSteps: 2 })
    expect(unmodified?.cast).toMatchObject({ total: 7, exceedsLimit: true, exceedsPool: true, missingMana: 3 })
  })

  it.each([
    ['aura', 20, 4], ['cone', 25, 6], ['cube', 3, 3], ['line', 50, 4], ['remote', 3, 2], ['sphere', 15, 4],
  ] as const)('p. 91 · duas unidades em %s ampliam custo e dimensão conforme a tabela', (delivery, size, total) => {
    expect(estimateSpell(wizard, { ...burn, delivery, deliverySteps: 2 })).toMatchObject({ size, cast: { total } })
  })

  it('p. 91 · cada incremento na largura ou altura dobra o custo da Linha inteira', () => {
    const hero = caster('wizard', 8)
    for (let length = 0; length < 12; length++) {
      for (let width = 0; width < 7; width++) {
        for (let height = 0; height < 7; height++) {
          let raw = 2 + length
          for (let count = 0; count < width + height; count++) raw *= 2
          const discount = Math.min(raw - 2, 2)
          const quote = estimateSpell(hero, { ...burn, delivery: 'line', deliverySteps: length, lineWidthSteps: width, lineHeightSteps: height })
          expect(quote).toMatchObject({ size: 30 + 10 * length, width: 5 + 5 * width, height: 10 + 5 * height,
            cast: { total: raw - discount, discount } })
        }
      }
    }
  })

  it('p. 91 · amplificação nos acionamentos de Glifo e Imbuir, com 1 Mana por alvo do ataque', () => {
    const config = { ...burn, mode: 'both', damageSteps: 1 } as const
    expect(estimateSpell(wizard, { ...config, delivery: 'glyph' })).toMatchObject({
      prep: { total: 2, both: 0, damage: 0 }, cast: { total: 2, both: 1, damage: 1 },
    })
    expect(estimateSpell(wizard, { ...config, delivery: 'imbue', imbueTargets: 3 }, { currentMana: 3 })).toMatchObject({
      prep: { total: 0, both: 0, damage: 0 }, cast: { base: 3, total: 5, exceedsLimit: true, missingMana: 2 },
    })
  })

  it('pp. 93, 94, 95, 98 · preserva custos específicos de empurrão, Encantar e reação de Escudo Arcano', () => {
    expect(estimateSpell(wizard, { spellId: 'gust', delivery: 'touch', mode: 'effect', effectSteps: 1, pushDistanceSteps: 2 })?.cast.total).toBe(3)
    expect(estimateSpell(wizard, { spellId: 'enchant', delivery: 'remote', mode: 'effect', enchantedItems: [2, 1, 1] })?.cast.total).toBe(24)
    expect(estimateSpell(wizard, { spellId: 'ward', delivery: 'touch', mode: 'effect', wardReaction: 3 }, { currentMana: 1 })).toMatchObject({
      cast: { total: 0 }, wardReaction: { mana: 3, missingMana: 2 },
    })
    expect(estimateSpell(wizard, { spellId: 'ward', delivery: 'touch', mode: 'effect', effectSteps: 1 })).toBeUndefined()
  })

  it('pp. 24, 53 · desconta a Entrega élfica disponível e os níveis de Aura do Paladino', () => {
    const elven = caster('revelator', 8, { ancestry: 'elf', elfSkill: 'arcana', spells: {
      'class-1': 'burn', 'class-2': 'ward', elf: 'zap',
    } })
    const aura = { mode: 'both', delivery: 'aura', deliverySteps: 2 } as const
    expect(estimateSpell(elven, { ...aura, spellId: 'zap' })?.cast).toMatchObject({ total: 2, discount: 3 })
    expect(estimateSpell(elven, { ...aura, spellId: 'zap', elvenDiscount: true })?.cast).toMatchObject({ total: 1, discount: 4 })
    expect(estimateSpell(elven, { ...aura, spellId: 'burn', elvenDiscount: true })).toBeUndefined()

    const elfWithoutMana = deriveCharacter({ ...buyer, ancestry: 'elf', elfSkill: 'arcana', spells: { elf: 'zap' } })
    expect(estimateSpell(elfWithoutMana, { spellId: 'zap', mode: 'damage', delivery: 'cube', elvenDiscount: true })?.cast)
      .toMatchObject({ total: 0, exceedsLimit: false, exceedsPool: false, missingMana: 0 })
  })

  it('pp. 47, 69, 72 · verifica condições dos descontos por Surto arcano, instrumento e Glifo', () => {
    const magus = caster('magus', 8)
    expect(estimateSpell(magus, { ...burn, delivery: 'imbue', mode: 'both', arcaneSurge: true }))
      .toMatchObject({ prep: { total: 0 }, cast: { total: 0, discount: 2 } })
    expect(estimateSpell(magus, { ...burn, delivery: 'imbue', imbueTargets: 2, arcaneSurge: true })).toBeUndefined()

    const musician = caster('wizard', 1, { trainings: { 0: 'performance', 1: 'detect' },
      perks: { initial: { id: 'harmonic-resonance' } }, purchases: [{ id: 'lute', quantity: 1 }], heldFocus: 'lute' })
    expect(musician.gear.heldFocus?.line.item.id).toBe('lute')
    expect(estimateSpell(musician, { ...burn, delivery: 'cone' })?.cast).toMatchObject({ total: 1, discount: 1 })
    expect(estimateSpell(musician, { ...burn, delivery: 'cone', mode: 'damage' })?.cast).toMatchObject({ total: 2, discount: 0 })

    const trapper = caster('wizard', 1, { perks: { initial: { id: 'snareroot-trapper' } }, spells: {
      'class-1': 'burn', 'class-2': 'sprout', 'class-3': 'enchant', 'class-4': 'gust',
    } })
    expect(estimateSpell(trapper, { spellId: 'sprout', delivery: 'glyph', mode: 'effect', snareroot: true }))
      .toMatchObject({ prep: { total: 0, discount: 2 }, cast: { total: 0 } })
    expect(estimateSpell(trapper, { ...burn, delivery: 'glyph', snareroot: true })).toBeUndefined()
  })

  it('p. 57 · separa limite da Conjuração Rápida, saldo real, PV propostos e modificador manual', () => {
    const sorcerer = caster('sorcerer', 6)
    const draft = { ...burn, delivery: 'aura', mode: 'damage', damageSteps: 1, hpPayment: 2 } as const
    expect(estimateSpell(sorcerer, { ...draft, quickening: true }, { currentMana: 0, currentHp: 1, castMaxModifier: 1 }))
      .toMatchObject({
        cast: { total: 3, mana: 1, hp: 2, limit: 2, exceedsLimit: true, exceedsPool: false, missingMana: 1, missingHp: 1 },
        damageDice: { count: 2, sides: 8, explodesOnOne: true },
      })
    expect(estimateSpell(sorcerer, draft, { currentMana: 0, currentHp: 4 })?.cast)
      .toMatchObject({ total: 3, mana: 1, hp: 2, limit: 8, exceedsLimit: false, missingMana: 1 })
    expect(estimateSpell(wizard, draft)).toBeUndefined()
  })

  it('p. 63 · Arquimago pode usar entregas básicas e dano e efeito, mas não permite amplificar feitiços desconhecidos', () => {
    const archwizard = caster('wizard', 10)
    const cast = { spellId: 'zap', delivery: 'cone', mode: 'both' } as const
    expect(spellForCalculator(archwizard, cast.spellId)?.archwizard).toBe(true)
    expect(estimateSpell(archwizard, cast)).toMatchObject({ size: 15, cast: { total: 3 }, damageDice: { count: 1, sides: 6 } })
    expect(estimateSpell(archwizard, { ...cast, damageSteps: 1 })).toBeUndefined()
    expect(estimateSpell(archwizard, { ...cast, deliverySteps: 1 })).toBeUndefined()
    expect(estimateSpell(archwizard, { ...cast, spellId: 'animate', mode: 'effect', effectSteps: 1 })).toBeUndefined()
    expect(estimateSpell(wizard, cast)).toBeUndefined()
  })

  it('pp. 11, 91 · reproduz restrições registradas e recusa opções de amplificação inválidas', () => {
    const sword = caster('wizard', 1, { purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] })
    const cast = { ...burn, delivery: 'touch' } as const
    expect(estimateSpell(sword, cast, { conditionIds: ['prone', 'berserk'] }))
      .toMatchObject({ handsReady: false, prohibitingConditions: ['berserk'], cast: { total: 0 } })
    const invalid: Partial<SpellEstimate>[] = [
      { spellId: 'ward', mode: 'both' }, { damageSteps: 1 }, { deliverySteps: 1 }, { delivery: 'unknown' as DeliveryId },
      { lineWidthSteps: 1 }, { pushDistanceSteps: 1 }, { enchantedItems: [1, 0, 0] }, { delivery: 'imbue', imbueTargets: 0 },
      { delivery: 'line', lineHeightSteps: 53 }, { delivery: 'line', deliverySteps: 2.5 }, { delivery: 'sphere', deliverySteps: -1 },
    ]
    for (const patch of invalid) expect(estimateSpell(wizard, { ...cast, ...patch }), JSON.stringify(patch)).toBeUndefined()
  })
})
