import { useId, useRef, useState } from 'react'
import { ImagePlus, Lock, PencilLine, Trash2 } from 'lucide-react'
import { gmUnderlayLimits } from '../domain/gm-table'
import type { GmEncounter, GmGridStyle, GmMapAsset, GmUnderlay } from '../domain/gm-table'
import { gmGridSize } from '../domain/gm-grid'
import { GmHexLines } from './GmHexLines'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'

const formats = ['image/png', 'image/jpeg', 'image/webp']
const maxFileSize = 20 * 1024 * 1024
const maxImageSide = 2048
const arrows: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

export const mapCells = (value: number) => `calc(var(--gm-cell) * ${value})`
const scaled = (length: number, scale: number) => length * scale / 100

async function loadImage(file: File) {
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    let reduction = Math.min(1, maxImageSide / Math.max(image.width, image.height))
    while (true) {
      canvas.width = Math.max(1, Math.round(image.width * reduction))
      canvas.height = Math.max(1, Math.round(image.height * reduction))
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const src = canvas.toDataURL('image/webp', .86)
      if (src.length <= gmUnderlayLimits.dataLength && src.startsWith('data:image/')) {
        return { src, width: image.width, height: image.height }
      }
      if (canvas.width === 1 && canvas.height === 1) throw new Error('Image encoding failed')
      reduction *= .75
    }
  } finally { image.close() }
}

type MapSize = ReturnType<typeof gmGridSize>

function fitImage(image: Pick<GmUnderlay, 'src' | 'width' | 'height' | 'assetId'>, size: MapSize): GmUnderlay {
  const fit = Math.min(size.width / image.width, size.height / image.height)
  const width = Math.min(size.width, image.width * fit)
  const height = Math.min(size.height, image.height * fit)
  return { src: image.src, assetId: image.assetId, width, height, x: (size.width - width) / 2, y: (size.height - height) / 2, scale: 100 }
}

function placeImage(image: GmUnderlay, x: number, y: number, { width, height }: MapSize): GmUnderlay {
  const position = (offset: number, length: number, bound: number) => {
    const visible = Math.min(.25, length)
    return Math.max(visible - length, Math.min(bound - visible, offset))
  }
  return { ...image, x: position(x, scaled(image.width, image.scale), width),
    y: position(y, scaled(image.height, image.scale), height) }
}

export function GmMapUnderlayImage({ image }: { image: GmUnderlay }) {
  return <img className="gm-map-underlay" src={image.src} alt="" draggable={false} style={{
    left: mapCells(image.x), top: mapCells(image.y), width: mapCells(scaled(image.width, image.scale)),
    height: mapCells(scaled(image.height, image.scale)),
  }} />
}

