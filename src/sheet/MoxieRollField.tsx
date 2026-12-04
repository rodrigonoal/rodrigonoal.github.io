import type { Moxie } from '../domain/pugilist-play'
import { integerOptions, SelectField } from './controls'
import { useT } from './language'

export function MoxieRollField({ id, sides, value, onChange, label }: {
  id: string; sides?: Moxie['sides']; value: string; onChange: (value: string) => void; label?: string
}) {
  const t = useT()
  if (!sides) return null
  return <SelectField id={id} label={label ?? t(`Coragem no dano · Cd${sides}`, `Moxie on damage · Cd${sides}`)}
    value={value} options={integerOptions(1, sides)} onChange={onChange} />
}
