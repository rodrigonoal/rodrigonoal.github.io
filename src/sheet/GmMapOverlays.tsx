import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { gmLimits, tokenColors } from '../domain/gm-table'
import type { GmOverlay } from '../domain/gm-table'
import { deliveryIncrement, spellDeliveryDimensions } from '../domain/spell-calculator'
import { gmAreaTools, gmHasDirection } from './gm-map-geometry'
import type { GmAreaTool } from './gm-map-geometry'
import { colorNames } from './GmParticipants'
import { feetPerSquare, formatDistance, formatGridDistance } from './distance'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'

const areaNames = { aura: ['Aura', 'Aura'], cone: ['Cone', 'Cone'], line: ['Linha', 'Line'],
  cube: ['Cubo', 'Cube'], sphere: ['Esfera', 'Sphere'], glyph: ['Glifo', 'Glyph'] } as const

export function GmAreaDimensions({ tool, steps, widthSteps, heightSteps }: Pick<GmOverlay, 'tool' | 'steps' | 'widthSteps' | 'heightSteps'>) {
  const t = useT()
  const english = useLanguage() === 'en'
  const { size, width, height } = spellDeliveryDimensions(tool, steps, widthSteps, heightSteps)
  const distance = (feet: number) => formatGridDistance(feet, english)
  if (tool === 'cube') {
    const side = formatDistance(feetPerSquare, english, true)
    const count = size ?? 1
    return <span>{count === 1 ? t(`1 cubo de ${side} de lado`, `1 cube, ${side} per side`)
      : t(`${count} cubos de ${side} de lado cada`, `${count} cubes, ${side} per side`)}</span>
  }
  if (tool === 'line' && width !== undefined && height !== undefined && size !== undefined) {
    return <span>{t('Comprimento', 'Length')} {distance(size)} · {t('Largura', 'Width')} {distance(width)} · {t('Altura', 'Height')} {distance(height)}</span>
  }
  const label = tool === 'aura' || tool === 'sphere' ? t('Raio', 'Radius') : tool === 'cone' ? t('Comprimento', 'Length') : t('Lado', 'Side')
  return <span>{label} {distance(size ?? feetPerSquare)}</span>
}

export function GmAreaIncrement({ tool }: { tool: GmAreaTool }) {
  const t = useT()
  const english = useLanguage() === 'en'
  if (tool === 'glyph') return null
  if (tool === 'cube') return t('Cubos adicionais', 'Additional cubes')
  const step = formatDistance(deliveryIncrement[tool].step, english, true)
  return tool === 'aura' || tool === 'sphere' ? t(`Aumentos de raio · +${step}`, `Radius increments · +${step}`)
    : t(`Aumentos de comprimento · +${step}`, `Length increments · +${step}`)
}

export function GmSavedAreas({ areas, moving, edit, move, duplicate, remove }: {
  areas: GmOverlay[]; moving?: number
  edit: (area: GmOverlay) => void; move: (id: number) => void; duplicate: (id: number) => void; remove: (id: number) => void
}) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  return areas.length > 0 && <details className="gm-saved-areas">
    <summary>{t('Sobreposições', 'Overlays')} · {areas.length}</summary>
    <ul>
      {areas.map((area) => <li key={area.id} data-moving={moving === area.id}>
        <div><strong>{area.name}</strong> <small>{areaNames[area.tool][language]} · <GmAreaDimensions {...area} /></small>
          {area.public && <small>{t(' · Pública', ' · Public')}</small>}
          {area.notes && <p className="gm-spatial-note">{area.notes}</p>}
        </div>
        <div className="gm-map-row-actions">
          <button type="button" className="text-button" onClick={() => edit(area)}>{t('Editar', 'Edit')}</button>
          <button type="button" className="text-button" aria-pressed={moving === area.id} onClick={() => move(area.id)}>{t('Mover', 'Move')}</button>
          <button type="button" className="text-button" disabled={areas.length >= gmLimits.overlays}
            onClick={() => duplicate(area.id)}>{t('Duplicar', 'Duplicate')}</button>
          <button type="button" className="text-button" onClick={() => remove(area.id)}>{t('Remover', 'Remove')}</button>
        </div>
      </li>)}
    </ul>
  </details>
}

