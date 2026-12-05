import { bite, claw, combo, magicWard, melee, ranged, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const amphibious = rule('Anfíbio', 'Respira ar e água.', 'Amphibious', 'Breathes air and water.')
const sunblinded = rule('Cegueira solar', 'Fica Cego à luz do sol.', 'Sunblinded', 'Sunlight makes it Blinded.')
const clawsAndBite = combo('Duas garras e uma mordida.', 'Two claws and one bite.')
const weapon = rule('Arma', 'Ataque corpo a corpo · 3 (d6) ou dano da arma.', 'Weapon', 'Melee Attack · 3 (d6) or weapon damage.')

// Alpha 4 pp. 158–167. Small 1-HD profiles also eligible for Familiar are in creature-actions.ts.
export const outerRules: Readonly<Record<string, CreatureRules>> = {
  agnar: {
    actions: [
      rule('Giro violento', 'Conjuração em Aura Próxima contra Fortitude, três vezes por dia, com metade dos PV ou menos · 9 (2d8), metade no sucesso. A rolagem de dano também cura a criatura.',
        'Spin-Thrash', 'Cast in a Near Aura against Endure, three times daily at half HP or lower · 9 (2d8), half on a pass. The damage roll also heals the creature.'),
      rule('Dentada', 'Ataque corpo a corpo com Golpe Amplo · 10 (3d6) e Contido.',
        'Chomp', 'Melee Attack with Cleave · 10 (3d6) and Restrained.'),
    ],
    abilities: [
      rule('Fúria das chamas', 'Sofrer dano de fogo ou ver chama aberta deixa Em Fúria (Cd4).',
        'Flame Anger', 'Taking Fire damage or seeing an open flame makes it Berserk (Cd4).'),
      rule('Mandíbula travada', 'Testes para escapar dele sofrem Desvantagem.', 'Lockjaw', 'Checks to escape its restraint have Hinder.'),
      rule('Salto', 'Ao usar Movimento para Saltar, seres a até 5 pés da aterrissagem testam Reflexos ou sofrem 10 (3d6) e são empurrados e derrubados.',
        'Leap', 'When it uses its Move to Jump, Beings within 5 feet of the landing make a Reflex Save or take 10 (3d6) and are shoved Prone.'),
    ],
  },
  chort: {
    actions: [combo('Duas garras e uma cabeçada.', 'Two claws and one headbutt.'), claw('3 (d4+1)'), melee('Cabeçada', 'Headbutt', '9 (2d8)')],
    abilities: [magicWard(2)],
  },
  cloaker: {
    actions: [
      combo('Uma cobertura e duas mordidas.', 'One cloak and two bites.'),
      rule('Cobrir', 'Ataque corpo a corpo que deixa Contido.', 'Cloak', 'Melee Attack that Restrains.'), bite('2 (d4)'),
    ],
    abilities: [rule('Cobertura', 'Enquanto contém um alvo, reduz à metade o dano de ataques que recebe e também causa esse dano ao alvo.',
      'Cloaking', 'While holding a Restrained Target, incoming attack damage is halved and also dealt to the Target.')],
  },
  couatl: {
    actions: [
      rule('Mordida', 'Ataque corpo a corpo · 2 (d4) e Enjoado (Cd4, Inconsciente e 1 Fadiga por Rodada). Falha por 5 ou mais também deixa Contido com 5 (2d4) por Rodada.',
        'Bite', 'Melee Attack · 2 (d4) and Sickened (Cd4, Unconscious and 1 Fatigue each Round). Failure by 5 or more also Restrains with 5 (2d4) each Round.'),
      rule('Restauração', 'Conjuração por Toque que recupera 10 (3d6) PV.', 'Restoration', 'Touch Cast restores 10 (3d6) HP.'),
      rule('Alterar forma', 'Conjuração sobre si com Concentração. Assume forma de ser Médio ou menor, conservando sua ficha.',
        'Shapechange', 'A Focused self Cast. Takes the form of a Medium or smaller Being, retaining its own profile.'),
    ],
  },
  'deep-one': {
    actions: [combo('Duas garras.', 'Two claws.'), claw('3 (d6)'), weapon],
    abilities: [amphibious, sunblinded],
  },
  'demon-ray': {
    actions: [
      bite('7 (3d4)'),
      rule('Sanguessuga', 'Conjuração Remota contra Fortitude · 3 (d6) e Enjoado (Cd6). A cura do alvo vai para a arraia durante esse efeito.',
        'Leech', 'Remote Cast against Endure · 3 (d6) and Sickened (Cd6). Healing for the Target goes to the demon ray during the effect.'),
    ],
    abilities: [amphibious, sunblinded],
  },
  'dimension-ripper': {
    actions: [
      rule('Bloqueio temporal', 'Conjuração por visão contra Vontade, recarga Cd4. Deixa Paralisado (Cd4).',
        'Temporal Lock', 'Sight Cast against Will, recharge Cd4. Applies Paralyzed (Cd4).'),
      clawsAndBite, bite('5 (d8+1)'), claw('8 (2d6+1)'),
    ],
    abilities: [
      rule('Enlouquecer I', 'Inimigos testam Vontade na primeira vez que o ouvem e no início de seus turnos. Falha causa Confuso (Cd4).',
        'Maddening I', 'Enemies Save with Will on first hearing it and at turn start. Failure causes Confused (Cd4).'),
      rule('Terror I', 'Inimigos testam Vontade na primeira vez que o veem e no início dos seus turnos. Falha causa Amedrontado (Cd4).',
        'Terror I', 'Enemies Save with Will on first seeing it and at turn start. Failure causes Frightened (Cd4).'),
    ],
  },
  'false-hydra': {
    actions: [
      combo('Uma mordida por cabeça.', 'One bite per head.'),
      rule('Mordida', 'Ataque corpo a corpo, Próximo · 5 (d10).', 'Bite', 'Melee Attack, Near · 5 (d10).'),
      rule('Canção da discórdia', 'Ação em Aura de cinco milhas contra Vontade de quem ouvir, com Concentração. Deixa Enfeitiçado até a canção acabar. A pessoa ignora a hidra e cria lembranças falsas.',
        'Song of Discord', 'Action in a five-mile Aura against Will of listeners, with Focus. Charms until the song ends. The listener ignores the hydra and forms false memories.'),
    ],
    abilities: [
      rule('Escavadora', 'Move-se por terra solta à sua Velocidade.', 'Tunneler', 'Moves through loose earth at its Speed.'),
      rule('Várias cabeças', 'Começa com uma cabeça. A cada nova cabeça ganha 3 DV e 13 PV. As cabeças 2 a 6 surgem aos 3, 6, 9, 15 e 24 humanoides consumidos. O tamanho nesses marcos é Médio, Grande, Grande, Enorme e Enorme.',
        'Multiple Heads', 'Starts with one head. Every new head adds 3 HD and 13 HP. Heads 2 through 6 grow at 3, 6, 9, 15 and 24 humanoids consumed. Sizes at those thresholds are Medium, Large, Large, Huge and Huge.'),
    ],
  },
  'gibbering-mouther': {
    actions: [
      combo('Duas mordidas.', 'Two bites.'),
      rule('Mordida', 'Ataque corpo a corpo · 4 (d8). Alvos Médios ou menores testam Fortitude ou caem.',
        'Bite', 'Melee Attack · 4 (d8). Medium or smaller Targets make an Endure Save or fall Prone.'),
      rule('Balbuciar', 'Ação em Aura Próxima contra Vontade. Deixa Confuso (Cd4).',
        'Babble', 'Action in a Near Aura against Will. Applies Confused (Cd4).'),
      rule('Cuspe', 'Ataque à distância, Próximo, contra Fortitude. Deixa Cego (Cd4).', 'Spit', 'Ranged Attack, Near, against Endure. Applies Blinded (Cd4).'),
    ],
    abilities: [rule('Solo sobrenatural', 'O chão Imediato é terreno difícil de carne pegajosa.',
      'Eldritch Ground', 'Close ground is difficult terrain made of gummy flesh.')],
  },
  hellhound: {
    actions: [
      rule('Fogo infernal', 'Conjuração em Cone de 15 pés contra Reflexos, recarga Cd6 · 10 (3d6) e Em Chamas (Cd6).',
        'Hellfire', 'Cast in a 15-foot Cone against Reflex, recharge Cd6 · 10 (3d6) and Burning (Cd6).'),
      bite('3 (d6)'),
    ],
  },
  nightmare: {
    actions: [
      combo('Uma mordida e um pisão.', 'One bite and one stomp.'),
      bite('5 (2d4)'),
      rule('Pisotear', 'Ataque corpo a corpo · 3 (d6) e Em Chamas (Cd4). Some 3 (d6) contra alvo Caído.',
        'Stomp', 'Melee Attack · 3 (d6) and Burning (Cd4). Add 3 (d6) against a Prone Target.'),
    ],
    abilities: [
      rule('Montaria de fogo', 'Aliados montados nele são Imunes a Fogo.', 'Fire Rider', 'Allies riding it are Immune to Fire.'),
      rule('Luminoso', 'Emite luz a alcance Próximo.', 'Illuminating', 'Sheds light out to Near.'),
    ],
  },
  oni: {
    actions: [
      rule('Cone de frio', 'Conjuração em Cone de 60 pés contra Fortitude, uma vez por dia · 36 (8d8).',
        'Cone of Cold', 'Cast in a 60-foot Cone against Endure, once daily · 36 (8d8).'),
      rule('Encantar pessoa', 'Conjuração Remota contra Vontade de um Humanoide, uma vez por dia, com Concentração. Deixa Enfeitiçado.',
        'Charm Person', 'Remote Cast on a Humanlike against Will, once daily, with Focus. Applies Charmed.'),
      rule('Escuridão', 'Conjuração em Esfera de 20 pés que cria escuridão mágica e apaga luzes.',
        'Darkness', 'Cast in a 20-foot Sphere that creates magical darkness and snuffs out lights.'),
      rule('Sono', 'Conjuração em Esfera de 20 pés contra Fortitude, uma vez por dia. Deixa Inconsciente (Cd4 ou até acordar).',
        'Sleep', 'Cast in a 20-foot Sphere against Endure, once daily. Applies Unconscious (Cd4 or until awakened).'),
      rule('Forma gasosa', 'Conjuração por Toque contra Fortitude, uma vez por dia. Transforma em nuvem de gás incorpórea pela duração.',
        'Gaseous Form', 'Touch Cast against Endure, once daily. Turns the Target into an incorporeal cloud for the duration.'),
      combo('Duas garras.', 'Two claws.'), claw('6 (d8+2)'),
      rule('Invisibilidade', 'Conjuração por Toque contra Vontade, com Concentração. Deixa Invisível pela duração.',
        'Invisibility', 'Touch Cast against Will, with Focus. Makes the Target Invisible for the duration.'),
    ],
    abilities: [rule('Regeneração II', 'Recupera 9 (2d8) PV no próprio turno.', 'Regenerate II', 'Regains 9 (2d8) HP on its Turns.')],
  },
  otyugh: {
    actions: [
      combo('Dois tentáculos e uma mordida.', 'Two tentacles and one bite.'),
      rule('Mordida', 'Ataque corpo a corpo · 5 (d10). Fortitude evita Enjoado pela doença do otyugh, até curar.',
        'Bite', 'Melee Attack · 5 (d10). Endure avoids Sickened with Otyugh Disease until cured.'),
      rule('Tentáculo', 'Ataque corpo a corpo · 4 (d8) e Contido. Contra alvo já Contido por ele, arremessa contra algo, causa 7 (2d6) e Fortitude evita Atordoado por uma Rodada.',
        'Tentacle', 'Melee Attack · 4 (d8) and Restrained. A Target already held is slammed for 7 (2d6), with Endure to avoid Dazed for one Round.'),
    ],
    abilities: [
      rule('Doença do otyugh', 'Quem estiver Enjoado por essa doença e não for otyugh testa Fortitude por dia. Cada falha reduz 3 (d6) PV máximos enquanto durar a doença.',
        'Otyugh Disease', 'A Sickened non-otyugh makes Endure daily. Each failure reduces Max HP by 3 (d6) until the disease ends.'),
    ],
  },
  thoom: {
    actions: [combo('Dois tentáculos e um canhão.', 'Two tentacles and one cannon.'),
      ranged('Canhão', 'Cannon', '3 (d6)'), melee('Tentáculo', 'Tentacle', '2 (d4)')],
    abilities: [amphibious, rule('Tentáculos', 'Começa com quatro. Mire em um com −1 no teste e corte se causar pelo menos 2 de dano.',
      'Tentacle', 'Starts with four. Target one at −1 and sever it by dealing at least 2 damage.')],
  },
  thulhan: {
    actions: [
      combo('Quatro tentáculos e um esfolar.', 'Four tentacles and one flay.'),
      rule('Esfolar', 'Ataque corpo a corpo contra alvo Paralisado · 5 (d8+1) Fadiga. Se matar por Fadiga, extrai o cérebro.',
        'Flay', 'Melee Attack against a Paralyzed Target · 5 (d8+1) Fatigue. Extracts its brain if Fatigue kills it.'),
      rule('Explosão mental', 'Conjuração em Cone Distante contra Vontade, recarga Cd4 · 10 (3d6) e Paralisado por uma Rodada.',
        'Mind Blast', 'Cast in a Far Cone against Will, recharge Cd4 · 10 (3d6) and Paralyzed for one Round.'),
      rule('Tentáculo', 'Ataque corpo a corpo contra alvo Paralisado · 2 (d4) e Contido se for Médio ou menor.',
        'Tentacle', 'Melee Attack against a Paralyzed Target · 2 (d4) and Restrained if Medium or smaller.'),
    ],
    abilities: [
      rule('Levitação', 'Tem Voo enquanto mantiver Concentração.', 'Levitation', 'Has Fly while Focused.'), magicWard(2),
    ],
  },
  vigzud: {
    actions: [
      rule('Teia', 'Ataque à distância, recarga Cd4. A teia deixa Contido.', 'Web', 'Ranged Attack, recharge Cd4. The web Restrains.'),
      clawsAndBite,
      rule('Mordida', 'Ataque corpo a corpo · 4 (d8). Vontade evita Enjoado (Cd4, Em Fúria).',
        'Bite', 'Melee Attack · 4 (d8). Will avoids Sickened (Cd4, Berserk).'),
      claw('3 (d6)'),
    ],
    abilities: [
      rule('Sede de sangue', 'Alvos com metade dos PV ou menos ficam Vulneráveis aos seus ataques.',
        'Bloodlust', 'Targets at half HP or lower are Vulnerable to its attacks.'),
      rule('Bote', 'Se avançar ao menos 20 pés antes de atacar no mesmo turno, empurra e derruba alvo do seu tamanho ou menor.',
        'Pouncer', 'If it moves at least 20 feet before attacking the same Turn, shoves Prone a Target its size or smaller.'),
      rule('Caminhar em teias', 'Ignora o terreno difícil de teia. Sua teia é um objeto com 5 PV e Armadura 1.',
        'Web-Walk', 'Ignores web difficult terrain. Its web is an Object with 5 HP and Armor 1.'),
    ],
  },
  'viper-tree': {
    actions: [rule('Mordida', 'Ataque corpo a corpo, Próximo · 7 (2d6). Fortitude com −3 evita Enjoado (Cd4, Paralisado).',
      'Bite', 'Melee Attack, Near · 7 (2d6). An Endure Save with −3 avoids Sickened (Cd4, Paralyzed).')],
  },
  'wolf-in-sheep-s-clothing': {
    actions: [bite('5 (2d4)'), rule('Tentáculo', 'Ataque corpo a corpo, Próximo · 2 (d4).', 'Tentacle', 'Melee Attack, Near · 2 (d4).')],
  },
}
