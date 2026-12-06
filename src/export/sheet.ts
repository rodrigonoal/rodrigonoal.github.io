import { equipmentRules, startingPacks } from '../catalog/gear'
import { nameInLanguage, traitTitles } from '../catalog/editorial-names'
import { draconicName, traitText } from '../catalog/draconic'
import { equipmentRulesEn, gearCategoriesEn, gearDescriptionsEn, metalsEn, weaponPropertiesEn } from '../catalog/gear-en'
import { alchemyItems, alchemyItemUse, alchemyUseRules } from '../catalog/magic'
import { englishAlchemyItems, englishAlchemyItemUse, englishAlchemyUseRules } from '../catalog/magic-en'
import { englishPeopleText } from '../catalog/people-en'
import { englishPeopleNames } from '../catalog/character-names'
import { englishCoreRules, englishSkillDescriptions, englishElements, englishSkills, englishStats, englishTypes } from '../catalog/locale'
import { statusRules } from '../catalog/status'
import { coreRules, deriveCharacter } from '../domain/character'
import { spellById } from '../domain/abilities'
import { attackCrit } from '../domain/gear'
import { beingTypes, money, skills, stats } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { holyDiverSaveInEnglish } from '../domain/class-modifiers'
import { currentResources } from '../domain/sheet-tracking'
import { trackedStatistics } from '../domain/tracked-statistics'
import { BackupSizeError, canBackUpCharacter, maxBackupBytes, rulesetVersion, schemaVersion } from './backup'
import { exportMagic } from './magic'
import { formatSheetMarkdown } from './markdown'
import { trackingFacts } from './tracking'

export function publicEntry<T extends { page: number; original: string; aliases?: readonly string[] }>(entry: T) {
  const { page: _page, original: _original, aliases: _aliases, ...rest } = entry
  return rest
}

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))
const namedSource = (source: string): string => englishPeopleNames.get(source)
  ?? ({ Razão: 'Reason', Gratuito: 'Free', 'Compra avulsa': 'Individual purchase', 'Recebido em jogo': 'Received in play', 'Fabricado em jogo': 'Crafted in play',
    'Lembrado com Sempre preparado': 'Recalled with Resourceful',
    'Talento inicial': 'Starting perk', 'Talento de Aptidão': 'Aptitude perk', [traitTitles['strong-potential']]: 'Strong Potential' } as Record<string, string>)[source]
  ?? (source.startsWith('Talento de ') ? `Class perk (${namedSource(source.slice('Talento de '.length))})`
    : source.replace('Estilo de combate · ', 'Fighting Style · ').replace('Razão · ', 'Reason · ').replace(/Nível (?=\d)/, 'Level '))

