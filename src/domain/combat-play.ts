import { weaponProperties } from '../catalog/gear'
import { damageRollText } from './attack-dice'
import type { AttackDiceModifiers } from './attack-dice'
import type { Character } from './character'
import { attackCrit, attackInPlay, rangeNames } from './gear'

export type PlayedAttack = Omit<ReturnType<typeof attackInPlay>, 'grip'> & { grip: string | null }

export function boulderAttack(sheet: Character, dice: AttackDiceModifiers, berserk: boolean): PlayedAttack {
  const barbarianBonus = berserk && sheet.heroClass?.id === 'barbarian' ? Math.floor(sheet.level / 4) : 0
  const rageStep = Number(berserk && sheet.heroClass?.id === 'barbarian')
  const exalt = sheet.heroClass?.id === 'revelator' && sheet.level >= 10
  const damage = damageRollText({ base: 6, die: true, count: 3, steps: rageStep,
    bonusPerDie: barbarianBonus + Number(exalt), exploding: barbarianBonus > 0 }, dice)
  const notes = [{ id: 'boulder', pt: 'Use quando houver um rochedo à mão e sua forma puder empunhá-lo.',
    en: 'Use when a boulder is available and your form can wield it.' }]
  if (exalt) notes.push({ id: 'exalted-damage',
    pt: 'Exaltar · o dano já inclui +1 por dado. Some mais 1 por dado contra Infernais e Mortos-Vivos.',
    en: 'Exalt · damage includes +1 per die. Add 1 more per die against Hellspawn and Undead.',
  })
  return {
    id: 'boulder', name: 'Rochedo', damage, alternativeDamage: null, range: rangeNames.close, rangeFeet: 5, rangeDoubled: false,
    grip: null, closeHindered: false, criticEffect: attackCrit.pt,
    critic: 20 - (sheet.heroClass?.id === 'fighter' ? Math.floor((sheet.level + 2) / 4) : 0),
    properties: [{ id: 'thrown', ...weaponProperties.thrown, active: true }],
    skills: sheet.skillList.filter(({ id }) => id === 'melee').map(({ name, trained, difficulty }) => ({ id: 'melee', name, trained, difficulty })),
    notes, ammunition: undefined,
  }
}

export const breathAttackDamage = (dice?: AttackDiceModifiers) =>
  damageRollText({ base: 6, die: true, count: 2, exploding: true }, dice)

export const breathAttackText = (text: string, dice: AttackDiceModifiers) =>
  text.replace(breathAttackDamage(), breathAttackDamage(dice))
