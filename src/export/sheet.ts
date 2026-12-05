import { equipmentRules, startingPacks } from '../catalog/gear'
import { traitTitles } from '../catalog/editorial-names'
import { draconicName, elementName, traitText } from '../catalog/draconic'
import { equipmentRulesEn, gearCategoriesEn, gearDescriptionsEn, metalsEn, weaponPropertiesEn } from '../catalog/gear-en'
import { alchemyItems, alchemyItemUse, alchemyUseRules } from '../catalog/magic'
import { englishAlchemyItems, englishAlchemyItemUse, englishAlchemyUseRules } from '../catalog/magic-en'
import { englishPeopleText } from '../catalog/people-en'
import { englishPeopleNames } from '../catalog/character-names'
import { englishCoreRules, englishSkillDescriptions, englishElements, englishSkills, englishStats, englishTypes } from '../catalog/locale'
import { statusRules } from '../catalog/status'
import { coreRules, deriveCharacter } from '../domain/character'
import { spellById } from '../domain/abilities'
import { attackCrit, attackInPlay, purchasePrice } from '../domain/gear'
import { beingTypes, damageKindNames, money, skills, stats } from '../domain/choices'
import type { Decisions } from '../domain/choices'
import { initialPlay, playResources } from '../domain/play'
import { trackedCondition } from '../domain/condition-effects'
import { conditionSourceName } from '../domain/sleep-play'
import { alchemicalEffectNote, isTimedExposure, timedExposureName } from '../domain/alchemical-exposure'
import { controlledBeing, isControlPotion, mindPotionName, perceptionBenefit } from '../domain/mind-potions'
import { polymorphPotion } from '../domain/polymorph-potion'
import { holyDiverSaveInEnglish } from '../domain/class-play'
import { imbuedWeaponLine } from '../domain/prepared-spells'
import { resistanceElements } from '../domain/damage-play'
import { boulderAttack, breathAttackDamage, breathAttackText } from '../domain/combat-play'
import type { PlayedAttack } from '../domain/combat-play'
import { sizeName } from '../domain/size-play'
import { regenerationNotation, regenerationPotency, regenerationSides } from '../domain/potion-play'
import { studiedCount } from '../domain/study-play'
import { potionSupply } from '../domain/supplies'
import { formatDistance } from '../sheet/distance'
import { formatSessionTime } from '../sheet/session-time'
import { alchemicalItems, carriedMaterials } from '../domain/alchemy-play'
import { exportMagic } from './magic'
import { formatSheetMarkdown } from './markdown'

export const schemaVersion = 1
export const rulesetVersion = 'Vagabond Core Rulebook v3 Alpha 4'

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

