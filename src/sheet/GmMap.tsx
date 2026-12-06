import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, KeyboardEvent, PointerEvent } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Box, Circle, CircleDot, Ellipsis, EyeOff, Focus, Gem, Grid2X2, Hand, Minus, Move, PencilLine, Plus, Ruler, SquareDashedMousePointer, Trash2, Triangle, X } from 'lucide-react'
import { statusRules } from '../catalog/status'
import { canPlaceToken, defaultGmGrid, gmLimits, nextGmId, tokenColors, tokenKinds, tokenSymbols } from '../domain/gm-table'
import type { EncounterEdit, GmEncounter, GmGrid, GmGridStyle, GmHero, GmMapAsset, GmOverlay, GmToken, GmUnderlay } from '../domain/gm-table'
import { gmCellAt, gmCellCenter, gmGridSize, gmHexDistance, hexRadius, hexRowStep } from '../domain/gm-grid'
import { deliveryIncrement } from '../domain/spell-calculator'
import { feetPerSquare, formatGridDistance } from './distance'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'
import { HelperText } from './HelperText'
import { heroLabel, colorNames as colors, symbolNames as symbols } from './GmParticipants'
import { initials, markerIcons as icons } from './gm-marker-icons'
import { GmMapUnderlayDialog, GmMapUnderlayImage } from './GmMapUnderlay'
import { GmHexLines } from './GmHexLines'
import { gmHasDirection, gmMapCells as cells, gmMarkerFits, gmMarkerStart, gmTranslateMarkers, gmTranslatePoint } from './gm-map-geometry'
import type { GmArea } from './gm-map-geometry'
import { GmAreaDimensions, GmAreaEditor, GmAreaIncrement, GmSavedAreas } from './GmMapOverlays'
import { GmMapArea } from './GmMapArea'
import './gm-map-tools.css'

