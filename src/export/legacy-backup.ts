import { classes } from '../catalog/people'
import { deriveCharacter } from '../domain/character'
import { coin, initialDecisions } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { itemById, itemKey } from '../domain/gear'
import { isProgressState } from '../domain/progress'
import { readSheetTracking, sheetConditionIds } from '../domain/sheet-tracking'
import type { SheetConditionId } from '../domain/sheet-tracking'
import { decodeDraftChoices } from '../domain/decisions-codec'

function object(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new TypeError()
  return value as Record<string, unknown>
}

function rows(value: unknown) {
  if (!Array.isArray(value)) throw new TypeError()
  return value.map(object)
}

function integer(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new TypeError()
  return value
}

function text(value: unknown) {
  if (typeof value !== 'string') throw new TypeError()
  return value
}

function resourcesV1(resources: Record<string, unknown>, inventory: Record<string, unknown>, baseline: ReturnType<typeof deriveCharacter>) {
  const hp = object(resources.pv)
  const luck = object(resources.sorte)
  const sources = rows(resources.fontesDeCondicao ?? []).filter(({ ativa }) => ativa !== false)
  const conditions = rows(resources.condicoes).filter(({ ativa }) => ativa !== false)
  const knownConditions = new Set<string>(sheetConditionIds)
  const derivedConditions = new Set<string>(baseline.conditions.map(({ id }) => id))
  const manual = sources.map(({ id, descricao }) => ({ id: text(id), note: text(descricao) }))
  for (const { id } of conditions) {
    const key = text(id)
    if (key === 'fatigued' || derivedConditions.has(key) || manual.some((entry) => entry.id === key)) continue
    manual.push({ id: key, note: '' })
  }
  if (manual.some(({ id }) => !knownConditions.has(id))) throw new TypeError()
  const focus = resources.feiticosEmConcentracao ?? (resources.concentracao ? [resources.concentracao] : [])
  const study = resources.dadosDeEstudo === undefined ? undefined : integer(object(resources.dadosDeEstudo).total)
  const beast = resources.formaDeFera === undefined ? undefined : text(object(resources.formaDeFera).id)
  const burst = resources.feiticaria === undefined ? 0 : integer(object(resources.feiticaria).bonusDeConjuracao ?? 0)
  if (baseline.hp === null) throw new TypeError()
  return {
    hp: integer(hp.atual),
    hpMaxOffset: integer(hp.maximo) - baseline.hp,
    mana: resources.mana === null ? undefined : integer(object(resources.mana).atual),
    luck: integer(luck.atual),
    fatigue: integer(resources.fadiga ?? 0),
    currency: integer(object(inventory.riqueza).cobre),
    conditions: manual as { id: SheetConditionId; note: string }[],
    concentration: rows(focus).map(({ id }) => text(id)),
    modifiers: resources.modificadoresTemporarios ?? (burst > 0 ? [{ kind: 'cast-max', amount: burst, note: '' }] : []),
    counters: resources.contadores ?? (study === undefined ? {} : { study }),
    details: resources.anotacoes ?? (beast === undefined ? {} : { 'beast-form': beast }),
    preparations: rows(resources.preparosDeFeitico ?? []).map(({ entrega, feitico, nota, localOuArma }) =>
      ({ delivery: entrega, spell: text(feitico), note: text(nota ?? localOuArma ?? '') })),
  }
}

function inventoryV1(inventory: Record<string, unknown>, baseline: ReturnType<typeof deriveCharacter>) {
  const starting = new Map(baseline.gear.lines.map((line) => [line.key, line.startingQuantity]))
  const notes: Record<string, string> = {}
  const stock = rows(inventory.itens).flatMap((row) => {
    const id = text(row.id)
    const key = text(row.chave)
    const item = itemById.get(id)
    if (!item) throw new TypeError()
    const metal = row.material === undefined ? undefined : text(object(row.material).id)
    const materialValue = row.materialValorCobre === undefined ? undefined : integer(row.materialValorCobre)
    const quantity = integer(row.quantidade)
    const purchase = { id, metal, materialValue, quantity }
    if (itemKey(purchase) !== key || integer(row.quantidadeCarregada) > quantity) throw new TypeError()
    if (row.anotacao !== undefined) notes[key] = text(row.anotacao)
    if (item.service) return []

    const initial = starting.get(key) ?? 0
    if (id !== 'materials' || row.materiaisRestantesCobre === undefined) {
      return quantity === initial ? [] : [{ ...purchase, quantity: quantity - initial }]
    }

    const original = rows(row.origens).reduce((total, entry) => total + integer(entry.quantity), 0)
    const unit = materialValue ?? coin.gold
    const value = integer(original * unit)
    const spent = value - integer(row.materiaisRestantesCobre)
    if (spent < 0 || original - Math.floor(spent / unit) !== quantity) throw new TypeError()
    return original === initial && !spent ? [] : [{ ...purchase, quantity: original - initial, materialSpent: spent }]
  })
  const customInventory = rows(inventory.itensPersonalizados ?? []).map((row) => ({
    id: integer(row.id), name: text(row.nome), quantity: integer(row.quantidade), carried: integer(row.quantidadeCarregada),
    slots: integer(row.espacosPorUnidade), note: text(row.anotacao ?? ''),
  }))
  return { inventory: stock, gearNotes: notes, customInventory }
}

