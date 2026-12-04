import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { applyPlayAction, initialPlay, isPlayState, playResources } from '../src/domain/play'
import type { PlayAction } from '../src/domain/play'
import { moveSupplies, potionRanks, potionSupply } from '../src/domain/supplies'
import { alchemicalPotency, healingPotionHp, resolveRegeneration, startRegeneration } from '../src/domain/potion-play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'
import { advancedPlayClass } from './fixtures/class-play'

const caster: Decisions = {
  ...buyer, heroClass: 'magus', trainings: { 0: 'brawl', 1: 'survival' },
  spells: { 'class-1': 'burn', 'class-2': 'ward' },
  progress: { method: 'quick', xp: 0, milestones: 0, advances: [{ method: 'quick', choices: { stat: 'might' } }] },
}
const item = (character: Decisions, key: string) => deriveCharacter(character).gear.lines.find((line) => line.key === key)
function act(character: Decisions, action: PlayAction) {
  const previous = character.play ?? initialPlay
  const play = applyPlayAction(previous, deriveCharacter(character), action)
  return play === previous ? character : { ...character, play }
}

describe('Suprimentos de sessão no Alpha 4', () => {
  it('desconta a ração carregada junto com a cura da Pausa e preserva as compras', () => {
    const character: Decisions = { ...buyer, purchases: [{ id: 'rations', quantity: 3 }], stored: { rations: 2 },
      play: { ...initialPlay, hp: 1 } }
    const wealth = deriveCharacter(character).gear.balance
    const use = { type: 'breather', food: true, carriedRation: true } as const
    const fed = act(character, use)
    expect(fed.play).toMatchObject({ hp: 4, breatherUsed: true })
    expect(item(fed, 'rations')).toMatchObject({ quantity: 2, startingQuantity: 3, spent: 1, carried: 0, paid: 300 })
    expect(deriveCharacter(fed).gear.balance).toBe(wealth)
    expect(fed.purchases).toEqual(character.purchases)
    const hurt = act(act(fed, { type: 'damage', amount: 2 }), { type: 'next-shift' })
    expect(act(hurt, use)).toBe(hurt)
    const shared = act(hurt, { ...use, carriedRation: false })
    expect(shared.play?.hp).toBe(4)
    expect(item(shared, 'rations')?.spent).toBe(1)
  })

  it('consome a ração no Descanso quando solicitada junto com a recuperação', () => {
    const character: Decisions = { ...caster, purchases: [{ id: 'rations', quantity: 1 }],
      play: { ...initialPlay, hp: 2, mana: 0, luck: 1, fatigue: 1 } }
    const rested = act(character, { type: 'rest', carriedRation: true })
    expect(rested.play).toMatchObject({ hp: 10, mana: 4, luck: 4, fatigue: 1 })
    expect(item(rested, 'rations')).toMatchObject({ quantity: 0, carried: 0, spent: 1 })
    expect(act(rested, { type: 'rest', carriedRation: true })).toBe(rested)
    expect(act(rested, { type: 'rest' }).play?.fatigue).toBe(0)
  })

  it('usa somente o grau de Poção de Mana carregado e conserva o estoque durante o bloqueio', () => {
    const inventory = act({ ...caster, play: { ...initialPlay, mana: 0 } }, { type: 'receive-supply', id: 'potion-mana-i', quantity: 2 })
    const dose = { type: 'mana-potion', rank: 1, roll: 1, carried: true } as const
    expect(act(inventory, { ...dose, rank: 2, roll: 2 })).toBe(inventory)
    expect(act(inventory, { ...dose, roll: 7 })).toBe(inventory)
    const restored = act(inventory, dose)
    expect(restored.play).toMatchObject({ mana: 2, manaPotionUsed: true })
    expect(item(restored, 'potion-mana-i')).toMatchObject({ quantity: 1, spent: 1 })
    expect(act(restored, dose)).toBe(restored)
    const rested = act(restored, { type: 'rest' })
    const spent = act(rested, { type: 'spend-mana', amount: 3 })
    const shared = act(spent, { ...dose, carried: false })
    expect(shared.play?.mana).toBe(3)
    expect(item(shared, 'potion-mana-i')?.quantity).toBe(1)
  })

  it('aplica o grau da poção de cura e Enjoado por dado, inclusive quando a dose recupera zero', () => {
    const received = act({ ...caster, play: { ...initialPlay, hp: 1, conditions: ['sickened'] } },
      { type: 'receive-supply', id: 'potion-healing-ii', quantity: 2 })
    const dose = { type: 'healing-potion', rank: 2, roll: 2, carried: true } as const
    const zero = act(received, dose)
    expect(zero.play?.hp).toBe(1)
    expect(item(zero, 'potion-healing-ii')).toMatchObject({ quantity: 1, spent: 1 })
    const healed = act(zero, { ...dose, roll: 7 })
    expect(healed.play?.hp).toBe(6)
    expect(item(healed, 'potion-healing-ii')).toMatchObject({ quantity: 0, spent: 2 })
    expect(act(healed, dose)).toBe(healed)
  })

  it('conserva doses em Regeneração, valida cada resultado por rodada e elimina dados que expiram', () => {
    let character: Decisions = { ...caster, play: { ...initialPlay, hp: 1, conditions: ['sickened'] } }
    for (const rank of [1, 2, 3] as const) {
      character = act(character, { type: 'receive-supply', id: potionSupply('regeneration', rank), quantity: 1 })
      character = act(character, { type: 'regeneration-potion', rank, carried: true })
      expect(item(character, potionSupply('regeneration', rank))).toMatchObject({ quantity: 0, spent: 1 })
    }
    expect(character.play?.regenerations).toEqual([4, 6, 8])
    const resolution = { type: 'resolve-round', round: 0, elapsed: 1, effects: [], regeneration: [1, 1, 7] } satisfies PlayAction
    expect(act(character, { ...resolution, regeneration: [1, 1, 9] })).toBe(character)
    expect(act(character, { ...resolution, regeneration: [1, 7] })).toBe(character)
    const next = act(character, resolution)
    expect(next.play).toMatchObject({ hp: 6, rounds: 1, regenerations: [4, 8] })
    expect(act(next, { ...resolution, regeneration: [1, 7] })).toBe(next)
    expect(JSON.parse(serializeSheet(next)).recursos.dadosDeRegeneracao).toEqual([4, 8])
  })

  it('aplica Potência nos níveis 4, 8 e 12 e só desconta uma dose se a pilha de dados for possível', () => {
    expect([1, 3, 4, 7, 8, 11, 12].map((level) => alchemicalPotency('alchemist', level))).toEqual([0, 0, 1, 1, 2, 2, 3])
    const alchemist: Decisions = { ...advancedPlayClass('alchemist', 8), play: { ...initialPlay, hp: 2, conditions: ['sickened'] } }
    expect(deriveCharacter(alchemist).issues).toEqual([])
    const drawn = act(alchemist, { type: 'receive-supply', id: 'potion-healing-i', quantity: 1 })
    const potion = { type: 'healing-potion', rank: 1, dice: 3, roll: 14, potency: { source: 'self' }, carried: true } as const
    expect(act(drawn, { ...potion, roll: 12 })).toBe(drawn)
    expect(act(drawn, { ...potion, potency: undefined })).toBe(drawn)
    const healed = act(drawn, potion)
    expect(healed.play?.hp).toBe(17)
    expect(item(healed, 'potion-healing-i')).toMatchObject({ quantity: 0, spent: 1 })
    expect(act(healed, potion)).toBe(healed)
    const injured: Decisions = { ...caster, play: { ...initialPlay, hp: 1, conditions: ['sickened'] } }
    expect(act(injured, { ...potion, carried: false })).toBe(injured)
    const provided = act(injured, { ...potion, dice: 1, roll: 1, potency: { source: 'table', bonus: 1 }, carried: false })
    expect(provided.play?.hp).toBe(2)
    expect(provided.play?.supplies).toBeUndefined()
    expect(act(injured, { ...potion, potency: { source: 'table', bonus: 0 }, carried: false })).toBe(injured)
  })

  it('preserva a Potência de Regeneração quando o dado diminui, separando o primeiro resultado das explosões', () => {
    const alchemist: Decisions = {
      ...advancedPlayClass('alchemist', 8), play: { ...initialPlay, hp: 2, conditions: ['sickened'], regenerations: [4] },
    }
    const activated = act(alchemist, { type: 'regeneration-potion', rank: 3, potency: { source: 'self' } })
    expect(activated.play?.regenerations).toEqual([4, { sides: 8, potency: 2 }])
    const round = { type: 'resolve-round', round: 0, elapsed: 1, effects: [] } as const
    expect(act(activated, { ...round, effects: [], regeneration: [2, { first: 7, total: 15 }] })).toBe(activated)
    const burst = act(activated, { ...round, effects: [], regeneration: [2, { first: 8, total: 17 }] })
    expect(burst.play).toMatchObject({ hp: 19, regenerations: [4, { sides: 8, potency: 2 }] })
    const shrunk = act(burst, { ...round, round: 1, effects: [], regeneration: [1, 1] })
    expect(shrunk.play).toMatchObject({ hp: 20, regenerations: [{ sides: 6, potency: 2 }] })
    const payload = JSON.parse(serializeSheet(shrunk)).recursos
    expect(payload.dadosDeRegeneracao).toEqual([6])
    expect(payload.efeitosDeRegeneracao).toEqual([{ dado: 6, bonusPorDado: 2, notacao: 'Cd6! (+2)' }])
    expect(serializeMarkdown(shrunk, true)).toContain('**Regeneration** · Cd6! (+2)')
    expect(serializeMarkdown(shrunk)).toContain('Cd6! (+2)')
    expect(isPlayState(JSON.parse(JSON.stringify(shrunk.play)))).toBe(true)
    const final = [2, 3].reduce((state, index) => act(state, { ...round, round: index, effects: [], regeneration: [1] }), shrunk)
    expect(final.play?.regenerations).toBeUndefined()
  })

  it('resolve Potência recebida, Cura excedente e Cura de aflições ao consumir uma única dose', () => {
    const cleric = advancedPlayClass('luminary', 10)
    const max = deriveCharacter(cleric).hp!
    const supplied = act({ ...cleric, play: { ...initialPlay, hp: max - 1, mana: 2, conditions: ['sickened', 'blinded', 'frightened'] } },
      { type: 'receive-supply', id: 'potion-healing-i', quantity: 2 })
    const dose = { type: 'healing-potion', rank: 1, roll: 7, dice: 2, potency: { source: 'table', bonus: 1 }, carried: true,
      cleric: { bonus: true, cure: ['sickened', 'blinded'], overflow: 'other' },
    } satisfies PlayAction
    expect(act(supplied, { ...dose, cleric: { ...dose.cleric, cure: ['sickened', 'blinded', 'frightened'] } })).toBe(supplied)
    const healed = act(supplied, dose)
    expect(healed.play).toMatchObject({ hp: max, mana: 2, conditions: ['frightened'], healing: { bonusUsed: true, overflowUsed: true } })
    expect(item(healed, 'potion-healing-i')).toMatchObject({ quantity: 1, spent: 1 })
    expect(act(healed, dose)).toBe(healed)
    const nextTurn = act(healed, { type: 'next-other-turn' })
    const passedOn = act(nextTurn, { ...dose, cleric: { cure: [], overflow: 'other' } })
    expect(passedOn.play).toMatchObject({ hp: max, healing: { overflowUsed: true } })
    expect(item(passedOn, 'potion-healing-i')).toMatchObject({ quantity: 0, spent: 2 })
  })

  it('respeita a imunidade temporária do Texugo ao beber uma poção potente recebida de outro personagem', () => {
    const druid: Decisions = { ...advancedPlayClass('druid', 6),
      play: { ...initialPlay, hp: 2, effects: [{ id: 'sickened', source: 'Veneno' }] },
    }
    const shape = act(druid, { type: 'druid-form', beast: 'badger', duration: 'continual', mana: 0 })
    const dose = { type: 'healing-potion', rank: 1, roll: 7, dice: 2, potency: { source: 'table', bonus: 1 } } as const
    const immune = act(shape, dose)
    expect(immune.play).toMatchObject({ hp: 12, effects: [{ id: 'sickened' }], beastForm: { beast: 'badger' } })
    const natural = act(immune, { type: 'end-form' })
    expect(playResources(natural.play!, deriveCharacter(natural)).conditions.has('sickened')).toBe(true)
    expect(act(natural, dose).play?.hp).toBe(18)
  })

  it('confere duração, cura e Enjoado em 12.000 preparos e sequências de dados', () => {
    for (let index = 0; index < 12_000; index++) {
      const rank = potionRanks[index % 3]
      const bonus = 1 + index % 4
      const extra = index % 25
      const firstTotal = 3 * rank + extra * 6
      const sickened = index % 5 < 3
      const heal = healingPotionHp(rank, firstTotal, rank + extra, bonus, sickened)
      const expected = firstTotal + rank + (rank + extra) * (bonus - (sickened ? 2 : 0))
      const effect = startRegeneration(rank, bonus)
      const sides = 2 + 2 * rank
      const first = index % 7 < 2 ? 1 : sides
      const count = first === 1 ? 1 : extra + 1
      const total = first === 1 ? 1 : count * sides
      const result = resolveRegeneration(effect, { first, total }, sickened)
      const after = first === 1 ? rank > 1 ? { sides: sides - 2, potency: bonus } : undefined : effect
      if (heal !== Math.max(0, expected) || result?.healing !== total + (bonus - (sickened ? 2 : 0)) * count
        || JSON.stringify(result.effect) !== JSON.stringify(after)) throw Error(`Resultado de Potência inválido no preparo ${index}`)
    }
  })

  it('remove todas as fontes de Enjoado com uma Antitoxina da carga', () => {
    const sick: Decisions = { ...caster, purchases: [{ id: 'antitoxin', quantity: 1 }],
      play: { ...initialPlay, conditions: ['sickened', 'charmed'],
        effects: [{ id: 'sickened', source: 'Gás' }, { id: 'blinded', source: 'Luz' }] } }
    const cured = act(sick, { type: 'antitoxin', carried: true })
    expect(item(cured, 'antitoxin')).toMatchObject({ quantity: 0, spent: 1 })
    expect([...playResources(cured.play!, deriveCharacter(cured)).conditions]).toEqual(['charmed', 'blinded', 'vulnerable'])
    expect(act(cured, { type: 'antitoxin', carried: true })).toBe(cured)
  })

  it('conta somente munição avulsa sem recipiente na carga e protege unidades fora da carga', () => {
    const archer = { ...buyer, purchases: [{ id: 'arrow', quantity: 3 }, { id: 'quiver', quantity: 1 }, { id: 'bullet', quantity: 2 }],
      stored: { arrow: 1 } }
    const shot = { type: 'spend-supply', id: 'arrow', quantity: 1 } as const
    expect(act(archer, shot)).toBe(archer)
    expect(item(act(archer, { ...shot, id: 'bullet' }), 'bullet')).toMatchObject({ quantity: 1 })
    const stored = moveSupplies(archer.stored, item(archer, 'quiver'), 1, 'store')
    const packed = { ...archer, stored: stored! }
    const after = act(packed, { ...shot, quantity: 2 })
    expect(item(after, 'arrow')).toMatchObject({ quantity: 1, carried: 0, spent: 2 })
    expect(act(after, shot)).toBe(after)
    expect(moveSupplies(after.stored, item(after, 'arrow'), 2, 'carry')).toBeUndefined()
    const retrieved = { ...after, stored: moveSupplies(after.stored, item(after, 'arrow'), 1, 'carry')! }
    expect(item(act(retrieved, shot), 'arrow')).toMatchObject({ quantity: 0, spent: 3 })
  })

  it('preserva estoques e saldo quando a quantidade inicial é revisada e recebe itens em jogo', () => {
    const character = { ...buyer, purchases: [{ id: 'rations', quantity: 2 }] }
    const used = act(character, { type: 'spend-supply', id: 'rations', quantity: 2 })
    const changed = { ...used, purchases: [] }
    const received = act(changed, { type: 'receive-supply', id: 'rations', quantity: 3 })
    expect(item(received, 'rations')).toMatchObject({ quantity: 3, spent: 0, startingQuantity: 0 })
    expect(deriveCharacter(received).gear.balance).toBe(deriveCharacter(changed).gear.balance)
    const again = act(received, { type: 'spend-supply', id: 'rations', quantity: 1 })
    const exported = JSON.parse(serializeSheet(again, true))
    expect(exported.inventario.itens.find(({ id }: { id: string }) => id === 'rations')).toMatchObject({
      quantidade: 2, quantidadeGasta: 1, origens: [{ name: 'Received in play', quantity: 3 }],
    })
    expect(serializeMarkdown(again, true)).toContain('Rations · 1 spent')
  })

  it('mantém a conservação da carga em 5.000 alterações com recarga de estado', () => {
    let character = { ...buyer, purchases: [{ id: 'rations', quantity: 3 }], stored: { rations: 1 } } as Decisions
    let carried = 2
    let received = 0
    let spent = 0
    let stored = 1
    let seed = 329177
    for (let turn = 0; turn < 5000; turn++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const current = item(character, 'rations')!
      const amount = 1 + (seed >>> 4) % 4
      switch (seed % 4) {
        case 0:
          character = act(character, { type: 'receive-supply', id: 'rations', quantity: amount })
          received += amount
          carried += amount
          break
        case 1:
          character = act(character, { type: 'spend-supply', id: 'rations', quantity: amount })
          if (amount <= carried) { carried -= amount; spent += amount }
          break
        case 2:
        case 3: {
          const toBag = seed % 4 === 2
          const placement = moveSupplies(character.stored, current, amount, toBag ? 'carry' : 'store')
          if (amount <= (toBag ? stored : carried)) {
            if (!placement) throw new Error(`Movimentação rejeitada no passo ${turn}`)
            character = { ...character, stored: placement }
            carried += toBag ? amount : -amount
            stored += toBag ? -amount : amount
          } else if (placement) throw new Error(`Movimentação inválida no passo ${turn}`)
        }
      }
      if (turn % 131 === 0) character = JSON.parse(JSON.stringify(character))
      const next = item(character, 'rations')!
      if (next.quantity !== 3 + received - spent || next.carried !== carried || next.spent !== spent
        || !isPlayState(character.play ?? initialPlay)) throw new Error(`Estoque inválido no passo ${turn}`)
    }
  })
})
