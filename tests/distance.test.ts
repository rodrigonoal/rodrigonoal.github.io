import { expect, it } from 'vitest'
import { distanceText, formatDistance, formatGridDistance, formatTravelDistance } from '../src/sheet/distance'

it('preserva a escala de 1,5 m por quadrado sem arredondar a metros inteiros', () => {
  expect([0, 1, 5, 15, 30, 35, 105].map((feet) => formatDistance(feet, false)))
    .toEqual(['0 metros', '0,3 metros', '1,5 metros', '4,5 metros', '9 metros', '10,5 metros', '31,5 metros'])
  expect(formatDistance(30, true)).toBe('30 ft')
  expect(formatGridDistance(25, false)).toBe('7,5 m · 5 quadrados')
  expect(formatGridDistance(25, true)).toBe('25 ft · 5 squares')
  expect(formatGridDistance(5, false)).toBe('1,5 m · 1 quadrado')
  expect(formatGridDistance(null, false)).toBe('—')
})

it('localiza a viagem com 2 km por unidade e um hexágono de 12 km', () => {
  expect(formatTravelDistance(9, false)).toBe('18 km')
  expect(formatTravelDistance(9, true)).toBe('18 km')
  expect(formatTravelDistance(0, false)).toBe('0 km')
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
    .toBe('De 1,5 a 9 metros. viagem a pé, 0,3 metros e 0,45 metros.')
  expect(distanceText('Linha de 5 pés de largura, 30 de comprimento e 10 de altura.', false))
    .toBe('Linha de 1,5 metros de largura, 9 metros de comprimento e 3 metros de altura.')
  expect(distanceText('pé', false)).toBe('0,3 m')
  expect(distanceText('Uma abertura de uma polegada e 12 polegadas de altura.', false))
    .toBe('Uma abertura de 2,5 cm e 30 cm de altura.')
  expect(distanceText('Spend 2 feet per foot moved.', true)).toBe('Spend 2 feet per foot moved.')
})