const kinds = { hero: ['Herói', 'Hero'], enemy: ['Inimigo', 'Enemy'], npc: ['NPC', 'NPC'], object: ['Objeto', 'Object'] } as const
const arrows: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
type MarkerDraft = Omit<GmToken, 'id' | 'x' | 'y'>
type Drag = { pointer: number; id: number; startX: number; startY: number; from: Square; tokens: GmToken[]; moved: boolean; lastCell?: Square }
type Square = { x: number; y: number }
type MarkerPosition = Pick<GmToken, 'id' | 'x' | 'y'>
type GroupSelection = { anchor: number; ids: number[] }
type Marquee = { pointer: number; from: Square; to: Square }
type MarkerMenu = { id: number; trigger: HTMLElement; position?: { top: number; left: number } }
type MapLabels = { names: boolean; health: boolean; conditions: boolean }
type MapCamera = { zoom: number; centerX: number; centerY: number }
type PanDrag = { pointer: number; x: number; y: number; left: number; top: number }
type Pinch = { span: number; middle: Square }
const viewportCenter = (viewport: HTMLElement): Square => {
  const bounds = viewport.getBoundingClientRect()
  return { x: bounds.left + viewport.clientLeft + viewport.clientWidth / 2,
    y: bounds.top + viewport.clientTop + viewport.clientHeight / 2 }
}
const mapFraction = (point: number, start: number, length: number) => Math.max(0, Math.min(1, (point - start) / length))
const emptyAreas: GmOverlay[] = []
const viewStorage = 'vagabond-gm-map-labels'
const labelPreferences = (): MapLabels => {
  try {
    const saved = JSON.parse(localStorage.getItem(viewStorage) ?? 'null')
    return { names: saved?.names !== false, health: saved?.health === true, conditions: saved?.conditions === true }
  } catch { return { names: true, health: false, conditions: false } }
}
const mapTools = ['move', 'pan', 'ruler', 'aura', 'cone', 'line', 'cube', 'sphere', 'glyph'] as const
const toolIcons = { move: Move, pan: Hand, ruler: Ruler, aura: Circle, cone: Triangle, line: Minus, cube: Box, sphere: CircleDot, glyph: Gem }
type MapTool = typeof mapTools[number]
export function GmMap({ encounter, heroes, edit, saveUnderlay, mapLibrary, mapAssetInUse, renameMapAsset, deleteMapAsset,
  selected, onSelect, placement, onPlace, cancelPlacement, onHeroAppearance, onInspect, onCameraChange }: {
  encounter: GmEncounter; heroes: GmHero[]; edit: EncounterEdit; selected?: number; onSelect: (id?: number) => void
  mapLibrary?: GmMapAsset[]; mapAssetInUse?: (id: string) => boolean; renameMapAsset?: (id: string, name: string) => void
  deleteMapAsset?: (id: string) => Promise<boolean>
  saveUnderlay: (image?: GmUnderlay, gridStyle?: GmGridStyle, fileName?: string) => Promise<boolean> | boolean
  placement?: string; onPlace: (x: number, y: number) => void; cancelPlacement: () => void
  onHeroAppearance: (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>, change: Parameters<EncounterEdit>[0]) => void
  onInspect?: (token?: GmToken) => void
  onCameraChange?: (camera: MapCamera) => void
}) {
  const t = useT()
  const locale = useLanguage()
  const language = locale === 'en' ? 1 : 0
  const grid = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const cursorElement = useRef<HTMLSpanElement>(null)
  const pan = useRef<PanDrag>(undefined)
  const touches = useRef(new Map<number, Square>())
  const pinch = useRef<(Pinch & { start: Pinch; zoom: number })>(undefined)
  const drag = useRef<Drag | undefined>(undefined)
  const suppressClick = useRef(false)
  const suppressGridClick = useRef(false)
  const selectionBox = useRef<Marquee>(undefined)
  const zoomAnchor = useRef<{ client?: Square; proportion: Square }>(undefined)
  const cameraFrame = useRef<number>(undefined)
  const cameraZoom = useRef(1)
  const formId = useId()
  const markerMenuId = useId()
  const [editor, setEditor] = useState<{ token?: number; draft: MarkerDraft }>()
  const [markerMenu, setMarkerMenu] = useState<MarkerMenu>()
  const [resizing, setResizing] = useState(false)
  const [gridMode, setGridMode] = useState<GmGrid['mode']>('square')
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<MarkerPosition[]>()
  const [group, setGroup] = useState<GroupSelection>()
  const [groupMode, setGroupMode] = useState(false)
  const [marquee, setMarquee] = useState<Marquee>()
  const [mapLabels, setMapLabels] = useState(labelPreferences)
  const [tool, setTool] = useState<MapTool>('move')
  const [zoom, setZoom] = useState(1)
  const [availableWidth, setAvailableWidth] = useState(500)
  const [expanded, setExpanded] = useState(false)
  const [underlayOpen, setUnderlayOpen] = useState(false)
  const [areaSteps, setAreaSteps] = useState(0)
  const [lineWidth, setLineWidth] = useState(0)
  const [lineHeight, setLineHeight] = useState(0)
  const [origin, setOrigin] = useState<Square>()
  const [end, setEnd] = useState<Square>()
  const [cursor, setCursor] = useState<Square>({ x: 0, y: 0 })
  const [areaEditor, setAreaEditor] = useState<GmOverlay>()
  const [movingArea, setMovingArea] = useState<number>()
  const settings = encounter.grid ?? defaultGmGrid
  const hex = settings.mode === 'hex'
  const areas = encounter.overlays ?? emptyAreas
  const size = gmGridSize(encounter.columns, encounter.rows, hex)
  const centerOf = (point: Square) => gmCellCenter(point, hex)
  const markerById = useMemo(() => new Map(encounter.tokens.map((token) => [token.id, token])), [encounter.tokens])
  const enemiesById = useMemo(() => new Map(encounter.enemies.map((enemy) => [enemy.id, enemy])), [encounter.enemies])
  const heroesById = useMemo(() => new Map(heroes.map((hero) => [hero.id, hero])), [heroes])
  const stacks = useMemo(() => {
    const byCell = new Map<string, GmToken[]>()
    for (const token of encounter.tokens) {
      const key = `${token.x},${token.y}`
      const stack = byCell.get(key)
      if (stack) stack.push(token)
      else byCell.set(key, [token])
    }
    return byCell
  }, [encounter.tokens])
  const active = selected === undefined ? undefined : markerById.get(selected)
  const activeStack = active ? stacks.get(`${active.x},${active.y}`) ?? [] : []
  const selectedIds = new Set(active ? group?.anchor === active.id ? group.ids.filter((id) => markerById.has(id)) : [active.id] : [])
  const previewById = preview && new Map(preview.map((position) => [position.id, position]))
  const linked = ({ heroId, enemyId }: MarkerDraft) => heroId === undefined
    ? enemyId === undefined ? undefined : enemiesById.get(enemyId)
    : heroesById.get(heroId)
  const tokenName = (token: MarkerDraft) => {
    const entity = linked(token)
    return entity && 'archived' in entity ? heroLabel(entity, heroes) : entity?.name ?? token.name
  }
  const clearOverlay = () => { setOrigin(undefined); setEnd(undefined) }
  const changeTool = (next: MapTool) => {
    pan.current = undefined
    touches.current.clear()
    pinch.current = undefined
    cancelPlacement(); setMovingArea(undefined); setTool(next); setAreaSteps(0); setLineWidth(0); setLineHeight(0); clearOverlay(); setMessage('')
  }
  useLayoutEffect(() => {
    const target = viewport.current
    if (!target) return
    const measure = () => setAvailableWidth(target.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    try { localStorage.setItem(viewStorage, JSON.stringify(mapLabels)) }
    catch { /* The display choices still apply to this view. */ }
  }, [mapLabels])
  useEffect(() => {
    if (!placement) return
    setTool('move')
    setMovingArea(undefined)
    clearOverlay()
    grid.current?.focus({ preventScroll: true })
  }, [placement])
  useEffect(() => { clearOverlay(); setCursor({ x: 0, y: 0 }) }, [encounter.columns, encounter.rows])
  useEffect(() => { setTool('move'); setMovingArea(undefined); clearOverlay(); setCursor({ x: 0, y: 0 }) }, [hex])
  const pointAt = (event: { clientX: number; clientY: number }) => {
    const bounds = grid.current!.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) * size.width / bounds.width,
      y: (event.clientY - bounds.top) * size.height / bounds.height }
  }
  const cellAt = (event: { clientX: number; clientY: number }) => gmCellAt(pointAt(event), hex)
  const choose = (id?: number) => {
    setGroup(undefined)
    onSelect(id)
  }
  const chooseGroup = (ids: number[]) => {
    const anchor = active && ids.includes(active.id) ? active.id : ids[0]
    setGroup(anchor === undefined || ids.length < 2 ? undefined : { anchor, ids })
    onSelect(anchor)
  }
  const toggleMarker = (id: number) => chooseGroup(selectedIds.has(id) ? [...selectedIds].filter((item) => item !== id) : [...selectedIds, id])
  const movingTokens = (token: GmToken) => selectedIds.has(token.id)
    ? [...selectedIds].flatMap((id) => markerById.get(id) ?? [])
    : [token]
  const move = (tokens: GmToken[], from: Square, to: Square) => {
    const positions = gmTranslateMarkers(encounter, tokens, from, to, hex)
    if (!positions) {
      setMessage(t('Mantenha todos os marcadores dentro do mapa.', 'Keep all markers within the map.'))
      return
    }
    const next = new Map(positions.map((position) => [position.id, position]))
    edit((current) => {
      const updated = current.tokens.map((token) => {
        const point = next.get(token.id)
        return point && gmHasDirection(token, point) ? { ...token, x: point.x, y: point.y } : token
      })
      return updated.some((token, index) => token !== current.tokens[index]) ? { ...current, tokens: updated } : current
    }, true, t('Movimento no mapa', 'Map move'))
    setMessage('')
  }
  const dragMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    current.moved ||= Math.hypot(event.clientX - current.startX, event.clientY - current.startY) >= 5
    if (!current.moved) return
    const cell = cellAt(event)
    if (!gmHasDirection(current.lastCell ?? current.from, cell)) return
    current.lastCell = cell
    setPreview(gmTranslateMarkers(encounter, current.tokens, current.from, cell, hex))
  }
  const endDrag = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    drag.current = undefined
    setPreview(undefined)
    if (cancelled || !current.moved) return
    suppressClick.current = true
    if (!selectedIds.has(current.id)) choose(current.id)
    move(current.tokens, current.from, cellAt(event))
  }
  const markerEditorOpen = editor !== undefined
  const editedMarker = editor?.token
  const availableEnemies = useMemo(() => {
    if (!markerEditorOpen) return []
    const placed = new Set(encounter.tokens.filter((token) => token.id !== editedMarker).map((token) => token.enemyId))
    return encounter.enemies.filter(({ id }) => !placed.has(id))
  }, [encounter.enemies, encounter.tokens, markerEditorOpen, editedMarker])
  const editDraft = (patch: Partial<MarkerDraft>) => setEditor((current) => current && ({ ...current, draft: { ...current.draft, ...patch } }))
  const editPublication = (patch: NonNullable<MarkerDraft['publication']>) => setEditor((current) => current && ({
    ...current, draft: { ...current.draft, publication: { ...current.draft.publication, ...patch } },
  }))
  const editMarker = (token: GmToken) => {
    const entity = linked(token)
    const { id, x: _x, y: _y, ...draft } = token
    setMessage('')
    setEditor({ token: id, draft: { ...draft, color: entity?.color ?? token.color, symbol: entity?.symbol ?? token.symbol } })
  }
  const removeMarker = (id: number) => {
    edit((current) => ({ ...current, tokens: current.tokens.filter((token) => token.id !== id) }), true, t('Retirada de marcador', 'Marker removal'))
    if (active?.id === id && active.heroId === undefined && active.enemyId === undefined) choose()
  }
  const togglePublication = (token: GmToken) => edit((current) => ({
    ...current, tokens: current.tokens.map((item) => item.id === token.id
      ? { ...item, publication: { ...item.publication, visible: !(item.publication?.visible ?? (item.heroId !== undefined)) } } : item),
  }), true, t('Visibilidade do marcador', 'Marker visibility'))
  const duplicateMarker = (token: GmToken) => {
    if (token.heroId !== undefined || encounter.tokens.length >= gmLimits.tokens) return
    const id = nextGmId(encounter.tokens)
    const unique = (name: string, names: readonly string[]) => {
      for (let count = 2; ; count += 1) {
        const suffix = ` · ${count}`
        const copy = name.slice(0, gmLimits.name - suffix.length) + suffix
        if (!names.includes(copy)) return copy
      }
    }
    edit((current) => {
      const source = current.enemies.find(({ id }) => id === token.enemyId)
      if (source && current.enemies.length >= gmLimits.enemies) return current
      const enemies = source ? [...current.enemies, { ...source, id: nextGmId(current.enemies),
        name: unique(source.name, current.enemies.map(({ name }) => name)) }] : current.enemies
      const copy = { ...token, id, name: source ? token.name : unique(token.name, current.tokens.map(({ name }) => name)),
        enemyId: source ? enemies.at(-1)?.id : undefined, publication: { ...token.publication, visible: false } }
      return { ...current, enemies, tokens: [...current.tokens, copy] }
    }, true, t('Duplicação de marcador', 'Marker duplication'))
    choose(id)
  }

  const saveMarker = (event: FormEvent) => {
    event.preventDefault()
    if (!editor) return
    const draft = { ...editor.draft, name: editor.draft.name.trim(), notes: editor.draft.notes?.trim() || undefined,
      publication: editor.draft.publication && { ...editor.draft.publication, name: editor.draft.publication.name?.trim() || undefined } }
    if (!draft.name && !draft.enemyId && !draft.heroId) return
    const id = editor.token ?? nextGmId(encounter.tokens)
    const position = encounter.tokens.find((token) => token.id === editor.token) ?? gmMarkerStart(encounter, draft)
    if (!gmMarkerFits(encounter, { id, x: position.x, y: position.y, width: draft.width, height: draft.height })) {
      setMessage(t('O marcador precisa caber na grade.', 'The marker must fit inside the grid.')); return
    }
    if (!editor.token && encounter.tokens.length >= gmLimits.tokens) return
    const change = (current: GmEncounter) => {
      const previous = current.tokens.find((token) => token.id === editor.token)
      const creature = current.enemies.find(({ id }) => id === draft.enemyId)
      const linkedMarker = draft.heroId !== undefined || creature
      const fallback = linkedMarker ? { color: previous?.color ?? 'red', symbol: previous?.symbol ?? 'skull' } as const : {}
      const appearanceChanged = creature && ((creature.color ?? fallback.color) !== draft.color ||
        (creature.symbol ?? fallback.symbol) !== draft.symbol)
      const updated = { id, ...position, ...previous, ...draft, ...fallback }
      const markerChanged = !previous || JSON.stringify(previous) !== JSON.stringify(updated)
      if (!markerChanged && !appearanceChanged) return current
      return { ...current,
        enemies: appearanceChanged ? current.enemies.map((enemy) => enemy === creature ? { ...enemy, color: draft.color, symbol: draft.symbol } : enemy) : current.enemies,
        tokens: !markerChanged ? current.tokens : previous ? current.tokens.map((token) => token === previous ? updated : token) : [...current.tokens, updated],
      }
    }
    const hero = draft.heroId === undefined ? undefined : heroesById.get(draft.heroId)
    if (hero && (hero.color !== draft.color || hero.symbol !== draft.symbol)) {
      onHeroAppearance(hero.id, { color: draft.color, symbol: draft.symbol }, change)
    } else edit(change, true, t('Edição de marcador', 'Marker edit'))
    choose(id)
    setMessage('')
    setEditor(undefined)
  }
  const resize = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const columns = Number(form.get('columns'))
    const rows = Number(form.get('rows'))
    const hexKm = gridMode === 'hex' ? Number(form.get('hexKm')) : settings.hexKm
    if (encounter.tokens.some((token) => !gmMarkerFits({ ...encounter, columns, rows }, token))) {
      setMessage(t('Mova os marcadores para dentro da nova grade.', 'Move the markers inside the new grid first.'))
      return
    }
    if (areas.some(({ origin, end }) => [origin, ...(end ? [end] : [])].some(({ x, y }) => x >= columns || y >= rows))) {
      setMessage(t('Mova as sobreposições para dentro da nova grade.', 'Move the overlays inside the new grid first.'))
      return
    }
    edit((current) => current.columns === columns && current.rows === rows && settings.mode === gridMode && settings.hexKm === hexKm
      ? current : { ...current, columns, rows, grid: { mode: gridMode, hexKm } }, true, t('Configuração da grade', 'Grid settings'))
    setResizing(false)
    setOrigin(undefined)
    setEnd(undefined)
    setCursor({ x: 0, y: 0 })
    setMessage('')
  }
  const saveArea = (area: GmOverlay) => {
    edit((current) => {
      const existing = current.overlays ?? emptyAreas
      return { ...current, overlays: existing.some(({ id }) => id === area.id)
        ? existing.map((item) => item.id === area.id ? area : item)
        : [...existing, area] }
    }, true, t('Sobreposição no mapa', 'Map overlay'))
    setAreaEditor(undefined)
    clearOverlay()
  }
  const duplicateArea = (id: number) => edit((current) => {
    const existing = current.overlays ?? emptyAreas
    const area = existing.find((item) => item.id === id)
    if (!area || existing.length >= gmLimits.overlays) return current
    const suffix = t(' · Cópia', ' · Copy')
    return { ...current, overlays: [...existing, { ...area, id: nextGmId(existing), public: false,
      name: area.name.slice(0, gmLimits.name - suffix.length) + suffix }] }
  }, true, t('Duplicação de sobreposição', 'Overlay duplication'))
  const positionArea = (id: number) => {
    if (movingArea === id) { setMovingArea(undefined); return }
    changeTool('move')
    setMovingArea(id)
    requestAnimationFrame(() => grid.current?.focus({ preventScroll: true }))
  }
  const removeArea = (id: number) => {
    edit((current) => ({ ...current, overlays: (current.overlays ?? emptyAreas).filter((area) => area.id !== id) }),
      true, t('Remoção de sobreposição', 'Overlay removal'))
    if (movingArea === id) setMovingArea(undefined)
  }
  const moving = areas.find(({ id }) => id === movingArea)
  const selectSquare = (point: Square) => {
    if (!canPlaceToken(encounter, point.x, point.y)) return
    if (moving) {
      const direction = moving.end && gmTranslatePoint(moving.end, moving.origin, point, false)
      if (direction && !canPlaceToken(encounter, direction.x, direction.y)) {
        setMessage(t('Mantenha a célula de direção da sobreposição dentro do mapa.', 'Keep the direction cell of the overlay within the map.'))
        return
      }
      saveArea({ ...moving, origin: point, end: direction })
      setMovingArea(undefined)
      setMessage('')
      return
    }
    if (tool === 'move') {
      if (placement) onPlace(point.x, point.y)
      else if (active) move(movingTokens(active), active, point)
      return
    }
    if (tool === 'pan') return
    if ((tool === 'cone' || tool === 'line') && origin && !end && !gmHasDirection(origin, point)) {
      setMessage(t('Escolha outra célula para indicar a direção.', 'Choose a different cell to indicate the direction.'))
      return
    }
    setMessage('')
    if ((tool === 'ruler' || tool === 'cone' || tool === 'line') && origin && !end) setEnd(point)
    else { setOrigin(point); setEnd(undefined) }
  }
  const startPoint = origin && centerOf(origin)
  const endPoint = end && centerOf(end)
  const dx = (endPoint?.x ?? 0) - (startPoint?.x ?? 0)
  const dy = (endPoint?.y ?? 0) - (startPoint?.y ?? 0)
  const length = hex && origin && end ? gmHexDistance(origin, end) : Math.max(Math.abs(dx), Math.abs(dy))
  const angle = Math.atan2(dy, dx)
  const english = language === 1
  const distance = (km: number) => `${km.toLocaleString(english ? 'en' : 'pt-BR', { maximumFractionDigits: 2 })} km`
  const tools = hex ? mapTools.slice(0, 3) : mapTools
  const label = { move: t('Mover', 'Move'), pan: t('Deslocar vista', 'Pan view'), ruler: t('Régua', 'Ruler'), cone: t('Cone', 'Cone'), line: t('Linha', 'Line'),
    aura: 'Aura', cube: t('Cubo', 'Cube'), sphere: t('Esfera', 'Sphere'), glyph: t('Glifo', 'Glyph') }
  const areaTool = !hex && tool !== 'pan' && tool !== 'move' && tool !== 'ruler' ? tool : undefined
  const delivery = areaTool && deliveryIncrement[areaTool]
  const area: GmArea | undefined = origin && areaTool
    ? { tool: areaTool, origin, end, steps: areaSteps, widthSteps: lineWidth, heightSteps: lineHeight }
    : undefined
  const completeArea = area && ((area.tool !== 'cone' && area.tool !== 'line') || area.end) ? area : undefined
  const baseCell = Math.max(28, availableWidth / size.width)
  const cellSize = baseCell * zoom
  const camera = () => {
    const target = viewport.current
    const bounds = grid.current?.getBoundingClientRect()
    if (!onCameraChange || !target || !bounds?.width || !bounds.height) return
    const center = viewportCenter(target)
    onCameraChange({ zoom: cameraZoom.current,
      centerX: mapFraction(center.x, bounds.left, bounds.width),
      centerY: mapFraction(center.y, bounds.top, bounds.height),
    })
  }
  const reportCamera = () => {
    if (!onCameraChange || cameraFrame.current !== undefined) return
    cameraFrame.current = requestAnimationFrame(() => { cameraFrame.current = undefined; camera() })
  }
  const zoomTo = (value: number, point?: Square, from?: Square) => {
    const target = viewport.current
    const bounds = grid.current?.getBoundingClientRect()
    const zoomNext = Math.min(2.5, Math.max(Math.min(.2, zoom), Math.round(value * 10000) / 10000))
    if (target && bounds?.width && bounds.height) {
      const start = from ?? point ?? viewportCenter(target)
      if (zoomNext !== zoom) {
        zoomAnchor.current = { client: point, proportion: {
          x: mapFraction(start.x, bounds.left, bounds.width), y: mapFraction(start.y, bounds.top, bounds.height),
        } }
      } else if (point && from) target.scrollBy(from.x - point.x, from.y - point.y)
    }
    setZoom(zoomNext)
  }
  const adjustZoom = (direction: -1 | 1) => {
    const steps = zoom * 4
    const next = direction === 1 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1
    zoomTo(next / 4)
  }
  useLayoutEffect(() => {
    cameraZoom.current = zoom
    const anchor = zoomAnchor.current
    const bounds = grid.current?.getBoundingClientRect()
    const target = viewport.current
    if (anchor && bounds && target) {
      const client = anchor.client ?? viewportCenter(target)
      target.scrollBy(bounds.left + anchor.proportion.x * bounds.width - client.x,
        bounds.top + anchor.proportion.y * bounds.height - client.y)
    }
    zoomAnchor.current = undefined
    reportCamera()
  }, [zoom, availableWidth, size.width, size.height])
  useEffect(() => {
    const target = viewport.current
    if (!target) return
    const wheel = (event: WheelEvent) => {
      if (!event.deltaY || event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target.clientHeight : 1
      const steps = Math.max(-1, Math.min(1, event.deltaY * unit / 100))
      zoomTo(zoom * 1.15 ** -steps, { x: event.clientX, y: event.clientY })
    }
    target.addEventListener('wheel', wheel, { passive: false })
    return () => target.removeEventListener('wheel', wheel)
  }, [zoom])
  useEffect(() => () => { if (cameraFrame.current !== undefined) cancelAnimationFrame(cameraFrame.current) }, [])
  const center = () => {
    const target = viewport.current
    if (!target?.clientWidth || !target.clientHeight) return
    const height = target.getBoundingClientRect().height - 2 * target.clientTop
    const fit = Math.min(target.clientWidth / size.width, height / size.height)
    setZoom(Math.min(1, fit / baseCell))
    zoomAnchor.current = undefined
    requestAnimationFrame(() => { target.scrollTo(0, 0); reportCamera() })
  }
  const panByKey = (event: KeyboardEvent) => {
    const direction = arrows[event.key]
    if (!direction) return
    event.preventDefault()
    viewport.current?.scrollBy(direction[0] * cellSize, direction[1] * cellSize)
  }
  const revealOnMap = (item: HTMLElement | null) => {
    const target = viewport.current
    if (!item || !target) return
    const bounds = item.getBoundingClientRect()
    const visible = target.getBoundingClientRect()
    const nearest = (start: number, end: number, left: number, length: number) =>
      start < left ? start - left : Math.max(0, end - left - length)
    target.scrollBy(nearest(bounds.left, bounds.right, visible.left, target.clientWidth),
      nearest(bounds.top, bounds.bottom, visible.top, target.clientHeight))
  }
  const pointFor = (event: PointerEvent<HTMLDivElement>) => ({ x: event.clientX, y: event.clientY })
  const touchFrame = () => {
    const [start, finish] = touches.current.values()
    if (!start || !finish) return
    return { span: Math.hypot(finish.x - start.x, finish.y - start.y),
      middle: { x: (start.x + finish.x) / 2, y: (start.y + finish.y) / 2 } }
  }
  const beginPan = (event: PointerEvent<HTMLDivElement>) => {
    if (tool !== 'pan' || event.button !== 0) return
    const target = event.currentTarget
    const pointer = event.pointerId
    const point = pointFor(event)
    if (event.pointerType === 'touch') {
      touches.current.set(pointer, point)
      const start = touchFrame()
      if (start && start.span >= 2 && !pinch.current) pinch.current = { ...start, start, zoom }
    }
    target.setPointerCapture(pointer)
    pan.current = pinch.current ? undefined : { pointer, ...point, left: target.scrollLeft, top: target.scrollTop }
  }
  const updatePan = (event: PointerEvent<HTMLDivElement>) => {
    const point = pointFor(event)
    if (touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, point)
      const previous = pinch.current
      const next = touchFrame()
      if (previous && next && next.span >= 2) {
        pinch.current = { ...previous, ...next }
        zoomTo(previous.zoom * next.span / previous.start.span, next.middle, previous.middle)
        return
      }
    }
    const start = pan.current
    if (start?.pointer === event.pointerId) event.currentTarget.scrollTo(start.left + start.x - point.x, start.top + start.y - point.y)
  }
  const finishPan = (event: PointerEvent<HTMLDivElement>) => {
    if (pan.current?.pointer === event.pointerId) pan.current = undefined
    if (!touches.current.delete(event.pointerId)) return
    const start = touchFrame()
    pinch.current = start && start.span >= 2 ? { ...start, start, zoom } : undefined
    const [remaining] = touches.current.entries()
    if (remaining && !pinch.current) {
      const [pointer, point] = remaining
      const target = event.currentTarget
      pan.current = { pointer, ...point, left: target.scrollLeft, top: target.scrollTop }
    }
  }
  const openMarkerMenu = (id: number, trigger: HTMLElement, position?: MarkerMenu['position']) => {
    setMarkerMenu({ id, trigger, position })
  }
  const menuMarker = markerMenu && markerById.get(markerMenu.id)
  const areaToSave = completeArea && {
    ...completeArea, id: nextGmId(areas), name: label[completeArea.tool], color: 'amber' as const, opacity: .7, public: false,
  }
  const gridStyle = encounter.gridStyle
  const selectable = tool === 'move' && !placement && !moving
  const anchoredTool = tool !== 'move' || placement || moving
  const pointBound = (point: Square) => ({ x: Math.max(0, Math.min(size.width, point.x)), y: Math.max(0, Math.min(size.height, point.y)) })
  const boxBounds = (value: Marquee) => ({
    left: Math.min(value.from.x, value.to.x), top: Math.min(value.from.y, value.to.y),
    right: Math.max(value.from.x, value.to.x), bottom: Math.max(value.from.y, value.to.y),
  })
  const finishSelection = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const box = selectionBox.current
    if (!box || box.pointer !== event.pointerId) return
    selectionBox.current = undefined
    setMarquee(undefined)
    if (cancelled) return
    suppressGridClick.current = true
    const limits = boxBounds(box)
    if (limits.right - limits.left < .15 || limits.bottom - limits.top < .15) return
    chooseGroup(encounter.tokens.filter((token) => {
      const center = centerOf(token)
      const x = center.x + ((token.width ?? 1) - 1) / 2
      const y = center.y + ((token.height ?? 1) - 1) * (hex ? hexRowStep : 1) / 2
      return x >= limits.left && x <= limits.right && y >= limits.top && y <= limits.bottom
    }).map(({ id }) => id))
  }
  const rectangle = marquee && boxBounds(marquee)
  const onMapKey = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (event.defaultPrevented || target.closest('input, textarea, select, [contenteditable], [role="menu"], [role="dialog"]')) return
    if (event.key === 'Escape') {
      if (placement) cancelPlacement()
      else if (moving) setMovingArea(undefined)
      else if (preview || marquee) { drag.current = undefined; selectionBox.current = undefined; setPreview(undefined); setMarquee(undefined) }
      else if (origin) clearOverlay()
      else if (active) choose()
      else if (expanded) setExpanded(false)
      else return
      setMessage('')
      event.preventDefault()
      return
    }
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (key === 'm') changeTool('move')
    else if (key === 'p') { changeTool('pan'); viewport.current?.focus({ preventScroll: true }) }
    else if (key === 'r') { changeTool('ruler'); requestAnimationFrame(() => grid.current?.focus({ preventScroll: true })) }
    else if (key === 'f') center()
    else if (key === '0') zoomTo(1)
    else if (key === '+' || key === '=') adjustZoom(1)
    else if (key === '-') adjustZoom(-1)
    else return
    event.preventDefault()
  }

  return <><section className="gm-panel gm-map-panel" data-expanded={expanded} aria-labelledby="gm-map-heading"
    onKeyDown={onMapKey}>
    <div className="gm-panel-heading"><h2 id="gm-map-heading"><Grid2X2 size={20} aria-hidden="true" />{t('Mapa', 'Map')}</h2>
      <div className="gm-map-actions">
        <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setUnderlayOpen(true)}>{t('Imagem de fundo', 'Map background')}</button>
        <button type="button" className="text-button" aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? t('Recolher mapa', 'Collapse map') : t('Ampliar mapa', 'Expand map')}</button>
      </div>
    </div>
    <div className="gm-map-navigation">
    <div className="gm-map-tools" role="group" aria-label={t('Ferramentas do mapa', 'Map tools')}>
      {tools.map((item) => {
        const Icon = toolIcons[item]
        return <HelperText key={item} text={label[item]}><button className="gm-button" type="button" aria-label={label[item]}
          aria-pressed={!placement && !moving && tool === item}
          aria-keyshortcuts={item === 'move' ? 'M' : item === 'pan' ? 'P' : item === 'ruler' ? 'R' : undefined}
          onClick={() => changeTool(item)}><Icon size={16} aria-hidden="true" /></button></HelperText>
      })}
      <HelperText text={t('Selecionar em grupo', 'Select as a group')}><button className="gm-button" type="button"
        aria-label={t('Seleção em grupo', 'Group selection')} aria-pressed={groupMode} onClick={() => {
          changeTool('move'); setGroupMode(!groupMode)
        }}><SquareDashedMousePointer size={16} aria-hidden="true" /></button></HelperText>
      <HelperText text={t('Adicionar marcador', 'Add marker')}><button type="button" className="gm-button" aria-label={t('Marcador', 'Marker')}
        disabled={encounter.tokens.length >= gmLimits.tokens} onClick={() => {
          setMessage(''); setEditor({ draft: { name: '', kind: 'object', symbol: 'box', color: 'amber', width: 1, height: 1 } })
        }}><Plus size={16} aria-hidden="true" /></button></HelperText>
      <HelperText text={t('Configurar grade', 'Configure grid')}><button type="button" className="gm-button" aria-label={t('Grade', 'Grid')}
        onClick={() => { setMessage(''); setGridMode(settings.mode); setResizing(true) }}><Grid2X2 size={16} aria-hidden="true" /></button></HelperText>
      {(origin || placement || moving) && <HelperText text={placement || moving ? t('Cancelar posicionamento', 'Cancel placement') : t('Limpar marcação', 'Clear overlay')}>
        <button type="button" className="gm-button" aria-label={placement || moving ? t('Cancelar posicionamento', 'Cancel placement') : t('Limpar marcação', 'Clear overlay')}
          onClick={() => { cancelPlacement(); setMovingArea(undefined); clearOverlay(); setMessage('') }}><X size={16} aria-hidden="true" /></button></HelperText>}
    </div>
    <div className="gm-map-camera" role="group" aria-label={t('Vista do mapa', 'Map view')}>
      <HelperText text={t('Ajustar e centralizar mapa · F', 'Fit and center map · F')}><button className="gm-button" type="button"
        aria-label={t('Ajustar e centralizar mapa', 'Fit and center map')} aria-keyshortcuts="F" onClick={center}><Focus size={16} aria-hidden="true" /></button></HelperText>
      <button className="gm-button" type="button" aria-label={t('Diminuir zoom', 'Zoom out')} disabled={zoom <= .2}
        onClick={() => adjustZoom(-1)}><Minus size={15} aria-hidden="true" /></button>
      <HelperText text={t('Restaurar zoom · 0', 'Reset zoom · 0')}><button type="button" className="gm-button gm-map-zoom-level"
        aria-label={t('Restaurar zoom', 'Reset zoom')} aria-keyshortcuts="0" onClick={() => zoomTo(1)}>
        <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
      </button></HelperText>
      <button className="gm-button" type="button" aria-label={t('Aumentar zoom', 'Zoom in')} disabled={zoom >= 2.5}
        onClick={() => adjustZoom(1)}><Plus size={15} aria-hidden="true" /></button>
    </div>
    </div>
    {areaTool && <div className="gm-area-controls">
      {delivery && <label className="field"><GmAreaIncrement tool={areaTool} />
        <input type="number" min="0" max="30" value={areaSteps} onChange={(event) => setAreaSteps(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} />
      </label>}
      {tool === 'line' && <>
        <label className="field">{t('Aumentos de largura', 'Width increments')}<input type="number" min="0" max="30" value={lineWidth}
          onChange={(event) => setLineWidth(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} /></label>
        <label className="field">{t('Aumentos de altura', 'Height increments')}<input type="number" min="0" max="30" value={lineHeight}
          onChange={(event) => setLineHeight(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} /></label>
      </>}
      <output><GmAreaDimensions tool={areaTool} steps={areaSteps} widthSteps={lineWidth} heightSteps={lineHeight} /></output>
    </div>}
    <p className="gm-map-help" id="gm-map-help">{moving ? t(`Escolha o destino de ${moving.name}.`, `Choose a destination for ${moving.name}.`)
      : placement ? hex ? t(`Escolha o hex de ${placement}.`, `Choose a hex for ${placement}.`) : t(`Escolha o quadrado de ${placement}.`, `Choose a square for ${placement}.`)
      : groupMode && tool === 'move' ? t('Selecione os marcadores para montar o grupo. Depois arraste um deles para mover todos.',
        'Select markers to build the group. Then drag one to move them all.')
      : tool === 'move' ? t('Arraste ou use as setas para mover. Segure Shift ao clicar ou arrastar na grade para selecionar vários.',
        'Drag or use arrow keys to move. Hold Shift while clicking or dragging on the grid to select multiple markers.')
      : tool === 'pan' ? t('Arraste ou use as setas para deslocar a vista. Use a roda ou a pinça para ajustar o zoom.',
        'Drag or use arrow keys to pan the view. Use the wheel or pinch to zoom.')
      : tool === 'ruler' ? hex ? t('Marque dois hexes para medir a distância em quilômetros.', 'Choose two hexes to measure the distance in kilometers.') : t('Marque dois quadrados. A régua conta um quadrado por passo diagonal.',
      'Mark two squares. The ruler counts one square per diagonal step.') : tool === 'cone' || tool === 'line'
      ? t('Marque o quadrado do conjurador, depois indique a direção.', 'Choose the caster’s square, then indicate the direction.')
      : tool === 'aura' ? t('Marque o quadrado do conjurador. A aura parte do centro.', 'Choose the caster’s square. The aura is centered on it.')
      : tool === 'sphere' ? t('Marque um ponto visível para o centro da esfera.', 'Choose a visible point for the center of the sphere.')
      : tool === 'cube' ? t('Marque o primeiro quadrado visível. Cubos adicionais formam um bloco a partir dele.',
        'Choose the first visible square. Additional cubes form a block starting at that square.')
      : t('Marque o quadrado onde ficará o glifo.', 'Choose the square where the glyph will sit.')}</p>
    <div className="gm-map-scroll" ref={viewport} data-pan={tool === 'pan'} role="region"
      aria-label={hex ? t('Grade de Jornada', 'Travel grid') : t('Grade de combate', 'Combat grid')} tabIndex={0}
      onScroll={reportCamera} onKeyDown={(event) => { if (tool === 'pan' && event.target === event.currentTarget) panByKey(event) }}
      onPointerDown={beginPan} onPointerMove={updatePan} onLostPointerCapture={finishPan}>
      <div className="gm-grid" ref={grid} data-grid={settings.mode} data-dense={cellSize < 34} data-has-underlay={!!encounter.underlay}
        data-grid-hidden={gridStyle?.visible === false}
        style={{ '--gm-cell': `${cellSize}px`, '--gm-line-color': gridStyle?.color, '--gm-line-opacity': gridStyle?.opacity,
          width: cells(size.width), height: cells(size.height) } as CSSProperties}
        tabIndex={anchoredTool && tool !== 'pan' ? 0 : undefined} aria-label={t('Posicionar ferramenta na grade', 'Position tool on grid')}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (tool === 'pan') { panByKey(event); return }
          if (!anchoredTool) return
          const direction = arrows[event.key]
          if (direction) {
            event.preventDefault()
            const point = { x: cursor.x + direction[0], y: cursor.y + direction[1] }
            if (canPlaceToken(encounter, point.x, point.y)) {
              setCursor(point)
              requestAnimationFrame(() => revealOnMap(cursorElement.current))
            }
          } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectSquare(cursor) }
        }}
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget) return
          suppressGridClick.current = false
          if (!selectable || !event.shiftKey || !event.isPrimary || event.button !== 0) return
          const point = pointBound(pointAt(event))
          selectionBox.current = { pointer: event.pointerId, from: point, to: point }
          event.currentTarget.setPointerCapture(event.pointerId)
          setMarquee(selectionBox.current)
        }} onPointerMove={(event) => {
          const current = selectionBox.current
          if (!current || current.pointer !== event.pointerId) return
          selectionBox.current = { ...current, to: pointBound(pointAt(event)) }
          setMarquee(selectionBox.current)
        }} onPointerUp={finishSelection} onPointerCancel={(event) => finishSelection(event, true)}
        onLostPointerCapture={(event) => finishSelection(event, true)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          if (suppressGridClick.current) { suppressGridClick.current = false; return }
          selectSquare(cellAt(event))
        }}>
        {encounter.underlay && <GmMapUnderlayImage image={encounter.underlay} />}
        {hex && gridStyle?.visible !== false && <GmHexLines columns={encounter.columns} rows={encounter.rows} />}
        {anchoredTool && tool !== 'pan' && <span className="gm-grid-cursor" ref={cursorElement} aria-hidden="true" style={{
          left: cells(centerOf(cursor).x - .5), top: cells(centerOf(cursor).y - (hex ? hexRadius : .5)),
          height: cells(hex ? 2 * hexRadius : 1),
        }} />}
        {!hex && areas.map((persisted) => <GmMapArea key={persisted.id} area={persisted}
          variant="saved" color={persisted.color} opacity={persisted.opacity} />)}
        {rectangle && <span className="gm-selection-box" aria-hidden="true" style={{ left: cells(rectangle.left), top: cells(rectangle.top),
          width: cells(rectangle.right - rectangle.left), height: cells(rectangle.bottom - rectangle.top) }} />}
        {startPoint && (tool === 'ruler' || !completeArea || tool === 'aura' || tool === 'cone' || tool === 'line') &&
          <span className="gm-overlay-origin" aria-hidden="true" style={{ left: cells(startPoint.x), top: cells(startPoint.y) }} />}
        {startPoint && endPoint && tool === 'ruler' && <span className="gm-ruler-line" aria-hidden="true" style={{
          left: cells(startPoint.x), top: cells(startPoint.y), width: cells(Math.hypot(dx, dy)), transform: `rotate(${angle}rad)`,
        }} />}
        {completeArea && <GmMapArea area={completeArea} variant="preview" />}
        {encounter.tokens.map((token) => {
          const entry = linked(token)
          const symbol = entry?.symbol ?? token.symbol
          const Icon = icons[symbol]
          const point = previewById?.get(token.id) ?? token
          const center = centerOf(point)
          const width = token.width ?? 1
          const markerWidth = hex && width === 1 ? .84 : width
          const markerHeight = (token.height ?? 1) * (hex ? hexRowStep : 1)
          const label = tokenName(token)
          const stack = stacks.get(`${token.x},${token.y}`) ?? []
          const zero = entry?.hp === 0
          const publicMarker = token.publication?.visible ?? (token.heroId !== undefined)
          const health = mapLabels.health && entry?.hp !== null && entry?.hp !== undefined && entry.maxHp
            ? { current: entry.hp, max: entry.maxHp, text: `${entry.hp}/${entry.maxHp} ${t('PV', 'HP')}` } : undefined
          const conditions = mapLabels.conditions && entry?.conditions.map((condition) => statusRules[condition][locale].name).join(', ')
          const accessibleName = [`${label} · ${token.x + 1}, ${token.y + 1}`, zero ? t('0 PV', '0 HP') : health?.text, conditions]
            .filter(Boolean).join(' · ')
          return <button type="button" key={token.id} className="gm-marker" data-token={token.id}
            data-x={token.x} data-y={token.y} data-color={entry?.color ?? token.color}
            data-kind={token.heroId ? 'hero' : token.enemyId ? enemiesById.get(token.enemyId)?.kind ?? 'enemy' : token.kind}
            data-scenery={symbol === 'wall' || symbol === 'door' ? symbol : undefined} data-shape={token.shape}
            data-zero-hp={zero} data-primary={active?.id === token.id} data-caption={mapLabels.names || active?.id === token.id}
            data-caption-row={point.y + (token.height ?? 1) === encounter.rows ? 'last' : undefined}
            data-caption-column={point.x === 0 ? 'first' : point.x + width === encounter.columns ? 'last' : undefined}
            aria-pressed={selectedIds.has(token.id)} aria-haspopup="menu" aria-keyshortcuts="Shift+F10"
            aria-label={accessibleName}
            aria-describedby="gm-map-help" title={label}
            style={{ left: cells(center.x - (hex && markerWidth < 1 ? markerWidth / 2 : .5)), top: cells(center.y - (hex ? hexRowStep / 2 : .5)),
              '--gm-marker-size-x': cells(markerWidth), '--gm-marker-size-y': cells(markerHeight) } as CSSProperties}
            onPointerDown={(event) => {
              if (!selectable || !event.isPrimary || event.button !== 0 || event.shiftKey) return
              suppressClick.current = false
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { pointer: event.pointerId, id: token.id, startX: event.clientX, startY: event.clientY,
                from: cellAt(event), tokens: movingTokens(token), moved: false }
            }} onPointerMove={dragMove} onPointerUp={(event) => endDrag(event)} onPointerCancel={(event) => endDrag(event, true)}
            onLostPointerCapture={(event) => endDrag(event, true)}
            onContextMenu={(event) => {
              event.preventDefault()
              openMarkerMenu(token.id, event.currentTarget, { top: event.clientY, left: event.clientX })
            }}
            onClick={(event) => {
              event.stopPropagation()
              if (suppressClick.current && event.detail > 0) { suppressClick.current = false; return }
              if (selectable) {
                if (event.shiftKey || groupMode) toggleMarker(token.id)
                else choose(token.id)
              } else selectSquare(event.detail > 0 ? cellAt(event) : token)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ContextMenu' || event.shiftKey && event.key === 'F10') {
                event.preventDefault()
                openMarkerMenu(token.id, event.currentTarget)
                return
              }
              if (tool === 'pan') { panByKey(event); return }
              const direction = arrows[event.key]
              if (!selectable || !direction) return
              event.preventDefault()
              if (!selectedIds.has(token.id)) choose(token.id)
              move(movingTokens(token), token, { x: token.x + direction[0], y: token.y + direction[1] })
              const button = event.currentTarget
              requestAnimationFrame(() => revealOnMap(button))
            }}>
              {Icon ? <Icon size={17} aria-hidden="true" /> : <b aria-hidden="true">{initials(entry?.name ?? label)}</b>}
              <span className="gm-marker-caption" aria-hidden="true">{label}</span>
              {stack.length > 1 && <small className="gm-stack" aria-hidden="true">{stack.length}</small>}
              {zero && <small className="gm-zero-hp" aria-hidden="true">0</small>}
              {health && <span className="gm-marker-health" aria-hidden="true" title={health.text}>
                  <i style={{ width: `${Math.min(1, health.current / health.max) * 100}%` }} />
                </span>}
              {conditions && <small className="gm-map-conditions" aria-hidden="true" title={conditions}>{entry?.conditions.length}</small>}
              {!publicMarker && active?.id === token.id && <EyeOff className="gm-hidden-marker" size={13} aria-hidden="true" />}
            </button>
        })}
      </div>
    </div>
    <div className="gm-map-footer">
      <span>{hex ? t(`Jornada · ${distance(settings.hexKm)} por hex`, `Travel · ${distance(settings.hexKm)} per hex`) : english ? '5 ft / square' : '2 m / quadrado'}</span>
      {selectedIds.size > 1 && <output aria-live="polite">{t(`${selectedIds.size} marcadores selecionados`, `${selectedIds.size} markers selected`)}</output>}
      {tool === 'ruler' && origin && end && <output aria-label={t('Distância medida', 'Measured distance')}>
        {hex ? `${distance(length * settings.hexKm)} · ${length} ${length === 1 ? 'hex' : 'hexes'}` : formatGridDistance(length * feetPerSquare, english)}</output>}
      {areaToSave && <button className="gm-button" type="button" disabled={areas.length >= gmLimits.overlays}
        onClick={() => setAreaEditor(areaToSave)}>{t('Manter no mapa', 'Keep on map')}</button>}
      <details className="gm-map-label-options">
        <summary>{t('Rótulos do mapa', 'Map labels')}</summary>
        <div>
          {(['names', 'health', 'conditions'] as const).map((field) => <label key={field} className="gm-map-check">
            <input type="checkbox" checked={mapLabels[field]} onChange={(event) => {
              const checked = event.currentTarget.checked
              setMapLabels((current) => ({ ...current, [field]: checked }))
            }} />
            {field === 'names' ? t('Nomes', 'Names') : field === 'health' ? t('Barras de PV', 'HP bars') : t('Indicadores de estados', 'Condition indicators')}
          </label>)}
        </div>
      </details>
    </div>
    {!hex && <GmSavedAreas areas={areas} moving={movingArea} edit={setAreaEditor} move={positionArea} duplicate={duplicateArea} remove={removeArea} />}
    {active && <div className="gm-marker-tools">
      {activeStack.length > 1 && <label className="field">{t('Marcadores no quadrado', 'Markers on this square')}
        <select value={active.id} onChange={(event) => choose(Number(event.currentTarget.value))}>
          {activeStack.map((token) => <option key={token.id} value={token.id}>{tokenName(token)}</option>)}
        </select>
      </label>}
      <strong>{tokenName(active)}</strong>
      <span className="quiet">{active.x + 1}, {active.y + 1}</span>
      {onInspect && (active.heroId || active.enemyId) && <button className="text-button" type="button" onClick={() => { setExpanded(false); onInspect(active) }}>{t('Ver cartão', 'Show card')}</button>}
      <button className="icon-action" type="button" aria-label={t('Editar marcador', 'Edit marker')} onClick={() => editMarker(active)}>
        <PencilLine size={17} aria-hidden="true" />
      </button>
      <button className="icon-action" type="button" aria-label={t('Retirar marcador', 'Remove marker')} onClick={() => removeMarker(active.id)}>
        <Trash2 size={17} aria-hidden="true" /></button>
      <button className="icon-action" type="button" aria-label={t('Ações do marcador', 'Marker actions')} aria-haspopup="menu"
        aria-expanded={Boolean(markerMenu)} aria-controls={markerMenu ? markerMenuId : undefined} onClick={(event) => openMarkerMenu(active.id, event.currentTarget)}>
        <Ellipsis size={18} aria-hidden="true" /></button>
      {active.notes && <p className="gm-spatial-note">{active.notes}</p>}
    </div>}
    <Menu open={!!menuMarker} onClose={() => setMarkerMenu(undefined)} anchorEl={markerMenu?.trigger}
      anchorReference={markerMenu?.position ? 'anchorPosition' : 'anchorEl'} anchorPosition={markerMenu?.position}
      slotProps={{ list: { id: markerMenuId, 'aria-label': t('Ações do marcador', 'Marker actions') } }}>
      {menuMarker && [
        ...(onInspect && (menuMarker.heroId !== undefined || menuMarker.enemyId !== undefined) ? [{
          label: t('Consultar participante', 'Inspect participant'), act: () => { choose(menuMarker.id); setExpanded(false); onInspect(menuMarker) },
        }] : []),
        { label: t('Editar marcador', 'Edit marker'), act: () => editMarker(menuMarker) },
        ...(menuMarker.heroId === undefined ? [{ label: t('Duplicar marcador', 'Duplicate marker'),
          disabled: encounter.tokens.length >= gmLimits.tokens || menuMarker.enemyId !== undefined && encounter.enemies.length >= gmLimits.enemies,
          act: () => duplicateMarker(menuMarker) }] : []),
        { label: (menuMarker.publication?.visible ?? (menuMarker.heroId !== undefined)) ? t('Ocultar dos jogadores', 'Hide from players')
          : t('Mostrar aos jogadores', 'Show to players'), act: () => togglePublication(menuMarker) },
        { label: selectedIds.has(menuMarker.id) ? t('Retirar da seleção', 'Remove from selection') : t('Acrescentar à seleção', 'Add to selection'),
          act: () => toggleMarker(menuMarker.id) },
        { label: t('Retirar marcador', 'Remove marker'), act: () => removeMarker(menuMarker.id) },
      ].map(({ label, act, disabled }: { label: string; act: () => void; disabled?: boolean }) =>
        <MenuItem key={label} disabled={disabled} onClick={() => { setMarkerMenu(undefined); act() }}>{label}</MenuItem>)}
    </Menu>
    {message && !resizing && <p className="warning" role="status">{message}</p>}
    {editor && <PlayDialog title={editor.token ? t('Editar marcador', 'Edit marker') : t('Novo marcador', 'New marker')} open onClose={() => setEditor(undefined)}
      footer={<button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={saveMarker}>
        {availableEnemies.length > 0 && !editor.token && <label className="field">{t('Vincular a uma criatura', 'Link to a creature')}
          <select value={editor.draft.enemyId ?? ''} onChange={(event) => {
            const enemyId = Number(event.currentTarget.value) || undefined
            const creature = enemyId === undefined ? undefined : enemiesById.get(enemyId)
            editDraft(creature ? { enemyId, kind: creature.kind ?? 'enemy', color: creature.color ?? 'red', symbol: creature.symbol ?? 'skull', width: 1, height: 1 }
              : { enemyId: undefined, kind: 'object', color: 'amber', symbol: 'box' })
          }}>
            <option value="">{t('Sem vínculo', 'Unlinked')}</option>
            {availableEnemies.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>}
        {!editor.draft.enemyId && !editor.draft.heroId && <label className="field">{t('Nome', 'Name')}<input required maxLength={gmLimits.name}
          value={editor.draft.name} onChange={(event) => editDraft({ name: event.currentTarget.value })} /></label>}
        <div className="gm-fields">
          {!editor.draft.heroId && !editor.draft.enemyId && <label className="field">{t('Tipo', 'Type')}<select value={editor.draft.kind}
            onChange={(event) => editDraft({ kind: event.currentTarget.value as GmToken['kind'] })}>
            {tokenKinds.map((kind) => <option key={kind} value={kind}>{kinds[kind][language]}</option>)}
          </select></label>}
          <label className="field">{t('Símbolo', 'Symbol')}<select value={editor.draft.symbol}
            onChange={(event) => editDraft({ symbol: event.currentTarget.value as GmToken['symbol'] })}>
            {tokenSymbols.map((symbol) => <option key={symbol} value={symbol}>{symbols[symbol][language]}</option>)}
          </select></label>
          <label className="field">{t('Cor', 'Color')}<select value={editor.draft.color}
            onChange={(event) => editDraft({ color: event.currentTarget.value as GmToken['color'] })}>
            {tokenColors.map((color) => <option key={color} value={color}>{colors[color][language]}</option>)}
          </select></label>
          <label className="field">{t('Formato', 'Outline')}<select value={editor.draft.shape ?? ''}
            onChange={(event) => editDraft({ shape: (event.currentTarget.value || undefined) as GmToken['shape'] })}>
            <option value="">{t('Da categoria', 'Category default')}</option>
            <option value="circle">{t('Círculo', 'Circle')}</option>
            <option value="square">{t('Quadrado', 'Square')}</option>
            <option value="diamond">{t('Losango', 'Diamond')}</option>
          </select></label>
        </div>
        {(!hex || editor.draft.kind === 'object') && <div className="gm-fields">
          {(['width', 'height'] as const).map((dimension) => <label className="field" key={dimension}>{dimension === 'width' ? t('Largura em células', 'Width in cells') : t('Altura em células', 'Height in cells')}
            <input type="number" min="1" max={gmLimits.maxGrid} required value={editor.draft[dimension] ?? 1}
              onChange={(event) => editDraft({ [dimension]: Number(event.currentTarget.value) || 1 })} /></label>)}
        </div>}
        <label className="field">{t('Nota privada do mapa', 'Private map note')}<textarea rows={2} maxLength={gmLimits.description}
          value={editor.draft.notes ?? ''} onChange={(event) => editDraft({ notes: event.currentTarget.value })} /></label>
        <details className="gm-marker-publication">
          <summary>{t('Apresentação aos jogadores', 'Player display')}</summary>
          <label className="gm-map-check"><input type="checkbox" checked={editor.draft.publication?.visible ?? (editor.draft.heroId !== undefined)}
            onChange={(event) => editPublication({ visible: event.currentTarget.checked })} />{t('Exibir aos jogadores', 'Show to players')}</label>
          <label className="field">{t('Nome público', 'Public name')}<input maxLength={gmLimits.name}
            value={editor.draft.publication?.name ?? ''} onChange={(event) => editPublication({ name: event.currentTarget.value })} /></label>
          <label className="gm-map-check"><input type="checkbox" checked={editor.draft.publication?.showName !== false}
            onChange={(event) => editPublication({ showName: event.currentTarget.checked })} />{t('Exibir nome na apresentação', 'Show name in player display')}</label>
          {(editor.draft.heroId !== undefined || editor.draft.enemyId !== undefined) && <label className="gm-map-check"><input type="checkbox" checked={editor.draft.publication?.showHealth ?? false}
            onChange={(event) => editPublication({ showHealth: event.currentTarget.checked })} />{t('Exibir barra de PV', 'Show HP bar')}</label>}
          {(editor.draft.heroId !== undefined || editor.draft.enemyId !== undefined) && <label className="gm-map-check">
            <input type="checkbox" checked={editor.draft.publication?.showConditions ?? false}
              onChange={(event) => editPublication({ showConditions: event.currentTarget.checked })} />{t('Exibir estados', 'Show conditions')}</label>}
        </details>
        {message && <p className="warning" role="alert">{message}</p>}
      </form>
    </PlayDialog>}
    {resizing && <PlayDialog title={t('Tamanho da grade', 'Grid size')} open onClose={() => { setResizing(false); setMessage('') }}
      footer={<button className="button" type="submit" form={`${formId}-size`}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-fields" onSubmit={resize} id={`${formId}-size`}>
        <label className="field gm-grid-type">{t('Tipo de mapa', 'Map type')}
          <select value={gridMode} onChange={(event) => setGridMode(event.currentTarget.value === 'hex' ? 'hex' : 'square')}>
            <option value="square">{t('Combate · Quadrados', 'Combat · Squares')}</option>
            <option value="hex">{t('Jornada · Hexágonos', 'Travel · Hexes')}</option>
          </select>
        </label>
        <label className="field">{t('Colunas', 'Columns')}<input required type="number" name="columns"
          min={gmLimits.minGrid} max={gmLimits.maxGrid} defaultValue={encounter.columns} /></label>
        <label className="field">{t('Linhas', 'Rows')}<input required type="number" name="rows"
          min={gmLimits.minGrid} max={gmLimits.maxGrid} defaultValue={encounter.rows} /></label>
        {gridMode === 'hex' && <label className="field gm-grid-type">{t('Tamanho do hex (km)', 'Hex size (km)')}
          <input required type="number" name="hexKm" min=".1" step=".1" max={gmLimits.number} defaultValue={settings.hexKm} />
        </label>}
        {message && <p className="warning" role="alert">{message}</p>}
      </form>
    </PlayDialog>}
  </section>
    {underlayOpen && <GmMapUnderlayDialog encounter={encounter} close={() => setUnderlayOpen(false)} save={saveUnderlay}
      mapLibrary={mapLibrary} mapAssetInUse={mapAssetInUse} renameMapAsset={renameMapAsset} deleteMapAsset={deleteMapAsset} />}
    {areaEditor && <GmAreaEditor key={areaEditor.id} initial={areaEditor} columns={encounter.columns} rows={encounter.rows}
      close={() => setAreaEditor(undefined)} save={saveArea} />}
  </>
}
