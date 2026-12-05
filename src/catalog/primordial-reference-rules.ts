import { combo, melee, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const seep = rule('Infiltrar', 'Pode atravessar espaços de outros seres e aberturas de uma polegada sem se espremer.',
  'Seep', 'Can enter other Beings’ spaces and one-inch openings without squeezing.')
const amorphous = rule('Amorfo', 'Pode entrar em espaços ocupados de até uma polegada sem se espremer.',
  'Amorphous', 'Can enter occupied spaces as small as one inch without squeezing.')
const sticky = rule('Pegajoso', 'Quem tocar testa Fortitude ou fica Contido. Tentativas de se soltar sofrem Desvantagem.',
  'Sticky', 'Physical contact requires Endure to avoid being Restrained. Attempts to escape its restraint have Hinder.')
const engulf = rule('Engolfar', 'Ataque corpo a corpo que deixa Contido.', 'Engulf', 'Melee Attack that Restrains.')
const engulfer = rule('Engolfador', 'Outros seres no mesmo espaço ficam Em Chamas (2d4).',
  'Engulfer', 'Other Beings in its space are Burning (2d4).')
const gale = rule('Vendaval vivo', 'Rajadas até alcance Próximo impõem Desvantagem aos ataques à distância de inimigos contra alvos na área.',
  'Living Gale', 'Gusts out to Near Hinder enemy ranged attacks against Targets inside.')
const illuminating = rule('Luminoso', 'Emite luz a alcance Próximo.', 'Illuminating', 'Sheds light out to Near.')
const amphibious = rule('Anfíbio', 'Respira ar e água.', 'Amphibious', 'Breathes air and water.')
const twoSlams = combo('Duas pancadas.', 'Two slams.')

// Alpha 4 pp. 168–175. Higher-HD elementals are outside the level-10 summon range.
export const primordialRules: Readonly<Record<string, CreatureRules>> = {
  'air-bubble': { actions: [engulf], abilities: [seep, engulfer, sticky] },
  'assassin-vine': {
    actions: [
      rule('Apertar', 'Ataque corpo a corpo contra alvo Contido · 9 (2d8).', 'Constrain', 'Melee Attack against a Restrained Target · 9 (2d8).'),
      rule('Cipó', 'Ataque corpo a corpo, Próximo · 4 (d8) e Contido.', 'Vine', 'Melee Attack, Near · 4 (d8) and Restrained.'),
    ],
  },
  'black-pudding': {
    actions: [rule('Pseudópode', 'Ataque corpo a corpo · 13 (3d8) e Contido.', 'Pseudopod', 'Melee Attack · 13 (3d8) and Restrained.')],
    abilities: [
      rule('Natureza do pudim', 'Frio deixa Atordoado por uma Rodada.', 'Pudding Nature', 'Cold Dazes for one Round.'),
      seep,
      rule('Engolfador', 'Outros seres no mesmo espaço ficam Em Chamas por 13 (3d8).',
        'Engulfer', 'Other Beings in its space are Burning for 13 (3d8).'),
      rule('Divisão do pudim', 'Se for maior que Pequeno, Choque ou Corte o divide em dois, cada um com metade dos PV atuais arredondada para cima e um tamanho menor. Pseudópode e Engolfador perdem um d8 de dano por divisão.',
        'Pudding Split', 'If larger than Small, Shock or Slash splits it into two, each one size smaller with half current HP rounded up. Pseudopod and Engulfer each lose one d8 damage per split.'),
      sticky,
    ],
  },
  efreeti: {
    actions: [
      rule('Muralha de fogo', 'Conjuração em Linha de 60 pés contra Reflexos, três vezes por dia, com Concentração. Deixa Em Chamas (d6) enquanto estiver nas chamas.',
        'Wall of Fire', 'Cast in a 60-foot Line against Reflex, three times daily, with Focus. Applies Burning (d6) while in the flames.'),
      rule('Conjurar objeto', 'Conjuração Remota contra Reflexos, três vezes por dia. Cria objeto até 10 por 10 pés. Metal ou pedra desaparece após um dia.',
        'Conjure Object', 'Remote Cast against Reflex, three times daily. Creates an object up to 10 by 10 feet. Metal or stone vanishes after one day.'),
      combo('Dois socos.', 'Two fist attacks.'), melee('Soco', 'Fist', '9 (2d8)'),
      rule('Invisibilidade', 'Conjuração por Toque contra Vontade, com Concentração. Deixa Invisível pela duração.',
        'Invisibility', 'Touch Cast against Will, with Focus. Applies Invisible for the duration.'),
    ],
    abilities: [rule('Regeneração II', 'Recupera 9 (2d8) PV no próprio turno.', 'Regenerate II', 'Regains 9 (2d8) HP on its Turns.')],
  },
  'elemental-lesser-air': {
    actions: [rule('Rajada', 'Ataque à distância · 4 (d8), mais 4 (d8) se estiver voando.',
      'Gust', 'Ranged Attack · 4 (d8), plus 4 (d8) while flying.')],
    abilities: [gale, seep],
  },
  'elemental-lesser-earth': {
    actions: [rule('Golpe', 'Ataque corpo a corpo · 4 (d8), mais 4 (d8) se estiver no solo.',
      'Strike', 'Melee Attack · 4 (d8), plus 4 (d8) while on the ground.')],
    abilities: [rule('Escavar', 'Ignora terreno difícil de areia, rocha e terra e pode atravessá-los escavando. Não pode atravessar água mais funda que sua altura.',
      'Burrower', 'Ignores difficult terrain of sand, stone and earth, moving through them by digging. Cannot cross water deeper than its height.')],
  },
  'elemental-lesser-fire': {
    actions: [rule('Chama', 'Ataque à distância · 4 (d8) e Em Chamas (Cd4).',
      'Flame', 'Ranged Attack · 4 (d8) and Burning (Cd4).')],
    abilities: [
      rule('Fogo vivo', 'Seres Imediatos ficam Em Chamas (d6).', 'Living Fire', 'Close Beings are Burning (d6).'),
      illuminating, seep,
    ],
  },
  'elemental-lesser-water': {
    actions: [rule('Golpe', 'Ataque corpo a corpo · 4 (d8), mais 4 (d8) se estiver na água.',
      'Strike', 'Melee Attack · 4 (d8), plus 4 (d8) while in water.')],
    abilities: [rule('Vínculo com água', 'Precisa permanecer a alcance Próximo de um corpo de água.',
      'Waterbound', 'Must stay within Near of a body of water.')],
  },
  'gelatinous-cube': { actions: [engulf], abilities: [seep, engulfer, sticky] },
  'green-slime': {
    abilities: [
      amorphous,
      rule('Consumir', 'Seres no mesmo espaço resistem com Fortitude a Em Chamas (2d8). Quem morre assim se dissolve e vira outro limo verde.',
        'Consume', 'Beings in its space resist Burning (2d8) with Endure. One that dies from this dissolves and becomes another green slime.'),
      rule('Enjoo vivo', 'Luz solar e qualquer efeito que encerre Enjoado ou mate bactérias o matam.',
        'Living Sick', 'Sunlight and any effect that ends Sickened or kills bacteria kills it.'),
    ],
  },
  'grey-ooze': {
    actions: [rule('Pseudópode', 'Ataque corpo a corpo · 9 (2d8) e corrosão.', 'Pseudopod', 'Melee Attack · 9 (2d8) and Corroding.')],
    abilities: [
      amorphous,
      rule('Corrosão', 'Cada item metálico não Relíquia que o toque quebra com 1 em um d6. Em objeto maior que Médio, abre buraco de um pé de lado e profundidade.',
        'Corroding', 'Each non-Relic metal item that touches it breaks on 1 on a d6. In an object larger than Medium, this leaves a one-foot square hole one foot deep.'),
    ],
  },
  hydrangean: {
    actions: [combo('Uma mordida por cabeça.', 'One bite per head.'),
      rule('Mordida', 'Ataque corpo a corpo, Próximo · 2 (d4).', 'Bite', 'Melee Attack, Near · 2 (d4).')],
    abilities: [
      rule('Várias cabeças', 'Começa com três cabeças. Testes para decapitar sofrem −3 e cortam uma cabeça com pelo menos 2 de dano de uma vez.',
        'Multi-Headed', 'Starts with three heads. A beheading attempt has −3 and severs a head with at least 2 damage at once.'),
      rule('Recrescimento', 'Recupera 4 PV no início de seu turno e brotam duas cabeças se faltar uma. Dano de fogo desde o último turno impede a habilidade.',
        'Hydra Regrowth', 'Regains 4 HP at turn start and grows two heads if one is missing. Fire damage since its last Turn prevents it.'),
    ],
  },
  'invisible-stalker': {
    actions: [melee('Pancada', 'Blow', '10 (4d4)')],
    abilities: [rule('Invisível', 'É permanentemente Invisível.', 'Invisible', 'Is permanently Invisible.')],
  },
  kelpie: {
    actions: [
      rule('Enredar', 'Agarra inimigo na água, deixando Contido.', 'Entangle', 'Grapples an enemy in water, making it Restrained.'),
      rule('Atrair', 'Conjuração por visão contra Vontade com −2, uma vez por dia. Alvo fica Enfeitiçado (Cd6) e deve se aproximar do kelpie.',
        'Enlure', 'Sight Cast against Will at −2, once daily. Target is Charmed (Cd6) and must move closer to the kelpie.'),
    ],
    abilities: [
      amphibious,
      rule('Alterar forma', 'Pode abrir mão do Movimento para virar uma mulher verde ou um cavalo aquático, usando a ficha de hipocampo. Conserva seus PV.',
        'Shapechange', 'May skip its Move to become a green woman or an aquatic horse, using the hippocampus profile. It keeps its HP.'),
    ],
  },
  'ooze-blood': {
    actions: [
      rule('Pseudópode', 'Ataque corpo a corpo · 7 (2d6). Cura o lodo pelo dano causado.',
        'Pseudopod', 'Melee Attack · 7 (2d6). Heals the ooze by the damage dealt.'),
    ],
    abilities: [amorphous],
  },
  'ooze-ectoplasmic': {
    actions: [
      rule('Pseudópode', 'Ataque corpo a corpo · 7 (2d6). Fortitude evita 1 Fadiga.',
        'Pseudopod', 'Melee Attack · 7 (2d6). Endure avoids 1 Fatigue.'),
    ],
    abilities: [amorphous],
  },
  'ooze-quicksilver': {
    actions: [melee('Pseudópode', 'Pseudopod', '7 (2d6)')],
    abilities: [
      amorphous,
      rule('Reflexo de mercúrio', 'Feitiços que o têm como alvo refletem para outro alvo definido ao acaso.',
        'Mercurial Reflection', 'Spells targeting it reflect to another randomly chosen Target.'),
    ],
  },
  'ochre-jelly': {
    actions: [melee('Pseudópode', 'Pseudopod', '7 (2d6)')],
    abilities: [
      amorphous,
      rule('Divisão do pudim', 'Se for maior que Pequeno, Choque ou Corte divide em duas, cada uma um tamanho menor com metade dos PV atuais arredondada para cima. Seus pseudópodes passam a causar 3 (d6).',
        'Pudding Split', 'If larger than Small, Shock or Slash splits it in two, each one size smaller with half current HP rounded up. Their pseudopods deal 3 (d6).'),
    ],
  },
  'shambling-mound': {
    actions: [
      twoSlams,
      rule('Pancada', 'Ataque corpo a corpo · 9 (2d8). O segundo acerto contra o mesmo alvo no turno deixa Contido e Sufocando se o alvo for do seu tamanho ou menor.',
        'Slam', 'Melee Attack · 9 (2d8). The second hit on the same Target in a Turn Restrains and Suffocates if the Target is its size or smaller.'),
    ],
    abilities: [amphibious, rule('Absorver choque', 'Dano de Choque o cura.', 'Shock-Absorb', 'Shock damage heals it.')],
  },
  magmot: {
    actions: [
      twoSlams,
      rule('Pancada', 'Ataque corpo a corpo · 7 (2d6). Fortitude evita Em Chamas (Cd4).',
        'Slam', 'Melee Attack · 7 (2d6). Endure avoids Burning (Cd4).'),
    ],
    abilities: [
      rule('Irrupção', 'Se sair do solo após avançar pelo menos 20 pés neste turno, a primeira pancada causa 18 (4d8).',
        'Burrow Burst', 'If it bursts from the ground after moving at least 20 feet this Turn, its first slam deals 18 (4d8).'),
      rule('Escavador', 'Pode se mover escavando a 30 pés por Rodada.', 'Tunneler', 'Can burrow at 30 feet per Round.'),
    ],
  },
  treant: {
    actions: [
      rule('Animar árvores', 'Conjuração com Concentração sobre árvore a alcance Distante. Ela age como um ent com Velocidade de 10 pés e sem Animar árvores.',
        'Animate Trees', 'Cast with Focus on a Far tree. It acts as a treant with Speed 10 feet and without Animate Trees.'),
      twoSlams, melee('Pancada', 'Slam', '7 (2d6)'),
    ],
  },
  triffid: {
    actions: [
      rule('Espiral', 'Ataque corpo a corpo, Próximo · 2 (d4) e Enjoado (dano Cd4).',
        'Whorl', 'Melee Attack, Near · 2 (d4) and Sickened (Cd4 damage).'),
    ],
    abilities: [rule('Cego', 'Fica Cego sem Ecolocalização.', 'Blinded', 'Is Blinded without Echolocation.')],
  },
  'violet-fungus': {
    actions: [
      combo('Dois tentáculos.', 'Two tendrils.'),
      rule('Tentáculo', 'Ataque corpo a corpo · 5 (2d4). Fortitude evita Enjoado (Cd8, 1 Fadiga por Rodada).',
        'Tendril', 'Melee Attack · 5 (2d4). Endure avoids Sickened (Cd8, 1 Fatigue each Round).'),
    ],
  },
  vortex: {
    abilities: [
      gale,
      rule('Redemoinho', 'Seres Imediatos Médios ou menores testam Fortitude contra Contido no início dos seus turnos. Na falha, são arremessados a 25 (d10 × 5) pés de altura.',
        'Whirlwind', 'Close Beings of Medium size or smaller make Endure against Restrained at turn start. Failure throws them 25 (d10 × 5) feet into the air.'),
    ],
  },
  'yellow-mould': {
    abilities: [
      rule('Nuvem de esporos', 'Quando tocado, emite Aura Imediata contra Fortitude · 3 (d6). Fortitude evita Enjoado (Cd8, 1 Fadiga por Rodada).',
        'Spore Cloud', 'When touched, emits a Close Aura against Endure · 3 (d6). Endure avoids Sickened (Cd8, 1 Fatigue each Round).'),
    ],
  },
}
