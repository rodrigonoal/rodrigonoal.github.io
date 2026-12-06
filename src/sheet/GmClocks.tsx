import { useId, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Clock3, PencilLine, Plus } from 'lucide-react'
import { gmLimits, nextGmId } from '../domain/gm-table'
import type { GmClock } from '../domain/gm-table'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'

type Scope = 'session' | 'general'

export function GmClocks({ clocks, general, edit }: {
  clocks: GmClock[]; general: GmClock[]; edit: (apply: (clocks: GmClock[]) => GmClock[], scope: Scope, label: string) => void
}) {
  const t = useT()
  const formId = useId()
  const [dialog, setDialog] = useState<{ clock?: GmClock; scope: Scope }>()
  const [showArchived, setShowArchived] = useState(false)
  const current = dialog?.clock
  const close = () => setDialog(undefined)
  const labels = { session: t('Sessão', 'Session'), general: t('Persistente', 'Persistent') }
  const groups = { session: clocks, general }
  const rows = (['session', 'general'] as const).flatMap((scope) => groups[scope].map((clock) => ({ scope, clock })))
  const modify = (scope: Scope, id: number, patch: (clock: GmClock) => GmClock, label = t('Alteração de relógio', 'Clock change')) =>
    edit((list) => list.map((clock) => clock.id === id ? patch(clock) : clock), scope, label)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!dialog) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const segments = Number(form.get('segments'))
    if (!name) return
    const scope = current ? dialog.scope : form.get('scope') as Scope
    edit((list) => {
      if (!current && list.length >= gmLimits.clocks) return list
      const item = { ...current, id: current?.id ?? nextGmId(list), name, segments,
        filled: Math.min(current?.filled ?? 0, segments), consequence: String(form.get('consequence')).trim(), description: String(form.get('description')).trim() }
      return current ? list.map((clock) => clock.id === current.id ? item : clock) : [...list, item]
    }, scope, current ? t('Edição de relógio', 'Clock edit') : t('Novo relógio', 'New clock'))
    close()
  }
  return <section className="gm-panel" aria-labelledby="gm-clocks-heading">
    <div className="gm-panel-heading"><h2 id="gm-clocks-heading"><Clock3 size={18} aria-hidden="true" />{t('Relógios', 'Clocks')}</h2>
      <button className="gm-button" type="button" disabled={clocks.length >= gmLimits.clocks && general.length >= gmLimits.clocks}
        onClick={() => setDialog({ scope: 'session' })}><Plus size={16} aria-hidden="true" />{t('Relógio', 'Clock')}</button>
    </div>
    {rows.length === 0 && <p className="quiet">{t('Nenhum relógio ativo.', 'No active clocks.')}</p>}
    <div className="gm-clock-list">{rows.filter(({ clock }) => !clock.archived || showArchived).map(({ scope, clock }) =>
      <article className="gm-clock" key={`${scope}:${clock.id}`} aria-label={clock.name} data-complete={clock.filled === clock.segments}>
        <div className="gm-clock-header"><span className="gm-clock-face" aria-hidden="true" style={{
          '--gm-progress': `${100 * clock.filled / clock.segments}%`, '--gm-slice': `${360 / clock.segments}deg`,
        } as CSSProperties} /><div><h3>{clock.name}</h3><span className="quiet">{clock.archived ? t('Arquivado', 'Archived') : labels[scope]}</span></div>
          <output aria-label={t('Segmentos preenchidos', 'Filled segments')}>{clock.filled}/{clock.segments}</output>
          <button type="button" className="icon-action" aria-label={t('Editar relógio', 'Edit clock')} onClick={() => setDialog({ clock, scope })}>
            <PencilLine size={16} aria-hidden="true" /></button>
        </div>
        <div className="gm-clock-segments" role="group" aria-label={t('Segmentos', 'Segments')}>
          {Array.from({ length: clock.segments }, (_, index) => {
            const number = index + 1
            return <button key={number} type="button" aria-label={t(`Segmento ${number}`, `Segment ${number}`)} aria-pressed={number <= clock.filled}
              disabled={clock.archived} onClick={() => modify(scope, clock.id, (item) => ({ ...item, filled: number <= item.filled ? number - 1 : number }),
                t('Progresso de relógio', 'Clock progress'))}>{number}</button>
          })}
        </div>
        {clock.description && <p className="quiet">{clock.description}</p>}
        {clock.consequence && <p className={clock.filled === clock.segments ? 'warning' : 'quiet'}>
          {clock.filled === clock.segments && <strong>{t('Completo', 'Complete')} · </strong>}{clock.consequence}</p>}
      </article>)}</div>
    {rows.some(({ clock }) => clock.archived) && <button className="text-button" type="button" aria-pressed={showArchived}
      onClick={() => setShowArchived(!showArchived)}>{t('Relógios arquivados', 'Archived clocks')}</button>}
    {dialog && <PlayDialog title={current ? t('Editar relógio', 'Edit clock') : t('Novo relógio', 'New clock')} open onClose={close}
      footer={<>{current && <button className="gm-button" type="button" onClick={() => {
        edit((list) => list.filter(({ id }) => id !== current.id), dialog.scope, t('Exclusão de relógio', 'Clock deletion')); close()
      }}>{t('Retirar relógio', 'Remove clock')}</button>}
        <button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button></>}>
      <form className="gm-form" id={formId} onSubmit={submit}>
        <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name} defaultValue={current?.name} /></label>
        {!current && <label className="field">{t('Escopo', 'Scope')}<select name="scope" defaultValue={clocks.length >= gmLimits.clocks ? 'general' : 'session'}>
          <option value="session" disabled={clocks.length >= gmLimits.clocks}>{labels.session}</option>
          <option value="general" disabled={general.length >= gmLimits.clocks}>{labels.general}</option>
        </select></label>}
        <label className="field">{t('Segmentos', 'Segments')}<input name="segments" required type="number" min="1"
          max={gmLimits.segments} defaultValue={current?.segments ?? 6} /></label>
        <label className="field">{t('Descrição', 'Description')}
          <textarea name="description" rows={2} maxLength={gmLimits.description} defaultValue={current?.description} /></label>
        <label className="field">{t('Consequência ao completar', 'Consequence when full')}
          <textarea name="consequence" rows={3} maxLength={gmLimits.description} defaultValue={current?.consequence} /></label>
        {current && <div className="gm-actions-row">
          <button type="button" className="gm-button" disabled={!current.filled} onClick={() => {
            modify(dialog.scope, current.id, (clock) => ({ ...clock, filled: 0 })); close()
          }}>{t('Reiniciar', 'Reset')}</button>
          <button type="button" className="gm-button" disabled={groups[dialog.scope].length >= gmLimits.clocks} onClick={() => {
            edit((list) => [...list, { ...current, id: nextGmId(list), archived: false,
              name: `${current.name} · ${t('Cópia', 'Copy')}`.slice(0, gmLimits.name) }], dialog.scope, t('Duplicação de relógio', 'Clock duplication')); close()
          }}>{t('Duplicar relógio', 'Duplicate clock')}</button>
          <button type="button" className="gm-button" onClick={() => {
            modify(dialog.scope, current.id, (clock) => ({ ...clock, archived: !clock.archived })); close()
          }}>{current.archived ? t('Reativar', 'Restore') : t('Arquivar', 'Archive')}</button>
        </div>}
      </form>
    </PlayDialog>}
  </section>
}
