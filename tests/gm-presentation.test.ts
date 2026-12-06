import { describe, expect, it } from 'vitest'
import {
  gmPresentationHash, gmPresentationId, initialGmPresentationSettings, isPresentationMessage,
  presentationUpdate, projectGmScene, restoreGmPresentationSettings, sameGmScene,
} from '../src/domain/gm-presentation'
import type { PresentationFrame } from '../src/domain/gm-presentation'
import { presentationFixture } from './fixtures/gm-presentation'

describe('projeção pública da Mesa', () => {
  it('envia só os marcadores e informações divulgadas pelo mestre', () => {
    const { encounter, table } = presentationFixture()
    const scene = projectGmScene({ encounter, heroes: table.heroes, clocks: table.clocks }, initialGmPresentationSettings, 'pt')
    expect(scene.tokens.map(({ id, name }) => [id, name])).toEqual([[1, 'Vera'], [2, 'Homem de sobretudo'], [5, undefined]])
    expect(scene.tokens[1]).toMatchObject({ kind: 'marker', color: 'ink', symbol: 'initials', conditions: ['burning'] })
    expect(scene.tokens[1]).not.toHaveProperty('health')
    expect(scene.tokens[0]).not.toHaveProperty('health')
    expect(scene).not.toHaveProperty('background')
    expect(scene.overlays).toEqual([{ id: 1, tool: 'aura', origin: { x: 4, y: 2 }, end: undefined, steps: 1,
      widthSteps: 0, heightSteps: 0, color: 'amber', opacity: .4 }])
    expect(scene.clocks).toEqual([{ id: '0-1', name: 'Portão', segments: 4, filled: 1 }])
    const serialized = JSON.stringify(scene)
    for (const secret of ['Vampiro ancestral', 'Emboscador secreto', 'Armadilha oculta', 'Chave secreta', 'Túmulo secreto',
      'Altar secreto', 'Alarme secreto', 'Dreno arcano', 'A área esconde uma armadilha', 'Escolha secreta da protagonista',
      'Surge uma criatura secreta', 'O mecanismo tem uma falha', '"morale"', '"armor"', '"enemyId"', '"notes"']) {
      expect(serialized).not.toContain(secret)
    }
  })

  it('omite nomes e estados desativados e só permite PV numéricos de protagonistas', () => {
    const { encounter, table } = presentationFixture()
    encounter.tokens[1].publication!.showHealth = true
    const scene = projectGmScene({ encounter, heroes: table.heroes }, {
      ...initialGmPresentationSettings, names: false, conditions: false, heroHealth: true, grid: false,
    }, 'en')
    expect(scene.grid.visible).toBe(false)
    expect(scene.tokens[0].health).toEqual({ fraction: .5, points: { current: 4, max: 8 } })
    expect(scene.tokens[1].health).toEqual({ fraction: 5 / 37 })
    expect(scene.tokens.every((token) => !token.label && !Object.hasOwn(token, 'name') && !Object.hasOwn(token, 'conditions'))).toBe(true)
    const withoutBars = projectGmScene({ encounter, heroes: table.heroes }, {
      ...initialGmPresentationSettings, heroHealth: true, healthBars: false,
    }, 'pt')
    expect(withoutBars.tokens[0].health).toEqual({ points: { current: 4, max: 8 } })
    expect(withoutBars.tokens[1]).not.toHaveProperty('health')
  })

  it('mantém a câmera independente por padrão e distingue edição privada de uma mudança pública', () => {
    const { encounter, table } = presentationFixture()
    const camera = { zoom: 1.5, centerX: .25, centerY: .8 }
    const source = { encounter, heroes: table.heroes, camera }
    const independent = projectGmScene(source, initialGmPresentationSettings, 'pt')
    expect(independent).not.toHaveProperty('camera')
    expect(projectGmScene(source, { ...initialGmPresentationSettings, followCamera: true }, 'pt').camera).toEqual(camera)
    encounter.enemies[0].hp = 3
    encounter.enemies[0].notes = 'O vampiro escapa'
    expect(sameGmScene(independent, projectGmScene(source, initialGmPresentationSettings, 'pt'))).toBe(true)
    encounter.tokens[1].publication!.name = 'Viajante'
    expect(sameGmScene(independent, projectGmScene(source, initialGmPresentationSettings, 'pt'))).toBe(false)
  })

  it('valida o destino e os tipos das preferências locais', () => {
    const id = 'a4'.repeat(12)
    expect(gmPresentationId(gmPresentationHash(id))).toBe(id)
    expect(gmPresentationId('gm-apresentacao/../mesa')).toBeUndefined()
    expect(restoreGmPresentationSettings('{"names":false,"healthBars":"sim","grid":true}')).toEqual({
      ...initialGmPresentationSettings, names: false,
    })
    expect(isPresentationMessage({ type: 'scene', revision: 1, scene: null })).toBe(false)
    expect(isPresentationMessage({ type: 'alive', revision: -1 })).toBe(false)
  })

  it('reaproveita a imagem inalterada em atualizações e envia a nova calibração inteira', () => {
    const { encounter, table } = presentationFixture()
    const source = { encounter, heroes: table.heroes }
    const settings = { ...initialGmPresentationSettings, background: true }
    const previous: PresentationFrame = { type: 'scene', revision: 1, scene: projectGmScene(source, settings, 'pt') }
    encounter.tokens[0].x += 1
    const moved: PresentationFrame = { type: 'scene', revision: 2, scene: projectGmScene(source, settings, 'pt') }
    const frame = presentationUpdate(previous, moved)
    expect(frame.baseRevision).toBe(1)
    expect(frame.scene).not.toHaveProperty('background')
    encounter.underlay!.x += 1
    const calibrated: PresentationFrame = { type: 'scene', revision: 3, scene: projectGmScene(source, settings, 'pt') }
    expect(presentationUpdate(moved, calibrated)).toBe(calibrated)
  })
})
