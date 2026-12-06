export const feetPerSquare = 5
export const metersPerSquare = 2
export const kilometersPerTravelUnit = 2
const metricNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false })
const centimetersPerFoot = (metersPerSquare * 100) / feetPerSquare

export function formatDistance(feet: number, english: boolean, compact = false) {
  if (english) return `${feet} ft`
  const centimeters = feet * centimetersPerFoot
  if (centimeters % 100 !== 0) return `${Math.round(centimeters)} cm`
  const meters = centimeters / 100
  return `${meters} ${compact ? 'm' : Math.abs(meters) === 1 ? 'metro' : 'metros'}`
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
  const meters = Math.round(travelUnits * kilometersPerTravelUnit * 1000)
  const kilometers = Math.trunc(meters / 1000)
  const remainder = meters % 1000
  if (!remainder) return `${kilometers} km`
  if (!kilometers) return `${remainder} m`
  return `${kilometers} km ${english ? 'and' : 'e'} ${remainder} m`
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
    .replace(/(\d+(?:[,.]\d+)?) (a|por) (\d+(?:[,.]\d+)?) pés(?![\p{L}])/gu,
      (_, left: string, separator: string, right: string) =>
        `${formatDistance(parseDistance(left), false, true)} ${separator === 'por' ? '×' : 'a'} ${formatDistance(parseDistance(right), false, true)}`)
    .replace(/(\d+) \((d\d+) × (\d+)\) pés(?![\p{L}])/gu, (_, average: string, dice: string, step: string) =>
      `${formatDistance(Number(average), false)} (${dice} × ${formatDistance(Number(step), false, true)})`)
    .replace(/(?<![\p{L}\p{N}])(\d+(?:[,.]\d+)?)(?:\s+p(?:és|é)(?![\p{L}])|\s?['’′](?![\p{L}]))/gu,
      (_, feet: string) => formatDistance(parseDistance(feet), false))
    .replace(/\bum pé(?= de (?:lado|profundidade|espessura|diâmetro|largura|comprimento|altura)\b)/giu,
      formatDistance(1, false))
    .replace(/(?<![\p{L}\p{N}])(uma|cinco|\d+(?:[,.]\d+)?) milhas?(?![\p{L}])/gu, (_, miles: string) =>
      formatTravelDistance(miles === 'uma' ? 1 : miles === 'cinco' ? 5 : parseDistance(miles), false))
    .replace(/(?<![\p{L}\p{N}])(uma|\d+(?:[,.]\d+)?) polegadas?(?![\p{L}])/giu, (_, inches: string) =>
      `${Math.round((inches.toLowerCase() === 'uma' ? 1 : parseDistance(inches)) * centimetersPerFoot / 12)} cm`)
}
