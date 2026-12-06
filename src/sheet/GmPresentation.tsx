import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Focus, Maximize, Minus, MonitorUp, Plus, Settings2 } from 'lucide-react'
import { statusRules } from '../catalog/status'
import { gmCellCenter, gmGridSize, hexRowStep } from '../domain/gm-grid'
import {
  createGmPresentationId, gmPresentationChannel, gmPresentationHash, gmPresentationSettingsKey, initialGmPresentationSettings,
  isPresentationMessage, isPresentationRequest, presentationUpdate, projectGmScene, restoreGmPresentationSettings, sameGmScene,
} from '../domain/gm-presentation'
import type { GmPresentationCamera, GmPresentationSettings, GmPresentationSource, GmPublicScene,
  PresentationFrame, PresentationMessage, PresentationRequest } from '../domain/gm-presentation'
import { gmMapCells as mapCells } from './gm-map-geometry'
import { GmMapArea } from './GmMapArea'
import { GmHexLines } from './GmHexLines'
import { markerIcons, initials } from './gm-marker-icons'
import { translate, useLanguage, useT } from './language'
import './gm-presentation.css'

const requestEveryMs = 3_000
const staleAfterMs = 10_000

function getSettings() {
  try { return restoreGmPresentationSettings(localStorage.getItem(gmPresentationSettingsKey)) }
  catch { return initialGmPresentationSettings }
}

export function useGmPresentation({ encounter, heroes, clocks }: Omit<GmPresentationSource, 'camera'>) {
  const language = useLanguage()
  const [id] = useState(createGmPresentationId)
  const [settings, setSettings] = useState(getSettings)
  const [open, setOpen] = useState(false)
  const [canFollow, setCanFollow] = useState(false)
  const [issue, setIssue] = useState<'popup' | 'channel' | 'preferences'>()
  const channel = useRef<BroadcastChannel>(undefined)
  const viewer = useRef<Window>(undefined)
  const latest = useRef<PresentationFrame>(undefined)
  const revision = useRef(0)
  const camera = useRef<GmPresentationCamera>(undefined)
  const scene = useMemo(() => open ? projectGmScene({ encounter, heroes, clocks }, settings, language) : undefined,
    [encounter, heroes, clocks, language, open, settings])
  const publish = useCallback((scene: GmPublicScene, cameraOnly = false) => {
    const previous = latest.current
    if (!channel.current || (previous && !cameraOnly && sameGmScene(previous.scene, scene))) return
    const next = { type: 'scene', revision: ++revision.current, scene } satisfies PresentationFrame
    latest.current = next
    channel.current.postMessage(presentationUpdate(previous, next))
  }, [])
  const reportCamera = useCallback((next: GmPresentationCamera) => {
    const before = camera.current
    if (before?.zoom === next.zoom && before.centerX === next.centerX && before.centerY === next.centerY) return
    camera.current = next
    if (!before) setCanFollow(true)
    const published = latest.current?.scene
    // Camera motion reuses the already sanitized scene and bypasses the rest of the desk.
    if (published?.camera) publish({ ...published, camera: next }, true)
  }, [publish])

  useEffect(() => {
    if (!open) return
    let active: BroadcastChannel
    try { active = new BroadcastChannel(gmPresentationChannel(id)) }
    catch { setIssue('channel'); return }
    channel.current = active
    active.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!isPresentationRequest(data) || !latest.current) return
      const { revision } = latest.current
      active.postMessage(data.revision === revision ? { type: 'alive', revision } satisfies PresentationMessage : latest.current)
    }
    const timer = window.setInterval(() => {
      if (viewer.current?.closed) { viewer.current = undefined; setOpen(false) }
    }, requestEveryMs)
    return () => {
      window.clearInterval(timer)
      active.postMessage({ type: 'closed', revision: revision.current } satisfies PresentationMessage)
      active.close()
      channel.current = undefined
      latest.current = undefined
    }
  }, [open, id])

  useEffect(() => {
    if (scene) publish(canFollow && settings.followCamera ? { ...scene, camera: camera.current } : scene)
  }, [scene, canFollow, settings.followCamera, publish])

  const present = () => {
    if (typeof BroadcastChannel !== 'function') { setIssue('channel'); return }
    if (viewer.current && !viewer.current.closed) { viewer.current.focus(); return }
    const address = new URL(window.location.href)
    address.hash = gmPresentationHash(id)
    const next = window.open(address.href, `vagabond-player-view-${id}`)
    if (!next) { setIssue('popup'); return }
    next.opener = null
    viewer.current = next
    setIssue(undefined)
    setOpen(true)
  }

  const change = (key: keyof GmPresentationSettings, checked: boolean) => {
    const next = { ...settings, [key]: checked }
    setSettings(next)
    try {
      localStorage.setItem(gmPresentationSettingsKey, JSON.stringify(next))
      setIssue((previous) => previous === 'preferences' ? undefined : previous)
    } catch { setIssue('preferences') }
  }
  return { present, settings, change, issue, canFollow, reportCamera }
}

