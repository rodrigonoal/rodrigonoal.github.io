import pdfMake from 'pdfmake/build/pdfmake'
import fonts from 'pdfmake/build/vfs_fonts'
import type { Content, ContentCanvas, ContentTable, CustomTableLayout, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces'
import grenze from '@fontsource/grenze/files/grenze-latin-600-normal.woff?url'
import { glossary } from '../catalog/glossary'
import { money } from '../domain/choices'
import { preparationDurationName } from '../domain/prepared-spells'
import { distanceText, formatDistance } from '../sheet/distance'
import { formatSessionTime } from '../sheet/session-time'
import { combatOverview } from './combat'
import type { SheetPayload } from './sheet'

pdfMake.addVirtualFileSystem(fonts)

const ink = '#292019'
const muted = '#625345'
const accent = '#784326'
const rule = '#c9b8a1'
const sand = '#ede2cf'
const pale = '#f8f3ea'
const paper = '#fffdf8'
const margin = 35
const pageWidth = 595.28 - 2 * margin

const grid: CustomTableLayout = {
  hLineWidth: () => 0.5,
  hLineColor: () => rule,
  vLineWidth: () => 0.5,
  vLineColor: () => rule,
  paddingLeft: () => 8,
  paddingRight: () => 8,
  paddingTop: () => 5,
  paddingBottom: () => 5,
}

type Value = string | number | null | undefined
const valueText = (value: Value) => String(value ?? '—')

const resourceMarks = {
  hp: '<path d="M12 20 4.8 13a4.5 4.5 0 0 1 6.4-6.4l.8.8.8-.8a4.5 4.5 0 0 1 6.4 6.4Z"/>',
  armor: '<path d="M12 21c-4-1.6-7-4.9-7-9V6l7-3 7 3v6c0 4.1-3 7.4-7 9Z"/><path d="M12 7v9"/>',
  luck: '<path d="M12 3.5 14 9l5.5 3-5.5 2-2 6.5-2-6.5-5.5-2L10 9Z"/>',
  fatigue: '<path d="M3 13h4l2-7 4 12 3-5h5"/>',
}

function sectionBar(text: string, dark = false): ContentTable {
  return {
    table: { widths: ['*'], body: [[{ text, style: 'section', color: dark ? paper : ink, fillColor: dark ? ink : sand }]] },
    layout: { ...grid, paddingTop: () => 3, paddingBottom: () => 4 },
    headlineLevel: 1,
  }
}

function tabular(headers: string[], widths: (number | '*')[], rows: TableCell[][]): Content {
  return {
    table: {
      widths, headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true,
      body: [headers.map((text) => ({ text, fillColor: pale, style: 'label' })), ...rows],
    },
    layout: { ...grid, vLineWidth: (i, node) => i === 0 || i === node.table.widths?.length ? 0.5 : 0 },
  }
}

function metricGrid(entries: [label: string, value: Value, mark?: keyof typeof resourceMarks][], prominent = false): Content {
  return {
    table: {
      widths: entries.map(() => '*'),
      body: [entries.map(([text, value, mark]) => ({
        stack: [mark ? { columns: [{ text, style: 'label' }, {
          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${resourceMarks[mark]}</svg>`,
          width: 14, height: 14,
        }] } : { text, style: 'label' }, { text: valueText(value), style: prominent ? 'metricLarge' : 'metric' }],
        fillColor: paper,
      }))],
    },
    layout: grid,
  }
}

function trainingMark(trained: boolean): ContentCanvas {
  return { canvas: [{
    type: 'polyline', points: [{ x: 4, y: 1 }, { x: 7, y: 4 }, { x: 4, y: 7 }, { x: 1, y: 4 }],
    closePath: true, lineWidth: 0.6, lineColor: trained ? accent : rule, ...(trained && { color: accent }),
  }], margin: [0, 2, 0, 0] }
}

function factRows(rows: [string, Value][]): Content {
  return {
    table: { widths: ['*', 'auto'], body: rows.map(([text, value]) => [
      { text, fillColor: paper }, { text: valueText(value), style: 'check', alignment: 'right', fillColor: paper },
    ]) },
    layout: { ...grid, vLineWidth: (i) => i === 1 ? 0 : 0.5, paddingTop: () => 7, paddingBottom: () => 7 },
  }
}

function ruleWithDiamond(): Content {
  const mid = pageWidth / 2
  return { canvas: [
    { type: 'line', x1: 0, y1: 4, x2: pageWidth, y2: 4, lineWidth: 0.65, lineColor: rule },
    { type: 'polyline', points: [{ x: mid, y: 0 }, { x: mid + 4, y: 4 }, { x: mid, y: 8 }, { x: mid - 4, y: 4 }], closePath: true, color: accent },
  ] }
}

export function sheetPdfDefinition(sheet: SheetPayload): TDocumentDefinitions {
  const english = sheet.idioma === 'en'
  const t = (pt: string, en: string) => english ? en : pt
  const { identidade, recursos, inventario, movimento, combate, magia, alquimia, habilidades } = sheet
  const name = identidade.nome || t('Ficha de personagem', 'Character sheet')
  const prose = (value: string) => distanceText(value, english)
  const distance = (feet: number | null) => feet === null ? '—' : formatDistance(feet, english, true)
  const paragraph = (text: string): Content => ({ text: prose(text), style: 'paragraph', margin: [0, 3, 0, 4] })
  const section = (title: string, entries: Content[]): Content[] => entries.length
    ? [{ stack: [sectionBar(title), ...entries], margin: [0, 12, 0, 0] }]
    : []
  const referenceSection = (title: string, entries: Content[]): Content[] => entries.length ? [{
    table: {
      widths: ['*'], headerRows: 1, keepWithHeaderRows: 1,
      body: [[sectionBar(title)], ...entries.map((entry) => [entry])],
    },
    layout: { ...grid, hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
    margin: [0, 12, 0, 0],
  }] : []
  const detail = (title: string, paragraphs: (string | null | undefined)[], meta?: string): Content => ({
    unbreakable: true,
    stack: [
      { text: title, style: 'entryTitle', headlineLevel: 1 },
      ...(meta ? [{ text: meta, style: 'entryMeta' }] : []),
      ...paragraphs.filter((text): text is string => Boolean(text)).map((text) => ({ text: prose(text), style: 'paragraph' })),
    ],
    margin: [0, 7, 0, 3],
  })

  const statsRail: Content = {
    stack: [sectionBar(t('Atributos', 'Stats'), true), {
      table: { widths: ['*'], body: sheet.atributos.map(({ name, value }, i) => [{
        stack: [{ text: name, style: 'statLabel' }, { text: valueText(value), style: 'statValue' }],
        alignment: 'center', fillColor: i % 2 ? paper : pale,
      }]) },
      layout: { ...grid, paddingTop: () => 12, paddingBottom: () => 11 },
    }],
  }

  const resources: Content = {
    stack: [sectionBar(t('Recursos', 'Resources')), metricGrid([
      [t('Pontos de vida', 'Hit points'), `${valueText(recursos.pv.atual)} / ${valueText(recursos.pv.maximo)}`, 'hp'],
      [t('Armadura', 'Armor'), recursos.armadura, 'armor'], [t('Sorte', 'Luck'), recursos.sorte.atual, 'luck'], [t('Fadiga', 'Fatigue'), recursos.fadiga, 'fatigue'],
    ], true)],
  }
  if (recursos.mana) resources.stack.push({
    table: { widths: ['*', '*'], body: [[
      { columns: [{ text: 'Mana', style: 'label' }, { width: 'auto', text: `${valueText(recursos.mana.atual)} / ${valueText(recursos.mana.maximo)}`, style: 'check' }], fillColor: pale },
      { columns: [{ text: t(glossary.casting.castMax, 'Max Mana per Spell'), style: 'label' },
        { width: 'auto', text: valueText(recursos.limiteDeConjuracao), style: 'check' }], fillColor: pale },
    ]] },
    layout: grid,
  })
  if (recursos.feiticosEmConcentracao) resources.stack.push(factRows([[t(glossary.casting.focus, 'Focus'), recursos.feiticosEmConcentracao
    .map(({ nome, efeitoAdicional, efeitoPrincipalInativo }) => efeitoAdicional
      ? efeitoPrincipalInativo ? efeitoAdicional.nome : `${nome} + ${efeitoAdicional.nome}` : nome).join(' · ')]]))
  if (recursos.preparosDeFeitico) resources.stack.push(factRows([[t('Preparos de feitiço', 'Spell preparations'), recursos.preparosDeFeitico
    .map(({ nome, entrega, localOuArma, duracao }) => [localOuArma, entrega === 'glyph' ? t('Glifo', 'Glyph') : t('Imbuir', 'Imbue'), nome,
      duracao && preparationDurationName(duracao, english)].filter(Boolean).join(' · ')).join(' / ')]]))
  if (recursos.protecao) resources.stack.push(factRows([[t('Escudo Arcano', 'Ward'), recursos.protecao
    .map(({ alvos, incluiPersonagem }) => `${alvos} ${t(alvos === 1 ? 'alvo' : 'alvos', alvos === 1 ? 'target' : 'targets')}${incluiPersonagem ? ` · ${t('+1 Armadura própria', '+1 own Armor')}` : ''}`).join(' / ')]]))
  if (recursos.limitesDeRecuperacao) resources.stack.push(factRows([[t('Recuperações em espera', 'Recovery restrictions'), recursos.limitesDeRecuperacao.join(' · ')]]))
  if (recursos.rodadasSemRespirar !== undefined) resources.stack.push(factRows([[t('Rodadas sem respirar', 'Rounds without air'),
    `${recursos.rodadasSemRespirar} / ${recursos.limiteSemArEmRodadas}`]]))
  if (recursos.rodadasRegistradas !== undefined) resources.stack.push(factRows([[t('Tempo registrado', 'Time recorded'),
    formatSessionTime(recursos.rodadasRegistradas, english)]]))
  if (recursos.ultimoControleEncerrado) resources.stack.push(factRows([[t('Controle encerrado', 'Control ended'),
    [recursos.ultimoControleEncerrado.alvo, recursos.ultimoControleEncerrado.atitude].join(' · ')]]))
  if (recursos.jornadasDeViagemDesdeDescanso !== undefined) resources.stack.push(factRows([[t('Jornadas de viagem desde o Descanso', 'Travel Shifts since Rest'),
    recursos.jornadasDeViagemDesdeDescanso]]))
  if (recursos.dadosDeRegeneracao) resources.stack.push(factRows([[t('Regeneração', 'Regeneration'),
    (recursos.efeitosDeRegeneracao?.map(({ notacao }) => notacao) ?? recursos.dadosDeRegeneracao.map((die) => `Cd${die}`)).join(' · ')]]))
  if (recursos.dadosDeEstudo) resources.stack.push(factRows([[t('Dados de Estudo', 'Studied dice'), `${recursos.dadosDeEstudo.total}d6`]]))
  if (recursos.misturas) resources.stack.push(factRows([[t('Misturas ativas', 'Active mixtures'),
    recursos.misturas.map((items) => items.map(({ nome }) => nome).join(' + ')).join(' · ')]]))
  if (recursos.limiteDeConjuracaoRapida !== undefined) resources.stack.push(factRows([[t('Limite da Conjuração rápida', 'Quickening limit'), recursos.limiteDeConjuracaoRapida]]))
  if (recursos.efeitosDeClasse) resources.stack.push(factRows([[t('Efeitos de classe', 'Class effects'), recursos.efeitosDeClasse.join(' · ')]]))
  if (recursos.resistenciasTemporarias?.length) resources.stack.push(factRows([[t('Poções de resistência', 'Resistance potions'), recursos.resistenciasTemporarias
    .map(({ nome, rodadasRestantes }) => `${nome} · ${rodadasRestantes} ${rodadasRestantes === 1 ? t('rodada', 'round') : t('rodadas', 'rounds')}`).join(' / ')]]))
  if (recursos.pocoesAtivas?.length) resources.stack.push(factRows([[t('Poções ativas', 'Active potions'), recursos.pocoesAtivas
    .map(({ nome, efeito, rodadasRestantes }) => `${nome} · ${efeito} · ${rodadasRestantes} ${rodadasRestantes === 1 ? t('rodada', 'round') : t('rodadas', 'rounds')}`).join(' / ')]]))
  if (recursos.exposicoesAlquimicas?.length) resources.stack.push(factRows([[t('Exposições alquímicas', 'Alchemical exposures'), recursos.exposicoesAlquimicas
    .map(({ nome, efeito, finsDeTurnoRestantes }) => `${nome} · ${efeito} · ${t('Fins de turno restantes', 'Turn endings remaining')} ${finsDeTurnoRestantes}`).join(' / ')]]))
  if (recursos.recargaDeInvulnerabilidade) {
    const remaining = recursos.recargaDeInvulnerabilidade.rodadasRestantes
    resources.stack.push(factRows([[t('Recarga de Invulnerabilidade', 'Invulnerability cooldown'), `${remaining} ${remaining === 1 ? t('rodada', 'round') : t('rodadas', 'rounds')}`]]))
  }
  if (sheet.imunidades.length) resources.stack.push(factRows([[t('Imunidades', 'Immunities'), sheet.imunidades.join(' · ')]]))
  const movement: Content = {
    stack: [sectionBar(t('Velocidades', 'Speed')), factRows([
      [t('Combate', 'Combat'), distance(movimento.efetivoPes)],
      ...(movimento.vooPesPorTurno !== undefined ? [[t('Voo', 'Fly'), distance(movimento.vooPesPorTurno)]] satisfies [string, Value][] : []),
      [t('Exploração', 'Crawl'), distance(movimento.exploracaoPes)],
      [t('Viagem', 'Travel'), movimento.viagemMilhasPorJornada === null ? null : `${movimento.viagemMilhasPorJornada} mi`],
    ])],
  }
  const saves: Content = {
    stack: [sectionBar(t('Resistências', 'Saves')), factRows(sheet.salvaguardas.map(({ name, difficulty }) => [name, difficulty]))],
  }

  const skillRows: TableCell[][] = sheet.pericias.map(({ name, difficulty, trained }) => [
    trainingMark(trained),
    { text: name, bold: trained },
    { text: valueText(difficulty), style: 'check', alignment: 'right' },
  ])
  const skillColumn = (body: TableCell[][]): Content => ({
    table: { widths: [9, '*', 20], body },
    layout: { ...grid, vLineWidth: () => 0, paddingLeft: () => 3, paddingRight: () => 3, paddingTop: () => 3, paddingBottom: () => 3 },
  })
  const halfway = Math.ceil(skillRows.length / 2)
  const skills: Content = {
    stack: [sectionBar(t('Perícias', 'Skills')), {
      columns: [skillColumn(skillRows.slice(0, halfway)), skillColumn(skillRows.slice(halfway))], columnGap: 12,
      margin: [5, 2, 5, 2],
    }, { columns: [{ width: 9, ...trainingMark(true) }, { text: t('Treinada', 'Trained'), style: 'aside' }], margin: [8, 3, 0, 0] }],
  }

  const { attacks: orderedAttacks, rows, casts } = combatOverview(sheet)
  const combatRows: TableCell[][] = rows.map(({ name, properties, damage, critical, range, check }) => [
    { stack: [{ text: name, bold: true }, ...(properties ? [{ text: properties, style: 'aside' }] : [])] },
    { text: valueText(damage), style: 'check' }, valueText(critical), valueText(range), valueText(check),
  ])
  const attacks: Content[] = combatRows.length ? [{
    stack: [sectionBar(t('Ataques', 'Attacks')), tabular(
      [t('Ataque', 'Attack'), t('Dano', 'Damage'), t('Crít.', 'Crit'), t('Alcance', 'Range'), t('Teste', 'Check')],
      ['*', 52, 28, 54, 100], combatRows,
    )],
    margin: [0, 10, 0, 0],
  }] : []

  const content: Content[] = [
    { columns: [{ text: 'VAGABOND', style: 'wordmark' }, { text: t('Ficha de personagem', 'Character sheet'), style: 'kicker', alignment: 'right', margin: [0, 7, 0, 0] }] },
    ruleWithDiamond(),
    { text: name, style: 'title' },
    { columns: [
      { text: [identidade.ancestralidade.nome, identidade.classe.nome].filter(Boolean).join('  ·  '), style: 'characterLine' },
      { width: 'auto', text: `${t('Nível', 'Level')} ${identidade.nivel}  ·  ${identidade.xp} XP`, style: 'characterLine' },
    ], margin: [0, 0, 0, 6] },
    { text: [identidade.ancestralidade.tipo, identidade.tamanhoAtual ?? identidade.ancestralidade.tamanho].filter(Boolean).join('  ·  '), style: 'aside', margin: [0, 0, 0, 12] },
    {
      columnGap: 16,
      columns: [{ width: 96, ...statsRail }, { width: '*', stack: [
        resources,
        { columns: [movement, saves], columnGap: 12, margin: [0, 9, 0, 9] },
        skills,
        ...attacks,
      ] }],
    },
  ]

  const inventoryRows: TableCell[][] = inventario.itens.map((item) => {
    const carried = item.quantidadeCarregada === item.quantidade ? valueText(item.quantidade) : `${item.quantidadeCarregada}/${item.quantidade}`
    const notes = [
      item.vestido ? t('Vestido', 'Worn') : item.equipado ? `${item.equipado} × ${t('Equipado', 'Equipped')}` : '',
      item.quantidadeGasta ? t(`Gasto · ${item.quantidadeGasta}`, `${item.quantidadeGasta} spent`) : '',
    ].filter(Boolean)
    return [{ stack: [{ text: [item.nome, item.material?.name].filter(Boolean).join(' · ') }, ...notes.map((text) => ({ text, style: 'aside' }))] },
      { text: carried, alignment: 'right' }, { text: valueText(item.espacosOcupados), alignment: 'right' }]
  })
  const traits = [...habilidades.tracos, ...habilidades.habilidadesDeClasse].map(({ name, text }) => detail(name, [text]))
  const perks = habilidades.talentos.map(({ nome, escolha, origem, efeito }) => detail(nome, [efeito], [origem, escolha].filter(Boolean).join(' · ')))
  const modifiers = [
    ...sheet.salvaguardas.flatMap(({ modifiers }) => modifiers), ...sheet.resistencias,
    ...[...sheet.modificadoresSituacionaisDeSalvaguarda, ...sheet.fraquezas, ...sheet.sentidos, ...recursos.condicoes].map(({ text }) => text),
    ...(recursos.fontesDeCondicao ?? []).map(({ nome, descricao }) => `${nome} · ${descricao}`),
    ...movimento.modos.filter(({ name }) => name !== 'Caminhada' && name !== 'Walk').map(({ text }) => text),
  ].map(paragraph)
  const attackDetails = orderedAttacks.flatMap((attack) => {
    const properties = attack.properties.flatMap(({ id, name, description, active }) =>
      !active ? [`${name} · ${t('Inativa', 'Inactive')}`] : id === 'grapple' ? [] : [`${name} · ${description}`])
    const ammunition = attack.ammunition?.map(({ name, quantity }) => `${quantity} × ${name}`) ?? []
    return properties.length || ammunition.length || attack.notes.length ? [detail(attack.name, [...properties, ...ammunition, ...attack.notes])] : []
  })
  if (combate.ataqueNatural && !habilidades.tracos.some(({ id }) => id === combate.ataqueNatural?.id)) {
    attackDetails.push(detail(combate.ataqueNatural.name, [combate.ataqueNatural.text]))
  }
  content.push(
    { text: name, pageBreak: 'before', style: 'secondaryTitle' },
    ruleWithDiamond(),
    { columnGap: 17, columns: [
      { width: 223, stack: [
        sectionBar(t('Inventário', 'Inventory'), true),
        metricGrid([[t('Saldo', 'Wealth'), inventario.riqueza.valor],
          [t('Espaços ocupados', 'Carried slots'), `${valueText(inventario.espacos.ocupados)} / ${valueText(inventario.espacos.maximo)}`]]),
        ...(inventario.materiaisNaCargaCobre === undefined ? [] : [factRows([[t('Materiais na carga', 'Carried materials'),
          money(inventario.materiaisNaCargaCobre, english)]])]),
        tabular([t('Item', 'Item'), t('Carga', 'Carried'), t('Espaços', 'Slots')], ['*', 33, 36], inventoryRows),
        ...section(t('Modificadores e sentidos', 'Modifiers and senses'), modifiers),
        ...section(t('Regras dos ataques', 'Attack details'), attackDetails),
        ...section(t('Decisões da mesa', 'GM rulings'), sheet.decisoesDaMesa.map(paragraph)),
      ] },
      { width: '*', stack: [sectionBar(t('Traços e habilidades', 'Traits and features'), true), ...traits,
        ...section(t('Talentos', 'Perks'), perks)] },
    ], margin: [0, 12, 0, 0] },
  )

  const knownSpells = magia?.feiticos.map((spell) => detail(spell.name, [
    ...spell.conjuracoes.flatMap(({ name, difficulty, source, discount }) => [
      casts.length > 1 ? `${name} ${valueText(difficulty)} · ${source}` : undefined,
      discount ? t(`${discount} Mana de desconto na Forma de Entrega por rodada.`, `${discount} Mana discount on Delivery per Round.`) : undefined,
    ]),
    spell.description,
    spell.duration && `${t('Duração', 'Duration')} · ${spell.duration}`,
    spell.critical && `${t('Crítico', 'Critical')} · ${spell.critical}`,
    spell.upcast && `${t('Amplificação', 'Upcast')} · ${spell.upcast}`,
  ], [spell.origem, spell.temporario && t('Até o fim da Jornada', 'Until the end of the Shift'),
    spell.damageBase && `${t('Dano', 'Damage')} · ${spell.damageBase}`].filter(Boolean).join(' · '))) ?? []
  const castingNotes = [magia?.recursos, magia?.redundancia].filter((text): text is string => Boolean(text)).map(paragraph)
  content.push(...referenceSection(t('Feitiços', 'Spells'), [...castingNotes, ...knownSpells]))

  const craftLimit = alquimia?.valorDeOficioPorJornadaCobre
  const formulas = alquimia?.formulas.map((formula) => detail(formula.name, [formula.description, formula.uso],
    [money(formula.custoEmMateriaisCobre, english), formula.requisito].join(' · '))) ?? []
  if (craftLimit != null) formulas.unshift(paragraph(`${t('Valor que pode fabricar por jornada', 'Value you can craft per shift')} · ${money(craftLimit, english)}`))
  content.push(
    ...referenceSection(t('Fórmulas alquímicas', 'Alchemical formulas'), formulas),
    ...section(t('Anotações', 'Notes'), identidade.notas.trim() ? [paragraph(identidade.notas)] : []),
  )

  return {
    pageSize: 'A4', pageMargins: [margin, 35, margin, 39], language: sheet.idioma,
    info: { title: `${name} · Vagabond`, subject: t('Ficha de personagem', 'Character sheet') },
    defaultStyle: { fontSize: 9.5, color: ink },
    styles: {
      wordmark: { font: 'Grenze', fontSize: 25, color: accent, characterSpacing: 1.8, lineHeight: 0.9 },
      kicker: { fontSize: 9, bold: true, color: muted, characterSpacing: 0.6 },
      title: { fontSize: 29, bold: true, lineHeight: 1.03, margin: [0, 11, 0, 3] },
      characterLine: { fontSize: 11, bold: true, color: accent },
      secondaryTitle: { fontSize: 22, bold: true, margin: [0, 0, 0, 6] },
      section: { font: 'Grenze', fontSize: 15, characterSpacing: 0.3, lineHeight: 0.96 },
      label: { fontSize: 8.5, bold: true, color: muted },
      statLabel: { fontSize: 8.5, bold: true, color: muted, characterSpacing: 0.6 },
      statValue: { font: 'Grenze', fontSize: 33, lineHeight: 0.95 },
      metric: { font: 'Grenze', fontSize: 18, lineHeight: 1.04 },
      metricLarge: { font: 'Grenze', fontSize: 24, lineHeight: 1.08 },
      check: { fontSize: 10, bold: true },
      aside: { fontSize: 8.25, color: muted },
      entryTitle: { fontSize: 11.5, bold: true, color: accent, margin: [0, 0, 0, 3] },
      entryMeta: { fontSize: 8.5, color: muted, margin: [0, 0, 0, 3] },
      paragraph: { margin: [0, 0, 0, 3], lineHeight: 1.14 },
    },
    pageBreakBefore: (node, container) => Boolean(node.headlineLevel && !container.getFollowingNodesOnPage().length),
    header: (page) => page > 2 ? { text: name, style: 'aside', margin: [margin, 13, margin, 0], alignment: 'right' } : null,
    footer: (page, total) => ({
      margin: [margin, 3, margin, 0],
      stack: [ruleWithDiamond(), { margin: [0, 3, 0, 0], color: muted, fontSize: 8,
        columns: [{ text: 'VAGABOND  ·  ALPHA 4', characterSpacing: 0.8 }, { text: `${page} / ${total}`, alignment: 'right' }] }],
    }),
    content,
  }
}

export function downloadSheetPdf(sheet: SheetPayload, filename: string) {
  pdfMake.addFonts({ Grenze: { normal: new URL(grenze, window.location.href).href } })
  return pdfMake.createPdf(sheetPdfDefinition(sheet)).download(filename)
}
