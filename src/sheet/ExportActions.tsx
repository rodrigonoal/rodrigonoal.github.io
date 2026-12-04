import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { ChevronDown, Download } from 'lucide-react'
import type { SheetFormat } from '../export/sheet'
import { useT } from './language'

export function ExportActions({ ready, onExport }: { ready: boolean; onExport: (format: SheetFormat) => void }) {
  const t = useT()
  const menuId = useId()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const chooseFormat = (format: SheetFormat) => {
    setAnchor(null)
    onExport(format)
  }

  return <>
    <Button className="export-button" variant="contained" disabled={!ready}
      startIcon={<Download size={17} aria-hidden="true" />} endIcon={<ChevronDown size={16} aria-hidden="true" />}
      aria-label={t('Exportar ficha', 'Export sheet')} aria-haspopup="menu" aria-expanded={Boolean(anchor)}
      aria-controls={anchor ? menuId : undefined} onClick={(event) => setAnchor(event.currentTarget)}>
      {t('Exportar', 'Export')}
    </Button>
    <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
      slotProps={{ list: { id: menuId, 'aria-label': t('Formatos de exportação', 'Export formats') } }}>
      <MenuItem onClick={() => chooseFormat('json')}>JSON (.json)</MenuItem>
      <MenuItem onClick={() => chooseFormat('md')}>Markdown (.md)</MenuItem>
    </Menu>
  </>
}
