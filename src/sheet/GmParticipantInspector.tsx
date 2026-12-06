import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode, Ref } from 'react'
import { ScanFace, X } from 'lucide-react'
import { useT } from './language'

export const gmParticipantInspectorId = 'gm-participant-inspector'

export function GmParticipantInspector({ open, onClose, hostRef }: {
  open: boolean; onClose: () => void; hostRef: Ref<HTMLDivElement>
}) {
  const t = useT()
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const element = section.current
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.stopPropagation()
        onClose()
      }
    }
    element?.addEventListener('keydown', closeOnEscape)
    return () => element?.removeEventListener('keydown', closeOnEscape)
  }, [onClose])
  return <section ref={section} className="gm-panel gm-participant-inspector" id={gmParticipantInspectorId} hidden={!open}
    aria-labelledby="gm-participant-inspector-heading">
    <header className="gm-inspector-heading">
      <h2 id="gm-participant-inspector-heading"><ScanFace size={17} aria-hidden="true" />{t('Participante selecionado', 'Selected participant')}</h2>
      <button type="button" className="icon-action" aria-label={t('Fechar inspetor', 'Close inspector')} onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </header>
    <div className="gm-inspector-body" ref={hostRef} />
  </section>
}

function InspectorContent({ host, children }: { host: HTMLElement; children: ReactNode }) {
  useLayoutEffect(() => { host.scrollTop = 0 }, [host])
  return children
}

export function participantDetails(host: HTMLElement | null | undefined, content: ReactNode, identity: string) {
  return host === undefined ? content : host
    ? createPortal(<InspectorContent host={host}>{content}</InspectorContent>, host, identity) : null
}
