import { describe, expect, it } from 'vitest'
import { creatureProfiles } from '../src/catalog/creature-profiles'
import { gmGuideSections } from '../src/catalog/gm-guide-content'
import { gmRandomTableById, gmRandomTables } from '../src/catalog/gm-random-tables'
import { gmReferenceProfileById, gmReferenceProfiles } from '../src/catalog/gm-reference-profiles'
import { gmRuleTables } from '../src/catalog/gm-rule-tables'
import { initialGmRollOptions, possibleGmResults, resolveGmResult, rollGmTable } from '../src/domain/gm-table-rolls'
import { rollDice } from '../src/domain/roll-dice'

const table = (id: string) => gmRandomTableById.get(id)!
const faces = [1, 2, 3, 4, 5, 6]
const twoFaces = faces.flatMap((first) => faces.map((second) => [first, second]))
const d66 = twoFaces.map(([first, second]) => first * 10 + second)
const fromFaces = (first: number, second: number) => {
  const outcomes = [first, second]
  return () => (outcomes.shift()! - .5) / 6
}

// Number of rows per printed column or secondary roll, with each Trinket tradition counted separately.
const sourceRows: Record<string, number> = {
  'distancia-npc': 3, reacao: 5, complicacoes: 6, ganchos: 36, 'tipos-monstro': 6, locais: 36, peculiaridades: 36, tesouro: 36,
  machados: 4, arcos: 2, 'armas-de-briga': 3, bestas: 2, 'armas-de-fogo': 3, martelos: 8, frascos: 3, 'armas-de-haste': 4,
  escudos: 2, espadas: 4, instrumentos: 10, livros: 3, bebidas: 3, alimentos: 3, roupas: 2, 'brinquedos-e-jogos': 10, diademas: 3, aneis: 2,
  'focos-arcanos': 20, 'focos-divinos': 20, 'focos-ocultos': 20, 'focos-primais': 20,
  'formas-liga': 5, 'portas-liga': 5, 'encontros-liga': 11, 'eventos-liga': 6, 'armadilhas-liga': 4, 'mercadorias-liga': 4, 'recipientes-liga': 8,
  'ancestralidade-aleatoria': 7, 'classe-aleatoria': 18, 'atributos-aleatorios': 8, 'pacotes-iniciais': 36, 'pocao-metamorfose': 36,
  'baralho-muitas-coisas': 22, 'orbe-energias': 8, 'dungeonheart-invocacao': 6, 'concha-refletora': 3, 'carapaca-refletora': 3,
  'anjo-dominador': 6, 'ogler-raios': 8, 'esfinge-distorcao': 4, 'lich-dominador': 6,
}

