import { bite, claw, combo, immutable, magicWard, melee, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const antimagic = rule('Vulnerabilidade à antimagia', 'Quebrar feitiço ou outra antimagia deixa a criatura Atordoada (Cd4).',
  'Antimagic Vulnerability', 'Dispel or other antimagic Dazes the creature (Cd4).')
const weapon = rule('Arma', 'Ataque corpo a corpo · 4 (d8) ou dano da arma.', 'Weapon', 'Melee Attack · 4 (d8) or weapon damage.')

// Alpha 4 pp. 118–123. The other four eligible Artificials are listed with familiar options.
export const artificialRules: Readonly<Record<string, CreatureRules>> = {
  'animated-armor': {
    actions: [rule('Arma', 'Ataque corpo a corpo · 3 (d6) ou dano da arma.', 'Weapon', 'Melee Attack · 3 (d6) or weapon damage.')],
    abilities: [antimagic, immutable],
  },
  dungeonheart: {
    actions: [
      rule('Gerar aliado', 'No início do turno, 2–4 no d4 gera um aliado no espaço livre mais próximo. Role d6 para o tipo, ou use o maior de dois d6 se o Coração estiver com metade dos PV ou menos. A ordem é aranha gigante, basilisco, urso-coruja, monstro da ferrugem, fera distorciva e cubo gelatinoso.',
        'Spawn', 'At turn start, 2–4 on d4 creates an Ally in the nearest open space. Roll d6 for the type, or use the higher of two d6 at half HP or lower. In order, the list is Giant Spider, Basilisk, Owl Bear, Rust Monster, Warp Beast and Gelatinous Cube.'),
    ],
  },
  'joust-guardian': {
    actions: [
      combo('Uma lança e um canhão.', 'One lance and one cannon attack.'),
      rule('Lança', 'Ataque corpo a corpo, Próximo · 13 (2d12).', 'Lance', 'Melee Attack, Near · 13 (2d12).'),
      rule('Canhão', 'Ataque à distância em Esfera de 10 pés · 11 (3d6).', 'Cannon', 'Ranged Attack in a 10-foot Sphere · 11 (3d6).'),
    ],
    abilities: [immutable],
  },
  gargoyle: {
    actions: [combo('Duas garras e uma mordida.', 'Two claws and one bite.'), bite('3 (d6)'), claw('1 (d3)')],
    abilities: [immutable],
  },
  'golem-bone': {
    actions: [combo('Quatro ataques de sabre.', 'Four cutlass attacks.'), melee('Sabre', 'Cutlass', '3 (d6)')],
    abilities: [
      immutable,
      rule('Membros', 'Começa com d6+2 membros e perde um a cada vez que sofre 4 de dano ou mais.',
        'Limbs', 'Starts with d6+2 limbs and loses one each time it takes 4 or more damage.'),
      magicWard(1),
    ],
  },
  'golem-flesh': {
    actions: [
      combo('Duas pancadas.', 'Two slams.'),
      rule('Pancada', 'Ataque corpo a corpo · 9 (2d8), com +2 se estiver Em Fúria.',
        'Slam', 'Melee Attack · 9 (2d8), adding +2 while Berserk.'),
    ],
    abilities: [
      rule('Fúria sangrenta', 'Fica Em Fúria com 20 PV ou menos.', 'Bloodied Rage', 'Becomes Berserk at 20 HP or less.'),
      rule('Aversão a chamas', 'Ver fogo ou sofrer dano de fogo deixa Amedrontado (Cd4).',
        'Flame-Averse', 'Seeing fire or taking Fire damage makes it Frightened (Cd4).'),
      rule('Absorção de choque', 'Resultados de dano de Choque curam o golem.', 'Shock-Absorber', 'Shock damage rolls heal it instead.'),
    ],
  },
  'living-statue-crystal': { actions: [weapon], abilities: [immutable] },
  'living-statue-iron': {
    actions: [weapon],
    abilities: [
      immutable,
      rule('Absorver ferro', 'Quando sofre acerto com arma metálica que não seja Relíquia, o atacante testa Vontade ou a arma fica presa até a estátua morrer.',
        'Iron Absorption', 'On a hit from a non-Relic metal weapon, the attacker makes a Will Save or the weapon sticks until the statue dies.'),
    ],
  },
  'living-statue-rock': {
    actions: [
      combo('Dois jatos de magma.', 'Two magma jets.'),
      rule('Jato de magma', 'Ataque à distância · 7 (2d6) e Em Chamas (Cd6).',
        'Magma Jet', 'Ranged Attack · 7 (2d6) and Burning (Cd6).'),
    ],
    abilities: [immutable],
  },
  necrophidius: {
    actions: [
      rule('Dança da morte', 'Conjuração Remota contra Vontade. Deixa Atordoado (Cd4).',
        'Dance of Death', 'Remote Cast against Will. Applies Dazed (Cd4).'),
      rule('Mordida', 'Ataque corpo a corpo · 4 (d8). Fortitude evita Enjoado (Cd4, Paralisado).',
        'Bite', 'Melee Attack · 4 (d8). Endure avoids Sickened (Cd4, Paralyzed).'),
    ],
    abilities: [immutable],
  },
  'potead-medium': { actions: [melee('Pancada', 'Slam', '4 (d8)')], abilities: [immutable] },
  'potead-large': { actions: [melee('Pancada', 'Slam', '9 (2d8)')], abilities: [immutable] },
  ripworm: {
    actions: [melee('Serra', 'Ripsaw', '7 (2d6)')],
    abilities: [
      immutable,
      rule('Escavador', 'Move-se por rocha e terra maciças deixando um túnel de 3 pés.',
        'Tunneller', 'Moves through solid rock and soil, leaving a 3-foot tunnel.'),
    ],
  },
  scarecrow: {
    actions: [
      rule('Grito', 'Conjuração contra Vontade de quem o ouvir, recarga Cd4. Deixa Amedrontado (Cd4), com Paralisado se falhar por 5 ou mais.',
        'Scream', 'Cast against Will of anyone who hears it, recharge Cd4. Applies Frightened (Cd4), with Paralyzed on failure by 5 or more.'),
      combo('Duas garras.', 'Two claws.'), claw('3 (d6)'),
    ],
    abilities: [immutable],
  },
}
