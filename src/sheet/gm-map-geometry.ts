import type { CSSProperties } from 'react'
import { gmCellCenter } from '../domain/gm-grid'
import type { GmPoint } from '../domain/gm-grid'
import { canPlaceToken, gmOverlayTools } from '../domain/gm-table'
import type { GmEncounter, GmOverlay, GmToken } from '../domain/gm-table'
import { spellDeliveryDimensions } from '../domain/spell-calculator'
import { feetPerSquare } from './distance'

export const gmMapCells = (value: number) => `calc(var(--gm-cell) * ${value})`
export const gmAreaTools = gmOverlayTools
export type GmAreaTool = typeof gmAreaTools[number]
export type GmArea = Pick<GmOverlay, 'tool' | 'origin' | 'end' | 'steps' | 'widthSteps' | 'heightSteps'>

export function gmHasDirection(start: GmPoint, end: GmPoint) {
  return start.x !== end.x || start.y !== end.y
}

export function gmAreaBounds({ tool, origin, end, steps, widthSteps, heightSteps }: GmArea): (GmPoint & {
  width: number; height: number; angle?: number; forward?: number; cubes?: number
}) | undefined {
  const { size, width } = spellDeliveryDimensions(tool, steps, widthSteps, heightSteps)
  if (tool === 'cube') {
    const cubes = size ?? 1
    const columns = Math.ceil(Math.sqrt(cubes))
    return { ...origin, width: columns, height: Math.ceil(cubes / columns), cubes }
  }
  const units = (size ?? feetPerSquare) / feetPerSquare
  const point = gmCellCenter(origin, false)
  if (tool === 'cone' || tool === 'line') {
    if (!end || !gmHasDirection(origin, end)) return
    const angle = Math.atan2(end.y - origin.y, end.x - origin.x)
    const forward = .5 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)))
    return { ...point, width: units, height: width === undefined ? units : width / feetPerSquare, angle, forward }
  }
  const footprint = tool === 'glyph' ? units : units * 2
  return { ...point, width: footprint, height: footprint }
}

export function gmAreaStyle({ x, y, width, height, angle, forward, cubes }: NonNullable<ReturnType<typeof gmAreaBounds>>): CSSProperties {
  return {
    left: gmMapCells(x), top: gmMapCells(y), width: gmMapCells(width), height: gmMapCells(height),
    ...(cubes !== undefined ? { gridTemplateColumns: `repeat(${width}, 1fr)`, gridAutoRows: gmMapCells(1) }
      : { transform: angle !== undefined && forward !== undefined
        ? `translateY(-50%) rotate(${angle}rad) translateX(${gmMapCells(forward)})`
        : 'translate(-50%, -50%)' }),
  }
}

// Odd-row coordinates keep the UI labels simple. Translate hexes in axial coordinates
// so that moving between odd and even rows preserves their relative positions.
export function gmTranslatePoint(point: GmPoint, from: GmPoint, to: GmPoint, hex: boolean): GmPoint {
  const y = point.y + to.y - from.y
  if (!hex) return { x: point.x + to.x - from.x, y }
  const q = ({ x, y }: GmPoint) => x - Math.floor(y / 2)
  return { x: q(point) + q(to) - q(from) + Math.floor(y / 2), y }
}

type PositionedMarker = Pick<GmToken, 'id' | 'x' | 'y' | 'width' | 'height'>

export function gmMarkerFits(encounter: GmEncounter, token: PositionedMarker) {
  return canPlaceToken(encounter, token.x, token.y) &&
    canPlaceToken(encounter, token.x + (token.width ?? 1) - 1, token.y + (token.height ?? 1) - 1)
}

export function gmTranslateMarkers(encounter: GmEncounter, tokens: readonly PositionedMarker[], from: GmPoint, to: GmPoint, hex: boolean) {
  const positions = tokens.map((token) => ({ ...token, ...gmTranslatePoint(token, from, to, hex) }))
  return positions.every((token) => gmMarkerFits(encounter, token)) ? positions : undefined
}

export function gmMarkerStart(encounter: GmEncounter, { width = 1, height = 1 }: Pick<GmToken, 'width' | 'height'>) {
  for (let y = 0; y <= encounter.rows - height; y++) {
    for (let x = 0; x <= encounter.columns - width; x++) {
      if (!encounter.tokens.some((token) => x < token.x + (token.width ?? 1) && x + width > token.x &&
        y < token.y + (token.height ?? 1) && y + height > token.y)) return { x, y }
    }
  }
  return { x: 0, y: 0 }
}
