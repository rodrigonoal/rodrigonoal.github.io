import type { CharacterGender } from '../domain/choices'
import { nameInLanguage } from './editorial-names'
import { ancestries, classes, perks } from './people'

const masculine: Readonly<Record<string, string>> = { witch: 'Bruxo' }
const feminine: Readonly<Record<string, string>> = {
  human: 'Humana',
  dwarf: 'Anã',
  elf: 'Elfa',
  draken: 'Draconata',
  barbarian: 'Bárbara',
  bard: 'Barda',
  dancer: 'Dançarina',
  fighter: 'Guerreira',
  gunslinger: 'Pistoleira',
  hunter: 'Caçadora',
  luminary: 'Clériga',
  magus: 'Cavaleira Arcana',
  merchant: 'Mercadora',
  revelator: 'Paladina',
  rogue: 'Ladina',
  sorcerer: 'Feiticeira',
  wizard: 'Maga',
}

type NamedEntry = { id: string; name: string; original: string }

export function characterName(entry: NamedEntry, gender: CharacterGender = 'masculine', english = false) {
  if (english) return entry.original
  return (gender === 'feminine' ? feminine : masculine)[entry.id] ?? entry.name
}

export function namedForCharacter<T extends NamedEntry>(entry: T | undefined, gender?: CharacterGender): T | undefined {
  if (!entry) return undefined
  const name = characterName(entry, gender)
  return name === entry.name ? entry : { ...entry, name }
}

export const englishPeopleNames = new Map([
  ...[...ancestries, ...classes].flatMap((entry) => [entry.name, characterName(entry, 'masculine'), characterName(entry, 'feminine')]
    .map((name) => [name, entry.original] as const)),
  ...perks.map((entry) => [entry.name, nameInLanguage(entry, true)] as const),
])
