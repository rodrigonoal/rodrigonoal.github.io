import { useId } from 'react'
import type { ReactNode } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import { X } from 'lucide-react'
import { useT } from './language'

export function GmLibraryPanel({ title, close, children }: { title?: string; close: () => void; children: ReactNode }) {
  const t = useT()
  const heading = useId()
  return <Dialog open={Boolean(title)} onClose={close} aria-labelledby={heading} className="reference-dialog gm-library-dialog">
    <DialogTitle component="div" id={`${heading}-header`} className="reference-dialog-title">
      <h2 id={heading}>{title}</h2>
      <button key={title} type="button" className="icon-action" aria-label={t('Fechar descrição', 'Close description')} autoFocus onClick={close}>
        <X size={21} aria-hidden="true" />
      </button>
    </DialogTitle>
    <DialogContent dividers key={title}>{children}</DialogContent>
  </Dialog>
}
