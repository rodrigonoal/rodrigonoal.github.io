import pdfMake from 'pdfmake/build/pdfmake'
import fonts from 'pdfmake/build/vfs_fonts'
import type { Content, CustomTableLayout, TDocumentDefinitions } from 'pdfmake/interfaces'
import { glossary } from '../catalog/glossary'
import { money } from '../domain/choices'
import { lowestDifficulty, preferredAttackSkill } from '../domain/gear'
import { distanceText, formatDistance } from '../sheet/distance'
import type { SheetPayload } from './sheet'

pdfMake.addVirtualFileSystem(fonts)

const ink = '#2c251f'
const accent = '#834620'
const muted = '#65594e'
const rule = '#e2d5c3'
const warm = '#f6f1e8'

const tableStyle: CustomTableLayout = {
  hLineWidth: () => 0.6,
  hLineColor: () => rule,
  vLineWidth: () => 0,
  paddingLeft: () => 7,
  paddingRight: () => 7,
  paddingTop: () => 5,
  paddingBottom: () => 5,
}

type Cell = string | number | null | undefined
const label = (value: Cell) => String(value ?? '—')
const heading = (text: string): Content => ({ text, style: 'heading', headlineLevel: 1 })

function table(headers: string[], widths: (number | '*')[], rows: Cell[][]): Content {
  return {
    table: {
      widths, headerRows: 1, keepWithHeaderRows: 1,
      body: [headers.map((text) => ({ text, fillColor: warm, style: 'label' })),
        ...rows.map((row) => row.map((value) => ({ text: label(value) })))],
    },
    layout: tableStyle,
  }
}

