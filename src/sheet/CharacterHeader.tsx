import { useId } from 'react'
import type { ReactNode } from 'react'
import { Clover, Feather, Heart, PencilLine, RotateCcw, Shield, Sparkles, Swords } from 'lucide-react'
import { draconicName } from '../catalog/draconic'
import type { Character } from '../domain/character'
import { trackedStatistics } from '../domain/tracked-statistics'
import type { SheetProps } from './PeopleSheet'
import { displayName, useLanguage, useT } from './language'

export type SheetMode = 'create' | 'play'

export function CharacterHeader({ state, sheet, change, mode, canPlay, switchMode, progressActions, onReset }: SheetProps & {
  mode: SheetMode; canPlay: boolean; switchMode: (mode: SheetMode) => void; progressActions?: ReactNode; onReset?: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const nameId = useId()
  const name = state.name.trim()
  const title = name || t('Novo Personagem', 'New Character')
  const initials = name ? name.split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase() : 'V'
  const ancestry = sheet.ancestry && draconicName(displayName(language, sheet.ancestry), sheet.draconicElement, language === 'en')
  const characterClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const hasPlayed = state.tracking !== undefined
  const DesignIcon = hasPlayed ? PencilLine : Feather

  return <header className={`character-heading character-heading-${mode}`}>
    {mode === 'create' && <div className="character-monogram" aria-hidden="true"><span>{initials}</span></div>}
    <div className="character-heading-details">
      {progressActions || <p className="character-edition">{t(`Nível ${sheet.level}`, `Level ${sheet.level}`)}</p>}
      <h1 id="hero-title" className={mode === 'create' ? 'sr-only' : undefined}>{title}</h1>
      {mode === 'create' && <div className="character-name">
        <label className="sr-only" htmlFor={nameId}>{t('Nome do personagem', 'Character name')}</label>
        <input id={nameId} value={state.name} maxLength={120} placeholder={t('Novo personagem', 'New character')}
          onChange={(event) => change({ name: event.target.value })} />
        <PencilLine size={17} aria-hidden="true" />
      </div>}
      {(ancestry || characterClass) && <p className="character-identity-line">{[ancestry, characterClass].filter(Boolean).join(' · ')}</p>}
    </div>
    <div className="character-heading-actions">
      <div className="sheet-mode" role="group" aria-label={t('Modo da ficha', 'Sheet view')}>
        <button type="button" aria-pressed={mode === 'create'} onClick={() => switchMode('create')}>
          <DesignIcon size={17} aria-hidden="true" />{hasPlayed ? t('Editar', 'Edit') : t('Criar', 'Create')}
        </button>
        <button type="button" aria-pressed={mode === 'play'} disabled={!canPlay}
          aria-describedby={canPlay ? undefined : 'creation-status'} onClick={() => switchMode('play')}><Swords size={17} aria-hidden="true" />{t('Jogar', 'Play')}</button>
      </div>
      {onReset && <button className="draft-reset" type="button" onClick={onReset}>
        <RotateCcw size={16} aria-hidden="true" />{t('Resetar ficha', 'Reset sheet')}
      </button>}
    </div>
  </header>
}

export function ResourceStrip({ sheet }: { sheet: Character }) {
  const t = useT()
  const values = [
    { key: 'hp', icon: Heart, label: t('Pontos de Vida', 'Hit points'), value: sheet.hp },
    { key: 'armor', icon: Shield, label: t('Armadura', 'Armor'), value: trackedStatistics(sheet).armor },
    { key: 'luck', icon: Clover, label: t('Sorte', 'Luck'), value: sheet.luck },
    ...(sheet.mana === null ? [] : [{ key: 'mana', icon: Sparkles, label: 'Mana', value: sheet.mana }]),
  ]
  return <div className="resource-summary resource-summary-compact">
    <dl className="hero-metrics" aria-label={t('Recursos', 'Resources')}>
      {values.map(({ key, label, value, icon: Icon }) => <div key={key} className={`hero-metric metric-${key}`}>
        <dt><Icon size={17} aria-hidden="true" />{label}</dt>
        <dd>{value ?? '—'}</dd>
      </div>)}
    </dl>
  </div>
}
