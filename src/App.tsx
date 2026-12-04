import { traitTitles } from './catalog/editorial-names'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Bookmark, Check, ClipboardList, LibraryBig, ListChecks } from 'lucide-react'
import { deriveCharacter } from './domain/character'
import { perkById, spellById } from './domain/abilities'
import { arrays, initialDecisions, statIds } from './domain/choices'
import { classSkillPins } from './domain/creation-suggestions'
import { defaultWearables } from './domain/gear-actions'
import type { Decisions, Issue, Skill } from './domain/choices'
import { downloadSheet } from './export/sheet'
import type { SheetFormat } from './export/sheet'
import { ExportActions } from './sheet/ExportActions'
import { FieldIssues, focusIssue, Section, SectionJump } from './sheet/controls'
import { LanguageContext, displayName, translate, useLanguage, useT } from './sheet/language'
import type { Language } from './sheet/language'
import { Abilities, Attributes, englishIssue, Identity, Training } from './sheet/PeopleSheet'
import type { SheetProps } from './sheet/PeopleSheet'
import { Alchemy, Magic } from './sheet/MagicSheet'
import { Combat, Gear } from './sheet/GearSheet'
import { draconicName, elementName } from './catalog/draconic'
import { PlayerGuide } from './sheet/PlayerGuide'
import { catalogForPage, referenceLabels, referencePages, RulesReference } from './sheet/RulesReference'
import { CharacterHeader, ResourceStrip } from './sheet/CharacterHeader'
import type { SheetMode } from './sheet/CharacterHeader'
import { PlayDetails, PlayMagic, PlaySkills, usePinnedSkills } from './sheet/PlayDetails'
import { feetToMeters } from './sheet/distance'
import { readDraft, writeDraft } from './sheet/draft'

function currentPage() {
  const hash = window.location.hash.slice(1)
  if (hash === 'guia' || hash.startsWith('guia-')) return 'guia'
  const catalog = catalogForPage(hash)
  return catalog ? referencePages[catalog] : 'ficha'
}

type Editor = {
  state: Decisions
  removed: { pt: string; en: string }[]
  undo?: { state: Decisions; pins?: readonly Skill[] }
}
type Edit = { patch: Partial<Decisions>; pins?: readonly Skill[] } | 'undo' | 'reset'

function editCharacter(editor: Editor, action: Edit): Editor {
  if (action === 'reset') return { state: initialDecisions, removed: [] }
  if (action === 'undo') return editor.undo ? { state: editor.undo.state, removed: [] } : editor
  const updated = revise(editor, action.patch)
  return updated.removed.length ? { ...updated, undo: { state: editor.state, pins: action.pins } } : updated
}