export function GmAreaEditor({ initial, columns, rows, close, save }: {
  initial: GmOverlay; columns: number; rows: number; close: () => void; save: (area: GmOverlay) => void
}) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  const formId = useId()
  const [area, setArea] = useState(initial)
  const [message, setMessage] = useState('')
  const patch = (change: Partial<GmOverlay>) => setArea((current) => ({ ...current, ...change }))
  const directional = area.tool === 'cone' || area.tool === 'line'
  const setDirection = (coordinate: 'x' | 'y', value: number) => patch({ end: { ...(area.end ?? area.origin), [coordinate]: value } })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!area.name.trim()) return
    if (directional && (!area.end || !gmHasDirection(area.origin, area.end))) {
      setMessage(t('Use uma célula de direção diferente da origem.', 'Choose a direction cell different from the origin.'))
      return
    }
    save({ ...area, name: area.name.trim(), end: directional ? area.end : undefined, notes: area.notes?.trim() || undefined })
  }
  return <PlayDialog title={t('Sobreposição no mapa', 'Map overlay')} open wide onClose={close}
    footer={<><button type="button" className="text-button" onClick={close}>{t('Cancelar', 'Cancel')}</button>
      <button className="button" type="submit" form={formId}>{t('Salvar sobreposição', 'Save overlay')}</button></>}>
    <form className="gm-form" id={formId} onSubmit={submit}>
      <label className="field">{t('Nome', 'Name')}<input required maxLength={gmLimits.name} value={area.name}
        onChange={(event) => patch({ name: event.currentTarget.value })} /></label>
      <div className="gm-fields">
        <label className="field">{t('Forma', 'Shape')}<select value={area.tool}
          onChange={(event) => patch({ tool: event.currentTarget.value as GmAreaTool })}>
          {gmAreaTools.map((tool) => <option key={tool} value={tool}>{areaNames[tool][language]}</option>)}
        </select></label>
        <label className="field">{t('Cor', 'Color')}<select value={area.color}
          onChange={(event) => patch({ color: event.currentTarget.value as GmOverlay['color'] })}>
          {tokenColors.map((color) => <option key={color} value={color}>{colorNames[color][language]}</option>)}
        </select></label>
      </div>
      <label className="field">{t('Opacidade', 'Opacity')} · {Math.round(area.opacity * 100)}%
        <input type="range" min="0" max="100" step="1" value={Math.round(area.opacity * 100)}
          onChange={(event) => patch({ opacity: event.currentTarget.valueAsNumber / 100 })} /></label>
      {area.tool !== 'glyph' && <div className="gm-fields">
        <label className="field"><GmAreaIncrement tool={area.tool} /><input type="number" min="0" max="30" required
          value={area.steps} onChange={(event) => patch({ steps: Number(event.currentTarget.value) })} /></label>
        {area.tool === 'line' && <>
          <label className="field">{t('Aumentos de largura', 'Width increments')}<input type="number" min="0" max="30" required
            value={area.widthSteps} onChange={(event) => patch({ widthSteps: Number(event.currentTarget.value) })} /></label>
          <label className="field">{t('Aumentos de altura', 'Height increments')}<input type="number" min="0" max="30" required
            value={area.heightSteps} onChange={(event) => patch({ heightSteps: Number(event.currentTarget.value) })} /></label>
        </>}
        {directional && <>
          <label className="field">{t('Coluna de direção', 'Direction column')}<input type="number" min="1" max={columns} required
            value={(area.end?.x ?? area.origin.x) + 1} onChange={(event) => setDirection('x', Number(event.currentTarget.value) - 1)} /></label>
          <label className="field">{t('Linha de direção', 'Direction row')}<input type="number" min="1" max={rows} required
            value={(area.end?.y ?? area.origin.y) + 1} onChange={(event) => setDirection('y', Number(event.currentTarget.value) - 1)} /></label>
        </>}
      </div>}
      <output><GmAreaDimensions {...area} /></output>
      <label className="field">{t('Nota privada', 'Private note')}<textarea rows={2} maxLength={gmLimits.description} value={area.notes ?? ''}
        onChange={(event) => patch({ notes: event.currentTarget.value })} /></label>
      <label className="gm-map-check"><input type="checkbox" checked={area.public ?? false}
        onChange={(event) => patch({ public: event.currentTarget.checked })} />{t('Exibir aos jogadores', 'Show to players')}</label>
      {message && <p className="warning" role="alert">{message}</p>}
    </form>
  </PlayDialog>
}
