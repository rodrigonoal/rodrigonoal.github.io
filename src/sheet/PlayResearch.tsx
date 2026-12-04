import { useMemo, useState } from 'react'
import { alchemicalItems } from '../domain/alchemy-play'
import { perkById, spellById } from '../domain/abilities'
import type { Character } from '../domain/character'
import { beingTypes, skillIds, skills, statIds, stats } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { featureKey } from '../domain/feature-revision'
import type { FeatureLocation, FeatureValue, ResearchMethod } from '../domain/feature-revision'
import type { playResources } from '../domain/play'
import { canResearch, researchPerks, researchSources, validResearch } from '../domain/research'
import type { ResearchAction } from '../domain/research'
import { FilterableSelectField, SelectField } from './controls'
import type { Option } from './controls'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export type ResearchAccess = { decisions: Decisions; commit: (action: ResearchAction) => void }

function valueName(value: FeatureValue, language: ReturnType<typeof useLanguage>) {
  const entry = typeof value === 'string' ? spellById.get(value) ?? alchemicalItems.get(value) : perkById.get(value.id)
  const label = entry ? displayName(language, entry) : typeof value === 'string' ? value : value.id
  if (typeof value === 'string' || !value.variant || !entry || !('choice' in entry)) return label
  const english = language === 'en'
  const key = value.variant
  const spell = spellById.get(key)
  const option = entry.choice === 'attribute' ? (english ? englishStats : stats)[key as keyof typeof stats]
    : entry.choice === 'training' ? (english ? englishSkills[key as keyof typeof skills] : skills[key as keyof typeof skills]?.name)
      : entry.choice === 'spell' && spell ? displayName(language, spell)
        : entry.choice === 'being-type' ? (english ? key[0].toUpperCase() + key.slice(1) : beingTypes[key as keyof typeof beingTypes]) : undefined
  return `${label} · ${option ?? key}`
}

function sourceName(location: FeatureLocation, t: ReturnType<typeof useT>) {
  const level = 'level' in location ? location.level : 1
  if (location.kind === 'perk') return t('Talento de classe', 'Class perk')
  if (location.kind === 'advance-style') return t(`Estilo · Nível ${level}`, `Style · Level ${level}`)
  if (location.kind === 'secret' || location.kind === 'advance-secret') return t('Segredo arcano', 'Magical Secret')
  if (location.kind === 'spell' && location.slot.startsWith('elf')) return t('Feitiço élfico', 'Elven spell')
  return t(`Nível ${level}`, `Level ${level}`)
}