describe('Sorteios da Referência do Mestre', () => {
  it('representa as 36 combinações equiprováveis de d66', () => {
    expect(twoFaces.map(([first, second]) => rollDice('d66', {}, fromFaces(first, second)).value)).toEqual(d66)
    for (const result of [10, 17, 20, 39, 67, 70, 111]) expect(resolveGmResult(table('tesouro'), String(result)).kind).toBe('invalid')
  })

  it('preserva a distribuição de 2d6 e a escolha do maior dado', () => {
    const histogram = (totals: number[], start: number, size: number) => Array.from({ length: size }, (_, index) =>
      totals.filter((total) => total === start + index).length)
    const dice = twoFaces.map(([first, second]) => rollDice('2d6', {}, fromFaces(first, second)).value)
    expect(histogram(dice, 2, 11)).toEqual([1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1])
    const settings = { ...initialGmRollOptions, highest: true }
    const highest = twoFaces.map(([first, second]) => rollGmTable(table('dungeonheart-invocacao'), settings, fromFaces(first, second))!.value)
    expect(histogram(highest, 1, 6)).toEqual([1, 3, 5, 7, 9, 11])
  })

  it('usa o mesmo resultado para dados físicos e digitais, incluindo modificadores e dados variáveis', () => {
    const reaction = table('reacao')
    const bonus = { ...initialGmRollOptions, presence: 3 }
    const roll = rollGmTable(reaction, bonus, fromFaces(4, 5))!
    expect(roll).toMatchObject({ value: 12, faces: [4, 5], modifier: 3 })
    expect(resolveGmResult(reaction, String(roll.value), bonus)).toMatchObject({ kind: 'resolved', entry: { first: 12 } })
    expect(resolveGmResult(reaction, '15').kind).toBe('invalid')
    expect(resolveGmResult(reaction, '15', bonus).kind).toBe('resolved')
    const league = table('encontros-liga')
    const threeDice = { ...initialGmRollOptions, count: 3 }
    expect(resolveGmResult(league, '18', threeDice)).toMatchObject({ kind: 'resolved', entry: { first: 18 } })
    expect(resolveGmResult(league, '19', threeDice).kind).toBe('invalid')
    expect(rollGmTable(league, threeDice, () => .9)).toMatchObject({ value: 18, faces: [6, 6, 6] })
    const cards = table('baralho-muitas-coisas')
    expect(rollGmTable(cards, { ...initialGmRollOptions, removed: [1, 2] }, () => 0)?.value).toBe(3)
    expect(rollGmTable(cards, { ...initialGmRollOptions, removed: possibleGmResults(cards) })).toBeUndefined()
  })

  it('valida domínio, cobertura, linhas bilíngues e links de cada tabela auditada', () => {
    expect(new Set(gmRandomTables.map(({ id }) => id))).toEqual(new Set(Object.keys(sourceRows)))
    for (const entry of gmRandomTables) {
      expect(entry.rows, entry.id).toHaveLength(sourceRows[entry.id])
      expect(entry.page).toBeGreaterThan(0)
      expect(entry.title.every((text) => text.trim())).toBe(true)
      for (const [index, row] of entry.rows.entries()) {
        if (index > 0) expect(row.first, entry.id).toBeGreaterThan(entry.rows[index - 1].last)
        expect(row.result.every((text) => text.trim()), entry.id).toBe(true)
        for (const link of row.links ?? []) expect(gmRandomTableById.has(link), link).toBe(true)
        if (row.profileId) expect(gmReferenceProfileById.has(row.profileId), row.profileId).toBe(true)
      }
      const settings = entry.mode === 'pool' ? { ...initialGmRollOptions, count: 7 } : initialGmRollOptions
      for (const value of possibleGmResults(entry, settings)) {
        const intentionalGap = entry.id === 'espadas' && (value === 9 || value === 10)
        expect(resolveGmResult(entry, String(value), settings).kind, `${entry.id} · ${value}`).toBe(intentionalGap ? 'unlisted' : 'resolved')
      }
      expect(resolveGmResult(entry, '0', settings).kind).toBe('invalid')
      expect(resolveGmResult(entry, '1.1', settings).kind).toBe('invalid')
    }
    expect(table('diademas').rows.map(({ first, last }) => [first, last])).toEqual([[1, 3], [4, 5], [6, 6]])
    expect(resolveGmResult(table('diademas'), '4')).toMatchObject({ entry: { result: ['prata', 'silver'] } })
    expect(resolveGmResult(table('diademas'), '5').kind).toBe('invalid')
    expect(resolveGmResult(table('distancia-npc'), '4')).toMatchObject({ entry: { result: ['Próxima', 'Near'] } })
    expect(resolveGmResult(table('tesouro'), '64')).toMatchObject({ entry: { result: ['d10 ouros', 'd10 gold'] } })
  })
})

describe('Cobertura da biblioteca da edição Alpha 4', () => {
  it('inclui todos os perfis impressos e mantém separado o catálogo condicionado da ficha', () => {
    expect(creatureProfiles).toHaveLength(266)
    expect(gmReferenceProfiles).toHaveLength(306)
    expect(new Set(gmReferenceProfiles.map(({ id }) => id)).size).toBe(306)
    expect(gmReferenceProfiles.filter((profile) => profile.page >= 112)).toHaveLength(305)
    expect(gmReferenceProfiles.every((profile) => profile.translation.length && profile.actions.length)).toBe(true)
    expect(gmReferenceProfiles.find(({ id }) => id === 'grim-reaper')).toMatchObject({ page: 105, hp: null })
    expect(gmReferenceProfiles.find(({ id }) => id === 'tarrasque')).toMatchObject({ numbers: { hd: [36], hp: [162], threat: [24.7] } })
    expect(gmReferenceProfiles.find(({ id }) => id === 'mummy-lord')).toMatchObject({ numbers: { armor: [4], morale: [12] } })
    expect(gmReferenceProfiles.find(({ id }) => id === 'dog')).toMatchObject({ numbers: { hd: [1, 1], hp: [1, 4], threat: [0.2, 0.5] } })
  })

  it('separa os tópicos, preserva a fonte e resolve as referências cruzadas', () => {
    expect(gmGuideSections).toHaveLength(5)
    const topics = gmGuideSections.flatMap(({ topics }) => topics)
    expect(topics).toHaveLength(20)
    expect(new Set([...gmGuideSections.map(({ id }) => id), ...topics.map(({ id }) => id)]).size).toBe(25)
    for (const topic of topics) {
      expect(topic.pages.length, topic.id).toBeGreaterThan(0)
      expect(topic.paragraphs.every(([pt, en]) => pt.length > 0 && en.length > 0), topic.id).toBe(true)
      for (const id of topic.tables ?? []) expect(gmRandomTableById.has(id) || gmRuleTables.some((table) => table.id === id && !table.dice), id).toBe(true)
    }
  })
})
