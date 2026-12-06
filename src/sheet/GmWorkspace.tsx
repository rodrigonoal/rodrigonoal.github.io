import { useEffect, useId, useReducer, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { BookOpen, ChevronRight, Download, Minus, Plus, Search, Undo2, Upload } from 'lucide-react'
import { currentGmEncounter, currentGmSession, encounterSnapshot, gmBackup, gmLimits, gmRounds, gmStorageKey, initialGmTable,
  linkedToken, newEncounter, newSession, nextGmId, patchGmEncounter, patchGmSession, placeParticipant, readGmBackup } from '../domain/gm-table'
import type { EncounterEdit, GmHero, GmLink, GmTable, GmUnderlay } from '../domain/gm-table'
import { GmClocks } from './GmClocks'
import { addProfileEnemies, GmEnemies } from './GmEnemies'
import { GmGuide, GmLookup } from './GmGuide'
import { GmMap } from './GmMap'
import { GmHeroes } from './GmParticipants'
import { HelperText } from './HelperText'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'
import './gm.css'

type History = { scope: string; label: string; undo: (table: GmTable) => GmTable }
type State = { table: GmTable; history: History[]; preserveInvalid: boolean }
type Action = { change: (table: GmTable) => GmTable; history?: Omit<History, 'undo'>; clear?: boolean }
  | { import: GmTable } | { undo: History }

function readTable(): State {
  try {
    const saved = localStorage.getItem(gmStorageKey)
    if (saved !== null) {
      const table = readGmBackup(saved)
      return { table: table ?? initialGmTable(), history: [], preserveInvalid: !table }
    }
  } catch { /* The persistence banner reports a blocked or full local storage. */ }
  return { table: initialGmTable(), history: [], preserveInvalid: false }
}

function reducer(state: State, action: Action): State {
  if ('undo' in action) return { ...state, table: action.undo.undo(state.table), history: state.history.filter((entry) => entry !== action.undo) }
  if ('import' in action) return { table: action.import, history: [], preserveInvalid: false }
  const table = action.change(state.table)
  if (table === state.table) return state
  const history = action.history
  if (!history) return { ...state, table, history: action.clear ? [] : state.history }
  const previous = state.table
  const undo = (current: GmTable) => {
    if (history.scope === 'global') return { ...current, heroes: table.heroes === previous.heroes ? current.heroes : current.heroes.map((hero) => {
      const after = table.heroes.find(({ id }) => id === hero.id)
      const prior = previous.heroes.find(({ id }) => id === hero.id)
      return after !== prior && prior ? prior : hero
    }),
      clocks: table.clocks === previous.clocks ? current.clocks : previous.clocks }
    const [sessionId, encounterId] = history.scope.split(':').map(Number)
    const prior = previous.sessions.find(({ id }) => id === sessionId)
    const after = table.sessions.find(({ id }) => id === sessionId)
    if (!prior || !after) return current
    if (encounterId) {
      const original = prior.encounters.find(({ id }) => id === encounterId)
      return original ? patchGmEncounter(current, sessionId, encounterId, (item) => ({ ...original, notes: item.notes })) : current
    }
    return patchGmSession(current, sessionId, (session) => {
      const added = new Set(after.encounters.filter(({ id }) => !prior.encounters.some((item) => item.id === id)).map(({ id }) => id))
      const encounters = session.encounters.filter(({ id }) => !added.has(id))
      for (const original of prior.encounters) {
        if (!after.encounters.some(({ id }) => id === original.id) && !encounters.some(({ id }) => id === original.id)) encounters.push(original)
      }
      if (!encounters.length) return session
      return { ...session, encounters, name: prior.name !== after.name ? prior.name : session.name,
        clocks: prior.clocks !== after.clocks ? prior.clocks : session.clocks, time: prior.time !== after.time ? prior.time : session.time,
        activeEncounter: encounters.some(({ id }) => id === session.activeEncounter) ? session.activeEncounter : encounters[0].id }
    })
  }
  return { ...state, table, history: [...state.history.slice(-59), { ...history, undo }] }
}

export default function GmWorkspace({ view }: { view?: 'gm' | 'gm-guia' }) {
  const t = useT()
  const [state, dispatch] = useReducer(reducer, undefined, readTable)
  const [saved, setSaved] = useState(true)
  const [lookup, setLookup] = useState(false)
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupEntry, setLookupEntry] = useState<string>()
  const [backupOpen, setBackupOpen] = useState(false)
  const [backup, setBackup] = useState<GmTable>()
  const [backupError, setBackupError] = useState(false)
  const importedFile = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const formId = useId()
  const [nameDialog, setNameDialog] = useState<'session' | 'rename-session' | 'encounter' | 'rename-encounter'>()
  const [notice, setNotice] = useState('')
  const [confirmEncounter, setConfirmEncounter] = useState<'restore' | 'delete'>()
  const [notesScope, setNotesScope] = useState<'session' | 'encounter' | 'general'>('session')
  const encounterMenu = useRef<HTMLDetailsElement>(null)
  const sessionMenu = useRef<HTMLDetailsElement>(null)
  const { table, preserveInvalid } = state
  const session = currentGmSession(table)
  const encounter = currentGmEncounter(session)
  const sessionScope = String(session.id)
  const encounterScope = `${session.id}:${encounter.id}`
  const undo = [...state.history].reverse().find((entry) => [sessionScope, encounterScope, 'global'].includes(entry.scope))
  const edit = (change: (table: GmTable) => GmTable, scope?: string, label = t('Alteração da mesa', 'Table change')) =>
    dispatch({ change, history: scope ? { scope, label } : undefined })
  const editSession = (apply: Parameters<typeof patchGmSession>[2], undoable = false, label = t('Alteração da sessão', 'Session change')) =>
    edit((table) => patchGmSession(table, session.id, apply), undoable ? sessionScope : undefined, label)
  const editEncounter: EncounterEdit = (apply, undoable, label = t('Alteração do encontro', 'Encounter change')) =>
    edit((table) => patchGmEncounter(table, session.id, encounter.id, apply), undoable ? encounterScope : undefined, label)
  const saveUnderlay = (underlay?: GmUnderlay) => {
    if (preserveInvalid) return false
    const change = (current: GmTable) => patchGmEncounter(current, session.id, encounter.id, (item) => ({ ...item, underlay }))
    try { localStorage.setItem(gmStorageKey, gmBackup(change(table), false)) }
    catch { return false }
    edit(change, encounterScope, t('Imagem de fundo', 'Map background'))
    return true
  }

  useEffect(() => {
    if (preserveInvalid) return
    try {
      localStorage.setItem(gmStorageKey, gmBackup(table, false))
      setSaved(true)
    } catch { setSaved(false) }
  }, [table, preserveInvalid])
  const addCreature = (id: string, name: string, variant: number) => {
    if (encounter.enemies.length >= gmLimits.enemies) return
    editEncounter((current) => addProfileEnemies(current, id, name, 1, variant), true, t('Adição do Bestiário', 'Bestiary addition'))
    setNotice(t(`${name} adicionado a ${encounter.name || 'Encontro 1'}.`, `${name} added to ${encounter.name || 'Encounter 1'}.`))
  }
  const openLookup = (query = '', entry?: string) => { setLookupQuery(query); setLookupEntry(entry); setLookup(true) }
  const download = () => {
    const url = URL.createObjectURL(new Blob([gmBackup(table)], { type: 'application/json' }))
    const anchor = Object.assign(document.createElement('a'), { href: url, download: 'vagabond-mesa.json' })
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1_000)
  }
  const closeBackup = () => {
    importedFile.current++
    setBackupOpen(false); setBackup(undefined); setBackupError(false)
  }
  const selectBackup = async (file?: File) => {
    const request = ++importedFile.current
    setBackup(undefined); setBackupError(false)
    if (!file) return
    try {
      const imported = readGmBackup(await file.text())
      if (request === importedFile.current) { setBackup(imported); setBackupError(!imported) }
    } catch { if (request === importedFile.current) setBackupError(true) }
  }
  const submitName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    if (!name) return
    if (nameDialog === 'session') edit((table) => {
      const id = nextGmId(table.sessions)
      return { ...table, activeSession: id, sessions: [...table.sessions, newSession(id, name)] }
    })
    if (nameDialog === 'rename-session') editSession((session) => ({ ...session, name }), true)
    if (nameDialog === 'encounter') editSession((session) => {
      const id = session.nextEncounterId
      return { ...session, nextEncounterId: id + 1, activeEncounter: id, encounters: [...session.encounters, newEncounter(id, name)] }
    })
    if (nameDialog === 'rename-encounter') editEncounter((encounter) => ({ ...encounter, name }), true)
    setNameDialog(undefined)
  }
  const duplicate = (fromPrepared: boolean) => {
    editSession((session) => {
      const source = currentGmEncounter(session)
      const snapshot = fromPrepared ? source.prepared : encounterSnapshot(source)
      if (!snapshot || session.encounters.length >= gmLimits.encounters) return session
      const id = session.nextEncounterId
      const name = `${source.name || t('Encontro', 'Encounter')} · ${t('Cópia', 'Copy')}`.slice(0, gmLimits.name)
      return { ...session, nextEncounterId: id + 1, activeEncounter: id, encounters: [...session.encounters,
        { ...source, ...snapshot, underlay: snapshot.underlay, grid: snapshot.grid, id, name }] }
    })
    encounterMenu.current?.removeAttribute('open')
  }
  const changeHero = (id: number, patch: (hero: GmHero) => GmHero, label: string) => edit((table) => {
    const target = table.heroes.find((hero) => hero.id === id)
    if (!target) return table
    const next = patch(target)
    return next === target ? table : { ...table, heroes: table.heroes.map((hero) => hero === target ? next : hero) }
  }, 'global', label)
  const saveHero = (draft: Omit<GmHero, 'id'>, id?: number) => {
    if (id !== undefined) changeHero(id, (hero) => ({ ...hero, ...draft }), t('Edição de protagonista', 'Hero edit'))
    else edit((table) => table.heroes.length >= gmLimits.heroes ? table : { ...table, heroes: [...table.heroes, { ...draft, id: nextGmId(table.heroes) }] })
  }
  const deleteHero = (id: number) => {
    const removeLink = <T extends ReturnType<typeof encounterSnapshot>>(state: T): T => ({ ...state,
      heroIds: state.heroIds.filter((entry) => entry !== id), tokens: state.tokens.filter(({ heroId }) => heroId !== id) })
    dispatch({ clear: true, change: (table) => ({ ...table, heroes: table.heroes.filter((hero) => hero.id !== id),
      sessions: table.sessions.map((session) => ({ ...session, encounters: session.encounters.map((encounter) => ({
        ...removeLink(encounter), prepared: encounter.prepared && removeLink(encounter.prepared),
      })) })) }) })
  }
  if (view === 'gm-guia') return <GmGuide addCreature={addCreature} notice={notice} />
  if (view !== 'gm') return null
  return <main className="gm-workspace" id="gm" tabIndex={-1}>
    <header className="gm-header">
      <h1>{t('Mesa do Mestre', 'GM Table')}</h1>
      <div className="gm-actions-row">
        <button type="button" className="gm-button" onClick={() => openLookup()}><Search size={16} aria-hidden="true" />{t('Buscar', 'Search')}</button>
        <HelperText text={undo?.label}><button type="button" className="gm-button" disabled={!undo} onClick={() => {
          if (!undo) return
          dispatch({ undo }); setNotice('')
        }}><Undo2 size={16} aria-hidden="true" />{t('Desfazer', 'Undo')}</button></HelperText>
        <button type="button" className="gm-button" onClick={download}><Download size={16} aria-hidden="true" />{t('Backup da mesa', 'Table backup')}</button>
        <button type="button" className="gm-button" onClick={() => setBackupOpen(true)}><Upload size={16} aria-hidden="true" />{t('Importar mesa', 'Import table')}</button>
      </div>
    </header>
    {(!saved || preserveInvalid) && <p className="warning" role="alert">{preserveInvalid
      ? t('O registro local é incompatível e foi preservado. Importe um backup para substituí-lo.', 'The incompatible local record was preserved. Import a backup to replace it.')
      : t('O navegador não conseguiu salvar a mesa. Baixe um backup antes de sair.', 'The browser could not save the table. Download a backup before leaving.')}</p>}
    <div className="gm-toolbar">
      <div className="gm-session-control">
        <label className="field">{t('Sessão', 'Session')}<select value={session.id} onChange={(event) => {
          const id = Number(event.currentTarget.value)
          edit((table) => ({ ...table, activeSession: id }))
        }}>
          {table.sessions.map(({ id, name }) => <option key={id} value={id}>{name || t(`Sessão ${id}`, `Session ${id}`)}</option>)}
        </select></label>
        <details ref={sessionMenu} className="gm-toolbar-menu"><summary>{t('Sessões', 'Sessions')}</summary><div>
          <button type="button" className="gm-button" disabled={table.sessions.length >= gmLimits.sessions}
            onClick={() => { sessionMenu.current?.removeAttribute('open'); setNameDialog('session') }}>{t('Nova sessão', 'New session')}</button>
          <button type="button" className="gm-button"
            onClick={() => { sessionMenu.current?.removeAttribute('open'); setNameDialog('rename-session') }}>{t('Renomear sessão', 'Rename session')}</button>
        </div></details>
      </div>
      <div className="gm-session-control">
        <label className="field">{t('Encontro', 'Encounter')}<select value={encounter.id} onChange={(event) => {
          const id = Number(event.currentTarget.value)
          editSession((session) => ({ ...session, activeEncounter: id }))
        }}>
          {session.encounters.map(({ id, name }) => <option key={id} value={id}>{name || t(`Encontro ${id}`, `Encounter ${id}`)}</option>)}
        </select></label>
        <details ref={encounterMenu} className="gm-toolbar-menu"><summary>{t('Encontros', 'Encounters')}</summary><div>
          <button type="button" className="gm-button" disabled={session.encounters.length >= gmLimits.encounters}
            onClick={() => { encounterMenu.current?.removeAttribute('open'); setNameDialog('encounter') }}>{t('Novo encontro', 'New encounter')}</button>
          <button type="button" className="gm-button"
            onClick={() => { encounterMenu.current?.removeAttribute('open'); setNameDialog('rename-encounter') }}>{t('Renomear encontro', 'Rename encounter')}</button>
          <button type="button" className="gm-button" onClick={() => {
            editEncounter((current) => ({ ...current, prepared: encounterSnapshot(current) }), true)
            encounterMenu.current?.removeAttribute('open'); setNotice(t('Preparação salva.', 'Preparation saved.'))
          }}>{t('Salvar preparação', 'Save preparation')}</button>
          {encounter.prepared && <button type="button" className="gm-button" onClick={() => {
            encounterMenu.current?.removeAttribute('open'); setConfirmEncounter('restore')
          }}>{t('Restaurar preparação', 'Restore preparation')}</button>}
          <button type="button" className="gm-button" disabled={session.encounters.length >= gmLimits.encounters}
            onClick={() => duplicate(false)}>{t('Duplicar estado atual', 'Duplicate current state')}</button>
          {encounter.prepared && <button type="button" className="gm-button" disabled={session.encounters.length >= gmLimits.encounters}
            onClick={() => duplicate(true)}>{t('Duplicar preparação', 'Duplicate preparation')}</button>}
          <button type="button" className="gm-button" onClick={() => {
            encounterMenu.current?.removeAttribute('open'); setConfirmEncounter('delete')
          }}>{t('Excluir encontro', 'Delete encounter')}</button>
        </div></details>
      </div>
      <GmTime time={session.time} adjust={(unit, delta) => editSession((item) => {
        const value = Math.max(0, Math.min(gmLimits.number, item.time[unit] + delta))
        return value === item.time[unit] ? item : { ...item, time: { ...item.time, [unit]: value } }
      }, true, t('Contador de tempo', 'Time counter'))} />
    </div>
    <p className="gm-notice" role="status">{notice}</p>
    <div className="gm-board">
      <GmEncounterPanels key={encounterScope} encounter={encounter} heroes={table.heroes} edit={editEncounter} saveUnderlay={saveUnderlay}
        saveHero={saveHero} changeHero={changeHero} deleteHero={deleteHero} onMorale={() => openLookup('moral', 'conduzir-inimigos')} />
      <div className="gm-session-panels">
        <GmClocks clocks={session.clocks} general={table.clocks} edit={(apply, scope, label) => {
          if (scope === 'general') edit((table) => ({ ...table, clocks: apply(table.clocks) }), 'global', label)
          else editSession((current) => ({ ...current, clocks: apply(current.clocks) }), true, label)
        }} />
        <section className="gm-panel" aria-labelledby="gm-notes-heading">
          <details className="gm-notes" open><summary><h2 id="gm-notes-heading">{t('Notas', 'Notes')}</h2></summary>
            <div className="gm-notes-scopes" role="group" aria-label={t('Escopo das notas', 'Notes scope')}>
              {([['general', t('Gerais', 'General')], ['session', t('Sessão', 'Session')], ['encounter', t('Encontro', 'Encounter')]] as const).map(([scope, label]) =>
                <button key={scope} type="button" className="gm-button" aria-pressed={notesScope === scope} onClick={() => setNotesScope(scope)}>{label}</button>)}
            </div>
            <label className="field"><span className="sr-only">{notesScope === 'session' ? t('Anotações da sessão', 'Session notes')
              : notesScope === 'encounter' ? t('Anotações do encontro', 'Encounter notes') : t('Anotações gerais', 'General notes')}</span>
              <textarea rows={5} maxLength={gmLimits.notes} value={notesScope === 'session' ? session.notes : notesScope === 'encounter' ? encounter.notes : table.notes} onChange={(event) => {
                const notes = event.currentTarget.value
                if (notesScope === 'session') editSession((current) => ({ ...current, notes }))
                else if (notesScope === 'encounter') editEncounter((current) => ({ ...current, notes }))
                else edit((current) => ({ ...current, notes }))
              }} />
            </label>
          </details>
        </section>
        <section className="gm-panel" aria-labelledby="gm-quick-heading">
          <div className="gm-panel-heading"><h2 id="gm-quick-heading"><BookOpen size={18} aria-hidden="true" />{t('Consulta rápida', 'Quick reference')}</h2></div>
          <div className="gm-quick">
            {[[t('Reações', 'Reactions'), 'reação'], [t('Moral', 'Morale'), 'moral'], [t('Surpresa', 'Surprise'), 'surpresa'],
              [t('Encontros', 'Encounters'), 'encontro'], [t('Exploração', 'Exploration'), 'exploração'], [t('Viagem', 'Travel'), 'viagem'],
              [t('Armadilhas', 'Traps'), 'armadilhas'], [t('Tesouro', 'Treasure'), 'tesouro'], [t('Bestiário', 'Bestiary'), 'bestiário']].map(([label, query]) =>
              <button type="button" className="text-button" key={query} onClick={() => openLookup(query)}>{label}<ChevronRight size={14} aria-hidden="true" /></button>)}
          </div>
        </section>
      </div>
    </div>
    {confirmEncounter && <PlayDialog title={confirmEncounter === 'restore' ? t('Restaurar a preparação?', 'Restore preparation?') : t('Excluir o encontro?', 'Delete encounter?')}
      open onClose={() => setConfirmEncounter(undefined)} footer={<button className="button" type="button" onClick={() => {
        if (confirmEncounter === 'restore') editEncounter((current) => current.prepared
          ? { ...current, ...current.prepared, underlay: current.prepared.underlay, grid: current.prepared.grid } : current,
          true, t('Restauração de preparação', 'Preparation restoration'))
        else editSession((session) => {
          const remaining = session.encounters.filter(({ id }) => id !== encounter.id)
          const encounters = remaining.length ? remaining : [newEncounter(session.nextEncounterId)]
          return { ...session, encounters, nextEncounterId: session.nextEncounterId + Number(!remaining.length), activeEncounter: encounters[0].id }
        }, true, t('Exclusão de encontro', 'Encounter deletion'))
        setConfirmEncounter(undefined)
      }}>{confirmEncounter === 'restore' ? t('Restaurar', 'Restore') : t('Excluir', 'Delete')}</button>}>
      <p>{confirmEncounter === 'restore' ? t('Recupere os inimigos, marcadores e grade da preparação salva.', 'Recover the enemies, markers and grid from the saved preparation.')
        : t('Retire este encontro da sessão.', 'Remove this encounter from the session.')}</p>
    </PlayDialog>}
    {lookup && <PlayDialog title={t('Consulta da mesa', 'Table reference')} open wide onClose={() => setLookup(false)}>
      <GmLookup addCreature={addCreature} initialQuery={lookupQuery} initialEntry={lookupEntry} notice={notice} />
    </PlayDialog>}
    {nameDialog && <PlayDialog title={{
      session: t('Nova sessão', 'New session'), 'rename-session': t('Renomear sessão', 'Rename session'),
      encounter: t('Novo encontro', 'New encounter'), 'rename-encounter': t('Renomear encontro', 'Rename encounter'),
    }[nameDialog]} open onClose={() => setNameDialog(undefined)}
      footer={<button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={submitName}>
        <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name}
          defaultValue={nameDialog === 'rename-session' ? session.name : nameDialog === 'rename-encounter' ? encounter.name : ''} /></label>
      </form>
    </PlayDialog>}
    {backupOpen && <PlayDialog title={t('Importar mesa', 'Import table')} open onClose={closeBackup}
      footer={<button className="button" type="button" disabled={!backup} onClick={() => {
        if (!backup) return
        dispatch({ import: backup }); closeBackup(); setNotice(t('Mesa importada.', 'Table imported.'))
      }}>{t('Substituir mesa', 'Replace table')}</button>}>
      <div className="gm-form">
        <input ref={fileInput} hidden type="file" accept=".json,application/json" aria-label={t('Arquivo JSON da mesa', 'Table JSON file')}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void selectBackup(file)
          }} />
        <button type="button" className="gm-button" onClick={() => fileInput.current?.click()}>{t('Escolher arquivo JSON', 'Choose JSON file')}</button>
        {backupError && <p className="warning" role="alert">{t('O arquivo não é um backup válido da mesa.', 'The file is not a valid table backup.')}</p>}
        {backup && <div role="status">
          <strong>{t('Backup válido', 'Valid backup')}</strong>
          <p>{t(`${backup.sessions.length} sessões · ${backup.sessions.reduce((total, item) => total + item.encounters.length, 0)} encontros · ${backup.heroes.length} protagonistas`,
            `${backup.sessions.length} sessions · ${backup.sessions.reduce((total, item) => total + item.encounters.length, 0)} encounters · ${backup.heroes.length} heroes`)}</p>
          <p>{t('Confirme para substituir a mesa atual.', 'Confirm to replace the current table.')}</p>
        </div>}
      </div>
    </PlayDialog>}
  </main>
}

