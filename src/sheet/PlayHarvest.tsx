import { useId, useState } from 'react'
import { grimHarvestHealing } from '../domain/assist-play'
import { spellById } from '../domain/abilities'
import type { Character } from '../domain/character'
import type { PlayAction, playResources } from '../domain/play'
import { FilterableSelectField, QuantityField } from './controls'
import { MechanicalText } from './MechanicalText'
import { displayName, useLanguage, useT } from './language'

export type HarvestDraft = { damage: string; count: string }
export const initialHarvestDraft: HarvestDraft[] = [{ damage: '', count: '1' }]
export const reportedDefeats = (draft: HarvestDraft[]) => draft.map(({ damage, count }) => ({ damage: Number(damage), count: Number(count) }))

export function HarvestFields({ draft, missingHp, onChange }: { draft: HarvestDraft[]; missingHp: number; onChange: (draft: HarvestDraft[]) => void }) {
  const t = useT()
  const id = useId()
  const healing = Math.min(missingHp, grimHarvestHealing(reportedDefeats(draft)) ?? 0)
  const change = (index: number, patch: Partial<HarvestDraft>) => onChange(draft.map((entry, row) => row === index ? { ...entry, ...patch } : entry))
  return <fieldset className="play-round-effect">
    <legend>{t('Colheita sombria', 'Grim Harvest')}</legend>
    <p className="mechanics"><MechanicalText text={t(
      'Registre o dano final do feitiço por inimigo abatido. Conte apenas os inimigos elegíveis. Artificiais e Mortos-Vivos ficam fora da contagem.',
      'Record the spell’s final damage per enemy killed. Count eligible enemies. Exclude Artificials and Undead.',
    )} /></p>
    {draft.map(({ damage, count }, index) => <div key={index}>
      <QuantityField id={`${id}-damage-${index}`} label={t('Dano final por inimigo', 'Final damage per enemy')}
        min={1} value={damage} onChange={(value) => change(index, { damage: value })} />
      <QuantityField id={`${id}-count-${index}`} label={t('Inimigos elegíveis abatidos', 'Eligible enemies killed')}
        min={1} value={count} onChange={(value) => change(index, { count: value })} />
      {draft.length > 1 && <button className="text-button" type="button" onClick={() => onChange(draft.filter((_, row) => row !== index))}>
        {t('Remover este total', 'Remove this total')}</button>}
    </div>)}
    <button className="text-button" type="button" onClick={() => onChange([...draft, { damage: '', count: '1' }])}>
      {t('Adicionar outro total de dano', 'Add another damage total')}</button>
    {healing > 0 && <p className="mechanics" aria-live="polite">
      <strong className="mechanic-key">{t(`Recuperação possível · ${healing} PV`, `Possible recovery · ${healing} HP`)}</strong></p>}
  </fieldset>
}

export function PlayHarvest({ sheet, current, act }: {
  sheet: Character; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [picked, setPicked] = useState('')
  const [draft, setDraft] = useState(initialHarvestDraft)
  const [last, setLast] = useState<number>()
  if (!sheet.countPerk('grim-harvest')) return null
  const options = [...spellById.values()].map((spell) => ({ id: spell.id, name: displayName(language, spell) }))
    .sort((a, b) => a.name.localeCompare(b.name, language))
  const defeats = reportedDefeats(draft)
  const missingHp = (current.maxHp ?? 0) - (current.hp ?? 0)
  const healed = Math.min(missingHp, grimHarvestHealing(defeats) ?? 0)
  const ready = !!picked && !current.dead && healed > 0
  return <details className="reference play-recovery-source">
    <summary>{t('Colheita sombria após a conjuração', 'Grim Harvest after casting')}</summary>
    <div className="play-tracker-body">
      <FilterableSelectField id="play-harvest-source" label={t('Feitiço próprio que causou o abate', 'Your spell that caused the kill')}
        value={picked} options={options} onChange={setPicked} searchLabel={t('Buscar feitiço', 'Search spells')} />
      <HarvestFields draft={draft} missingHp={missingHp} onChange={setDraft} />
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        if (!ready) return
        act({ type: 'grim-harvest', spell: picked, defeats })
        setLast(healed)
        setDraft(initialHarvestDraft)
      }}>{t('Aplicar cura da Colheita', 'Apply Grim Harvest healing')}</button></div>
      {last !== undefined && <p role="status">{t(`Colheita sombria · +${last} PV`, `Grim Harvest · +${last} HP`)}</p>}
    </div>
  </details>
}
