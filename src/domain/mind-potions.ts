import { between } from './condition-effects'

export const controlPotionFamilies = ['control-beast', 'control-person', 'control-monster'] as const
export type ControlPotionFamily = typeof controlPotionFamilies[number]
export const mindPotionFamilies = ['clairaudience', 'clairvoyance', 'esp', ...controlPotionFamilies] as const
export type MindPotionFamily = typeof mindPotionFamilies[number]

// Alpha 4 p. 86 lists more specific targets than the general Being categories.
export const controlTargets = {
  'control-beast': ['beast'],
  'control-person': ['dwarf', 'elf', 'human', 'goblin'],
  'control-monster': ['dragon', 'plant', 'giant', 'undead'],
} as const
export type ControlTarget = typeof controlTargets[ControlPotionFamily][number]
export type ControlFocus = { family: ControlPotionFamily; target: ControlTarget; label?: string }
export type PotionFocus = ControlFocus | { family: 'esp' }
export type ControlOutcome = 'passed' | 'failed' | 'immune'

export const isControlPotion = (family: unknown): family is ControlPotionFamily => controlPotionFamilies.some((id) => id === family)
export const isMindPotion = (family: unknown): family is MindPotionFamily => mindPotionFamilies.some((id) => id === family)
export const isControlTarget = (family: ControlPotionFamily, target: unknown): target is ControlTarget =>
  controlTargets[family].some((id) => id === target)
export const isControlOutcome = (value: unknown): value is ControlOutcome =>
  value === 'passed' || value === 'failed' || value === 'immune'

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
export const targetLabelLimit = 80

export function isControlFocus(value: unknown): value is ControlFocus {
  if (!isRecord(value) || !isControlPotion(value.family) || !isControlTarget(value.family, value.target)) return false
  const { label } = value
  return label === undefined || typeof label === 'string' && label.trim() === label && between(label.length, 1, targetLabelLimit)
}

export const isPotionFocus = (value: unknown): value is PotionFocus => isRecord(value)
  && (value.family === 'esp' ? value.target === undefined && value.label === undefined : isControlFocus(value))

const potionNames: Record<MindPotionFamily, [string, string]> = {
  clairaudience: ['Clariaudiência', 'Clairaudience'],
  clairvoyance: ['Clarividência', 'Clairvoyance'],
  esp: ['Percepção Extrassensorial', 'ESP'],
  'control-beast': ['Controle de Fera', 'Control Beast'],
  'control-person': ['Controle de Pessoa', 'Control Person'],
  'control-monster': ['Controle de Monstro', 'Control Monster'],
}

const targetNames: Record<ControlTarget, [string, string]> = {
  beast: ['Fera', 'Beast'], dwarf: ['Anão', 'Dwarf'], elf: ['Elfo', 'Elf'], human: ['Humano', 'Human'],
  goblin: ['Goblin', 'Goblin'], dragon: ['Dragão', 'Dragon'], plant: ['Planta', 'Plant'],
  giant: ['Gigante', 'Giant'], undead: ['Morto-Vivo', 'Undead'],
}

export const mindPotionName = (family: MindPotionFamily, english: boolean) => potionNames[family][english ? 1 : 0]
export const controlTargetName = (target: ControlTarget, english: boolean) => targetNames[target][english ? 1 : 0]
export const controlledBeing = (focus: ControlFocus, english: boolean) => focus.label ?? controlTargetName(focus.target, english)

const perception: Record<'clairaudience' | 'clairvoyance' | 'esp', [string, string]> = {
  clairaudience: ['Ouça o que seres à sua escolha ouvem até alcance Distante.', 'Hear through beings of your choice out to Far.'],
  clairvoyance: ['Veja o que um ser à sua escolha vê até alcance Distante.', 'See through one being of your choice out to Far.'],
  esp: ['Telepatia até Distante. Enxergue seres capazes de pensar.', 'Telepathy out to Far. See beings capable of thought.'],
}

export function perceptionBenefit(family: keyof typeof perception, english: boolean) {
  return `${perception[family][english ? 1 : 0]} ${english ? 'Dense stone and metal block this sense.' : 'Pedra densa e metal bloqueiam esse sentido.'}`
}
