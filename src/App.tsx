import { traitTitles } from './catalog/editorial-names'
import { Fragment, lazy, Suspense, useEffect, useId, useMemo, useReducer, useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Bookmark, BookOpen, Check, ClipboardList, Grid2X2, Info, LibraryBig } from 'lucide-react'
import { deriveCharacter } from './domain/character'
import { advanceLevel } from './domain/advance'
import { rewindClassChoices } from './domain/class-choices'
import { initialProgress, recordProgress, resizeCreationProgress } from './domain/progress'
import type { LevelChoices } from './domain/progress'
import { perkById, spellById } from './domain/abilities'
import { arrays, initialDecisions, statIds } from './domain/choices'
import { statusRules } from './catalog/status'
import { currentResources, modifierTotal } from './domain/sheet-tracking'
import type { SheetTracking } from './domain/sheet-tracking'
import { trackedStatistics } from './domain/tracked-statistics'
import type { Decisions, Issue } from './domain/choices'
import { BackupSizeError, canBackUpCharacter } from './export/backup'
import type { ImportedCharacter } from './export/backup'
import { downloadSheet } from './export/sheet'
import type { SheetFormat } from './export/sheet'
import { ExportActions } from './sheet/ExportActions'
import { HelperText } from './sheet/HelperText'
import { ImportBackup } from './sheet/ImportBackup'
import { FieldIssues, focusIssue, Section } from './sheet/controls'
import { LanguageContext, translate, useLanguage, useT } from './sheet/language'
import type { Language } from './sheet/language'
import { Abilities, Attributes, englishIssue, Identity, Training } from './sheet/PeopleSheet'
import type { SheetProps } from './sheet/PeopleSheet'
import { Alchemy, Magic } from './sheet/MagicSheet'
import { Combat, Gear } from './sheet/GearSheet'
import { elementName } from './catalog/draconic'
import { About } from './sheet/About'
import { PlayerGuide } from './sheet/PlayerGuide'
import { catalogForPage, gmLibraryHref, gmLibraryRoute, referenceLabels, referencePages } from './sheet/reference-routes'
import { RulesReference } from './sheet/RulesReference'
import { CharacterHeader, ResourceStrip } from './sheet/CharacterHeader'
import type { SheetMode } from './sheet/CharacterHeader'
import { PlayAlchemy, PlayAttributes, PlayMagic, PlaySkills, PlayTraits } from './sheet/PlayDetails'
import { PlayDialog } from './sheet/PlayDialog'
import { PlayResources } from './sheet/PlayResources'
import { PlaySaveModifiers, saveModifierInEnglish } from './sheet/PlaySaveModifiers'
import { QuickDiceRoller } from './sheet/QuickDiceRoller'
import { PlayConditions } from './sheet/PlayConditions'
import { CreateProgress, PlayProgress } from './sheet/PlayProgress'
import { ManualInventory } from './sheet/ManualInventory'
import { SpellDeliveryCalculator } from './sheet/SpellDeliveryCalculator'
import { feetPerSquare, formatDistance, formatSquares, formatTravelDistance } from './sheet/distance'
import { loadDraft, writeDraft } from './sheet/draft'
import './sheet/play-sheet.css'
import './sheet/desktop-play.css'

const GmWorkspace = lazy(() => import('./sheet/GmWorkspace'))
const GmLibrary = lazy(() => import('./sheet/GmLibrary'))

function currentPage() {
  const hash = window.location.hash.slice(1)
  if (hash === 'gm' || gmLibraryRoute(hash)) return hash
  if (hash === 'sobre') return 'sobre'
  if (hash === 'guia' || hash.startsWith('guia-')) return 'guia'
  const catalog = catalogForPage(hash)
  return catalog ? referencePages[catalog] : 'ficha'
}

type Editor = {
  state: Decisions
  removed: { pt: string; en: string }[]
  undo?: Decisions
  rulesInput?: Decisions
}
type Edit = { patch: Partial<Decisions> } | { xp: number } | { import: Decisions }
  | { advance: { level: number; choices: LevelChoices } } | { creationLevel: number } | 'undo' | 'reset'

const resourceKeys = new Set<keyof SheetTracking>(['hp', 'mana', 'luck', 'counters'])