export function PlayResearch({ research, method, sheet, current }: {
  research: ResearchAccess; method: ResearchMethod; sheet: Character; current: ReturnType<typeof playResources>
}) {
  const { decisions, commit } = research
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [picked, setPicked] = useState('')
  const [next, setNext] = useState('')
  const [variant, setVariant] = useState('')
  const [movement, setMovement] = useState<'action' | 'move'>('action')
  const [historyOpen, setHistoryOpen] = useState(false)
  const study = method === 'study'
  const sources = useMemo(() => study || sheet.countPerk('esoteric-recall') > 0
    ? researchSources(decisions, sheet, method) : [], [decisions, method, sheet, study])
  const chosen = sources.find(({ location }) => featureKey(location) === picked)
  const formula = chosen?.location.kind === 'formula' || chosen?.location.kind === 'advance-formula'
  const perk = chosen?.perk && perkById.get(next)
  const candidates = useMemo(() => {
    if (!chosen) return []
    if (chosen.perk) return researchPerks(decisions, chosen).filter((entry) =>
      typeof chosen.current === 'string' || entry.id !== chosen.current.id || entry.choice)
    if (formula) return sheet.eligible.filter(({ id }) => !sheet.formulas.some((entry) => entry.id === id))
    return [...spellById.values()].filter(({ id }) => !sheet.spells.some(({ entry, temporary }) => entry.id === id && (!study || !temporary)))
  }, [chosen, decisions, formula, sheet, study])
  const options = candidates.map((entry) => ({ id: entry.id, name: displayName(language, entry) }))
    .sort((a, b) => a.name.localeCompare(b.name, language))
  let variants: Option[] = []
  if (perk?.choice === 'attribute') variants = statIds.filter((id) => (sheet.attributes[id] ?? 7) < 7)
    .map((id) => ({ id, name: english ? englishStats[id] : stats[id] }))
  if (perk?.choice === 'training') variants = skillIds.filter((id) => !sheet.trainings.has(id))
    .map((id) => ({ id, name: english ? englishSkills[id] : skills[id].name }))
  if (perk?.choice === 'spell') variants = [...spellById.values()].filter(({ id }) => !sheet.spells.some(({ entry }) => entry.id === id))
    .map((entry) => ({ id: entry.id, name: displayName(language, entry) }))
  if (perk?.choice === 'being-type') variants = Object.entries(beingTypes).map(([id, name]) =>
    ({ id, name: english ? id[0].toUpperCase() + id.slice(1) : name }))
  const payFatigue = !!decisions.play?.recallUsed
  const selection = chosen && next && (!perk?.choice || variant) ? {
    location: chosen.location, replacement: chosen.perk ? { id: next, ...(perk?.choice && { variant }) } : next,
  } : undefined
  const action: ResearchAction | undefined = selection && (study ? { method: 'study', selection }
    : { method: 'recall', selection, movement, payFatigue })
  const available = !!action && canResearch(decisions, action, sheet)
  const ready = available && validResearch(decisions, action, sheet)
  const history = decisions.progress?.revisions?.filter((event) => event.method === method && event.heroClass === decisions.heroClass)

  if (!sources.length) return null

  return <details className="reference play-recovery-source">
    <summary>{study ? t('Trocar escolha pelo Estudo', 'Change a choice through Study')
      : t('Repertório flexível', 'Esoteric Recall')}</summary>
    <div className="play-tracker-body play-healing-form">
      <p className="mechanics"><MechanicalText text={study
        ? t('Ao concluir a Jornada, troque uma escolha de classe e ganhe os dados de Estudo.',
          'Finish the Shift to change one Class Feature choice and gain its Studied dice.')
        : t('Troque um feitiço com uma ação ou abrindo mão do movimento. Cada repetição antes do Descanso acrescenta 1 Fadiga.',
          'Change one Spell with an Action or by skipping your Move. Each repeat before a Rest adds 1 Fatigue.')} /></p>
      {!!history?.length && <p className="quiet">{t('Última troca', 'Last change')} · {valueName(history.at(-1)!.before, language)} → {valueName(history.at(-1)!.after, language)}</p>}
      {!!history && history.length > 1 && <details className="reference play-recovery-source"
        onToggle={(event) => setHistoryOpen(event.currentTarget.open)}>
        <summary>{t('Histórico de trocas', 'Change history')}</summary>
        {historyOpen && <ul className="play-status-list">
          {history.map(({ level, before, after }, index) => <li key={index}>
            {t(`Nível ${level}`, `Level ${level}`)} · {valueName(before, language)} → {valueName(after, language)}
          </li>)}
        </ul>}
      </details>}
      <SelectField id={`play-research-${method}-source`} label={t('Escolha atual', 'Current choice')} value={chosen ? picked : ''}
        options={sources.map(({ location, current }) => ({
          id: featureKey(location), name: valueName(current, language), hint: sourceName(location, t),
        }))} onChange={(value) => { setPicked(value); setNext(''); setVariant('') }} />
      {chosen && <FilterableSelectField id={`play-research-${method}-next`} label={t('Nova escolha', 'New choice')}
        searchLabel={t('Buscar nova escolha', 'Search new choices')} value={next}
        options={options} onChange={(value) => { setNext(value); setVariant('') }} />}
      {perk?.choice && <FilterableSelectField id={`play-research-${method}-variant`} label={t('Opção do talento', 'Perk option')}
        searchLabel={t('Buscar opção', 'Search options')} value={variant} options={variants} onChange={setVariant} />}
      {!study && <SelectField id="play-research-recall-movement" label={t('Como usar', 'How to use')} value={movement}
        options={[
          { id: 'action', name: t('Usar uma ação', 'Use an Action') },
          ...(current.speed && !current.conditions.has('dazed') ? [{ id: 'move', name: t('Abrir mão do movimento', 'Skip Move') }] : []),
        ]} onChange={(value) => { if (value === 'action' || value === 'move') setMovement(value) }} />}
      {!study && payFatigue && <p className={decisions.play?.fatigue === 4 ? 'warning' : 'quiet'}>
        {decisions.play?.fatigue === 4 ? t('Este uso aumenta a Fadiga para 5.', 'This use brings Fatigue to 5.')
          : t('Este uso custa 1 Fadiga.', 'This use costs 1 Fatigue.')}</p>}
      {available && !ready && <p className="warning" role="status">{t('A nova escolha é incompatível com as escolhas atuais da ficha.',
        'The new choice is incompatible with the current character choices.')}</p>}
      <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
        if (!action) return
        commit(action)
        setPicked('')
        setNext('')
        setVariant('')
      }}>{study ? t('Concluir Estudo com troca', 'Finish Study with a change') : payFatigue
        ? t('Trocar feitiço · +1 Fadiga', 'Change Spell · +1 Fatigue') : t('Trocar feitiço', 'Change Spell')}</button></div>
    </div>
  </details>
}
