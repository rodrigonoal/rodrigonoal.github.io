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
  if (entry.id === 'naturally-attuned') return english
    ? 'Learn one Spell of your choice. Use your class casting skill, or choose a casting skill if your class has none. Once per Round, this Spell costs 1 less Mana on its Delivery.'
    : 'Aprenda um feitiço de sua escolha. Use a perícia de conjuração da sua classe ou escolha uma perícia de conjuração se a classe não tiver. Uma vez por rodada, a Forma de Entrega desse feitiço custa 1 Mana a menos.'
  const text = english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text
  if (!element) return text
  const damage = elementName(element, english).toLocaleLowerCase(english ? 'en' : 'pt-BR')
  if (entry.id === 'draconic-resilience') return english ? `You take half damage from ${damage}, rounded down.` : `Você sofre metade do dano de ${damage}, arredondada para baixo.`
  return text
}
