import { useId } from 'react'
import { Clover, Feather, Heart, PencilLine, RotateCcw, Shield, Sparkles, Swords } from 'lucide-react'
import { draconicName } from '../catalog/draconic'
import { glossary } from '../catalog/glossary'
import type { Character } from '../domain/character'
import type { playResources, PlayState } from '../domain/play'
import type { SheetProps } from './PeopleSheet'
import { displayName, useLanguage, useT } from './language'

export type SheetMode = 'create' | 'play'

function resourceValue(current: number | null, max: number | null) {
  return <>{current} <span className="resource-cap">/ {max}</span></>
}

export function CharacterHeader({ state, sheet, change, mode, switchMode, onReset }: SheetProps & {
  mode: SheetMode; switchMode: (mode: SheetMode) => void; onReset?: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const nameId = useId()
  const name = state.name.trim()
  const title = name || t('Novo personagem', 'New character')
  const initials = name ? name.split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase() : 'V'
  const ancestry = sheet.ancestry && draconicName(displayName(language, sheet.ancestry), sheet.draconicElement, language === 'en')
  const characterClass = sheet.heroClass && displayName(language, sheet.heroClass)

  return <header className={`character-heading character-heading-${mode}`}>
    <div className="character-monogram" aria-hidden="true"><span>{initials}</span></div>
    <div className="character-heading-details">
      <p className="character-edition">{t(`Nível ${sheet.level}`, `Level ${sheet.level}`)}</p>
      <h1 id="hero-title" className={mode === 'create' ? 'sr-only' : undefined}>{title}</h1>
      {mode === 'create' && <div className="character-name">
        <label className="sr-only" htmlFor={nameId}>{t('Nome do personagem', 'Character name')}</label>
        <input id={nameId} value={state.name} placeholder={t('Novo personagem', 'New character')}
          onChange={(event) => change({ name: event.target.value })} />
        <PencilLine size={17} aria-hidden="true" />
      </div>}
      {(ancestry || characterClass) && <p className="character-identity-line">{[ancestry, characterClass].filter(Boolean).join(' · ')}</p>}
    </div>
    <div className="character-heading-actions">
      <div className="sheet-mode" role="group" aria-label={t('Modo da ficha', 'Sheet view')}>
        <button type="button" aria-pressed={mode === 'create'} onClick={() => switchMode('create')}><Feather size={17} aria-hidden="true" />{t('Criar', 'Create')}</button>
        <button type="button" aria-pressed={mode === 'play'} onClick={() => switchMode('play')}><Swords size={17} aria-hidden="true" />{t('Jogar', 'Play')}</button>
      </div>
      {onReset && <button className="draft-reset" type="button" onClick={onReset}>
        <RotateCcw size={16} aria-hidden="true" />{t('Resetar ficha', 'Reset sheet')}
      </button>}
    </div>
  </header>
}

export function ResourceStrip({ sheet, compact = false, current, fatigue = 0 }: {
  sheet: Character; compact?: boolean; current?: ReturnType<typeof playResources>; fatigue?: PlayState['fatigue']
}) {
  const t = useT()
  const hp = { key: 'hp', icon: Heart, label: compact ? t('Pontos de Vida', 'Hit points') : t('PV', 'HP'),
    value: current && current.hp !== null ? resourceValue(current.hp, current.maxHp) : sheet.hp }
  const mana = sheet.mana === null ? [] : [{ key: 'mana', icon: Sparkles, label: 'Mana',
    value: current ? resourceValue(current.mana, sheet.mana) : sheet.mana }]
  const common = [
    { key: 'armor', icon: Shield, label: t('Armadura', 'Armor'), value: current?.armor ?? sheet.gear.armorRating },
    { key: 'luck', icon: Clover, label: t('Sorte', 'Luck'), value: current?.luck ?? sheet.luck },
  ]
  const values = compact ? [hp, ...common, ...mana] : [hp, ...mana, ...common]
  const castMax = current?.castMax ?? sheet.castMax
  return <div className={`resource-summary ${compact ? 'resource-summary-compact' : 'resource-summary-play'}`}>
    <dl className="hero-metrics" aria-label={t('Recursos', 'Resources')} data-count={values.length + Number(!compact && Boolean(current))}>
      {values.map(({ key, label, value, icon: Icon }) => <div key={key} className={`hero-metric metric-${key}`}>
        <dt><Icon size={17} aria-hidden="true" />{label}</dt>
        <dd aria-live={current ? 'polite' : undefined}>{value ?? '—'}</dd>
      </div>)}
      {!compact && current && <div className="hero-metric metric-fatigue"><dt>{t('Fadiga', 'Fatigue')}</dt><dd aria-live="polite">{fatigue} / 5</dd></div>}
    </dl>
    {!compact && castMax !== null && <p className="mana-limit">{t(glossary.casting.castMax, 'Max Mana per Spell')} <strong>{castMax}</strong></p>}
  </div>
}