export function migrateBackupV1(raw: Record<string, unknown>): Decisions | undefined {
  const identity = object(raw.identidade)
  const choices = object(raw.escolhas)
  const resources = object(raw.recursos)
  const inventory = object(raw.inventario)
  const xp = integer(identity.xp ?? 0)
  const oldProgress = object(raw.progressao ?? {})
  const progress = {
    xp, method: oldProgress.metodo, milestones: oldProgress.marcos ?? 0, targetXp: oldProgress.metaXp,
    advances: oldProgress.avancos, revisions: oldProgress.revisoesDeHabilidade,
  }
  if (!isProgressState(progress) || (progress.advances?.length ?? 0) > 100) return
  const heroClass = classes.find(({ id }) => id === choices.classe)
  if (!heroClass || object(identity.classe).id !== heroClass.id || object(identity.ancestralidade).id !== choices.ancestralidade) return
  const formulaIds = choices.formulas
  if (!Array.isArray(formulaIds) || !formulaIds.every((id) => typeof id === 'string')) return
  const baseFormulas = heroClass.formulae?.count ?? 0
  const expectedFormulas = baseFormulas + (progress.advances?.filter(({ choices: decision }) => decision.formula).length ?? 0)
  if (formulaIds.length !== expectedFormulas) return
  const state = decodeDraftChoices({
    ...initialDecisions,
    name: identity.nome, gender: identity.genero ?? 'masculine', notes: identity.notas ?? '',
    ancestry: choices.ancestralidade, heroClass: choices.classe,
    array: choices.conjunto === null ? null : integer(choices.conjunto) - 1, base: choices.atributosBase,
    potential: choices.potencial ?? '', resistance: choices.resistencia ?? '', ancestryTraining: choices.treinoAncestral ?? '',
    trainings: choices.treinos, perks: choices.talentos, spells: choices.feiticos, elfSkill: choices.periciaElfica ?? '',
    formulas: formulaIds.slice(0, baseFormulas), pack: choices.pacote ?? '', purchases: choices.compras,
    armor: choices.armaduraVestida ?? '', clothing: choices.roupaVestida ?? '', backpack: choices.mochilaVestida ?? '',
    weapons: choices.armas, heldFocus: choices.focoEmpunhado, focusHand: choices.maoDoFoco, ritualDagger: choices.adagaRitual,
    stored: choices.foraDaCarga, rulings: choices.regrasDaMesa, progress,
  }, 2)
  if (!state) return
  const baseline = deriveCharacter(state)
  const magic = raw.magia === null || raw.magia === undefined ? [] : rows(object(raw.magia).feiticos)
  const recovery = {
    ...resourcesV1(resources, inventory, baseline),
    ...inventoryV1(inventory, baseline),
    temporarySpells: magic.filter(({ temporario }) => temporario === true).map(({ id }) => text(id)),
  }
  const tracking = readSheetTracking(recovery)
  if (!tracking || Object.entries(recovery).some(([key, value]) => value !== undefined
    && JSON.stringify(tracking[key as keyof typeof tracking]) !== JSON.stringify(value))) return
  return { ...state, tracking }
}

export function matchesLegacyInventory(raw: unknown, character: ReturnType<typeof deriveCharacter>) {
  const reported = rows(object(raw).itens)
  const lines = new Map(character.gear.lines.map((line) => [line.key, line]))
  if (reported.length !== lines.size) return false
  return reported.every(({ chave, quantidade, quantidadeCarregada }) => {
    const key = text(chave)
    const line = lines.get(key)
    lines.delete(key)
    return line?.quantity === quantidade && line?.carried === quantidadeCarregada
  })
}