function onlyResourceAmountsChanged(before: SheetTracking, after: SheetTracking) {
  return (Object.keys({ ...before, ...after }) as (keyof SheetTracking)[])
    .every((key) => resourceKeys.has(key) || before[key] === after[key])
}

function editCharacter(editor: Editor, action: Edit): Editor {
  if (action === 'reset') return { state: initialDecisions, removed: [] }
  if (action === 'undo') return editor.undo ? { state: editor.undo, removed: [] } : editor
  if ('import' in action) return { state: action.import, removed: [] }
  if ('xp' in action) {
    const current = editor.state.progress ?? initialProgress
    const progress = recordProgress(current, { type: 'xp', total: action.xp })
    return progress === current ? editor : { state: { ...editor.state, progress }, removed: [] }
  }
  if ('advance' in action) {
    const { level, choices } = action.advance
    const state = advanceLevel(editor.state, level, choices)
    return state === editor.state ? editor : { state, removed: [] }
  }
  if ('creationLevel' in action) {
    const previous = editor.state.progress ?? initialProgress
    const progress = resizeCreationProgress(previous, action.creationLevel)
    if (progress === previous) return editor
    const lowering = action.creationLevel <= (previous.advances?.length ?? 0)
    const prior = lowering ? rewindClassChoices(editor.state, action.creationLevel) : editor.state
    const state = { ...prior, progress: prior.progress === editor.state.progress ? progress
      : resizeCreationProgress(prior.progress ?? initialProgress, action.creationLevel) }
    return lowering
      ? { state, removed: [{ pt: 'níveis acima do selecionado', en: 'levels above the selected level' }], undo: editor.state }
      : { state, removed: [] }
  }
  const updated = revise(editor, action.patch)
  if (updated.removed.length) return { ...updated, undo: editor.state }
  const before = editor.state.tracking
  const after = action.patch.tracking
  if (before && after && Object.keys(action.patch).length === 1 && onlyResourceAmountsChanged(before, after)) {
    return { ...updated, rulesInput: editor.rulesInput ?? editor.state }
  }
  return updated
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
    || state.rulings['noble-ammo'] !== previous.rulings['noble-ammo']
    || state.rulings['noble-ammo-quantity'] !== previous.rulings['noble-ammo-quantity']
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
      const quantities = new Map(current.gear.lines.map(({ key, quantity }) => [key, quantity]))
      state.stored = Object.fromEntries(Object.entries(state.stored).flatMap(([id, amount]) => {
        const quantity = quantities.get(id)
        if (quantity === undefined) return []
        return [[id, patch.stored === undefined ? Math.min(amount, quantity) : amount]]
      }))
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

function Resources({ sheet, play = false, tracking }: Pick<SheetProps, 'sheet'> & {
  play?: boolean; tracking?: SheetTracking
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const distance = (feet: number | null) => feet === null ? '—' : formatDistance(feet, english, true)
  const { speed, saves } = trackedStatistics(sheet, tracking)
  const travel = formatTravelDistance(speed === null ? null : speed / feetPerSquare, english)
  const movement = [
    { name: t('Combate', 'Combat'), value: distance(speed), unit: t('por turno', 'per turn'), squares: speed === null ? undefined : formatSquares(speed, english) },
    { name: t('Exploração', 'Crawl'), value: distance(sheet.crawl), unit: t('por cena', 'per scene'), squares: sheet.crawl === null ? undefined : formatSquares(sheet.crawl, english) },
    { name: t('Viagem', 'Travel'), value: travel, unit: t('por jornada', 'per shift') },
  ]
  const movementNotes = <>
    {sheet.effectiveSize && <p>{t('Grande para Agarrar e Empurrar.', 'Large for Grappling and Shoving.')}</p>}
    {sheet.modes.length > 1 && <p>{t('Modos de movimento', 'Movement modes')} · {sheet.modes.map(({ name }) => t(name, ({ Caminhada: 'Walk', Escalada: 'Climb', Natação: 'Swim' } as Record<string, string>)[name] ?? name)).join(', ')}</p>}
  </>
  return <Section id={play ? 'resistencias-jogo' : 'recursos'}
    title={play ? t('Resistências', 'Saves') : t('Recursos e Resistências', 'Resources and saves')}>
    {play && <><SaveCards saves={saves} showModifiers={false} /><PlaySaveModifiers sheet={sheet} tracking={tracking} /></>}
    <h3 className="movement-heading">{t('Velocidades', 'Speed')}</h3>
    <dl className="speed-grid" aria-label={t('Velocidades', 'Speed')}>
      {movement.map(({ name, value, unit, squares }) => <div key={name}>
        <dt>{name}</dt><dd><strong>{value}</strong><small>{unit}</small>{squares && <small>{squares}</small>}</dd>
      </div>)}
    </dl>
    {!play && sheet.gear.restrained && <p className="quiet speed-condition">{t('Contido', 'Restrained')}</p>}
    {play && (sheet.effectiveSize || sheet.modes.length > 1) && <details className="play-movement">
      <summary>{t('Movimento e tamanho', 'Movement and size')}</summary>
      <div className="secondary-facts">{movementNotes}</div>
    </details>}
    {!play && <>
      <SaveCards saves={sheet.saves} />
      <div className="text-blocks secondary-facts">
        {sheet.draconicElement && <p>{t(`${traitTitles['draconic-resilience']} · metade do dano de`, 'Draconic Resilience · half damage from')} {elementName(sheet.draconicElement, language === 'en')}.</p>}
        {sheet.weaknesses.map((weakness) => <p key={weakness.id}>{t(weakness.pt, weakness.en)}</p>)}
        {sheet.saveConditions.map((condition) => <p key={condition.id}>{t(condition.pt, condition.en)}</p>)}
        {sheet.immunities.length > 0 && <p>{t('Imunidades', 'Immunities')} · {sheet.immunities.map((id) => statusRules[id][language].name).join(', ')}</p>}
        {movementNotes}
      </div>
    </>}
  </Section>
}

function SaveCards({ saves, showModifiers = true }: { saves: SheetProps['sheet']['saves']; showModifiers?: boolean }) {
  const t = useT()
  const descriptionId = useId()
  return <div className="save-grid">{saves.map(({ id, name, difficulty, penalty, text, modifiers }) => {
    const englishName = { endure: 'Endure', reflex: 'Reflex', will: 'Will' }[id] ?? name
    const help = <>
      <p>{t(text, id === 'endure' ? 'Withstand poisons, extreme temperatures and other physical harm.' : id === 'reflex' ? 'Evade attacks, explosions and sudden traps.' : 'Resist charms, terror and mental control.')}</p>
      {showModifiers && penalty > 0 && <p>{t('Penalidade da armadura', 'Armor penalty')} +{penalty}</p>}
      {showModifiers && modifiers.map((modifier) => <p key={modifier}>{t(modifier, saveModifierInEnglish(modifier))}</p>)}
    </>
    const helpId = `${descriptionId}-${id}`
    return <div key={id}>
      <HelperText toggle text={help}>
        <button type="button" className="tip-trigger" aria-describedby={helpId}>
          <span>{t(name, englishName)}</span><strong>{difficulty ?? '—'}</strong>
        </button>
      </HelperText>
      <div id={helpId} hidden>{help}</div>
    </div>
  })}</div>
}

const playColumns = {
  wide: [
    ['resources', 'attacks', 'inventory'],
    ['saves', 'skills', 'attributes'],
    ['spells', 'formulas', 'traits'],
  ],
  compact: [
    ['resources', 'attacks', 'inventory'],
    ['saves', 'skills', 'spells', 'formulas', 'attributes', 'traits'],
  ],
  mobile: [
    ['resources', 'saves', 'attacks', 'traits', 'skills', 'spells', 'attributes', 'inventory', 'formulas'],
  ],
} as const

function PlayBoard({ state, sheet, change, hasMagic, openCalculator }: SheetProps & {
  hasMagic: boolean; openCalculator: () => void
}) {
  const desktop = useMediaQuery('(min-width: 48rem) and (hover: hover)')
  const wide = useMediaQuery('(min-width: 90rem)')
  const layout = desktop ? wide ? 'wide' : 'compact' : 'mobile'
  const props = { state, sheet, change }
  const sections = {
    resources: <div className="play-resource-stack"><PlayResources {...props} /><PlayConditions {...props} /></div>,
    saves: <div className="play-saves"><Resources sheet={sheet} tracking={state.tracking} play /></div>,
    attacks: <Combat sheet={sheet} play />,
    traits: <PlayTraits sheet={sheet} />,
    skills: <PlaySkills sheet={sheet} desktop={desktop} />,
    spells: hasMagic && <PlayMagic sheet={sheet} castMax={trackedStatistics(sheet, state.tracking).castMax} openCalculator={openCalculator} />,
    attributes: <PlayAttributes sheet={sheet} desktop={desktop} />,
    inventory: <ManualInventory {...props} desktop={desktop} />,
    formulas: <PlayAlchemy sheet={sheet} />,
  }
  return <div className="play-board" data-magic={hasMagic} data-layout={layout}>
    {playColumns[layout].map((column) => <div className="play-column" key={column[0]}>
      {column.map((section) => <Fragment key={section}>{sections[section]}</Fragment>)}
    </div>)}
  </div>
}

export default function App() {
  const [language, setLanguage] = useState<Language>('pt')
  const [page, setPage] = useState(currentPage)
  const [guideVisited, setGuideVisited] = useState(() => page === 'guia')
  const [gmMode, setGmMode] = useState(() => page === 'gm' || !!gmLibraryRoute(page))
  const [gmDeskVisited, setGmDeskVisited] = useState(() => page === 'gm')
  const [gmLibraryVisited, setGmLibraryVisited] = useState(() => !!gmLibraryRoute(page))
  const previousView = useRef(page)
  const guide = page === 'guia'
  const about = page === 'sobre'
  const reference = catalogForPage(page)
  const editing = page === 'ficha'
  const gmView = page === 'gm' ? page : undefined
  const gmLibrary = gmLibraryRoute(page)
  const t = translate(language)
  const english = language === 'en'
  const guideName = t('Guia Do Jogador', 'Player Guide')
  const aboutTitle = t('Sobre Vagabond', 'About Vagabond')
  const title = gmView === 'gm' ? t('Mesa do Mestre', 'GM Table') : gmLibrary?.category === 'guide' ? t('Guia do Mestre', 'GM Guide')
    : gmLibrary ? t('Referência do Mestre', 'GM Reference')
    : guide ? guideName : about ? aboutTitle : reference ? t(...referenceLabels[reference]) : t('Ficha De Personagem', 'Character Sheet')
  const [loaded] = useState(loadDraft)
  const [draftIssue, setDraftIssue] = useState(loaded.issue)
  const preserveDraft = draftIssue === 'version' || draftIssue === 'unreadable'
  const [editor, dispatch] = useReducer(editCharacter, { state: loaded.state, removed: [] })
  const { state, removed, undo } = editor
  const rulesInput = editor.rulesInput ?? state
  const [mode, setMode] = useState<SheetMode>(() => state.tracking ? 'play' : 'create')
  const [createBaseline, setCreateBaseline] = useState<Decisions>()
  const [confirmCreation, setConfirmCreation] = useState(false)
  const [creationSaveError, setCreationSaveError] = useState(false)
  const [saved, setSaved] = useState(true)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetError, setResetError] = useState(false)
  const [downloadError, setDownloadError] = useState<SheetFormat | 'size'>()
  const [importNotice, setImportNotice] = useState(false)
  const [calculatorOpen, setCalculatorOpen] = useState(false)
  const narrowSheet = useMediaQuery('(max-width: 49rem)')
  const sheet = useMemo(() => deriveCharacter(rulesInput), [rulesInput])
  const backupReady = canBackUpCharacter(sheet, state)
  const creation = useMemo(() => mode === 'create' && sheet.level > 1
    ? deriveCharacter({ ...rulesInput, progress: rulesInput.progress && { ...rulesInput.progress, advances: undefined } }) : sheet, [mode, sheet, rulesInput])
  const lastDraft = useRef(state)
  useEffect(() => {
    if (createBaseline) return
    if (lastDraft.current === state) return
    lastDraft.current = state
    const saved = !preserveDraft && writeDraft(state)
    setSaved(saved)
    if (saved) setDraftIssue(undefined)
  }, [createBaseline, preserveDraft, state])
  useEffect(() => {
    const navigate = () => {
      const next = currentPage()
      const library = gmLibraryRoute(next)
      if (next === 'gm' || library) setGmMode(true)
      if (next === 'gm') setGmDeskVisited(true)
      if (library) setGmLibraryVisited(true)
      if (next === 'guia') setGuideVisited(true)
      if (next !== 'ficha') setCalculatorOpen(false)
      setPage(next)
    }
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
    if (gmLibraryRoute(page)) return
    document.getElementById(page)?.focus({ preventScroll: true })
    const target = document.getElementById(window.location.hash.slice(1))
    if (target !== null && target.id !== page) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [page])
  const props = { state, sheet: mode === 'create' ? creation : sheet, change: (patch: Partial<Decisions>) => dispatch({ patch }) }
  const canPlay = sheet.ready || state.tracking !== undefined
  const current = currentResources(sheet, state.tracking)
  const enterPlay = () => {
    setCreateBaseline(undefined)
    setConfirmCreation(false)
    setMode('play')
    setCalculatorOpen(false)
  }
  const switchMode = (next: SheetMode) => {
    if (next === mode) return
    if (next === 'create') {
      setCreateBaseline(state)
      setMode('create')
      setCalculatorOpen(false)
      return
    }
    if (!canPlay) return
    if (createBaseline && JSON.stringify(createBaseline) !== JSON.stringify(state)) {
      setCreationSaveError(false)
      setConfirmCreation(true)
      return
    }
    if (!state.tracking) dispatch({ patch: { tracking: {
      hp: current.hp ?? undefined, mana: current.mana ?? undefined, luck: current.luck ?? undefined,
    } } })
    enterPlay()
  }
  const saveCreation = () => {
    if (!backupReady) return
    const updated = { ...state, tracking: { ...state.tracking,
      hp: current.hp ?? undefined, mana: current.mana ?? undefined, luck: current.luck ?? undefined,
    } }
    if (!writeDraft(updated)) {
      setCreationSaveError(true)
      return
    }
    lastDraft.current = updated
    dispatch({ import: updated })
    setSaved(true)
    enterPlay()
  }
  const discardCreation = () => {
    if (!createBaseline) return
    dispatch({ import: createBaseline })
    lastDraft.current = createBaseline
    enterPlay()
  }
  const hasMagic = sheet.spells.length > 0 || (sheet.heroClass?.id === 'wizard' && sheet.level >= 10)
  const openCalculator = () => setCalculatorOpen(true)
  const importCharacter = ({ state: imported }: ImportedCharacter) => {
    if (!writeDraft(imported)) return false
    lastDraft.current = imported
    dispatch({ import: imported })
    setCreateBaseline(undefined)
    setMode(imported.tracking ? 'play' : 'create')
    setSaved(true)
    setDraftIssue(undefined)
    setDownloadError(undefined)
    setImportNotice(true)
    return true
  }
  const resetCharacter = () => {
    if (!writeDraft(initialDecisions)) {
      setResetError(true)
      return
    }
    lastDraft.current = initialDecisions
    dispatch('reset')
    setCreateBaseline(undefined)
    setSaved(true)
    setDraftIssue(undefined)
    setMode('create')
    setDownloadError(undefined)
    setImportNotice(false)
    setResetOpen(false)
  }
  const selectClass = (id: string) => {
    if (id === state.heroClass) return
    dispatch({ patch: { heroClass: id } })
  }
  const undoChanges = () => {
    if (!undo) return
    const field = undo.heroClass !== state.heroClass ? 'heroClass' : undo.ancestry !== state.ancestry ? 'ancestry' : null
    dispatch('undo')
    if (field && mode === 'create') requestAnimationFrame(() => { focusIssue({ area: 'identidade', field }) })
    else document.getElementById('ficha')?.focus({ preventScroll: true })
  }
  const errors = sheet.issues.filter(({ severity }) => severity === 'error')
  const pending = sheet.issues.filter((issue, index) => issue.severity === 'pending' && sheet.issues.findIndex(
    ({ area, severity }) => area === issue.area && severity === 'pending',
  ) === index)
  const errorCount = errors.length
  const pendingCount = pending.length
  const progress = sheet.ready ? t('Ficha completa', 'Sheet complete') : [
    pendingCount && `${pendingCount} ${pendingCount === 1 ? t('seção a concluir', 'section to complete') : t('seções a concluir', 'sections to complete')}`,
    errorCount && `${errorCount} ${errorCount === 1 ? t('erro', 'error') : t('erros', 'errors')}`,
  ].filter(Boolean).join(' · ')
  const pendingLink = (issue: Issue) => {
    if (issue.severity === 'pending') {
      if (statIds.some((id) => id === issue.field)) return t('Distribua os atributos.', 'Assign the stat values.')
      if (issue.field.startsWith('spell-') && issue.field !== 'spell-overlap') return t('Escolha os feitiços restantes.', 'Finish choosing spells.')
      if (issue.area === 'alquimia') return t('Escolha as fórmulas restantes.', 'Finish choosing formulas.')
    }
    return english ? englishIssue(issue) : issue.text
  }
  const issueLinks = [...errors, ...pending].map((issue) => ({ ...issue, text: pendingLink(issue) }))
  return <LanguageContext.Provider value={language}>
    <a className="skip-link" href={gmLibrary ? gmLibraryHref(gmLibrary.category) : `#${page}`}>{t('Ir para o conteúdo', 'Skip to content')}</a>
    <header className="masthead" data-gm={gmMode || undefined}>
      <div className="masthead-inner">
        <div className="brand"><span className="brand-mark" aria-hidden="true">V</span><strong>Vagabond</strong></div>
        <nav className="main-nav" aria-label={t('Navegação principal', 'Main navigation')}>
          <a href="#ficha" aria-current={editing ? 'page' : undefined}><ClipboardList size={16} aria-hidden="true" />{t('Ficha', 'Sheet')}</a>
          <a href="#guia" aria-current={guide ? 'page' : undefined}><LibraryBig size={16} aria-hidden="true" />{guideName}</a>
          <a href={`#${reference ? page : referencePages.spells}`} aria-current={reference ? 'page' : undefined}><Bookmark size={16} aria-hidden="true" />{t('Referência', 'Reference')}</a>
          <a href="#sobre" aria-current={about ? 'page' : undefined}><Info size={16} aria-hidden="true" />{t('Sobre', 'About')}</a>
          {gmMode && <>
            <a href="#gm" aria-current={gmView === 'gm' ? 'page' : undefined}><Grid2X2 size={16} aria-hidden="true" />{t('Mesa', 'GM Table')}</a>
            <a href={gmLibraryHref('guide')} aria-current={gmLibrary?.category === 'guide' ? 'page' : undefined}><BookOpen size={16} aria-hidden="true" />{t('Guia do Mestre', 'GM Guide')}</a>
            <a href={gmLibraryHref(gmLibrary?.category === 'tables' ? 'tables' : 'bestiary')}
              aria-current={gmLibrary && gmLibrary.category !== 'guide' ? 'page' : undefined}><Bookmark size={16} aria-hidden="true" />{t('Referência do Mestre', 'GM Reference')}</a>
          </>}
        </nav>
        <div className="header-actions">
          <div className="language-switch" role="group" aria-label={t('Idioma', 'Language')}>
            <button type="button" lang="pt-BR" aria-label="PT — Português" aria-pressed={!english} onClick={() => setLanguage('pt')}>PT</button>
            <button type="button" lang="en" aria-label="EN — English" aria-pressed={english} onClick={() => setLanguage('en')}>EN</button>
          </div>
          {editing && <ImportBackup replace={state !== initialDecisions || preserveDraft} onImport={importCharacter} />}
          {editing && <ExportActions ready={sheet.ready} backupReady={backupReady} onExport={async (format) => {
            setDownloadError(undefined)
            try { await downloadSheet(state, english, format) } catch (error) { setDownloadError(error instanceof BackupSizeError ? 'size' : format) }
          }} />}
          {gmMode && <a className="gm-exit" href="#ficha" onClick={() => setGmMode(false)}>{t('Sair do modo mestre', 'Leave GM mode')}</a>}
        </div>
      </div>
    </header>
    {guideVisited && <PlayerGuide hidden={!guide} />}
    {reference && <RulesReference catalog={reference} gender={state.gender} />}
    {about && <About title={aboutTitle} />}
    {gmMode && gmDeskVisited && <Suspense fallback={<p role="status" className="library-page">{t('Carregando a mesa…', 'Loading the GM table…')}</p>}>
      <GmWorkspace view={gmView} />
    </Suspense>}
    {gmMode && gmLibraryVisited && <Suspense fallback={<p role="status" className="library-page">{t('Carregando a consulta…', 'Loading the reference…')}</p>}>
      <GmLibrary route={gmLibrary} />
    </Suspense>}
    <main className="character-sheet" id="ficha" hidden={!editing} tabIndex={-1}>
        <CharacterHeader {...props} sheet={sheet} mode={mode} canPlay={canPlay} switchMode={switchMode}
          progressActions={editing && mode === 'play' && <PlayProgress state={state} sheet={sheet}
            onXp={(xp) => dispatch({ xp })} onAdvance={(level, choices) => dispatch({ advance: { level, choices } })} />}
          onReset={state === initialDecisions && !preserveDraft ? undefined : () => {
          setResetError(false)
          setResetOpen(true)
        }} />
        {mode === 'create' && <div className="creation-progress">
          <p id="creation-status" className={`status ${sheet.ready ? 'ready' : errorCount ? 'has-errors' : ''}`} role="status">
            {sheet.ready && <Check size={16} aria-hidden="true" />}{progress}
          </p>
          <FieldIssues issues={issueLinks.slice(0, 1)} />
          {issueLinks.length > 1 && <details className="creation-more-issues">
            <summary>{t('Outras pendências', 'Other remaining choices')}</summary>
            <FieldIssues issues={issueLinks.slice(1)} />
          </details>}
        </div>}
        {mode === 'play' && !sheet.ready && <p className="quiet export-pending">
          {backupReady ? t('Você pode salvar uma cópia JSON agora. Ajuste a carga para exportar PDF ou Markdown.',
            'You can save a JSON backup now. Adjust the load to export PDF or Markdown.')
            : t('Conclua a ficha em Editar para exportar.', 'Complete the sheet in Edit to export it.')}
        </p>}
        {importNotice && <Alert severity="success" role="status" onClose={() => setImportNotice(false)} sx={{ mb: 2 }}>
          {t('Ficha importada e salva neste navegador.', 'Character imported and saved in this browser.')}
        </Alert>}
        {removed.length > 0 && <Alert severity="info" role="status" sx={{ mb: 2 }} action={
          <Button size="small" onClick={undoChanges}>{t('Desfazer', 'Undo')}</Button>
        }>{t('Escolhas retiradas após a alteração', 'Choices removed after the change')} · {removed.map((entry) => t(entry.pt, entry.en)).join(', ')}.</Alert>}
        {draftIssue && <Alert severity="warning" sx={{ mb: 2 }}>
          {preserveDraft ? t('Há um rascunho incompatível ou ilegível neste navegador. Ele será preservado até você confirmar uma importação ou usar Resetar ficha.',
            'This browser has an incompatible or unreadable draft. It will be kept until you confirm an import or use Reset sheet.')
            : t('O armazenamento local está indisponível neste navegador.', 'Local storage is unavailable in this browser.')}
        </Alert>}
        {!saved && state !== initialDecisions && !draftIssue && <p className="warning draft-warning" role="status">{t('O rascunho não pôde ser salvo neste navegador.', 'The draft could not be saved in this browser.')}</p>}
        {downloadError && <Alert severity="error" sx={{ mb: 2 }}>{downloadError === 'pdf'
          ? t('Não foi possível gerar o PDF. Tente novamente.', 'Could not generate the PDF. Try again.')
          : downloadError === 'size' ? t('A cópia passa de 1 MB. Reduza as anotações ou remova registros dispensáveis.',
            'The backup exceeds 1 MB. Shorten notes or remove records you no longer need.')
            : t('O navegador não conseguiu baixar a ficha. Tente novamente.', 'The browser could not download the sheet. Try again.')}</Alert>}
        {mode === 'create' ? <div className="editor-grid">
          <div className="editor-first">
            <Identity {...props} selectClass={selectClass} />
            <Attributes {...props} />
            <CreateProgress state={state} sheet={sheet} setLevel={(creationLevel) => dispatch({ creationLevel })}
              change={(progress) => props.change({ progress })} />
          </div>
          <aside className="editor-aside" aria-label={t('Resumo da criação', 'Creation summary')}>
            <details className="editor-overview" open={!narrowSheet}>
              <summary>{t('Resumo Da Ficha', 'Sheet Summary')}</summary>
              <section aria-labelledby="editor-summary">
                <h2 id="editor-summary">{t('Resumo Da Ficha', 'Sheet Summary')}</h2>
                <ResourceStrip sheet={sheet} />
              </section>
            </details>
          </aside>
          <div className="editor-more">
            <Resources {...props} sheet={sheet} />
            <Training {...props} />
            <Abilities {...props} />
            <Magic {...props} />
            <Alchemy {...props} />
            <Gear {...props} sheet={sheet} />
            <Combat {...props} sheet={sheet} />
          </div>
        </div> : editing && <>
          <PlayBoard {...props} hasMagic={hasMagic} openCalculator={openCalculator} />
          {hasMagic && <PlayDialog title={t('Calculadora de magia', 'Spell calculator')}
            open={calculatorOpen} onClose={() => setCalculatorOpen(false)} wide keepMounted>
            <SpellDeliveryCalculator sheet={sheet} currentMana={current.mana} maximumMana={current.maxMana}
              currentHp={current.hp} castMaxModifier={modifierTotal(state.tracking, 'cast-max')}
              conditionIds={state.tracking?.conditions?.map(({ id }) => id)}
              onManaChange={calculatorOpen ? (mana) => props.change({ tracking: { ...state.tracking, mana } }) : undefined} />
          </PlayDialog>}
        </>}
    </main>
    {((editing && mode === 'play') || gmView || gmLibrary) && <QuickDiceRoller historyEnabled={!!(gmView || gmLibrary)} />}
    <PlayDialog title={t('Salvar alterações?', 'Save changes?')} open={confirmCreation} onClose={() => setConfirmCreation(false)} wide
      footer={<div className="creation-confirm-actions">
        <Button onClick={() => setConfirmCreation(false)}>{t('Continuar editando', 'Keep editing')}</Button>
        <Button onClick={discardCreation}>{t('Descartar alterações', 'Discard changes')}</Button>
        <Button variant="contained" disabled={!backupReady} onClick={saveCreation}>{t('Salvar e jogar', 'Save and play')}</Button>
      </div>}>
      <p>{t('Quer salvar as alterações antes de voltar a jogar?', 'Save your changes before returning to play?')}</p>
      {!backupReady && <p className="warning">{t('Resolva as pendências da ficha para salvar as alterações.',
        'Resolve the remaining choices before saving your changes.')}</p>}
      {creationSaveError && <p className="warning" role="alert">{t('Não foi possível salvar neste navegador. Tente novamente.',
        'Could not save in this browser. Try again.')}</p>}
    </PlayDialog>
    <Dialog open={resetOpen} onClose={() => setResetOpen(false)} aria-labelledby="reset-draft-title" aria-describedby="reset-draft-description"
      onTransitionExited={() => {
        if (state === initialDecisions) requestAnimationFrame(() => { focusIssue({ area: 'identidade', field: 'ancestry' }) })
      }}>
      <DialogTitle id="reset-draft-title">{t('Apagar A Ficha?', 'Clear The Character Sheet?')}</DialogTitle>
      <DialogContent>
        <p id="reset-draft-description">{t('A ficha salva será apagada deste navegador. Você voltará a uma ficha em branco.',
          'The saved sheet will be cleared from this browser. You will return to a blank sheet.')}</p>
        {resetError && <p className="warning" role="alert">{t('Não foi possível apagar a ficha salva neste navegador. Tente novamente.',
          'Could not clear the sheet saved in this browser. Try again.')}</p>}
      </DialogContent>
      <DialogActions>
        <Button autoFocus onClick={() => setResetOpen(false)}>{t('Cancelar', 'Cancel')}</Button>
        <Button color="error" onClick={resetCharacter}>{t('Apagar ficha', 'Clear sheet')}</Button>
      </DialogActions>
    </Dialog>
  </LanguageContext.Provider>
}
