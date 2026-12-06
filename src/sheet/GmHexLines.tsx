import { useMemo } from 'react'
import { gmCellCenter, gmGridSize, hexRadius } from '../domain/gm-grid'

export function GmHexLines({ columns, rows }: { columns: number; rows: number }) {
  const { width, height } = gmGridSize(columns, rows, true)
  const outline = useMemo(() => Array.from({ length: rows * columns }, (_, index) => {
    const { x, y } = gmCellCenter({ x: index % columns, y: Math.floor(index / columns) }, true)
    return `M${x} ${y - hexRadius}L${x + .5} ${y - hexRadius / 2}v${hexRadius}L${x} ${y + hexRadius}L${x - .5} ${y + hexRadius / 2}v${-hexRadius}Z`
  }).join(''), [columns, rows])
  return <svg className="gm-hex-lines" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
    <path d={outline} vectorEffect="non-scaling-stroke" />
  </svg>
}
