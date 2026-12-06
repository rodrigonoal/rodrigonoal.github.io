import { decodeGmArchive, gmArchiveImageIds, gmLimits, gmStoredTable, gmStorageKey } from './gm-table'
import type { GmMapAsset, GmTable, GmUnderlay } from './gm-table'

const database = 'vagabond-gm-images'
const imageStore = 'images'
let opening: Promise<IDBDatabase> | undefined

function openImages(): Promise<IDBDatabase> {
  if (opening) return opening
  opening = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Map storage is blocked'))
    request.onupgradeneeded = () => request.result.createObjectStore(imageStore)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => { db.close(); opening = undefined }
      resolve(db)
    }
  }).catch((error: unknown) => { opening = undefined; throw error })
  return opening
}

async function imageTransaction(mode: IDBTransactionMode, work: (store: IDBObjectStore) => void) {
  const db = await openImages()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(imageStore, mode)
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('Map storage transaction aborted'))
    try { work(transaction.objectStore(imageStore)) }
    catch (error) { transaction.abort(); reject(error) }
  })
}

export async function readGmStoredTable(archive: unknown) {
  const ids = gmArchiveImageIds(archive)
  const images = new Map<string, string>()
  if (ids.length) await imageTransaction('readonly', (store) => {
    for (const id of ids) {
      const request = store.get(id)
      request.onsuccess = () => { if (typeof request.result === 'string') images.set(id, request.result) }
    }
  })
  return decodeGmArchive(archive, images)
}

export async function saveGmImageAssets(assets: readonly GmMapAsset[]) {
  if (!assets.length) return
  await imageTransaction('readwrite', (store) => {
    for (const { id, src } of assets) store.put(src, id)
  })
}

export async function deleteGmImageAsset(id: string) {
  await imageTransaction('readwrite', (store) => { store.delete(id) })
}

export function writeGmTable(table: GmTable) {
  localStorage.setItem(gmStorageKey, gmStoredTable(table))
}

async function imageId(src: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(src))
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function verifyGmImageAssets(assets: readonly GmMapAsset[] = [], signal?: AbortSignal) {
  const verify = async (asset: GmMapAsset) => {
    if (await imageId(asset.src) !== asset.id) return false
    const image = new Image()
    image.src = asset.src
    try { await image.decode() }
    catch { return false }
    return true
  }
  // Keep the number of decoded maps in flight bounded, even for a full library.
  const batchSize = 4
  for (let index = 0; index < assets.length; index += batchSize) {
    if (signal?.aborted) return false
    const batch = await Promise.all(assets.slice(index, index + batchSize).map(verify))
    if (batch.includes(false)) return false
  }
  return !signal?.aborted
}

export async function addGmImage(table: GmTable, image: GmUnderlay, name: string) {
  const library = table.mapLibrary ?? []
  const existing = library.find((asset) => asset.src === image.src)
  if (existing) return { library, image: { ...image, assetId: existing.id }, added: undefined }
  if (library.length >= gmLimits.maps) throw new RangeError('Map library is full')
  const asset = { id: await imageId(image.src), name: name.trim().slice(0, gmLimits.name), src: image.src }
  return { library: [...library, asset], image: { ...image, assetId: asset.id }, added: asset }
}

export async function migrateGmImages(table: GmTable, defaultName: (index: number) => string) {
  let library = table.mapLibrary ?? []
  const added: GmMapAsset[] = []
  const attach = async (layer?: GmUnderlay) => {
    if (!layer || layer.assetId || library.length >= gmLimits.maps) return layer
    const result = await addGmImage({ ...table, mapLibrary: library }, layer, defaultName(library.length + 1))
    library = result.library
    if (result.added) added.push(result.added)
    return result.image
  }
  const sessions: GmTable['sessions'] = []
  for (const session of table.sessions) {
    const encounters: typeof session.encounters = []
    for (const encounter of session.encounters) {
      encounters.push({ ...encounter, underlay: await attach(encounter.underlay), prepared: encounter.prepared &&
        { ...encounter.prepared, underlay: await attach(encounter.prepared.underlay) } })
    }
    sessions.push({ ...session, encounters })
  }
  return { table: added.length ? { ...table, sessions, mapLibrary: library } : table, added }
}

export function gmMapAssetInUse(table: GmTable, id: string) {
  return table.sessions.some(({ encounters }) => encounters.some((encounter) =>
    encounter.underlay?.assetId === id || encounter.prepared?.underlay?.assetId === id))
}
