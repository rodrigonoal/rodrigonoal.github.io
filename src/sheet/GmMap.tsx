import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, PointerEvent } from 'react'
import { Box, Circle, CircleDot, Focus, Gem, Grid2X2, Hand, Minus, Move, PencilLine, Plus, Ruler, Trash2, Triangle, X } from 'lucide-react'
import { canPlaceToken, defaultGmGrid, firstOpenSquare, gmLimits, moveGmToken, nextGmId, tokenColors, tokenKinds, tokenSymbols } from '../domain/gm-table'
import type { EncounterEdit, GmEncounter, GmGrid, GmHero, GmToken, GmUnderlay } from '../domain/gm-table'
import { gmCellAt, gmCellCenter, gmGridSize, gmHexDistance, hexRadius, hexRowStep } from '../domain/gm-grid'
import { deliveryIncrement } from '../domain/spell-calculator'
import { feetPerSquare, formatGridDistance } from './distance'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'
import { HelperText } from './HelperText'
import { heroLabel, initials, markerIcons as icons, colorNames as colors, symbolNames as symbols } from './GmParticipants'
import { GmMapUnderlayDialog, GmMapUnderlayImage, mapCells as cells } from './GmMapUnderlay'
import { GmHexLines } from './GmHexLines'

const kinds = { hero: ['Herói', 'Hero'], enemy: ['Inimigo', 'Enemy'], npc: ['NPC', 'NPC'], object: ['Objeto', 'Object'] } as const
const arrows: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
type MarkerDraft = Pick<GmToken, 'name' | 'kind' | 'symbol' | 'color' | 'enemyId' | 'heroId' | 'width' | 'height'>
type Drag = { pointer: number; id: number; startX: number; startY: number; moved: boolean }
type Square = { x: number; y: number }
const mapTools = ['move', 'pan', 'ruler', 'aura', 'cone', 'line', 'cube', 'sphere', 'glyph'] as const
const toolIcons = { move: Move, pan: Hand, ruler: Ruler, aura: Circle, cone: Triangle, line: Minus, cube: Box, sphere: CircleDot, glyph: Gem }
type MapTool = typeof mapTools[number]
export function GmMap({ encounter, heroes, edit, saveUnderlay, selected, onSelect, placement, onPlace, cancelPlacement, onHeroAppearance, onInspect }: {
  encounter: GmEncounter; heroes: GmHero[]; edit: EncounterEdit; selected?: number; onSelect: (id?: number) => void
  saveUnderlay: (image?: GmUnderlay) => boolean
  placement?: string; onPlace: (x: number, y: number) => void; cancelPlacement: () => void
  onHeroAppearance: (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>) => void
  onInspect?: () => void
}) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  const grid = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const pan = useRef<{ x: number; y: number; left: number; top: number }>(undefined)
  const drag = useRef<Drag | undefined>(undefined)
  const suppressClick = useRef(false)
  const formId = useId()
  const [editor, setEditor] = useState<{ token?: number; draft: MarkerDraft }>()
  const [resizing, setResizing] = useState(false)
  const [gridMode, setGridMode] = useState<GmGrid['mode']>('square')
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<{ id: number; x: number; y: number }>()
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
  const settings = encounter.grid ?? defaultGmGrid
  const hex = settings.mode === 'hex'
  const size = gmGridSize(encounter.columns, encounter.rows, hex)
  const centerOf = (point: Square) => gmCellCenter(point, hex)
  const active = encounter.tokens.find(({ id }) => id === selected)
  const activeStack = active ? encounter.tokens.filter(({ x, y }) => x === active.x && y === active.y) : []
  const linked = (token: MarkerDraft) => token.heroId === undefined ? encounter.enemies.find(({ id }) => id === token.enemyId)
    : heroes.find(({ id }) => id === token.heroId)
  const tokenName = (token: MarkerDraft) => {
    const entity = linked(token)
    return entity && 'archived' in entity ? heroLabel(entity, heroes) : entity?.name ?? token.name
  }
  const clearOverlay = () => { setOrigin(undefined); setEnd(undefined) }
  const changeTool = (next: MapTool) => {
    cancelPlacement(); setTool(next); setAreaSteps(0); setLineWidth(0); setLineHeight(0); clearOverlay()
  }
  useEffect(() => {
    if (!viewport.current) return
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry.contentRect.width))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!placement) return
    setTool('move')
    clearOverlay()
    grid.current?.focus({ preventScroll: true })
  }, [placement])
  useEffect(() => { clearOverlay(); setCursor({ x: 0, y: 0 }) }, [encounter.columns, encounter.rows])
  useEffect(() => { setTool('move'); clearOverlay(); setCursor({ x: 0, y: 0 }) }, [hex])
  const cellAt = (event: { clientX: number; clientY: number }) => {
    const bounds = grid.current!.getBoundingClientRect()
    return gmCellAt({ x: (event.clientX - bounds.left) * size.width / bounds.width,
      y: (event.clientY - bounds.top) * size.height / bounds.height }, hex)
  }
  const move = (id: number, x: number, y: number) => {
    const token = encounter.tokens.find((item) => item.id === id)
    if (!token || !canPlaceToken(encounter, x, y) || !canPlaceToken(encounter, x + (token.width ?? 1) - 1, y + (token.height ?? 1) - 1)) {
      setMessage(t('Escolha uma célula dentro do mapa.', 'Choose a cell on the map.'))
      return
    }
    edit((current) => moveGmToken(current, id, x, y), true, t('Movimento no mapa', 'Map move'))
    setMessage('')
  }
  const dragMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    current.moved ||= Math.hypot(event.clientX - current.startX, event.clientY - current.startY) >= 5
    if (!current.moved) return
    const { x, y } = cellAt(event)
    setPreview(canPlaceToken(encounter, x, y) ? { id: current.id, x, y } : undefined)
  }
  const endDrag = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    drag.current = undefined
    setPreview(undefined)
    if (cancelled || !current.moved) return
    suppressClick.current = true
    onSelect(current.id)
    const { x, y } = cellAt(event)
    move(current.id, x, y)
  }
  const availableEnemies = encounter.enemies.filter(({ id }) =>
    !encounter.tokens.some((token) => token.enemyId === id && token.id !== editor?.token))
  const editDraft = (patch: Partial<MarkerDraft>) => setEditor((current) => current && ({ ...current, draft: { ...current.draft, ...patch } }))

  const saveMarker = (event: FormEvent) => {
    event.preventDefault()
    if (!editor) return
    const draft = { ...editor.draft, name: editor.draft.name.trim() }
    if (!draft.name && !draft.enemyId && !draft.heroId) return
    const id = editor.token ?? nextGmId(encounter.tokens)
    const position = encounter.tokens.find((token) => token.id === editor.token) ?? firstOpenSquare(encounter)
    if (!canPlaceToken(encounter, position.x + (draft.width ?? 1) - 1, position.y + (draft.height ?? 1) - 1)) {
      setMessage(t('O marcador precisa caber na grade.', 'The marker must fit inside the grid.')); return
    }
    if (draft.heroId !== undefined) onHeroAppearance(draft.heroId, draft)
    else if (editor.token) {
      edit((current) => ({ ...current,
        enemies: draft.enemyId === undefined ? current.enemies : current.enemies.map((enemy) => enemy.id === draft.enemyId ? { ...enemy, color: draft.color, symbol: draft.symbol } : enemy),
        tokens: current.tokens.map((token) => token.id === id ? { ...token, ...draft } : token) }), true, t('Edição de marcador', 'Marker edit'))
    } else {
      if (encounter.tokens.length >= gmLimits.tokens) return
      edit((current) => ({ ...current, tokens: [...current.tokens, { id, ...position, ...draft }] }), true)
    }
    onSelect(id)
    setMessage('')
    setEditor(undefined)
  }
  const resize = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const columns = Number(form.get('columns'))
    const rows = Number(form.get('rows'))
    const hexKm = gridMode === 'hex' ? Number(form.get('hexKm')) : settings.hexKm
    if (encounter.tokens.some(({ x, y, width, height }) => x + (width ?? 1) > columns || y + (height ?? 1) > rows)) {
      setMessage(t('Mova os marcadores para dentro da nova grade.', 'Move the markers inside the new grid first.'))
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
  const selectSquare = (point: Square) => {
    if (!canPlaceToken(encounter, point.x, point.y)) return
    if (tool === 'move') {
      if (placement) onPlace(point.x, point.y)
      else if (active) move(active.id, point.x, point.y)
      return
    }
    if (tool === 'pan') return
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
  const delivery = hex || tool === 'pan' || tool === 'move' || tool === 'ruler' ? undefined : deliveryIncrement[tool]
  const area = delivery ? (delivery.base + areaSteps * delivery.step) / (tool === 'cube' ? 1 : feetPerSquare) : 1
  const baseCell = Math.max(28, availableWidth / size.width)
  const cellSize = baseCell * zoom
  const zoomBy = (delta: number) => setZoom((value) => Math.min(2.5, Math.max(.2, Math.round((value + delta) * 100) / 100)))
  const center = () => {
    const target = viewport.current
    const maxHeight = target ? Number.parseFloat(getComputedStyle(target).maxHeight) : Infinity
    const fit = Math.min(availableWidth / size.width, (maxHeight - 2) / size.height)
    setZoom(Math.min(1, fit / baseCell))
    requestAnimationFrame(() => target?.scrollTo(0, 0))
  }

  return <><section className="gm-panel gm-map-panel" data-expanded={expanded} aria-labelledby="gm-map-heading"
    onKeyDown={(event) => {
      if (event.key !== 'Escape') return
      if (placement) cancelPlacement()
      else if (preview) { drag.current = undefined; setPreview(undefined) }
      else if (origin) clearOverlay()
      else setExpanded(false)
    }}>
    <div className="gm-panel-heading"><h2 id="gm-map-heading"><Grid2X2 size={20} aria-hidden="true" />{t('Mapa', 'Map')}</h2>
      <div className="gm-map-actions">
        <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setUnderlayOpen(true)}>{t('Imagem de fundo', 'Map background')}</button>
        <button type="button" className="text-button" aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? t('Recolher mapa', 'Collapse map') : t('Ampliar mapa', 'Expand map')}</button>
      </div>
    </div>
    <div className="gm-map-tools" role="group" aria-label={t('Ferramentas do mapa', 'Map tools')}>
      {tools.map((item) => {
        const Icon = toolIcons[item]
        return <HelperText key={item} text={label[item]}><button className="gm-button" type="button" aria-label={label[item]}
          aria-pressed={!placement && tool === item} onClick={() => changeTool(item)}><Icon size={16} aria-hidden="true" /></button></HelperText>
      })}
      <HelperText text={t('Adicionar marcador', 'Add marker')}><button type="button" className="gm-button" aria-label={t('Marcador', 'Marker')}
        disabled={encounter.tokens.length >= gmLimits.tokens} onClick={() => {
          setMessage(''); setEditor({ draft: { name: '', kind: 'object', symbol: 'box', color: 'amber', width: 1, height: 1 } })
        }}><Plus size={16} aria-hidden="true" /></button></HelperText>
      <HelperText text={t('Configurar grade', 'Configure grid')}><button type="button" className="gm-button" aria-label={t('Grade', 'Grid')}
        onClick={() => { setMessage(''); setGridMode(settings.mode); setResizing(true) }}><Grid2X2 size={16} aria-hidden="true" /></button></HelperText>
      {(origin || placement) && <HelperText text={placement ? t('Cancelar posicionamento', 'Cancel placement') : t('Limpar marcação', 'Clear overlay')}>
        <button type="button" className="gm-button" aria-label={placement ? t('Cancelar posicionamento', 'Cancel placement') : t('Limpar marcação', 'Clear overlay')}
          onClick={() => { cancelPlacement(); clearOverlay() }}><X size={16} aria-hidden="true" /></button></HelperText>}
    </div>
    {delivery && <div className="gm-area-controls">
      <label className="field">{t('Aumentos de alcance ou área', 'Range or area increments')}
        <input type="number" min="0" max="30" value={areaSteps} onChange={(event) => setAreaSteps(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} />
      </label>
      {tool === 'line' && <>
        <label className="field">{t('Aumentos de largura', 'Width increments')}<input type="number" min="0" max="30" value={lineWidth}
          onChange={(event) => setLineWidth(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} /></label>
        <label className="field">{t('Aumentos de altura', 'Height increments')}<input type="number" min="0" max="30" value={lineHeight}
          onChange={(event) => setLineHeight(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} /></label>
        <output>{t('Altura', 'Height')} {formatGridDistance(10 + 5 * lineHeight, english)}</output>
      </>}
    </div>}
    <p className="gm-map-help" id="gm-map-help">{placement ? hex ? t(`Escolha o hex de ${placement}.`, `Choose a hex for ${placement}.`) : t(`Escolha o quadrado de ${placement}.`, `Choose a square for ${placement}.`)
      : tool === 'move' ? t('Arraste ou selecione e marque o destino. Use as setas para mover pelo teclado.',
        'Drag or select and mark a destination. Use the arrow keys to move with a keyboard.')
      : tool === 'pan' ? t('Arraste para deslocar a vista.', 'Drag to pan the view.')
      : tool === 'ruler' ? hex ? t('Marque dois hexes para medir a distância em quilômetros.', 'Choose two hexes to measure the distance in kilometers.') : t('Marque dois quadrados. A régua conta um quadrado por passo diagonal.',
      'Mark two squares. The ruler counts one square per diagonal step.') : tool === 'cone' || tool === 'line'
      ? t('Marque a origem e a direção da área.', 'Mark the origin and direction of the area.')
      : t('Marque o quadrado da área.', 'Mark the square for the area.')}</p>
    <div className="gm-map-scroll" ref={viewport} data-pan={tool === 'pan'} role="region"
      aria-label={hex ? t('Grade de Jornada', 'Travel grid') : t('Grade de combate', 'Combat grid')} tabIndex={0}
      onPointerDown={(event) => {
        if (tool !== 'pan' || !event.isPrimary || event.button !== 0) return
        const target = event.currentTarget
        target.setPointerCapture(event.pointerId)
        pan.current = { x: event.clientX, y: event.clientY, left: target.scrollLeft, top: target.scrollTop }
      }} onPointerMove={(event) => {
        if (pan.current) event.currentTarget.scrollTo(pan.current.left + pan.current.x - event.clientX, pan.current.top + pan.current.y - event.clientY)
      }} onLostPointerCapture={() => { pan.current = undefined }}>
      <div className="gm-grid" ref={grid} data-grid={settings.mode} data-dense={cellSize < 27} data-has-underlay={!!encounter.underlay}
        style={{ '--gm-cell': `${cellSize}px`, width: cells(size.width), height: cells(size.height) } as React.CSSProperties}
        tabIndex={tool === 'move' && !placement ? undefined : 0} aria-label={t('Posicionar ferramenta na grade', 'Position tool on grid')}
        onKeyDown={(event) => {
          if (tool === 'move' && !placement || event.target !== event.currentTarget) return
          const direction = arrows[event.key]
          if (direction) {
            event.preventDefault()
            const point = { x: cursor.x + direction[0], y: cursor.y + direction[1] }
            if (canPlaceToken(encounter, point.x, point.y)) setCursor(point)
          } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectSquare(cursor) }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) selectSquare(cellAt(event))
        }}>
        {encounter.underlay && <GmMapUnderlayImage image={encounter.underlay} />}
        {hex && <GmHexLines columns={encounter.columns} rows={encounter.rows} />}
        {(tool !== 'move' || placement) && <span className="gm-grid-cursor" aria-hidden="true" style={{
          left: cells(centerOf(cursor).x - .5), top: cells(centerOf(cursor).y - (hex ? hexRadius : .5)),
          height: cells(hex ? 2 * hexRadius : 1),
        }} />}
        {startPoint && <span className="gm-overlay-origin" aria-hidden="true" style={{ left: cells(startPoint.x), top: cells(startPoint.y) }} />}
        {startPoint && endPoint && tool === 'ruler' && <span className="gm-ruler-line" aria-hidden="true" style={{
          left: cells(startPoint.x), top: cells(startPoint.y), width: cells(Math.hypot(dx, dy)), transform: `rotate(${angle}rad)`,
        }} />}
        {origin && end && (tool === 'cone' || tool === 'line') && <span className={`gm-shape gm-shape-${tool}`} aria-hidden="true" style={{
          left: cells(origin.x + .5), top: cells(origin.y + .5), width: cells(area), height: cells(tool === 'cone' ? area : 1 + lineWidth),
          transform: `translateY(-50%) rotate(${angle}rad) translateX(${cells(.5 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))))})`,
        }} />}
        {origin && (tool === 'aura' || tool === 'sphere' || tool === 'cube' || tool === 'glyph') && <span className={`gm-shape gm-shape-${tool}`} aria-hidden="true" style={{
          left: cells(origin.x + .5), top: cells(origin.y + .5), width: cells(tool === 'cube' || tool === 'glyph' ? area : 2 * area),
          height: cells(tool === 'cube' || tool === 'glyph' ? area : 2 * area),
        }} />}
        {encounter.tokens.map((token) => {
          const entry = linked(token)
          const symbol = entry?.symbol ?? token.symbol
          const Icon = icons[symbol]
          const point = preview?.id === token.id ? preview : token
          const center = centerOf(point)
          const width = token.width ?? 1
          const markerWidth = hex && width === 1 ? .84 : width
          const markerHeight = (token.height ?? 1) * (hex ? hexRowStep : 1)
          const label = tokenName(token)
          const stack = encounter.tokens.filter(({ x, y }) => x === token.x && y === token.y)
          return <button type="button" key={token.id} className="gm-marker" data-token={token.id}
            data-x={token.x} data-y={token.y} data-color={entry?.color ?? token.color} data-kind={token.heroId ? 'hero' : (token.enemyId ? encounter.enemies.find(({ id }) => id === token.enemyId)?.kind ?? 'enemy' : token.kind)}
            data-scenery={symbol === 'wall' || symbol === 'door' ? symbol : undefined} aria-pressed={selected === token.id}
            aria-label={`${label} · ${token.x + 1}, ${token.y + 1}`} aria-describedby="gm-map-help"
            style={{ left: cells(center.x - (hex && markerWidth < 1 ? markerWidth / 2 : .5)), top: cells(center.y - (hex ? hexRowStep / 2 : .5)),
              '--gm-marker-size-x': cells(markerWidth), '--gm-marker-size-y': cells(markerHeight) } as React.CSSProperties}
            onPointerDown={(event) => {
              if (tool !== 'move' || placement || !event.isPrimary || event.button !== 0) return
              suppressClick.current = false
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { pointer: event.pointerId, id: token.id, startX: event.clientX, startY: event.clientY, moved: false }
            }} onPointerMove={dragMove} onPointerUp={(event) => endDrag(event)} onPointerCancel={(event) => endDrag(event, true)}
            onClick={(event) => {
              event.stopPropagation()
              if (suppressClick.current && event.detail > 0) { suppressClick.current = false; return }
              if (tool === 'move' && !placement) onSelect(token.id)
              else selectSquare(token)
            }}
            onKeyDown={(event) => {
              const direction = arrows[event.key]
              if (tool !== 'move' || !direction) return
              event.preventDefault()
              onSelect(token.id)
              move(token.id, token.x + direction[0], token.y + direction[1])
              const button = event.currentTarget
              requestAnimationFrame(() => button.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
            }}>
              {Icon ? <Icon size={17} aria-hidden="true" /> : <b aria-hidden="true">{initials(entry?.name ?? label)}</b>}
              {Icon && <span>{label}</span>}{stack.length > 1 && <small className="gm-stack" aria-hidden="true">{stack.length}</small>}
            </button>
        })}
      </div>
    </div>
    <div className="gm-map-footer">
      <span>{hex ? t(`Jornada · ${distance(settings.hexKm)} por hex`, `Travel · ${distance(settings.hexKm)} per hex`) : english ? '5 ft / square' : '2 m / quadrado'}</span>
      {tool === 'ruler' && origin && end && <output aria-label={t('Distância medida', 'Measured distance')}>
        {hex ? `${distance(length * settings.hexKm)} · ${length} ${length === 1 ? 'hex' : 'hexes'}` : formatGridDistance(length * feetPerSquare, english)}</output>}
      <HelperText text={t('Ajustar e centralizar mapa', 'Fit and center map')}><button className="gm-button" type="button" aria-label={t('Ajustar e centralizar mapa', 'Fit and center map')} onClick={center}><Focus size={16} aria-hidden="true" /></button></HelperText>
      <button className="gm-button" type="button" aria-label={t('Diminuir zoom', 'Zoom out')} disabled={zoom <= .2} onClick={() => zoomBy(-.25)}><Minus size={15} aria-hidden="true" /></button>
      <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
      <button className="gm-button" type="button" aria-label={t('Aumentar zoom', 'Zoom in')} disabled={zoom >= 2.5} onClick={() => zoomBy(.25)}><Plus size={15} aria-hidden="true" /></button>
    </div>
    {active && <div className="gm-marker-tools">
      {activeStack.length > 1 && <label className="field">{t('Marcadores no quadrado', 'Markers on this square')}
        <select value={active.id} onChange={(event) => onSelect(Number(event.currentTarget.value))}>
          {activeStack.map((token) => <option key={token.id} value={token.id}>{tokenName(token)}</option>)}
        </select>
      </label>}
      <strong>{tokenName(active)}</strong>
      <span className="quiet">{active.x + 1}, {active.y + 1}</span>
      {onInspect && <button className="text-button" type="button" onClick={() => { setExpanded(false); onInspect() }}>{t('Ver cartão', 'Show card')}</button>}
      <button className="icon-action" type="button" aria-label={t('Editar marcador', 'Edit marker')} onClick={() => {
        setMessage(''); const entity = linked(active)
        setEditor({ token: active.id, draft: { ...active, color: entity?.color ?? active.color, symbol: entity?.symbol ?? active.symbol } })
      }}>
        <PencilLine size={17} aria-hidden="true" />
      </button>
      <button className="icon-action" type="button" aria-label={t('Retirar marcador', 'Remove marker')} onClick={() => {
        edit((current) => ({ ...current, tokens: current.tokens.filter(({ id }) => id !== active.id) }), true)
        onSelect(undefined)
      }}><Trash2 size={17} aria-hidden="true" /></button>
    </div>}
    {message && !resizing && <p className="warning" role="status">{message}</p>}
    {editor && <PlayDialog title={editor.token ? t('Editar marcador', 'Edit marker') : t('Novo marcador', 'New marker')} open onClose={() => setEditor(undefined)}
      footer={<button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={saveMarker}>
        {availableEnemies.length > 0 && !editor.token && <label className="field">{t('Vincular a uma criatura', 'Link to a creature')}
          <select value={editor.draft.enemyId ?? ''} onChange={(event) => {
            const enemyId = Number(event.currentTarget.value) || undefined
            editDraft(enemyId ? { enemyId, kind: 'enemy' } : { enemyId })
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
        </div>
        {editor.draft.kind === 'object' && <div className="gm-fields">
          {(['width', 'height'] as const).map((dimension) => <label className="field" key={dimension}>{dimension === 'width' ? t('Largura em células', 'Width in cells') : t('Altura em células', 'Height in cells')}
            <input type="number" min="1" max={gmLimits.maxGrid} required value={editor.draft[dimension] ?? 1}
              onChange={(event) => editDraft({ [dimension]: Number(event.currentTarget.value) || 1 })} /></label>)}
        </div>}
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
    {underlayOpen && <GmMapUnderlayDialog encounter={encounter} close={() => setUnderlayOpen(false)} save={saveUnderlay} />}
  </>
}