function sheetPayload(state: Decisions, english: boolean) {
  const sheet = deriveCharacter(state)
  if (!sheet.ready) throw new Error('Complete as pendências da ficha antes de exportar.')
  const { ancestry, heroClass, gear } = sheet
  const play = state.play ?? initialPlay
  const current = playResources(play, sheet)
  const speed = state.play ? current.speed : sheet.speed
  const conditions = current.beast ? [] : sheet.conditions.filter(({ id }) => trackedCondition(id) && current.conditions.has(id))
    .map((condition) => english ? { id: condition.id, ...statusRules.restrained.en } : condition)
  const activeConditions = [...current.conditions].filter((id) => !conditions.some((condition) => condition.id === id))
    .map((id) => ({ id, ...statusRules[id][english ? 'en' : 'pt'] }))
  const conditionEffects = play.effects?.map(({ id, source, duration, damage, damageType, detail, unconsciousCause, alchemicalSource, damagePotency }) => {
    const time = duration?.kind === 'countdown' ? `Cd${duration.sides}${damagePotency ? '!' : ''}`
      : duration?.kind === 'rounds' ? duration.remaining === 1 ? english ? '1 round left' : '1 rodada restante'
        : english ? `${duration.remaining} rounds left` : `${duration.remaining} rodadas restantes` : undefined
    const recurring = damage === 'table' ? english ? 'Damage recorded at the table' : 'Dano registrado pela mesa'
      : damage === 'countdown' ? english ? 'Countdown die damage' : 'Dano do dado regressivo' : undefined
    const nome = statusRules[id][english ? 'en' : 'pt'].name
    const tipo = damageType ? damageKindNames[damageType][english ? 1 : 0] : undefined
    const fonte = conditionSourceName({ source, unconsciousCause, alchemicalSource }, english)
    const potency = damagePotency && (english ? `Potency +${damagePotency} per die` : `Potência +${damagePotency} por dado`)
    const descricao = [fonte, time, recurring, tipo, potency, detail, alchemicalEffectNote(alchemicalSource, english)].filter(Boolean).join(' · ')
    return { id, nome, fonte, duracao: duration, dano: damage, ...(damageType && { tipoDeDano: damageType }),
      ...(unconsciousCause && { causaDaInconsciencia: unconsciousCause }),
      ...(alchemicalSource && { origemAlquimica: alchemicalSource }), ...(damagePotency && { potenciaPorDado: damagePotency }),
      detalhe: detail, descricao, ativa: current.conditions.has(id) }
  }) ?? []
  const { magic, alchemy } = exportMagic(sheet, english)
  const feature = ({ englishText, ...entry }: typeof sheet.traits[number]) => ({
    ...publicEntry(entry), ...(english ? { name: entry.original, text: englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text } : {}),
  })
  const sourceName = (source: string) => english ? namedSource(source) : source
  const shownName = (entry: { name: string; original: string } | undefined) => english ? entry?.original : entry?.name
  const alchemicalExposures = Object.entries(current.alchemicalExposures ?? {}).flatMap(([id, turns]) => isTimedExposure(id) ? [{
    id, nome: shownName(alchemyById.get(id)), efeito: timedExposureName(id, english), finsDeTurnoRestantes: turns,
    ...(id === 'levin-shell' && { ativo: current.conditions.has('dazed') }),
  }] : [])
  const potions = current.potions
  const { potionFocus } = current
  const beastName = current.beast && shownName(current.beast)
  const potionForm = beastName && play.beastForm?.duration === 'potion' ? play.beastForm : undefined
  const invulnerabilityName = potions.invulnerabilityRank && shownName(alchemyById.get(potionSupply('invulnerability', potions.invulnerabilityRank)))
  const activePotions = [
    ...(potions.armoredRounds ? [{
      id: 'invulnerability', nome: invulnerabilityName, rodadasRestantes: potions.armoredRounds,
      bonusDeArmadura: potions.armorAndSaveBonus, bonusDeResistencia: potions.armorAndSaveBonus,
      efeito: english ? `+${potions.armorAndSaveBonus} Armor and Saves` : `+${potions.armorAndSaveBonus} em Armadura e Resistências`,
    }] : []),
    ...potions.speedDoses.map(({ rank, remaining }) => ({
      id: 'speed', nome: shownName(alchemyById.get(potionSupply('speed', rank))), rodadasRestantes: remaining,
      bonusDeVelocidadePes: 5 * rank,
      efeito: `+${formatDistance(5 * rank, english, true)} ${english ? 'Speed' : 'de Velocidade'}`,
    })),
    ...(potions.freedomRounds ? [{
      id: 'freedom', nome: shownName(alchemyById.get('potion-freedom')), rodadasRestantes: potions.freedomRounds,
      efeito: english ? 'Immune to Restrained and Paralyzed' : 'Imune a Contido e Paralisado',
    }] : []),
    ...(potions.clearbreathRounds ? [{
      id: 'clearbreath', nome: shownName(alchemyById.get('clearbreath')), rodadasRestantes: potions.clearbreathRounds,
      efeito: english ? 'Favor on Saves against foul smells and gases' : 'Vantagem em Resistências contra odores nocivos e gases',
    }] : []),
    ...(potions.longbreathRounds ? [{
      id: 'longbreath', nome: shownName(alchemyById.get('longbreath')), rodadasRestantes: potions.longbreathRounds,
      efeito: current.breathing.protectedNow ? english ? 'Time without air is paused' : 'Pausa na contagem de falta de ar'
        : english ? 'Protection paused while Incapacitated' : 'Proteção suspensa enquanto Incapacitado',
    }] : []),
    ...(potions.flyingRounds ? [{
      id: 'flying', nome: shownName(alchemyById.get('potion-flying')), rodadasRestantes: potions.flyingRounds,
      efeito: `${english ? 'Fly' : 'Voo'} · ${formatDistance(current.flySpeed ?? 0, english, true)} ${english ? 'per Turn' : 'por turno'}`,
    }] : []),
    ...(potions.levitationRounds ? [{
      id: 'levitation', nome: shownName(alchemyById.get('potion-levitation')), rodadasRestantes: potions.levitationRounds,
      efeito: english ? 'Vertical flight. Horizontal movement requires momentum.' : 'Voo vertical. O movimento horizontal exige impulso.',
    }] : []),
    ...(potions.gaseousRounds ? [{
      id: 'gaseous', nome: shownName(alchemyById.get('potion-gaseous-form')), rodadasRestantes: potions.gaseousRounds,
      efeito: english ? 'Pass through tiny gaps. Immune to damage from non-Relic Attacks. Cannot Equip, Attack, or Cast.'
        : 'Atravesse frestas. Imune a dano de Ataques feitos sem Relíquias. Equipar, Atacar e Conjurar estão indisponíveis.',
    }] : []),
    ...(potions.iceSkinRounds ? [{
      id: 'ice-skin', nome: shownName(alchemyById.get('ice-skin')), rodadasRestantes: potions.iceSkinRounds,
      efeito: english ? 'Protected from Bitter Cold' : 'Proteção contra Frio Intenso',
    }] : []),
    ...(potions.giantStrengthRounds ? [{
      id: 'giant-strength', nome: shownName(alchemyById.get('potion-giant-strength')), rodadasRestantes: potions.giantStrengthRounds,
      efeito: english ? 'One extra attack damage die. Boulders are Thrown Melee Weapons.' : 'Um dado extra de dano em ataques. Rochedos são armas brancas arremessáveis.',
    }] : []),
    ...(potions.growthRounds ? [{
      id: 'growth', nome: shownName(alchemyById.get('potion-growth')), rodadasRestantes: potions.growthRounds,
      efeito: english ? 'One Size category larger and one extra attack damage die.' : 'Uma categoria de Tamanho maior e um dado extra de dano em ataques.',
    }] : []),
    ...(potions.diminutionRounds ? [{
      id: 'diminution', nome: shownName(alchemyById.get('potion-diminution')), rodadasRestantes: potions.diminutionRounds,
      efeito: english ? 'Small. Reduce damage dice by one size, to a minimum of d4.' : 'Pequeno. Reduza os dados de dano em uma categoria, até o mínimo de d4.',
    }] : []),
    ...(potionForm ? [{
      id: 'polymorph', nome: shownName(alchemyById.get(polymorphPotion)), rodadasRestantes: potionForm.remaining,
      efeito: [beastName, current.formProfile?.notes].filter(Boolean).join(' · '),
    }] : []),
    ...potions.mindPotions.map(({ family, item, remaining }) => ({
      id: family, nome: shownName(alchemyById.get(item)), rodadasRestantes: remaining,
      efeito: isControlPotion(family)
        ? potionFocus?.family === family
          ? `${controlledBeing(potionFocus, english)} · ${english ? 'Charmed under your control' : 'Encantado sob seu controle'}`
          : play.controlAttempts?.includes(family)
            ? english ? 'Target already chosen' : 'Alvo já escolhido'
            : english ? 'Choose a visible target and make a Will Save.' : 'Escolha um alvo visível e faça um teste de Vontade.'
        : family === 'esp' && potionFocus?.family !== 'esp'
          ? english ? 'Telepathy available with Focus' : 'Telepatia disponível com Concentração'
          : perceptionBenefit(family, english),
    })),
  ]
  const focus = current.focuses.map((entry) => ({ id: entry.id, nome: shownName(entry),
    ...(entry.additionalEffect && { efeitoAdicional: { id: entry.additionalEffect.id, nome: shownName(entry.additionalEffect) } }),
    ...(entry.primaryInactive && { efeitoPrincipalInativo: true }),
  }))
  const sorcery = play.sorcery
  const lifeReturn = play.healing?.revived
  const twinned = heroClass?.id === 'sorcerer' && sheet.level >= 6
    ? Object.entries(play.turnCasts ?? {}).filter(([, count]) => count === 1).map(([id]) => shownName(spellById.get(id))).filter(Boolean) : []
  const classNotes = [
    current.rage ? english ? `Rage · ${current.rage.remaining} ${current.rage.remaining === 1 ? 'round' : 'rounds'} remaining`
      : `Fúria · ${current.rage.remaining} ${current.rage.remaining === 1 ? 'rodada restante' : 'rodadas restantes'}` : '',
    heroClass?.id === 'fighter' && play.momentum ? english ? 'Momentum · Favor on next attack' : 'Ímpeto · Vantagem no próximo ataque' : '',
    heroClass?.id === 'gunslinger' && play.gunslinger?.deadeye ? `${english ? 'Deadeye' : 'Mira letal'} · ${play.gunslinger.deadeye}/3` : '',
    heroClass?.id === 'gunslinger' && play.gunslinger?.ironsUsed ? english ? 'Shooting Irons already used this round' : 'Tiro defensivo já usado nesta rodada' : '',
    twinned.length ? `${english ? 'Twinned Spell · Favor on second casting this Turn' : 'Feitiço gêmeo · Vantagem na segunda conjuração do turno'} · ${twinned.join(', ')}` : '',
    current.moxie ? english ? `Moxie · alive at 0 HP · Cd${current.moxie.sides}` : `Coragem · vivo a 0 PV · Cd${current.moxie.sides}` : '',
    heroClass?.id === 'revelator' && play.paragonUsed ? english ? 'Paragon’s Aura used this Round' : 'Aura exemplar usada nesta rodada' : '',
    play.guardianUsed && sheet.countPerk('guardian-angel') ? english ? 'Guardian Angel used this Round' : 'Anjo da guarda usado nesta rodada' : '',
    sorcery?.spentHp ? english ? `Tap reduces Max HP by ${sorcery.spentHp} until Rest` : `Sacrifício vital reduz os PV máximos em ${sorcery.spentHp} até o Descanso` : '',
    sorcery?.powers.length ? english ? `Overpowered · ${sorcery.powers.length} × Cd4!` : `Poder avassalador · ${sorcery.powers.length} × Cd4!` : '',
    sorcery?.doomed ? english ? 'Death delayed until the countdown ends' : 'Morte adiada até o fim da contagem' : '',
    sorcery?.vaporized ? english ? 'Body vaporized' : 'Corpo vaporizado' : '',
    beastName && !potionForm ? `${english ? 'Beast form' : 'Forma de fera'} · ${beastName}` : '',
    lifeReturn?.pending ? english ? 'Life revival pending at the start of your next Turn'
      : 'Reanimação de Reviver pendente para o início do seu próximo turno' : '',
  ].filter(Boolean)
  const recoveryLimits = [
    play.breatherUsed && (english ? 'Breather healing used this Shift' : 'Cura da Pausa usada na Jornada'),
    play.staminaUsed && (english ? 'Endless Stamina used today' : 'Vigor incansável usado no dia'),
    play.secondWindUsed && (english ? 'Second Wind used this Shift' : 'Retomar o fôlego usado na Jornada'),
    play.medicUsed && (english ? 'Medic healing received this Shift' : 'Cura de Curandeiro recebida na Jornada'),
    play.manaPotionUsed && (english ? 'Mana Potion waits for Mana recovery from a Rest' : 'Poção de Mana aguarda reposição de Mana por Descanso'),
    play.forceUsed && (english ? 'Force of Nature used this Shift' : 'Força da natureza usada na Jornada'),
    play.revivifyUsed && (play.revivifyRounds === undefined ? english ? 'Revivify used today' : 'Reviver usado no dia'
      : `${english ? 'Revivify cooldown' : 'Recarga de Reviver'} · ${formatSessionTime(play.revivifyRounds, english)}`),
    play.recallUsed && (english ? 'Esoteric Recall · 1 Fatigue for another use before Rest' : 'Repertório flexível · +1 Fadiga por uso antes do Descanso'),
    play.healing?.bonusUsed && (english ? 'Overheal bonus used this Action' : 'Bônus de Cura excedente usado na ação'),
    play.healing?.overflowUsed && (english ? 'Overheal redirected this Turn' : 'Cura excedente transferida no turno'),
    play.rallyUsed && sheet.countPerk('rally') > 0 && (english ? 'Rally used this Shift' : 'Brado retumbante usado na Jornada'),
    play.sacrificeUsed && sheet.countPerk('selfless') > 0 && (english ? 'Selfless used this Turn' : 'Sacrifício usado no turno'),
  ].filter((note): note is string => typeof note === 'string')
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
  const berserk = current.conditions.has('berserk')
  const attacks: PlayedAttack[] = (current.gaseous ? [] : gear.attacks).map((attack) => attackInPlay(attack, berserk, {
    incapacitated: current.conditions.has('incapacitated'), deadeye: heroClass?.id === 'gunslinger' ? play.gunslinger?.deadeye : undefined,
    ignoreRestraint: !current.conditions.has('restrained'), dice: current.attackDice,
  }))
  if (current.canAttack && potions.giantStrengthRounds) attacks.push(boulderAttack(sheet, current.attackDice, berserk))
  const currentSize = current.size && (potions.growthRounds || potions.diminutionRounds) ? sizeName(current.size, english) : undefined
  const effectiveSize = current.sizeForGrapple && current.sizeForGrapple !== current.size
    ? `${sizeName(current.sizeForGrapple, english)} ${english ? 'for grappling and shoving' : 'para Agarrar e Empurrar'}` : null
  const activeTraitText = (entry: typeof sheet.traits[number]) => {
    const text = traitText(entry, sheet.draconicElement, english)
    return entry.id === sheet.natural?.id ? breathAttackText(text, current.attackDice) : text
  }
  return {
    schemaVersion, rulesetVersion, idioma: english ? 'en' : 'pt-BR', escolhas: choices,
    identidade: {
      nome: state.name.trim(), genero: state.gender ?? 'masculine', nivel: sheet.level, xp: state.progress?.xp ?? 0,
      ancestralidade: { id: ancestry?.id, nome: ancestry && draconicName(english ? ancestry.original : ancestry.name, sheet.draconicElement, english), tipo: english && ancestry ? englishTypes[ancestry.type] : ancestry?.type, tamanho: english && ancestry ? 'Medium' : ancestry?.size },
      classe: { id: heroClass?.id, nome: shownName(heroClass) },
      ...(currentSize && { tamanhoAtual: currentSize }), tamanhoEfetivo: effectiveSize, notas: state.notes,
    },
    ...(state.progress && { progressao: { metodo: state.progress.method, marcos: state.progress.milestones,
      avancos: state.progress.advances, revisoesDeHabilidade: state.progress.revisions,
    } }),
    recursos: {
      pv: { atual: current.hp, maximo: current.maxHp }, armadura: current.armor, sorte: { atual: current.luck, atributo: sheet.luck },
      ...(current.beast && play.beastForm && { formaDeFera: {
        id: current.beast.id, nome: beastName, duracao: play.beastForm.duration,
        ...(potionForm && { rodadas: potionForm.remaining, selecao: potionForm.choice.kind,
          ...(potionForm.choice.kind === 'rolled' && { d66: potionForm.choice.roll }),
          ...(current.formProfile && { fichaDaMesa: current.formProfile }),
        }),
      } }),
      ...(potionFocus && { concentracaoDePocao: { id: potionFocus.family, nome: mindPotionName(potionFocus.family, english),
        ...(potionFocus.family !== 'esp' && { tipoDeAlvo: potionFocus.target, alvo: controlledBeing(potionFocus, english) }),
      } }),
      ...(play.lastHostile && { ultimoControleEncerrado: {
        id: play.lastHostile.family, tipoDeAlvo: play.lastHostile.target, alvo: controlledBeing(play.lastHostile, english),
        atitude: english ? 'Hostile' : 'Hostil',
      } }),
      ...(lifeReturn && { ultimaReanimacao: { pv: lifeReturn.hp, fadiga: lifeReturn.fatigue, pendente: !!lifeReturn.pending } }),
      mana: sheet.mana === null ? null : { atual: current.mana, maximo: sheet.mana }, limiteDeConjuracao: current.castMax,
      ...(current.fastCastMax !== null && { limiteDeConjuracaoRapida: current.fastCastMax }),
      ...(sorcery && { feiticaria: {
        pvMaximosSacrificados: sorcery.spentHp, dadosDePoderAvassalador: sorcery.powers.length, bonusDeConjuracao: sorcery.burst,
        morteAdiada: sorcery.doomed ?? false, vaporizado: sorcery.vaporized ?? false,
      } }),
      ...(classNotes.length > 0 && { efeitosDeClasse: classNotes }),
      ...(current.resistanceEffects && { resistenciasTemporarias: resistanceElements.flatMap((id) => {
        const remaining = current.resistanceEffects?.[id]
        return remaining ? [{ id, nome: elementName(id, english), rodadasRestantes: remaining, reducaoPorDado: 1, bonusDeResistencia: 2 }] : []
      }) }),
      ...(activePotions.length > 0 && { pocoesAtivas: activePotions }),
      ...(alchemicalExposures.length > 0 && { exposicoesAlquimicas: alchemicalExposures }),
      ...(potions.waitRounds > 0 && { recargaDeInvulnerabilidade: { rodadasRestantes: potions.waitRounds } }),
      fadiga: play.fatigue, condicoes: state.play ? [...conditions, ...activeConditions] : conditions,
      ...(play.deathCause && { causaDaQueda: play.deathCause }),
      ...(conditionEffects.length > 0 && { fontesDeCondicao: conditionEffects }),
      ...(play.rounds !== undefined && { rodadasRegistradas: play.rounds }),
      ...(play.revivifyRounds !== undefined && { recargaDeReviver: { rodadasRestantes: play.revivifyRounds } }),
      ...(play.breath !== undefined && { rodadasSemRespirar: play.breath, limiteSemArEmRodadas: current.breathing.limit }),
      ...(play.travelShifts !== undefined && { jornadasDeViagemDesdeDescanso: play.travelShifts }),
      ...(play.regenerations?.length && { dadosDeRegeneracao: play.regenerations.map(regenerationSides) }),
      ...(play.regenerations?.some(regenerationPotency) && { efeitosDeRegeneracao: play.regenerations.map((effect) => ({
        dado: regenerationSides(effect), bonusPorDado: regenerationPotency(effect), notacao: regenerationNotation(effect),
      })) }),
      ...(studiedCount(play.studyDice) > 0 && { dadosDeEstudo: { total: studiedCount(play.studyDice), expiramPorJornada: play.studyDice } }),
      ...(play.alchemy?.mixtures?.length && { misturas: play.alchemy.mixtures.map(({ items }) =>
        items.map((id) => ({ id, nome: shownName(alchemicalItems.get(id)) }))) }),
      ...(current.preparations.length > 0 && { preparosDeFeitico: current.preparations.map(({ id, spell, delivery, label, duration, weapon }) => {
        const line = weapon && imbuedWeaponLine(sheet, weapon)
        const localized = english && line && weapon ? `${line.item.original}${line.quantity > 1 ? ` (${weapon.copy})` : ''}` : label
        return { id, feitico: spell, nome: shownName(spellById.get(spell)), entrega: delivery, localOuArma: localized,
          ...(duration && { duracao: duration }) }
      }) }),
      ...(current.wards.length > 0 && { protecao: current.wards.map(({ id, count, self, focus, unwilling }) => ({
        id, alvos: count, incluiPersonagem: self, concentracao: focus, alvosInvoluntarios: unwilling,
      })) }),
      ...(focus.length > 0 && { concentracao: focus[0], feiticosEmConcentracao: focus }),
      ...(state.play && { recuperacoes: {
        pausaComRacaoUsadaNaJornada: play.breatherUsed,
        vigorIncansavelUsadoNoDia: play.staminaUsed ?? false,
        retomarOFolegoUsadoNaJornada: play.secondWindUsed ?? false,
        curaDeCurandeiroRecebidaNaJornada: play.medicUsed ?? false,
        pocaoDeManaAguardaDescanso: play.manaPotionUsed ?? false,
      } }),
      ...(recoveryLimits.length > 0 && { limitesDeRecuperacao: recoveryLimits }),
    },
    movimento: { basePes: sheet.speedBase, bonusPes: sheet.speedBonus, efetivoPes: speed, exploracaoPes: sheet.crawl,
      ...(current.flySpeed !== null && { vooPesPorTurno: current.flySpeed }),
      viagemMilhasPorJornada: speed === null ? null : speed / 5, modos: english ? sheet.modes.map(localizeMode) : sheet.modes },
    sentidos: english ? sheet.senses.map(() => ({ name: 'Darksight', text: 'You can see in darkness.' })) : sheet.senses,
    resistencias: sheet.resistance && state.resistance ? [english ? `Half damage from ${englishElements[state.resistance]}.` : `Metade do dano de ${sheet.resistance.toLocaleLowerCase('pt-BR')}.`] : [],
    imunidades: current.immune.map((id) => statusRules[id][english ? 'en' : 'pt'].name),
    fraquezas: sheet.weaknesses.map(({ id, pt, en }) => ({ id, text: english ? en : pt })),
    atributos: sheet.stats.map((stat) => ({ ...stat, name: english ? englishStats[stat.id] : stat.name, bonuses: stat.bonuses.map((bonus) => ({ ...bonus, source: sourceName(bonus.source) })) })),
    pericias: sheet.skillList.map((skill) => ({ ...skill, name: english ? englishSkills[skill.id] : skill.name, text: english ? englishSkillDescriptions[skill.id] : skill.text, sources: skill.sources.map(sourceName),
      ...(skill.id === 'craft' ? { valorFabricacaoPorJornadaCobre: sheet.craftLimit, requisitos: english ? 'Suitable tools or a workspace, plus materials worth at least half the value of the items.' : 'Ferramentas ou ambiente adequado e materiais no valor de pelo menos metade do valor dos itens.' } : {}),
    })),
    salvaguardas: english ? current.saves.map(localizeSave) : current.saves,
    modificadoresSituacionaisDeSalvaguarda: sheet.saveConditions.map(({ id, pt, en }) => ({ id, text: english ? en : pt })),
    combate: { ataques: attacks.map((attack) => english ? localizeAttack(attack, gear) : { ...attack, notes: attack.notes.map(({ pt }) => pt) }),
    ataqueNatural: !current.gaseous && sheet.natural ? { ...feature(sheet.natural), dano: breathAttackDamage(current.attackDice),
      text: activeTraitText(sheet.natural) } : undefined,
    maosOcupadas: gear.hands, espacosDeArmas: gear.weaponSlots },
    habilidades: { tracos: sheet.traits.map((entry) => ({ ...feature(entry), text: activeTraitText(entry) })), habilidadesDeClasse: sheet.features.map(feature), talentos: talents },
    magia: magic, alquimia: alchemy,
    inventario: {
      ...(gear.lines.some(({ materialsRemaining }) => materialsRemaining !== undefined) && { materiaisNaCargaCobre: carriedMaterials(sheet) }),
      pacote: gear.pack && { id: gear.pack.id, nome: shownName(gear.pack), saldoInicialCobre: gear.pack.balance },
      riqueza: { cobre: gear.balance, valor: money(gear.balance, english) },
      espacos: { ocupados: gear.occupied, maximo: gear.capacity, base: gear.capacityBase, bonus: gear.slotBonus }, correrBloqueadoPelaCarga: gear.rushBlockedByLoad,
      itens: gear.lines.map((line) => {
        const alchemical = alchemyById.get(line.item.id)
        const kind = alchemical?.kind
        return {
        id: line.item.id, nome: shownName(line.item), categoria: english ? gearCategoriesEn[line.item.category] ?? line.item.category : line.item.category === 'alchemy' ? 'Alquimia' : line.item.category,
        chave: line.key, quantidade: line.quantity, quantidadeCarregada: line.carried, origens: line.sources.map((origin) => ({ ...origin, name: english ? startingPacks.find(({ name }) => name === origin.name)?.original ?? sourceName(origin.name) : origin.name })), espacosOcupados: line.occupancy,
        ...(line.spent > 0 && { quantidadeGasta: line.spent }),
        ...(line.materialsRemaining !== undefined && { materiaisRestantesCobre: line.materialsRemaining,
          materiaisNaCargaCobre: line.carriedMaterials }),
        valorUnitarioCobre: line.buyEach ?? (line.remembered
          ? line.materialValue ?? purchasePrice({ id: line.item.id, metal: line.metal?.id, quantity: 1 }, state.rulings)
          : line.item.price), pagoCobre: line.paid, materialValorCobre: line.materialValue,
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
  return `${JSON.stringify(sheetPayload(state, english), null, 2)}\n`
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

function localizeAttack(attack: PlayedAttack, gear: Sheet['gear']) {
  const equipped = gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
  const name = attack.id === 'unarmed' ? 'Unarmed' : attack.id === 'boulder' ? 'Boulder' : equipped?.line.item.original ?? attack.name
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
  if (note.startsWith('A mesa confirmou')) return 'The table confirmed that the ancestry trait grants the perk without training.'
  if (note.startsWith('Preço do balde')) return `Table price for a bucket: ${note.includes('cobres') ? '5 copper' : '5 silver'}.`
  if (note.startsWith('Munição do Nobre')) return `Noble pack ammunition per the table: ${note.includes('caixa') ? 'one box of bullets' : `${note.match(/\d+/)?.[0]} loose bullets`}.`
  return note.replace('espaço(s) por unidade, conforme a mesa', 'slot(s) per unit, per the table ruling')
}
