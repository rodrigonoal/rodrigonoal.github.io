import { humanlikeRules } from './humanlike-reference-rules'
import { artificialRules } from './artificial-reference-rules'
import { cryptidRules } from './cryptid-reference-rules'
import { faeRules } from './fae-reference-rules'
import { outerRules } from './outer-reference-rules'
import { primordialRules } from './primordial-reference-rules'
import { undeadRules } from './undead-reference-rules'
import { bite, claw, immutable, magicWard as ward, melee, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const antimagic = rule('Vulnerabilidade à antimagia', 'Quebrar feitiço ou outra antimagia deixa a criatura Atordoada (Cd4).',
  'Antimagic Vulnerability', 'Dispel or other antimagic Dazes the creature (Cd4).')
const nimble = rule('Ágil', 'Ataques contra a criatura não recebem Vantagem se ela puder se mover.',
  'Nimble', 'Attacks against the creature cannot gain Favor if it can Move.')
const magicWard = ward(1)
const sticky = rule('Pegajoso', 'Quem tocar a criatura deve passar em Fortitude ou ficar Contido. Tentativas de se soltar dela têm Desvantagem.',
  'Sticky', 'Physical contact requires an Endure Save to avoid being Restrained. Attempts to escape its restraint have Hinder.')
const amphibious = rule('Anfíbio', 'A criatura respira ar e água.', 'Amphibious', 'The creature can breathe air and water.')
const packHunter = rule('Caça em grupo', 'Alvos a até 5 pés de um aliado da criatura ficam Vulneráveis aos ataques dela.',
  'Pack Hunter', 'Targets within 5 feet of its Ally are Vulnerable to its attacks.')
const dagger = melee('Adaga', 'Dagger', '2 (d4)')

// Player summaries of the Alpha 4 profiles for character-driven creature abilities.
export const creatureActions: Readonly<Record<string, CreatureRules>> = {
  ...humanlikeRules,
  ...artificialRules,
  ...cryptidRules,
  ...faeRules,
  ...outerRules,
  ...primordialRules,
  ...undeadRules,
  'flying-spellbook': {
    actions: [
      rule('Congelar', 'Conjuração Remota contra Fortitude, recarga Cd4. Causa 3 (d6) e reduz a Velocidade do alvo em 10 pés (Cd4).',
        'Freeze', 'Remote Cast against Endure, recharge Cd4. Deals 3 (d6) and reduces the Target’s Speed by 10 feet (Cd4).'),
      rule('Relâmpago', 'Disparo mágico contra Reflexos, recarga Cd4. Causa 3 (d6) e Atordoado (Cd4).',
        'Zap', 'Cast bolt against Reflex, recharge Cd4. Deals 3 (d6) and Dazed (Cd4).'),
    ],
    abilities: [antimagic, nimble],
  },
  'flying-sword': { actions: [melee('Corte', 'Slash', '4 (d8)')], abilities: [antimagic, nimble] },
  homunculus: {
    actions: [
      rule('Mordida', 'Ataque corpo a corpo · 1 (d3). Uma vez por dia, também exige Fortitude para evitar Enjoado (Cd6 Rodadas, Inconsciente até sofrer dano).',
        'Bite', 'Melee Attack · 1 (d3). Once per day, also forces an Endure Save to avoid Sickened (Cd6 Rounds, Unconscious until damaged).'),
      rule('Cuspir ácido', 'Ataque à distância, Próximo · 2 (d4) e Em Chamas (Cd4).', 'Spit Acid', 'Ranged Attack, Near · 2 (d4) and Burning (Cd4).'),
    ],
  },
  'potead-small': { actions: [melee('Pancada', 'Slam', '2 (d4)')], abilities: [immutable] },
  almiraj: { actions: [melee('Chifrada', 'Gore', '2 (d4)')], abilities: [nimble] },
  carbuncle: {
    abilities: [
      rule('Medo fatal', 'Morre se ficar Amedrontado ou falhar em Moral.', 'Scare to Death', 'Dies if Frightened or if it fails a Morale Check.'),
      rule('Morte estilhaçante', 'Corpo e rubi se desfazem em pó quando morre.', 'Shattering Death', 'The body and ruby turn to dust at death.'),
    ],
  },
  gremlin: {
    actions: [
      rule('Sabotar', 'Uma vez por dia, conjure sobre item não Relíquia Próximo para reduzi-lo a materiais. Quem o empunha resiste com Fortitude.',
        'Sabotage', 'Once daily, cast on a Near non-Relic item to break it into Materials. The wielder resists with Endure.'),
      bite('2 (d4)'),
    ],
    abilities: [
      rule('Ímã de desgraças', 'Inimigos Próximos não recebem Vantagem.', 'Doom Magnet', 'Near enemies cannot gain Favor.'),
      rule('Resistência à magia I', 'Quando é alvo de magia, ignora o efeito com 1 em um d4.', 'Magic Resistance I', 'When magic Targets it, a 1 on a d4 ignores the effect.'),
    ],
  },
  pseudodragon: {
    actions: [
      rule('Ferrão', 'Ataque corpo a corpo, uma vez por dia · 1 (d3). Teste Fortitude para evitar Enjoado (Cd4, Inconsciente).',
        'Stinger', 'Melee Attack, once daily · 1 (d3). Make an Endure Save to avoid Sickened (Cd4, Unconscious).'),
      bite('1 (d3)'),
    ],
    abilities: [magicWard],
  },
  'rot-grub': {
    abilities: [
      rule('Perfurar a carne', 'Penetra a carne de quem a tocar e deixa o ser Enjoado, sofrendo 3 (d6) de dano por Rodada.',
        'Flesh Burrow', 'Burrows into flesh it touches, making that Being Sickened with 3 (d6) damage each Round.'),
      rule('Parasita', 'Morre imediatamente se ela ou o hospedeiro sofrer dano de fogo ou for alvo de efeito que encerre Enjoado.',
        'Parasite', 'Dies instantly if it or its host takes Fire damage or is targeted by an effect that ends Sickened.'),
    ],
  },
  stirge: {
    actions: [
      rule('Bico', 'Ataque corpo a corpo · 1 (d3) e deixa Contido, com d4 de dano por Rodada enquanto preso pelo bico.',
        'Beak', 'Melee Attack · 1 (d3) and Restrained, with d4 damage each Round while held by the beak.'),
    ],
    abilities: [
      rule('Sanguessuga', 'O dano do bico também cura a criatura e aumenta seus PV máximos pelo mesmo valor por um minuto.',
        'Leech', 'Beak damage also heals the creature and increases its Max HP by the same amount for one minute.'),
      rule('Aderente', 'Testes para se soltar do bico têm −3.', 'Latcher', 'Checks to escape the beak’s restraint take −3.'),
    ],
  },
  brownie: {
    actions: [
      dagger,
      rule('Luzes dançantes', 'Conjuração Remota que cria luzes de qualquer forma até tamanho Médio em alcance Próximo.',
        'Dancing Lights', 'A Remote Cast creates dancing lights of any shape up to Medium size within Near.'),
      rule('Porta dimensional', 'Uma vez por dia, conjure sobre si para teleportar-se até uma área livre conhecida a até 360 pés.',
        'Dimension Door', 'Once daily, a self Cast teleports it to a known open area within 360 feet.'),
    ],
    abilities: [
      rule('Insensível a emboscadas', 'Não pode ser surpreendido e pode usar uma ação e Movimento antes do primeiro turno do combate.',
        'Ambush Innured', 'Cannot be surprised and can take an Action and Move before the first Turn of combat.'),
      magicWard,
    ],
  },
  pixie: {
    actions: [dagger],
    abilities: [
      magicWard,
      rule('Invisibilidade maior', 'Pode ficar Invisível no seu turno sem gastar uma ação. Exige Concentração.',
        'Major Invisibility', 'Can become Invisible on its Turn without an Action. Requires Focus.'),
      rule('Pó de fada', 'Produz uma dose por dia. Esse pó concede Voo por uma hora a um ser Médio ou menor.',
        'Pixie Dust', 'Produces one dose per day. Its dust grants Fly for one hour to a Medium or smaller Being.'),
    ],
  },
  dethbat: {
    actions: [
      rule('Beijo', 'Ataque corpo a corpo contra inimigo Paralisado. Resistência de Vontade evita a maldição contínua.',
        'Kiss', 'Melee Attack against a Paralyzed enemy. A Will Save avoids the continual curse.'),
      rule('Grito', 'Outros seres Próximos que ouvirem testam Vontade ou ficam Amedrontados (Cd4, Paralisado).',
        'Shriek', 'Near non-Dethbats that hear it make a Will Save or become Frightened (Cd4, Paralyzed).'),
      bite('2 (d4)'),
    ],
    abilities: [
      rule('Maldição do morcego da morte', 'A cada hora fora da luz do sol, role d6. Em 1, avance uma etapa. Primeiro cai o cabelo. Depois as orelhas viram asas e surgem presas. Em seguida acumula 1 Fadiga. Se a Fadiga matar a vítima, a cabeça vira um morcego da morte.',
        'Dethbat’s Curse', 'Each hour outside Sunlight, roll a d6. On 1, advance one stage. Hair falls out first. Ears then turn into wings and fangs grow. Afterward gain 1 Fatigue. If this Fatigue kills the victim, their head becomes a Dethbat.'),
    ],
  },
  'floating-eye': {
    actions: [
      rule('Olhar pétreo', 'Conjuração Remota contra Fortitude, uma vez por dia. Transforma em estátua de pedra (Cd4).',
        'Glare', 'Remote Cast against Endure, once daily. Turns the Target into a stone statue (Cd4).'),
      rule('Confundir', 'Cone de 30 pés contra Vontade, recarga Cd4. Deixa Confuso (Cd4).',
        'Muddle', 'A 30-foot Cone against Will, recharge Cd4. Applies Confused (Cd4).'),
      rule('Enfurecer', 'Cone de 30 pés contra Vontade, recarga Cd4. Deixa Em Fúria (Cd4).',
        'Enrage', 'A 30-foot Cone against Will, recharge Cd4. Applies Berserk (Cd4).'),
    ],
    abilities: [
      rule('Cone antimagia I', 'Testes de conjuração no Cone Próximo do olho central falham, e efeitos mágicos ficam suspensos enquanto estiverem na área.',
        'Antimagical Cone I', 'Cast Checks in the central eye’s Near Cone fail, and magical effects are suspended while inside it.'),
      rule('Ocular', 'Testes para cegá-lo têm Vantagem.', 'Ocular', 'Checks to Blind it have Favor.'),
    ],
  },
  imp: {
    actions: [rule('Ferroada', 'Ataque corpo a corpo · 2 (d4). Fortitude evita Enjoado (Cd4, Inconsciente).',
      'Sting', 'Melee Attack · 2 (d4). An Endure Save avoids Sickened (Cd4, Unconscious).')],
    abilities: [magicWard],
  },
  viskyd: {
    actions: [
      rule('Estouro', 'Ação em Aura Próxima contra Reflexos, Cd4 após deixar um ser Contido. Causa 3 (d6) e também dispara o Estouro de viskyds aliados Imediatos.',
        'Pop', 'Action in a Near Aura against Reflex, Cd4 after restraining a Being. Deals 3 (d6) and also Pops Close Viskyd allies.'),
      rule('Mordida', 'Ataque corpo a corpo · 2 (d4) e deixa Contido se o alvo for Médio ou menor.',
        'Bite', 'Melee Attack · 2 (d4) and Restrained if the Target is Medium or smaller.'),
    ],
    abilities: [
      rule('Amorfo', 'Pode se mover por espaços de outros seres e aberturas de uma polegada sem se espremer.',
        'Amorphous', 'Can enter other Beings’ spaces and one-inch openings without squeezing.'),
      magicWard, sticky,
    ],
  },
  firebat: {
    actions: [rule('Mordida', 'Ataque corpo a corpo que deixa Contido.', 'Bite', 'Melee Attack that Restrains.')],
    abilities: [
      rule('Fogo vivo', 'Seres Imediatos ficam Em Chamas (d4). Na água, a criatura fica Em Chamas (d8).',
        'Living Fire', 'Close Beings are Burning (d4). In water, the creature is Burning (d8).'),
      rule('Luminoso', 'Emite luz a alcance Próximo.', 'Illuminating', 'Sheds light out to Near.'),
    ],
  },
  'grasping-goo': {
    actions: [
      rule('Pseudópode', 'Ataque corpo a corpo que deixa Contido e corroendo, com Em Chamas (d6) enquanto Contido.',
        'Pseudopod', 'Melee Attack causing Restrained, Corroding and Burning (d6) while Restrained.'),
    ],
    abilities: [
      rule('Amorfo', 'Pode se mover por espaços ocupados de até uma polegada de largura sem se espremer.',
        'Amorphous', 'Can enter occupied spaces as small as one inch without squeezing.'),
      rule('Sensível ao frio', 'Sofrer dano de frio a deixa Atordoada por uma Rodada.', 'Freeze Susceptibility', 'Cold damage Dazes it for one Round.'),
      rule('Corrosão', 'Cada item de metal comum que a toca quebra com 1 em um d6. Em item maior que Médio, abre buraco de um pé de lado e de profundidade.',
        'Corroding', 'Each non-Relic metal item touching it breaks on a 1 on a d6. In an item larger than Medium, this leaves a one-foot square hole one foot deep.'),
      sticky,
    ],
  },
  'crawling-claw': { actions: [claw('2 (d4)')] },
  agropelter: {
    actions: [
      rule('Arremesso de tronco', 'Ataque à distância, Próximo · 4 (d8).', 'Log Throw', 'Ranged Attack, Near · 4 (d8).'),
      claw('2 (d4)'),
    ],
  },
  'flail-snail': {
    actions: [
      rule('Combo', 'Cinco ataques de mangual.', 'Combo', 'Five flail attacks.'),
      melee('Mangual', 'Flail', '4 (d8)'),
    ],
    abilities: [
      rule('Manguais', 'Começa com cinco manguais. Mire em um com −4 no teste de ataque e corte-o se causar 4 de dano ou mais.',
        'Flails', 'Starts with five flails. Target one at −4 to the Attack Check and sever it by dealing 4 or more damage.'),
      rule('Casco refletor', 'Ao ser alvo de um feitiço, role d6. Em 1, reflete para a origem. Em 2 ou 3, dissipa. Em 4 a 6, o feitiço funciona normalmente.',
        'Reflective Shell', 'Roll d6 when targeted by a Spell. On 1, reflect it at the source. On 2 or 3, dispel it. On 4 to 6, it works normally.'),
    ],
  },
  'owl-bear': {
    actions: [
      rule('Combo', 'Duas garras e um bico. Se ambas as garras acertarem, causam 9 (2d8) de dano extra.',
        'Combo', 'Two claw attacks and a beak attack. If both claws hit, add 9 (2d8) damage.'),
      melee('Bico', 'Beak', '4 (d8)'), claw('4 (d8)'),
    ],
  },
  peryton: {
    actions: [melee('Chifrada', 'Horn', '7 (2d6)')],
    abilities: [
      rule('Mergulho', 'Após voar pelo menos 20 pés em direção ao alvo, o ataque causa um dado de dano extra.',
        'Dive Bomb', 'After flying at least 20 feet toward the Target, the attack adds one damage die.'),
    ],
  },
  'questing-beast': {
    actions: [
      rule('Combo', 'Duas garras e uma mordida.', 'Combo', 'Two claw attacks and a bite.'),
      rule('Mordida', 'Ataque corpo a corpo · 6 (d12). Fortitude evita Enjoado (dano Cd6).',
        'Bite', 'Melee Attack · 6 (d12). An Endure Save avoids Sickened (Cd6 damage).'),
      claw('3 (d6)'),
    ],
  },
  rhagodessa: {
    actions: [
      rule('Combo', 'Uma ventosa e uma mordida.', 'Combo', 'One sucker attack and one bite.'),
      bite('9 (2d8)'), rule('Ventosa', 'Ataque corpo a corpo que deixa Contido.', 'Sucker', 'Melee Attack that Restrains.'),
    ],
  },
  'sea-lion': {
    actions: [
      rule('Combo', 'Duas garras e uma mordida.', 'Combo', 'Two claw attacks and a bite.'),
      bite('7 (2d6)'), claw('3 (d6)'),
    ],
    abilities: [
      amphibious, packHunter,
      rule('Bote', 'Se mover ao menos 20 pés imediatamente antes de acertar no mesmo turno, também derruba o alvo.',
        'Pounce', 'Moving at least 20 feet immediately before hitting in the same Turn also knocks the Target Prone.'),
    ],
  },
  'warp-beast': {
    actions: [
      rule('Combo', 'Dois ataques de tentáculo.', 'Combo', 'Two tentacle attacks.'),
      rule('Tentáculo', 'Ataque corpo a corpo a até 10 pés · 5 (2d4).', 'Tentacle', 'Melee Attack out to 10 feet · 5 (2d4).'),
    ],
    abilities: [
      rule('Deslocamento I', 'Testes de ataque e conjuração que a têm como alvo direto sofrem penalidade de d4.',
        'Displacement I', 'Attack and Cast Checks directly targeting it take a d4 penalty.'),
    ],
  },
  'blink-dog': {
    actions: [bite('3 (d6)')],
    abilities: [
      rule('Salto espacial', 'Pode usar sua Velocidade para se teleportar até a distância usada.',
        'Blink', 'Can spend its Speed to teleport up to the distance spent.'),
    ],
  },
}