function sheetPayload(state: Decisions, english: boolean, backup = false) {
  const sheet = deriveCharacter(state)
  if (!sheet.ready && !(backup && canBackUpCharacter(sheet, state))) throw new Error('Complete as pendências da ficha antes de exportar.')
  const { ancestry, heroClass, gear } = sheet
  const tracking = state.tracking
  const trackingReport = trackingFacts(tracking, english)
  const current = currentResources(sheet, tracking)
  const { armor, speed, saves, castMax } = trackedStatistics(sheet, tracking)
  const language = english ? 'en' : 'pt'
  const conditions = [...new Set([...sheet.conditions.map(({ id }) => id as keyof typeof statusRules),
    ...(tracking?.conditions ?? []).map(({ id }) => id)])]
    .map((id) => ({ id, ...statusRules[id][language] }))
  const conditionNotes = (tracking?.conditions ?? []).filter(({ note }) => note.trim()).map(({ id, note }) =>
    ({ id, nome: statusRules[id][language].name, descricao: note }))
  const focus = (tracking?.concentration ?? []).flatMap((id) => {
    const spell = spellById.get(id)
    return spell ? [{ id, nome: nameInLanguage(spell, english) }] : []
  })
  const { magic, alchemy } = exportMagic(sheet, english)
  const feature = ({ englishText, hideInPlayList: _hideInPlayList, ...entry }: typeof sheet.traits[number]) => ({
    ...publicEntry(entry), name: nameInLanguage(entry, english),
    text: english ? englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text,
  })
  const sourceName = (source: string) => english ? namedSource(source) : source
  const shownName = (entry: Parameters<typeof nameInLanguage>[0] | undefined) => entry && nameInLanguage(entry, english)
  const talents = sheet.perks.map(({ entry, source, slot, decision }) => {
    const variant = decision?.variant
    const choice = !variant ? undefined : entry.choice === 'attribute' ? (english ? englishStats : stats)[variant as keyof typeof stats]
      : entry.choice === 'training' ? english ? englishSkills[variant as keyof typeof skills] : skills[variant as keyof typeof skills]?.name
      : entry.choice === 'being-type' ? english ? `${variant[0].toUpperCase()}${variant.slice(1)}` : beingTypes[variant as keyof typeof beingTypes]
      : shownName(sheet.spells.find(({ entry: spell }) => spell.id === variant)?.entry)
    const facts = feature(entry)
    return { id: entry.id, nome: facts.name, origem: sourceName(source), vaga: slot, escolha: choice, efeito: facts.text }
  })
  const objectRulings = sheet.countPerk('instant-weapon') > 0 ? sheet.objectRulingCandidates.flatMap(({ entry }) => {
    if (state.rulings[`object-spell-${entry.id}`] !== 'confirmed') return []
    return [english ? `The GM ruled that ${entry.original} qualifies as object-creating for Instant Weapon.` : `A mesa decidiu que ${entry.name} conta como criação de Objeto para Arma instantânea.`]
  }) : []
  const { backpack: _legacyBackpackRuling, ...tableRulings } = state.rulings
  const choices = {
    ancestralidade: state.ancestry, classe: state.heroClass, conjunto: state.array === null ? null : state.array + 1,
    atributosBase: state.base, potencial: state.potential || null, resistencia: state.resistance || null,
    treinoAncestral: state.ancestryTraining || null, treinos: state.trainings, talentos: state.perks, feiticos: state.spells,
    periciaElfica: sheet.elfSkill ?? null, formulas: sheet.formulas.map(({ id }) => id), pacote: state.pack || null, compras: state.purchases,
    armaduraVestida: state.armor || null, roupaVestida: state.clothing || null, mochilaVestida: state.backpack || null,
    ...(gear.heldFocus && { focoEmpunhado: gear.heldFocus.line.key }),
    ...(gear.heldFocus && state.focusHand && { maoDoFoco: state.focusHand }),
    ...(state.ritualDagger && { adagaRitual: state.ritualDagger }),
    armas: state.weapons, foraDaCarga: state.stored, regrasDaMesa: tableRulings,
  }
  const attacks = gear.attacks.map(({ id, name, damage, alternativeDamage, range, rangeDoubled, grip,
    rangeFeet, closeHindered, critic, criticEffect, properties, skills, ammunition, notes }) =>
    ({ id, name, damage, alternativeDamage, range, rangeDoubled, grip, rangeFeet, closeHindered,
      critic, criticEffect, properties, skills, ammunition, notes }))
  const activeTraitText = (entry: typeof sheet.traits[number]) => traitText(entry, sheet.draconicElement, english)
  return {
    schemaVersion, rulesetVersion, idioma: english ? 'en' : 'pt-BR', escolhas: choices,
    identidade: {
      nome: state.name.trim(), genero: state.gender ?? 'masculine', nivel: sheet.level, xp: state.progress?.xp ?? 0,
      ancestralidade: { id: ancestry?.id, nome: ancestry && draconicName(english ? ancestry.original : ancestry.name, sheet.draconicElement, english), tipo: english && ancestry ? englishTypes[ancestry.type] : ancestry?.type, tamanho: english && ancestry ? 'Medium' : ancestry?.size },
      classe: { id: heroClass?.id, nome: shownName(heroClass) },
      tamanhoEfetivo: english && sheet.effectiveSize ? 'Large for grappling and shoving' : sheet.effectiveSize,
      notas: state.notes,
    },
    ...(state.progress && { progressao: { metodo: state.progress.method, marcos: state.progress.milestones,
      metaXp: state.progress.targetXp,
      avancos: state.progress.advances, revisoesDeHabilidade: state.progress.revisions,
    } }),
    recursos: {
      pv: { atual: current.hp, maximo: current.maxHp }, armadura: armor, sorte: { atual: current.luck, atributo: sheet.luck },
      mana: current.maxMana === null ? null : { atual: current.mana, maximo: current.maxMana }, limiteDeConjuracao: castMax,
      fadiga: current.fatigue, condicoes: conditions,
      ...(conditionNotes.length > 0 && { fontesDeCondicao: conditionNotes }),
      ...(focus.length > 0 && { concentracao: focus[0], feiticosEmConcentracao: focus }),
      ...(tracking?.counters && { contadores: tracking.counters }),
      ...(tracking?.details && { anotacoes: tracking.details }),
      ...(tracking?.modifiers?.length && { modificadoresTemporarios: tracking.modifiers }),
      ...(trackingReport.entries.length > 0 && { registros: trackingReport.entries }),
      ...(trackingReport.preparations.length > 0 && { preparosDeFeitico: trackingReport.preparations }),
    },
    movimento: { basePes: sheet.speedBase, bonusPes: sheet.speedBonus, efetivoPes: speed, exploracaoPes: sheet.crawl,
      viagemMilhasPorJornada: speed === null ? null : speed / 5, modos: english ? sheet.modes.map(localizeMode) : sheet.modes },
    sentidos: english ? sheet.senses.map(() => ({ name: 'Darksight', text: 'You can see in darkness.' })) : sheet.senses,
    resistencias: sheet.resistance && state.resistance ? [english ? `Half damage from ${englishElements[state.resistance]}.` : `Metade do dano de ${sheet.resistance.toLocaleLowerCase('pt-BR')}.`] : [],
    imunidades: sheet.immunities.map((id) => statusRules[id][english ? 'en' : 'pt'].name),
    fraquezas: sheet.weaknesses.map(({ id, pt, en }) => ({ id, text: english ? en : pt })),
    atributos: sheet.stats.map((stat) => ({ ...stat, name: english ? englishStats[stat.id] : stat.name, bonuses: stat.bonuses.map((bonus) => ({ ...bonus, source: sourceName(bonus.source) })) })),
    pericias: sheet.skillList.map((skill) => ({ ...skill, name: english ? englishSkills[skill.id] : skill.name, text: english ? englishSkillDescriptions[skill.id] : skill.text, sources: skill.sources.map(sourceName),
      ...(skill.id === 'craft' ? { valorFabricacaoPorJornadaCobre: sheet.craftLimit, requisitos: english ? 'Suitable tools or a workspace, plus materials worth at least half the value of the items.' : 'Ferramentas ou ambiente adequado e materiais no valor de pelo menos metade do valor dos itens.' } : {}),
    })),
    salvaguardas: english ? saves.map(localizeSave) : saves,
    modificadoresSituacionaisDeSalvaguarda: sheet.saveConditions.map(({ id, pt, en }) => ({ id, text: english ? en : pt })),
    combate: { ataques: attacks.map((attack) => english ? localizeAttack(attack, gear) : { ...attack, notes: attack.notes.map(({ pt }) => pt) }),
    ataqueNatural: sheet.natural ? { ...feature(sheet.natural), dano: '2d6!',
      text: activeTraitText(sheet.natural) } : undefined,
    maosOcupadas: gear.hands, espacosDeArmas: gear.weaponSlots },
    habilidades: { tracos: sheet.traits.map((entry) => ({ ...feature(entry), text: activeTraitText(entry) })), habilidadesDeClasse: sheet.features.map(feature), talentos: talents },
    magia: magic, alquimia: alchemy,
    inventario: {
      ...(gear.lines.some(({ materialsRemaining }) => materialsRemaining !== undefined) && { materiaisNaCargaCobre: gear.lines.reduce((sum, line) => sum + (line.carriedMaterials ?? 0), 0) }),
      pacote: gear.pack && { id: gear.pack.id, nome: shownName(gear.pack), saldoInicialCobre: gear.pack.balance },
      riqueza: { cobre: current.currency, valor: money(current.currency, english) },
      espacos: { ocupados: gear.occupied, maximo: gear.capacity, base: gear.capacityBase, bonus: gear.slotBonus }, correrBloqueadoPelaCarga: gear.rushBlockedByLoad,
      ...(gear.customItems.length > 0 && { itensPersonalizados: gear.customItems.map((item) => ({
        id: item.id, nome: item.name, quantidade: item.quantity, quantidadeCarregada: item.carried,
        espacosPorUnidade: item.slots, espacosOcupados: item.occupancy, anotacao: item.note || undefined,
      })) }),
      itens: gear.lines.map((line) => {
        const alchemical = alchemyById.get(line.item.id)
        const kind = alchemical?.kind
        return {
        id: line.item.id, nome: shownName(line.item), categoria: english ? gearCategoriesEn[line.item.category] ?? line.item.category : line.item.category === 'alchemy' ? 'Alquimia' : line.item.category,
        chave: line.key, quantidade: line.quantity, quantidadeCarregada: line.carried, origens: line.sources.map((origin) => ({ ...origin, name: english ? startingPacks.find(({ name }) => name === origin.name)?.original ?? sourceName(origin.name) : origin.name })), espacosOcupados: line.occupancy,
        anotacao: tracking?.gearNotes?.[line.key] || undefined,
        ...(line.spent > 0 && { quantidadeGasta: line.spent }),
        ...(line.materialsRemaining !== undefined && { materiaisRestantesCobre: line.materialsRemaining,
          materiaisNaCargaCobre: line.carriedMaterials }),
        valorUnitarioCobre: line.buyEach ?? line.materialValue ?? line.item.price, pagoCobre: line.paid, materialValorCobre: line.materialValue,
        material: line.metal && { ...publicEntry(line.metal), name: shownName(line.metal), description: english ? metalsEn[line.metal.id] : line.metal.description },
        uso: english ? englishAlchemyItems[line.item.id] ?? gearDescriptionsEn[line.item.id] : line.item.description,
        usoAlquimico: kind ? english ? englishAlchemyItemUse[kind].description : alchemyItemUse[kind] : undefined,
        usoUnico: alchemical?.singleUse, arma: line.item.weapon, armadura: line.item.armor,
        municao: line.item.ammunition, capacidadeDeTransporte: line.item.transport, bonusDeTransporte: line.item.transportBonus,
        velocidadeDeViagem: line.item.travelSpeed,
        vestido: [gear.wornArmor?.key, gear.wornClothing?.key, gear.wornBackpack?.key].includes(line.key),
        equipado: gear.equipped.filter(({ line: equipped }) => equipped.key === line.key).length + Number(gear.heldFocus?.line.key === line.key),
        }
      }),
      regras: english ? equipmentRulesEn : equipmentRules,
      regrasDeUsoAlquimico: gear.lines.some(({ item }) => alchemyById.has(item.id)) ? english ? englishAlchemyUseRules : alchemyUseRules : undefined,
    },
    regras: english ? englishCoreRules : coreRules,
    condicoesDeJogo: Object.entries(statusRules).map(([id, rule]) => ({ id, ...(english ? rule.en : rule.pt) })),
    decisoesDaMesa: [...(english ? sheet.rulings.map(localizeRuling) : sheet.rulings), ...gear.metalConfirmations.map(({ pt, en }) => english ? en : pt), ...objectRulings],
  }
}

