import { describe, expect, it } from 'vitest'
import { confirmAdvance } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import type { FeatureLocation, FeatureValue } from '../src/domain/feature-revision'
import { applyPlayAction, initialPlay, playResources } from '../src/domain/play'
import { isProgressState } from '../src/domain/progress'
import { finishResearch, researchSources, validResearch } from '../src/domain/research'
import { serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const study = (location: FeatureLocation, replacement: FeatureValue) => ({ method: 'study', selection: { location, replacement } } as const)
const recall = (location: FeatureLocation, replacement: string, payFatigue = false, movement: 'action' | 'move' = 'action') => ({
  method: 'recall', selection: { location, replacement }, payFatigue, movement,
} as const)
const ward = { kind: 'spell', slot: 'class-2' } as const
const caster: Decisions = {
  ...buyer, heroClass: 'magus', trainings: { 0: 'brawl', 1: 'survival' },
  spells: { 'class-1': 'burn', 'class-2': 'ward' }, perks: { initial: { id: 'esoteric-recall' } },
  play: { ...initialPlay, hp: 2, mana: 1, focuses: ['ward'] },
}

describe('Trocas de escolhas em Jogar no Alpha 4', () => {
  it('conclui uma Jornada de Estudo com uma escolha de classe e encerra a Concentração se perder o feitiço', () => {
    const state: Decisions = { ...advancedPlayClass('luminary', 6),
      play: { ...initialPlay, hp: 4, mana: 2, luck: 3, fatigue: 2, focuses: ['ward'], studyDice: [0, 0, 0, 2] } }
    expect(deriveCharacter(state).issues).toEqual([])
    const after = finishResearch(state, study(ward, 'light'))
    expect(after.spells['class-2']).toBe('light')
    expect(after.play).toMatchObject({ hp: 4, mana: 2, luck: 3, fatigue: 2, studyDice: [0, 0, 2, 1], focuses: undefined })
    expect(after.progress?.advances).toBe(state.progress?.advances)
    expect(after.progress?.xp).toBe(state.progress?.xp)
    expect(after.progress?.revisions).toMatchObject([{ level: 6, method: 'study', before: 'ward', after: 'light', location: ward }])
    expect(deriveCharacter(after).spells.map(({ entry }) => entry.id)).toContain('light')
    expect(isProgressState(JSON.parse(JSON.stringify(after.progress)))).toBe(true)
    expect(JSON.parse(serializeSheet(after)).progressao.revisoesDeHabilidade).toEqual(after.progress?.revisions)
  })

  it('troca um feitiço de avanço, preserva a escolha anterior e confirma nível posterior sobre a ficha atual', () => {
    const state = advancedPlayClass('luminary', 5)
    const atFive = { kind: 'advance-spell', level: 5 } as const
    const after = finishResearch(state, study(atFive, 'animate'))
    expect(after.progress?.advances?.[3]).toMatchObject({ method: 'quick', choices: { spell: 'animate', perk: { id: 'pack-mule' } } })
    expect(state.progress?.advances?.[3].choices.spell).toBe('blink')
    expect(after.progress?.revisions?.[0]).toMatchObject({ before: 'blink', after: 'animate', level: 5 })
    const advanced = confirmAdvance(after, 6, { stat: 'might' })
    expect(deriveCharacter(advanced)).toMatchObject({ level: 6, ready: true })
    expect(advanced.progress?.revisions).toEqual(after.progress?.revisions)
    expect(advanced.progress?.xp).toBe((state.progress?.xp ?? 0) - 5)
  })

  it('mantém escolhas obrigatórias, rejeita duplicatas e protege o requisito arcano de base de dano', () => {
    const options = researchSources(caster, deriveCharacter(caster), 'study')
    expect(options.map(({ current }) => current)).toEqual(['burn', 'ward'])
    expect(finishResearch(caster, study(ward, 'burn'))).toBe(caster)
    expect(finishResearch(caster, study({ kind: 'spell', slot: 'class-1' }, 'mend'))).toBe(caster)
    const abjurer = { ...caster, perks: { initial: { id: 'abjurer' } } }
    expect(deriveCharacter(abjurer).issues).toEqual([])
    expect(finishResearch(abjurer, study(ward, 'light'))).toBe(abjurer)
    const druid = advancedPlayClass('druid', 4)
    const sources = researchSources(druid, deriveCharacter(druid), 'study')
    expect(sources.map(({ current }) => current)).toEqual(['burn', 'aqua'])
    expect(finishResearch(druid, study({ kind: 'spell', slot: 'polymorph' }, 'burn'))).toBe(druid)
  })

  it('usa o teto alquímico do nível do Estudo nas fórmulas iniciais e nas fórmulas aprendidas por avanço', () => {
    const state: Decisions = { ...advancedPlayClass('alchemist', 10), pack: 'alchemist', play: { ...initialPlay, hp: 2 } }
    const initialFormula = { kind: 'formula', index: 0 } as const
    expect(finishResearch(state, study(initialFormula, 'potion-healing-ii'))).toBe(state)
    const initial = finishResearch(state, study(initialFormula, 'potion-healing-i'))
    expect(initial.formulas[0]).toBe('potion-healing-i')
    const advanced = finishResearch(initial, study({ kind: 'advance-formula', level: 4 }, 'acid-green-slime'))
    const sheet = deriveCharacter(advanced)
    expect(sheet.issues).toEqual([])
    expect(sheet.formulas.map(({ id }) => id)).toEqual(expect.arrayContaining(['potion-healing-i', 'acid-green-slime']))
    expect(advanced.progress?.revisions?.map(({ before }) => before)).toEqual(['acid-basic', 'alchemists-fire'])
    expect(applyPlayAction(advanced.play!, sheet, {
      type: 'craft-alchemical', method: 'catalyze', item: 'potion-healing-i', tools: 'carried', materials: 'carried',
    }).supplies?.['potion-healing-i']?.crafted).toBe(1)
  })

  it('troca um Estilo de combate antigo com o treino disponível no nível atual', () => {
    const fighter: Decisions = {
      ...buyer, heroClass: 'fighter', trainings: { 0: 'detect', 1: 'survival' },
      perks: { initial: { id: 'advancement', variant: 'presence' }, 'class-fighter': { id: 'heavy-arms' } },
      play: { ...initialPlay, hp: 2 }, progress: { method: 'quick', xp: 8, milestones: 0, advances: [
        { method: 'quick', choices: { stat: 'reason' } },
        { method: 'quick', choices: { perk: { id: 'bookworm' } } },
        { method: 'quick', choices: { stat: 'might', fightingStyle: { id: 'sharpshooter' } } },
        { method: 'quick', choices: { perk: { id: 'skirmisher' } } },
        { method: 'quick', choices: { stat: 'reason', training: 'brawl' } },
      ] },
    }
    expect(deriveCharacter(fighter).issues).toEqual([])
    const location = { kind: 'advance-style', level: 4 } as const
    const made = finishResearch(fighter, study(location, { id: 'dusted-knuckle' }))
    expect(deriveCharacter(made).issues).toEqual([])
    expect(made.progress?.revisions?.[0]).toMatchObject({ before: { id: 'sharpshooter' }, after: { id: 'dusted-knuckle' }, level: 6 })
    expect(deriveCharacter(made).countPerk('dusted-knuckle')).toBe(1)
    const trimmed = { ...fighter, progress: { ...fighter.progress!, advances: fighter.progress?.advances?.slice(0, 3) } }
    expect(validResearch(trimmed, study(location, { id: 'dusted-knuckle' }))).toBe(false)
  })

  it('mantém o dado extra de Rato de biblioteca durante o Estudo em que a escolha de classe é substituída', () => {
    const bard: Decisions = { ...advancedPlayClass('bard', 1), play: initialPlay }
    const after = finishResearch(bard, study({ kind: 'perk', slot: 'class-bard' }, { id: 'tough' }))
    expect(deriveCharacter(after).countPerk('tough')).toBe(1)
    expect(deriveCharacter(after).hp).toBeGreaterThan(deriveCharacter(bard).hp!)
    expect(after.play?.hp).toBe(deriveCharacter(bard).hp)
    expect(after.play?.studyDice).toEqual([0, 0, 0, 2])
    expect(after.progress?.revisions?.[0].before).toEqual({ id: 'bookworm' })
    expect(applyPlayAction(after.play!, deriveCharacter(after), { type: 'next-shift', activity: 'study' }).studyDice).toEqual([0, 0, 2, 1])
  })

  it('usa Repertório flexível sem Estudo, exige Fadiga para repetir e recupera o uso ao Descansar', () => {
    expect(deriveCharacter(caster).issues).toEqual([])
    const first = finishResearch(caster, recall(ward, 'light'))
    expect(first.play).toMatchObject({ hp: 2, mana: 1, fatigue: 0, recallUsed: true, focuses: undefined })
    expect(first.play?.studyDice).toBeUndefined()
    expect(finishResearch(first, recall(ward, 'aqua'))).toBe(first)
    const pinned: Decisions = { ...first, play: { ...first.play!, conditions: ['restrained'] } }
    expect(finishResearch(pinned, recall(ward, 'aqua', true, 'move'))).toBe(pinned)
    const second = finishResearch(first, recall(ward, 'aqua', true))
    expect(second.play).toMatchObject({ mana: 1, fatigue: 1, recallUsed: true })
    const rested = { ...second, play: applyPlayAction(second.play!, deriveCharacter(second), { type: 'rest' }) }
    expect(rested.play.recallUsed).toBeUndefined()
    expect(finishResearch(rested, recall(ward, 'light')).spells['class-2']).toBe('light')
    const exhausted = { ...first, play: { ...first.play!, fatigue: 4 } }
    const fatal = finishResearch(exhausted, recall(ward, 'aqua', true))
    expect(playResources(fatal.play!, deriveCharacter(fatal))).toMatchObject({ dead: true, hp: 0 })
  })

  it('troca pelo Repertório um feitiço de Segredo arcano adquirido em avanço e mantém o talento', () => {
    const cleric = advancedPlayClass('luminary', 3)
    const state: Decisions = {
      ...cleric, perks: { initial: { id: 'esoteric-recall' } },
      progress: { ...cleric.progress!, advances: cleric.progress?.advances?.map((row, index) => index === 1
        ? { ...row, choices: { ...row.choices, perk: { id: 'magical-secret', variant: 'animate' } } } : row) },
      play: { ...initialPlay, hp: 2, focuses: ['animate'] },
    }
    expect(deriveCharacter(state).issues).toEqual([])
    const location = { kind: 'advance-secret', level: 3 } as const
    expect(finishResearch(state, study(location, 'guide'))).toBe(state)
    const changed = finishResearch(state, recall(location, 'guide'))
    expect(deriveCharacter(changed).countPerk('magical-secret')).toBe(1)
    expect(changed.progress?.advances?.[1].choices.perk).toEqual({ id: 'magical-secret', variant: 'guide' })
    expect(changed.progress?.revisions?.[0]).toMatchObject({ before: 'animate', after: 'guide' })
    expect(changed.play?.focuses).toBeUndefined()
  })

  it('valida o histórico e troca o mesmo feitiço 2.000 vezes sem cobrar XP, Fadiga ou níveis', () => {
    let changing = { ...caster, play: { ...initialPlay, hp: 2, mana: 1 } }
    for (let index = 0; index < 2000; index++) {
      const next = index % 2 ? 'ward' : 'light'
      const changed = finishResearch(changing, study(ward, next))
      if (changed.spells['class-2'] !== next || changed.play?.mana !== 1 || changed.play.fatigue !== 0
        || changed.progress?.advances?.length || changed.progress?.xp !== 0 || !isProgressState(changed.progress)) {
        throw Error(`Troca inválida no Estudo ${index}`)
      }
      changing = changed as typeof changing
    }
    expect(changing.progress?.revisions).toHaveLength(2000)
  })
})
