import { describe, expect, it } from 'vitest'
import { confirmAdvance } from '../src/domain/advance'
import { deriveCharacter } from '../src/domain/character'
import type { Decisions } from '../src/domain/choices'
import { classChoiceOptions, classChoiceSources, replaceClassChoice, rewindClassChoices } from '../src/domain/class-choices'
import type { FeatureLocation, FeatureValue, ResearchMethod } from '../src/domain/feature-revision'
import { isProgressState, resizeCreationProgress } from '../src/domain/progress'
import { serializeSheet } from '../src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const edit = (method: ResearchMethod, location: FeatureLocation, before: FeatureValue, after: FeatureValue) =>
  ({ method, location, before, after })
const ward = { kind: 'spell', slot: 'class-2' } as const
const magician: Decisions = {
  ...buyer, heroClass: 'magus', trainings: { 0: 'brawl', 1: 'survival' },
  spells: { 'class-1': 'burn', 'class-2': 'ward' }, perks: { initial: { id: 'esoteric-recall' } },
  tracking: { hp: 2, mana: 1, luck: 3, fatigue: 2, concentration: ['ward'], counters: { study: 2 },
    conditions: [{ id: 'burning', note: 'Cd4' }], details: { 'keepsake': 'Arado' } },
}

describe('trocas manuais de escolhas da ficha no Alpha 4', () => {
  it('reverte trocas dos níveis removidos sem sobrescrever edições posteriores do jogador', () => {
    const state = advancedPlayClass('luminary', 6)
    const changed = replaceClassChoice(state, edit('study', ward, 'ward', 'freeze'))
    const again = replaceClassChoice(changed, edit('study', ward, 'freeze', 'raise'))
    const rewound = rewindClassChoices(again, 4)
    const shortened = { ...rewound, progress: resizeCreationProgress(rewound.progress!, 4) }
    expect(shortened.spells['class-2']).toBe('ward')
    expect(shortened.progress.revisions).toEqual([])
    expect(shortened.progress.xp).toBe(state.progress?.xp)
    expect(deriveCharacter(shortened)).toMatchObject({ level: 4, ready: true })
    const edited = { ...again, spells: { ...again.spells, 'class-2': 'zap' } }
    expect(rewindClassChoices(edited, 4)).toBe(edited)
  })

  it('p. 19 · registra uma troca de classe sem mudar recursos, Concentração ou histórico de nível', () => {
    const state = { ...advancedPlayClass('luminary', 6), tracking: magician.tracking }
    expect(deriveCharacter(state).issues).toEqual([])
    const changed = replaceClassChoice(state, edit('study', ward, 'ward', 'freeze'))
    expect(changed.spells['class-2']).toBe('freeze')
    expect(changed.tracking).toBe(state.tracking)
    expect(changed.progress?.advances).toBe(state.progress?.advances)
    expect(changed.progress?.xp).toBe(state.progress?.xp)
    expect(changed.progress?.revisions).toMatchObject([{ level: 6, method: 'study', before: 'ward', after: 'freeze', location: ward }])
    expect(isProgressState(JSON.parse(JSON.stringify(changed.progress)))).toBe(true)
    expect(JSON.parse(serializeSheet(changed)).progressao.revisoesDeHabilidade).toEqual(changed.progress?.revisions)
  })

  it('pp. 19, 27, 47 e 190 · restringe a troca a uma concessão ativa e conserva requisitos e aprendizados únicos', () => {
    const sheet = deriveCharacter(magician)
    const burn = { kind: 'spell', slot: 'class-1' } as const
    const [first, second] = classChoiceSources(magician, sheet, 'study')
    expect([first.current, second.current]).toEqual(['burn', 'ward'])
    expect(classChoiceOptions(magician, sheet, 'study', first).map(({ entry }) => entry.id)).not.toContain('mend')
    expect(classChoiceOptions(magician, sheet, 'study', second).map(({ entry }) => entry.id)).not.toContain('burn')
    expect(replaceClassChoice(magician, edit('study', ward, 'ward', 'burn'))).toBe(magician)
    expect(replaceClassChoice(magician, edit('study', burn, 'burn', 'mend'))).toBe(magician)
    expect(replaceClassChoice(magician, edit('study', { kind: 'perk', slot: 'initial' }, { id: 'esoteric-recall' }, { id: 'bookworm' }))).toBe(magician)
    const abjurer = { ...magician, perks: { initial: { id: 'abjurer' } } }
    expect(replaceClassChoice(abjurer, edit('study', ward, 'ward', 'light'))).toBe(abjurer)
    const druid = advancedPlayClass('druid', 4)
    expect(classChoiceSources(druid, deriveCharacter(druid), 'study').map(({ current }) => current)).toEqual(['burn', 'aqua'])
  })

  it('pp. 19, 27 e 45 · preserva escolhas de um avanço revisado e continua o avanço sobre a ficha atual', () => {
    const state = advancedPlayClass('luminary', 5)
    const location = { kind: 'advance-spell', level: 5 } as const
    const changed = replaceClassChoice(state, edit('study', location, 'blink', 'animate'))
    expect(changed.progress?.advances?.[3]).toMatchObject({ method: 'quick', choices: { spell: 'animate', perk: { id: 'pack-mule' } } })
    expect(state.progress?.advances?.[3].choices.spell).toBe('blink')
    expect(changed.progress?.revisions?.[0]).toMatchObject({ before: 'blink', after: 'animate', level: 5 })
    const next = confirmAdvance(changed, 6, { stat: 'might' })
    expect(deriveCharacter(next)).toMatchObject({ level: 6, ready: true })
    expect(next.progress?.revisions).toBe(changed.progress?.revisions)
    expect(next.progress?.xp).toBe((state.progress?.xp ?? 0) - 5)
  })

  it('pp. 19 e 29 · compara a fórmula com o teto disponível no nível da troca', () => {
    const state = advancedPlayClass('alchemist', 10)
    const location = { kind: 'formula', index: 0 } as const
    expect(replaceClassChoice(state, edit('study', location, 'acid-basic', 'potion-healing-ii'))).toBe(state)
    const changed = replaceClassChoice(state, edit('study', location, 'acid-basic', 'potion-healing-i'))
    expect(changed.formulas[0]).toBe('potion-healing-i')
    const changedAgain = replaceClassChoice(changed, edit('study', { kind: 'advance-formula', level: 4 }, 'alchemists-fire', 'acid-green-slime'))
    expect(deriveCharacter(changedAgain).issues).toEqual([])
    expect(changedAgain.progress?.revisions?.map(({ before }) => before)).toEqual(['acid-basic', 'alchemists-fire'])
  })

  it('pp. 19 e 33 · aplica a concessão de Bardo, inclusive opções do talento, sem gastar dados de Estudo', () => {
    const state = { ...advancedPlayClass('bard', 1), tracking: magician.tracking }
    const location = { kind: 'perk', slot: 'class-bard' } as const
    const change = replaceClassChoice(state, edit('study', location, { id: 'bookworm' }, { id: 'advancement', variant: 'presence' }))
    expect(change.perks['class-bard']).toEqual({ id: 'advancement', variant: 'presence' })
    expect(change.tracking).toBe(state.tracking)
    expect(deriveCharacter(change).attributes.presence).toBe(4)
    expect(replaceClassChoice(state, edit('study', location, { id: 'bookworm' }, { id: 'advancement' }))).toBe(state)
    expect(replaceClassChoice(change, edit('study', location, { id: 'bookworm' }, { id: 'tough' }))).toBe(change)
  })

  it('pp. 19 e 39 · permite novo Estilo de combate quando o treino necessário já foi obtido', () => {
    const state: Decisions = {
      ...buyer, heroClass: 'fighter', trainings: { 0: 'detect', 1: 'survival' },
      perks: { initial: { id: 'advancement', variant: 'presence' }, 'class-fighter': { id: 'heavy-arms' } },
      progress: { method: 'quick', xp: 8, milestones: 0, advances: [
        { method: 'quick', choices: { stat: 'reason' } },
        { method: 'quick', choices: { perk: { id: 'bookworm' } } },
        { method: 'quick', choices: { stat: 'might', fightingStyle: { id: 'sharpshooter' } } },
        { method: 'quick', choices: { perk: { id: 'skirmisher' } } },
        { method: 'quick', choices: { stat: 'reason', training: 'brawl' } },
      ] },
    }
    const location = { kind: 'advance-style', level: 4 } as const
    const change = edit('study', location, { id: 'sharpshooter' }, { id: 'dusted-knuckle' })
    const replaced = replaceClassChoice(state, change)
    expect(deriveCharacter(replaced).issues).toEqual([])
    expect(deriveCharacter(replaced).countPerk('dusted-knuckle')).toBe(1)
    expect(replaced.progress?.revisions?.[0].level).toBe(6)
    const trimmed = { ...state, progress: { ...state.progress!, advances: state.progress?.advances?.slice(0, 3) } }
    expect(replaceClassChoice(trimmed, change)).toBe(trimmed)
  })

  it('pp. 24, 68 e 70 · Repertório flexível alcança feitiços élficos e de Segredo arcano, com custo anotado pelo jogador', () => {
    const state: Decisions = {
      ...advancedPlayClass('luminary', 3), ancestry: 'elf', ancestryTraining: 'performance', elfSkill: 'medicine',
      trainings: { 0: 'brawl', 1: 'survival' }, spells: { 'class-1': 'ward', 'class-2': 'sleep', 'class-3': 'light', elf: 'zap' },
      perks: { initial: { id: 'esoteric-recall' } }, tracking: magician.tracking,
      progress: { method: 'quick', xp: 9, milestones: 0, advances: [
        { method: 'quick', choices: { stat: 'might' } },
        { method: 'quick', choices: { spell: 'aqua', perk: { id: 'magical-secret', variant: 'animate' } } },
      ] },
    }
    expect(deriveCharacter(state).issues).toEqual([])
    const secret = { kind: 'advance-secret', level: 3 } as const
    expect(replaceClassChoice(state, edit('study', secret, 'animate', 'guide'))).toBe(state)
    const changed = replaceClassChoice(state, edit('recall', secret, 'animate', 'guide'))
    expect(changed.progress?.advances?.[1].choices.perk).toEqual({ id: 'magical-secret', variant: 'guide' })
    const elf = { kind: 'spell', slot: 'elf' } as const
    const changedAgain = replaceClassChoice(changed, edit('recall', elf, 'zap', 'burn'))
    expect(changedAgain.spells.elf).toBe('burn')
    expect(changedAgain.tracking).toBe(state.tracking)
    const noRecall = { ...state, perks: {} }
    expect(replaceClassChoice(noRecall, edit('recall', elf, 'zap', 'burn'))).toBe(noRecall)
  })

  it('recusa operações repetidas com uma escolha já substituída e mantém o histórico serializável', () => {
    let state = magician
    for (let count = 0; count < 150; count++) {
      const before = state.spells['class-2']
      const change = edit('recall', ward, before, before === 'ward' ? 'light' : 'ward')
      const updated = replaceClassChoice(state, change)
      expect(updated.spells['class-2']).toBe(change.after)
      expect(replaceClassChoice(updated, change)).toBe(updated)
      state = updated
    }
    expect(state.tracking).toBe(magician.tracking)
    expect(isProgressState(JSON.parse(JSON.stringify(state.progress)))).toBe(true)
    expect(state.progress?.revisions).toHaveLength(150)
  })
})
