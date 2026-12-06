import { useId, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { ArrowDown, ArrowUp, Clock3, Minus, PencilLine, Plus } from 'lucide-react'
import { gmLimits, nextGmId } from '../domain/gm-table'
import type { GmClock } from '../domain/gm-table'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'

const scopes = ['encounter', 'session', 'general'] as const
type Scope = typeof scopes[number]

export function GmClocks({ clocks, general, encounter = [], edit }: {
  clocks: GmClock[]; general: GmClock[]; encounter?: GmClock[]
  edit: (apply: (clocks: GmClock[]) => GmClock[], scope: Scope, label: string) => void
}) {
  const t = useT()
  const formId = useId()
  const [dialog, setDialog] = useState<{ clock?: GmClock; scope: Scope }>()
  const [showArchived, setShowArchived] = useState(false)
  const current = dialog?.clock
  const close = () => setDialog(undefined)
  const labels = { encounter: t('Encontro', 'Encounter'), session: t('Sessão', 'Session'), general: t('Geral', 'General') }
  const groups = { encounter, session: clocks, general }
  const rows = scopes.flatMap((scope) => groups[scope].map((clock) => ({ scope, clock })))
  const defaultScope = (['session', 'general', 'encounter'] as const).find((scope) => groups[scope].length < gmLimits.clocks)
  const siblings = current && dialog
    ? groups[dialog.scope].filter(({ archived }) => Boolean(archived) === Boolean(current.archived)) : []
  const currentIndex = siblings.findIndex(({ id }) => id === current?.id)
  const modify = (scope: Scope, id: number, patch: (clock: GmClock) => GmClock, label = t('Alteração de relógio', 'Clock change')) =>
    edit((list) => list.map((clock) => clock.id === id ? patch(clock) : clock), scope, label)
  const adjust = (scope: Scope, id: number, delta: number) => modify(scope, id, (clock) => ({
    ...clock, filled: Math.max(0, Math.min(clock.segments, clock.filled + delta)),
  }), t('Progresso de relógio', 'Clock progress'))
  const reorder = (direction: -1 | 1) => {
    const neighbor = siblings[currentIndex + direction]
    if (!current || !dialog || !neighbor) return
    edit((list) => {
      const from = list.findIndex(({ id }) => id === current.id)
      const to = list.findIndex(({ id }) => id === neighbor.id)
      if (from === -1 || to === -1) return list
      return list.map((clock, index) => index === from ? list[to] : index === to ? list[from] : clock)
    }, dialog.scope, t('Ordem dos relógios', 'Clock order'))
    close()
  }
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
      const saved = current && list.find(({ id }) => id === current.id)
      if (current && !saved) return list
      const item = { ...saved, id: saved?.id ?? nextGmId(list), name, segments,
        filled: Math.min(saved?.filled ?? 0, segments), consequence: String(form.get('consequence')).trim(),
        description: String(form.get('description')).trim(), public: form.has('public') || undefined }
      return current ? list.map((clock) => clock.id === current.id ? item : clock) : [...list, item]
    }, scope, current ? t('Edição de relógio', 'Clock edit') : t('Novo relógio', 'New clock'))
    close()
  }
  return <section className="gm-panel" aria-labelledby="gm-clocks-heading">
    <div className="gm-panel-heading"><h2 id="gm-clocks-heading"><Clock3 size={18} aria-hidden="true" />{t('Relógios', 'Clocks')}</h2>
      <button className="gm-button" type="button" disabled={!defaultScope}
        onClick={() => { if (defaultScope) setDialog({ scope: defaultScope }) }}><Plus size={16} aria-hidden="true" />{t('Relógio', 'Clock')}</button>
    </div>
    {!rows.some(({ clock }) => !clock.archived) && <p className="quiet">{t('Nenhum relógio ativo.', 'No active clocks.')}</p>}
    <div className="gm-clock-list">{rows.filter(({ clock }) => !clock.archived || showArchived).map(({ scope, clock }) =>
      <article className="gm-clock" key={`${scope}:${clock.id}`} aria-label={clock.name} data-complete={clock.filled === clock.segments}>
        <div className="gm-clock-header"><span className="gm-clock-face" aria-hidden="true" style={{
          '--gm-progress': `${100 * clock.filled / clock.segments}%`, '--gm-slice': `${360 / clock.segments}deg`,
        } as CSSProperties} /><div><h3>{clock.name}</h3><span className="quiet">
            {[labels[scope], clock.archived ? t('Arquivado', 'Archived') : clock.public && t('Público', 'Public')].filter(Boolean).join(' · ')}
          </span></div>
          <output aria-label={t('Segmentos preenchidos', 'Filled segments')}>{clock.filled}/{clock.segments}</output>
          <button type="button" className="icon-action" aria-label={t('Editar relógio', 'Edit clock')} onClick={() => setDialog({ clock, scope })}>
            <PencilLine size={16} aria-hidden="true" /></button>
        </div>
        {!clock.archived && <div className="gm-actions-row" role="group" aria-label={t('Progresso do relógio', 'Clock progress')}>
          <button type="button" className="gm-button" disabled={clock.filled === 0}
            aria-label={t('Recuar relógio', 'Decrement clock')} onClick={() => adjust(scope, clock.id, -1)}><Minus size={14} aria-hidden="true" /></button>
          <button type="button" className="gm-button" disabled={clock.filled === clock.segments}
            aria-label={t('Avançar relógio', 'Advance clock')} onClick={() => adjust(scope, clock.id, 1)}><Plus size={14} aria-hidden="true" /></button>
        </div>}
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
        {!current && <label className="field">{t('Escopo', 'Scope')}<select name="scope" defaultValue={dialog.scope}>
          {scopes.map((scope) => <option key={scope} value={scope} disabled={groups[scope].length >= gmLimits.clocks}>{labels[scope]}</option>)}
        </select></label>}
        <label className="field">{t('Segmentos', 'Segments')}<input name="segments" required type="number" min="1"
          max={gmLimits.segments} defaultValue={current?.segments ?? 6} /></label>
        <label className="check-field"><input name="public" type="checkbox" defaultChecked={current?.public} />
          {t('Mostrar relógio aos jogadores', 'Show clock to players')}</label>
        <label className="field">{t('Descrição', 'Description')}
          <textarea name="description" rows={2} maxLength={gmLimits.description} defaultValue={current?.description} /></label>
        <label className="field">{t('Consequência ao completar', 'Consequence when full')}
          <textarea name="consequence" rows={3} maxLength={gmLimits.description} defaultValue={current?.consequence} /></label>
        {current && <div className="gm-actions-row">
          <button type="button" className="gm-button" disabled={!current.filled} onClick={() => {
            modify(dialog.scope, current.id, (clock) => ({ ...clock, filled: 0 })); close()
          }}>{t('Reiniciar', 'Reset')}</button>
          <button type="button" className="gm-button" disabled={groups[dialog.scope].length >= gmLimits.clocks} onClick={() => {
            edit((list) => {
              const saved = list.find(({ id }) => id === current.id)
              if (!saved || list.length >= gmLimits.clocks) return list
              return [...list, { ...saved, id: nextGmId(list), archived: false, public: undefined,
                name: `${saved.name} · ${t('Cópia', 'Copy')}`.slice(0, gmLimits.name) }]
            }, dialog.scope, t('Duplicação de relógio', 'Clock duplication'))
            close()
          }}>{t('Duplicar relógio', 'Duplicate clock')}</button>
          <button type="button" className="gm-button" disabled={currentIndex <= 0} onClick={() => reorder(-1)}>
            <ArrowUp size={14} aria-hidden="true" />{t('Subir', 'Move up')}</button>
          <button type="button" className="gm-button" disabled={currentIndex >= siblings.length - 1} onClick={() => reorder(1)}>
            <ArrowDown size={14} aria-hidden="true" />{t('Descer', 'Move down')}</button>
          <button type="button" className="gm-button" onClick={() => {
            modify(dialog.scope, current.id, (clock) => ({ ...clock, archived: !clock.archived })); close()
          }}>{current.archived ? t('Reativar', 'Restore') : t('Arquivar', 'Archive')}</button>
        </div>}
      </form>
    </PlayDialog>}
  </section>
}
