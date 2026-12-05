import { expect, it } from 'vitest'
import { creatureProfiles } from '../src/catalog/creature-profiles'
import { beastStatText } from '../src/sheet/BeastReference'
import { distanceText, formatDistance, formatGridDistance, formatTravelDistance } from '../src/sheet/distance'

it('Alpha 4 p. 13 · converte cada quadrado de 5 pés em 2 metros', () => {
  expect([0, 1, 5, 15, 30, 35, 105].map((feet) => formatDistance(feet, false)))
    .toEqual(['0 metros', '40 cm', '2 metros', '6 metros', '12 metros', '14 metros', '42 metros'])
  expect(formatDistance(30, true)).toBe('30 ft')
  expect(formatGridDistance(25, false)).toBe('10 m · 5 quadrados')
  expect(formatGridDistance(25, true)).toBe('25 ft · 5 squares')
  expect(formatGridDistance(5, false)).toBe('2 m · 1 quadrado')
  expect(formatGridDistance(null, false)).toBe('—')
})

it('localiza a viagem com 2 km por unidade e um hexágono de 12 km', () => {
  expect(formatTravelDistance(9, false)).toBe('18 km')
  expect(formatTravelDistance(9, true)).toBe('18 km')
  expect(formatTravelDistance(0, false)).toBe('0 km')
  expect(formatTravelDistance(7.2, false)).toBe('14 km e 400 m')
  expect(formatTravelDistance(null, false)).toBe('—')
  expect(distanceText('Conte 1 milha por quadrado. Um hexágono mede 6 milhas.', false))
    .toBe('Conte 2 km por quadrado. Um hexágono mede 12 km.')
  expect(distanceText('Uma aura de cinco milhas e uma milha de alcance.', false))
    .toBe('Uma aura de 10 km e 2 km de alcance.')
  expect(distanceText('Travel 1 mile per square. A Travel hex is 6 miles.', true))
    .toBe('Travel 2 km per square. A Travel hex is 12 km.')
  expect(distanceText('A five-mile Aura, visible out to one mile.', true))
    .toBe('A 10 km Aura, visible out to 2 km.')
})

it('converte intervalos, dimensões implícitas e medidas singulares sem alterar viagem a pé', () => {
  expect(distanceText('De 5 a 30 pés. viagem a pé, 1 pé e 1,5 pés.', false))
    .toBe('De 2 m a 12 m. viagem a pé, 40 cm e 60 cm.')
  expect(distanceText('Linha de 5 pés de largura, 30 de comprimento e 10 de altura.', false))
    .toBe('Linha de 2 metros de largura, 12 metros de comprimento e 4 metros de altura.')
  expect(distanceText('pé', false)).toBe('40 cm')
  expect(distanceText('Uma abertura de uma polegada e 12 polegadas de altura.', false))
    .toBe('Uma abertura de 3 cm e 40 cm de altura.')
  expect(distanceText('Spend 2 feet per foot moved.', true)).toBe('Spend 2 feet per foot moved.')
  expect(distanceText("30' (Voo 60’) e Visão cega 5′.", false)).toBe('12 metros (Voo 24 metros) e Visão cega 2 metros.')
  expect(distanceText('Linha de 10 por 60 pés. Arremesse a 25 (d10 × 5) pés.', false))
    .toBe('Linha de 4 m × 24 m. Arremesse a 10 metros (d10 × 2 m).')
  expect(distanceText('Buraco de um pé de lado. Use um pé de cadeira.', false))
    .toBe('Buraco de 40 cm de lado. Use um pé de cadeira.')
})

it('preserva a proporção de todas as velocidades do bestiário, incluindo variantes e movimentos especiais', () => {
  expect(creatureProfiles).toHaveLength(266)
  for (const { id, stats } of creatureProfiles) {
    const source = stats.Speed ?? ''
    const metric = beastStatText(source, false)
    if (source === '0') {
      expect(id).toBe('viper-tree')
      expect(metric).toBe('0')
      continue
    }
    const feet = Array.from(source.matchAll(/(\d+)'/g), ([, value]) => Number(value))
    const meters = Array.from(metric.matchAll(/\b(\d+) m\b/g), ([, value]) => Number(value))
    expect(feet.length, id).toBeGreaterThan(0)
    expect(meters, id).toEqual(feet.map((value) => value * 2 / 5))
    expect(metric, id).not.toMatch(/[,.]\d|\d['’′]|\bcm\b/)
  }
})
