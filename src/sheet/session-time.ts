import { roundsPer } from '../domain/condition-effects'

const units = [
  [roundsPer.day, 'dia', 'dias', 'Day', 'Days'],
  [roundsPer.shift, 'Jornada', 'Jornadas', 'Shift', 'Shifts'],
  [roundsPer.hour, 'hora', 'horas', 'hour', 'hours'],
  [roundsPer.minute, 'minuto', 'minutos', 'minute', 'minutes'],
  [roundsPer.round, 'rodada', 'rodadas', 'round', 'rounds'],
] as const

export function formatSessionTime(rounds: number, english: boolean) {
  let remainder = rounds
  const parts: string[] = []
  for (const [size, pt, ptPlural, en, enPlural] of units) {
    const count = Math.floor(remainder / size)
    if (!count) continue
    parts.push(`${count.toLocaleString(english ? 'en' : 'pt-BR')} ${english ? count === 1 ? en : enPlural : count === 1 ? pt : ptPlural}`)
    remainder %= size
  }
  return parts.length ? parts.join(' + ') : english ? '0 rounds' : '0 rodadas'
}