function revise(editor: Editor, patch: Partial<Decisions>): Editor {
  const previous = editor.state
  const state = { ...previous, ...patch }
  const removed: Editor['removed'] = []
  const mention = (pt: string, en: string) => removed.push({ pt, en })
  if (state.array !== previous.array) {
    const values: number[] = state.array === null ? [] : [...arrays[state.array]]
    state.base = { ...state.base }
    for (const id of statIds) {
      const score = state.base[id]
      const index = score === undefined ? -1 : values.indexOf(score)
      if (index >= 0) values.splice(index, 1)
      else if (score !== undefined) {
        delete state.base[id]
        if (!removed.some(({ en }) => en === 'stat scores')) mention('valores de atributos', 'stat scores')
      }
    }
  }
  if (state.ancestry !== previous.ancestry) {
    if (state.ancestry !== 'human' && state.potential) {
      state.potential = ''
      mention(traitTitles['strong-potential'], 'Strong Potential')
    }
    if (!['human', 'elf'].includes(state.ancestry) && state.ancestryTraining) {
      state.ancestryTraining = ''
      mention('treino de ancestralidade', 'ancestry training')
    }
    if (state.ancestry !== 'elf' && state.elfSkill) {
      state.elfSkill = ''
      mention('perícia élfica', 'elven skill')
    }
    if (state.ancestry !== 'draken' && state.resistance) {
      state.resistance = ''
      mention(traitTitles['draconic-resilience'], 'Draconic Resilience')
    }
    if (state.rulings.ancestryGrant) {
      state.rulings = { ...state.rulings }
      delete state.rulings.ancestryGrant
      mention('decisão sobre concessão ancestral', 'ancestry grant ruling')
    }
  }
  const scopeChanged = state.ancestry !== previous.ancestry || state.heroClass !== previous.heroClass || patch.spells !== undefined || patch.perks !== undefined || patch.rulings !== undefined
  if (scopeChanged) {
    let current = deriveCharacter(state)
    if (state.rulings['spell-overlap'] && (!current.overlap || (state.rulings['spell-overlap'] === previous.rulings['spell-overlap'] && (state.heroClass !== previous.heroClass
      || current.overlapSource !== deriveCharacter(previous).overlapSource
      || state.rulings['spell-overlap'] === 'class-and-elf-replacement' && !current.multipleOverlap)))) {
      state.rulings = { ...state.rulings }
      delete state.rulings['spell-overlap']
      current = deriveCharacter(state)
      mention('decisão sobre feitiço redundante', 'redundant spell ruling')
    }
    const activePerks = new Set(current.perkSlots.map(({ id }) => id))
    const formerClassSlot = `class-${previous.heroClass}`
    const classSlot = `class-${state.heroClass}`
    const formerClassPerk = state.perks[formerClassSlot]
    if (formerClassSlot !== classSlot && formerClassPerk && activePerks.has(classSlot) && !state.perks[classSlot]) {
      const perks = { ...state.perks, [classSlot]: formerClassPerk }
      delete perks[formerClassSlot]
      const candidate = deriveCharacter({ ...state, perks })
      if (candidate.perks.some(({ slot }) => slot === classSlot)) {
        state.perks = perks
        current = candidate
      }
    }
    state.perks = Object.fromEntries(Object.entries(state.perks).filter(([id, choice]) => {
      if (activePerks.has(id)) return true
      const perk = perkById.get(choice.id)
      mention(`talento ${perk?.name ?? choice.id} sem concessão`, `perk ${perk?.original ?? choice.id} with no grant`)
      return false
    }))

    const spellSlots = new Set(current.spellSlots.map(({ id }) => id))
    const spells = { ...state.spells }
    if (state.heroClass !== previous.heroClass && !current.overlap && spellSlots.has('elf') && spells['elf-replacement']) {
      // The ancestry spell was already chosen. Its replacement field disappears with the old class's mandatory grant.
      spells.elf = spells['elf-replacement']
      delete spells['elf-replacement']
    }
    const mandatory = current.heroClass?.casting?.requiredSpell
    if (mandatory && state.heroClass !== previous.heroClass) {
      for (const [slot, id] of Object.entries(spells)) {
        if (!slot.startsWith('class-') || id !== mandatory) continue
        delete spells[slot]
        const spell = spellById.get(id)
        mention(`escolha de ${spell?.name ?? id}, agora concedido pela classe`, `choice of ${spell?.original ?? id}, now granted by the class`)
      }
    }
    const occupied = new Set([
      mandatory,
      ...Object.entries(spells).flatMap(([slot, id]) => spellSlots.has(slot) ? [id] : []),
      ...current.perks.flatMap(({ entry, decision }) => entry.id === 'magical-secret' ? [decision?.variant] : []),
    ])
    for (const [slot, id] of Object.entries(spells)) {
      if (spellSlots.has(slot)) continue
      const vacancy = slot.startsWith('class-') && !occupied.has(id)
        ? [...spellSlots].find((candidate) => candidate.startsWith('class-') && !spells[candidate])
        : undefined
      if (vacancy) {
        spells[vacancy] = id
        occupied.add(id)
      } else {
        const spell = spellById.get(id)
        mention(`feitiço ${spell?.name ?? id} sem concessão`, `spell ${spell?.original ?? id} with no grant`)
      }
      delete spells[slot]
    }
    state.spells = spells
    if (!current.maxFormulas && state.formulas.some(Boolean)) {
      state.formulas = []
      mention('fórmulas sem vaga', 'formulas with no slot')
    }
  }
  const inventoryChanged = patch.pack !== undefined || patch.purchases !== undefined || patch.stored !== undefined
  if (inventoryChanged || state.heldFocus || state.ritualDagger) {
    const current = deriveCharacter(state)
    if (inventoryChanged) {
      const keys = new Map(current.gear.lines.map((line) => [line.key, line.carried]))
      for (const id of ['armor', 'clothing', 'backpack'] as const) {
        if (state[id] && !keys.get(state[id])) {
          state[id] = ''
          mention('vestimenta indisponível', 'unavailable worn gear')
        }
      }
      const equipped = state.weapons.filter(({ item, copy }) => copy <= (keys.get(item) ?? 0))
      if (equipped.length !== state.weapons.length) mention('armas indisponíveis', 'unavailable weapons')
      state.weapons = equipped
      state.stored = Object.fromEntries(Object.entries(state.stored).filter(([id]) => keys.has(id)))
      if (previous.pack !== state.pack || patch.purchases !== undefined) Object.assign(state, defaultWearables(previous, state, current.gear))
    }
    if (state.heldFocus && !current.gear.heldFocus) {
      delete state.heldFocus
      delete state.focusHand
      mention('Foco em mãos indisponível', 'unavailable held Trinket')
    }
    if (state.ritualDagger && !current.gear.ritualDagger) {
      delete state.ritualDagger
      mention('adaga ritual indisponível', 'unavailable ritual dagger')
    }
  }
  return { state, removed }
}

