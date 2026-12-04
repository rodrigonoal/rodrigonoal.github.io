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
import { Bookmark, Check, ClipboardList, Info, LibraryBig } from 'lucide-react'
import { deriveCharacter } from './domain/character'
import { confirmAdvance } from './domain/advance'
import { perkById, spellById } from './domain/abilities'
import { arrays, initialDecisions, statIds } from './domain/choices'
import { classSkillPins } from './domain/creation-suggestions'
import { defaultWearables, unequippedGear } from './domain/gear-actions'
import { exceedsCarryingCapacity } from './domain/gear'
import { applyCharacterPlay, initialPlay, playResources, reconcilePlay } from './domain/play'
import { resistanceElements } from './domain/damage-play'
import type { PlayAction } from './domain/play'
import { moveSupplies, supplyCatalog } from './domain/supplies'
import type { SupplyMove } from './domain/supplies'
import { initialProgress, recordProgress } from './domain/progress'
import type { LevelChoices, ProgressAction } from './domain/progress'
import { finishResearch } from './domain/research'
import type { ResearchAction } from './domain/research'
import type { Decisions, Issue, Skill } from './domain/choices'
import { downloadSheet } from './export/sheet'
import type { SheetFormat } from './export/sheet'
import { ExportActions } from './sheet/ExportActions'
import { FieldIssues, focusIssue, Section } from './sheet/controls'
import { LanguageContext, displayName, translate, useLanguage, useT } from './sheet/language'
import type { Language } from './sheet/language'
import { Abilities, Attributes, englishIssue, Identity, Training } from './sheet/PeopleSheet'
import type { SheetProps } from './sheet/PeopleSheet'
import { Alchemy, Magic } from './sheet/MagicSheet'
import { Combat, Gear } from './sheet/GearSheet'
import { holyDiverSaveInEnglish, holyDiverSaves } from './domain/class-play'
import { draconicName, elementName } from './catalog/draconic'
import { About } from './sheet/About'
import { PlayerGuide } from './sheet/PlayerGuide'
import { catalogForPage, referenceLabels, referencePages, RulesReference } from './sheet/RulesReference'
import { CharacterHeader, ResourceStrip } from './sheet/CharacterHeader'
import type { SheetMode } from './sheet/CharacterHeader'
import { PlayDetails, PlayMagic, PlaySkills, usePinnedSkills } from './sheet/PlayDetails'
import { PlayResources } from './sheet/PlayResources'
import { beastStatText } from './sheet/BeastReference'
import { PlayProgress } from './sheet/PlayProgress'
import { feetToMeters, formatDistance } from './sheet/distance'
import { readDraft, writeDraft } from './sheet/draft'

function currentPage() {
  const hash = window.location.hash.slice(1)
  if (hash === 'sobre') return 'sobre'
  if (hash === 'guia' || hash.startsWith('guia-')) return 'guia'
  const catalog = catalogForPage(hash)
  return catalog ? referencePages[catalog] : 'ficha'
}

type Editor = {
  state: Decisions
  removed: { pt: string; en: string }[]
  undo?: { state: Decisions; pins?: readonly Skill[] }
}
type Edit = { patch: Partial<Decisions>; pins?: readonly Skill[] } | { play: PlayAction } | { progress: ProgressAction }
  | { advance: { level: number; choices: LevelChoices } } | { research: ResearchAction } | { moveSupply: SupplyMove } | 'undo' | 'reset'

function editCharacter(editor: Editor, action: Edit): Editor {
  if (action === 'reset') return { state: initialDecisions, removed: [] }
  if (action === 'undo') return editor.undo ? { state: editor.undo.state, removed: [] } : editor
  if ('play' in action) {
    const state = applyCharacterPlay(editor.state, action.play)
    return state === editor.state ? editor : { state, removed: [] }
  }
  if ('progress' in action) {
    const previous = editor.state.progress ?? initialProgress
    const progress = recordProgress(previous, action.progress)
    return progress === previous ? editor : { state: { ...editor.state, progress }, removed: [] }
  }
  if ('advance' in action) {
    const state = confirmAdvance(editor.state, action.advance.level, action.advance.choices)
    return state === editor.state ? editor : { state, removed: [] }
  }
  if ('research' in action) {
    const state = finishResearch(editor.state, action.research)
    return state === editor.state ? editor : { state, removed: [] }
  }
  if ('moveSupply' in action) {
    const { id, quantity, destination } = action.moveSupply
    const sheet = deriveCharacter(editor.state)
    const line = sheet.gear.lines.find(({ key }) => key === id)
    const stored = moveSupplies(editor.state.stored, line, quantity, destination)
    if (stored && line && destination === 'carry' &&
      exceedsCarryingCapacity(sheet.gear, line, quantity, editor.state.rulings, sheet.countPerk('knife-juggler') > 0)) return editor
    return stored ? editCharacter(editor, { patch: { stored } }) : editor
  }
  const updated = revise(editor, action.patch)
  if (updated.state.play) updated.state.play = reconcilePlay(updated.state.play, deriveCharacter(updated.state))
  return updated.removed.length ? { ...updated, undo: { state: editor.state, pins: action.pins } } : updated
}

