import { bite, claw, combo, immutable, magicWard, melee, ranged, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const clawsAndBite = combo('Duas garras e uma mordida.', 'Two claws and one bite.')
const clawsAndBeak = combo('Duas garras e um bico.', 'Two claws and one beak attack.')
const softUnderbelly = rule('Ventre exposto', 'Armadura 0 enquanto Caído.', 'Soft Underbelly', 'Armor drops to 0 while Prone.')
const amphibious = rule('Anfíbio', 'Respira ar e água.', 'Amphibious', 'Breathes air and water.')
const breath = rule('Sopro', 'Recarga Cd6. Inicie o ataque, que ocorre no próximo turno. Uma resistência bem-sucedida reduz o dano à metade. A cor define área, dano, condições e Imunidade.',
  'Breath Attack', 'Recharge Cd6. Start the attack, which occurs on the next Turn. A passing Save halves damage. Color determines area, damage, conditions and Immunity.')
const fireColor = (pt: string, en: string) => rule('Vermelho · Fogo', pt, 'Red · Fire', en)
const shockColor = (pt: string, en: string) => rule('Azul · Choque', pt, 'Blue · Shock', en)
const poisonColor = (pt: string, en: string) => rule('Verde · Veneno', pt, 'Green · Poison', en)
const coldColor = (pt: string, en: string) => rule('Branco · Frio', pt, 'White · Cold', en)
const acidColor = (pt: string, en: string) => rule('Preto · Ácido', pt, 'Black · Acid', en)
const hulking = rule('Parrudo', 'Conta como Grande ao agarrar ou empurrar.', 'Hulking', 'Counts as Large for grapples and shoves.')
const lycanthropy = rule('Metamorfo', 'Forma que um Humanoide assume sob a maldição de licantropia. A forma original retorna ao morrer.',
  'Shapechanger', 'A form assumed by a Humanlike under lycanthropy. The original form returns at death.')
const effectivelyImmune = rule('Imunidade efetiva', 'Só morre por dano contra o qual tenha Fraqueza.',
  'Effectively Immune', 'Can only be killed by damage it is Weak to.')
const bloodthirst = rule('Sede de sangue', 'Fica Em Fúria. Seres com metade dos PV ou menos fazem testes contra ele como se estivessem Vulneráveis.',
  'Bloodthirst', 'It is Berserk. Beings at half HP or lower make Checks against it as if Vulnerable.')

// Alpha 4 pp. 134–152. Includes only profiles with a use in the supported level range.
export const cryptidRules: Readonly<Record<string, CreatureRules>> = {
  achaierai: {
    actions: [
      rule('Fuga enfumaçada', 'Ao Correr para fugir, enche Esfera de 10 pés com fumaça negra. Outros seres na área testam Fortitude para evitar 7 (2d6).',
        'Smoky Escape', 'When Rushing to flee, fills a 10-foot Sphere with black smoke. Other Beings in it make an Endure Save to avoid 7 (2d6).'),
      combo('Duas garras e um bico.', 'Two talons and one beak attack.'), melee('Bico', 'Beak', '5 (d10)'), melee('Garra', 'Talon', '4 (d8)'),
    ],
  },
  amikuk: {
    actions: [
      rule('Afogar', 'Ataque corpo a corpo quando submerso. Deixa Contido e puxa a alcance Imediato.',
        'Drown', 'Melee Attack while submerged. Restrains and pulls Close.'),
      clawsAndBite, rule('Garra', 'Ataque corpo a corpo, Próximo · 3 (d6).', 'Claw', 'Melee Attack, Near · 3 (d6).'), bite('9 (2d8)'),
    ],
    abilities: [amphibious],
  },
  amphiptere: {
    actions: [rule('Bola de fogo', 'Ataque à distância, recarga Cd4 · 3 (d6) e Em Chamas (Cd4).',
      'Fireball', 'Ranged Attack, recharge Cd4 · 3 (d6) and Burning (Cd4).'), bite('4 (d8)')],
  },
  ankheg: {
    actions: [
      rule('Jato ácido', 'Ataque à distância, Próximo, uma vez por dia · 18 (4d8) e Em Chamas (Cd4).',
        'Acid Spray', 'Ranged Attack, Near, once daily · 18 (4d8) and Burning (Cd4).'),
      rule('Mordida', 'Ataque corpo a corpo · 10 (3d6) e Em Chamas (Cd4).', 'Bite', 'Melee Attack · 10 (3d6) and Burning (Cd4).'),
    ],
    abilities: [
      softUnderbelly,
      rule('Escavador', 'Pode escavar terra e pedra maciças à Velocidade total.', 'Tunneler', 'Can dig through solid earth and stone at full Speed.'),
    ],
  },
  aurumvorax: {
    actions: [
      combo('Oito garras contra um ser Contido.', 'Eight claws against a Restrained Being.'),
      rule('Mandíbula presa', 'Ataque corpo a corpo · 5 (2d4) e Contido (contínuo).',
        'Jaw Lock', 'Melee Attack · 5 (2d4) and Restrained (Continual).'),
      claw('3 (d6)'),
    ],
  },
  basilisk: {
    actions: [
      rule('Olhar', 'Conjuração contra Fortitude, recarga Cd4, contra um ser que o esteja vendo. Amaldiçoa, petrificando continuamente.',
        'Gaze', 'Cast against Endure, recharge Cd4, targeting a Being looking at it. Curses it with continual petrification.'),
      rule('Mordida', 'Ataque corpo a corpo · 5 (d10). Fortitude evita a maldição de petrificação contínua.',
        'Bite', 'Melee Attack · 5 (d10). Endure avoids the continual petrification curse.'),
    ],
  },
  bugbear: {
    actions: [rule('Maça-estrela', 'Ataque corpo a corpo de 10 pés · 4 (d8).', 'Morningstar', 'Melee Attack out to 10 feet · 4 (d8).')],
    abilities: [rule('Emboscador', 'Causa um dado extra contra seres que ainda não agiram neste combate.',
      'Ambusher', 'Deals one extra damage die against a Being that has not acted in this combat.')],
  },
  bulette: { actions: [clawsAndBite, bite('26 (4d12)'), claw('10 (3d6)')], abilities: [softUnderbelly] },
  'carcass-crawler': {
    actions: [
      combo('Um tentáculo e uma mordida.', 'One tentacle and one bite.'),
      rule('Mordida', 'Ataque corpo a corpo contra alvo Paralisado · 3 (d6).', 'Bite', 'Melee Attack against a Paralyzed Target · 3 (d6).'),
      rule('Tentáculo', 'Ataque corpo a corpo · 4 (d8). Fortitude evita Enjoado (Cd6, Paralisado).',
        'Tentacle', 'Melee Attack · 4 (d8). Endure avoids Sickened (Cd6, Paralyzed).'),
    ],
    abilities: [softUnderbelly],
  },
  catoblepas: {
    actions: [
      combo('Uma cauda e um raio da morte.', 'One tail and one death ray.'),
      rule('Raio da morte', 'Conjuração Remota contra Fortitude, recarga Cd4 · 24 (8d6) e 1 Fadiga.',
        'Death Ray', 'Remote Cast against Endure, recharge Cd4 · 24 (8d6) and 1 Fatigue.'),
      rule('Cauda', 'Ataque corpo a corpo · 3 (d6). Falhar em Fortitude derruba e deixa Atordoado por uma Rodada.',
        'Tail', 'Melee Attack · 3 (d6). Failing Endure knocks the Target Prone and Dazes it for one Round.'),
    ],
    abilities: [rule('Fedor', 'Outros seres que respirem, salvo catóblepas, ficam Enjoados e fazem todos os testes com Desvantagem enquanto Próximos.',
      'Stench', 'Near non-Catoblepas Beings that breathe are Sickened and Hindered on all Checks.')],
  },
  'cave-fisher': {
    actions: [
      combo('Fisgar e atacar com uma garra, ou duas garras.', 'Fish then claw, or two claw attacks.'),
      claw('5 (2d4)'),
      rule('Fisgar', 'Ataque à distância que deixa Contido por filamento e puxa a alcance Imediato.',
        'Fish', 'Ranged Attack that Restrains with filament and pulls Close.'),
    ],
    abilities: [rule('Filamento', 'Funciona como corda de 1 DV e 4 PV.', 'Filament', 'Acts as rope with 1 HD and 4 HP.')],
  },
  chimera: {
    actions: [
      combo('Duas garras, um chifre, uma mordida de leão e um Sopro ou mordida de dragão.',
        'Two claws, one horn, one lion bite and either breath or a dragon bite.'),
      claw('3 (d6)'), melee('Chifre', 'Horn', '5 (2d4)'), melee('Mordida de leão', 'Lion’s Bite', '4 (d8)'),
      rule('Sopro', 'Conjuração em Linha de 10 por 60 pés, recarga Cd6 · 10 (3d6).',
        'Breath', 'Cast in a 10-by-60-foot Line, recharge Cd6 · 10 (3d6).'),
      melee('Mordida de dragão', 'Dragon’s Bite', '3d4'),
    ],
  },
  choker: {
    actions: [rule('Estrangular', 'Ataque corpo a corpo · 2 (d4) e Contido (Sufocando).',
      'Choke', 'Melee Attack · 2 (d4) and Restrained (Suffocating).')],
  },
  cockatrice: {
    actions: [rule('Bico', 'Ataque corpo a corpo · 3 (d6). Fortitude evita a maldição de petrificação por um dia.',
      'Beak', 'Melee Attack · 3 (d6). Endure avoids the curse of petrification for one day.')],
  },
  darkmantle: {
    actions: [
      rule('Manto de escuridão', 'Conjuração em Aura Próxima. Apaga luzes e cobre a área de escuridão mágica, dissipando fontes mágicas de luz.',
        'Cloak of Darkness', 'Near Aura Cast extinguishes light and covers the area in magical darkness, dispelling magical light sources.'),
      bite('3 (d6)'),
    ],
  },
  'dobar-chu': { actions: [clawsAndBite, claw('7 (2d6)'), bite('10 (3d6)')] },
  'dragon-young': {
    actions: [
      breath, clawsAndBite, bite('9 (2d8)'), claw('3 (d6)'),
      rule('Cauda', 'Ataque corpo a corpo · 5 (d8), empurra 10 pés e derruba.', 'Tail', 'Melee Attack · 5 (d8), shoves 10 feet and knocks Prone.'),
    ],
    abilities: [
      immutable, magicWard(2),
      fireColor('Cone Próximo · 14 (4d6) e Em Chamas (Cd4) na falha.', 'Near Cone · 14 (4d6) and Burning (Cd4) on failure.'),
      shockColor('Linha Distante · 13 (2d12) e Atordoado (Cd4) na falha.', 'Far Line · 13 (2d12) and Dazed (Cd4) on failure.'),
      poisonColor('Aura de 15 pés · 10 (3d6) e Enjoado (dano Cd4) na falha.', '15-foot Aura · 10 (3d6) and Sickened (Cd4 damage) on failure.'),
      coldColor('Cone Próximo · 10 (3d6) e Atordoado (Cd4, −15 pés de Velocidade) na falha.',
        'Near Cone · 10 (3d6) and Dazed (Cd4, −15 feet of Speed) on failure.'),
      acidColor('Linha Distante de 5 pés de largura, Fortitude ou Reflexos · 7 (2d6) e Em Chamas (Cd4) na falha.',
        'Far Line 5 feet wide, Endure or Reflex · 7 (2d6) and Burning (Cd4) on failure.'),
    ],
  },
  'dragon-hatchling': {
    actions: [breath, clawsAndBite, bite('4 (d8)'), claw('2 (d4)')],
    abilities: [
      fireColor('Cone Próximo · 7 (2d6) e Em Chamas (Cd4) na falha.', 'Near Cone · 7 (2d6) and Burning (Cd4) on failure.'),
      shockColor('Linha Próxima · 6 (1d12) e Atordoado (Cd4) na falha.', 'Near Line · 6 (1d12) and Dazed (Cd4) on failure.'),
      poisonColor('Aura Imediata · 7 (2d6) e Enjoado (dano Cd4).', 'Close Aura · 7 (2d6) and Sickened (Cd4 damage).'),
      coldColor('Cone Próximo · 7 (2d6) e Atordoado (Cd4, −15 pés de Velocidade) na falha.',
        'Near Cone · 7 (2d6) and Dazed (Cd4, −15 feet of Speed) on failure.'),
      acidColor('Linha Próxima de 5 pés de largura · 3 (d6) e Em Chamas (Cd4) na falha.',
        'Near Line 5 feet wide · 3 (d6) and Burning (Cd4) on failure.'),
    ],
  },
  drake: { actions: [clawsAndBite, bite('4 (d8)'), claw('3 (d6)')] },
  ettercap: {
    actions: [rule('Mordida', 'Ataque corpo a corpo · 7 (2d6). Fortitude evita Enjoado (Cd4, 1 Fadiga por Rodada).',
      'Bite', 'Melee Attack · 7 (2d6). Endure avoids Sickened (Cd4, 1 Fatigue per Round).')],
    abilities: [
      rule('Teia', 'Objeto de 4 PV e Armadura 5.', 'Webs', 'An object with 4 HP and Armor 5.'),
      rule('Caminhar em teias', 'Detecta seres na mesma teia como por Visão cega e ignora o terreno difícil de teia.',
        'Web Walker', 'Senses Beings on the same web as with Blindsight and ignores web difficult terrain.'),
    ],
  },
  giant: {
    actions: [rule('Clava grande', 'Ataque corpo a corpo a até 10 pés · 9 (2d8).',
      'Greatclub', 'Melee Attack out to 10 feet · 9 (2d8).'), ranged('Rocha', 'Rock', '9 (2d6)')],
    abilities: [
      rule('Ciclope', 'Ataca como se estivesse Vulnerável contra alvos além de Próximo.',
        'Cyclops', 'Attacks as if Vulnerable against Targets beyond Near.'),
      rule('Gigante de pedra', 'Armadura 3. O gigante da colina mantém as estatísticas básicas.',
        'Stone Giant', 'Armor 3. The Hill Giant uses the base values.'),
    ],
  },
  goblin: {
    actions: [
      ranged('Arco curto do arqueiro', 'Archer’s Shortbow', '3 (d6)'),
      rule('Apoplexia do mago', 'Conjuração Remota contra Vontade, três vezes por dia. Deixa Em Fúria (Cd4).',
        'Mage’s Apoplex', 'Remote Cast against Will, three times daily. Applies Berserk (Cd4).'),
      rule('Clarão do mago', 'Conjuração em Esfera de 10 pés contra Reflexos, três vezes por dia · 7 (2d6).',
        'Mage’s Flare', 'Cast in a 10-foot Sphere against Reflex, three times daily · 7 (2d6).'),
      melee('Cajado do mago', 'Mage’s Staff', '2 (d4)'),
      rule('Adaga do guerreiro', 'Ataque corpo a corpo ou arremessado · 2 (d4).', 'Warrior’s Dagger', 'Melee or thrown attack · 2 (d4).'),
    ],
    abilities: [rule('Aversão ao sol', 'Fica Vulnerável sob luz do sol.', 'Sun-Averse', 'Is Vulnerable in Sunlight.')],
  },
  griffon: { actions: [clawsAndBeak, melee('Bico', 'Beak', '9 (2d8)'), claw('2 (d4)')] },
  jarjacha: {
    actions: [
      rule('Olhar', 'Conjuração contra Vontade, recarga Cd8. Um Humanoide que o veja ganha 3 (d4+1) Fadiga.',
        'Glare', 'Cast against Will, recharge Cd8. A Humanlike that can see it gains 3 (d4+1) Fatigue.'),
      melee('Pisotear', 'Stomp', '2 (d4)'),
    ],
  },
  harpy: {
    actions: [
      rule('Canção cativante', 'Conjuração contra Vontade de quem ouvir, Concentração, recarga Cd6. Deixa Enfeitiçado (Cd4) e obriga a se mover na direção da harpia.',
        'Enthralling Song', 'Cast against Will of anyone who hears it, Focus, recharge Cd6. Charms (Cd4) and compels movement toward the harpy.'),
      claw('3 (d6)'), rule('Arma', 'Ataque · 3 (d6) ou dano da arma.', 'Weapon', 'Attack · 3 (d6) or weapon damage.'),
    ],
  },
  hippocampus: { actions: [combo('Dois coices.', 'Two hoof attacks.'), melee('Coice', 'Hoof', '3 (d6)')] },
  hippogriff: { actions: [clawsAndBeak, melee('Bico', 'Beak', '5 (d10)'), claw('3 (d6)')] },
  hobgoblin: {
    actions: [rule('Arma', 'Ataque · 3 (d6) ou dano da arma.', 'Weapon', 'Attack · 3 (d6) or weapon damage.')],
    abilities: [rule('Tático', 'O alvo resiste aos seus ataques como se estivesse Vulnerável quando há um aliado do atacante a até 5 pés dele.',
      'Tactical', 'The Target Saves against its attacks as if Vulnerable when one of the attacker’s Allies is within 5 feet of it.')],
  },
  hodag: {
    actions: [
      rule('Sopro de fogo', 'Conjuração em Cone Próximo contra Reflexos ou Fortitude · 10 (3d6).',
        'Fire Breath', 'Cast in a Near Cone against Reflex or Endure · 10 (3d6).'),
      melee('Espinho', 'Spike', '4 (d8)'), bite('2 (d6)'),
    ],
    abilities: [
      rule('Sede de sangue', 'Fica Em Fúria se perdeu pelo menos metade dos PV. Enquanto Em Fúria, pode fazer dois ataques por turno.',
        'Bloodlust', 'Becomes Berserk at half HP or lower. While Berserk, may make two attacks per Turn.'),
      rule('Medo de limões', 'Ver um limão deixa Amedrontado (Cd4).', 'Lemoniphobic', 'Seeing a lemon causes Frightened (Cd4).'),
      rule('Fedor', 'Outros seres Próximos que respirem, salvo hodags, ficam Enjoados.',
        'Stench', 'Near Beings that breathe, other than hodags, are Sickened.'),
    ],
  },
  hydra: {
    actions: [
      combo('Uma mordida por cabeça.', 'One bite per head.'),
      rule('Mordida', 'Ataque corpo a corpo, Próximo · 5 (d10) e Contido se o alvo for menor.',
        'Bite', 'Melee Attack, Near · 5 (d10) and Restrained if the Target is smaller.'),
    ],
    abilities: [
      rule('Várias cabeças', 'Começa com 8 (d8+4) cabeças. Teste para decapitar sofre −3 e corta uma cabeça se causar 10 ou mais de uma vez.',
        'Multi-Headed', 'Starts with 8 (d8+4) heads. A beheading attempt has −3 and severs a head if it deals at least 10 damage at once.'),
      rule('Recrescimento', 'Recupera 9 PV no início do turno e brotam duas cabeças se faltar uma. Dano de fogo desde o último turno impede a habilidade.',
        'Hydra Regrowth', 'Regains 9 HP at turn start and grows two heads if one is missing. Fire damage since its last Turn prevents this ability.'),
    ],
  },
  kobold: {
    actions: [
      rule('Arma', 'Ataque · 3 (d6) ou dano da arma.', 'Weapon', 'Attack · 3 (d6) or weapon damage.'),
      ranged('Funda comum', 'Normal Sling', '2 (d4)'),
      rule('Adaga', 'Ataque corpo a corpo ou arremessado · 2 (d4), para o comum e o alquimista.',
        'Dagger', 'Melee or thrown attack · 2 (d4), for the normal and alchemist types.'),
      rule('Fogo alquímico', 'Ataque corpo a corpo ou arremessado do alquimista, cinco vezes por dia · 3 (d6) e Em Chamas (Cd6).',
        'Alchemist’s Fire', 'Alchemist melee or thrown attack, five times daily · 3 (d6) and Burning (Cd6).'),
      rule('Lança do guerreiro', 'Ataque corpo a corpo ou arremessado · 3 (d6). O guerreiro tem Armadura 2.',
        'Warrior’s Spear', 'Melee or thrown attack · 3 (d6). The warrior has Armor 2.'),
    ],
    abilities: [rule('Instinto de bando', 'Alvos ficam Vulneráveis aos seus ataques se um aliado estiver a até 5 pés deles.',
      'Pack Instincts', 'Targets are Vulnerable to its attacks if an Ally is within 5 feet of them.')],
  },
  lindworm: {
    actions: [
      clawsAndBite, bite('13 (3d8)'), claw('7 (2d6)'),
      rule('Veneno cáustico', 'Ataque à distância, recarga Cd4 · 7 (2d6), Em Chamas (Cd6) e Enjoado (dano Cd4).',
        'Caustic Venom', 'Ranged Attack, recharge Cd4 · 7 (2d6), Burning (Cd6) and Sickened (Cd4 damage).'),
    ],
    abilities: [rule('Regeneração I', 'Recupera 9 (2d8) PV no próprio turno.', 'Regenerate I', 'Regains 9 (2d8) HP on its Turns.')],
  },
  manticore: {
    actions: [combo('Uma vez por dia, 3 (d6) espinhos de cauda. Outra opção é duas garras e uma mordida.',
      'Once daily, 3 (d6) tail spikes. The other combo is two claws and a bite.'),
    bite('5 (2d4)'), claw('2 (d4)'), ranged('Espinho da cauda', 'Tail Spike', '3 (d6)')],
  },
  medusa: {
    actions: [
      rule('Mordida de serpente', 'Ataque corpo a corpo, recarga Cd4 · 3 (d6). Fortitude evita Enjoado, que reduz o alvo a 0 PV.',
        'Snakebite', 'Melee Attack, recharge Cd4 · 3 (d6). Endure avoids Sickened, which drops the Target to 0 HP.'),
      claw('2 (d4)'),
    ],
    abilities: [
      rule('Rosto petrificante', 'Na primeira vez em seu turno que olhar para ela, cada ser testa Fortitude contra Enjoado ou ganha 1 Fadiga. Ganhar essa Fadiga quando já tem 3 ou mais petrifica por maldição contínua.',
        'Petrifying Visage', 'On first looking at her on its Turn, a Being makes an Endure Save against Sickened or gains 1 Fatigue. Taking this Fatigue with 3 or more already continually petrifies it.'),
    ],
  },
  mimic: {
    actions: [
      rule('Mordida', 'Ataque corpo a corpo · 9 (2d8) e Contido se o alvo for menor.',
        'Bite', 'Melee Attack · 9 (2d8) and Restrained if the Target is smaller.'),
      rule('Imitar', 'Ação com Concentração. Assume a aparência de um objeto de seu tamanho ou menor pela duração.',
        'Mimic', 'Action with Focus. Takes the appearance of an object its size or smaller for the duration.'),
      melee('Pseudópode', 'Pseudopod', '7 (3d4)'),
    ],
    abilities: [rule('Aderir', 'Testes para se soltar dele sofrem Desvantagem.', 'Adhere', 'Checks to escape its restraint have Hinder.')],
  },
  minotaur: {
    actions: [
      combo('Uma chifrada e um ataque de machado grande.', 'One gore and one greataxe attack.'),
      rule('Chifrada', 'Ataque corpo a corpo · 7 (3d4). Falha por 10 ou mais deixa Caído.',
        'Gore', 'Melee Attack · 7 (3d4). A failure by 10 or more knocks the Target Prone.'),
      rule('Machado grande', 'Ataque corpo a corpo com Golpe Amplo · 5 (d10) ou metade para dois alvos.',
        'Greataxe', 'Melee Attack with Cleave · 5 (d10) or half to two Targets.'),
    ],
  },
  nymit: {
    actions: [melee('Picareta', 'Pick', '3 (d6)')],
    abilities: [
      rule('Defesa desnorteante', 'Ao sofrer dano, inimigos Próximos testam Vontade ou ficam Confusos (Cd4 ou até sofrer dano).',
        'Befuddling Defense', 'When damaged, Near enemies make a Will Save or become Confused (Cd4 or until damaged).'),
    ],
  },
  ogre: { actions: [melee('Clava grande', 'Greatclub', '5 (d10)')], abilities: [hulking] },
  orc: {
    actions: [rule('Arma', 'Ataque · 4 (d8) ou dano da arma.', 'Weapon', 'Attack · 4 (d8) or weapon damage.')],
    abilities: [hulking],
  },
  piercer: {
    actions: [melee('Queda', 'Drop', '10 (3d6)')],
    abilities: [rule('Emboscada em queda', 'Não sofre dano ao cair 30 pés ou menos.',
      'Falling Ambush', 'Takes no falling damage from 30 feet or less.')],
  },
  rumptifusel: {
    actions: [
      combo('Duas drenagens, ou envolver e drenar.', 'Two drains, or cloak then drain.'),
      rule('Drenar', 'Ataque corpo a corpo contra alvo Contido · 2 (d4). Cura o atacante pelo dano causado.',
        'Drain', 'Melee Attack against a Restrained Target · 2 (d4). Heals the attacker by damage dealt.'),
      rule('Envolver', 'Ataque corpo a corpo que deixa Contido.', 'Cloak', 'Melee Attack that Restrains.'),
    ],
    abilities: [rule('Cobertura', 'Enquanto contém um alvo, todo dano que sofre é reduzido à metade e também atinge o alvo.',
      'Cloaking', 'While holding a Restrained Target, damage dealt to it is halved and also dealt to the Target.')],
  },
  'rust-monster': {
    actions: [
      rule('Antena', 'Conjuração por Toque em um objeto de metal, aplicando Toque de ferrugem.',
        'Antenna', 'Touch Cast on a metal object, applying Rust Touch.'),
      bite('3 (d6)'),
    ],
    abilities: [
      rule('Toque de ferrugem', 'Itens metálicos que não sejam Relíquias corroem ao tocar a criatura. Cada item quebra com 1 em um d6. Em objeto maior que Médio, abre buraco de um pé de lado e de profundidade.',
        'Rust Touch', 'Non-Relic metal items corrode on contact. Each breaks on a 1 on a d6. In an object larger than Medium, this leaves a one-foot square hole one foot deep.'),
    ],
  },
  skeljaskrimsli: {
    actions: [
      clawsAndBite, bite('7 (2d6)'), claw('4 (d8)'),
      rule('Pancada', 'Ataque corpo a corpo · 7 (2d6) e deixa Caído se a criatura avançou 20 pés em linha reta rumo ao alvo antes do ataque.',
        'Slam', 'Melee Attack · 7 (2d6) and Prone if it moved at least 20 feet straight toward the Target first.'),
    ],
    abilities: [amphibious, rule('Couraçado', 'Causa dano dobrado a veículos.', 'Dreadnought', 'Deals double damage to vehicles.')],
  },
  snakeman: {
    actions: [
      combo('Uma mordida e um ataque de arma.', 'One bite and one weapon attack.'),
      rule('Mordida', 'Ataque corpo a corpo · 5 (d10). Fortitude evita Enjoado (Cd4, 1 Fadiga por Rodada).',
        'Bite', 'Melee Attack · 5 (d10). Endure avoids Sickened (Cd4, 1 Fatigue each Round).'),
      rule('Arma', 'Ataque corpo a corpo · 3 (d6) ou dano da arma.', 'Weapon', 'Melee Attack · 3 (d6) or weapon damage.'),
    ],
    abilities: [magicWard(2)],
  },
  snallygaster: {
    actions: [
      combo('Duas garras e uma drenagem, ou duas drenagens.', 'Two talons and one drain, or two drains.'),
      rule('Drenar', 'Ação contra ser Contido. Fortitude evita perder 5 (2d4) PV.',
        'Drain', 'Action against a Restrained Being. Endure avoids losing 5 (2d4) HP.'),
      rule('Garra', 'Ataque corpo a corpo · 7 (2d6) e Contido se for o segundo acerto de garra no mesmo alvo neste turno.',
        'Talon', 'Melee Attack · 7 (2d6) and Restrained if it is the second talon hit on the same Target this Turn.'),
    ],
    abilities: [
      rule('Farejador de álcool', 'Sofre metade do dano de veneno e detecta álcool a até uma milha como por Visão total. Ao detectar álcool, só foge pela Aversão divina.',
        'Booze Hound', 'Takes half poison-based damage and senses alcohol within one mile as with Allsight. When sensing alcohol, it only flees through Divine-Averse.'),
      rule('Aversão divina', 'Testa Moral se vê um Foco divino.', 'Divine-Averse', 'Makes Morale Checks if it sees a divine trinket.'),
    ],
  },
  troglodyte: {
    actions: [clawsAndBite, claw('2 (d4)'), bite('5 (2d4)')],
    abilities: [
      rule('Pele de camaleão', 'Testes de Detecção que dependam de visão sofrem Desvantagem.',
        'Chameleon Skin', 'Sight-based Detect Checks to find it have Hinder.'),
      rule('Fedor', 'No início dos turnos da criatura, Aura Próxima exige Fortitude. Falha causa Enjoado (−2 nos ataques na área). Sucesso dá Imunidade ao efeito por um dia.',
        'Stench', 'At the start of its Turns, its Near Aura forces Endure. Failure Sickens (−2 on Attack Checks inside it). Success grants Immunity for one day.'),
      rule('Aversão ao sol', 'Luz solar deixa Cego (Cd4).', 'Sun-Averse', 'Sunlight Blinds it (Cd4).'),
    ],
  },
  troll: {
    actions: [clawsAndBite, bite('5 (d10)'), rule('Garra', 'Ataque corpo a corpo a até 10 pés · 3 (d6).',
      'Claw', 'Melee Attack out to 10 feet · 3 (d6).')],
    abilities: [
      rule('Regeneração menor I', 'Recupera 4 (d8) PV nos turnos se não sofreu dano contra o qual tenha Fraqueza na Rodada passada. Só esse dano pode reduzi-lo abaixo de 1 PV.',
        'Lesser Regenerate I', 'Regains 4 (d8) HP on its Turns unless it took damage it is Weak to last Round. Only such damage can reduce it below 1 HP.'),
      rule('Aversão à luz solar', 'Ao sol perde Armadura e Regeneração menor, fica Em Chamas (d6) e se transforma em pedra se morrer.',
        'Sunlight Aversion', 'Sunlight suspends Armor and Lesser Regenerate, makes it Burning (d6) and turns it to stone if it dies.'),
    ],
  },
  wererat: {
    actions: [
      combo('Um sabre e uma mordida.', 'One cutlass attack and one bite.'),
      rule('Mordida', 'Ataque corpo a corpo · 3 (d6). Vontade evita a maldição de rato transmorfo.',
        'Bite', 'Melee Attack · 3 (d6). Will avoids the wererat lycanthropy curse.'),
      rule('Arma', 'Ataque corpo a corpo · 3 (d6) ou dano da arma.', 'Weapon', 'Melee Attack · 3 (d6) or weapon damage.'),
    ],
    abilities: [effectivelyImmune, lycanthropy],
  },
  werewolf: {
    actions: [
      clawsAndBite,
      rule('Mordida', 'Ataque corpo a corpo contra alvo Contido · 3 (d6). Vontade evita a maldição de lobisomem.',
        'Bite', 'Melee Attack against a Restrained Target · 3 (d6). Will avoids the werewolf lycanthropy curse.'),
      claw('2 (d4)'),
    ],
    abilities: [bloodthirst, effectivelyImmune, lycanthropy],
  },
  'werewolf-dire': {
    actions: [
      clawsAndBite,
      rule('Mordida', 'Ataque corpo a corpo · 7 (2d6). Vontade evita a maldição de lobisomem.',
        'Bite', 'Melee Attack · 7 (2d6). Will avoids the werewolf lycanthropy curse.'),
      claw('5 (2d4)'),
    ],
    abilities: [bloodthirst, effectivelyImmune],
  },
  yeti: {
    actions: [
      combo('Duas garras.', 'Two claws.'),
      rule('Garra', 'Ataque corpo a corpo · 3 (d6) e mais 9 (2d8) se a resistência falhar por 5 ou mais.',
        'Claw', 'Melee Attack · 3 (d6) plus 9 (2d8) if the Save fails by 5 or more.'),
      rule('Olhar terrível', 'Conjuração contra Vontade, por visão, uma vez por dia. Deixa Amedrontado (Cd4, Paralisado).',
        'Terror Glare', 'Cast against Will by sight, once daily. Applies Frightened (Cd4, Paralyzed).'),
    ],
  },
}
