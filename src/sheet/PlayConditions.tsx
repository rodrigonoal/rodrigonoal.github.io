import { useRef, useState } from 'react'
import Button from '@mui/material/Button'
import {
  Angry, ArrowDown, Ban, Brain, Eye, EyeOff, Flame, Ghost, HeartHandshake, Layers3,
  Link2, LockKeyhole, Moon, Plus, ShieldOff, Skull, Wind, X, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { statusRules } from '../catalog/status'
import { sheetConditionIds } from '../domain/sheet-tracking'
import type { SheetConditionId } from '../domain/sheet-tracking'
import { Section } from './controls'
import { HelperText } from './HelperText'
import { useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

const visuals = {
  berserk: [Angry, 'red'], blinded: [EyeOff, 'blue'], burning: [Flame, 'red'],
  charmed: [HeartHandshake, 'violet'], confused: [Brain, 'violet'], dazed: [Zap, 'blue'],
  frightened: [Ghost, 'violet'], incapacitated: [Ban, 'red'], invisible: [Eye, 'blue'],
  paralyzed: [LockKeyhole, 'blue'], prone: [ArrowDown, 'blue'], restrained: [Link2, 'blue'],
  sickened: [Skull, 'green'], suffocating: [Wind, 'red'], unconscious: [Moon, 'violet'],
  vulnerable: [ShieldOff, 'red'],
} satisfies Record<SheetConditionId, [LucideIcon, string]>

export function PlayConditions({ sheet, state, change }: SheetProps) {
  const language = useLanguage()
  const t = useT()
  const addButton = useRef<HTMLButtonElement>(null)
  const [selection, setSelection] = useState<SheetConditionId[]>()
  const recorded = state.tracking?.conditions ?? []
  const active = new Map<SheetConditionId, Set<string>>()
  for (const { id, note } of recorded) {
    const notes = active.get(id) ?? new Set<string>()
    if (note.trim()) notes.add(note.trim())
    active.set(id, notes)
  }
  if (sheet.gear.restrained) {
    const notes = active.get('restrained') ?? new Set<string>()
    notes.add(t('A armadura exige mais Força.', 'The armor requires more Might.'))
    active.set('restrained', notes)
  }
  const name = (id: SheetConditionId) => statusRules[id][language].name
  const available = sheetConditionIds.filter((id) => !active.has(id))
    .sort((left, right) => name(left).localeCompare(name(right), language))
  const close = () => setSelection(undefined)
  const add = () => {
    const newConditions = (selection ?? []).filter((id) => !active.has(id)).map((id) => ({ id, note: '' }))
    if (newConditions.length) change({ tracking: { ...state.tracking, conditions: [...recorded, ...newConditions] } })
    close()
  }
  const remove = (id: SheetConditionId) => {
    addButton.current?.focus()
    change({ tracking: { ...state.tracking, conditions: recorded.filter((entry) => entry.id !== id) } })
  }

  return <Section id="estados-jogo" title={t('Estados', 'Conditions')} icon={<Layers3 size={24} aria-hidden="true" />} lead={
    <button ref={addButton} type="button" className="play-condition-add" aria-haspopup="dialog"
      aria-label={t('Adicionar estados', 'Add conditions')} onClick={() => setSelection([])}>
      <Plus size={16} aria-hidden="true" />{t('Adicionar', 'Add')}
    </button>
  }>
    {active.size > 0 ? <ul className="play-condition-list">
      {[...active].map(([id, notes]) => {
        const [Icon, tone] = visuals[id]
        return <li key={id} data-tone={tone}>
          <HelperText text={<>
            <p>{statusRules[id][language].text}</p>
            {notes.size > 0 && <p>{[...notes].join(' · ')}</p>}
          </>} toggle>
            <span className="play-condition-label" tabIndex={0}><Icon size={16} aria-hidden="true" />{name(id)}</span>
          </HelperText>
          {recorded.some((entry) => entry.id === id) && <button type="button" onClick={() => remove(id)}
            aria-label={t(`Remover ${name(id)}`, `Remove ${name(id)}`)}><X size={16} aria-hidden="true" /></button>}
        </li>
      })}
    </ul> : <p className="quiet play-condition-empty">{t('Nenhum estado ativo.', 'No active conditions.')}</p>}
    <PlayDialog title={t('Adicionar estados', 'Add conditions')} open={selection !== undefined} onClose={close} footer={
      <Button variant="contained" onClick={add} disabled={!selection?.length}>{t('Adicionar', 'Add')}</Button>
    }>
      {available.length ? <div className="play-condition-options">
        {available.map((id) => {
          const [Icon, tone] = visuals[id]
          const rule = statusRules[id][language]
          return <label key={id} data-tone={tone}>
            <input type="checkbox" checked={selection?.includes(id) ?? false} aria-description={rule.text} onChange={(event) => {
              const checked = event.currentTarget.checked
              setSelection((prior) => checked ? [...(prior ?? []), id] : prior?.filter((value) => value !== id))
            }} />
            <HelperText text={rule.text}>
              <span className="play-condition-option-name"><Icon size={16} aria-hidden="true" />{rule.name}</span>
            </HelperText>
          </label>
        })}
      </div> : <p>{t('Todos os estados já estão ativos.', 'All conditions are already active.')}</p>}
    </PlayDialog>
  </Section>
}
