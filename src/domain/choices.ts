import { glossary } from '../catalog/glossary'
import type { ProgressState } from './progress'
import type { SheetTracking } from './sheet-tracking'

export const stats = glossary.stats

export type Stat = keyof typeof stats
export const statIds = Object.keys(stats) as Stat[]

export const skills = {
  melee: { name: glossary.skills.melee, stat: 'might', text: 'Atacar com armas brancas.' },
  brawl: { name: 'Briga', stat: 'might', text: 'Atacar com armas de briga, agarrar ou empurrar. Você pode tentar empurrar um alvo até uma categoria de tamanho maior que você. Se passar, empurre-o 5 pés ou derrube-o.' },
  finesse: { name: glossary.skills.finesse, stat: 'dexterity', text: 'Atacar com armas de Finesse, furtar itens de até 1 espaço e abrir fechaduras.' },
  sneak: { name: 'Furtividade', stat: 'dexterity', text: 'Aproxime-se sem ser percebido por um ser que você detectou. Estar iluminado impõe Desvantagem contra inimigos que enxergam.' },
  detect: { name: 'Detecção', stat: 'awareness', text: 'Perceber perigos e evitar ser surpreendido.' },
  mysticism: { name: 'Misticismo', stat: 'awareness', text: `Compreender o sobrenatural. Perícia de conjuração do ${glossary.people.luminary} e da Bruxa.` },
  survival: { name: 'Sobrevivência', stat: 'awareness', text: 'Rastrear e reconhecer animais, plantas e outros aspectos da natureza. Perícia de conjuração do Druida.' },
  ranged: { name: glossary.skills.ranged, stat: 'awareness', text: 'Atacar com armas à distância. Testes de Pontaria contra alvos em alcance Imediato sofrem Desvantagem.' },
  arcana: { name: 'Arcanismo', stat: 'reason', text: `Conhecer e aplicar magia. Perícia de conjuração do ${glossary.people.magus} e do Mago.` },
  craft: { name: 'Ofício', stat: 'reason', text: 'Avaliar e fabricar itens, e atacar com itens que não são armas convencionais. Sua dificuldade determina o valor que pode fabricar por Jornada.' },
  medicine: { name: 'Medicina', stat: 'reason', text: 'Conhecer e aplicar métodos de cura sem magia.' },
  influence: { name: 'Influência', stat: 'presence', text: 'Coagir, enganar, negociar ou convencer um inimigo a encerrar hostilidades. Perícia de conjuração do Feiticeiro.' },
  leadership: { name: 'Liderança', stat: 'presence', text: `Motivar, exercer diplomacia e comandar quem o segue voluntariamente. Perícia de conjuração do ${glossary.people.revelator}.` },
  performance: { name: 'Atuação', stat: 'presence', text: 'Demonstrar talento artístico e inspirar admiração.' },
} satisfies Record<string, { name: string; stat: Stat; text: string }>

export type Skill = keyof typeof skills
export const skillIds = Object.keys(skills) as Skill[]
export const arrays = [
  [5, 5, 5, 5, 3, 3], [6, 5, 5, 4, 3, 3], [6, 6, 4, 4, 3, 3], [6, 6, 5, 3, 3, 2],
  [7, 5, 4, 4, 3, 3], [7, 5, 5, 3, 3, 2], [7, 6, 4, 3, 3, 2], [7, 7, 3, 3, 2, 2],
] as const

export const elements = { acid: 'Ácido', cold: 'Frio', fire: 'Fogo', shock: 'Choque' } as const

export const damageKindNames = {
  other: ['Outro', 'Other'], acid: ['Ácido', 'Acid'], blunt: ['Contusão', 'Blunt'], cold: ['Frio', 'Cold'], fire: ['Fogo', 'Fire'],
  piercing: ['Perfuração', 'Piercing'], poison: ['Veneno', 'Poison'], shock: ['Choque', 'Shock'], slashing: ['Corte', 'Slashing'],
} as const
export type DamageKind = keyof typeof damageKindNames
export const damageKinds = Object.keys(damageKindNames) as DamageKind[]
export const isDamageKind = (value: unknown): value is DamageKind => typeof value === 'string' && Object.hasOwn(damageKindNames, value)
export const beingTypes = {
  artificial: 'Artificial', beast: 'Fera', cryptid: 'Criptídeo', fae: 'Feérico',
  humanlike: 'Humanoide', outer: 'Extraplanar', primordial: 'Primordial', undead: 'Morto-vivo',
  beyonder: 'Ser do Além', divine: 'Divino', djinn: 'Gênio', hellspawn: 'Infernal',
  plant: 'Planta', shapechanger: 'Metamorfo', slime: 'Limo', wyrm: 'Dragão',
} as const

export type PerkDecision = { id: string; variant?: string; skill?: Skill }
export type Purchase = { id: string; quantity: number; metal?: string; materialValue?: number }
export type Grip = '1h' | '2h'
export type Hand = 'left' | 'right'
export type EquippedWeapon = { item: string; copy: number; grip: Grip; hand?: Hand }
export type CharacterGender = 'masculine' | 'feminine'

export type Decisions = {
  name: string
  gender?: CharacterGender
  notes: string
  ancestry: string
  heroClass: string
  array: number | null
  base: Partial<Record<Stat, number>>
  potential: Stat | ''
  resistance: keyof typeof elements | ''
  ancestryTraining: Skill | ''
  trainings: Partial<Record<number, Skill>>
  perks: Record<string, PerkDecision>
  spells: Record<string, string>
  elfSkill: Skill | ''
  formulas: string[]
  pack: string
  purchases: Purchase[]
  stored: Record<string, number>
  armor: string
  clothing: string
  backpack: string
  weapons: EquippedWeapon[]
  heldFocus?: string
  focusHand?: Hand
  ritualDagger?: Pick<EquippedWeapon, 'item' | 'copy'>
  rulings: Record<string, string>
  tracking?: SheetTracking
  progress?: ProgressState
}

export const initialDecisions: Decisions = {
  name: '', gender: 'masculine', notes: '', ancestry: '', heroClass: '', array: null, base: {}, potential: '', resistance: '',
  ancestryTraining: '', trainings: {}, perks: {}, spells: {}, elfSkill: '', formulas: [], pack: '',
  purchases: [], stored: {}, armor: '', clothing: '', backpack: '', weapons: [], rulings: {},
}

export type Area = 'identidade' | 'atributos' | 'treinos' | 'habilidades' | 'magia' | 'alquimia' | 'equipamento' | 'progressao'
export type Issue = { area: Area; field: string; text: string; severity: 'pending' | 'error' }
export type IssueReporter = (area: Area, field: string, text: string, severity?: Issue['severity']) => void

export const coin = { silver: 100, gold: 10_000, wealth: 30_000 }

export function money(value: number, english = false) {
  const amount = Math.abs(value)
  const parts = [
    [Math.floor(amount / coin.gold), english ? 'g' : 'o'],
    [Math.floor(amount % coin.gold / coin.silver), english ? 's' : 'p'],
    [amount % coin.silver, 'c'],
  ] as const
  return `${value < 0 ? '−' : ''}${parts.filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}`).join(' ') || '0 c'}`
}

export function check(value: number | undefined, trained: boolean) {
  return value === undefined ? null : 20 - value * (trained ? 2 : 1)
}
