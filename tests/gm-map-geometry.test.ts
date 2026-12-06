import { describe, expect, it } from 'vitest'
import { gmHexDistance } from '../src/domain/gm-grid'
import { newEncounter } from '../src/domain/gm-table'
import { gmAreaBounds, gmTranslateMarkers } from '../src/sheet/gm-map-geometry'

describe('geometria do mapa', () => {
  const encounter = newEncounter(1)
  const origin = { x: 2, y: 3 }
  const increments = { steps: 0, widthSteps: 0, heightSteps: 0 }

  it('exige uma célula de direção para áreas direcionais e mantém as dimensões das regras', () => {
    expect(gmAreaBounds({ ...increments, tool: 'cone', origin })).toBeUndefined()
    expect(gmAreaBounds({ ...increments, tool: 'line', origin, end: origin })).toBeUndefined()
    expect(gmAreaBounds({ ...increments, tool: 'cone', origin, end: { x: 5, y: 3 } }))
      .toMatchObject({ x: 2.5, y: 3.5, width: 3, height: 3, angle: 0, forward: .5 })
    expect(gmAreaBounds({ ...increments, tool: 'cone', origin, end: { x: 5, y: 5 }, steps: 1 }))
      .toMatchObject({ width: 4, height: 4 })
    expect(gmAreaBounds({ ...increments, tool: 'line', origin, end: { x: 2, y: 5 }, widthSteps: 2 }))
      .toMatchObject({ width: 6, height: 3, angle: Math.PI / 2 })
    expect(gmAreaBounds({ ...increments, tool: 'aura', origin })).toMatchObject({ x: 2.5, y: 3.5, width: 4, height: 4 })
    expect(gmAreaBounds({ ...increments, tool: 'aura', origin, steps: 1 })).toMatchObject({ width: 6, height: 6 })
    expect(gmAreaBounds({ ...increments, tool: 'cube', origin, steps: 1 })).toMatchObject({ x: 2, y: 3, width: 2, height: 1, cubes: 2 })
    expect(gmAreaBounds({ ...increments, tool: 'cube', origin, steps: 2 })).toMatchObject({ width: 2, height: 2, cubes: 3 })
    expect(gmAreaBounds({ ...increments, tool: 'sphere', origin })).toMatchObject({ x: 2.5, y: 3.5, width: 2, height: 2 })
    expect(gmAreaBounds({ ...increments, tool: 'sphere', origin, steps: 1 })).toMatchObject({ width: 4, height: 4 })
    expect(gmAreaBounds({ ...increments, tool: 'glyph', origin })).toMatchObject({ width: 1, height: 1 })
  })

  it('preserva a célula segurada e rejeita a movimentação inteira se uma peça ultrapassar a borda', () => {
    const tokens = [{ id: 1, x: 0, y: 0, width: 3 }, { id: 2, x: 3, y: 2 }]
    expect(gmTranslateMarkers(encounter, tokens, { x: 2, y: 0 }, { x: 2, y: 0 }, false)).toEqual(tokens)
    expect(gmTranslateMarkers(encounter, tokens, { x: 2, y: 0 }, { x: 3, y: 1 }, false))
      .toEqual([{ id: 1, x: 1, y: 1, width: 3 }, { id: 2, x: 4, y: 3 }])
    expect(gmTranslateMarkers(encounter, tokens, { x: 2, y: 0 }, { x: 1, y: 0 }, false)).toBeUndefined()
    expect(gmTranslateMarkers(encounter, tokens, { x: 0, y: 0 }, { x: encounter.columns - 3, y: 0 }, false)).toBeUndefined()
  })

  it('mantém a vizinhança em hexes ao alternar entre linhas pares e ímpares', () => {
    const tokens = [{ id: 1, x: 4, y: 2 }, { id: 2, x: 4, y: 3 }, { id: 3, x: 5, y: 2 }]
    const moved = gmTranslateMarkers(encounter, tokens, tokens[0], { x: 4, y: 3 }, true)
    expect(moved).toEqual([{ id: 1, x: 4, y: 3 }, { id: 2, x: 5, y: 4 }, { id: 3, x: 5, y: 3 }])
    expect(gmHexDistance(moved![0], moved![1])).toBe(gmHexDistance(tokens[0], tokens[1]))
  })
})
