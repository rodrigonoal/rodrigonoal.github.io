import { useCallback, useEffect, useId, useMemo, useReducer, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { BookOpen, ChevronRight, Download, Ellipsis, Maximize2, Minimize2, Minus, Plus, Redo2, Search, Settings2, Star, Undo2, Upload } from 'lucide-react'
import { gmCreatureById } from '../catalog/gm-creatures'
import { gmRules, gmRuleTables } from '../catalog/gm-rules'
import { currentGmEncounter, currentGmSession, decodeGmArchive, encounterSnapshot, gmArchiveImageIds, gmBackup, gmLimits, gmRounds,
  gmStorageKey, initialGmTable, linkedToken, newEncounter, newSession, nextGmId, parseGmArchive, patchGmEncounter, patchGmSession,
  placeParticipant, readGmBackup, restoreEncounterSnapshot } from '../domain/gm-table'
import type { EncounterEdit, GmGridStyle, GmHero, GmLink, GmMapAsset, GmTable, GmToken, GmUnderlay } from '../domain/gm-table'
import { addGmImage, deleteGmImageAsset, gmMapAssetInUse, migrateGmImages, readGmStoredTable, saveGmImageAssets, verifyGmImageAssets, writeGmTable } from '../domain/gm-map-library'
import { gmHistoryEntry } from '../domain/gm-history'
import type { GmHistoryEntry } from '../domain/gm-history'
import type { GmPresentationCamera } from '../domain/gm-presentation'
import { GmClocks } from './GmClocks'
import { addProfileEnemies, GmEnemies } from './GmEnemies'
import { GmGuide, GmLookup } from './GmGuide'
import { GmMap } from './GmMap'
import { GmHeroes } from './GmParticipants'
import { GmDeskBoard } from './GmDeskLayout'
import { GmParticipantInspector } from './GmParticipantInspector'
import { GmPresentationControls, useGmPresentation } from './GmPresentation'
import { GmCounters } from './GmCounters'
import { gmColorMode, setGmColorMode } from './gm-display'
import { HelperText } from './HelperText'
import { PlayDialog } from './PlayDialog'
import { displayName, useLanguage, useT } from './language'
import './gm.css'

type State = { table: GmTable; history: GmHistoryEntry[]; future: GmHistoryEntry[]; preserveInvalid: boolean;
  reading?: { archive: unknown; inlineTable?: GmTable } }
type Action = { change: (table: GmTable) => GmTable; history?: Pick<GmHistoryEntry, 'scope' | 'label'>; clear?: boolean }
  | { import: GmTable } | { loaded?: GmTable; kind: 'loaded' } | { undo: GmHistoryEntry } | { redo: GmHistoryEntry }

const hasInlineImages = (table: GmTable) => table.sessions.some(({ encounters }) => encounters.some(({ underlay, prepared }) =>
  underlay && !underlay.assetId || prepared?.underlay && !prepared.underlay.assetId))

function readTable(): State {
  try {
    const saved = localStorage.getItem(gmStorageKey)
    if (saved !== null) {
      const archive = parseGmArchive(saved)
      if (gmArchiveImageIds(archive).length) return { table: initialGmTable(), history: [], future: [], preserveInvalid: false, reading: { archive } }
      const table = decodeGmArchive(archive)
      return { table: table ?? initialGmTable(), history: [], future: [], preserveInvalid: !table,
        reading: table && hasInlineImages(table) ? { archive, inlineTable: table } : undefined }
    }
  } catch { /* The persistence banner reports a blocked or full local storage. */ }
  return { table: initialGmTable(), history: [], future: [], preserveInvalid: false }
}

function reducer(state: State, action: Action): State {
  if ('undo' in action) return { ...state, table: action.undo.undo(state.table),
    history: state.history.filter((entry) => entry !== action.undo), future: [...state.future, action.undo] }
  if ('redo' in action) return { ...state, table: action.redo.redo(state.table),
    history: [...state.history.slice(-59), action.redo], future: state.future.filter((entry) => entry !== action.redo) }
  if ('import' in action) return { table: action.import, history: [], future: [], preserveInvalid: false }
  if ('kind' in action) return { table: action.loaded ?? initialGmTable(), history: [], future: [], preserveInvalid: !action.loaded }
  const table = action.change(state.table)
  if (table === state.table) return state
  const history = action.history
  if (!history) return { ...state, table, history: action.clear ? [] : state.history, future: action.clear ? [] : state.future }
  return { ...state, table, history: [...state.history.slice(-59), gmHistoryEntry(history.scope, history.label, state.table, table)], future: [] }
}

export default function GmWorkspace({ view }: { view?: 'gm' | 'gm-guia' }) {
  const t = useT()
  const language = useLanguage()
  const [state, dispatch] = useReducer(reducer, undefined, readTable)
  const [saved, setSaved] = useState(true)
  const [lookup, setLookup] = useState(false)
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupEntry, setLookupEntry] = useState<string>()
  const [backupOpen, setBackupOpen] = useState(false)
  const [backup, setBackup] = useState<GmTable>()
  const [backupError, setBackupError] = useState<'invalid' | 'storage'>()
  const [backupReading, setBackupReading] = useState(false)
  const [backupSaving, setBackupSaving] = useState(false)
  const importedFile = useRef<AbortController>(undefined)
  const fileInput = useRef<HTMLInputElement>(null)
  const formId = useId()
  const [nameDialog, setNameDialog] = useState<'session' | 'rename-session' | 'encounter' | 'rename-encounter'>()
  const [notice, setNotice] = useState('')
  const [confirmEncounter, setConfirmEncounter] = useState<'restore' | 'delete'>()
  const [notesScope, setNotesScope] = useState<'session' | 'encounter' | 'general'>('session')
  const [notesExpanded, setNotesExpanded] = useState(false)
  const [notesQuery, setNotesQuery] = useState('')
  const [noteMatch, setNoteMatch] = useState('')
  const noteText = useRef<HTMLTextAreaElement>(null)
  const encounterMenu = useRef<HTMLDetailsElement>(null)
  const sessionMenu = useRef<HTMLDetailsElement>(null)
  const { table, preserveInvalid } = state
  const persistedTable = useRef<GmTable>(undefined)
  const latestTable = useRef(table)
  latestTable.current = table
  const session = currentGmSession(table)
  const encounter = currentGmEncounter(session)
  const publicClocks = useMemo(() => [...table.clocks, ...session.clocks, ...(encounter.clocks ?? [])], [table.clocks, session.clocks, encounter.clocks])
  const presentation = useGmPresentation({ encounter, heroes: table.heroes, clocks: publicClocks })
  const favoriteIds = table.favorites ?? []
  const canCreateEncounter = session.encounters.length < gmLimits.encounters && session.nextEncounterId < Number.MAX_SAFE_INTEGER
  const sessionScope = String(session.id)
  const encounterScope = `${session.id}:${encounter.id}`
  const undo = [...state.history].reverse().find((entry) => [sessionScope, encounterScope, 'global'].includes(entry.scope))
  const redo = [...state.future].reverse().find((entry) => [sessionScope, encounterScope, 'global'].includes(entry.scope))
  const edit = useCallback((change: (table: GmTable) => GmTable, scope?: string, label = t('Alteração da mesa', 'Table change')) =>
    dispatch({ change, history: scope ? { scope, label } : undefined }), [t])
  const editSession = (apply: Parameters<typeof patchGmSession>[2], undoable = false, label = t('Alteração da sessão', 'Session change')) =>
    edit((table) => patchGmSession(table, session.id, apply), undoable ? sessionScope : undefined, label)
  const editEncounter = useCallback<EncounterEdit>((apply, undoable, label = t('Alteração do encontro', 'Encounter change')) =>
    edit((table) => patchGmEncounter(table, session.id, encounter.id, apply), undoable ? encounterScope : undefined, label),
  [edit, session.id, encounter.id, encounterScope, t])
  const defaultMapName = (index: number) => t(`Mapa ${index}`, `Map ${index}`)
  const saveUnderlay = async (underlay?: GmUnderlay, gridStyle?: GmGridStyle, fileName?: string) => {
    if (preserveInvalid) return false
    try {
      const result = underlay && await addGmImage(latestTable.current, underlay, fileName || defaultMapName((table.mapLibrary?.length ?? 0) + 1))
      if (result?.added) await saveGmImageAssets([result.added])
      const change = (current: GmTable) => {
        const next = patchGmEncounter(current, session.id, encounter.id, (item) => ({ ...item, underlay: result?.image,
          gridStyle: gridStyle ?? item.gridStyle }))
        return result ? { ...next, mapLibrary: result.library } : next
      }
      writeGmTable(change(latestTable.current))
      edit(change, encounterScope, t('Imagem de fundo', 'Map background'))
      return true
    } catch { return false }
  }
  const renameMapAsset = (id: string, name: string) => edit((current) => ({ ...current,
    mapLibrary: current.mapLibrary?.map((asset) => asset.id === id ? { ...asset, name } : asset) }))
  const deleteMapAsset = async (id: string) => {
    const current = latestTable.current
    if (preserveInvalid || gmMapAssetInUse(current, id)) return false
    const change = (table: GmTable) => ({ ...table, mapLibrary: table.mapLibrary?.filter((item) => item.id !== id) })
    try { writeGmTable(change(current)) }
    catch { return false }
    dispatch({ change, clear: true })
    try { await deleteGmImageAsset(id) } catch { /* The unlinked cache entry can be overwritten by a future import. */ }
    return true
  }

  useEffect(() => {
    const reading = state.reading
    if (!reading) return
    let active = true
    const load = async () => {
      let restored: GmTable | undefined
      try {
        restored = reading.inlineTable ?? await readGmStoredTable(reading.archive)
        if (restored && hasInlineImages(restored)) {
          const migrated = await migrateGmImages(restored, defaultMapName)
          await saveGmImageAssets(migrated.added)
          if (active) {
            writeGmTable(migrated.table)
            persistedTable.current = migrated.table
            restored = migrated.table
          }
        }
      } catch { /* A decoded legacy record can still open with its embedded images. */ }
      if (active) dispatch({ kind: 'loaded', loaded: restored })
    }
    void load()
    return () => { active = false }
  }, [state.reading])

  useEffect(() => {
    if (preserveInvalid || state.reading) return
    try {
      if (persistedTable.current !== table) {
        writeGmTable(table)
        persistedTable.current = table
      }
      setSaved(true)
    } catch { setSaved(false) }
  }, [table, preserveInvalid, state.reading])
  const addCreature = (id: string, name: string, variant: number) => {
    if (encounter.enemies.length >= gmLimits.enemies) return
    editEncounter((current) => addProfileEnemies(current, id, name, 1, variant), true, t('Adição do Bestiário', 'Bestiary addition'))
    setNotice(t(`${name} adicionado a ${encounter.name || 'Encontro 1'}.`, `${name} added to ${encounter.name || 'Encounter 1'}.`))
  }
  const openLookup = useCallback((query = '', entry?: string) => { setLookupQuery(query); setLookupEntry(entry); setLookup(true) }, [])
  const openMorale = useCallback(() => openLookup('moral', 'conduzir-inimigos'), [openLookup])
  const toggleFavorite = (id: string) => edit((table) => {
    const list = table.favorites ?? []
    if (list.includes(id)) return { ...table, favorites: list.filter((entry) => entry !== id) }
    return list.length < gmLimits.favorites ? { ...table, favorites: [...list, id] } : table
  })
  const searchNotes = () => {
    const textarea = noteText.current
    const query = notesQuery.trim().toLocaleLowerCase(language)
    if (!textarea || !query) return
    const value = textarea.value.toLocaleLowerCase(language)
    const next = value.indexOf(query, textarea.selectionEnd)
    const position = next === -1 ? value.indexOf(query) : next
    if (position === -1) { setNoteMatch(t('Nenhum resultado nestas notas.', 'No match in these notes.')); return }
    setNoteMatch('')
    textarea.focus()
    textarea.setSelectionRange(position, position + query.length)
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([gmBackup(table)], { type: 'application/json' }))
    const anchor = Object.assign(document.createElement('a'), { href: url, download: 'vagabond-mesa.json' })
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1_000)
  }
  const closeBackup = () => {
    importedFile.current?.abort()
    setBackupOpen(false); setBackup(undefined); setBackupError(undefined); setBackupReading(false)
  }
  useEffect(() => () => importedFile.current?.abort(), [])
  const selectBackup = async (file?: File) => {
    importedFile.current?.abort()
    setBackup(undefined); setBackupError(undefined)
    setBackupReading(Boolean(file))
    if (!file) return
    const request = new AbortController()
    importedFile.current = request
    try {
      const contents = await file.text()
      if (request.signal.aborted) return
      const decoded = readGmBackup(contents)
      const imported = decoded && await verifyGmImageAssets(decoded.mapLibrary, request.signal) ? decoded : undefined
      if (!request.signal.aborted) { setBackup(imported); setBackupError(imported ? undefined : 'invalid') }
    } catch { if (!request.signal.aborted) setBackupError('invalid') }
    finally {
      if (!request.signal.aborted) {
        importedFile.current = undefined
        setBackupReading(false)
      }
    }
  }
  const importBackup = async () => {
    if (!backup || backupSaving) return
    setBackupSaving(true)
    try {
      const imported = hasInlineImages(backup) ? (await migrateGmImages(backup, defaultMapName)).table : backup
      await saveGmImageAssets(imported.mapLibrary ?? [])
      writeGmTable(imported)
      persistedTable.current = imported
      dispatch({ import: imported }); closeBackup(); setNotice(t('Mesa importada.', 'Table imported.'))
    } catch { setBackupError('storage') }
    finally { setBackupSaving(false) }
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
      if (session.nextEncounterId >= Number.MAX_SAFE_INTEGER) return session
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
      if (!snapshot || session.encounters.length >= gmLimits.encounters || session.nextEncounterId >= Number.MAX_SAFE_INTEGER) return session
      const id = session.nextEncounterId
      const name = `${source.name || t('Encontro', 'Encounter')} · ${t('Cópia', 'Copy')}`.slice(0, gmLimits.name)
      return { ...session, nextEncounterId: id + 1, activeEncounter: id, encounters: [...session.encounters,
        { ...restoreEncounterSnapshot(source, snapshot), id, name }] }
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
  const changeHeroToken = (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>, apply: Parameters<EncounterEdit>[0]) => {
    edit((table) => patchGmEncounter({ ...table, heroes: table.heroes.map((hero) => hero.id === id ? { ...hero, ...appearance } : hero) },
      session.id, encounter.id, apply), encounterScope, t('Marcador de protagonista', 'Hero marker'))
  }
  const moveHero = (id: number, neighborId: number) => edit((current) => {
    const hero = current.heroes.find((item) => item.id === id)
    const other = current.heroes.find((item) => item.id === neighborId)
    if (!hero || !other || (hero.group ?? '') !== (other.group ?? '')) return current
    return { ...current, heroes: current.heroes.map((item) => item === hero ? other : item === other ? hero : item) }
  }, 'global', t('Ordem dos protagonistas', 'Hero order'))
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const deleteHero = (id: number) => {
    const removeLink = <T extends ReturnType<typeof encounterSnapshot>>(state: T): T => ({ ...state,
      heroIds: state.heroIds.filter((entry) => entry !== id), tokens: state.tokens.filter(({ heroId }) => heroId !== id),
      acted: state.acted && { ...state.acted, heroIds: state.acted.heroIds.filter((entry) => entry !== id) } })
    dispatch({ clear: true, change: (table) => ({ ...table, heroes: table.heroes.filter((hero) => hero.id !== id),
      sessions: table.sessions.map((session) => ({ ...session, encounters: session.encounters.map((encounter) => ({
        ...removeLink(encounter), prepared: encounter.prepared && removeLink(encounter.prepared),
      })) })) }) })
  }
  if (state.reading && view) return <main className="gm-workspace" aria-busy="true"><h1>{t('Mesa do Mestre', 'GM Table')}</h1>
    <p role="status">{t('Carregando os mapas da mesa…', 'Loading table maps…')}</p></main>
  return <>{view === 'gm-guia' && <GmGuide addCreature={addCreature} notice={notice} />}
  <main className="gm-workspace" id="gm" tabIndex={-1} hidden={view !== 'gm'} onKeyDown={(event) => {
    if (event.defaultPrevented || event.altKey || !(event.target instanceof HTMLElement) ||
      event.target.closest('input,textarea,select,[contenteditable="true"],[role="dialog"]')) return
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      const item = event.shiftKey ? redo : undo
      if (item) { event.preventDefault(); dispatch(event.shiftKey ? { redo: item } : { undo: item }) }
    } else if (!event.ctrlKey && !event.metaKey && event.key === '/') {
      event.preventDefault(); openLookup()
    }
  }}>
    <header className="gm-header">
      <h1>{t('Mesa do Mestre', 'GM Table')}</h1>
      <div className="gm-actions-row">
        <button type="button" className="gm-button" onClick={() => openLookup()}><Search size={16} aria-hidden="true" />{t('Buscar', 'Search')}</button>
        <HelperText text={undo?.label ?? t('Desfazer', 'Undo')}><button type="button" className="gm-button gm-header-icon"
          aria-label={t('Desfazer', 'Undo')} disabled={!undo} onClick={() => {
          if (!undo) return
          dispatch({ undo }); setNotice('')
        }}><Undo2 size={16} aria-hidden="true" /></button></HelperText>
        <HelperText text={redo?.label ?? t('Refazer', 'Redo')}><button type="button" className="gm-button gm-header-icon"
          aria-label={t('Refazer', 'Redo')} disabled={!redo} onClick={() => {
          if (redo) { dispatch({ redo }); setNotice('') }
        }}><Redo2 size={16} aria-hidden="true" /></button></HelperText>
        <GmPresentationControls presentation={presentation} />
        <HelperText text={t('Backup da mesa', 'Table backup')}><button type="button" className="gm-button gm-header-icon" onClick={download}
          aria-label={t('Backup da mesa', 'Table backup')}><Download size={16} aria-hidden="true" /></button></HelperText>
        <HelperText text={t('Importar mesa', 'Import table')}><button type="button" className="gm-button gm-header-icon"
          aria-label={t('Importar mesa', 'Import table')} onClick={() => setBackupOpen(true)}><Upload size={16} aria-hidden="true" /></button></HelperText>
        <details className="gm-toolbar-menu gm-header-settings"><summary aria-label={t('Configurações da mesa', 'Table settings')}>
          <Settings2 size={16} aria-hidden="true" />
        </summary><div>
          <button type="button" className="gm-button" onClick={() => setGmColorMode(gmColorMode() === 'dark' ? 'light' : 'dark')}>
            {gmColorMode() === 'dark' ? t('Tema claro', 'Light mode') : t('Tema escuro', 'Dark mode')}
          </button>
          <button type="button" className="gm-button" onClick={(event) => {
            event.currentTarget.closest('details')?.removeAttribute('open'); setShortcutsOpen(true)
          }}>{t('Atalhos de teclado', 'Keyboard shortcuts')}</button>
        </div></details>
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
        <details ref={sessionMenu} className="gm-toolbar-menu"><summary aria-label={t('Sessões', 'Sessions')}>
          <span>{t('Sessões', 'Sessions')}</span><Ellipsis size={17} className="gm-compact-menu-icon" aria-hidden="true" />
        </summary><div>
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
        <details ref={encounterMenu} className="gm-toolbar-menu"><summary aria-label={t('Encontros', 'Encounters')}>
          <span>{t('Encontros', 'Encounters')}</span><Ellipsis size={17} className="gm-compact-menu-icon" aria-hidden="true" />
        </summary><div>
          <button type="button" className="gm-button" disabled={!canCreateEncounter}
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
          <button type="button" className="gm-button" disabled={!canCreateEncounter}
            onClick={() => duplicate(false)}>{t('Duplicar estado atual', 'Duplicate current state')}</button>
          {encounter.prepared && <button type="button" className="gm-button" disabled={!canCreateEncounter}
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
    <GmEncounterPanels key={encounterScope} encounter={encounter} heroes={table.heroes} edit={editEncounter} saveUnderlay={saveUnderlay}
        onCameraChange={presentation.reportCamera} onMoveHero={moveHero} onHeroTokenChange={changeHeroToken}
        mapLibrary={table.mapLibrary} mapAssetInUse={(id) => gmMapAssetInUse(table, id)} renameMapAsset={renameMapAsset} deleteMapAsset={deleteMapAsset}
        saveHero={saveHero} changeHero={changeHero} deleteHero={deleteHero} onMorale={openMorale}
        sidebar={<>
        <GmClocks clocks={session.clocks} general={table.clocks} encounter={encounter.clocks ?? []} edit={(apply, scope, label) => {
          if (scope === 'general') edit((table) => ({ ...table, clocks: apply(table.clocks) }), 'global', label)
          else if (scope === 'encounter') editEncounter((item) => ({ ...item, clocks: apply(item.clocks ?? []) }), true, label)
          else editSession((current) => ({ ...current, clocks: apply(current.clocks) }), true, label)
        }} />
        <section className="gm-panel" aria-labelledby="gm-counters-heading">
          <div className="gm-panel-heading"><h2 id="gm-counters-heading">{t('Contadores', 'Counters')}</h2></div>
          <GmCounters counters={session.counters ?? []} title={t('Sessão', 'Session')} compact onChange={(apply) =>
            editSession((current) => ({ ...current, counters: apply(current.counters ?? []) }), true, t('Contador da sessão', 'Session counter'))} />
          <GmCounters counters={encounter.counters ?? []} title={t('Encontro', 'Encounter')} compact onChange={(apply) =>
            editEncounter((current) => ({ ...current, counters: apply(current.counters ?? []) }), true, t('Contador do encontro', 'Encounter counter'))} />
        </section>
        <section className="gm-panel" aria-labelledby="gm-notes-heading">
          <details className="gm-notes" open><summary><h2 id="gm-notes-heading">{t('Notas', 'Notes')}</h2></summary>
            <div className="gm-notes-scopes" role="group" aria-label={t('Escopo das notas', 'Notes scope')}>
              {([['general', t('Gerais', 'General')], ['session', t('Sessão', 'Session')], ['encounter', t('Encontro', 'Encounter')]] as const).map(([scope, label]) =>
                <button key={scope} type="button" className="gm-button" aria-pressed={notesScope === scope} onClick={() => {
                  setNotesScope(scope); setNoteMatch('')
                }}>{label}</button>)}
            </div>
            <div className="gm-notes-tools">
              <form className="gm-notes-search" onSubmit={(event) => { event.preventDefault(); searchNotes() }}>
                <input type="search" value={notesQuery} aria-label={t('Buscar nestas notas', 'Search these notes')}
                  placeholder={t('Buscar notas', 'Search notes')} onChange={(event) => { setNotesQuery(event.currentTarget.value); setNoteMatch('') }} />
                <button type="submit" className="gm-button gm-header-icon" disabled={!notesQuery.trim()} aria-label={t('Buscar próximo trecho', 'Find next match')}>
                  <Search size={14} aria-hidden="true" /></button>
              </form>
              <HelperText text={notesExpanded ? t('Reduzir notas', 'Shrink notes') : t('Expandir notas', 'Expand notes')}>
                <button type="button" className="gm-button gm-header-icon" aria-label={t('Expandir notas', 'Expand notes')}
                  aria-pressed={notesExpanded} onClick={() => setNotesExpanded(!notesExpanded)}>
                  {notesExpanded ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
                </button>
              </HelperText>
            </div>
            {noteMatch && <p className="quiet" role="status">{noteMatch}</p>}
            <label className="field"><span className="sr-only">{notesScope === 'session' ? t('Anotações da sessão', 'Session notes')
              : notesScope === 'encounter' ? t('Anotações do encontro', 'Encounter notes') : t('Anotações gerais', 'General notes')}</span>
              <textarea ref={noteText} rows={notesExpanded ? 12 : 5} maxLength={gmLimits.notes} value={notesScope === 'session' ? session.notes : notesScope === 'encounter' ? encounter.notes : table.notes} onChange={(event) => {
                const notes = event.currentTarget.value
                if (notesScope === 'session') editSession((current) => ({ ...current, notes }))
                else if (notesScope === 'encounter') editEncounter((current) => ({ ...current, notes }))
                else edit((current) => ({ ...current, notes }))
              }} />
            </label>
            <small className="quiet">{saved && !preserveInvalid ? t('Salvo neste navegador', 'Saved in this browser') : t('Salvamento indisponível', 'Saving unavailable')}</small>
          </details>
        </section>
        <section className="gm-panel" aria-labelledby="gm-quick-heading">
          <div className="gm-panel-heading"><h2 id="gm-quick-heading"><BookOpen size={18} aria-hidden="true" />{t('Consulta rápida', 'Quick reference')}</h2></div>
          <div className="gm-quick">
            {favoriteIds.map((id) => {
              const entry = gmCreatureById.get(id)
              const title = entry ? displayName(language, entry) : [...gmRules, ...gmRuleTables].find((item) => item.id === id)?.title[language === 'en' ? 1 : 0]
              return title && <button className="text-button" type="button" key={`favorite:${id}`} onClick={() => openLookup('', id)}>
                <span><Star size={13} aria-hidden="true" /> {title}</span><ChevronRight size={14} aria-hidden="true" /></button>
            })}
            {[[t('Reações', 'Reactions'), 'reação'], [t('Moral', 'Morale'), 'moral'], [t('Surpresa', 'Surprise'), 'surpresa'],
              [t('Encontros', 'Encounters'), 'encontro'], [t('Exploração', 'Exploration'), 'exploração'], [t('Viagem', 'Travel'), 'viagem'],
              [t('Armadilhas', 'Traps'), 'armadilhas'], [t('Tesouro', 'Treasure'), 'tesouro'], [t('Bestiário', 'Bestiary'), 'bestiário']].map(([label, query]) =>
              <button type="button" className="text-button" key={query} onClick={() => openLookup(query)}>{label}<ChevronRight size={14} aria-hidden="true" /></button>)}
          </div>
        </section>
        </>} />
    {confirmEncounter && <PlayDialog title={confirmEncounter === 'restore' ? t('Restaurar a preparação?', 'Restore preparation?') : t('Excluir o encontro?', 'Delete encounter?')}
      open onClose={() => setConfirmEncounter(undefined)} footer={<button className="button" type="button" onClick={() => {
        if (confirmEncounter === 'restore') editEncounter((current) => current.prepared ? restoreEncounterSnapshot(current, current.prepared) : current,
          true, t('Restauração de preparação', 'Preparation restoration'))
        else editSession((session) => {
          const remaining = session.encounters.filter(({ id }) => id !== encounter.id)
          if (!remaining.length && session.nextEncounterId >= Number.MAX_SAFE_INTEGER) return session
          const encounters = remaining.length ? remaining : [newEncounter(session.nextEncounterId)]
          return { ...session, encounters, nextEncounterId: session.nextEncounterId + Number(!remaining.length), activeEncounter: encounters[0].id }
        }, true, t('Exclusão de encontro', 'Encounter deletion'))
        setConfirmEncounter(undefined)
      }}>{confirmEncounter === 'restore' ? t('Restaurar', 'Restore') : t('Excluir', 'Delete')}</button>}>
      <p>{confirmEncounter === 'restore' ? t('Recupere os inimigos, marcadores e grade da preparação salva.', 'Recover the enemies, markers and grid from the saved preparation.')
        : t('Retire este encontro da sessão.', 'Remove this encounter from the session.')}</p>
    </PlayDialog>}
    {lookup && <PlayDialog title={t('Consulta da mesa', 'Table reference')} open wide onClose={() => setLookup(false)}>
      <GmLookup addCreature={addCreature} initialQuery={lookupQuery} initialEntry={lookupEntry} notice={notice}
        favorites={{ ids: favoriteIds, limit: gmLimits.favorites, toggle: toggleFavorite }} />
    </PlayDialog>}
    {shortcutsOpen && <PlayDialog title={t('Atalhos de teclado', 'Keyboard shortcuts')} open onClose={() => setShortcutsOpen(false)}>
      <dl className="gm-shortcuts">
        <div><dt><kbd>/</kbd></dt><dd>{t('Abrir busca', 'Open search')}</dd></div>
        <div><dt><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd></dt><dd>{t('Desfazer', 'Undo')}</dd></div>
        <div><dt><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd></dt><dd>{t('Refazer', 'Redo')}</dd></div>
        <div><dt><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd></dt><dd>{t('Mover marcador ou ferramenta na grade', 'Move a marker or tool on the grid')}</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>{t('Cancelar a operação ou fechar um painel', 'Cancel the action or close a panel')}</dd></div>
      </dl>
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
    {backupOpen && <PlayDialog title={t('Importar mesa', 'Import table')} open onClose={() => { if (!backupSaving) closeBackup() }}
      footer={<button className="button" type="button" disabled={!backup || backupSaving} onClick={() => { void importBackup() }}>
        {backupSaving ? t('Salvando…', 'Saving…') : t('Substituir mesa', 'Replace table')}</button>}>
      <div className="gm-form">
        <input ref={fileInput} hidden type="file" accept=".json,application/json" aria-label={t('Arquivo JSON da mesa', 'Table JSON file')}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void selectBackup(file)
          }} />
        <button type="button" className="gm-button" disabled={backupSaving} onClick={() => fileInput.current?.click()}>{t('Escolher arquivo JSON', 'Choose JSON file')}</button>
        {backupReading && <p className="quiet" role="status">{t('Verificando o backup…', 'Checking the backup…')}</p>}
        {backupError && <p className="warning" role="alert">{backupError === 'invalid'
          ? t('O arquivo não é um backup válido da mesa.', 'The file is not a valid table backup.')
          : t('O navegador não conseguiu salvar o backup. Verifique o espaço disponível e tente de novo.',
            'The browser could not save the backup. Check available storage and try again.')}</p>}
        {backup && <div role="status">
          <strong>{t('Backup válido', 'Valid backup')}</strong>
          <p>{t(`${backup.sessions.length} sessões · ${backup.sessions.reduce((total, item) => total + item.encounters.length, 0)} encontros · ${backup.heroes.length} protagonistas`,
            `${backup.sessions.length} sessions · ${backup.sessions.reduce((total, item) => total + item.encounters.length, 0)} encounters · ${backup.heroes.length} heroes`)}</p>
          <p>{t('Confirme para substituir a mesa atual.', 'Confirm to replace the current table.')}</p>
        </div>}
      </div>
    </PlayDialog>}
  </main></>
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

function GmEncounterPanels({ encounter, heroes, edit, saveUnderlay, mapLibrary, mapAssetInUse, renameMapAsset, deleteMapAsset,
  saveHero, changeHero, deleteHero, onMoveHero, onHeroTokenChange, onMorale, sidebar, onCameraChange }: {
  encounter: ReturnType<typeof currentGmEncounter>; heroes: GmHero[]; edit: EncounterEdit
  saveUnderlay: (image?: GmUnderlay, gridStyle?: GmGridStyle, fileName?: string) => Promise<boolean> | boolean
  mapLibrary?: GmMapAsset[]; mapAssetInUse: (id: string) => boolean; renameMapAsset: (id: string, name: string) => void; deleteMapAsset: (id: string) => Promise<boolean>
  saveHero: (draft: Omit<GmHero, 'id'>, id?: number) => void; changeHero: (id: number, patch: (hero: GmHero) => GmHero, label: string) => void
  deleteHero: (id: number) => void; onMorale: () => void
  onMoveHero: (id: number, neighborId: number) => void; sidebar: ReactNode; onCameraChange?: (camera: GmPresentationCamera) => void
  onHeroTokenChange: (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>, apply: Parameters<EncounterEdit>[0]) => void
}) {
  const t = useT()
  const [selected, setSelected] = useState<GmLink | { type: 'marker'; id: number }>()
  const [placement, setPlacement] = useState<GmLink>()
  const [inspectorHost, setInspectorHost] = useState<HTMLDivElement | null>(null)
  const [showInspector, setShowInspector] = useState(false)
  const mapSection = useRef<HTMLDivElement>(null)
  const roster = useRef<HTMLDivElement>(null)
  const inspectorTrigger = useRef<HTMLElement>(undefined)
  const marker = selected?.type === 'marker' ? selected.id : selected && linkedToken(encounter, selected)?.id
  const pending = placement && (placement.type === 'hero' ? heroes : encounter.enemies).find(({ id }) => id === placement.id)
  const findCard = (link: GmLink) => roster.current?.querySelector<HTMLElement>(`[data-participant="${link.type}-${link.id}"]`)
  const inspectorOpen = showInspector && !!selected && (selected.type === 'hero' ? heroes.some(({ id }) => id === selected.id)
    : selected.type === 'creature' && encounter.enemies.some(({ id }) => id === selected.id))
  const closeInspector = () => {
    setShowInspector(false)
    if (inspectorTrigger.current?.isConnected && inspectorTrigger.current.getClientRects().length) inspectorTrigger.current.focus({ preventScroll: true })
    else if (selected && selected.type !== 'marker') findCard(selected)?.querySelector<HTMLButtonElement>('.gm-enemy-title')?.focus({ preventScroll: true })
  }
  const rememberInspectorTrigger = useCallback(() => { if (document.activeElement instanceof HTMLElement) inspectorTrigger.current = document.activeElement }, [])
  const chooseFromMap = (link: GmLink) => {
    rememberInspectorTrigger()
    setSelected(link)
    setShowInspector(true)
    requestAnimationFrame(() => {
      const card = findCard(link)
      const list = card?.closest('.gm-participant-list')
      if (!card || !list) return
      const offset = card.getBoundingClientRect().top - list.getBoundingClientRect().top
      if (offset < 0 || offset > list.clientHeight - 38) list.scrollTop += offset
    })
  }
  const selectCreature = useCallback((id?: number) => {
    if (id !== undefined) rememberInspectorTrigger()
    setSelected(id === undefined ? undefined : { type: 'creature', id }); setShowInspector(id !== undefined); setPlacement(undefined)
  }, [rememberInspectorTrigger])
  const place = (link: GmLink) => {
    setSelected(link)
    setPlacement(linkedToken(encounter, link) ? undefined : link)
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 44rem)').matches) {
        setShowInspector(false)
        mapSection.current?.scrollIntoView({ block: 'start' })
      }
    })
  }
  const toggleActed = useCallback((group: 'heroIds' | 'enemyIds', id: number) => edit((current) => {
    const original = current.acted ?? { heroIds: [], enemyIds: [] }
    const list = original[group]
    return { ...current, acted: { ...original, [group]: list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id] } }
  }, true, t('Ação realizada', 'Action taken')), [edit, t])
  const toggleEnemyActed = useCallback((id: number) => toggleActed('enemyIds', id), [toggleActed])
  return <GmDeskBoard inspectOpen={inspectorOpen} participants={<div className="gm-roster-panels" ref={roster}>
      <button className="text-button gm-clear-acted" type="button" disabled={!encounter.acted?.heroIds.length && !encounter.acted?.enemyIds.length}
        onClick={() => edit((current) => ({ ...current, acted: undefined }), true, t('Limpar ações realizadas', 'Clear actions taken'))}>
        {t('Limpar ações realizadas', 'Clear actions taken')}</button>
      <GmHeroes heroes={heroes} encounter={encounter} selected={selected?.type === 'hero' ? selected.id : undefined}
        select={(id) => { rememberInspectorTrigger(); setSelected({ type: 'hero', id }); setShowInspector(true); setPlacement(undefined) }}
        inspectorHost={inspectorHost} inspectorOpen={inspectorOpen} onMove={onMoveHero} onActedChange={(id) => toggleActed('heroIds', id)}
        save={saveHero} change={changeHero} remove={(id) => { setSelected(undefined); setPlacement(undefined); deleteHero(id) }} place={place}
        toggle={(id) => edit((current) => current.heroIds.includes(id) ? {
          ...current, heroIds: current.heroIds.filter((item) => item !== id), tokens: current.tokens.filter(({ heroId }) => heroId !== id),
          acted: current.acted && { ...current.acted, heroIds: current.acted.heroIds.filter((item) => item !== id) },
        } : { ...current, heroIds: [...current.heroIds, id] }, true, t('Presença no encontro', 'Encounter attendance'))} />
      <GmEnemies encounter={encounter} edit={edit} selected={selected?.type === 'creature' ? selected.id : undefined} onSelect={selectCreature}
        inspectorHost={inspectorHost} inspectorOpen={inspectorOpen} onActedChange={toggleEnemyActed}
        onPlace={(id) => place({ type: 'creature', id })} onMorale={onMorale} />
      <GmEnemies encounter={encounter} edit={edit} selected={selected?.type === 'creature' ? selected.id : undefined} onSelect={selectCreature}
        inspectorHost={inspectorHost} inspectorOpen={inspectorOpen} onActedChange={toggleEnemyActed}
        onPlace={(id) => place({ type: 'creature', id })} onMorale={onMorale} npc />
    </div>} map={<div className="gm-map-region" ref={mapSection}>
      <GmMap encounter={encounter} heroes={heroes} edit={edit} saveUnderlay={saveUnderlay} selected={marker} placement={pending?.name}
        mapLibrary={mapLibrary} mapAssetInUse={mapAssetInUse} renameMapAsset={renameMapAsset} deleteMapAsset={deleteMapAsset}
        onCameraChange={onCameraChange} onInspect={(token) => {
          if (token?.heroId !== undefined) chooseFromMap({ type: 'hero', id: token.heroId })
          else if (token?.enemyId !== undefined) chooseFromMap({ type: 'creature', id: token.enemyId })
        }}
        cancelPlacement={() => setPlacement(undefined)} onPlace={(x, y) => {
          if (!placement) return
          edit((encounter) => placeParticipant(encounter, placement, x, y), true, t('Posicionamento no mapa', 'Map placement'))
          setPlacement(undefined)
        }} onHeroAppearance={onHeroTokenChange}
        onSelect={(id) => {
          const token = encounter.tokens.find((token) => token.id === id)
          if (!token) {
            if (id !== undefined) setSelected({ type: 'marker', id })
            else { setSelected(undefined); setShowInspector(false) }
            return
          }
          if (token.heroId !== undefined) chooseFromMap({ type: 'hero', id: token.heroId })
          else if (token.enemyId !== undefined) chooseFromMap({ type: 'creature', id: token.enemyId })
          else setSelected({ type: 'marker', id: token.id })
        }} />
    </div>} sidebar={<><GmParticipantInspector hostRef={setInspectorHost} open={inspectorOpen} onClose={closeInspector} />{sidebar}</>} />
}
