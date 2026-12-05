type Copy = { name: string; text: string }
type Rule = { pt: Copy; en: Copy }
export type CreatureRules = { actions?: Rule[]; abilities?: Rule[] }

export const rule = (ptName: string, ptText: string, enName: string, enText: string): Rule => ({
  pt: { name: ptName, text: ptText }, en: { name: enName, text: enText },
})
export const melee = (pt: string, en: string, damage: string) => rule(pt, `Ataque corpo a corpo · ${damage}.`, en, `Melee Attack · ${damage}.`)
export const ranged = (pt: string, en: string, damage: string) => rule(pt, `Ataque à distância · ${damage}.`, en, `Ranged Attack · ${damage}.`)
export const combo = (pt: string, en: string) => rule('Combo', pt, 'Combo', en)
export const bite = (damage: string) => melee('Mordida', 'Bite', damage)
export const claw = (damage: string) => melee('Garra', 'Claw', damage)
export const immutable = rule('Imutável', 'A criatura não pode ser transformada.', 'Immutable', 'The creature cannot be transformed.')
export const magicWard = (rank: 1 | 2 | 3) => rule(`Proteção contra magia ${['I', 'II', 'III'][rank - 1]}`,
  `Se for alvo involuntário, a conjuração só a afeta se o teste superar a dificuldade em pelo menos ${rank}.`,
  `Magic Ward ${['I', 'II', 'III'][rank - 1]}`, `An unwilling casting only affects this creature if the Check beats its Difficulty by at least ${rank}.`)
