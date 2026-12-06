import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { Focus, PanelLeft, PanelRight, RotateCcw } from 'lucide-react'
import { useT } from './language'
import './gm-desk.css'

type Side = 'participants' | 'sidebar'
type DeskPreferences = {
  participants: number
  sidebar: number
  participantsOpen: boolean
  sidebarOpen: boolean
  mapFocus: boolean
}

const storageKey = 'vagabond-gm-desk-layout'
const minimumWidth = 216
const maximumWidth = 448
const defaults: DeskPreferences = {
  participants: 264, sidebar: 320, participantsOpen: true, sidebarOpen: true, mapFocus: false,
}

function clampWidth(width: number, max = maximumWidth) {
  return Math.max(minimumWidth, Math.min(max, Math.round(width)))
}

function readDeskPreferences(): DeskPreferences {
  try {
    const saved: Partial<DeskPreferences> | null = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!saved) return defaults
    return {
      participants: Number.isFinite(saved.participants) ? clampWidth(saved.participants!) : defaults.participants,
      sidebar: Number.isFinite(saved.sidebar) ? clampWidth(saved.sidebar!) : defaults.sidebar,
      participantsOpen: saved.participantsOpen !== false,
      sidebarOpen: saved.sidebarOpen !== false,
      mapFocus: saved.mapFocus === true,
    }
  } catch {
    return defaults
  }
}

const panelIds = { participants: 'gm-desk-participants', sidebar: 'gm-desk-sidebar' } as const
const openKey = { participants: 'participantsOpen', sidebar: 'sidebarOpen' } as const

export function GmDeskBoard({ participants, map, sidebar, inspectOpen }: {
  participants: ReactNode; map: ReactNode; sidebar: ReactNode; inspectOpen?: boolean
}) {
  const t = useT()
  const [preferences, setPreferences] = useState(readDeskPreferences)
  const [availableWidth, setAvailableWidth] = useState<number>()
  const [previewWidth, setPreviewWidth] = useState<{ side: Side; width: number }>()
  const columns = useRef<HTMLDivElement>(null)
  const drag = useRef<{ side: Side; pointer: number; x: number; width: number } | undefined>(undefined)
  const maximum = availableWidth === undefined ? maximumWidth
    : Math.max(minimumWidth, Math.min(maximumWidth, Math.floor(availableWidth * .32)))
  const labels = { participants: t('Participantes', 'Participants'), sidebar: t('Sessão e consulta', 'Session and reference') }
  const openParticipants = preferences.participantsOpen && !preferences.mapFocus
  const openSidebar = preferences.sidebarOpen && !preferences.mapFocus
  const lastInspection = useRef(inspectOpen)

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)) } catch { /* Panel controls still work in this tab. */ }
  }, [preferences])

  useLayoutEffect(() => {
    const element = columns.current
    if (!element) return
    const measure = () => { if (element.clientWidth) setAvailableWidth(element.clientWidth) }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (inspectOpen && !lastInspection.current) {
      setPreferences((current) => !current.sidebarOpen && !current.mapFocus
        ? { ...current, sidebarOpen: true } : current)
    }
    lastInspection.current = inspectOpen
  }, [inspectOpen])

  const width = (side: Side) => clampWidth(previewWidth?.side === side ? previewWidth.width : preferences[side], maximum)
  const toggle = (side: Side) => setPreferences((current) => ({
    ...current,
    [openKey[side]]: current.mapFocus || !current[openKey[side]],
    mapFocus: false,
  }))
  const resizeByKey = (event: KeyboardEvent, side: Side) => {
    const direction = side === 'participants' ? 1 : -1
    const resize = event.shiftKey ? 40 : 12
    const values: Record<string, number> = {
      ArrowLeft: width(side) - direction * resize, ArrowRight: width(side) + direction * resize,
      Home: minimumWidth, End: maximum,
    }
    if (!(event.key in values)) return
    event.preventDefault()
    setPreferences((current) => ({ ...current, [side]: clampWidth(values[event.key], maximum) }))
  }
  const startResize = (event: PointerEvent<HTMLDivElement>, side: Side) => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { side, pointer: event.pointerId, x: event.clientX, width: width(side) }
  }
  const dragWidth = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (current?.pointer !== event.pointerId) return
    const delta = event.clientX - current.x
    return { side: current.side, width: clampWidth(current.width + (current.side === 'participants' ? delta : -delta), maximum) }
  }
  const finishResize = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const next = dragWidth(event)
    if (!next) return
    drag.current = undefined
    setPreviewWidth(undefined)
    if (commit) setPreferences((current) => ({ ...current, [next.side]: next.width }))
  }
  const handle = (side: Side, open: boolean) => <div className="gm-desk-divider" data-side={side} role="separator" hidden={!open}
    aria-label={side === 'participants' ? t('Largura dos participantes', 'Participants width') : t('Largura da sessão', 'Session panel width')}
    aria-controls={panelIds[side]} aria-orientation="vertical" aria-valuemin={minimumWidth} aria-valuemax={maximum}
    aria-valuenow={width(side)} aria-valuetext={t(`${width(side)} pixels de largura`, `${width(side)} pixels wide`)} tabIndex={0}
    onKeyDown={(event) => resizeByKey(event, side)} onPointerDown={(event) => startResize(event, side)}
    onPointerMove={(event) => { const next = dragWidth(event); if (next) setPreviewWidth(next) }}
    onPointerUp={(event) => finishResize(event, true)} onPointerCancel={(event) => finishResize(event, false)}
    onLostPointerCapture={(event) => finishResize(event, false)} />

  return <div className="gm-desk">
    <div className="gm-desk-controls" role="group" aria-label={t('Layout da mesa', 'Table layout')}>
      <button className="gm-button" type="button" aria-controls={panelIds.participants} aria-expanded={openParticipants}
        onClick={() => toggle('participants')}><PanelLeft size={16} aria-hidden="true" />{labels.participants}</button>
      <button className="gm-button" type="button" aria-controls={panelIds.sidebar} aria-expanded={openSidebar}
        onClick={() => toggle('sidebar')}><PanelRight size={16} aria-hidden="true" />{labels.sidebar}</button>
      <button className="gm-button" type="button" aria-pressed={preferences.mapFocus}
        onClick={() => setPreferences((current) => ({ ...current, mapFocus: !current.mapFocus }))}>
        <Focus size={16} aria-hidden="true" />{t('Focar mapa', 'Focus map')}</button>
      <button className="gm-button gm-desk-reset" type="button" aria-label={t('Restaurar layout', 'Reset layout')}
        title={t('Restaurar layout', 'Reset layout')} onClick={() => setPreferences(defaults)}><RotateCcw size={16} aria-hidden="true" /></button>
    </div>
    <div className="gm-board gm-desk-columns" ref={columns}
      data-participants-open={openParticipants} data-sidebar-open={openSidebar}
      style={{ '--gm-desk-left': `${width('participants')}px`, '--gm-desk-right': `${width('sidebar')}px` } as CSSProperties}>
      <div className="gm-desk-participants" id={panelIds.participants} hidden={!openParticipants}>{participants}</div>
      {handle('participants', openParticipants)}
      <div className="gm-desk-stage">{map}</div>
      {handle('sidebar', openSidebar)}
      <div className="gm-desk-sidebar" id={panelIds.sidebar} hidden={!openSidebar}>{sidebar}</div>
    </div>
  </div>
}