function metrics(entries: [string, Cell][]): Content {
  return {
    table: {
      widths: entries.map(() => '*'),
      body: [entries.map(([text]) => ({ text, style: 'label' })),
        entries.map(([, value]) => ({ text: label(value), style: 'metric' }))],
    },
    layout: { ...tableStyle, hLineWidth: () => 0, paddingLeft: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
    margin: [0, 0, 0, 8],
  }
}

export function sheetPdfDefinition(sheet: SheetPayload): TDocumentDefinitions {
  const english = sheet.idioma === 'en'
  const t = (pt: string, en: string) => english ? en : pt
  const { identidade, recursos, inventario, movimento, combate, magia, alquimia, habilidades } = sheet
  const name = identidade.nome || t('Ficha de personagem', 'Character sheet')
  const prose = (value: string) => distanceText(value, english)
  const distance = (feet: number | null) => feet === null ? '—' : formatDistance(feet, english, true)
  const detail = (title: string, paragraphs: (string | null | undefined)[]): Content => ({
    stack: [{ text: title, style: 'subheading', headlineLevel: 1 },
      ...paragraphs.filter((text): text is string => Boolean(text)).map((text) => ({ text: prose(text), style: 'paragraph' }))],
  })
  const content: Content[] = [
    { text: 'VAGABOND · ALPHA 4', style: 'eyebrow' },
    { text: name, style: 'title' },
    { text: [identidade.ancestralidade.nome, identidade.classe.nome, `${t('Nível', 'Level')} ${identidade.nivel}`, `${identidade.xp} XP`].filter(Boolean).join(' · '), style: 'subtitle' },
    heading(t('Atributos', 'Stats')),
    metrics(sheet.atributos.map(({ name, value }) => [name, value])),
    heading(t('Recursos', 'Resources')),
    metrics([
      [t('Pontos de vida', 'Hit points'), recursos.pv.maximo], [t('Armadura', 'Armor'), recursos.armadura],
      [t('Sorte inicial', 'Starting Luck'), recursos.sorte.atual], [t('Fadiga inicial', 'Starting Fatigue'), recursos.fadiga],
      ...(recursos.mana ? [['Mana', recursos.mana.maximo] as [string, Cell]] : []),
      ...(recursos.limiteDeConjuracao !== null ? [[t(glossary.casting.castMax, 'Max Mana per Spell'), recursos.limiteDeConjuracao] as [string, Cell]] : []),
    ]),
    {
      columnGap: 22,
      columns: [
        { width: '*', stack: [heading(t('Resistências', 'Saves')),
          table([t('Resistência', 'Save'), t('Dificuldade', 'Difficulty')], ['*', 58], sheet.salvaguardas.map(({ name, difficulty }) => [name, difficulty]))] },
        { width: '*', stack: [heading(t('Velocidades', 'Speed')),
          table([t('Uso', 'Use'), t('Distância', 'Distance')], ['*', 68], [
            [t('Combate por turno', 'Combat per turn'), distance(movimento.efetivoPes)],
            [t('Exploração por cena', 'Crawl per scene'), distance(movimento.exploracaoPes)],
            [t('Viagem por jornada', 'Travel per shift'), movimento.viagemMilhasPorJornada === null ? null : `${movimento.viagemMilhasPorJornada} mi`],
          ])] },
      ],
    },
  ]

  const combatRows: Cell[][] = [...combate.ataques]
    .sort((a, b) => Number(a.id === 'unarmed') - Number(b.id === 'unarmed'))
    .map((attack) => {
      const check = preferredAttackSkill(attack.skills)
      return [attack.name, [attack.damage, attack.alternativeDamage].filter(Boolean).join(' / '), `${attack.critic}+`,
        attack.rangeFeet === null ? attack.range : distance(attack.rangeFeet), check && `${check.name} ${label(check.difficulty)}`]
    })
  if (combate.ataqueNatural) {
    const save = lowestDifficulty(sheet.salvaguardas.filter(({ id }) => id === 'endure' || id === 'will'))
    combatRows.push([combate.ataqueNatural.name, '2d6!', null, t(`Cone de ${distance(15)}`, `${distance(15)} cone`),
      save && `${save.name} ${label(save.difficulty)}`])
  }
  const casts = [...new Set(magia?.feiticos.flatMap(({ conjuracoes }) => conjuracoes.map(({ name, difficulty }) => `${name} ${label(difficulty)}`)))]
  if (casts.length) combatRows.push([t('Magia', 'Magic'), null, null, null, casts.join(' / ')])
  if (combatRows.length) content.push(heading(t('Ataques', 'Attacks')),
    table([t('Ataque', 'Attack'), t('Dano', 'Damage'), t('Crítico', 'Critical'), t('Alcance', 'Range'), t('Teste', 'Check')],
      ['*', 54, 46, 74, '*'], combatRows))

  const skills = sheet.pericias.map(({ name, difficulty, trained }) => [name, difficulty, trained ? t('Sim', 'Yes') : '—'])
  const skillColumns = [t('Perícia', 'Skill'), t('Teste', 'Check'), t('Treinada', 'Trained')]
  const halfway = Math.ceil(skills.length / 2)
  content.push(heading(t('Perícias', 'Skills')), {
    columnGap: 22,
    columns: [table(skillColumns, ['*', 34, 48], skills.slice(0, halfway)), table(skillColumns, ['*', 34, 48], skills.slice(halfway))],
  })

  const section = (title: string, entries: Content[]) => {
    if (entries.length) content.push(heading(title), ...entries)
  }
  section(t('Modificadores e sentidos', 'Modifiers and senses'), [
    ...sheet.salvaguardas.flatMap(({ modifiers }) => modifiers), ...sheet.resistencias,
    ...[...sheet.modificadoresSituacionaisDeSalvaguarda, ...sheet.fraquezas, ...sheet.sentidos, ...recursos.condicoes].map(({ text }) => text),
    ...movimento.modos.filter(({ name }) => name !== 'Caminhada' && name !== 'Walk').map(({ text }) => text),
  ].map((text) => ({ text: prose(text), style: 'paragraph' })))
  section(t('Regras dos ataques', 'Attack details'), [
    ...combate.ataques.flatMap((attack) => {
      const properties = attack.properties.map(({ id, name, description, active }) =>
        !active ? `${name} · ${t('Inativa', 'Inactive')}` : id === 'grapple' ? name : `${name} · ${description}`)
      const ammunition = attack.ammunition?.map(({ name, quantity }) => `${quantity} × ${name}`) ?? []
      return properties.length || ammunition.length || attack.notes.length ? [detail(attack.name, [...properties, ...ammunition, ...attack.notes])] : []
    }),
    ...(combate.ataqueNatural ? [detail(combate.ataqueNatural.name, [combate.ataqueNatural.text])] : []),
  ])
  section(t('Traços e habilidades', 'Traits and features'), [...habilidades.tracos, ...habilidades.habilidadesDeClasse]
    .map(({ name, text }) => detail(name, [text])))
  section(t('Talentos', 'Perks'), habilidades.talentos.map(({ nome, escolha, origem, efeito }) =>
    detail(nome, [[origem, escolha].filter(Boolean).join(' · '), efeito])))
  const knownSpells = magia?.feiticos.map((spell) => detail(spell.name, [
    [spell.origem, spell.damageBase && `${t('Dano', 'Damage')} · ${spell.damageBase}`].filter(Boolean).join(' · '),
    ...spell.conjuracoes.flatMap(({ name, difficulty, source, discount }) => [
      casts.length > 1 ? `${name} ${label(difficulty)} · ${source}` : undefined,
      discount ? t(`${discount} Mana de desconto na Forma de Entrega por rodada.`, `${discount} Mana discount on Delivery per Round.`) : undefined,
    ]),
    spell.description,
    spell.duration && `${t('Duração', 'Duration')} · ${spell.duration}`,
    spell.critical && `${t('Crítico', 'Critical')} · ${spell.critical}`,
    spell.upcast && `${t('Amplificação', 'Upcast')} · ${spell.upcast}`,
  ])) ?? []
  const castingNotes = [magia?.recursos, magia?.redundancia].filter((text): text is string => Boolean(text))
    .map((text) => ({ text: prose(text), style: 'paragraph' }))
  section(t('Feitiços', 'Spells'), [...castingNotes, ...knownSpells])
  const craftLimit = alquimia?.valorDeOficioPorJornadaCobre
  const formulas = alquimia?.formulas.map((formula) => detail(formula.name, [
    [money(formula.custoEmMateriaisCobre, english), formula.requisito].join(' · '), formula.description, formula.uso,
  ])) ?? []
  if (craftLimit != null) formulas.unshift({
    text: `${t('Valor que pode fabricar por jornada', 'Value you can craft per shift')} · ${money(craftLimit, english)}`, style: 'paragraph',
  })
  section(t('Fórmulas alquímicas', 'Alchemical formulas'), formulas)

  content.push(heading(t('Inventário', 'Inventory')), {
    text: `${t('Saldo', 'Wealth')} ${inventario.riqueza.valor} · ${t('Espaços ocupados', 'Carried slots')} ${label(inventario.espacos.ocupados)} / ${label(inventario.espacos.maximo)}`,
    style: 'paragraph',
  }, table([t('Item', 'Item'), t('Qtd.', 'Qty.'), t('Na carga', 'Carried'), t('Espaços', 'Slots'), t('Em uso', 'In use')],
    ['*', 34, 48, 48, 82], inventario.itens.map((item) => [
      [item.nome, item.material?.name].filter(Boolean).join(' · '), item.quantidade, item.quantidadeCarregada, item.espacosOcupados,
      item.vestido ? t('Vestido', 'Worn') : item.equipado ? `${item.equipado} × ${t('Equipado', 'Equipped')}` : null,
    ])))
  section(t('Decisões da mesa', 'GM rulings'), sheet.decisoesDaMesa.map((text) => ({ text: prose(text), style: 'paragraph' })))
  section(t('Anotações', 'Notes'), identidade.notas.trim() ? [{ text: identidade.notas, style: 'paragraph' }] : [])

  return {
    pageSize: 'A4', pageMargins: [38, 36, 38, 38], language: sheet.idioma,
    info: { title: `${name} · Vagabond`, subject: t('Ficha de personagem', 'Character sheet') },
    defaultStyle: { fontSize: 9.5, color: ink },
    styles: {
      eyebrow: { fontSize: 10, bold: true, color: accent, characterSpacing: 1.5, margin: [0, 0, 0, 4] },
      title: { fontSize: 29, bold: true, lineHeight: 1.08 },
      subtitle: { fontSize: 11, color: muted, margin: [0, 4, 0, 9] },
      heading: { fontSize: 14, color: accent, bold: true, margin: [0, 12, 0, 6] },
      subheading: { fontSize: 11, bold: true, margin: [0, 5, 0, 2] },
      label: { fontSize: 8.5, bold: true, color: muted },
      metric: { fontSize: 16, bold: true, margin: [0, 3, 0, 0] },
      paragraph: { margin: [0, 0, 0, 4], lineHeight: 1.15 },
    },
    pageBreakBefore: (node, container) => Boolean(node.headlineLevel && !container.getFollowingNodesOnPage().length),
    footer: (page, total) => ({
      margin: [38, 10, 38, 0], color: muted, fontSize: 8,
      columns: [{ text: 'Vagabond · Alpha 4' }, { text: `${page} / ${total}`, alignment: 'right' }],
    }),
    content,
  }
}

export function downloadSheetPdf(sheet: SheetPayload, filename: string) {
  return pdfMake.createPdf(sheetPdfDefinition(sheet)).download(filename)
}
