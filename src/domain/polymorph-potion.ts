import type { Beast } from '../catalog/beasts'
import { beastById } from './beast-play'
import { between, roundsPer, trackedCondition } from './condition-effects'
import type { TrackedCondition } from './condition-effects'
import { isDamageKind } from './choices'
import type { DamageKind } from './choices'
import { sizes } from './size-play'
import type { CreatureSize } from './size-play'

export const polymorphPotion = 'potion-polymorph'

// Alpha 4 p. 88 names 36 results. Use the bestiary only where there is a matching form.
const listedBeasts: [string, string, string?][] = [
  ['Sapo', 'Toad', 'frog-toad'], ['Ovelha', 'Sheep'], ['Galinha', 'Chicken', 'chicken'],
  ['Raposa', 'Fox'], ['Javali', 'Boar', 'boar'], ['Falcão', 'Hawk', 'hawk'],
  ['Cabra', 'Goat'], ['Rato', 'Rat', 'rat'], ['Texugo', 'Badger', 'badger'],
  ['Polvo', 'Octopus'], ['Coelho', 'Rabbit', 'rabbit'], ['Coruja', 'Owl', 'owl'],
  ['Camelo', 'Camel'], ['Cavalo', 'Horse', 'horse-riding'], ['Lhama', 'Llama'],
  ['Gato', 'Cat', 'cat'], ['Crocodilo', 'Crocodile', 'alligator-crocodile'], ['Vaca', 'Cow', 'cattle'],
  ['Alce', 'Moose'], ['Uapiti', 'Elk'], ['Aranha gigante', 'Giant Spider', 'spider-giant'],
  ['Víbora', 'Viper'], ['Lobo', 'Wolf', 'wolf'], ['Símio', 'Ape', 'ape'],
  ['Golfinho', 'Dolphin'], ['Pombo', 'Pigeon'], ['Tigre', 'Tiger'],
  ['Leão', 'Lion'], ['Touro', 'Bull', 'cattle'], ['Tubarão', 'Shark'],
  ['Águia', 'Eagle'], ['Urso', 'Bear', 'bear'], ['Elefante', 'Elephant', 'elephant'],
  ['Caranguejo', 'Crab'], ['Enguia elétrica', 'Electric Eel', 'electric-eel'], ['Tiranossauro', 'Tyrannosaurus', 'tyrannosaurus-rex'],
]

export const polymorphTable = listedBeasts.map(([name, original, reference], index) => {
  const roll = 10 * (Math.floor(index / 6) + 1) + index % 6 + 1
  return { roll, id: `d66-${roll}`, name, original, reference }
})

export type TableBeastProfile = {
  name?: string; hd: number; size: CreatureSize; armor: number; speed: number; fly?: number; swim?: number; breathMinutes?: number
  immune?: DamageKind[]; weak?: DamageKind[]; statusImmunities?: TrackedCondition[]; notes?: string
}
type PolymorphSelection = { kind: 'chosen'; beast: string } | { kind: 'rolled'; roll: number }
export type PolymorphChoice = PolymorphSelection & { profile?: TableBeastProfile }
export type PolymorphForm = { duration: 'potion'; remaining: number; choice: PolymorphChoice; beast?: never }

const byRoll = new Map(polymorphTable.map((row) => [row.roll, row]))
const byName = new Map(polymorphTable.map((row) => [row.id, row]))
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const shortText = (value: unknown, limit: number) => typeof value === 'string' && value.trim() === value && between(value.length, 1, limit)
const validList = <T>(value: unknown, item: (entry: unknown) => entry is T): value is T[] =>
  Array.isArray(value) && new Set(value).size === value.length && value.every(item)

function validProfile(value: unknown, needsName: boolean): value is TableBeastProfile {
  if (!isRecord(value)) return false
  const { name, hd, size, armor, speed, fly, swim, breathMinutes, immune, weak, statusImmunities, notes } = value
  return (needsName ? shortText(name, 80) : name === undefined)
    && between(hd, 1, 999) && sizes.some((entry) => entry === size) && between(armor, 0, 999) && between(speed, 0, 999)
    && (fly === undefined || between(fly, 1, 999)) && (swim === undefined || between(swim, 1, 999))
    && (breathMinutes === undefined || between(breathMinutes, 1, 120))
    && (immune === undefined || validList(immune, isDamageKind)) && (weak === undefined || validList(weak, isDamageKind))
    && (statusImmunities === undefined || validList(statusImmunities, trackedCondition)) && (notes === undefined || shortText(notes, 1000))
}

export function polymorphSource(choice: PolymorphSelection) {
  if (choice.kind === 'rolled') {
    const row = byRoll.get(choice.roll)
    if (row) return { row, beast: row.reference ? beastById(row.reference) : undefined, custom: false }
    return
  }
  if (choice.beast === 'table') return { custom: true }
  const beast = beastById(choice.beast)
  if (beast) return { beast, custom: false }
  const row = byName.get(choice.beast)
  if (row && !row.reference) return { row, custom: false }
}

function isPolymorphChoice(value: unknown): value is PolymorphChoice {
  if (!isRecord(value)) return false
  const { kind, roll, beast, profile } = value
  const source = kind === 'rolled' && typeof roll === 'number' && beast === undefined ? polymorphSource({ kind, roll })
    : kind === 'chosen' && typeof beast === 'string' && roll === undefined ? polymorphSource({ kind, beast }) : undefined
  return !!source && (source.beast ? profile === undefined : validProfile(profile, source.custom))
}

export function isPolymorphForm(value: unknown): value is PolymorphForm {
  return isRecord(value) && value.duration === 'potion' && value.beast === undefined
    && between(value.remaining, 1, roundsPer.hour) && isPolymorphChoice(value.choice)
}

export function potionBeast(choice: unknown, level: number): Beast | undefined {
  if (!isPolymorphChoice(choice)) return
  const source = polymorphSource(choice)!
  if (source.beast) {
    if (choice.kind === 'chosen' && source.beast.hd > level) return
    return source.row ? { ...source.beast, name: source.row.name, original: source.row.original } : source.beast
  }
  const profile = choice.profile!
  if (choice.kind === 'chosen' && profile.hd > level) return
  const modes = [profile.fly && `Fly ${profile.fly}'`, profile.swim && `Swim ${profile.swim}'`].filter(Boolean).join(', ')
  return {
    id: source.row?.id ?? 'table', name: source.row?.name ?? profile.name!, original: source.row?.original ?? profile.name!,
    description: { pt: '', en: '' }, size: profile.size, hd: profile.hd, hitDice: String(profile.hd), page: 88,
    hp: '', threat: '', stats: { Armor: String(profile.armor), Speed: `${profile.speed}'${modes ? ` (${modes})` : ''}` },
    actions: [], abilities: [],
  }
}

export function elapsePolymorph(form: PolymorphForm, elapsed: number): PolymorphForm | undefined {
  return form.remaining > elapsed ? { ...form, remaining: form.remaining - elapsed } : undefined
}