function revise(editor: Editor, patch: Partial<Decisions>): Editor {
  const previous = editor.state
  const state = { ...previous, ...patch }
  const gaseous = !!previous.play?.utilityPotions?.gaseous
  if (gaseous) Object.assign(state, unequippedGear)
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
      const quantities = new Map(current.gear.lines.map(({ key, quantity }) => [key, quantity]))
      state.stored = Object.fromEntries(Object.entries(state.stored).flatMap(([id, amount]) => {
        const quantity = quantities.get(id)
        if (quantity === undefined) return []
        return [[id, patch.stored === undefined && supplyCatalog.has(id) ? Math.min(amount, quantity) : amount]]
      }))
      if (!gaseous && (previous.pack !== state.pack || patch.purchases !== undefined)) Object.assign(state, defaultWearables(previous, state, current.gear))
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

function Resources({ sheet, play = false, compact = false, current }: Pick<SheetProps, 'sheet'> & {
  play?: boolean; compact?: boolean; current?: ReturnType<typeof playResources>
}) {
  const language = useLanguage()
  const t = useT()
  const movement = (id: string, name: string, value: number | null, unit: string, note: string) => ({
    id, content: <><span className="movement-label">{name}</span><span className="movement-value">{value ?? '—'}<span className="stat-unit"> {unit}</span></span></>,
    help: <p>{note}</p>,
  })
  const distance = (feet: number | null) => feet === null || language === 'en' ? feet : feetToMeters(feet)
  const distancePerTurn = t('metros por turno', 'feet per turn')
  const speed = current ? current.speed : sheet.speed
  const flySpeed = current?.flySpeed ?? null
  const levitating = !!current?.potions.levitationRounds
  const beast = current?.beast
  const speedNote = (current ? current.conditions.has('restrained') : sheet.gear.restrained)
    ? t('Contido. Sua velocidade é 0.', 'Restrained. Your speed is 0.')
    : speed === 0 ? t('Sua velocidade atual é 0.', 'Your current Speed is 0.')
    : current?.potions.speedBonus ? t(
      `Inclui ${formatDistance(current.potions.speedBonus, false, true)} das poções de Velocidade.`,
      `Includes ${formatDistance(current.potions.speedBonus, true, true)} from Speed potions.`,
    )
    : beast ? beastStatText(beast.stats.Speed, language === 'en')
    : sheet.speedBase !== null && sheet.speedBonus > 0
      ? t('Inclui os bônus de velocidade do personagem.', `${sheet.speedBase} base + ${sheet.speedBonus} bonus.`)
      : t('Distância que você pode andar no turno.', 'Distance you can walk on your turn.')
  const movementItems = [
    movement('speed', t('Combate', 'Combat'), distance(speed), distancePerTurn, speedNote),
    ...(flySpeed !== null ? [movement('fly', t('Voo', 'Fly'), distance(flySpeed), distancePerTurn,
      flySpeed === 0 ? t('Você está sem deslocamento.', 'Your movement is stopped.')
        : t('Distância que você pode voar no turno.', 'Distance you can fly on your turn.'))] : []),
    movement('crawl', t('Exploração', 'Crawl'), distance(sheet.crawl), t('metros por cena', 'feet per scene'),
      t('Distância de exploração por cena. Até 3 × a velocidade base determinada pela Destreza.', 'Exploration distance per scene. Up to 3 × base speed, which is determined by Dexterity.')),
    movement('travel', t('Viagem', 'Travel'), speed === null ? null : speed / 5, t('milhas por jornada', 'miles per shift'),
      t('Ritmo normal, calculado a partir da velocidade em combate.', 'Normal pace. Combat speed ÷ 5.')),
  ]
  const hasResourceNotes = sheet.saveConditions.length > 0 || (beast ? beast.stats.Senses : sheet.senses.length > 0 || sheet.effectiveSize || sheet.modes.length > 1)
  const resourceNotes = <>
    {sheet.saveConditions.map((condition) => <p key={condition.id}>{t(condition.pt, condition.en)}</p>)}
    {beast ? beast.stats.Senses && <p>{beastStatText(beast.stats.Senses, language === 'en')}</p> : <>
      {sheet.senses.length > 0 && <p>{t('Visão no escuro: você pode enxergar na escuridão.', 'Darksight: you can see in darkness.')}</p>}
      {sheet.effectiveSize && <p>{t('Grande para Agarrar e Empurrar.', 'Large for grappling and shoving.')}</p>}
      {sheet.modes.length > 1 && <p>{t('Modos de movimento', 'Movement modes')} · {sheet.modes.map(({ name }) => t(name, ({ Caminhada: 'Walk', Escalada: 'Climb', Natação: 'Swim' } as Record<string, string>)[name] ?? name)).join(', ')}</p>}
    </>}
  </>
  return <Section id="recursos" title={play ? t('Resistências', 'Saves') : t('Recursos e Resistências', 'Resources and saves')}>
    {play && <SaveTooltips saves={current?.saves ?? sheet.saves} bonus={current?.potions.armorAndSaveBonus} />}
    {play && sheet.heroClass?.id === 'revelator' && sheet.level >= 10 && <p className="mechanics">
      {t(holyDiverSaves.bless.pt, holyDiverSaves.bless.en)} {t(holyDiverSaves.exalt.pt, holyDiverSaves.exalt.en)}</p>}
    {compact ? <details className="reference play-speed">
      <summary><span>{t('Velocidade', 'Speed')}</span>
        <strong>{speed === null ? '—' : `${formatDistance(speed, language === 'en', true)} ${t('por turno', 'per turn')}`}
          {flySpeed !== null && <small className="play-speed-extra">{t('Voo', 'Fly')} · {formatDistance(flySpeed, language === 'en', true)}</small>}
          {levitating && <small className="play-speed-extra">{t('Levitação', 'Levitation')}</small>}</strong>
      </summary>
      <p>{speedNote}</p>
      <TooltipGroup className="movement-grid" items={movementItems.slice(1)} />
    </details> : <>
      <h3 className="movement-heading">{t('Velocidades', 'Speed')}</h3>
      <TooltipGroup className="movement-grid" items={movementItems} />
    </>}
    {levitating && <p className="quiet play-tracker-note">{t('Levitação · voe na vertical. Na horizontal, você precisa de impulso.',
      'Levitation · fly vertically. Horizontal movement requires momentum.')}</p>}
    {play && hasResourceNotes && <details className="play-movement">
      <summary>{t('Traços e modificadores', 'Traits and modifiers')}</summary>
      <div className="secondary-facts">{resourceNotes}</div>
    </details>}
    {!play && <SaveTooltips saves={sheet.saves} />}
    <div className="text-blocks secondary-facts">
      {play && current?.conditions.has('restrained') && <p className="warning">{t('Contido: velocidade 0 e Vulnerável. Seus ataques e testes de resistência contra ataques têm Desvantagem. Ataques contra você e testes de resistência contra seus ataques têm Vantagem.', 'Restrained: Speed 0 and Vulnerable. Your attacks and saves against attacks are hindered. Attacks against you and saves against your attacks are favored.')}</p>}
      {sheet.draconicElement && <p>{t(`${traitTitles['draconic-resilience']} · metade do dano de`, 'Draconic Resilience · half damage from')} {elementName(sheet.draconicElement, language === 'en')}.</p>}
      {play && resistanceElements.filter((element) => current?.resistanceEffects?.[element]).map((element) => <p key={element}>
        {t('Poção de resistência', 'Resistance potion')} · {elementName(element, language === 'en')} · {t('+2 em Resistências contra ataques e feitiços do elemento.', '+2 to Saves against attacks and magic of this element.')}</p>)}
      {play && !!current?.potions.clearbreathRounds && <p className="mechanics">{t(
        'Respiração Limpa · Vantagem em testes de resistência contra odores nocivos e gases.',
        'Clearbreath · Favor on Saves against foul smells and gases.',
      )}</p>}
      {sheet.weaknesses.map((weakness) => <p key={weakness.id}>{t(weakness.pt, weakness.en)}</p>)}
      {!play && resourceNotes}
    </div>
  </Section>
}

function SaveTooltips({ saves, bonus = 0 }: { saves: SheetProps['sheet']['saves']; bonus?: number }) {
  const t = useT()
  return <TooltipGroup className="save-grid" items={saves.map(({ id, name, difficulty, base, penalty, text, modifiers }) => {
    const englishName = { endure: 'Endure', reflex: 'Reflex', will: 'Will' }[id] ?? name
    return {
      id,
      content: <><span className="save-label">{t(name, englishName)}</span><strong>{difficulty ?? '—'}</strong></>,
      help: <>
        <p>{t(text, id === 'endure' ? 'Withstand poisons, extreme temperatures and other physical harm.' : id === 'reflex' ? 'Evade attacks, explosions and sudden traps.' : 'Resist charms, terror and mental control.')}</p>
        <p>{t('Dificuldade base', 'Base difficulty')} {base ?? '—'}{penalty ? ` + ${penalty} ${t('de armadura', 'from armor')}` : ''}
          {bonus > 0 && ` − ${bonus} ${t('da Poção de Invulnerabilidade', 'from the Invulnerability potion')}`}</p>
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
  const holyDiver = holyDiverSaveInEnglish(text)
  if (holyDiver) return holyDiver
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
  const about = page === 'sobre'
  const reference = catalogForPage(page)
  const editing = page === 'ficha'
  const t = translate(language)
  const english = language === 'en'
  const guideName = t('Guia do Jogador', 'Player Guide')
  const aboutTitle = t('Sobre Vagabond', 'About Vagabond')
  const title = guide ? guideName : about ? aboutTitle : reference ? t(...referenceLabels[reference]) : t('Ficha de personagem', 'Character sheet')
  const [editor, dispatch] = useReducer(editCharacter, null, () => ({ state: readDraft(), removed: [] }))
  const { state, removed, undo } = editor
  const [pins, savePins] = usePinnedSkills()
  const [saved, setSaved] = useState(true)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetError, setResetError] = useState(false)
  const [downloadError, setDownloadError] = useState<SheetFormat>()
  const narrowSheet = useMediaQuery('(max-width: 49rem)')
  const narrowPlay = useMediaQuery('(max-width: 46rem)')
  const sheet = useMemo(() => deriveCharacter(state), [state])
  const creation = useMemo(() => mode === 'create' && sheet.level > 1
    ? deriveCharacter({ ...state, progress: state.progress && { ...state.progress, advances: undefined } }) : sheet, [mode, sheet, state])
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
  const props = { state, sheet: mode === 'create' ? creation : sheet, change: (patch: Partial<Decisions>) => dispatch({ patch }) }
  const play = state.play ?? initialPlay
  const currentPlay = playResources(play, sheet)
  const playSaves = <div className="play-saves"><Resources sheet={sheet} play compact={narrowPlay} current={currentPlay} /></div>
  const resetCharacter = () => {
    if (!writeDraft(initialDecisions)) {
      setResetError(true)
      return
    }
    lastDraft.current = initialDecisions
    dispatch('reset')
    savePins([])
    setSaved(true)
    setMode('create')
    setDownloadError(undefined)
    setResetOpen(false)
  }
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
      if (issue.field === 'ancestryGrant') return t('Resolva o treino de ancestralidade.', 'Resolve the ancestry training.')
      if (statIds.some((id) => id === issue.field)) return t('Distribua os atributos.', 'Assign the stat values.')
      if (issue.field.startsWith('spell-') && issue.field !== 'spell-overlap') return t('Escolha os feitiços restantes.', 'Finish choosing spells.')
      if (issue.area === 'alquimia') return t('Escolha as fórmulas restantes.', 'Finish choosing formulas.')
    }
    return english ? englishIssue(issue) : issue.text
  }
  const issueLinks = [...errors, ...pending].map((issue) => ({ ...issue, text: pendingLink(issue) }))
  return <LanguageContext.Provider value={language}>
    <a className="skip-link" href={`#${page}`}>{t('Ir para o conteúdo', 'Skip to content')}</a>
    <header className="masthead">
      <div className="masthead-inner">
        <div className="brand"><span className="brand-mark" aria-hidden="true">V</span><strong>Vagabond</strong></div>
        <nav className="main-nav" aria-label={t('Navegação principal', 'Main navigation')}>
          <a href="#ficha" aria-current={editing ? 'page' : undefined}><ClipboardList size={16} aria-hidden="true" />{t('Ficha', 'Sheet')}</a>
          <a href="#guia" aria-current={guide ? 'page' : undefined}><LibraryBig size={16} aria-hidden="true" />{guideName}</a>
          <a href={`#${reference ? page : referencePages.spells}`} aria-current={reference ? 'page' : undefined}><Bookmark size={16} aria-hidden="true" />{t('Referência', 'Reference')}</a>
          <a href="#sobre" aria-current={about ? 'page' : undefined}><Info size={16} aria-hidden="true" />{t('Sobre', 'About')}</a>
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
    {about && <About title={aboutTitle} />}
    <main className="character-sheet" id="ficha" hidden={!editing} tabIndex={-1}>
        <CharacterHeader {...props} sheet={sheet} mode={mode} switchMode={setMode} onReset={state === initialDecisions ? undefined : () => {
          setResetError(false)
          setResetOpen(true)
        }} />
        {mode === 'create' && <div className="creation-progress">
          <p className={`status ${sheet.ready ? 'ready' : errorCount ? 'has-errors' : ''}`} role="status">
            {sheet.ready && <Check size={16} aria-hidden="true" />}{progress}
          </p>
          <FieldIssues issues={issueLinks.slice(0, 1)} />
          {issueLinks.length > 1 && <details className="creation-more-issues">
            <summary>{t('Outras pendências', 'Other remaining choices')}</summary>
            <FieldIssues issues={issueLinks.slice(1)} />
          </details>}
        </div>}
        {mode === 'play' && !sheet.ready && <p className="quiet export-pending">
          {t('Conclua a ficha em Criar para exportar.', 'Complete the sheet in Create to export it.')}
        </p>}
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
            <details className="editor-overview" open={!narrowSheet}>
              <summary>{t('Resumo da ficha', 'Sheet summary')}</summary>
              <section aria-labelledby="editor-summary">
                <h2 id="editor-summary">{t('Resumo da ficha', 'Sheet summary')}</h2>
                <ResourceStrip sheet={sheet} compact />
              </section>
            </details>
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
          <PlayResources sheet={sheet} state={play} act={(action) => dispatch({ play: action })}
            research={{ decisions: state, commit: (action) => dispatch({ research: action }) }}>
            <PlayProgress character={state} sheet={sheet} state={state.progress ?? initialProgress}
              act={(action) => dispatch({ progress: action })} confirm={(level, choices) => dispatch({ advance: { level, choices } })} />
          </PlayResources>
          <div className="play-grid">
            {narrowPlay && playSaves}
            <div className="play-primary">
              <Combat {...props} play berserk={currentPlay.conditions.has('berserk')} incapacitated={currentPlay.conditions.has('incapacitated')}
                gaseous={currentPlay.gaseous}
                ignoreRestraint={!currentPlay.conditions.has('restrained')}
                attemptHarm={currentPlay.invisibleByPotion && currentPlay.canAttack
                  ? () => dispatch({ play: { type: 'attempt-harm' } }) : undefined}
                deadeye={sheet.heroClass?.id === 'gunslinger' ? play.gunslinger?.deadeye : undefined}
                preparations={currentPlay.preparations}
                spendAmmo={(id) => dispatch({ play: { type: 'spend-supply', id, quantity: 1 } })} />
              {!narrowPlay && <PlayMagic sheet={sheet} />}
            </div>
            <div className="play-secondary">
              <PlaySkills sheet={sheet} pins={pins} savePins={savePins} />
              {narrowPlay && <PlayMagic sheet={sheet} />}
              {!narrowPlay && playSaves}
            </div>
            <PlayDetails {...props} current={currentPlay} act={(action) => dispatch({ play: action })} move={(moveSupply) => dispatch({ moveSupply })} />
          </div>
        </>}
        <footer>{[
          sheet.ancestry && draconicName(displayName(language, sheet.ancestry), sheet.draconicElement, english),
          sheet.heroClass && displayName(language, sheet.heroClass),
        ].filter(Boolean).join(' · ') || t('Ficha de nível 1', 'Level 1 sheet')}<span>Vagabond · Alpha 4</span></footer>
    </main>
    <Dialog open={resetOpen} onClose={() => setResetOpen(false)} aria-labelledby="reset-draft-title" aria-describedby="reset-draft-description"
      onTransitionExited={() => {
        if (state === initialDecisions) requestAnimationFrame(() => { focusIssue({ area: 'identidade', field: 'ancestry' }) })
      }}>
      <DialogTitle id="reset-draft-title">{t('Apagar a ficha?', 'Clear the character sheet?')}</DialogTitle>
      <DialogContent>
        <p id="reset-draft-description">{t('As escolhas e as perícias fixadas serão apagadas deste navegador. A ficha voltará em branco.',
          'Your choices and pinned skills will be cleared from this browser. You will return to a blank sheet.')}</p>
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
