import { useId, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { gmUnderlayLimits } from '../domain/gm-table'
import type { GmEncounter, GmUnderlay } from '../domain/gm-table'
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

function fitImage(image: Pick<GmUnderlay, 'src' | 'width' | 'height'>, size: MapSize): GmUnderlay {
  const fit = Math.min(size.width / image.width, size.height / image.height)
  const width = Math.min(size.width, image.width * fit)
  const height = Math.min(size.height, image.height * fit)
  return { src: image.src, width, height, x: (size.width - width) / 2, y: (size.height - height) / 2, scale: 100 }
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

export function GmMapUnderlayDialog({ encounter, close, save }: {
  encounter: GmEncounter; close: () => void; save: (image?: GmUnderlay) => boolean
}) {
  const t = useT()
  const initial = encounter.underlay
  const [draft, setDraft] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const chooseImage = useRef<HTMLButtonElement>(null)
  const helpId = useId()
  const drag = useRef<{ pointer: number; x: number; y: number; image: GmUnderlay; cell: number }>(undefined)
  const { columns, rows } = encounter
  const hex = encounter.grid?.mode === 'hex'
  const size = gmGridSize(columns, rows, hex)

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
    try { setDraft(fitImage(await loadImage(file), size)) }
    catch { setError(t('Não foi possível abrir a imagem. Escolha um PNG, JPG ou WebP válido.', 'The image could not be opened. Choose a valid PNG, JPG or WebP.')) }
    finally { setBusy(false) }
  }

  const rescale = (scale: number) => setDraft((image) => {
    if (!image) return image
    const next = Math.min(gmUnderlayLimits.maxScale, Math.max(gmUnderlayLimits.minScale, scale))
    if (next === image.scale) return image
    const offset = (image.scale - next) / 200
    return placeImage({ ...image, scale: next }, image.x + image.width * offset, image.y + image.height * offset, size)
  })

  return <PlayDialog title={t('Imagem de fundo', 'Map background')} open wide onClose={close} footer={<>
    <button className="text-button" type="button" onClick={close}>{t('Cancelar', 'Cancel')}</button>
    <button className="button" type="button" disabled={draft === initial || busy} onClick={() => {
      if (save(draft)) close()
      else setError(t('O navegador não conseguiu salvar a imagem. Tente uma imagem menor ou libere espaço na mesa.',
        'The browser could not save the image. Try a smaller image or free up space in the table.'))
    }}>{!draft && initial ? t('Aplicar remoção', 'Apply removal') : t('Aplicar imagem', 'Apply image')}</button>
  </>}>
    <div className="gm-underlay-form">
      <div className="gm-actions-row">
        <input ref={fileInput} hidden type="file" accept={formats.join(',')} aria-label={t('Arquivo de imagem do mapa', 'Map image file')}
          disabled={busy} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void selectImage(file)
          }} />
        <button ref={chooseImage} className="gm-button" type="button" disabled={busy} onClick={() => fileInput.current?.click()}>
          <ImagePlus size={16} aria-hidden="true" />{draft ? t('Trocar imagem', 'Replace image') : t('Escolher imagem', 'Choose image')}
        </button>
        {draft && <button className="text-button" type="button" disabled={busy} onClick={() => {
          chooseImage.current?.focus(); setDraft(undefined); setError('')
        }}>
          {t('Remover imagem', 'Remove image')}
        </button>}
      </div>
      {busy && <p role="status">{t('Preparando imagem…', 'Preparing image…')}</p>}
      {error && <p className="warning" role="alert">{error}</p>}
      <div className="gm-underlay-frame" style={{ '--gm-grid-width': size.width, '--gm-grid-height': size.height } as React.CSSProperties}>
        <div className="gm-underlay-preview" data-grid={hex ? 'hex' : 'square'} data-has-underlay={!!draft} role="region" aria-label={t('Prévia da grade', 'Grid preview')}
          aria-describedby={draft ? helpId : undefined} tabIndex={draft && !busy ? 0 : undefined}
          onPointerDown={(event) => {
            if (!draft || busy || !event.isPrimary || event.button !== 0) return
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
            if (busy || !direction || !draft) return
            event.preventDefault()
            const step = event.shiftKey ? 1 : .1
            setDraft(placeImage(draft, draft.x + direction[0] * step, draft.y + direction[1] * step, size))
          }}>
          {draft && <GmMapUnderlayImage image={draft} />}
          {hex && <GmHexLines columns={columns} rows={rows} />}
        </div>
      </div>
      {draft && <>
        <p id={helpId} className="quiet">{t('Arraste a imagem ou use as setas na prévia para alinhar com a grade.',
          'Drag the image or use the arrow keys in the preview to align it with the grid.')}</p>
        <div className="gm-underlay-scale">
          <label htmlFor={`${helpId}-scale`}>{t('Escala', 'Scale')}</label>
          <output>{draft.scale}%</output>
          <input id={`${helpId}-scale`} type="range" min={gmUnderlayLimits.minScale} max={gmUnderlayLimits.maxScale} step={1}
            value={draft.scale} aria-valuetext={`${draft.scale}%`} disabled={busy} onChange={(event) => rescale(event.currentTarget.valueAsNumber)} />
          <button className="text-button" type="button" disabled={busy} onClick={() => setDraft(fitImage(draft, size))}>
            {t('Enquadrar', 'Fit to grid')}
          </button>
        </div>
      </>}
    </div>
  </PlayDialog>
}
