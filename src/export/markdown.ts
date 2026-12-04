import { glossary } from '../catalog/glossary'
import { money } from '../domain/choices'
import { distanceText, formatDistance } from '../sheet/distance'
import type { SheetPayload } from './sheet'

type Cell = string | number | null | undefined

function inline(value: Cell) {
  return String(value ?? '—')
    .replace(/\s*\r?\n\s*/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/[\\`*_[\]<>|~]/g, '\\$&')
}

function table(columns: string[], rows: Cell[][]) {
  const line = (values: Cell[]) => `| ${values.map(inline).join(' | ')} |`
  return [line(columns), line(columns.map(() => '---')), ...rows.map(line)].join('\n')
}

function facts(values: [string, Cell][]) {
  return values.map(([label, value]) => `- **${inline(label)}** · ${inline(value)}`).join('\n')
}

export function formatSheetMarkdown(sheet: SheetPayload) {
  const english = sheet.idioma === 'en'
  const t = (pt: string, en: string) => english ? en : pt
  const prose = (value: string) => inline(distanceText(value, english))
  const distance = (feet: number | null) => feet === null ? '—' : formatDistance(feet, english, true)
  const textBlocks = (entries: { name: string; text?: string }[]) =>
    entries.map(({ name, text }) => text ? `**${inline(name)}** · ${prose(text)}` : `**${inline(name)}**`).join('\n\n')
  const { identidade, recursos, movimento, combate, habilidades, inventario, magia, alquimia } = sheet
  const blocks = [
    `# ${inline(identidade.nome || t('Ficha de personagem', 'Character sheet'))}`,
    [identidade.ancestralidade.nome, identidade.classe.nome, `${t('Nível', 'Level')} ${identidade.nivel}`, `${identidade.xp} XP`]
      .filter(Boolean).map(inline).join(' · '),
    inline(sheet.rulesetVersion),
  ]
  const section = (title: string, ...content: string[]) => {
    const body = content.filter(Boolean)
    if (body.length) blocks.push(`## ${title}`, ...body)
  }

  const resources: [string, Cell][] = [
    [t('Pontos de vida', 'Hit points'), `${recursos.pv.atual ?? '—'} / ${recursos.pv.maximo ?? '—'}`],
    [t('Armadura', 'Armor'), recursos.armadura],
    [t('Sorte', 'Luck'), recursos.sorte.atual],
    [t('Fadiga', 'Fatigue'), recursos.fadiga],
  ]
  if (recursos.mana !== null) resources.push(['Mana', `${recursos.mana.atual} / ${recursos.mana.maximo}`])
  if (recursos.limiteDeConjuracao !== null) resources.push([t(glossary.casting.castMax, 'Max Mana per Spell'), recursos.limiteDeConjuracao])
  section(t('Recursos', 'Resources'), facts(resources))
  section(t('Resistências', 'Saves'),
    table([t('Resistência', 'Save'), t('Dificuldade', 'Difficulty')], sheet.salvaguardas.map((save) => [save.name, save.difficulty])),
    [...sheet.salvaguardas.flatMap((save) => save.modifiers), ...sheet.modificadoresSituacionaisDeSalvaguarda.map(({ text }) => text),
      ...sheet.resistencias, ...sheet.fraquezas.map(({ text }) => text)].map((text) => `- ${prose(text)}`).join('\n'),
    textBlocks(recursos.condicoes),
  )

  section(t('Movimento e sentidos', 'Movement and senses'),
    facts([
      [t('Combate por turno', 'Combat per turn'), distance(movimento.efetivoPes)],
      [t('Exploração por cena', 'Crawl per scene'), distance(movimento.exploracaoPes)],
      [t('Viagem por jornada', 'Travel per shift'), movimento.viagemMilhasPorJornada === null ? '—' : `${movimento.viagemMilhasPorJornada} mi`],
    ]),
    textBlocks([...movimento.modos, ...sheet.sentidos]),
  )
  section(t('Atributos', 'Stats'),
    table(sheet.atributos.map(({ name }) => name), [sheet.atributos.map(({ value }) => value)]),
  )
  section(t('Perícias', 'Skills'),
    table([t('Perícia', 'Skill'), t('Dificuldade', 'Difficulty'), t('Treinada', 'Trained')],
      sheet.pericias.map(({ name, difficulty, trained }) => [name, difficulty, trained ? t('Sim', 'Yes') : '—'])),
  )

  section(t('Ataques', 'Attacks'),
    combate.ataques.length ? table(
      [t('Ataque', 'Attack'), t('Dano', 'Damage'), t('Crítico', 'Critical'), t('Alcance', 'Range'), t('Empunhadura', 'Grip'), t('Teste', 'Check')],
      combate.ataques.map((attack) => [
        attack.name, [attack.damage, attack.alternativeDamage].filter(Boolean).join(' / '), `${attack.critic}+`,
        attack.rangeFeet === null ? attack.range : distance(attack.rangeFeet), attack.grip,
        attack.skills.map(({ name, difficulty }) => `${name} ${difficulty ?? '—'}`).join(', '),
      ]),
    ) : '',
    combate.ataques.map((attack) => [
      `### ${inline(attack.name)}`,
      ...attack.properties.map(({ id, name, description, active }) => {
        const label = `- **${inline(name)}**`
        if (!active) return `${label} · ${t('Inativa', 'Inactive')}`
        return id === 'grapple' ? label : `${label} · ${prose(description)}`
      }),
      ...(attack.ammunition ?? []).map(({ name, quantity }) => `- ${quantity} × ${inline(name)}`),
      ...attack.notes.map((note) => `- ${prose(note)}`),
    ]).filter((entry) => entry.length > 1).map(([title, ...details]) => `${title}\n\n${details.join('\n')}`).join('\n\n'),
    combate.ataqueNatural ? textBlocks([combate.ataqueNatural]) : '',
  )

  section(t('Traços de ancestralidade', 'Ancestry traits'), textBlocks(habilidades.tracos))
  section(t('Habilidades de classe', 'Class features'), textBlocks(habilidades.habilidadesDeClasse))
  section(t('Talentos', 'Perks'), habilidades.talentos.map(({ nome, escolha, origem, efeito }) => {
    const details: [string, Cell][] = [[t('Origem', 'Source'), origem]]
    if (escolha) details.push([t('Escolha', 'Choice'), escolha])
    return [`### ${inline(nome)}`, facts(details), efeito && prose(efeito)].filter(Boolean).join('\n\n')
  }).join('\n\n'))

  if (magia) {
    const castLabel = ({ name, difficulty }: (typeof magia.feiticos)[number]['conjuracoes'][number]) => `${name} ${difficulty ?? '—'}`
    const checks = new Set(magia.feiticos.flatMap(({ conjuracoes }) => conjuracoes.map(castLabel)))
    const sharedCheck = checks.size === 1 ? facts([[t('Conjuração', 'Casting'), [...checks][0]]]) : ''
    section(t('Feitiços', 'Spells'), sharedCheck, magia.recursos ?? '', magia.redundancia ?? '', magia.feiticos.map((spell) => {
      const details: [string, Cell][] = [[t('Origem', 'Source'), spell.origem]]
      if (spell.damageBase) details.push([t('Dano', 'Damage'), spell.damageBase])
      for (const cast of spell.conjuracoes) {
        if (!sharedCheck) details.push([t('Conjuração', 'Casting'), `${castLabel(cast)} · ${cast.source}`])
        if (cast.discount) details.push([t('Entrega', 'Delivery'), t(
          `${cast.discount} Mana de desconto, uma vez por rodada`,
          `${cast.discount} Mana discount, once per round`,
        )])
      }
      return [
        `### ${inline(spell.name)}`,
        facts(details),
        prose(spell.description),
        spell.duration && `**${t('Duração', 'Duration')}** · ${prose(spell.duration)}`,
        spell.critical && `**${t('Crítico', 'Critical')}** · ${prose(spell.critical)}`,
        spell.upcast && `**${t(glossary.casting.upcast, 'Upcast')}** · ${prose(spell.upcast)}`,
      ].filter(Boolean).join('\n\n')
    }).join('\n\n'))
  }

  if (alquimia) {
    const limit = alquimia.valorDeOficioPorJornadaCobre
    section(t('Fórmulas alquímicas', 'Alchemical formulas'),
      limit === null ? '' : facts([[t('Valor que pode fabricar por jornada', 'Value you can craft per shift'), money(limit, english)]]),
      alquimia.formulas.map((formula) => [
        `### ${inline(formula.name)}`,
        facts([[t('Materiais', 'Materials'), money(formula.custoEmMateriaisCobre, english)], [t('Requisito', 'Requirement'), formula.requisito]]),
        prose(formula.description ?? ''),
        formula.uso && prose(formula.uso),
      ].filter(Boolean).join('\n\n')).join('\n\n'),
    )
  }

  section(t('Inventário', 'Inventory'), facts([
    [t('Saldo', 'Wealth'), inventario.riqueza.valor],
    [t('Espaços ocupados', 'Carried slots'), `${inventario.espacos.ocupados ?? '—'} / ${inventario.espacos.maximo ?? '—'}`],
  ]), table([t('Item', 'Item'), t('Qtd.', 'Qty.'), t('Na carga', 'Carried'), t('Espaços', 'Slots'), t('Em uso', 'In use')],
    inventario.itens.map((item) => [
      [item.nome, item.material?.name].filter(Boolean).join(' · '),
      item.quantidade, item.quantidadeCarregada, item.espacosOcupados,
      item.vestido ? t('Vestido', 'Worn') : item.equipado ? `${item.equipado} × ${t('Equipado', 'Equipped')}` : '—',
    ])))
  section(t('Decisões da mesa', 'GM rulings'), sheet.decisoesDaMesa.map((text) => `- ${prose(text)}`).join('\n'))
  section(t('Anotações', 'Notes'), identidade.notas.trim().split(/\r?\n/).map(inline).join('\n'))
  return `${blocks.join('\n\n')}\n`
}