function Resources({ sheet, play = false }: Pick<SheetProps, 'sheet'> & { play?: boolean }) {
  const language = useLanguage()
  const t = useT()
  const movement = (id: string, name: string, value: number | null, unit: string, note: string) => ({
    id, content: <><span className="movement-label">{name}</span><span className="movement-value">{value ?? '—'}<span className="stat-unit"> {unit}</span></span></>,
    help: <p>{note}</p>,
  })
  const distance = (feet: number | null) => feet === null || language === 'en' ? feet : feetToMeters(feet)
  const distancePerTurn = t('metros por turno', 'feet per turn')
  const speedNote = sheet.gear.restrained
    ? t('Contido. Sua velocidade é 0.', 'Restrained. Your speed is 0.')
    : sheet.speedBase !== null && sheet.speedBonus > 0
      ? t('Inclui os bônus de velocidade do personagem.', `${sheet.speedBase} base + ${sheet.speedBonus} bonus.`)
      : t('Distância que você pode andar no turno.', 'Distance you can walk on your turn.')
  const movementTips = <TooltipGroup className="movement-grid" items={[
    movement('speed', t('Combate', 'Combat'), distance(sheet.speed), distancePerTurn, speedNote),
    movement('crawl', t('Exploração', 'Crawl'), distance(sheet.crawl), t('metros por cena', 'feet per scene'),
      t('Distância de exploração por cena. Até 3 × a velocidade base determinada pela Destreza.', 'Exploration distance per scene. Up to 3 × base speed, which is determined by Dexterity.')),
    movement('travel', t('Viagem', 'Travel'), sheet.travel, t('milhas por jornada', 'miles per shift'),
      t('Ritmo normal, calculado a partir da velocidade em combate.', 'Normal pace. Combat speed ÷ 5.')),
  ]} />
  const hasResourceNotes = sheet.saveConditions.length > 0 || sheet.senses.length > 0 || sheet.effectiveSize || sheet.modes.length > 1
  const resourceNotes = <>
    {sheet.saveConditions.map((condition) => <p key={condition.id}>{t(condition.pt, condition.en)}</p>)}
    {sheet.senses.length > 0 && <p>{t('Visão no escuro: você pode enxergar na escuridão.', 'Darksight: you can see in darkness.')}</p>}
    {sheet.effectiveSize && <p>{t('Grande para Agarrar e Empurrar.', 'Large for grappling and shoving.')}</p>}
    {sheet.modes.length > 1 && <p>{t('Modos de movimento', 'Movement modes')} · {sheet.modes.map(({ name }) => t(name, ({ Caminhada: 'Walk', Escalada: 'Climb', Natação: 'Swim' } as Record<string, string>)[name] ?? name)).join(', ')}</p>}
  </>
  return <Section id="recursos" title={play ? t('Resistências', 'Saves') : t('Recursos e Resistências', 'Resources and saves')}>
    {play && <SaveTooltips saves={sheet.saves} />}
    <h3 className="movement-heading">{t('Velocidades', 'Speed')}</h3>
    {movementTips}
    {play && hasResourceNotes && <details className="play-movement">
      <summary>{t('Traços e modificadores', 'Traits and modifiers')}</summary>
      <div className="secondary-facts">{resourceNotes}</div>
    </details>}
    {!play && <SaveTooltips saves={sheet.saves} />}
    <div className="text-blocks secondary-facts">
      {sheet.conditions.length > 0 && <p className="warning">{t('Contido: velocidade 0 e Vulnerável. Seus ataques e testes de resistência contra ataques têm Desvantagem. Ataques contra você e testes de resistência contra seus ataques têm Vantagem.', 'Restrained: Speed 0 and Vulnerable. Your attacks and saves against attacks are hindered. Attacks against you and saves against your attacks are favored.')}</p>}
      {sheet.draconicElement && <p>{t(`${traitTitles['draconic-resilience']} · metade do dano de`, 'Draconic Resilience · half damage from')} {elementName(sheet.draconicElement, language === 'en')}.</p>}
      {sheet.weaknesses.map((weakness) => <p key={weakness.id}>{t(weakness.pt, weakness.en)}</p>)}
      {!play && resourceNotes}
    </div>
  </Section>
}