export type SheetPayload = ReturnType<typeof sheetPayload>
export type SheetFormat = 'json' | 'md' | 'pdf'

export function serializeSheet(state: Decisions, english = false) {
  const contents = `${JSON.stringify({ ...sheetPayload(state, english, true), estado: state }, null, 2)}\n`
  if (new TextEncoder().encode(contents).byteLength > maxBackupBytes) throw new BackupSizeError()
  return contents
}

export function serializeMarkdown(state: Decisions, english = false) {
  return formatSheetMarkdown(sheetPayload(state, english))
}

export function filename(name: string, format: SheetFormat = 'json') {
  const safe = name.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
  return `${safe || 'personagem'}-vagabond.${format}`
}

export async function downloadSheet(state: Decisions, english = false, format: SheetFormat = 'json') {
  const file = filename(state.name, format)
  if (format === 'pdf') {
    const sheet = sheetPayload(state, english)
    const { downloadSheetPdf } = await import('./pdf')
    await downloadSheetPdf(sheet, file)
    return
  }
  const markdown = format === 'md'
  const content = markdown ? serializeMarkdown(state, english) : serializeSheet(state, english)
  const type = markdown ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8'
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = file
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1_000)
}

type Sheet = ReturnType<typeof deriveCharacter>
type AttackSummary = Pick<Sheet['gear']['attacks'][number], 'id' | 'name' | 'damage' | 'alternativeDamage' |
  'range' | 'rangeDoubled' | 'grip' | 'rangeFeet' | 'closeHindered' | 'critic' | 'criticEffect' |
  'properties' | 'skills' | 'ammunition' | 'notes'>