export function GmPresentationControls({ presentation }: { presentation: ReturnType<typeof useGmPresentation> }) {
  const t = useT()
  const fields: { key: keyof GmPresentationSettings; label: string }[] = [
    { key: 'background', label: t('Imagem de fundo', 'Map background') },
    { key: 'grid', label: t('Grade', 'Grid') },
    { key: 'names', label: t('Nomes públicos', 'Public names') },
    { key: 'conditions', label: t('Estados autorizados', 'Revealed conditions') },
    { key: 'heroHealth', label: t('PV dos protagonistas', 'Hero hit points') },
    { key: 'healthBars', label: t('Barras de vida autorizadas', 'Revealed health bars') },
    { key: 'overlays', label: t('Áreas de magia públicas', 'Public spell areas') },
    ...(presentation.canFollow ? [{ key: 'followCamera' as const, label: t('Acompanhar a câmera do mestre', 'Follow the GM camera') }] : []),
  ]
  const issues = {
    popup: t('Permita a abertura de janelas para exibir o mapa.', 'Allow pop-ups to open the player map.'),
    channel: t('Este navegador não conseguiu conectar a janela de apresentação.', 'This browser could not connect to the player display.'),
    preferences: t('O navegador não conseguiu salvar as preferências de apresentação.', 'The browser could not save presentation preferences.'),
  }
  const openLabel = t('Exibir aos jogadores', 'Show to players')
  const settingsLabel = t('Apresentação', 'Presentation')
  return <div className="gm-presentation-admin">
    <button className="gm-button" type="button" aria-label={openLabel} onClick={presentation.present}>
      <MonitorUp size={16} aria-hidden="true" /><span className="gm-presentation-label">{openLabel}</span>
      <span className="gm-presentation-short-label">{t('Exibir', 'Show')}</span>
    </button>
    <details className="gm-presentation-settings">
      <summary className="gm-button" aria-label={settingsLabel}><Settings2 size={16} aria-hidden="true" />
        <span className="gm-presentation-label">{settingsLabel}</span></summary>
      <div className="gm-presentation-settings-body">
        {fields.map(({ key, label }) => <label key={key}><input type="checkbox" checked={presentation.settings[key]}
          onChange={(event) => presentation.change(key, event.currentTarget.checked)} />{label}</label>)}
      </div>
    </details>
    {presentation.issue && <p className="warning" role="status">{issues[presentation.issue]}</p>}
  </div>
}

function usePublicScene(id: string) {
  const [scene, setScene] = useState<GmPublicScene>()
  const [live, setLive] = useState(false)
  useEffect(() => {
    let channel: BroadcastChannel
    try { channel = new BroadcastChannel(gmPresentationChannel(id)) }
    catch { return }
    let seen = -1
    let heartbeat = 0
    let displayed: GmPublicScene | undefined
    setScene(undefined)
    setLive(false)
    const ask = () => channel.postMessage({ type: 'request', revision: seen } satisfies PresentationRequest)
    channel.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!isPresentationMessage(data) || data.revision < seen) return
      if (data.type === 'closed') { setLive(false); return }
      if (data.type === 'scene' && data.revision > seen) {
        if (data.baseRevision !== undefined && data.baseRevision !== seen) { ask(); return }
        displayed = data.baseRevision === undefined ? data.scene : { ...data.scene, background: displayed?.background }
        seen = data.revision
        setScene(displayed)
      }
      if (seen === -1) return
      heartbeat = Date.now()
      setLive(true)
    }
    ask()
    const timer = window.setInterval(() => {
      if (heartbeat && Date.now() - heartbeat > staleAfterMs) setLive(false)
      ask()
    }, requestEveryMs)
    return () => { window.clearInterval(timer); channel.close() }
  }, [id])
  return { scene, live }
}