function GmTime({ time, adjust }: { time: ReturnType<typeof currentGmEncounter>['time']; adjust: (unit: typeof gmRounds[number], delta: number) => void }) {
  const t = useT()
  const labels = { round: t('Rodada', 'Round'), scene: t('Cena', 'Scene'), shift: t('Jornada', 'Shift') }
  return <div className="gm-time" aria-label={t('Contadores manuais', 'Manual counters')}>
    {gmRounds.map((unit) => {
      return <div key={unit} role="group" aria-label={labels[unit]}>
        <strong>{labels[unit]}</strong>
        <div><button className="gm-button" type="button" disabled={time[unit] === 0} onClick={() => adjust(unit, -1)}
          aria-label={t(`Diminuir ${labels[unit]}`, `Decrease ${labels[unit]}`)}><Minus size={13} aria-hidden="true" /></button>
          <output>{time[unit]}</output>
          <button className="gm-button" type="button" disabled={time[unit] >= gmLimits.number} onClick={() => adjust(unit, 1)}
            aria-label={t(`Aumentar ${labels[unit]}`, `Increase ${labels[unit]}`)}><Plus size={13} aria-hidden="true" /></button>
        </div>
      </div>
    })}
  </div>
}

function GmEncounterPanels({ encounter, heroes, edit, saveUnderlay, saveHero, changeHero, deleteHero, onMorale }: {
  encounter: ReturnType<typeof currentGmEncounter>; heroes: GmHero[]; edit: EncounterEdit
  saveUnderlay: (image?: GmUnderlay) => boolean
  saveHero: (draft: Omit<GmHero, 'id'>, id?: number) => void; changeHero: (id: number, patch: (hero: GmHero) => GmHero, label: string) => void
  deleteHero: (id: number) => void; onMorale: () => void
}) {
  const t = useT()
  const [selected, setSelected] = useState<GmLink | { type: 'marker'; id: number }>()
  const [placement, setPlacement] = useState<GmLink>()
  const mapSection = useRef<HTMLDivElement>(null)
  const roster = useRef<HTMLDivElement>(null)
  const marker = selected?.type === 'marker' ? selected.id : selected && linkedToken(encounter, selected)?.id
  const pending = placement && (placement.type === 'hero' ? heroes : encounter.enemies).find(({ id }) => id === placement.id)
  const findCard = (link: GmLink) => roster.current?.querySelector<HTMLElement>(`[data-participant="${link.type}-${link.id}"]`)
  const chooseFromMap = (link: GmLink) => {
    setSelected(link)
    requestAnimationFrame(() => {
      const card = findCard(link)
      const list = card?.closest('.gm-participant-list')
      if (!card || !list) return
      const offset = card.getBoundingClientRect().top - list.getBoundingClientRect().top
      if (offset < 0 || offset > list.clientHeight - 38) list.scrollTop += offset
    })
  }
  const selectCreature = (id?: number) => { setSelected(id === undefined ? undefined : { type: 'creature', id }); setPlacement(undefined) }
  const place = (link: GmLink) => {
    setSelected(link)
    setPlacement(linkedToken(encounter, link) ? undefined : link)
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 44rem)').matches) mapSection.current?.scrollIntoView({ block: 'start' })
    })
  }
  return <>
    <div className="gm-roster-panels" ref={roster}>
      <GmHeroes heroes={heroes} encounter={encounter} selected={selected?.type === 'hero' ? selected.id : undefined}
        select={(id) => { setSelected((current) => current?.type === 'hero' && current.id === id ? undefined : { type: 'hero', id }); setPlacement(undefined) }}
        save={saveHero} change={changeHero} remove={(id) => { setSelected(undefined); setPlacement(undefined); deleteHero(id) }} place={place}
        toggle={(id) => edit((current) => current.heroIds.includes(id) ? {
          ...current, heroIds: current.heroIds.filter((item) => item !== id), tokens: current.tokens.filter(({ heroId }) => heroId !== id),
        } : { ...current, heroIds: [...current.heroIds, id] }, true, t('Presença no encontro', 'Encounter attendance'))} />
      <GmEnemies encounter={encounter} edit={edit} selected={selected?.type === 'creature' ? selected.id : undefined} onSelect={selectCreature}
        onPlace={(id) => place({ type: 'creature', id })} onMorale={onMorale} />
      <GmEnemies encounter={encounter} edit={edit} selected={selected?.type === 'creature' ? selected.id : undefined} onSelect={selectCreature}
        onPlace={(id) => place({ type: 'creature', id })} onMorale={onMorale} npc />
    </div>
    <div className="gm-map-region" ref={mapSection}>
      <GmMap encounter={encounter} heroes={heroes} edit={edit} saveUnderlay={saveUnderlay} selected={marker} placement={pending?.name}
        onInspect={selected && selected.type !== 'marker' ? () => requestAnimationFrame(() => findCard(selected)?.scrollIntoView({ block: 'nearest' })) : undefined}
        cancelPlacement={() => setPlacement(undefined)} onPlace={(x, y) => {
          if (!placement) return
          edit((encounter) => placeParticipant(encounter, placement, x, y), true, t('Posicionamento no mapa', 'Map placement'))
          setPlacement(undefined)
        }} onHeroAppearance={(id, patch) => changeHero(id, (hero) => ({ ...hero, color: patch.color, symbol: patch.symbol }), t('Marcador de protagonista', 'Hero marker'))}
        onSelect={(id) => {
          const token = encounter.tokens.find((token) => token.id === id)
          if (!token) {
            if (id !== undefined) setSelected({ type: 'marker', id })
            else if (selected?.type === 'marker') setSelected(undefined)
            return
          }
          if (token.heroId !== undefined) chooseFromMap({ type: 'hero', id: token.heroId })
          else if (token.enemyId !== undefined) chooseFromMap({ type: 'creature', id: token.enemyId })
          else setSelected({ type: 'marker', id: token.id })
        }} />
    </div>
  </>
}
