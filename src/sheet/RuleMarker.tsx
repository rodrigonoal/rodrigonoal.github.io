import { Droplet, Flame, Hammer, Skull, Snowflake, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { DamageBase } from '../catalog/magic'
import { HelperText } from './HelperText'

export const damageTypes = {
  Ácido: { name: 'Acid', icon: Droplet, tone: 'acid' },
  Choque: { name: 'Shock', icon: Zap, tone: 'shock' },
  Contusão: { name: 'Blunt', icon: Hammer, tone: 'blunt' },
  Fogo: { name: 'Fire', icon: Flame, tone: 'fire' },
  Frio: { name: 'Cold', icon: Snowflake, tone: 'cold' },
  Veneno: { name: 'Poison', icon: Skull, tone: 'poison' },
} satisfies Record<DamageBase, { name: string; icon: LucideIcon; tone: string }>

export type RuleMarker = { icon: LucideIcon; tone: string; label: string; amount?: string }

export function RuleMarkers({ markers, id }: { markers: RuleMarker[]; id?: string }) {
  if (!markers.length) return null
  return <span className="rule-markers" id={id}>
    {markers.map(({ icon: Icon, tone, label, amount }) =>
      <HelperText key={label} text={label}><span className={`reference-marker reference-marker-${tone}`} role="img" aria-label={label}>
        <Icon size={16} aria-hidden="true" />{amount && <span aria-hidden="true">{amount}</span>}
      </span></HelperText>)}
  </span>
}