const movement = {
  Caminhada: { name: 'Walk', text: 'Walk over solid ground.' },
  Escalada: { name: 'Climb', text: 'Ignore Difficult Terrain caused by climbing.' },
  Natação: { name: 'Swim', text: 'Ignore Difficult Terrain caused by liquid.' },
}
const localizeMode = (mode: Sheet['modes'][number]) => movement[mode.name as keyof typeof movement] ?? mode

function localizeSave(save: Sheet['saves'][number]) {
  const localized = save.id === 'endure' ? { name: 'Endure', attributes: ['Might'], text: 'Withstand poison, temperature and physical harm.' }
    : save.id === 'reflex' ? { name: 'Reflex', attributes: ['Dexterity', 'Awareness'], text: 'Evade attacks, traps and sudden harm.' }
    : { name: 'Will', attributes: ['Reason', 'Presence'], text: 'Resist charms, terror and mental control.' }
  return { ...save, ...localized, modifiers: save.modifiers.map((note) => {
    const holyDiver = holyDiverSaveInEnglish(note)
    if (holyDiver) return holyDiver
    if (note.startsWith('Contra Amedrontado')) return 'Reroll one failed save against being Frightened.'
    if (note.startsWith('Ignore')) return 'Ignore Hinder on Reflex saves.'
    if (note.startsWith('Role')) return 'Roll two d20s and use the higher roll.'
    return `Skirmisher reduces the armor penalty by up to ${note.match(/\d+/)?.[0] ?? 1}.`
  }) }
}

