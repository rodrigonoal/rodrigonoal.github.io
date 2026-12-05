import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { ChevronDown, Clock3, Download, LockKeyhole } from 'lucide-react'
import type { SheetFormat } from '../export/sheet'
import { HelperText } from './HelperText'
import { useT } from './language'

export function ExportActions({ ready, backupReady, onExport }: { ready: boolean; backupReady: boolean; onExport: (format: SheetFormat) => Promise<void> }) {
  const t = useT()
  const menuId = useId()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [exporting, setExporting] = useState(false)
  const requirement = t('Conclua as pendências da ficha para exportar.', 'Complete the outstanding choices to export the sheet.')
  const chooseFormat = async (format: SheetFormat) => {
    setAnchor(null)
    setExporting(true)
    try { await onExport(format) } finally { setExporting(false) }
  }

  return <>
    <HelperText text={!backupReady ? requirement : undefined}><span>
      <Button className="export-button" variant="contained" disabled={!backupReady} aria-disabled={exporting || undefined} aria-busy={exporting || undefined}
        startIcon={backupReady && <Download size={17} aria-hidden="true" />}
        endIcon={!backupReady ? <LockKeyhole size={16} aria-hidden="true" /> : exporting ? <Clock3 size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        aria-label={t('Exportar ficha', 'Export sheet')} aria-haspopup="menu" aria-expanded={Boolean(anchor)}
        aria-describedby={!backupReady ? `${menuId}-requirement` : undefined}
        aria-controls={anchor ? menuId : undefined} onClick={(event) => { if (!exporting) setAnchor(event.currentTarget) }}>
        <span className="export-label">{t('Exportar', 'Export')}</span>
      </Button>
    </span></HelperText>
    {!backupReady && <span id={`${menuId}-requirement`} className="sr-only">{requirement}</span>}
    <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
      slotProps={{ list: { id: menuId, 'aria-label': t('Formatos de exportação', 'Export formats') } }}>
      <MenuItem disabled={!ready} onClick={() => chooseFormat('pdf')}>PDF (.pdf)</MenuItem>
      <MenuItem onClick={() => chooseFormat('json')}>JSON (.json)</MenuItem>
      <MenuItem disabled={!ready} onClick={() => chooseFormat('md')}>Markdown (.md)</MenuItem>
    </Menu>
  </>
}
