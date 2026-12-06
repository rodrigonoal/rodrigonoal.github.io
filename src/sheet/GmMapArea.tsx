import { memo } from 'react'
import { gmAreaBounds, gmAreaStyle } from './gm-map-geometry'
import type { GmArea } from './gm-map-geometry'
import type { GmOverlay } from '../domain/gm-table'
import './gm-map-area.css'

export const GmMapArea = memo(function GmMapArea({ area, color, opacity, variant }: {
  area: GmArea; color?: GmOverlay['color']; opacity?: number; variant: 'preview' | 'saved' | 'public'
}) {
  const bounds = gmAreaBounds(area)
  if (!bounds) return null
  const prefix = variant === 'public' ? 'gm-public-shape' : 'gm-shape'
  return <span className={`gm-map-area ${prefix} ${prefix}-${area.tool} ${variant === 'saved' ? 'gm-saved-shape' : ''}`}
    data-tool={area.tool} data-color={color} data-variant={variant} aria-hidden="true"
    style={{ ...gmAreaStyle(bounds), opacity }}>
    {bounds.cubes !== undefined && Array.from({ length: bounds.cubes }, (_, index) =>
      <span className="gm-map-area-cube" key={index} />)}
  </span>
})
