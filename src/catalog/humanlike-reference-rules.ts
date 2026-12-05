import { combo, magicWard, melee, ranged, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const weapon = rule('Arma', 'Ataque · 3 (d6) ou o dano da arma.', 'Weapon', 'Attack · 3 (d6) or weapon damage.')
const dagger = rule('Adaga', 'Ataque corpo a corpo ou arremessado · 2 (d4).', 'Dagger', 'Melee or thrown attack · 2 (d4).')
const longbow = ranged('Arco longo', 'Longbow', '4 (d8)')
const arbalest = ranged('Arbalesta', 'Arbalest', '5 (d10)')
const rally = rule('Brado', 'Aliados que ouvirem ganham d4 no dano e em Vontade por uma Rodada.',
  'Rally', 'Allies who hear it add d4 to damage and Will Saves for one Round.')
const cure = rule('Curar ferimentos', 'Conjuração por Toque, três vezes por dia. Um aliado recupera 3 (d6) PV.',
  'Cure Wounds', 'Touch Cast, three times daily. An Ally regains 3 (d6) HP.')
const hunterMark = rule('Marca do caçador', 'Marque um ser que consiga perceber, com Concentração. Some um dado de dano nos ataques se a resistência falhar com 1 ou 2.',
  'Hunter’s Mark', 'Mark a Being it senses, with Focus. Attacks add a damage die if the Save fails on 1 or 2.')
const sneakAttack = rule('Ataque furtivo', 'Uma vez por turno, ataque contra alvo Vulnerável causa 2 (d4) extra, ignora Armadura e pode explodir.',
  'Sneak Attack', 'Once per Turn, an attack against a Vulnerable Target adds 2 (d4), ignores Armor and can Explode.')
const sneakDagger = rule('Adaga', 'Ataque corpo a corpo ou arremessado · 2 (d4) e Ataque furtivo.',
  'Dagger', 'Melee or thrown attack · 2 (d4) and Sneak Attack.')
const lightning = (uses: number) => rule('Raio elétrico', `Linha de 30 pés contra Reflexos, ${uses} por dia. Causa 10 (3d6) e Atordoado (Cd4, ou Cd6 se falhar com 1).`,
  'Lightning Bolt', `A 30-foot Line against Reflex, ${uses} per day. Deals 10 (3d6) and Dazed (Cd4, or Cd6 on a failed 1).`)
const fireball = (uses: number) => rule('Bola de fogo', `Esfera de 20 pés contra Reflexos, ${uses} por dia. Causa 10 (3d6) e Em Chamas (Cd4, ou Cd6 se falhar com 1).`,
  'Fireball', `A 20-foot Sphere against Reflex, ${uses} per day. Deals 10 (3d6) and Burning (Cd4, or Cd6 on a failed 1).`)
const blizzard = (uses: number) => rule('Nevasca', `Esfera de 20 pés contra Fortitude, ${uses} por dia, com Concentração. Causa 10 (3d6) e cobre a área de neve, criando terreno difícil.`,
  'Blizzard', `A 20-foot Sphere against Endure, ${uses} per day, with Focus. Deals 10 (3d6) and blankets the area in difficult snow.`)
const firebolt = rule('Raio de fogo', 'Conjuração Remota contra Reflexos · 7 (2d6) e Em Chamas (Cd4, ou Cd6 se falhar com 1).',
  'Firebolt', 'Remote Cast against Reflex · 7 (2d6) and Burning (Cd4, or Cd6 on a failed 1).')
const iceKnife = rule('Faca de gelo', 'Disparo mágico contra Reflexos com Concentração · 7 (2d6) e reduz a Velocidade à metade pela duração.',
  'Ice Knife', 'Cast bolt against Reflex, with Focus · 7 (2d6) and halves the Target’s Speed for the duration.')
const zap = rule('Relâmpago', 'Disparo mágico contra Reflexos · 7 (2d6) e Atordoado (Cd4, ou Cd6 se falhar com 1).',
  'Zap', 'Cast bolt against Reflex · 7 (2d6) and Dazed (Cd4, or Cd6 on a failed 1).')

// Player summaries of the Humanlike profiles usable by Conjurer and Raise, Alpha 4 pp. 112–114.
export const humanlikeRules: Readonly<Record<string, CreatureRules>> = {
  acolyte: {
    actions: [
      cure,
      rule('Escudo arcano', 'Conjuração em Aura Próxima, uma vez por dia, com Concentração. Alvos reduzem dano em d6, até duas vezes por Rodada.',
        'Ward', 'Near Aura Cast once per day, with Focus. Targets reduce damage by d6, up to twice per Round.'),
      rule('Chama sagrada', 'Conjuração em Aura Próxima contra Fortitude · 7 (2d6) e Cego (Cd4).',
        'Holy Flame', 'Near Aura Cast against Endure · 7 (2d6) and Blinded (Cd4).'),
      melee('Maça', 'Mace', '3 (d6)'),
    ],
  },
  apothecary: {
    actions: [
      rule('Poção de cura', 'Use até duas vezes por Jornada para recuperar 4 (d6+1) PV.',
        'Health Potion', 'Use up to twice per Shift to regain 4 (d6+1) HP.'),
      rule('Panaceia', 'Use uma vez por Jornada para encerrar Cego ou Enjoado.',
        'Panacea', 'Use once per Shift to end Blinded or Sickened.'),
      ranged('Besta', 'Crossbow', '2 (d4)'),
    ],
  },
  archer: { actions: [longbow, dagger], abilities: [hunterMark] },
  archmage: {
    actions: [combo('Duas ações de conjuração disponíveis.', 'Two available Cast Actions.'), lightning(2), fireball(2), blizzard(2), firebolt, iceKnife, zap],
    abilities: [magicWard(2)],
  },
  assassin: { actions: [combo('Dois ataques de adaga.', 'Two dagger attacks.'), sneakDagger], abilities: [sneakAttack] },
  bandit: { actions: [weapon] },
  bard: {
    actions: [
      rule('Hino inspirador', 'Aliados que ouvirem ganham Vantagem na próxima jogada de cura, resistência ou dano nesta Rodada.',
        'Inspiring Anthem', 'Allies who hear it gain Favor on their next healing roll, Save or damage roll this Round.'),
      melee('Rapieira', 'Rapier', '3 (d6)'),
    ],
  },
  berserker: {
    actions: [rule('Machado grande', 'Ataque corpo a corpo com Golpe Amplo · 6 (d12), ou 13 (2d12!) se estiver Em Fúria.',
      'Greataxe', 'Melee Attack with Cleave · 6 (d12), or 13 (2d12!) while Berserk.')],
    abilities: [rule('Fúria', 'Entra Em Fúria ao sofrer dano ou atacar, reduzindo em 1 por dado o dano recebido enquanto durar.',
      'Rage', 'Becomes Berserk when damaged or attacking and reduces incoming damage by 1 per die while Berserk.')],
  },
  'bounty-hunter': { actions: [ranged('Rifle', 'Rifle', '4 (d8)'), weapon], abilities: [hunterMark] },
  brawler: {
    actions: [
      combo('Dois ataques de cesto.', 'Two caestus attacks.'),
      rule('Cesto', 'Ataque de Briga corpo a corpo · 3 (d6), ou agarre ou empurre por 5 pés.',
        'Caestus', 'Melee Brawl Attack · 3 (d6), or grapple or shove 5 feet.'),
    ],
  },
  brigand: { actions: [weapon] },
  commander: { actions: [melee('Malho', 'Maul', '5 (d10)'), rally] },
  commoner: { actions: [rule('Pedra', 'Ataque corpo a corpo ou arremessado · 1.', 'Rock', 'Melee or thrown attack · 1.')] },
  cultist: {
    actions: [dagger],
    abilities: [rule('Fanático', 'Não pode ficar Enfeitiçado nem Amedrontado.', 'Zealot', 'Cannot be Charmed or Frightened.')],
  },
  druid: {
    actions: [
      combo('Forma selvagem e uma ação da Fera escolhida.', 'Feral Shift and one Action of the chosen Beast.'),
      rule('Forma selvagem', 'Conjuração sobre si com Concentração. Assume forma de Fera de até 2 DV.',
        'Feral Shift', 'A Focused Cast on itself. It takes the form of a Beast with up to 2 HD.'),
      cure,
      rule('Metamorfose', 'Conjuração contra Vontade, com Concentração. Transforma em Fera de até 2 DV escolhida por quem conjura.',
        'Polymorph', 'A Cast against Will, with Focus. The form is a Beast of up to 2 HD chosen by the caster.'),
    ],
  },
  jester: { actions: [dagger] },
  gladiator: {
    actions: [rule('Arma', 'Ataque · 5 (d8+1) ou dano da arma.', 'Weapon', 'Attack · 5 (d8+1) or weapon damage.')],
    abilities: [rule('Proeza', '+1 de dano de ataque, já incluído no perfil.', 'Prowess', '+1 attack damage, already included in the profile.')],
  },
  guard: { actions: [weapon] },
  knight: {
    actions: [melee('Espada grande', 'Greatsword', '5 (d10)'), rally],
    abilities: [rule('Liderança', 'Enquanto estiver vivo e visível, seus aliados passam em Moral e não ficam Amedrontados.',
      'Leadership', 'While alive and visible, allies pass Morale Checks and cannot become Frightened.')],
  },
  'mage-fire': { actions: [fireball(1), firebolt] },
  'mage-frost': { actions: [blizzard(1), iceKnife] },
  'mage-shock': { actions: [lightning(1), zap] },
  necromancer: {
    actions: [
      rule('Comandar', 'Ordena que todos os seus Mortos-Vivos ataquem o ser mais próximo.',
        'Command', 'Orders all its Undead to attack the closest Being.'),
      rule('Animar', 'Conjuração em Aura Próxima, duas vezes por dia. Ergue os corpos como zumbis sob seu controle.',
        'Animate', 'Near Aura Cast twice daily. Raises the corpses as zombies it controls.'),
      rule('Explosão necrótica', 'Disparo mágico · 7 (2d6). Fortitude evita Enjoado (dano Cd4, Cego e surdo).',
        'Necrotic Blast', 'Cast bolt · 7 (2d6). Endure avoids Sickened (Cd4 damage, Blinded and deafened).'),
    ],
  },
  noble: {
    actions: [rule('Rapieira', 'Ataque · 3 (d6) ou 7 (2d6) se a resistência falhar com 1.',
      'Rapier', 'Attack · 3 (d6) or 7 (2d6) if the Save fails on 1.'), rally],
  },
  scholar: {
    actions: [
      rule('Aconselhar', 'Concede um dado de Estudo a um aliado, três vezes por Descanso.',
        'Advise', 'Grants an Ally one Studied die, three times per Rest.'),
      ranged('Besta', 'Crossbow', '3 (d6)'), dagger,
    ],
  },
  scout: { actions: [longbow, dagger] },
  sellsword: {
    actions: [
      combo('Um ataque de espada longa e um de broquel.', 'One longsword and one buckler attack.'),
      rule('Espada longa', 'Ataque corpo a corpo · 4 (d8) ou 9 (2d8) se a resistência falhar com 1.',
        'Longsword', 'Melee Attack · 4 (d8) or 9 (2d8) if the Save fails on 1.'),
      rule('Broquel', 'Ataque corpo a corpo · 2 (d4). Alvos Médios ou menores testam Fortitude ou são empurrados e derrubados.',
        'Buckler', 'Melee Attack · 2 (d4). Medium or smaller Targets make an Endure Save or are shoved Prone.'),
    ],
  },
  spy: {
    actions: [
      combo('Um ataque de garrote e um de adaga.', 'One garrote and one dagger attack.'),
      rule('Garrote', 'Ataque corpo a corpo que agarra e deixa Sufocando.', 'Garrote', 'Melee Attack that grapples and Suffocates.'),
      sneakDagger,
    ],
    abilities: [sneakAttack],
  },
  squire: { actions: [weapon, arbalest] },
  thug: { actions: [weapon, arbalest] },
  trader: { actions: [weapon] },
  veteran: { actions: [combo('Dois ataques com arma.', 'Two weapon attacks.'), weapon] },
  watchman: {
    actions: [
      rule('Alabarda', 'Ataque corpo a corpo a até 10 pés, com Golpe Amplo · 4 (d8).',
        'Halberd', 'Melee Attack out to 10 feet, with Cleave · 4 (d8).'),
      ranged('Besta leve', 'Light Crossbow', '2 (d4)'),
    ],
  },
}
