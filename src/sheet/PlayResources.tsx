import { useState } from 'react'
import Button from '@mui/material/Button'
import { BookOpen, Clover, Heart, PencilLine, Shield, Sparkles, Weight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { currentResources } from '../domain/sheet-tracking'
import type { SheetTracking } from '../domain/sheet-tracking'
import { trackedStatistics } from '../domain/tracked-statistics'
import { QuantityField, Section } from './controls'
import { useT } from './language'
import { PlayDialog } from './PlayDialog'
import type { SheetProps } from './PeopleSheet'

type ResourceId = 'hp' | 'mana' | 'fatigue' | 'luck' | 'study'
type Amount = { value: number | null; limit?: number | null }
type Metric = Amount & { id: ResourceId | 'armor'; label: string; title?: string; icon: LucideIcon }

export function PlayResources({ sheet, state, change }: SheetProps) {
  const t = useT()
  const tracking = state.tracking
  const current = currentResources(sheet, tracking)
  const { armor } = trackedStatistics(sheet, tracking)
  const [picked, setPicked] = useState<ResourceId>()
  const metrics: Metric[] = [
    { id: 'hp', label: t('PV', 'HP'), title: t('Pontos de Vida', 'Hit Points'), icon: Heart, value: current.hp, limit: current.maxHp },
    ...(current.mana === null ? [] : [{ id: 'mana' as const, label: 'Mana', icon: Sparkles, value: current.mana, limit: current.maxMana }]),
    { id: 'armor', label: t('Armadura', 'Armor'), icon: Shield, value: armor },
    { id: 'luck', label: t('Sorte', 'Luck'), icon: Clover, value: current.luck, limit: sheet.luck },
    { id: 'fatigue', label: t('Fadiga', 'Fatigue'), icon: Weight, value: current.fatigue, limit: 5 },
    { id: 'study', label: t('Dados de Estudo', 'Studied Dice'), icon: BookOpen, value: tracking?.counters?.study ?? 0 },
  ]
  const selected = metrics.find(({ id }) => id === picked)
  const close = () => setPicked(undefined)
  const save = (id: ResourceId, value: number) => {
    const updated: SheetTracking = id === 'study'
      ? { counters: { ...tracking?.counters, study: value } }
      : { [id]: value }
    change({ tracking: { ...tracking, ...updated } })
  }

  return <Section id="recursos-jogo" title={t('Recursos', 'Resources')}>
    <dl className="play-metrics">
      {metrics.map(({ id, label, title, icon: Icon, value, limit }) => {
        const editable = id !== 'armor' && value !== null
        const valueId = `play-${id}-value`
        return <div key={id} className={`play-metric metric-${id}`} data-editable={editable || undefined}>
          <dt><Icon size={16} aria-hidden="true" />{label}</dt>
          <dd>
            <span id={valueId}>{value ?? '—'}{limit != null && <> <span className="resource-cap">/ {limit}</span></>}</span>
            {editable && <button type="button" className="play-metric-edit" aria-haspopup="dialog" aria-describedby={valueId}
              aria-label={t(`Ajustar ${title ?? label}`, `Adjust ${title ?? label}`)} onClick={() => setPicked(id)}>
              <PencilLine size={14} aria-hidden="true" />
            </button>}
          </dd>
        </div>
      })}
    </dl>
    {picked && selected && selected.value !== null && <ResourceEditor key={picked} title={selected.title ?? selected.label}
      initial={selected.value} limit={selected.limit ?? undefined} onClose={close} onSave={(value) => save(picked, value)} />}
  </Section>
}

export function ResourceEditor({ title, initial, limit, onClose, onSave }: {
  title: string; initial: number; limit?: number; onClose: () => void; onSave: (value: number) => void
}) {
  const t = useT()
  const [value, setValue] = useState(String(initial))
  const amount = Number(value)
  // An existing pool above its usual limit can be spent down without losing the excess in a single edit.
  const maximum = limit ?? Number.MAX_SAFE_INTEGER
  const valid = (next: number) => Number.isSafeInteger(next) && next >= 0 && next <= Math.max(initial, maximum)
  const canSave = value !== '' && valid(amount) && amount !== initial
  return <PlayDialog title={title} open onClose={onClose}>
    <form className="play-resource-form" noValidate onSubmit={(event) => {
      event.preventDefault()
      if (canSave) {
        onSave(amount)
        onClose()
      }
    }}>
      <QuantityField label={t('Valor', 'Amount')} min={0} max={maximum} value={value} onChange={setValue}
        onStep={(next) => {
          if (!valid(next)) return
          setValue(String(next))
          if (next !== initial) onSave(next)
        }} />
      {limit !== undefined && <p className="quiet">{t('Limite', 'Limit')} · {limit}</p>}
      <Button type="submit" variant="contained" disabled={!canSave}>{t('Salvar', 'Save')}</Button>
    </form>
  </PlayDialog>
}
