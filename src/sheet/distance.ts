export const feetPerSquare = 5
const metersPerSquare = 1.5
const kilometersPerTravelUnit = 2
const metricNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false })
const englishNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, useGrouping: false })
const feetToMeters = (feet: number) => feet / feetPerSquare * metersPerSquare

export function formatDistance(feet: number, english: boolean, compact = false) {
  if (english) return `${feet} ft`
  const meters = feetToMeters(feet)
  return `${metricNumber.format(meters)} ${compact ? 'm' : meters === 1 ? 'metro' : 'metros'}`
}

export function formatSquares(feet: number, english: boolean) {
  const count = feet / feetPerSquare
  const number = english ? String(count) : metricNumber.format(count)
  return `${number} ${english ? (count === 1 ? 'square' : 'squares') : (count === 1 ? 'quadrado' : 'quadrados')}`
}

export function formatGridDistance(feet: number | null, english: boolean) {
  return feet === null ? '—' : `${formatDistance(feet, english, true)} · ${formatSquares(feet, english)}`
}

export function formatTravelDistance(travelUnits: number | null, english: boolean) {
  if (travelUnits === null) return '—'
  const number = english ? englishNumber : metricNumber
  return `${number.format(travelUnits * kilometersPerTravelUnit)} km`
}

const parseDistance = (value: string) => Number(value.replace(',', '.'))

export function distanceText(text: string, english: boolean) {
  if (english) {
    return text.replace(/(?<![\p{L}\p{N}])(one|five|\d+(?:\.\d+)?)[ -]miles?(?![\p{L}])/giu, (_, miles: string) =>
      formatTravelDistance(miles.toLowerCase() === 'one' ? 1 : miles.toLowerCase() === 'five' ? 5 : Number(miles), true))
  }
  if (text === 'pé') return formatDistance(1, false, true)
  return text
    .replace('na proporção de 2 pés de velocidade por pé percorrido', 'gastando o dobro de Velocidade')
    .replace(/2 pés (?:de velocidade )?por pé percorrido/gi, 'o dobro de Velocidade')
    .replace(/(\d+) pés de largura, (\d+) de comprimento e (\d+) de altura/g,
      '$1 pés de largura, $2 pés de comprimento e $3 pés de altura')
    .replace(/(\d+(?:[,.]\d+)?) a (\d+(?:[,.]\d+)?) pés(?![\p{L}])/gu, (_, from: string, to: string) =>
      `${metricNumber.format(feetToMeters(parseDistance(from)))} a ${formatDistance(parseDistance(to), false)}`)
    .replace(/(?<![\p{L}\p{N}])(\d+(?:[,.]\d+)?) p(?:és|é)(?![\p{L}])/gu, (_, feet: string) => formatDistance(parseDistance(feet), false))
    .replace(/(?<![\p{L}\p{N}])(uma|cinco|\d+(?:[,.]\d+)?) milhas?(?![\p{L}])/gu, (_, miles: string) =>
      formatTravelDistance(miles === 'uma' ? 1 : miles === 'cinco' ? 5 : parseDistance(miles), false))
    .replace(/(?<![\p{L}\p{N}])(uma|\d+(?:[,.]\d+)?) polegadas?(?![\p{L}])/giu, (_, inches: string) =>
      `${metricNumber.format(feetToMeters((inches.toLowerCase() === 'uma' ? 1 : parseDistance(inches)) / 12) * 100)} cm`)
}
