import { bite, claw, combo, magicWard, melee, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const clawsAndBite = combo('Duas garras e uma mordida.', 'Two claws and one bite.')
const nightwalker = rule('Andarilho noturno',
  'Linhas de sal e áreas iluminadas pelo sol impedem a criatura de se mover ou escolher alvos através delas. Sob a luz do sol, fica Incapacitada e Em Chamas (d8).',
  'Nightwalker', 'Salt lines and sunlit areas block its movement and targeting. In sunlight it is Incapacitated and takes Burning (d8).')
const zombie = rule('Zumbi', 'Um crítico, dano contra o qual tenha Fraqueza ou a exposição à luz solar permitem reduzi-lo abaixo de 1 PV.',
  'Zombie', 'Only a critical hit, damage it is Weak to, or being in sunlight allows it to drop below 1 HP.')
const shadowStealth = rule('Furtividade sombria', 'Fica Invisível na escuridão.', 'Shadow Stealth', 'It is Invisible in darkness.')
const paralysis = (pt: string, en: string) => rule(pt, 'Ataque corpo a corpo · 2 (d4). O alvo testa Fortitude para evitar ficar Paralisado (Cd4).',
  en, 'Melee Attack · 2 (d4). The Target makes an Endure Save to avoid being Paralyzed (Cd4).')

// Alpha 4 pp. 176–181. Crawling Claw is listed with other player familiars.
export const undeadRules: Readonly<Record<string, CreatureRules>> = {
  banshee: {
    actions: [
      rule('Lamento', 'Uma vez por dia, na escuridão. Quem ouve a alcance Próximo testa Vontade. Uma falha deixa Amedrontado (Cd4), ou causa morte imediata se a margem for de 5 ou mais.',
        'Wail', 'Once daily, in darkness. Near Beings who hear it make a Will Save. Failure causes Frightened (Cd4), or immediate death on a miss by 5 or more.'),
      melee('Toque gélido', 'Chill Touch', '4 (d8)'),
    ],
    abilities: [nightwalker,
      rule('Terror II', 'Inimigos testam Vontade ao vê-la pela primeira vez e nos próprios turnos. Ficam Amedrontados até passar num teste posterior ou pelo Cd6 indicado.',
        'Terror II', 'Enemies make a Will Save on first sight and on their Turns. Frightened lasts until a later pass or for the stated Cd6.')],
  },
  'carrion-clump': {
    actions: [rule('Arremesso de vísceras', 'Ataque à distância · 3 (d6). Quem falha em Fortitude fica Enjoado (Cd6), exala mau cheiro e perde a fala de tanto vomitar.',
      'Viscera Sling', 'Ranged Attack · 3 (d6). A failed Endure Save leaves the Target Sickened (Cd6), stinking and unable to speak through retching.')],
  },
  'church-grim': {
    actions: [clawsAndBite, bite('4 (d8)'), claw('3 (d6)')],
    abilities: [
      rule('Sede de sangue', 'Fica Em Fúria. Seres com metade dos PV ou menos fazem testes contra ele como se estivessem Vulneráveis.',
        'Bloodthirst', 'It is Berserk. Beings at half HP or lower make Checks against it as if Vulnerable.'),
      rule('Ressurreição do guardião', 'Morre se destruírem seu cadáver original. Se cair a 0 PV com o cadáver intacto, desaparece e volta à igreja de origem, com todos os PV, na Cena seguinte.',
        'Grim Resurrection', 'Destroying its original corpse kills it. With that corpse intact, at 0 HP it vanishes and returns to its church at full HP in the next Scene.'),
    ],
  },
  ghost: {
    actions: [
      rule('Toque gélido', 'Conjuração por Toque contra Fortitude · 3 (d6) e 1 Fadiga.',
        'Chill Touch', 'Touch Cast against Endure · 3 (d6) and 1 Fatigue.'),
      rule('Possessão', 'Conjuração Remota contra Vontade, recarga Cd6. O Fantasma controla o alvo enquanto o alvo viver, até ser expulso por antimagia ou um efeito de repelir Mortos-Vivos.',
        'Possession', 'Remote Cast against Will, recharge Cd6. The Ghost controls the Target for the Target’s lifetime unless expelled by turning Undead or dispelling magic.'),
    ],
    abilities: [
      rule('Terror do envelhecimento II', 'Inimigos testam Vontade ao vê-lo pela primeira vez e nos próprios turnos. Uma falha deixa Amedrontado (Cd6) e envelhece 10 (d20) anos.',
        'Aging Terror II', 'Enemies make a Will Save on first sight and on their Turns. On failure they are Frightened (Cd6) and age 10 (d20) years.'),
      nightwalker,
    ],
  },
  ghoul: {
    actions: [clawsAndBite, paralysis('Mordida', 'Bite'), paralysis('Garra', 'Claw')],
    abilities: [zombie],
  },
  mummy: {
    actions: [
      rule('Olhar terrível', 'Conjuração à vista contra Vontade, recarga Cd4. Deixa Amedrontado (Cd4, Paralisado).',
        'Glare', 'Cast at a visible Target against Will, recharge Cd4. Inflicts Frightened (Cd4, Paralyzed).'),
      rule('Toque amaldiçoado', 'Ataque corpo a corpo · 3 (d6). Uma falha em Fortitude deixa Amaldiçoado. O alvo perde 3 (d6) PV por dia e fica impedido de recuperar PV ou remover Fadiga.',
        'Cursed Touch', 'Melee Attack · 3 (d6). Failing an Endure Save curses the Target, who loses 3 (d6) HP per day and cannot regain HP or clear Fatigue.'),
    ],
    abilities: [magicWard(1),
      rule('Ímã de desgraças', 'Inimigos em alcance Próximo não podem ganhar Vantagem.', 'Doom Magnet', 'Near Enemies cannot gain Favor.'),
      zombie],
  },
  shadow: {
    actions: [rule('Drenar vida', 'Ataque corpo a corpo · 5 (2d4). Uma falha em Fortitude causa 1 Fadiga. Um alvo morto pela drenagem retorna como Sombra.',
      'Life Drain', 'Melee Attack · 5 (2d4). Failing an Endure Save adds 1 Fatigue. A Target killed by the drain rises as a Shadow.')],
    abilities: [nightwalker, shadowStealth],
  },
  skeleton: {
    actions: [rule('Arma', 'Ataque corpo a corpo · 3 (d6) ou o dano da arma.', 'Weapon', 'Melee Attack · 3 (d6) or the weapon’s damage.')],
    abilities: [nightwalker],
  },
  'skeleton-blazing-bones': {
    actions: [
      rule('Arremessar fogo', 'Disparo mágico contra Reflexos · 3 (d6) e Em Chamas (Cd4).',
        'Hurl Fire', 'Cast bolt against Reflex · 3 (d6) and Burning (Cd4).'),
      rule('Agarrar', 'Ataque corpo a corpo que deixa o alvo Contido.', 'Grapple', 'Melee Attack that Restrains the Target.'),
    ],
    abilities: [rule('Aura de fogo', 'Seres a alcance Imediato ficam Em Chamas (d6).', 'Flame Aura', 'Close Beings take Burning (d6).')],
  },
  'skeleton-giant': {
    actions: [
      combo('Dois ataques de espada colossal ou de arma.', 'Two Colossal Sword or Weapon attacks.'),
      melee('Espada colossal', 'Colossal Sword', '9 (2d8)'),
      rule('Arma', 'Ataque corpo a corpo · 7 (2d6) ou o dano da arma.', 'Weapon', 'Melee Attack · 7 (2d6) or the weapon’s damage.'),
    ],
    abilities: [nightwalker],
  },
  vampire: {
    actions: [
      rule('Subjugar', 'Conjuração contra Vontade de todos que o enxergam, recarga Cd6. Quem falha fica Enfeitiçado (Cd6) e precisa defendê-lo. Um sucesso dá imunidade ao efeito por um dia.',
        'Enthrall', 'Cast against the Will of all Beings who can see it, recharge Cd6. A failure Charms (Cd6) and compels defense. Passing grants immunity to it for one day.'),
      clawsAndBite,
      rule('Mordida', 'Ataque corpo a corpo · 7 (2d6). Cura o Vampiro pelo dano causado. Quem sofre dano testa Fortitude para evitar a maldição do vampirismo.',
        'Bite', 'Melee Attack · 7 (2d6), healing the Vampire by damage dealt. A damaged Target makes an Endure Save to avoid the curse of vampirism.'),
      claw('7 (3d4)'),
    ],
    abilities: [magicWard(2),
      rule('Transformar', 'Uma ação permite assumir a forma de morcego, coruja, rato ou lobo.',
        'Shapeshift', 'It can take an Action to become a bat, owl, rat or wolf.'),
      rule('Hipersensibilidade solar', 'Fica Em Chamas (d8) sob luz solar.', 'Sunlight Hypersensitivity', 'Sunlight causes Burning (d8).'),
      rule('Vampírico', 'Recupera 3 PV no início do turno fora da luz do sol. Reconstitui-se em seu repouso após um dia, salvo se tiver uma estaca de madeira no coração, morrer sob o sol ou encharcado em água benta, ou consumir alho.',
        'Vampiric', 'Regains 3 HP at the start of its Turn out of sunlight. Reforms at its resting place after one day unless staked through the heart with wood, killed in sunlight or while doused with holy water, or it eats garlic.')],
  },
  wight: {
    actions: [
      rule('Drenar energia', 'Conjuração por Toque contra Reflexos · 3 (d6) e 1 Fadiga. Cura a criatura pelo dano causado.',
        'Energy Drain', 'Touch Cast against Reflex · 3 (d6) and 1 Fatigue. Heals the creature by the damage dealt.'),
      melee('Espada longa', 'Longsword', '4 (d8)'),
    ],
    abilities: [nightwalker],
  },
  wraith: {
    actions: [rule('Drenar energia', 'Conjuração por Toque · 3 (d6). Reduz também os PV máximos pelo dano, até uma Jornada passada sob a luz do sol.',
      'Energy Drain', 'Touch Cast · 3 (d6). Damage also reduces maximum HP until a Shift is spent in sunlight.')],
    abilities: [nightwalker, rule('Incorpóreo', 'Pode se mover para espaços ocupados.', 'Incorporeal', 'It can move into occupied spaces.'), shadowStealth],
  },
  zombie: { actions: [bite('3 (d6)')], abilities: [nightwalker, zombie] },
  'zombie-boomer': {
    actions: [rule('Explodir', 'Ação em Aura Próxima contra Reflexos · 7 (2d6). Um teste adicional de Fortitude evita Enjoado (dano Cd4). O zumbi morre.',
      'Boom', 'Action in a Near Aura against Reflex · 7 (2d6). An additional Endure Save avoids Sickened (Cd4 damage). The Zombie dies.')],
    abilities: [nightwalker, zombie],
  },
  'zombie-drowner': {
    actions: [
      rule('Mordida', 'Ataque corpo a corpo contra alvo Contido · 3 (d6).', 'Bite', 'Melee Attack against a Restrained Target · 3 (d6).'),
      rule('Agarrar', 'Ataque corpo a corpo que deixa o alvo Contido.', 'Grasp', 'Melee Attack that Restrains the Target.'),
    ],
    abilities: [zombie],
  },
}
