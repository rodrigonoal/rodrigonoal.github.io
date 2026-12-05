import { glossary } from '../catalog/glossary'
import { money } from '../domain/choices'
import { preparationDurationName } from '../domain/prepared-spells'
import { distanceText, formatDistance } from '../sheet/distance'
import { formatSessionTime } from '../sheet/session-time'
import { combatOverview } from './combat'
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
  const { attacks, rows, casts } = combatOverview(sheet)
  const blocks = [
    `# ${inline(identidade.nome || t('Ficha de personagem', 'Character sheet'))}`,
    [identidade.ancestralidade.nome, identidade.classe.nome, `${t('Nível', 'Level')} ${identidade.nivel}`, `${identidade.xp} XP`]
      .filter(Boolean).map(inline).join(' · '),
    [identidade.ancestralidade.tipo, identidade.tamanhoAtual ?? identidade.ancestralidade.tamanho, sheet.rulesetVersion].filter(Boolean).map(inline).join(' · '),
  ]
  const section = (title: string, ...content: string[]) => {
    const body = content.filter(Boolean)
    if (body.length) blocks.push(`## ${title}`, ...body)
  }

  section(t('Atributos', 'Stats'), table([t('Atributo', 'Stat'), t('Valor', 'Score')],
    sheet.atributos.map(({ name, value }) => [name, value]),
  ))
  const resources: [string, Cell][] = [
    [t('Pontos de vida', 'Hit points'), `${recursos.pv.atual ?? '—'} / ${recursos.pv.maximo ?? '—'}`],
    [t('Armadura', 'Armor'), recursos.armadura],
    [t('Sorte', 'Luck'), recursos.sorte.atual],
    [t('Fadiga', 'Fatigue'), recursos.fadiga],
  ]
  if (recursos.mana !== null) resources.push(['Mana', `${recursos.mana.atual} / ${recursos.mana.maximo}`])
  if (recursos.limiteDeConjuracao !== null) resources.push([t(glossary.casting.castMax, 'Max Mana per Spell'), recursos.limiteDeConjuracao])
  if (recursos.limiteDeConjuracaoRapida !== undefined) resources.push([t('Limite da Conjuração rápida', 'Quickening limit'), recursos.limiteDeConjuracaoRapida])
  if (recursos.efeitosDeClasse) resources.push([t('Efeitos de classe', 'Class effects'), recursos.efeitosDeClasse.join(' · ')])
  if (recursos.resistenciasTemporarias?.length) resources.push([t('Poções de resistência', 'Resistance potions'), recursos.resistenciasTemporarias
    .map(({ nome, rodadasRestantes }) => `${nome} · ${rodadasRestantes} ${rodadasRestantes === 1 ? t('rodada', 'round') : t('rodadas', 'rounds')}`).join(' / ')])
  if (recursos.pocoesAtivas?.length) resources.push([t('Poções ativas', 'Active potions'), recursos.pocoesAtivas
    .map(({ nome, efeito, rodadasRestantes }) => `${nome} · ${efeito} · ${rodadasRestantes} ${rodadasRestantes === 1 ? t('rodada', 'round') : t('rodadas', 'rounds')}`).join(' / ')])
  if (recursos.exposicoesAlquimicas?.length) resources.push([t('Exposições alquímicas', 'Alchemical exposures'), recursos.exposicoesAlquimicas
    .map(({ nome, efeito, finsDeTurnoRestantes }) => `${nome} · ${efeito} · ${t('Fins de turno restantes', 'Turn endings remaining')} ${finsDeTurnoRestantes}`).join(' / ')])
  if (recursos.recargaDeInvulnerabilidade) {
    const remaining = recursos.recargaDeInvulnerabilidade.rodadasRestantes
    resources.push([t('Recarga de Invulnerabilidade', 'Invulnerability cooldown'), `${remaining} ${remaining === 1 ? t('rodada', 'round') : t('rodadas', 'rounds')}`])
  }
  if (sheet.imunidades.length) resources.push([t('Imunidades', 'Immunities'), sheet.imunidades.join(' · ')])
  if (recursos.feiticosEmConcentracao) resources.push([t(glossary.casting.focus, 'Focus'), recursos.feiticosEmConcentracao
    .map(({ nome, efeitoAdicional, efeitoPrincipalInativo }) => efeitoAdicional
      ? efeitoPrincipalInativo ? efeitoAdicional.nome : `${nome} + ${efeitoAdicional.nome}` : nome).join(' · ')])
  if (recursos.preparosDeFeitico) resources.push([t('Preparos de feitiço', 'Spell preparations'), recursos.preparosDeFeitico
    .map(({ nome, entrega, localOuArma, duracao }) => [localOuArma, entrega === 'glyph' ? t('Glifo', 'Glyph') : t('Imbuir', 'Imbue'), nome,
      duracao && preparationDurationName(duracao, english)].filter(Boolean).join(' · ')).join(' / ')])
  if (recursos.protecao) resources.push([t('Escudo Arcano', 'Ward'), recursos.protecao
    .map(({ alvos, incluiPersonagem }) => `${alvos} ${t(alvos === 1 ? 'alvo' : 'alvos', alvos === 1 ? 'target' : 'targets')}${incluiPersonagem ? ` · ${t('+1 Armadura própria', '+1 own Armor')}` : ''}`).join(' / ')])
  if (recursos.limitesDeRecuperacao) resources.push([t('Recuperações em espera', 'Recovery restrictions'), recursos.limitesDeRecuperacao.join(' · ')])
  if (recursos.rodadasSemRespirar !== undefined) resources.push([t('Rodadas sem respirar', 'Rounds without air'),
    `${recursos.rodadasSemRespirar} / ${recursos.limiteSemArEmRodadas}`])
  if (recursos.rodadasRegistradas !== undefined) resources.push([t('Tempo registrado', 'Time recorded'),
    formatSessionTime(recursos.rodadasRegistradas, english)])
  if (recursos.ultimoControleEncerrado) resources.push([t('Controle encerrado', 'Control ended'),
    [recursos.ultimoControleEncerrado.alvo, recursos.ultimoControleEncerrado.atitude].join(' · ')])
  if (recursos.jornadasDeViagemDesdeDescanso !== undefined) resources.push([t('Jornadas de viagem desde o Descanso', 'Travel Shifts since Rest'),
    recursos.jornadasDeViagemDesdeDescanso])
  if (recursos.dadosDeRegeneracao) resources.push([t('Regeneração', 'Regeneration'),
    (recursos.efeitosDeRegeneracao?.map(({ notacao }) => notacao) ?? recursos.dadosDeRegeneracao.map((die) => `Cd${die}`)).join(' · ')])
  if (recursos.dadosDeEstudo) resources.push([t('Dados de Estudo', 'Studied dice'), `${recursos.dadosDeEstudo.total}d6`])
  if (recursos.misturas) resources.push([t('Misturas ativas', 'Active mixtures'), recursos.misturas.map((items) => items.map(({ nome }) => nome).join(' + ')).join(' · ')])
  section(t('Recursos', 'Resources'), facts(resources))
  section(t('Velocidades', 'Speed'), facts([
    [t('Combate por turno', 'Combat per turn'), distance(movimento.efetivoPes)],
    ...(movimento.vooPesPorTurno !== undefined ? [[t('Voo por turno', 'Fly per turn'), distance(movimento.vooPesPorTurno)]] satisfies [string, Cell][] : []),
    [t('Exploração por cena', 'Crawl per scene'), distance(movimento.exploracaoPes)],
    [t('Viagem por jornada', 'Travel per shift'), movimento.viagemMilhasPorJornada === null ? '—' : `${movimento.viagemMilhasPorJornada} mi`],
  ]))
  section(t('Resistências', 'Saves'),
    table([t('Resistência', 'Save'), t('Dificuldade', 'Difficulty')], sheet.salvaguardas.map((save) => [save.name, save.difficulty])),
  )
  section(t('Perícias', 'Skills'),
    table([t('Perícia', 'Skill'), t('Dificuldade', 'Difficulty'), t('Treinada', 'Trained')],
      sheet.pericias.map(({ name, difficulty, trained }) => [name, difficulty, trained ? t('Sim', 'Yes') : '—'])),
  )
  section(t('Ataques', 'Attacks'), rows.length ? table(
    [t('Ataque', 'Attack'), t('Dano', 'Damage'), t('Crítico', 'Critical'), t('Alcance', 'Range'), t('Empunhadura', 'Grip'), t('Teste', 'Check')],
    rows.map(({ name, damage, critical, range, grip, check }) => [name, damage, critical, range, grip, check]),
  ) : '')

  blocks.push('---')
  section(t('Inventário', 'Inventory'), facts([
    [t('Saldo', 'Wealth'), inventario.riqueza.valor],
    [t('Espaços ocupados', 'Carried slots'), `${inventario.espacos.ocupados ?? '—'} / ${inventario.espacos.maximo ?? '—'}`],
    ...(inventario.materiaisNaCargaCobre === undefined ? [] : [
      [t('Materiais na carga', 'Carried materials'), money(inventario.materiaisNaCargaCobre, english)] as [string, string],
    ]),
  ]), table([t('Item', 'Item'), t('Carga', 'Carried'), t('Espaços', 'Slots'), t('Em uso', 'In use')],
    inventario.itens.map((item) => [
      [item.nome, item.material?.name, item.quantidadeGasta ? t(`Gasto · ${item.quantidadeGasta}`, `${item.quantidadeGasta} spent`) : ''].filter(Boolean).join(' · '),
      item.quantidadeCarregada === item.quantidade ? item.quantidade : `${item.quantidadeCarregada}/${item.quantidade}`,
      item.espacosOcupados, item.vestido ? t('Vestido', 'Worn') : item.equipado ? `${item.equipado} × ${t('Equipado', 'Equipped')}` : '—',
    ])))
  section(t('Modificadores e sentidos', 'Modifiers and senses'),
    [...sheet.salvaguardas.flatMap((save) => save.modifiers), ...sheet.modificadoresSituacionaisDeSalvaguarda.map(({ text }) => text),
      ...sheet.resistencias, ...sheet.fraquezas.map(({ text }) => text)].map((text) => `- ${prose(text)}`).join('\n'),
    textBlocks([...movimento.modos.filter(({ name }) => name !== 'Caminhada' && name !== 'Walk'), ...sheet.sentidos, ...recursos.condicoes]),
    textBlocks((recursos.fontesDeCondicao ?? []).map(({ nome, descricao }) => ({ name: nome, text: descricao }))),
  )
  section(t('Regras dos ataques', 'Attack details'),
    attacks.map((attack) => [
      `### ${inline(attack.name)}`,
      ...attack.properties.map(({ id, name, description, active }) => {
        const label = `- **${inline(name)}**`
        if (!active) return `${label} · ${t('Inativa', 'Inactive')}`
        return id === 'grapple' ? label : `${label} · ${prose(description)}`
      }),
      ...(attack.ammunition ?? []).map(({ name, quantity }) => `- ${quantity} × ${inline(name)}`),
      ...attack.notes.map((note) => `- ${prose(note)}`),
    ]).filter((entry) => entry.length > 1).map(([title, ...details]) => `${title}\n\n${details.join('\n')}`).join('\n\n'),
    combate.ataqueNatural && !habilidades.tracos.some(({ id }) => id === combate.ataqueNatural?.id) ? textBlocks([combate.ataqueNatural]) : '',
  )
  section(t('Decisões da mesa', 'GM rulings'), sheet.decisoesDaMesa.map((text) => `- ${prose(text)}`).join('\n'))

  section(t('Traços e habilidades', 'Traits and features'), textBlocks([...habilidades.tracos, ...habilidades.habilidadesDeClasse]))
  section(t('Talentos', 'Perks'), habilidades.talentos.map(({ nome, escolha, origem, efeito }) => {
    const details: [string, Cell][] = [[t('Origem', 'Source'), origem]]
    if (escolha) details.push([t('Escolha', 'Choice'), escolha])
    return [`### ${inline(nome)}`, facts(details), efeito && prose(efeito)].filter(Boolean).join('\n\n')
  }).join('\n\n'))

  if (magia) {
    const castLabel = ({ name, difficulty }: (typeof magia.feiticos)[number]['conjuracoes'][number]) => `${name} ${difficulty ?? '—'}`
    section(t('Feitiços', 'Spells'), magia.recursos ? prose(magia.recursos) : '', magia.redundancia ? prose(magia.redundancia) : '', magia.feiticos.map((spell) => {
      const details: [string, Cell][] = [[t('Origem', 'Source'), spell.origem]]
      if (spell.temporario) details.push([t('Duração do aprendizado', 'Learned for'), t('Até o fim da Jornada', 'Until the end of the Shift')])
      if (spell.damageBase) details.push([t('Dano', 'Damage'), spell.damageBase])
      for (const cast of spell.conjuracoes) {
        if (casts.length > 1) details.push([t('Conjuração', 'Casting'), `${castLabel(cast)} · ${cast.source}`])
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

  section(t('Anotações', 'Notes'), identidade.notas.trim().split(/\r?\n/).map(inline).join('\n'))
  return `${blocks.join('\n\n')}\n`
}