function PublicMap({ scene, zoom, centerRequest }: { scene: GmPublicScene; zoom: number; centerRequest: number }) {
  const t = translate(scene.language)
  const viewport = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLElement>(null)
  const pan = useRef<{ pointer: number; x: number; y: number; left: number; top: number }>(undefined)
  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 })
  const { columns, rows, visible, hex, color, opacity } = scene.grid
  const size = gmGridSize(columns, rows, hex)
  const followed = scene.camera
  const multiplier = followed?.zoom ?? zoom
  const fit = Math.max(4, Math.min((viewportSize.width - 44) / size.width, (viewportSize.height - 70) / size.height))
  const cell = fit * multiplier
  useEffect(() => {
    if (!viewport.current) return
    const observer = new ResizeObserver(([entry]) => setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  const centerX = followed?.centerX ?? .5
  const centerY = followed?.centerY ?? .5
  useEffect(() => {
    const surface = viewport.current
    const board = map.current
    if (surface && board) surface.scrollTo(board.offsetLeft + board.offsetWidth * centerX - surface.clientWidth / 2,
      board.offsetTop + board.offsetHeight * centerY - surface.clientHeight / 2)
  }, [cell, columns, rows, centerX, centerY, centerRequest])
  return <div className="gm-public-viewport" ref={viewport} tabIndex={0} aria-label={t('Mapa dos jogadores', 'Player map')}
    data-follow={Boolean(followed)} onPointerDown={(event) => {
      if (followed || !event.isPrimary || event.button !== 0) return
      const target = event.currentTarget
      if (target.scrollWidth === target.clientWidth && target.scrollHeight === target.clientHeight) return
      target.setPointerCapture(event.pointerId)
      pan.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, left: target.scrollLeft, top: target.scrollTop }
    }} onPointerMove={(event) => {
      if (pan.current?.pointer !== event.pointerId) return
      event.currentTarget.scrollTo(pan.current.left + pan.current.x - event.clientX, pan.current.top + pan.current.y - event.clientY)
    }} onLostPointerCapture={() => { pan.current = undefined }}>
    <div className="gm-public-stage">
      <section ref={map} className="gm-public-map" style={{ '--gm-cell': `${cell}px`, width: mapCells(size.width), height: mapCells(size.height) } as CSSProperties}>
        {scene.background && <img className="gm-public-underlay" src={scene.background.src} alt="" draggable={false} style={{
          left: mapCells(scene.background.x), top: mapCells(scene.background.y), width: mapCells(scene.background.width * scene.background.scale / 100),
          height: mapCells(scene.background.height * scene.background.scale / 100),
        }} />}
        {visible && <div className="gm-public-grid" data-hex={hex} style={{ color, opacity }} aria-hidden="true">
          {hex && <GmHexLines columns={columns} rows={rows} />}
        </div>}
        {scene.overlays.map((overlay) => <GmMapArea key={overlay.id} area={overlay}
          variant="public" color={overlay.color} opacity={overlay.opacity} />)}
        {scene.tokens.map(({ id, x, y, width = 1, height = 1, kind, color: tokenColor, symbol, shape, label, name, conditions, health }) => {
          const tokenName = name || t(`Marcador ${id}`, `Marker ${id}`)
          const Icon = markerIcons[symbol]
          const point = gmCellCenter({ x, y }, hex)
          const markerWidth = hex && width === 1 ? .84 : width
          const markerHeight = height * (hex ? hexRowStep : 1)
          const conditionNames = conditions?.map((condition) => statusRules[condition][scene.language].name) ?? []
          const hitPoints = health?.points && t(`${health.points.current}/${health.points.max} PV`, `${health.points.current}/${health.points.max} HP`)
          const healthBar = health?.fraction === undefined ? undefined : t(`Vida ${Math.round(health.fraction * 100)}%`,
            `Health ${Math.round(health.fraction * 100)}%`)
          return <div key={id} role="img" aria-label={[tokenName, ...conditionNames, hitPoints ?? healthBar].filter(Boolean).join(' · ')}
            className="gm-public-marker" data-color={tokenColor} data-kind={kind} data-shape={shape} data-start={x === 0 || undefined}
            data-end={x + width >= columns || undefined} data-bottom={y + height >= rows || undefined}
            style={{ left: mapCells(point.x - (hex && markerWidth < 1 ? markerWidth / 2 : .5)),
              top: mapCells(point.y - (hex ? hexRowStep / 2 : .5)), width: mapCells(markerWidth), height: mapCells(markerHeight) }}>
            <div className="gm-public-marker-icon">
              {Icon ? <Icon aria-hidden="true" /> : <b aria-hidden="true">{name ? initials(name) : id}</b>}
              {health?.fraction !== undefined && <span className="gm-public-health" aria-hidden="true">
                <span style={{ width: `${health.fraction * 100}%` }} /></span>}
            </div>
            {(label || conditionNames.length > 0 || hitPoints) && <div className="gm-public-marker-label" aria-hidden="true">
              {label && <strong>{tokenName}</strong>}
              {conditionNames.length > 0 && <small>{conditionNames.join(' · ')}</small>}
              {hitPoints && <small>{hitPoints}</small>}
            </div>}
          </div>
        })}
      </section>
    </div>
  </div>
}

export default function GmPresentation({ id }: { id: string }) {
  const { scene, live } = usePublicScene(id)
  const language = useLanguage()
  const resolvedLanguage = scene?.language ?? language
  const t = translate(resolvedLanguage)
  const [zoom, setZoom] = useState(1)
  const [centerRequest, setCenterRequest] = useState(0)
  const [fullScreenIssue, setFullScreenIssue] = useState(false)
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    document.title = resolvedLanguage === 'en' ? 'Player map · Vagabond' : 'Mesa para jogadores · Vagabond'
  }, [resolvedLanguage])
  const fullScreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (root.current) await root.current.requestFullscreen()
      setFullScreenIssue(false)
    } catch { setFullScreenIssue(true) }
  }
  return <main className="gm-presentation" ref={root} lang={resolvedLanguage === 'en' ? 'en' : 'pt-BR'}>
    <h1 className="sr-only">{t('Mesa para jogadores', 'Player map')}</h1>
    {scene && <PublicMap scene={scene} zoom={zoom} centerRequest={centerRequest} />}
    {!scene && <p className="gm-public-empty" role="status">{t('Aguardando o mapa da Mesa do Mestre…', 'Waiting for the GM map…')}</p>}
    {scene && !live && <p className="gm-public-status" role="status">{t('Aguardando conexão com a Mesa do Mestre.', 'Waiting to reconnect to the GM table.')}</p>}
    {fullScreenIssue && <p className="gm-public-status" role="status">{t('Tela cheia indisponível neste navegador.', 'Full screen is unavailable in this browser.')}</p>}
    {scene && scene.clocks.length > 0 && <aside className="gm-public-clocks" aria-label={t('Relógios públicos', 'Public clocks')}>
      {scene.clocks.map(({ id: clock, name, filled, segments }) => <div key={clock}>
        <strong>{name}</strong><progress value={filled} max={segments} aria-label={name} />
      </div>)}
    </aside>}
    <div className="gm-public-controls" role="group" aria-label={t('Controles de apresentação', 'Presentation controls')}>
      {scene && !scene.camera && <>
        <button type="button" aria-label={t('Diminuir zoom', 'Zoom out')} disabled={zoom <= 1}
          onClick={() => setZoom((value) => Math.max(1, value - .25))}><Minus size={18} aria-hidden="true" /></button>
        <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
        <button type="button" aria-label={t('Aumentar zoom', 'Zoom in')} disabled={zoom >= 3}
          onClick={() => setZoom((value) => Math.min(3, value + .25))}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={t('Ajustar e centralizar mapa', 'Fit and center map')} onClick={() => {
          setZoom(1); setCenterRequest((value) => value + 1)
        }}><Focus size={18} aria-hidden="true" /></button>
      </>}
      <button type="button" aria-label={t('Alternar tela cheia', 'Toggle full screen')} onClick={() => void fullScreen()}>
        <Maximize size={18} aria-hidden="true" /></button>
    </div>
  </main>
}