function localizeAttack(attack: AttackSummary, gear: Sheet['gear']) {
  const equipped = gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
  const name = attack.id === 'unarmed' ? 'Unarmed' : equipped?.line.item.original ?? attack.name
  return {
    ...attack, name, range: ({ Imediato: 'Close', Próximo: 'Near', Distante: 'Far' } as Record<string, string>)[attack.range],
    grip: attack.grip === null ? null : attack.grip === 'Uma mão' ? 'One-handed' : 'Two-handed',
    alternativeDamage: attack.alternativeDamage ?? undefined,
    criticEffect: attackCrit.en,
    properties: attack.properties.map((property) => ({ ...property, ...weaponPropertiesEn[property.id] })),
    skills: attack.skills.map((skill) => ({ ...skill, name: englishSkills[skill.id] })),
    ammunition: attack.ammunition?.map((ammo) => ({ ...ammo, name: gear.lines.find(({ item }) => ammo.name === item.name)?.item.original ?? ammo.name })),
    notes: attack.notes.map(({ en }) => en),
  }
}

function localizeRuling(note: string) {
  if (note.startsWith('Preço do balde')) return `Table price for a bucket: ${note.includes('cobres') ? '5 copper' : '5 silver'}.`
  if (note.startsWith('Munição do Nobre')) return `Noble pack ammunition per the table: ${note.includes('caixa') ? 'one box of bullets' : `${note.match(/\d+/)?.[0]} loose bullets`}.`
  return note.replace('espaço(s) por unidade, conforme a mesa', 'slot(s) per unit, per the table ruling')
}
