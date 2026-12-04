import { expect, it } from 'vitest'
import { distanceText, formatDistance } from '../src/sheet/distance'

it('arredonda as medidas, conserva zero e mantém distâncias positivas visíveis', () => {
  expect([0, 1, 5, 15, 30, 35, 105].map((feet) => formatDistance(feet, false)))
    .toEqual(['0 metros', '1 metro', '2 metros', '5 metros', '9 metros', '11 metros', '32 metros'])
  expect(formatDistance(30, true)).toBe('30 ft')
})

it('converte intervalos, dimensões implícitas e medidas singulares sem alterar viagem a pé', () => {
  expect(distanceText('De 5 a 30 pés. viagem a pé, 1 pé e 1,5 pés.', false))
    .toBe('De 2 a 9 metros. viagem a pé, 1 metro e 1 metro.')
  expect(distanceText('Linha de 5 pés de largura, 30 de comprimento e 10 de altura.', false))
    .toBe('Linha de 2 metros de largura, 9 metros de comprimento e 3 metros de altura.')
  expect(distanceText('Spend 2 feet per foot moved.', true)).toBe('Spend 2 feet per foot moved.')
})
