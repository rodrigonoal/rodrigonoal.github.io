import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { applyPlayAction, initialPlay, isPlayState, playResources, trackedConditions } from '../src/domain/play'
import type { PlayAction, PlayState } from '../src/domain/play'
import { serializeMarkdown, serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'

const caster = { ...buyer, heroClass: 'magus', ancestry: 'halfling', resistance: '' as const,
  trainings: { 0: 'brawl' as const, 1: 'survival' as const },
  spells: { 'class-1': 'burn', 'class-2': 'ward' } }
const sheet = deriveCharacter(caster)

function playNext(...actions: PlayAction[]) {
  return actions.reduce((state, action) => applyPlayAction(state, sheet, action), initialPlay)
}

describe('Recursos durante a sessão no Alpha 4', () => {
  it('limita cura e Mana aos máximos e permite que Sorte acumulada supere o atributo', () => {
    expect(sheet.ready).toBe(true)
    expect(playResources(initialPlay, sheet)).toMatchObject({ hp: 4, maxHp: 4, mana: 2, luck: 4 })
    const spent = playNext({ type: 'damage', amount: 2 }, { type: 'spend-mana', amount: 1 }, { type: 'luck', delta: 1 })
    expect(spent).toMatchObject({ hp: 2, mana: 1, luck: 5 })
    expect(applyPlayAction(spent, sheet, { type: 'spend-mana', amount: 2 })).toBe(spent)
    expect(applyPlayAction(spent, sheet, { type: 'restore-mana', amount: 15 }).mana).toBe(2)
    expect(applyPlayAction(spent, sheet, { type: 'heal', amount: 15 }).hp).toBe(4)
  })

  it('usa Pausa uma vez por Jornada e recupera PV ou Fadiga conforme os PV antes do Descanso', () => {
    const injured = playNext({ type: 'fatigue', delta: 1 }, { type: 'damage', amount: 2 }, { type: 'breather' },
      { type: 'damage', amount: 2 }, { type: 'spend-mana', amount: 2 }, { type: 'luck', delta: -1 })
    expect(applyPlayAction(injured, sheet, { type: 'breather' })).toBe(injured)
    expect(applyPlayAction(injured, sheet, { type: 'next-shift' }).breatherUsed).toBe(false)
    const rested = applyPlayAction(injured, sheet, { type: 'rest' })
    expect(rested).toMatchObject({ hp: 4, mana: 2, luck: 5, fatigue: 1, breatherUsed: false })
    expect(applyPlayAction(rested, sheet, { type: 'rest' }).fatigue).toBe(0)
  })

  it('leva Fadiga ao inventário e limita Vigor sem fim a uma remoção por dia', () => {
    const sturdy = deriveCharacter({ ...buyer, perks: { initial: { id: 'endless-stamina' } } })
    expect(sturdy.countPerk('endless-stamina')).toBe(1)
    const fatigue = playNext(...Array.from({ length: 3 }, (): PlayAction => ({ type: 'fatigue', delta: 1 })))
    const loaded = deriveCharacter({ ...caster, play: fatigue })
    expect(loaded.gear.occupied).toBe((sheet.gear.occupied ?? 0) + 3)
    expect(playResources(fatigue, loaded).rushBlocked).toBe(true)
    expect(playResources(fatigue, sturdy).rushBlocked).toBe(false)
    const relieved = applyPlayAction(fatigue, sturdy, { type: 'stamina-breather' })
    expect(relieved.fatigue).toBe(2)
    expect(applyPlayAction(relieved, sturdy, { type: 'stamina-breather' })).toBe(relieved)
    const nextDay = applyPlayAction(relieved, sturdy, { type: 'next-day' })
    expect(applyPlayAction(nextDay, sturdy, { type: 'stamina-breather' }).fatigue).toBe(1)
  })

  it('trata morte por Fadiga, retorno autorizado e Proteção do Enredo no momento da queda', () => {
    const exhausted = playNext(...Array.from({ length: 5 }, (): PlayAction => ({ type: 'fatigue', delta: 1 })))
    expect(playResources(exhausted, sheet)).toMatchObject({ hp: 0, maxHp: 0, dead: true })
    expect(applyPlayAction(exhausted, sheet, { type: 'rest' })).toBe(exhausted)
    expect(applyPlayAction(exhausted, sheet, { type: 'heal', amount: 1 })).toBe(exhausted)
    expect(applyPlayAction(exhausted, sheet, { type: 'revive', amount: 1 })).toBe(exhausted)
    const recovered = applyPlayAction(exhausted, sheet, { type: 'fatigue', delta: -1 })
    expect(playResources(recovered, sheet)).toMatchObject({ hp: 0, maxHp: 4, dead: true })
    expect(applyPlayAction(recovered, sheet, { type: 'revive', amount: 1 }).hp).toBe(1)

    const fallen = playNext({ type: 'allow-plot-armor', enabled: true }, { type: 'damage', amount: 4 })
    expect(fallen).toMatchObject({ hp: 0, plotArmorPending: true })
    expect(applyPlayAction(fallen, sheet, { type: 'plot-armor' })).toMatchObject({ hp: 3, luck: 3, plotArmorPending: false })
    const accepted = applyPlayAction(fallen, sheet, { type: 'accept-death' })
    expect(applyPlayAction(accepted, sheet, { type: 'plot-armor' })).toBe(accepted)
  })

  it('aplica condições compostas e distingue danos separados de um único dano que encerra Concentração', () => {
    const toughCaster = deriveCharacter({ ...caster, ancestry: 'dwarf', base: { ...caster.base, might: 6, dexterity: 4 } })
    const focused = applyPlayAction(initialPlay, toughCaster, { type: 'focus', spell: 'ward' })
    expect(focused.focus).toBe('ward')
    const twoHits = applyPlayAction(applyPlayAction(focused, toughCaster, { type: 'damage', amount: 3 }), toughCaster, { type: 'damage', amount: 2 })
    expect(twoHits.focus).toBe('ward')
    expect(applyPlayAction(focused, toughCaster, { type: 'damage', amount: 5 }).focus).toBeUndefined()
    const unconscious = applyPlayAction(focused, toughCaster, { type: 'add-condition', id: 'unconscious' })
    expect(playResources(unconscious, toughCaster)).toMatchObject({ canFocus: false, speed: 0, rushBlocked: true })
    expect([...playResources(unconscious, toughCaster).conditions]).toEqual(['unconscious', 'blinded', 'prone', 'incapacitated', 'vulnerable'])
    expect(unconscious.focus).toBeUndefined()
    expect(applyPlayAction(unconscious, toughCaster, { type: 'focus', spell: 'ward' })).toBe(unconscious)
  })

  it('acompanha Mana de um elfo Ladino com Segredo de Mana sem atribuir a ele o limite de uma classe conjuradora', () => {
    const rogue = deriveCharacter({ ...buyer, ancestry: 'elf', heroClass: 'rogue', resistance: '', ancestryTraining: 'arcana', elfSkill: 'arcana',
      trainings: { 0: 'brawl', 1: 'survival' },
      spells: { elf: 'ward' }, perks: { initial: { id: 'secret-of-mana' } } })
    expect(rogue.issues).toEqual([])
    expect(rogue.mana).toBe(2)
    expect(rogue.castMax).toBe(1)
    const empty = applyPlayAction(initialPlay, rogue, { type: 'spend-mana', amount: 2 })
    expect(playResources(empty, rogue).mana).toBe(0)
    expect(applyPlayAction(empty, rogue, { type: 'restore-mana', amount: 5 }).mana).toBe(2)
    expect(applyPlayAction(empty, rogue, { type: 'rest' }).luck).toBe(rogue.luck)
  })

  it('exporta valores atuais, condições localizadas e Concentração nos formatos de leitura', () => {
    const play = playNext({ type: 'damage', amount: 1 }, { type: 'spend-mana', amount: 1 },
      { type: 'fatigue', delta: 1 }, { type: 'add-condition', id: 'sickened' }, { type: 'focus', spell: 'ward' })
    const decisions = { ...caster, play }
    const state = JSON.parse(serializeSheet(decisions, true))
    expect(state.recursos).toMatchObject({ pv: { atual: 3, maximo: 4 }, mana: { atual: 1, maximo: 2 }, fadiga: 1,
      condicoes: [{ id: 'sickened', name: 'Sickened' }], concentracao: { id: 'ward', nome: 'Ward' } })
    expect(serializeMarkdown(decisions)).toContain('**Concentração** · Proteção')
  })

  it('mantém os invariantes em sequências longas com comandos duplicados, inválidos e condições sobrepostas', () => {
    const commands: PlayAction[] = [
      { type: 'damage', amount: 1 }, { type: 'damage', amount: 5 }, { type: 'heal', amount: 99 }, { type: 'heal', amount: 1.5 },
      { type: 'spend-mana', amount: 1 }, { type: 'spend-mana', amount: -1 }, { type: 'restore-mana', amount: 2 },
      { type: 'luck', delta: 1 }, { type: 'luck', delta: -1 }, { type: 'fatigue', delta: 1 }, { type: 'fatigue', delta: -1 },
      { type: 'rest' }, { type: 'breather' }, { type: 'next-shift' }, { type: 'revive', amount: 1 }, { type: 'plot-armor' },
      { type: 'allow-plot-armor', enabled: true }, { type: 'accept-death' }, { type: 'focus', spell: 'ward' },
      ...trackedConditions.flatMap((id): PlayAction[] => [{ type: 'add-condition', id }, { type: 'remove-condition', id }]),
    ]
    let seed = 9513
    let state: PlayState = initialPlay
    for (let turn = 0; turn < 24_000; turn++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      state = applyPlayAction(state, sheet, commands[seed % commands.length])
      const current = playResources(state, sheet)
      if (!isPlayState(state) || current.hp === null || current.maxHp === null || current.hp > current.maxHp
        || current.mana === null || current.mana < 0 || current.mana > 2 || (current.dead && current.focus)) {
        throw new Error(`Estado inválido no passo ${turn}: ${JSON.stringify(state)}`)
      }
    }
    expect(isPlayState(state)).toBe(true)
  })
})