function SaveTooltips({ saves }: { saves: SheetProps['sheet']['saves'] }) {
  const t = useT()
  return <TooltipGroup className="save-grid" items={saves.map(({ id, name, difficulty, base, penalty, text, modifiers }) => {
    const englishName = { endure: 'Endure', reflex: 'Reflex', will: 'Will' }[id] ?? name
    return {
      id,
      content: <><span className="save-label">{t(name, englishName)}</span><strong>{difficulty ?? '—'}</strong></>,
      help: <>
        <p>{t(text, id === 'endure' ? 'Withstand poisons, extreme temperatures and other physical harm.' : id === 'reflex' ? 'Evade attacks, explosions and sudden traps.' : 'Resist charms, terror and mental control.')}</p>
        <p>{t('Dificuldade base', 'Base difficulty')} {base ?? '—'}{penalty ? ` + ${penalty} ${t('de armadura', 'from armor')}` : ''}</p>
        {modifiers.map((modifier) => <p key={modifier}>{t(modifier, translateModifier(modifier))}</p>)}
      </>,
    }
  })} />
}

function TooltipGroup({ className, items }: { className: string; items: { id: string; content: ReactNode; help: ReactNode }[] }) {
  const grid = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<{ id: string; trigger: 'hover' | 'focus' | 'press' } | null>(null)
  const activeId = active?.id

  useLayoutEffect(() => {
    if (!activeId) return
    const tip = document.getElementById(`resource-tip-${activeId}`)
    const button = tip?.previousElementSibling
    if (!tip || !button) return
    const positionTip = () => {
      const bounds = button.getBoundingClientRect()
      const below = window.innerHeight - bounds.bottom
      const above = bounds.top - (document.querySelector('.masthead')?.getBoundingClientRect().bottom ?? 0)
      tip.dataset.side = tip.offsetHeight > below && above > below ? 'above' : 'below'
    }
    positionTip()
    window.addEventListener('resize', positionTip)
    return () => window.removeEventListener('resize', positionTip)
  }, [activeId])

  useEffect(() => {
    if (!activeId) return
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null)
    }
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !grid.current?.contains(event.target)) setActive(null)
    }
    document.addEventListener('keydown', dismissOnEscape)
    document.addEventListener('pointerdown', dismissOutside)
    return () => {
      document.removeEventListener('keydown', dismissOnEscape)
      document.removeEventListener('pointerdown', dismissOutside)
    }
  }, [activeId])

  return <div ref={grid} className={className}>{items.map(({ id, content, help }) => {
    const helpId = `resource-tip-${id}`
    return <div className="tip-card" key={id}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setActive((current) => current?.id === id ? current : { id, trigger: 'hover' })
      }}
      onPointerLeave={() => setActive((current) => current?.id === id && current.trigger === 'hover' ? null : current)}>
      <button type="button" className="tip-trigger" aria-describedby={helpId} data-active={active?.id === id}
        onFocus={() => setActive({ id, trigger: 'focus' })}
        onBlur={() => setActive((current) => current?.id === id ? null : current)}
        onClick={() => setActive((current) => current?.id === id && current.trigger === 'press' ? null : { id, trigger: 'press' })}>
        {content}
      </button>
      <div id={helpId} className="sheet-tip" role="tooltip" hidden={active?.id !== id}>{help}</div>
    </div>
  })}</div>
}

