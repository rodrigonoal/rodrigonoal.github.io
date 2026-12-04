import type { Requirement } from '../catalog/people'
import { spellById } from '../domain/abilities'
import { skills, stats } from '../domain/choices'
import type { Skill } from '../domain/choices'
import { displayName, englishSkills, englishStats, translate } from './language'
import type { Language } from './language'

export function perkRequirementText(rule: Requirement, language: Language) {
  const t = translate(language)
  const or = t(' ou ', ' or ')
  if (rule.kind === 'stat') return `${t(stats[rule.stat], englishStats[rule.stat])} ${rule.min}+`
  if (rule.kind === 'training') {
    const names = rule.any.map((value) => {
      const id = value as Skill
      return t(skills[id]?.name ?? value, englishSkills[id] ?? value)
    })
    return `${t('Treino em', 'Trained in')} ${names.join(or)}`
  }
  if (rule.kind === 'spell') {
    if (!rule.any.length) return t('Conhecer um feitiço', 'Know any spell')
    const names = rule.any.map((id) => displayName(language, spellById.get(id) ?? { name: id }))
    return `${t('Feitiço', 'Spell')}: ${names.join(or)}`
  }
  if (rule.kind === 'object-spell') return t('Conhecer um feitiço que crie objetos', 'Know a spell that creates objects')
  return t('Escolher um atributo abaixo de 7', 'Choose a stat below 7')
}
