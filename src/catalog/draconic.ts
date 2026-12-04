import { elements } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { englishElements } from './locale'
import type { Feature } from './people'
import { englishPeopleText } from './people-en'

export type DraconicElement = Exclude<Decisions['resistance'], ''>
export const draconicElements = Object.keys(elements) as DraconicElement[]

export const elementName = (element: DraconicElement, english: boolean) =>
  (english ? englishElements : elements)[element]

export const draconicName = (name: string, element: Decisions['resistance'], english: boolean) =>
  element ? `${name} (${elementName(element, english)})` : name

export function traitText(entry: Feature, element: Decisions['resistance'], english: boolean) {
  const text = english ? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text
  if (!element) return text
  const damage = elementName(element, english).toLocaleLowerCase(english ? 'en' : 'pt-BR')
  if (entry.id === 'breath-attack') return english ? `${text} The breath deals ${damage} damage.` : `${text} O Sopro causa dano de ${damage}.`
  if (entry.id === 'draconic-resilience') return english ? `You take half damage from ${damage}, rounded down.` : `Você sofre metade do dano de ${damage}, arredondada para baixo.`
  return text
}
