import { preferredAttackSkill } from '../domain/gear'
import { titleCase } from '../catalog/editorial-names'
import { formatDistance } from '../sheet/distance'
import type { SheetPayload } from './sheet'

type AttackRow = {
  name: string
  damage?: string
  critical?: string
  range?: string
  grip?: string
  check?: string
  properties?: string
}

export function combatOverview(sheet: SheetPayload) {
  const english = sheet.idioma === 'en'
  const distance = (feet: number) => formatDistance(feet, english, true)
  const attacks = sheet.combate.ataques.map((attack) => ({ ...attack, name: titleCase(attack.name) }))
    .sort((a, b) => Number(a.id === 'unarmed') - Number(b.id === 'unarmed'))
  const rows: AttackRow[] = attacks.map((attack) => {
    const check = preferredAttackSkill(attack.skills)
    return {
      name: attack.name,
      damage: [attack.damage, attack.alternativeDamage].filter(Boolean).join(' / '),
      critical: `${attack.critic}+`,
      range: attack.rangeFeet === null ? attack.range : distance(attack.rangeFeet),
      grip: attack.grip ?? undefined,
      check: check && `${check.name} ${check.difficulty ?? '—'}`,
      properties: attack.properties.filter(({ active }) => active).map(({ name }) => name).join(' · '),
    }
  })

  const breath = sheet.combate.ataqueNatural
  if (breath) {
    const saves = sheet.salvaguardas.filter(({ id }) => id === 'endure' || id === 'will')
    const reach = distance(15)
    rows.push({ name: breath.name, damage: breath.dano, range: english ? `${reach} cone` : `Cone de ${reach}`,
      check: saves.map(({ name, difficulty }) => `${name} ${difficulty ?? '—'}`).join(english ? ' or ' : ' ou ') })
  }

  const casts = [...new Set(sheet.magia?.feiticos.flatMap(({ conjuracoes }) =>
    conjuracoes.map(({ name, difficulty }) => `${name} ${difficulty ?? '—'}`),
  ))]
  if (casts.length) rows.push({ name: english ? 'Cast' : 'Conjurar', check: casts.join(' / ') })

  return { attacks, rows }
}
