export function feetToMeters(feet: number) {
  return feet === 0 ? 0 : Math.max(1, Math.round(feet * 0.3048))
}

export function formatDistance(feet: number, english: boolean, compact = false) {
  if (english) return `${feet} ft`
  const meters = feetToMeters(feet)
  return `${meters} ${compact ? 'm' : meters === 1 ? 'metro' : 'metros'}`
}

const parseFeet = (value: string) => Number(value.replace(',', '.'))

export function distanceText(text: string, english: boolean) {
  if (english) return text
  if (text === 'pé') return 'metro'
  return text
    .replace('na proporção de 2 pés de velocidade por pé percorrido', 'gastando o dobro de Velocidade')
    .replace(/2 pés (?:de velocidade )?por pé percorrido/gi, 'o dobro de Velocidade')
    .replace(/(\d+) pés de largura, (\d+) de comprimento e (\d+) de altura/g,
      '$1 pés de largura, $2 pés de comprimento e $3 pés de altura')
    .replace(/(\d+(?:[,.]\d+)?) a (\d+(?:[,.]\d+)?) pés(?![\p{L}])/gu, (_, from: string, to: string) =>
      `${feetToMeters(parseFeet(from))} a ${formatDistance(parseFeet(to), false)}`)
    .replace(/(?<![\p{L}\p{N}])(\d+(?:[,.]\d+)?) p(?:és|é)(?![\p{L}])/gu, (_, feet: string) => formatDistance(parseFeet(feet), false))
}