function translateModifier(text: string) {
  if (text.startsWith('Contra Amedrontado')) return 'Reroll one failed save against being Frightened.'
  if (text.startsWith('Ignore')) return 'Ignore Hinder on Reflex saves.'
  if (text.startsWith('Role')) return 'Roll two d20s and use the higher roll.'
  return `Skirmisher reduces the armor penalty by up to ${text.match(/\d+/)?.[0] ?? 1}.`
}

export default function App() {
  const [language, setLanguage] = useState<Language>('pt')
  const [page, setPage] = useState(currentPage)
  const [mode, setMode] = useState<SheetMode>('create')
  const previousView = useRef(page)
  const guide = page === 'guia'
  const reference = catalogForPage(page)
  const editing = page === 'ficha'
  const t = translate(language)
  const english = language === 'en'
  const guideName = t('Guia do Jogador', 'Player Guide')
  const title = guide ? guideName : reference ? t(...referenceLabels[reference]) : t('Ficha de personagem', 'Character sheet')
  const [editor, dispatch] = useReducer(editCharacter, null, () => ({ state: readDraft(), removed: [] }))
  const { state, removed, undo } = editor
  const [pins, savePins] = usePinnedSkills()
  const [saved, setSaved] = useState(true)
  const [resetOpen, setResetOpen] = useState(false)
  const [downloadError, setDownloadError] = useState<SheetFormat>()
  const narrowPlay = useMediaQuery('(max-width: 46rem)')
  const sheet = useMemo(() => deriveCharacter(state), [state])
  const lastDraft = useRef(state)
  useEffect(() => {
    if (lastDraft.current === state) return
    lastDraft.current = state
    setSaved(writeDraft(state))
  }, [state])
  useEffect(() => {
    const navigate = () => setPage(currentPage())
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.documentElement.lang = english ? 'en' : 'pt-BR'
    document.title = `Vagabond · ${title}`
  }, [english, title])
  useEffect(() => {
    if (previousView.current === page) return
    previousView.current = page
    document.getElementById(page)?.focus({ preventScroll: true })
    const target = document.getElementById(window.location.hash.slice(1))
    if (target !== null && target.id !== page) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [page])
  const props = { state, sheet, change: (patch: Partial<Decisions>) => dispatch({ patch }) }
  const selectClass = (id: string) => {
    if (id === state.heroClass) return
    dispatch({ patch: { heroClass: id }, pins })
    const suggested = classSkillPins[id]
    if (suggested) savePins(suggested)
  }
  const undoChanges = () => {
    if (!undo) return
    const field = undo.state.heroClass !== state.heroClass ? 'heroClass' : undo.state.ancestry !== state.ancestry ? 'ancestry' : null
    if (undo.pins) savePins(undo.pins)
    dispatch('undo')
    if (field && mode === 'create') requestAnimationFrame(() => { focusIssue({ area: 'identidade', field }) })
    else document.getElementById('ficha')?.focus({ preventScroll: true })
  }
  const links = [
    ['identidade', t('Identidade', 'Identity')], ['atributos', t('Atributos', 'Stats')], ['recursos', t('Recursos', 'Resources')], ['treinos', t('Treinamentos', 'Training')],
    ['habilidades', t('Talentos', 'Perks')], ...(sheet.spellSlots.length || sheet.spells.length ? [['magia', t('Feitiços', 'Spells')]] : []),
    ...(sheet.maxFormulas ? [['alquimia', t('Fórmulas', 'Formulas')]] : []), ['equipamento', t('Equipamento', 'Equipment')], ['combate', t('Combate', 'Combat')],
  ] as const
  const firstIssues = sheet.issues.filter((issue, index) => issue.severity === 'error' || sheet.issues.findIndex(
    ({ area, severity }) => area === issue.area && severity === 'pending',
  ) === index)
  const errorCount = firstIssues.filter(({ severity }) => severity === 'error').length
  const pendingCount = firstIssues.length - errorCount
  const progress = sheet.ready ? t('Ficha completa', 'Sheet complete') : [
    pendingCount && `${pendingCount} ${pendingCount === 1 ? t('seção a concluir', 'section to complete') : t('seções a concluir', 'sections to complete')}`,
    errorCount && `${errorCount} ${errorCount === 1 ? t('erro', 'error') : t('erros', 'errors')}`,
  ].filter(Boolean).join(' · ')
  const pendingLink = (issue: Issue) => {
    if (issue.severity === 'pending') {
      if (issue.field === 'ancestryGrant') return t('Resolva o treino de ancestralidade.', 'Resolve the ancestry training.')
      if (statIds.some((id) => id === issue.field)) return t('Distribua os atributos.', 'Assign the stat values.')
    }
    return english ? englishIssue(issue) : issue.text
  }
  const issueLinks = firstIssues.map((issue) => ({ ...issue, text: pendingLink(issue) }))
  const magicLinks = [
    ...(sheet.spells.length ? [['magia-jogo', t('Feitiços', 'Spells')]] : []),
    ...(sheet.formulas.length ? [['alquimia-jogo', t('Fórmulas', 'Formulas')]] : []),
  ]
  const skillsLink = ['pericias-jogo', t('Perícias', 'Skills')] as const
  const playLinks = [
    ['combate', t('Ataques', 'Attacks')],
    ...(narrowPlay ? [skillsLink, ...magicLinks] : [...magicLinks, skillsLink]),
    ['recursos', t('Resistências', 'Saves')], ['equipamento-jogo', t('Inventário', 'Inventory')],
  ] as const
  return <LanguageContext.Provider value={language}>
    <a className="skip-link" href={`#${page}`}>{t('Ir para o conteúdo', 'Skip to content')}</a>
    <header className="masthead">
      <div className="masthead-inner">
        <div className="brand"><span className="brand-mark" aria-hidden="true">V</span><strong>Vagabond</strong></div>
        <nav className="main-nav" aria-label={t('Navegação principal', 'Main navigation')}>
          <a href="#ficha" aria-current={editing ? 'page' : undefined}><ClipboardList size={16} aria-hidden="true" />{t('Ficha', 'Sheet')}</a>
          <a href="#guia" aria-current={guide ? 'page' : undefined}><LibraryBig size={16} aria-hidden="true" />{guideName}</a>
          <a href={`#${reference ? page : referencePages.spells}`} aria-current={reference ? 'page' : undefined}><Bookmark size={16} aria-hidden="true" />{t('Referência', 'Reference')}</a>
        </nav>
        <div className="header-actions">
          <div className="language-switch" role="group" aria-label={t('Idioma', 'Language')}>
            <button type="button" lang="pt-BR" aria-label="PT — Português" aria-pressed={!english} onClick={() => setLanguage('pt')}>PT</button>
            <button type="button" lang="en" aria-label="EN — English" aria-pressed={english} onClick={() => setLanguage('en')}>EN</button>
          </div>
          {editing && <ExportActions ready={sheet.ready} onExport={async (format) => {
            setDownloadError(undefined)
            try { await downloadSheet(state, english, format) } catch { setDownloadError(format) }
          }} />}
        </div>
      </div>
    </header>
    <PlayerGuide hidden={!guide} />
    {reference && <RulesReference catalog={reference} gender={state.gender} />}
    <main className="character-sheet" id="ficha" hidden={!editing} tabIndex={-1}>
        <CharacterHeader {...props} mode={mode} switchMode={setMode} />
        <nav className={`sheet-navigation ${mode === 'play' ? 'play-navigation' : 'create-navigation'}`} aria-label={t('Seções da ficha', 'Sheet sections')}>
          {(mode === 'create' ? links : playLinks).map(([id, name]) => <a key={id} href={`#${id}`} onClick={() => {
            const target = document.getElementById(id)
            if (target instanceof HTMLDetailsElement) target.open = true
          }}>{name}</a>)}
        </nav>
        {mode === 'create' && <div className="create-mobile-tools">
          <SectionJump label={t('Ir para seção', 'Jump to section')} links={links} />
          <div className="create-mobile-progress">
            <p className={`status ${sheet.ready ? 'ready' : ''}`} role="status">{progress}</p>
            <FieldIssues issues={issueLinks.slice(0, 1)} />
          </div>
        </div>}
        {removed.length > 0 && <Alert severity="info" role="status" sx={{ mb: 2 }} action={
          <Button size="small" onClick={undoChanges}>{t('Desfazer', 'Undo')}</Button>
        }>{t('Escolhas retiradas após a alteração', 'Choices removed after the change')} · {removed.map((entry) => t(entry.pt, entry.en)).join(', ')}.</Alert>}
        {!saved && state !== initialDecisions && <p className="warning draft-warning" role="status">{t('O rascunho não pôde ser salvo neste navegador.', 'The draft could not be saved in this browser.')}</p>}
        {downloadError && <Alert severity="error" sx={{ mb: 2 }}>{downloadError === 'pdf'
          ? t('Não foi possível gerar o PDF. Tente novamente.', 'Could not generate the PDF. Try again.')
          : t('O navegador não conseguiu baixar a ficha. Tente novamente.', 'The browser could not download the sheet. Try again.')}</Alert>}
        {mode === 'create' ? <div className="editor-grid">
          <div className="editor-first"><Identity {...props} selectClass={selectClass} /><Attributes {...props} /></div>
          <aside className="editor-aside" aria-label={t('Resumo da criação', 'Creation summary')}>
            <section aria-labelledby="editor-summary">
              <h2 id="editor-summary">{t('Resumo da ficha', 'Sheet summary')}</h2>
              <ResourceStrip sheet={sheet} compact />
            </section>
            <section aria-labelledby="editor-pending">
              <h2 id="editor-pending">{t('Criação', 'Creation')}</h2>
              <div className={`status ${sheet.ready ? 'ready' : ''}`} role="status">
                {sheet.ready ? <Check size={17} aria-hidden="true" /> : <ListChecks size={17} aria-hidden="true" />}
                {progress}
              </div>
              <FieldIssues issues={issueLinks} />
              {state !== initialDecisions && <button className="text-button draft-reset" type="button" onClick={() => setResetOpen(true)}>
                {t('Novo personagem', 'New character')}
              </button>}
            </section>
          </aside>
          <div className="editor-more">
            <Resources {...props} />
            <Training {...props} />
            <Abilities {...props} />
            <Magic {...props} />
            <Alchemy {...props} />
            <Gear {...props} />
            <Combat {...props} />
          </div>
        </div> : <>
          <ResourceStrip sheet={sheet} />
          <div className="play-grid">
            <div className="play-primary">
              <Combat {...props} play />
              {!narrowPlay && <PlayMagic sheet={sheet} />}
            </div>
            <div className="play-secondary">
              <PlaySkills sheet={sheet} pins={pins} savePins={savePins} />
              {narrowPlay && <PlayMagic sheet={sheet} />}
              <div className="play-saves"><Resources {...props} play /></div>
            </div>
            <PlayDetails sheet={sheet} />
          </div>
        </>}
        <footer>{[
          sheet.ancestry && draconicName(displayName(language, sheet.ancestry), sheet.draconicElement, english),
          sheet.heroClass && displayName(language, sheet.heroClass),
        ].filter(Boolean).join(' · ') || t('Ficha de nível 1', 'Level 1 sheet')}<span>Vagabond · Alpha 4</span></footer>
    </main>
    <Dialog open={resetOpen} onClose={() => setResetOpen(false)} aria-labelledby="reset-draft-title" aria-describedby="reset-draft-description">
      <DialogTitle id="reset-draft-title">{t('Criar outro personagem?', 'Create a new character?')}</DialogTitle>
      <DialogContent id="reset-draft-description">{t('Isso substitui o rascunho salvo neste navegador.', 'This replaces the draft saved in this browser.')}</DialogContent>
      <DialogActions>
        <Button autoFocus onClick={() => setResetOpen(false)}>{t('Cancelar', 'Cancel')}</Button>
        <Button onClick={() => {
          dispatch('reset')
          savePins([])
          setDownloadError(undefined)
          setResetOpen(false)
          requestAnimationFrame(() => { focusIssue({ area: 'identidade', field: 'ancestry' }) })
        }}>{t('Criar novo personagem', 'Create new character')}</Button>
      </DialogActions>
    </Dialog>
  </LanguageContext.Provider>
}