export function GmMapUnderlayDialog({ encounter, close, save, mapLibrary = [], mapAssetInUse, renameMapAsset, deleteMapAsset }: {
  encounter: GmEncounter; close: () => void; save: (image?: GmUnderlay, gridStyle?: GmGridStyle, fileName?: string) => Promise<boolean> | boolean
  mapLibrary?: GmMapAsset[]; mapAssetInUse?: (id: string) => boolean; renameMapAsset?: (id: string, name: string) => void; deleteMapAsset?: (id: string) => Promise<boolean>
}) {
  const t = useT()
  const initial = encounter.underlay
  const [draft, setDraft] = useState(initial)
  const [gridStyle, setGridStyle] = useState(encounter.gridStyle)
  const [fileName, setFileName] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [renaming, setRenaming] = useState<string>()
  const [deleting, setDeleting] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)
  const chooseImage = useRef<HTMLButtonElement>(null)
  const helpId = useId()
  const drag = useRef<{ pointer: number; x: number; y: number; image: GmUnderlay; cell: number }>(undefined)
  const { columns, rows } = encounter
  const hex = encounter.grid?.mode === 'hex'
  const size = gmGridSize(columns, rows, hex)
  const changed = draft !== initial || gridStyle !== encounter.gridStyle
  const disabled = busy || saving
  const canAdjust = draft && !draft.locked && !disabled
  const matchingAssets = mapLibrary.filter(({ name }) => name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))

  const selectImage = async (file?: File) => {
    if (!file) return
    setError('')
    if (file.type && !formats.includes(file.type)) {
      setError(t('Escolha uma imagem PNG, JPG ou WebP.', 'Choose a PNG, JPG or WebP image.'))
      return
    }
    if (file.size > maxFileSize) {
      setError(t('Escolha uma imagem de até 20 MB.', 'Choose an image up to 20 MB.'))
      return
    }
    setBusy(true)
    try { setDraft(fitImage(await loadImage(file), size)); setFileName(file.name.replace(/\.[^.]+$/, '')) }
    catch { setError(t('Não foi possível abrir a imagem. Escolha um PNG, JPG ou WebP válido.', 'The image could not be opened. Choose a valid PNG, JPG or WebP.')) }
    finally { setBusy(false) }
  }

  const chooseAsset = async (asset: GmMapAsset) => {
    setBusy(true); setError('')
    try {
      const image = new Image()
      image.src = asset.src
      await image.decode()
      setDraft(fitImage({ assetId: asset.id, src: asset.src, width: image.naturalWidth, height: image.naturalHeight }, size))
      setFileName(asset.name)
    } catch { setError(t('Não foi possível abrir o mapa da biblioteca.', 'The library map could not be opened.')) }
    finally { setBusy(false) }
  }

  const apply = async () => {
    setSaving(true); setError('')
    try {
      if (await save(draft, gridStyle, fileName)) close()
      else setError(t('O navegador não conseguiu salvar o mapa. Verifique o espaço disponível na biblioteca.',
        'The browser could not save the map. Check available space in the library.'))
    } finally { setSaving(false) }
  }

  const rescale = (scale: number) => setDraft((image) => {
    if (!image) return image
    const next = Math.min(gmUnderlayLimits.maxScale, Math.max(gmUnderlayLimits.minScale, scale))
    if (next === image.scale) return image
    const offset = (image.scale - next) / 200
    return placeImage({ ...image, scale: next }, image.x + image.width * offset, image.y + image.height * offset, size)
  })

  return <PlayDialog title={t('Imagem de fundo', 'Map background')} open wide onClose={() => { if (!saving) close() }} footer={<>
    <button className="text-button" type="button" disabled={saving} onClick={close}>{t('Cancelar', 'Cancel')}</button>
    <button className="button" type="button" disabled={!changed || disabled} onClick={() => { void apply() }}>
      {saving ? t('Salvando…', 'Saving…') : !draft && initial ? t('Aplicar remoção', 'Apply removal')
        : draft === initial && changed ? t('Aplicar ajustes', 'Apply settings') : t('Aplicar imagem', 'Apply image')}</button>
  </>}>
    <div className="gm-underlay-form">
      <div className="gm-actions-row">
        <input ref={fileInput} hidden type="file" accept={formats.join(',')} aria-label={t('Arquivo de imagem do mapa', 'Map image file')}
          disabled={disabled} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void selectImage(file)
          }} />
        <button ref={chooseImage} className="gm-button" type="button" disabled={disabled} onClick={() => fileInput.current?.click()}>
          <ImagePlus size={16} aria-hidden="true" />{draft ? t('Trocar imagem', 'Replace image') : t('Escolher imagem', 'Choose image')}
        </button>
        {draft && <button className="text-button" type="button" disabled={disabled} onClick={() => {
          chooseImage.current?.focus(); setDraft(undefined); setError('')
        }}>
          {t('Remover imagem', 'Remove image')}
        </button>}
      </div>
      {busy && <p role="status">{t('Preparando imagem…', 'Preparing image…')}</p>}
      {error && <p className="warning" role="alert">{error}</p>}
      <details className="gm-map-library"><summary>{t('Biblioteca de mapas', 'Map library')}</summary>
        {mapLibrary.length === 0 ? <p className="quiet">{t('Os mapas aparecem aqui depois de aplicados a um encontro.',
          'Maps appear here after you apply them to an encounter.')}</p> : <>
          <label className="field">{t('Buscar mapa', 'Find map')}<input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} /></label>
          <ul className="gm-image-library-list">
            {matchingAssets.map((asset) => {
              const inUse = asset.id === draft?.assetId || mapAssetInUse?.(asset.id)
              return <li key={asset.id}>
                <button className="gm-map-library-choice" type="button" disabled={disabled} onClick={() => { void chooseAsset(asset) }}>
                  <img src={asset.src} alt="" loading="lazy" /><span><strong>{asset.name}</strong>
                    {inUse && <small>{t('Em uso', 'In use')}</small>}</span>
                </button>
                <div className="gm-actions-row">
                  {renameMapAsset && <button className="icon-action" type="button" aria-label={t(`Renomear ${asset.name}`, `Rename ${asset.name}`)}
                    onClick={() => { setDeleting(undefined); setRenaming(asset.id) }}><PencilLine size={16} aria-hidden="true" /></button>}
                  {deleteMapAsset && <button className="icon-action" type="button" disabled={inUse || disabled} aria-label={t(`Excluir ${asset.name}`, `Delete ${asset.name}`)}
                    onClick={() => { setRenaming(undefined); setDeleting(asset.id) }}><Trash2 size={16} aria-hidden="true" /></button>}
                </div>
                {renaming === asset.id && <form className="gm-image-library-action" onSubmit={(event) => {
                  event.preventDefault()
                  const name = String(new FormData(event.currentTarget).get('name')).trim()
                  if (name) { renameMapAsset?.(asset.id, name); setRenaming(undefined) }
                }}>
                  <label className="field">{t('Nome do mapa', 'Map name')}<input name="name" maxLength={90} required defaultValue={asset.name} /></label>
                  <button type="submit" className="gm-button">{t('Salvar nome', 'Save name')}</button>
                </form>}
                {deleting === asset.id && <div className="gm-image-library-action">
                  <span>{t(`Excluir ${asset.name} da biblioteca?`, `Delete ${asset.name} from the library?`)}</span>
                  <button className="gm-button" type="button" disabled={disabled} onClick={async () => {
                    setBusy(true)
                    try {
                      if (await deleteMapAsset?.(asset.id)) setDeleting(undefined)
                      else setError(t('A imagem está vinculada ou não pôde ser excluída.', 'The image is linked or could not be deleted.'))
                    } finally { setBusy(false) }
                  }}>{t('Excluir da biblioteca', 'Delete from library')}</button>
                  <button className="text-button" type="button" onClick={() => setDeleting(undefined)}>{t('Cancelar exclusão', 'Cancel deletion')}</button>
                </div>}
              </li>
            })}
          </ul>
          {matchingAssets.length === 0 && <p className="quiet">{t('Nenhum mapa encontrado.', 'No maps found.')}</p>}
        </>}
      </details>
      <div className="gm-underlay-frame" style={{ '--gm-grid-width': size.width, '--gm-grid-height': size.height } as React.CSSProperties}>
        <div className="gm-underlay-preview" data-grid={hex ? 'hex' : 'square'} data-has-underlay={!!draft} data-grid-hidden={gridStyle?.visible === false}
          data-locked={draft?.locked || undefined} role="region" aria-label={t('Prévia da grade', 'Grid preview')}
          style={{ '--gm-line-color': gridStyle?.color, '--gm-line-opacity': gridStyle?.opacity } as React.CSSProperties}
          aria-describedby={draft ? helpId : undefined} tabIndex={canAdjust ? 0 : undefined}
          onPointerDown={(event) => {
            if (!canAdjust || !event.isPrimary || event.button !== 0) return
            const target = event.currentTarget
            target.focus({ preventScroll: true })
            target.setPointerCapture(event.pointerId)
            drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, image: draft, cell: target.getBoundingClientRect().width / size.width }
          }} onPointerMove={(event) => {
            const active = drag.current
            if (!active || active.pointer !== event.pointerId) return
            setDraft(placeImage(active.image, active.image.x + (event.clientX - active.x) / active.cell,
              active.image.y + (event.clientY - active.y) / active.cell, size))
          }} onLostPointerCapture={() => { drag.current = undefined }} onKeyDown={(event) => {
            const direction = arrows[event.key]
            if (!canAdjust || !direction) return
            event.preventDefault()
            const step = event.shiftKey ? 1 : .1
            setDraft(placeImage(draft, draft.x + direction[0] * step, draft.y + direction[1] * step, size))
          }}>
          {draft && <GmMapUnderlayImage image={draft} />}
          {hex && <GmHexLines columns={columns} rows={rows} />}
        </div>
      </div>
      {draft && <>
        <p id={helpId} className="quiet">{draft.locked ? t('Calibração da imagem travada.', 'Image alignment locked.') : t('Arraste a imagem ou use as setas na prévia para alinhar com a grade.',
          'Drag the image or use the arrow keys in the preview to align it with the grid.')}</p>
        <div className="gm-underlay-scale">
          <label htmlFor={`${helpId}-scale`}>{t('Escala', 'Scale')}</label>
          <output>{draft.scale}%</output>
          <input id={`${helpId}-scale`} type="range" min={gmUnderlayLimits.minScale} max={gmUnderlayLimits.maxScale} step={1}
            value={draft.scale} aria-valuetext={`${draft.scale}%`} disabled={!canAdjust} onChange={(event) => rescale(event.currentTarget.valueAsNumber)} />
          <button className="text-button" type="button" disabled={!canAdjust} onClick={() => setDraft(fitImage(draft, size))}>
            {t('Enquadrar', 'Fit to grid')}
          </button>
        </div>
        <label className="gm-inline-check"><input type="checkbox" checked={!!draft.locked} disabled={disabled}
          onChange={(event) => setDraft({ ...draft, locked: event.currentTarget.checked })} /><Lock size={15} aria-hidden="true" />
          {t('Travar calibração', 'Lock alignment')}</label>
      </>}
      <details className="gm-map-library"><summary>{t('Aparência da grade', 'Grid appearance')}</summary>
        <div className="gm-actions-row">
          <label className="gm-inline-check"><input type="checkbox" checked={gridStyle?.visible !== false} disabled={disabled}
            onChange={(event) => setGridStyle({ ...gridStyle, visible: event.currentTarget.checked })} />{t('Mostrar grade', 'Show grid')}</label>
          <label className="gm-inline-check">{t('Cor da grade', 'Grid color')}
            <input type="color" value={gridStyle?.color ?? '#80705e'} disabled={disabled}
              onChange={(event) => setGridStyle({ ...gridStyle, color: event.currentTarget.value })} /></label>
          <label className="gm-inline-check">{t('Opacidade da grade', 'Grid opacity')}
            <input type="range" min="0" max="100" value={Math.round(100 * (gridStyle?.opacity ?? 1))} disabled={disabled}
              onChange={(event) => setGridStyle({ ...gridStyle, opacity: event.currentTarget.valueAsNumber / 100 })} /></label>
          <button type="button" className="text-button" disabled={disabled || !gridStyle} onClick={() => setGridStyle({})}>
            {t('Restaurar visual da grade', 'Reset grid appearance')}</button>
        </div>
      </details>
    </div>
  </PlayDialog>
}
