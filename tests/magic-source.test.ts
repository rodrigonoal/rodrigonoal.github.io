import { describe, expect, it } from 'vitest';
import {
	alchemyItems,
	alchemyItemUse,
	alchemyRules,
	alchemyUseRules,
	castingRules,
	deliveries,
	eligibleFormulas,
	formulaMaxPrice,
	spells,
	trinketSuggestions,
} from '../src/catalog/magic';
import type { DamageBase } from '../src/catalog/magic';
import {
	englishAlchemyItems,
	englishAlchemyItemUse,
	englishAlchemyRules,
	englishAlchemyUseRules,
} from '../src/catalog/magic-en';
import {
	englishCastingRules,
	englishDeliveries,
	englishSpells,
} from '../src/catalog/magic-en';
import { effectsOfSpell, spellsByEffect } from '../src/catalog/spell-effects';
import { deriveCharacter } from '../src/domain/character';
import { serializeSheet } from '../src/export/sheet';
import { buyer } from './fixtures/purchases';

// Independent inventory: spell index p. 92, compared against the headers on pp. 92–98.
const spellPages: Record<number, string> = {
	92: 'adhere amplify',
	93: 'animate apoplex aqua babble beast bless blink burn charm color',
	94: 'confuse control cure disintegrate dispel enchant enflesh erupt exalt fade fear fog',
	95: 'forge freeze frostburn gas goop guide gust hold',
	96: 'hymn junk kinesis knock leech levitate life light mend mirage',
	97: 'moon morph mute polymorph portal raise rust shade shrink sleep',
	98: 'speak sprout tempo terraform truth ward zap',
};

it('classifica todo feitiço do catálogo na referência sem incluir entradas desconhecidas', () => {
	expect(new Set(Object.values(spellsByEffect).flat())).toEqual(
		new Set(spells.map(({ id }) => id)),
	);
	expect(effectsOfSpell('tempo')).toEqual(['buff', 'debuff']);
});

const spellDamage = new Map<string, DamageBase>([
	['adhere', 'Ácido'],
	['enflesh', 'Ácido'],
	['goop', 'Ácido'],
	['rust', 'Ácido'],
	['disintegrate', 'Choque'],
	['zap', 'Choque'],
	['kinesis', 'Contusão'],
	['sprout', 'Contusão'],
	['terraform', 'Contusão'],
	['burn', 'Fogo'],
	['erupt', 'Fogo'],
	['light', 'Fogo'],
	['fog', 'Frio'],
	['freeze', 'Frio'],
	['frostburn', 'Frio'],
	['moon', 'Frio'],
	['gas', 'Veneno'],
	['leech', 'Veneno'],
]);

const spellCritical =
	'amplify apoplex babble burn charm color confuse dispel enflesh erupt fear freeze frostburn gas goop guide hold light mute shrink sprout tempo truth zap'.split(
		' ',
	);
const spellUpcast =
	'adhere animate aqua control disintegrate enchant gust hold junk kinesis life mend sleep tempo ward'.split(
		' ',
	);
const objectCreation = ['forge', 'freeze', 'junk', 'mirage'];
const spellRows = Object.entries(spellPages).flatMap(([page, ids]) =>
	ids.split(' ').map((id) => ({ id, page: Number(page) })),
);

// Independent transcription in the order of the three printed columns of p. 84,
// with the headings used to disambiguate variants of the same name.
const alchemyRows = [
	['acid-basic', 5000],
	['acid-defoliator', 5000],
	['acid-green-slime', 50_000],
	['acid-oxidizing', 5000],
	['adhesive', 5000],
	['alchemists-fire', 5000],
	['alkahest', 5000],
	['antitoxin', 5000],
	['candle-basic', 1],
	['candle-calming', 25_000],
	['candle-insectbane', 100],
	['candle-restful', 25_000],
	['clearbreath', 5000],
	['darksight-powder', 5000],
	['dwarfblind-stone', 20_000],
	['frigid-azote', 5000],
	['gravebane', 20_000],
	['holy-water', 5000],
	['homunculus-soup', 75_000],
	['ice-skin', 5000],
	['insect-repellent', 5000],
	['instant-rope', 20_000],
	['instant-wall', 50_000],
	['levin-shell', 5000],
	['longbreath', 5000],
	['oil-basic', 1000],
	['oil-anointing', 5000],
	['oil-bladefire', 5000],
	['oil-bloodletter', 50_000],
	['oil-crones-ire', 50_000],
	['oil-ghostflame', 50_000],
	['oil-wyrmwound', 50_000],
	['perfume', 5000],
	['poison-basic', 2000],
	['poison-deadly-nightshade', 20_000],
	['poison-truth-serum', 20_000],
	['potion-anger-i', 25_000],
	['potion-anger-ii', 250_000],
	['potion-anger-iii', 2_500_000],
	['potion-clairaudience', 500_000],
	['potion-clairvoyance', 1_250_000],
	['potion-control-beast', 250_000],
	['potion-control-person', 2_500_000],
	['potion-control-monster', 12_500_000],
	['potion-esp', 2_500_000],
	['potion-diminution', 250_000],
	['potion-flying', 12_500_000],
	['potion-freedom', 2_500_000],
	['potion-gaseous-form', 2_500_000],
	['potion-giant-strength', 2_500_000],
	['potion-growth', 1_750_000],
	['potion-healing-i', 25_000],
	['potion-healing-ii', 250_000],
	['potion-healing-iii', 2_500_000],
	['potion-invisibility', 500_000],
	['potion-invulnerability-i', 200_000],
	['potion-invulnerability-ii', 5_000_000],
	['potion-invulnerability-iii', 125_000_000],
	['potion-levitation', 400_000],
	['potion-mana-i', 75_000],
	['potion-mana-ii', 150_000],
	['potion-mana-iii', 500_000],
	['potion-polymorph', 700_000],
	['potion-regeneration-i', 50_000],
	['potion-regeneration-ii', 100_000],
	['potion-regeneration-iii', 1_000_000],
	['potion-cold-resistance', 250_000],
	['potion-fire-resistance', 250_000],
	['potion-shock-resistance', 250_000],
	['potion-speed-i', 25_000],
	['potion-speed-ii', 75_000],
	['potion-speed-iii', 250_000],
	['shriek-paste', 5000],
	['smelling-salts', 500],
	['smoke-stick', 1000],
	['soap', 2],
	['splash-catalyst', 25_000],
	['sunrod', 5000],
	['tanglefoot-bag', 5000],
	['thunderstone', 5000],
	['toothpaste', 500],
	['torch-basic', 100],
	['torch-frigidflame', 20_000],
	['torch-repel-beast', 20_000],
	['torch-sentry', 50_000],
	['tindertwig', 5000],
] as const;

// Clause witnesses from the individual descriptions (pp. 83–89), indexed by item.
// The price inventory above is independent of these description rows. Inherited clauses are
// checked separately so every oil, candle, and torch variant retains the parent rule.
const alchemyClauses = [
	[
		'acid-basic',
		83,
		'Ácido',
		'atingido|d6 de dano|Em Chamas (Cd4)',
		'hit|d6 damage|Burning (Cd4)',
	],
	[
		'acid-defoliator',
		83,
		'Ácido',
		'atingido|d6 de dano|madeira ou plantas|Em Chamas (Cd6)|Alvo for um ponto|plantas naturais|distância Imediata|morrem de imediato',
		'hit|d6 damage|wood or plants|Burning (Cd6)|Target is a point|natural plants|Close to it|immediately die',
	],
	[
		'acid-green-slime',
		83,
		'Ácido',
		'Contém um lodo verde|Primordial (Lodo) Médio|2 DV (9 PV)|0 pés (Aderência)|linha de frente|Moral 12|1 encontrado|enxerga mesmo sob a condição Cego|Armadura 0|Imune a ácido e veneno|Fraco a frio e fogo|Cego, Fadiga, Caído e Enjoado|espaço ocupado|1 polegada sem se espremer|Consumir (Fortitude)|Seres em seu espaço|Em Chamas (2d8)|Se morrerem assim|viram outro lodo verde|luz solar|efeitos que encerram Enjoado|efeitos que matam bactérias',
		'Contains a green slime|Medium Primordial (Slime)|2 HD (9 HP)|0 feet (Cling)|Frontline|Morale 12|1 appearing|Blindsight|Armor 0|Immune to Acid and Poison|Weak to Cold and Fire|Blinded, Fatigue, Prone, and Sickened|occupied spaces|1 inch without squeezing|Consume (Endure)|Beings in its space|Burning (2d8)|If they die this way|become green slimes|Sunlight|ends Sickened|kills bacteria',
	],
	[
		'acid-oxidizing',
		83,
		'Ácido',
		'atingido|d6 de dano|for de metal|Em Chamas (Cd6)',
		'hit|d6 damage|made of metal|Burning (Cd6)',
	],
	[
		'adhesive',
		83,
		'Preparado',
		'Objeto de até 10 libras|sem estar equipado ou preso a uma Estrutura|prende esse Objeto|pelo menos 10 libras',
		'Object weighing 10 pounds or less|neither Equipped nor fastened to a Structure|bonds the Object|at least 10 pounds',
	],
	[
		'alchemists-fire',
		83,
		'Explosivo',
		'acende ao entrar em contato com oxigênio|Alvo atingido|d6 de dano|Em Chamas (Cd4)',
		'ignites when exposed to oxygen|hit Target|d6 damage|Burning (Cd4)',
	],
	[
		'alkahest',
		83,
		'Preparado',
		'sobre ou dentro de um Item alquímico|Em 1 minuto|materiais brutos',
		'on or within an Alchemical Item|after 1 Minute|raw materials',
	],
	[
		'antitoxin',
		83,
		'Preparado',
		'consumo|encerra a condição Enjoado',
		'consumer|Removes the Sickened Status',
	],
	[
		'candle-basic',
		83,
		'Tocha',
		'Luz a distância Imediata|1 hora',
		'light out to Close|1 Hour',
	],
	[
		'candle-calming',
		83,
		'Tocha',
		'aroma fresco|Seres na Luz|Vantagem em testes de resistência|Em Fúria ou Amedrontado',
		'fresh, crisp odor|Those in its Light|Favor on Saves|Berserk or Frightened',
	],
	[
		'candle-insectbane',
		84,
		'Tocha',
		'Insetos|como se estivessem Amedrontados|enquanto estiverem na Luz',
		'Insects|act as Frightened|while within the light',
	],
	[
		'candle-restful',
		84,
		'Tocha',
		'aroma acolhedor|distância Próxima|Uma vez por Jornada|fizer uma Pausa nessa área|Vantagem|próximo teste de resistência de Vontade nessa Jornada',
		'cozy odor|within Near|Once per Shift|takes a Breather in this area|Favor|next Will Save that Shift',
	],
	[
		'clearbreath',
		84,
		'Poção',
		'inalar|Vantagem em testes de resistência|odores nocivos e gases|1 hora',
		'inhales|Favor on Saves|foul smells and gases|1 Hour',
	],
	[
		'darksight-powder',
		84,
		'Preparado',
		'Brilha|Visão no Escuro|distância Imediata|invisível à visão normal|além dessa distância|cerca de 10 palavras',
		'glows|Darksight|beyond Close|normal vision|beyond Close|roughly 10 words',
	],
	[
		'dwarfblind-stone',
		85,
		'Explosivo',
		'Alvo atingido|Visão no Escuro|Cego (Cd6)',
		'hit Target|Darksight|Blinded (Cd6)',
	],
	[
		'frigid-azote',
		85,
		'Explosivo',
		'Alvo atingido|d6 de dano|Velocidade cai à metade|fim do próximo Turno dele',
		'hit with this Item|d6 damage|Speed is halved|end of its next Turn',
	],
	[
		'gravebane',
		85,
		'Preparado',
		'fumaça até distância Próxima|1 minuto|vento forte|Mortos-Vivos na fumaça|Atordoados|ignorando imunidades',
		'smoke fills the area out to Near|1 Minute|strong wind|Undead|Dazed while in the smoke|ignoring Immunities',
	],
	[
		'holy-water',
		85,
		'Preparado',
		'Mortos-Vivos e Seres Infernais atingidos|d6 de dano|Em Chamas (Cd4)',
		'Undead and Hellspawn hit|d6 damage|Burning (Cd4)',
	],
	[
		'homunculus-soup',
		85,
		'Preparado',
		'sob o controle do alquimista|Ofício do alquimista em todos os testes|sangue do mesmo alquimista|mais antigo morre|Artificial Pequeno|1 DV (1 PV)|10 pés e Voo 40 pés|linha intermediária|Moral 3|1 encontrado|Visão no Escuro e Ecolocalização|Armadura 0|Imune a veneno, Enfeitiçado e Enjoado|Mordida (ataque corpo a corpo)|1 (d3)|uma vez por dia|exige Fortitude|Enjoado (Cd6 Rodadas, Inconsciente até sofrer dano)|Cuspir Ácido (ataque à distância, Próxima)|2 (d4) e Em Chamas (Cd4)',
		'under the Alchemist’s control|Craft Skill for any Checks|same Alchemist’s blood|oldest dies|Small Artificial|1 HD (1 HP)|10-foot Speed and 40-foot Fly|Midline|Morale 3|1 appearing|Darksight and Echolocation|Armor 0|immune to Poison, Charmed, and Sickened|Bite (Melee)|1 (d3)|1/Day|pass Endure|Sickened (Cd6 Rounds, Unconscious until it takes damage)|Spit Acid (Ranged, Near)|2 (d4) and Burning (Cd4)',
	],
	[
		'ice-skin',
		85,
		'Preparado',
		'Uma dose|Ser Médio ou menor|1 Jornada|protege-o de Frio Intenso',
		'One dose|Medium or smaller Being|for a Shift|protected against Bitter Cold',
	],
	[
		'insect-repellent',
		85,
		'Preparado',
		'Ser Médio ou menor|1 Jornada|insetos até distância Próxima|como se estivessem Amedrontados',
		'Medium or Smaller Being|for a Shift|insects Near it|act as Frightened',
	],
	[
		'instant-rope',
		85,
		'Preparado',
		'Ao derramar|corda de 50 pés|1 minuto|se desfaz em pó',
		"When poured|50' rope|1 Minute|crumbling to dust",
	],
	[
		'instant-wall',
		85,
		'Preparado',
		'10 pés de comprimento e altura|1 pé de espessura|orientação que escolher|20 PV|Armadura 2|vira pó após 1 minuto ou ao ser destruída',
		"10' in length and height|1' in width|orientation of the user's choice|20 HP|Armor: 2|crumbles to dust after 1 Minute or if it is destroyed",
	],
	[
		'levin-shell',
		85,
		'Explosivo',
		'faíscas ao contato com oxigênio|Alvo atingido|d6 de dano|demais Seres a distância Imediata sofrem metade|Ser que sofrer esse dano|Atordoado|fim do próprio próximo Turno',
		'sparks when exposed to oxygen|Target hit|d6 damage|any other Close Beings take half|Being that takes this damage|Dazed|end of its next Turn',
	],
	[
		'longbreath',
		85,
		'Poção',
		'1 hora após inalar|prender a respiração indefinidamente|enquanto não estiver Incapacitado',
		"1 Hour after inhaling|hold its breath indefinitely|while it's not Incapacitated",
	],
	[
		'oil-basic',
		85,
		'Óleo',
		'5 pés de lado|Alvo Médio ou menor|até 1 semana|lavado',
		"5' square area|Medium or smaller Target|1 week|washed off",
	],
	[
		'oil-anointing',
		85,
		'Óleo',
		'acenda o óleo|conta como Prateada|Seres Infernais, Licantropos e Mortos-Vivos|ignora Armadura e Imunidade|um dado de dano a mais',
		'then ignited|counts as Silvered|Hellspawn, Lycanthropes, and Undead|ignores Armor and Immunity|an extra damage die',
	],
	[
		'oil-bladefire',
		85,
		'Óleo',
		'acenda o óleo|emite Luz até distância Próxima|ataques deixam o Alvo Em Chamas (Cd4)',
		'then ignited|sheds Light out to Near|attacks with it cause the Target to be Burning (Cd4)',
	],
	[
		'oil-bloodletter',
		86,
		'Óleo',
		'acenda o óleo|acertar um Ser com metade dos PV ou menos|explodir com 1|sangra profusamente por uma Jornada|Vantagem em testes de Sobrevivência para rastreá-lo',
		'then ignited|attacks that hit Beings with half their HP or less|Explode on a 1|bleed profusely for the Shift|Favor on Survival Checks to track it',
	],
	[
		'oil-crones-ire',
		86,
		'Óleo',
		'acenda o óleo|explodir com 1|Alvo capaz de conjurar|mantendo a Concentração|algum dado explodir|perde a Concentração',
		'then ignited|Explode on a 1|Target can Cast|Target is Focusing|any of the dice do Explode|its Focus ends',
	],
	[
		'oil-ghostflame',
		86,
		'Óleo',
		'acenda o óleo|ataques podem acertar|Seres incorpóreos',
		'then ignited|attacks can hit|incorporeal Beings',
	],
	[
		'oil-wyrmwound',
		86,
		'Óleo',
		'acenda o óleo|Seres com escamas|dados de dano podem explodir|ignora 2 de Armadura',
		'then ignited|scaled Beings|damage against scaled Beings can Explode|ignores 2 Armor',
	],
	['perfume', 86, 'Preparado', 'spray|aroma agradável', 'fragrant|spray'],
	[
		'poison-basic',
		86,
		'Veneno',
		'ingerir ou for ferido|Arma coberta com ele|Enjoado (dano de Cd4)',
		'who consume it|injured with Weapons coated with it|Sickened (Cd4 damage)',
	],
	[
		'poison-deadly-nightshade',
		86,
		'Veneno',
		'ingerir ou for ferido|Arma coberta com ele|Enjoado (dano de Cd4)|maldição da Licantropia, remova-a',
		'who consume it|injured with Weapons coated with it|Sickened (Cd4 damage)|cursed with Lycanthropy, the curse is removed',
	],
	[
		'poison-truth-serum',
		86,
		'Veneno',
		'ingerir|Enjoado (Cd8, incapaz de mentir de propósito)',
		"who consume it|Sickened (Cd8, can't willingly lie)",
	],
	[
		'potion-anger-i',
		86,
		'Poção',
		'Quem a beber|Em Fúria|Rodadas igual à rolagem|Cd4',
		'consumer|Berserk|Rounds equal to the roll|Cd4',
	],
	[
		'potion-anger-ii',
		86,
		'Poção',
		'Quem a beber|Em Fúria|Rodadas igual à rolagem|Cd6',
		'consumer|Berserk|Rounds equal to the roll|Cd6',
	],
	[
		'potion-anger-iii',
		86,
		'Poção',
		'Quem a beber|Em Fúria|Rodadas igual à rolagem|Cd8',
		'consumer|Berserk|Rounds equal to the roll|Cd8',
	],
	[
		'potion-clairaudience',
		86,
		'Poção',
		'1 hora|ouça o que Seres à sua escolha|distância Distante ouvem|Pedra densa e metal obstruem',
		'1 Hour|hear what other Beings of their choice|within Far hear|obstructed by dense stone and metal',
	],
	[
		'potion-clairvoyance',
		86,
		'Poção',
		'1 hora|veja o que outro Ser à sua escolha|distância Distante vê|Pedra densa e metal obstruem',
		'1 Hour|see what another Being of their choice|within Far can see|obstructed by dense stone and metal',
	],
	['potion-control-beast', 86, 'Poção', 'Tipo: Fera', 'Eligible type: Beast'],
	[
		'potion-control-person',
		86,
		'Poção',
		'Anões, Elfos, Humanos e Goblins',
		'Dwarves, Elves, Humans, Goblins',
	],
	[
		'potion-control-monster',
		86,
		'Poção',
		'Dragões, Plantas, Gigantes e Mortos-Vivos',
		'Dragon, Plant, Giant, Undead',
	],
	[
		'potion-esp',
		87,
		'Poção',
		'1 hora|Telepatia até distância Distante|enxergar qualquer Ser capaz de pensar|exige Concentração|obstruído por pedra densa e metal|se você a abandonar|pelo menos 5 de dano de uma vez|manter Concentração em outro efeito',
		'1 Hour|Telepathy (Far)|see any Being capable of thought|requires Focus|obstructed by dense stone and metal|if you drop it|at least 5 damage from one instance|Focus on another effect',
	],
	[
		'potion-diminution',
		87,
		'Poção',
		'1 hora|se torna Pequeno|dados de dano diminuem uma categoria|mínimo d4',
		'1 Hour|becomes Small|damage dice are reduced by one size|minimum d4',
	],
	[
		'potion-flying',
		87,
		'Poção',
		'1 hora|Velocidade de Voo de 120 pés',
		"1 Hour|120' Fly Speed",
	],
	[
		'potion-freedom',
		87,
		'Poção',
		'1 hora|Imunidade a Contido e Paralisado',
		'1 Hour|Immune to the Restrained and Paralyzed Statuses',
	],
	[
		'potion-gaseous-form',
		87,
		'Poção',
		'1 hora|nuvem de gás|derruba de imediato tudo o que tem equipado|impossibilitado de equipar|infiltrando-se em espaços minúsculos|impossibilitado de atacar ou conjurar|imune a todo dano de ataques que não sejam feitos com Relíquias',
		"1 Hour|cloud of gas|immediately drop anything they have equipped|can't equip anything|seeping into tiny spaces|can't Attack or Cast|Immune to all damage from attacks that aren't made by Relics",
	],
	[
		'potion-giant-strength',
		87,
		'Poção',
		'1 hora|um dado de dano adicional|rochedos como armas brancas com a propriedade Arremessável (3d6 de dano)|até uma dessas poções por vez',
		'1 Hour|extra die of damage|boulders as Melee Weapons|Thrown Property (3d6 damage)|no more than one of these potions at a time',
	],
	[
		'potion-growth',
		87,
		'Poção',
		'1 hora|Tamanho aumenta uma categoria|um dado de dano adicional|até uma dessas poções por vez',
		'1 Hour|size increases by one|extra die of damage|no more than one of these potions at a time',
	],
	[
		'potion-healing-i',
		87,
		'Poção',
		'Recupere d6 + 1 PV ao beber',
		'consumer regains d6 + 1 HP',
	],
	[
		'potion-healing-ii',
		87,
		'Poção',
		'Recupere 2d6 + 2 PV ao beber',
		'consumer regains 2d6 + 2 HP',
	],
	[
		'potion-healing-iii',
		87,
		'Poção',
		'Recupere 3d6 + 3 PV ao beber',
		'consumer regains 3d6 + 3 HP',
	],
	[
		'potion-invisibility',
		87,
		'Poção',
		'tudo o que estiver vestindo ou carregando|Invisíveis por 1 hora|tentar ferir outro Ser',
		'everything they are wearing and carrying|Invisible|1 Hour|attempt to harm another Being',
	],
	[
		'potion-invulnerability-i',
		87,
		'Poção',
		'1 minuto|+1 de Armadura e em testes de resistência|outra Poção de Invulnerabilidade por 1 dia',
		'1 Minute|+1 to Armor and Saves|another Invulnerability Potion for 1 Day',
	],
	[
		'potion-invulnerability-ii',
		87,
		'Poção',
		'1 minuto|+2 de Armadura e em testes de resistência|outra Poção de Invulnerabilidade por 1 dia',
		'1 Minute|+2 to Armor and Saves|another Invulnerability Potion for 1 Day',
	],
	[
		'potion-invulnerability-iii',
		87,
		'Poção',
		'1 minuto|+3 de Armadura e em testes de resistência|outra Poção de Invulnerabilidade por 1 dia',
		'1 Minute|+3 to Armor and Saves|another Invulnerability Potion for 1 Day',
	],
	[
		'potion-levitation',
		87,
		'Poção',
		'1 hora|verticalmente no ar como em Voo|ganhar impulso para mover-se na horizontal',
		'1 Hour|vertically up and down in the air as if by Fly|gain momentum to Move horizontally',
	],
	[
		'potion-mana-i',
		87,
		'Poção',
		'd6 + 1 Mana ao beber|recupere Mana com um Descanso antes',
		'd6 + 1 Mana|must regain Mana from a Rest before',
	],
	[
		'potion-mana-ii',
		87,
		'Poção',
		'2d6 + 2 Mana ao beber|recupere Mana com um Descanso antes',
		'2d6 + 2 Mana|must regain Mana from a Rest before',
	],
	[
		'potion-mana-iii',
		87,
		'Poção',
		'3d6 + 3 Mana ao beber|recupere Mana com um Descanso antes',
		'3d6 + 3 Mana|must regain Mana from a Rest before',
	],
	[
		'potion-polymorph',
		88,
		'Poção',
		'1 hora|conforme Metamorfose|Velocidade, passivos, sentidos, Armadura, imunidades, fraquezas, Ações e habilidades da Fera|Mantenha seus PV e, quando possível, suas Ações e habilidades|não souber que está bebendo a poção ou se não escolher uma forma|d66',
		'1 Hour|as with Polymorph|Speed, Passives, Senses, Armor, immunities, weaknesses, Actions, and Abilities|Keep the consumer’s HP and, if possible, their Actions and Abilities|do not know they are drinking the potion or do not choose a form|d66',
	],
	[
		'potion-regeneration-i',
		88,
		'Poção',
		'consumir a poção|PV em quantidade igual à rolagem|Cd4',
		'consumer|HP equal to the roll|Cd4',
	],
	[
		'potion-regeneration-ii',
		88,
		'Poção',
		'consumir a poção|PV em quantidade igual à rolagem|Cd6',
		'consumer|HP equal to the roll|Cd6',
	],
	[
		'potion-regeneration-iii',
		88,
		'Poção',
		'consumir a poção|PV em quantidade igual à rolagem|Cd8',
		'consumer|HP equal to the roll|Cd8',
	],
	[
		'potion-cold-resistance',
		88,
		'Poção',
		'1 hora|protegido contra o Frio Extremo|testes de resistência contra ataques e magia de frio recebem +2|reduz dano de frio recebido em 1 por dado',
		"1 Hour|aren't harmed by Blistering Cold|+2 bonus to Saves against Cold-based attacks and magic|reduce any Cold damage they take by 1 per die",
	],
	[
		'potion-fire-resistance',
		88,
		'Poção',
		'1 hora|protegido contra o Calor Sufocante|testes de resistência contra ataques e magia de fogo recebem +2|reduz dano de fogo recebido em 1 por dado',
		"1 Hour|aren't harmed by Sweltering Heat|+2 bonus to Saves against Fire-based attacks and magic|reduce any Fire damage they take by 1 per die",
	],
	[
		'potion-shock-resistance',
		88,
		'Poção',
		'1 hora|testes de resistência contra Atordoado, Paralisado, ataques e magia de choque recebem +2|Reduza dano de choque recebido em 1 por dado',
		'1 Hour|+2 bonus to Saves against being Dazed, Paralyzed, and Shock-based attacks and magic|reduce any Shock damage they take by 1 per die',
	],
	[
		'potion-speed-i',
		88,
		'Poção',
		'1 hora|Velocidade aumenta em 5 pés',
		'1 Hour|Speed increases by 5 feet',
	],
	[
		'potion-speed-ii',
		88,
		'Poção',
		'1 hora|Velocidade aumenta em 10 pés',
		'1 Hour|Speed increases by 10 feet',
	],
	[
		'potion-speed-iii',
		88,
		'Poção',
		'1 hora|Velocidade aumenta em 15 pés',
		'1 Hour|Speed increases by 15 feet',
	],
	[
		'shriek-paste',
		88,
		'Preparado',
		'5 pés de lado|Ser Médio ou menor|até 1 semana|receber Luz até distância Próxima|cristaliza rapidamente|audível até 300 pés por 1 minuto|Se a luz sair do alcance|fim do Turno|pasta fica inerte',
		"5' square area|Medium or smaller Being|1 week|light is shed Near|rapidly crystallizes|audible within 300' for 1 Minute|light moves out of range|end of the Turn|paste is inert",
	],
	[
		'smelling-salts',
		88,
		'Preparado',
		'sob o nariz de um Ser|Inconsciente por sono|acorda de imediato',
		"under a Being's nose|Unconscious from sleep|immediately wakes up",
	],
	[
		'smoke-stick',
		88,
		'Preparado',
		'Cd6|fumaça opaca de 10 pés de largura|visível a até 1 milha ao ar livre|arremessado em ambiente fechado|esfera de até 60 pés',
		"Cd6|10' wide column of thick smoke|visible out to one mile outdoors|thrown indoors|up to a 60' sphere",
	],
	[
		'soap',
		88,
		'Preparado',
		'Barra perfumada de gordura e óleo para banho',
		'Fragrant bar of fat and oil, used for bathing',
	],
	[
		'splash-catalyst',
		89,
		'Explosivo',
		'outro Item alquímico usado em ataques|um único Ser|um ponto no mesmo alcance|Se passar no teste|todos os Seres a distância Imediata do ponto|como se tivessem sido atingidos',
		'another alchemical item used to make attacks|a single Being|a point within the same range|If you Pass|all Beings Close to the point|as if they had been hit',
	],
	[
		'sunrod',
		89,
		'Tocha',
		'golpear a haste|Luz até distância Próxima por uma Jornada|distância Imediata conta como luz solar',
		'when struck|Light out to Near for a Shift|within Close is Sunlight',
	],
	[
		'tanglefoot-bag',
		89,
		'Explosivo',
		'estoura com o impacto|Alvo atingido|Contido (Cd4 Rodadas)|Sem efeito debaixo d’água',
		'bursts on impact|Target who is hit|Restrained (Cd4 Rounds)|no effect underwater',
	],
	[
		'thunderstone',
		89,
		'Explosivo',
		'contra um Ser ou um ponto|estrondo ensurdecedor|distância Próxima do Alvo não consegue ouvir|fim do próprio próximo Turno',
		"ear-shattering bang|thrown at a Being or a point|Near the Target can't hear|end of its next Turn",
	],
	[
		'toothpaste',
		84,
		null,
		'5 pratas por unidade|regras gerais dos Itens alquímicos',
		'5 silver per unit|General Alchemical Item rules apply',
	],
	[
		'torch-basic',
		83,
		'Tocha',
		'Luz a distância Próxima por 1 hora',
		'light out to Near for 1 Hour',
	],
	[
		'torch-frigidflame',
		89,
		'Tocha',
		'Enquanto queimar|luz lunar|fonte de gelo em lugar de fogo',
		'While burning|Moonlight|source of ice rather than fire',
	],
	[
		'torch-repel-beast',
		89,
		'Tocha',
		'Enquanto queimar|Feras na Luz|Amedrontadas até sofrerem dano|não pode ficar Amedrontada desse modo por 1 dia',
		"While burning|Beasts in the Light|Frightened until they take damage|can't be Frightened this way for 1 Day",
	],
	[
		'torch-sentry',
		89,
		'Tocha',
		'Enquanto queimar|efeitos que causam Invisibilidade|suspensos dentro de sua Luz',
		'While burning|effects that cause Invisibility|suspended while in its Light',
	],
	[
		'tindertwig',
		89,
		'Tocha',
		'riscado em uma superfície áspera|Luz até distância Próxima|Não se consome com o tempo|reutilizado com a frequência e por quanto tempo desejar',
		'struck against a rough surface|casts light out to Near|do not burn out over time|reused as often and for as long as the user desires',
	],
] as const;

const bySpell = new Map(spells.map((entry) => [entry.id, entry]));
const byAlchemy = new Map(alchemyItems.map((entry) => [entry.id, entry]));
const hasPlaceholder = /\bTODO\b|\bTBD\b|[Pp]laceholder|[Ll]orem ipsum/;

it.each(alchemyRows)('compra %s somente com saldo suficiente', (id, price) => {
	const state = { ...buyer, purchases: [{ id, quantity: 1 }] };
	const result = deriveCharacter(state);
	expect(result.gear.balance).toBe(30000 - price);
	if (price > 30000)
		expect(() => serializeSheet(state)).toThrow('pendências');
	else {
		expect(result.issues).toEqual([]);
		expect(
			JSON.parse(serializeSheet(state)).inventario.itens,
		).toContainEqual(
			expect.objectContaining({
				id,
				pagoCobre: price,
				uso: expect.any(String),
			}),
		);
	}
});

describe('inventário independente de feitiços da Alpha 4', () => {
	it('coincide com os 59 feitiços do índice e das descrições', () => {
		expect(spells.map(({ id }) => id).sort()).toEqual(
			spellRows.map(({ id }) => id).sort(),
		);
		expect(
			spells
				.filter(({ critical }) => critical)
				.map(({ id }) => id)
				.sort(),
		).toEqual([...spellCritical].sort());
		expect(
			spells
				.filter(({ upcast }) => upcast)
				.map(({ id }) => id)
				.sort(),
		).toEqual([...spellUpcast].sort());
		expect(
			spells
				.filter(({ createsObject }) => createsObject)
				.map(({ id }) => id)
				.sort(),
		).toEqual(objectCreation);
	});

	it.each(spellRows)(
		'registra $id na página $page com efeito e base de dano',
		({ id, page }) => {
			const entry = bySpell.get(id);
			expect(entry).toMatchObject({
				page,
				damageBase: spellDamage.get(id) ?? null,
			});
			const printedDamage = spellDamage.get(id);
			const englishDamage = {
				Ácido: 'Acid',
				Choque: 'Shock',
				Contusão: 'Blunt',
				Fogo: 'Fire',
				Frio: 'Cold',
				Veneno: 'Poison',
			};
			expect(englishSpells[id].damageBase).toBe(
				printedDamage ? englishDamage[printedDamage] : null,
			);
			expect(entry?.description.trim().length).toBeGreaterThan(15);
			expect(entry?.duration).toBeTruthy();
			expect(entry?.description).not.toMatch(hasPlaceholder);
			expect(entry?.description).not.toMatch(
				/Damage Base|Caster|Target|Spell|Round|upcast/i,
			);
		},
	);

	it.each([
		['adhere', ['Vulnerável', 'Contido', 'Força ou DV', 'inferior']],
		['amplify', ['dez vezes', 'surpreender', 'Vantagem']],
		['animate', ['1 Espaço', '30 pés', '1 Mana por Item']],
		['apoplex', ['Em Fúria']],
		['aqua', ['água doce', 'água criada permanece', '5 pés']],
		['babble', ['manutenção da Concentração', 'fica mudo']],
		[
			'beast',
			[
				'metade do seu nível',
				'mínimo de 1',
				'1 Mana',
				'por conta própria',
			],
		],
		['bless', ['Prateados', '+d4', 'permanentemente']],
		['blink', ['abrir mão do Movimento', 'espaço vazio e visível']],
		['burn', ['Cd4', 'apagado', 'dispensa Concentração']],
		[
			'charm',
			['Enfeitiçado', 'sofrer dano', 'conjurar este feitiço novamente'],
		],
		['color', ['Cegos', 'Objetos']],
		['confuse', ['Confuso']],
		['control', ['igual ou superior', 'dano a si mesmo']],
		['cure', ['Se o Alvo estiver Cego ou Enjoado', 'imune']],
		['disintegrate', ['até 1 Espaço', '0 PV', 'cinzas']],
		['dispel', ['efeito mágico', 'Alvo involuntário']],
		['enchant', ['equipado pelo Alvo', 'Relíquia']],
		['enflesh', ['madeira', 'ossos', 'maldição']],
		['erupt', ['5 pés', 'primeira vez', 'terminar seu Turno']],
		['exalt', ['cada dado', 'Vontade', 'dobrado']],
		['fade', ['Invisível', 'usar uma Ação']],
		['fear', ['outro Alvo visível', 'novamente']],
		['fog', ['5 pés', 'Desvantagem', 'dentro dela']],
		[
			'forge',
			['até 1 Espaço', 'até 1 ouro', 'sem gastar Ação', 'desequipe'],
		],
		['freeze', ['10 pés', '1 DV (4 PV)', 'Fraqueza a fogo']],
		['frostburn', ['d4', '10 pés', 'Calor extremo']],
		['gas', ['5 pés', 'Enjoado (Vulnerável)', 'Ventos fortes']],
		['goop', ['5 pés', 'também para causar dano', 'Em Chamas (d6)']],
		['guide', ['dependam da visão', 'Vantagem']],
		['gust', ['caindo', 'Médio ou menor', '5 pés']],
		['hold', ['igual ou inferior', 'trancado', 'a cada tentativa']],
		['hymn', ['Em Fúria, Enfeitiçado, Confuso ou Amedrontado', 'imune']],
		['junk', ['5 pratas', '1 Espaço', 'voluntário', 'sem gastar Ação']],
		['kinesis', ['1 DV ou Espaço', 'Ser ou Objeto', 'aos dois']],
		['knock', ['300 pés', 'secretas e mágicas', 'souber']],
		['leech', ['cura você', 'conjurações posteriores']],
		['levitate', ['1 pé', 'solo sólido', '2 Espaços']],
		[
			'life',
			[
				'após o fim do seu último Turno',
				'1 PV e +1 Fadiga',
				'partes perdidas',
			],
		],
		['light', ['Luz', 'ponto luminoso']],
		['mend', ['5 pratas', 'd8 PV', '1 Espaço', 'Artificiais']],
		[
			'mirage',
			[
				'Objeto ou efeito ilusório',
				'intangível',
				'incapaz de causar dano',
			],
		],
		['moon', ['Luz Lunar', 'Metamorfos', 'Em Chamas (d6)']],
		['morph', ['mesmo Tamanho e Tipo', 'membros e apêndices']],
		['mute', ['Nenhum som', 'novamente']],
		['polymorph', ['igual ou inferior', 'involuntários', 'próprios PV']],
		['portal', ['5 pés', 'mesmo tamanho', '1 Mana', 'involuntário']],
		['raise', ['soma de DV', 'imunidade a veneno', 'Prateadas']],
		['rust', ['cada Item', 'Com 1', '1 pé de profundidade']],
		['shade', ['Imediata', 'apaga luzes comuns']],
		['shrink', ['Tamanho', 'dados de dano', 'uma categoria']],
		['sleep', ['1 + seu nível', 'Inconscientes', 'sofrer dano']],
		['speak', ['compreender você', 'nunca mais']],
		['sprout', ['Terreno Difícil', 'Imediata', '5 pés']],
		['tempo', ['aumente ou reduza', '5 pés']],
		['terraform', ['terra ou pedra', 'Estrutura', 'sustente um Objeto']],
		['truth', ['incapaz de mentir']],
		['ward', ['+1 de Armadura']],
		['zap', ['Atordoado', 'choques']],
	] as const)(
		'preserva condições e parâmetros centrais de %s',
		(id, clauses) => {
			const text = bySpell
				.get(id)
				?.description.toLocaleLowerCase('pt-BR');
			for (const clause of clauses)
				expect(text).toContain(clause.toLocaleLowerCase('pt-BR'));
		},
	);

	// Pares de cláusulas transcritas das descrições individuais, na ordem das pp. 92–98.
	const effects = [
		[
			'adhere',
			[
				[
					/limo.*alvo.*espaços imediatos.*terreno difícil/i,
					/slime.*target.*surrounding close spaces.*difficult terrain/i,
				],
				[
					/vulnerável para fins de encerrar a condição contido/i,
					/vulnerable for the purpose of ending the restrained status/i,
				],
				[
					/fixa objetos.*em contato.*primeira coisa que tocarem durante a duração/i,
					/secures objects.*in contact with.*next thing it contacts in the duration/i,
				],
				[
					/força ou dv igual ou inferior ao seu nível.*incapaz de movê/i,
					/might or hd equal to or lower than your level.*can't move/i,
				],
			],
		],
		[
			'amplify',
			[
				[
					/todo som.*alvo.*dez vezes/i,
					/any sound from the target.*tenfold/i,
				],
				[
					/durante a duração.*impedidos de surpreender/i,
					/during this time.*can't surprise/i,
				],
				[
					/testes para encontrá-los pelo som.*vantagem/i,
					/all checks to find them.*sounds they make.*favored/i,
				],
			],
		],
		[
			'animate',
			[
				[
					/até 1 espaço.*área da forma de entrega ou carregados pelo alvo/i,
					/up to 1 slot.*in the delivery or.*carried by the target/i,
				],
				[
					/durante a duração.*voo de 30 pés.*armadura e os pv/i,
					/for the duration.*speed of 30'.*fly.*object armor & hp/i,
				],
				[
					/usa sua perícia de conjuração para os testes/i,
					/uses your cast skill for checks/i,
				],
				[
					/seguem ordens.*ao manter concentração.*1 mana por item.*uma ação/i,
					/obey your commands.*focus.*item to take an action.*1 mana.*each item/i,
				],
			],
		],
		[
			'apoplex',
			[
				[
					/o alvo fica em fúria durante a duração/i,
					/the target is berserk for the duration/i,
				],
			],
		],
		[
			'aqua',
			[
				[
					/crie ou destrua água doce.*encha o espaço de água ou esvazie/i,
					/create and destroy fresh water.*emptied or filled with water/i,
				],
				[
					/teste de conjuração se um ser ocupar a área/i,
					/area is occupied by a being.*requires a cast check/i,
				],
				[
					/decida se a água criada permanece ou seca quando a duração acabar/i,
					/choose if this water remains or dries up after the duration/i,
				],
				[
					/empurre 5 pés um item de até 1 espaço ou um ser de até 1 nível ou dv/i,
					/push an item occupying up to 1 slot or a being of level or hd 1 or lower by 5 feet/i,
				],
			],
		],
		[
			'babble',
			[
				[
					/ao passar no teste.*cada manutenção da concentração durante a duração/i,
					/when the check passes.*each time you focus on the cast for the duration/i,
				],
				[
					/repetir em voz alta e de modo coerente tudo o que ordenar mentalmente/i,
					/loudly and coherently repeat everything you mentally command/i,
				],
				[/fora disso, ele fica mudo/i, /otherwise mute/i],
			],
		],
		[
			'beast',
			[
				[
					/feras que caibam na área ou no espaço aberto mais perto do alvo/i,
					/beasts that can fit in the area or nearest open space to the target/i,
				],
				[
					/soma de dv.*no máximo, metade do seu nível, com mínimo de 1/i,
					/cumulative hd no higher than half your level \(minimum 1\)/i,
				],
				[
					/1 mana a cada turno em que mantiver a concentração depois de conjurar/i,
					/1 mana each turn you focus.*after the casting/i,
				],
				[
					/agirem por conta própria ou dê ordens ao manter a concentração.*perícia de conjuração para todos os testes/i,
					/act independently.*command them when you focus.*cast skill for any check/i,
				],
			],
		],
		[
			'bless',
			[
				[
					/durante a duração.*objetos.*prateados/i,
					/for the duration.*targeted objects count as silvered/i,
				],
				[
					/seres afetados à sua escolha recebem \+d4 em testes de resistência/i,
					/targeted beings of your choice have a d4 bonus to saves/i,
				],
				[
					/água livre.*se torna água benta permanentemente/i,
					/freestanding water.*permanently becomes holy water/i,
				],
				[
					/infernais, licantropos e mortos-vivos.*água benta causa d6 de dano.*em chamas \(cd4\).*mortos-vivos e seres infernais/i,
					/hellspawn, lycanthropes, and undead.*holy water deals d6 damage.*undead and hellspawn.*burning \(cd4\)/i,
				],
			],
		],
		[
			'blink',
			[
				[
					/abrir mão do movimento.*espaço vazio e visível a distância próxima/i,
					/skip their move.*empty space they can see within near/i,
				],
				[
					/passar por espaços ocupados por outros seres.*demais espaços.*movimento normal/i,
					/pass through spaces occupied by other beings.*rest of the path.*normal move/i,
				],
				[
					/precisa poder se mover e ainda não ter usado seu movimento no turno.*não gasta velocidade/i,
					/must be able to move and must not have used their move this turn.*does not spend speed/i,
				],
			],
		],
		[
			'burn',
			[
				[
					/se o alvo não for imune a fogo.*em chamas \(cd4 ou até que o fogo seja apagado\).*dispensa concentração/i,
					/isn't immune to fire.*burning \(cd4, or until it is doused\).*does not require focus/i,
				],
			],
		],
		[
			'charm',
			[
				[
					/enfeitiçado durante a duração.*acaba antes se ele sofrer dano ou se você conjurar este feitiço novamente/i,
					/charmed for the duration, ending early if it takes damage or if you cast this spell again/i,
				],
			],
		],
		[
			'color',
			[
				[
					/durante a duração.*seres afetados ficam cegos.*objetos afetados mudam de cor/i,
					/for the duration.*targeted beings are blinded and objects are changed in color/i,
				],
			],
		],
		[
			'confuse',
			[
				[
					/alvo fica confuso durante a duração/i,
					/target is confused for the duration/i,
				],
			],
		],
		[
			'control',
			[
				[
					/objetos.*maneira simples.*alavanca.*tombar um copo.*não é capaz de erguer/i,
					/objects.*small ways.*flipping a lever.*tipping a glass.*can't lift/i,
				],
				[
					/seres afetados ficam enfeitiçados e obedecem.*durante a duração/i,
					/beings become charmed and obey.*for the duration/i,
				],
				[
					/nível ou dv igual ou superior ao seu nível.*falha automaticamente/i,
					/automatically fails if the target's level or hd are equal to or higher than your level/i,
				],
				[
					/acaba automaticamente se.*dano a si mesmo/i,
					/automatically ends if.*cause harm to itself/i,
				],
			],
		],
		[
			'cure',
			[
				[
					/se o alvo estiver cego ou enjoado, encerre.*nesse caso.*imune a ambas durante a duração/i,
					/if the target is blinded or sickened, the status ends and they are immune to these statuses for the duration/i,
				],
			],
		],
		[
			'disintegrate',
			[
				[
					/destrua um alvo de até 1 espaço.*mundano.*diferente de metal/i,
					/nonmagical, non-metal target of 1 or fewer slots is destroyed/i,
				],
				[
					/destruído ou reduzido a 0 pv por este feitiço vira cinzas/i,
					/reduced to 0 hp or destroyed by this spell is reduced to ash/i,
				],
			],
		],
		[
			'dispel',
			[
				[
					/suspenda um efeito mágico durante a duração.*alvo involuntário/i,
					/suspend a magic effect for the duration, treating it as an unwilling target/i,
				],
			],
		],
		[
			'enchant',
			[
				[
					/durante a duração.*um item afetado ou equipado pelo alvo conta como relíquia/i,
					/item that is a target or equipped by the target is considered a relic for the duration/i,
				],
			],
		],
		[
			'enflesh',
			[
				[
					/tecido, pedra, metal ou madeira que não sejam relíquia.*pelos, tecidos orgânicos e ossos durante a duração/i,
					/non-relic fabric, stone, metal, or wood.*hair, tissue, and bone for the duration/i,
				],
				[
					/como alternativa.*virado pedra por maldição ou magia, encerre/i,
					/alternatively.*turned to stone through a curse or magic, the effect ends/i,
				],
			],
		],
		[
			'erupt',
			[
				[
					/magma.*superfície mais próxima do alvo.*mínimo.*5 pés.*durante a duração/i,
					/magma.*nearest surface to the target.*for the duration.*minimum 5' square/i,
				],
				[
					/terreno difícil.*d6 de dano na primeira vez que um ser entrar na área em um turno.*terminar seu turno na área/i,
					/difficult terrain.*d6 the first time a being enters the area on a turn.*ends its turn in the area/i,
				],
			],
		],
		[
			'exalt',
			[
				[
					/\+1 em cada dado de dano.*testes de resistência de vontade contra amedrontado/i,
					/\+1 bonus to each damage die.*will saves against frightened/i,
				],
				[
					/bônus é dobrado se a criatura atacada ou que exigir o teste de resistência for um ser infernal ou morto-vivo/i,
					/bonus is doubled if a hellspawn or undead is the attack's target or the one forcing the save/i,
				],
			],
		],
		[
			'fade',
			[
				[
					/invisível durante a duração.*usar uma ação.*acaba antes/i,
					/invisible for the duration, ending early if they use an action/i,
				],
			],
		],
		[
			'fear',
			[
				[
					/amedrontado de outro alvo visível à sua escolha durante a duração.*acaba antes se você conjurar este feitiço novamente/i,
					/frightened of another visible target you choose for the duration, ending early if you cast this spell again/i,
				],
			],
		],
		[
			'fog',
			[
				[
					/nuvem.*obscurece uma área do tamanho da forma de entrega.*mínimo.*cubo de 5 pés/i,
					/cloud.*obscures an area equal to the size of the delivery.*minimum 5' cube/i,
				],
				[
					/desvantagem.*enxergar um alvo dentro da nuvem.*testes que dependem da visão feitos por seres dentro dela/i,
					/hinders checks relying on sight of a target within the fog and checks made by beings within the fog relying on sight/i,
				],
			],
		],
		[
			'forge',
			[
				[
					/item sólido de até 1 espaço e até 1 ouro.*cobre, ferro, vidro, pedra ou madeira/i,
					/item of 1 slot or less worth no more than 1g.*solid item made of either copper, iron, glass, stone, or wood/i,
				],
				[
					/espaço desocupado perto do alvo, vestido pelo alvo.*um item por cubo de 5 pés/i,
					/unoccupied space near the target, worn by the target, or one item per 5' cube/i,
				],
				[
					/recipiente de ferro vazio, sem a bebida/i,
					/iron flagon, but not a flagon of ale/i,
				],
				[
					/conjurar em si.*equipar o item ao criá-lo sem gastar ação.*não desequipe outro item/i,
					/target yourself.*equip the item when it is created \(no action\).*can't cause an equipped item to become unequipped/i,
				],
				[
					/pode ser usado durante a duração e desaparece ao fim dela/i,
					/usable for the duration, then disappears/i,
				],
			],
		],
		[
			'freeze',
			[
				[
					/toda a água livre na área.*se o alvo for um ser, reduza seu velocidade em 10 pés/i,
					/any freestanding water in the area is frozen.*if the target is a being, its speed is reduced by 10'/i,
				],
				[
					/como alternativa.*objeto de gelo de formato à sua escolha que caiba na área/i,
					/alternatively.*object made of ice that can fit within the area.*shape of your choice/i,
				],
				[
					/se necessário.*1 dv \(4 pv\) e fraqueza a fogo.*dura pelo tempo do feitiço/i,
					/if needed.*hd: 1 \(4 hp\).*weak: fire.*any of these effects last for the duration/i,
				],
			],
		],
		[
			'frostburn',
			[
				[
					/se o alvo não for imune a frio.*em chamas \(d4, velocidade reduzido em 10 pés\) durante a duração.*calor extremo encerra/i,
					/isn't immune to cold.*burning \(d4, speed reduced by 10'\) for the duration, ending early in extreme heat/i,
				],
			],
		],
		[
			'gas',
			[
				[
					/nuvem de gás do tamanho da forma de entrega.*mínimo.*cubo de 5 pés/i,
					/cloud of gas in an area equal to the size of the delivery.*minimum 5' cube/i,
				],
				[
					/enjoado \(vulnerável\) enquanto permanecer nela.*ventos fortes dispersam/i,
					/sickened \(vulnerable\) while in the area.*dispersed by strong winds/i,
				],
			],
		],
		[
			'goop',
			[
				[
					/lodo ácido.*superfície mais próxima do alvo.*mínimo.*5 pés.*durante a duração.*terreno difícil.*se você conjurar também para causar dano.*na área ficam em chamas \(d6\)/i,
					/acidic sludge coats the nearest surface to the target.*minimum 5' square.*for the duration.*difficult terrain.*if also cast to deal damage.*those in the area are burning \(d6\)/i,
				],
			],
		],
		[
			'guide',
			[
				[
					/testes feitos contra o alvo e que dependam da visão recebem vantagem durante a duração/i,
					/checks that rely on sight made against the target have favor for the duration/i,
				],
			],
		],
		[
			'gust',
			[
				[
					/se o alvo estiver caindo e for de tamanho médio ou menor.*velocidade seguro durante a duração/i,
					/if cast on a falling target.*falling medium or smaller target to a safe speed for the duration/i,
				],
				[
					/empurre 5 pés um item de até 1 espaço ou um ser de até 1 nível ou dv/i,
					/push an item occupying up to 1 slot or a being of level or hd 1 or lower by 5 feet/i,
				],
			],
		],
		[
			'hold',
			[
				[
					/ser fica paralisado durante a duração se seu dv ou nível for igual ou inferior ao seu nível/i,
					/target is paralyzed for the duration if its hd or level is equal to or lower than your level/i,
				],
				[
					/objeto fica fixado.*porta, baú ou outro meio de impedir a entrada.*efetivamente trancado/i,
					/object.*becomes secured and effectively locked if it is a door, chest, or other means of preventing entry/i,
				],
				[
					/manter a concentração, passe num teste de conjuração a cada tentativa de manipular o objeto/i,
					/pass a cast check any time an attempt is made to manipulate the secured object to maintain the focus/i,
				],
			],
		],
		[
			'hymn',
			[
				[
					/se o alvo estiver em fúria, enfeitiçado, confuso ou amedrontado, encerre.*nesse caso.*imune a todas elas durante a duração/i,
					/if the target is berserk, charmed, confused, or frightened, the status ends and they are immune to these statuses for the duration/i,
				],
			],
		],
		[
			'junk',
			[
				[
					/item de até 5 pratas e até 1 espaço.*área da forma de entrega, na mão de um alvo voluntário ou no espaço aberto mais perto do alvo/i,
					/item worth 5s or less and of 1 slot or less.*area of the delivery, in a willing target's hand, or in the nearest open space to the target/i,
				],
				[
					/carece de detalhes finos e especificidade.*uma chave comum.*incapaz de produzir a chave exata/i,
					/lacks fine detail and specificity.*create a key but not the key for a jail cell/i,
				],
				[
					/dispensar o item sem gastar ação/i,
					/disappears when you cast this spell again, or dismiss it \(no action required\)/i,
				],
			],
		],
		[
			'kinesis',
			[
				[
					/arremesse um alvo solto de até 1 dv ou espaço.*ponto a distância próxima/i,
					/shoot an unsecured target of 1 or less hd or slots to a point within near/i,
				],
				[
					/um objeto está solto se não estiver equipado nem preso a uma estrutura/i,
					/an unsecured object is neither equipped nor fastened to a structure/i,
				],
				[
					/se o ponto for ocupado por um ser ou objeto.*dano do feitiço aos dois/i,
					/if the point is a being or object.*deals the spell's damage to both/i,
				],
			],
		],
		[
			'knock',
			[
				[
					/baús, portas e portões trancados, emperrados ou barrados que você consiga perceber/i,
					/opens barred, locked, or stuck chests, doors, and gates that you can sense/i,
				],
				[
					/batida audível até 300 pés.*fechaduras e portas secretas e mágicas se você souber de sua presença/i,
					/audible knock.*300'.*secret and magic locks and doors, but you must be aware/i,
				],
			],
		],
		[
			'leech',
			[
				[
					/enjoado durante a duração.*toda cura que o afetaria cura você em seu lugar/i,
					/sickened for the duration.*any healing that affects it instead heals you/i,
				],
				[
					/conjurações posteriores.*dano a esse alvo.*curam você em quantidade igual ao dano causado/i,
					/subsequent castings.*damage the sickened target.*heals you for the damage dealt/i,
				],
			],
		],
		[
			'levitate',
			[
				[
					/durante a duração.*flutua até 1 pé no ar se houver solo sólido abaixo.*como se caminhasse/i,
					/flutters up to 1' in the air if they have solid ground below them for the duration.*move in the air as if walking/i,
				],
				[
					/não se aplica a objetos fixados nem a itens de mais de 2 espaços/i,
					/secured object or an item that occupies more than 2 slots, it is unaffected/i,
				],
			],
		],
		[
			'life',
			[
				[
					/morto por dano após o fim do seu último turno.*1 pv e \+1 fadiga/i,
					/died from damage after the end of your last turn.*1 hp and \+1 fatigue/i,
				],
				[
					/não regenera partes perdidas.*se você mantiver concentração.*reanimação ocorre no início do seu turno/i,
					/does not regenerate missing parts.*at the start of your turn if you are focusing/i,
				],
			],
		],
		[
			'light',
			[
				[
					/alvo emite luz até a distância próxima durante a duração.*ponto luminoso flutuante que segue o alvo/i,
					/target sheds light out to near for the duration.*floating mote of light that follows the target/i,
				],
			],
		],
		[
			'mend',
			[
				[
					/objetos afetados na área que não sejam relíquias.*reparados nos seus turnos durante a duração/i,
					/targeted non-relic objects in the area are repaired on your turns for the duration/i,
				],
				[
					/5 pratas por d8 pv ou 1 espaço de itens reparados/i,
					/5s of material per d8 hp or 1 slot of items repaired/i,
				],
				[
					/remontar um item quebrado se suas partes forem mantidas juntas durante a conjuração/i,
					/reassemble a broken item if the pieces of it are held together during the casting/i,
				],
				[
					/reviver somente para seres artificiais.*1 pv e \+1 fadiga.*morreram por dano após o fim do seu último turno/i,
					/life spell, but only for artificials.*died from damage after the end of your last turn.*1 hp and \+1 fatigue/i,
				],
				[
					/com concentração.*reanimação ocorre no início do seu turno.*não regenera partes perdidas/i,
					/does not restore missing parts.*if focused, the revival happens at the start of your turn/i,
				],
			],
		],
		[
			'mirage',
			[
				[
					/objeto ou efeito ilusório que caiba na área ou sobre o alvo durante a duração.*intangível e incapaz de causar dano/i,
					/illusionary object or effect.*within the area, or on the target for the duration.*isn't tangible.*can't deal damage/i,
				],
				[
					/determina sua aparência, movimento e som.*investigá-la, faça um teste de conjuração.*mudar qualquer desses aspectos ao manter a concentração/i,
					/appearance, movement, and sound.*up to you.*investigate.*make a cast check.*focus.*change any of these aspects/i,
				],
			],
		],
		[
			'moon',
			[
				[
					/luz lunar até a distância próxima durante a duração.*metamorfos ficam em chamas \(d6\) enquanto estiverem iluminados/i,
					/moonlight out to near for the duration.*shapechangers are burning \(d6\) while illuminated/i,
				],
			],
		],
		[
			'morph',
			[
				[
					/durante a duração, altere ilusoriamente o corpo do alvo.*mesmo tamanho e tipo.*mesma configuração de membros e apêndices/i,
					/for the duration.*target's body is altered in an illusionary manner.*same size and being type.*same configuration of limbs and appendages/i,
				],
			],
		],
		[
			'mute',
			[
				[
					/nenhum som emitido pelo alvo pode ser ouvido durante a duração.*acaba antes se você conjurar este feitiço novamente/i,
					/sound can't be heard from the target for the duration, ending early if you cast this again/i,
				],
			],
		],
		[
			'polymorph',
			[
				[
					/fera à sua escolha de dv igual ou inferior ao seu nível.*alvos involuntários com dv acima do seu nível.*falha/i,
					/beast of your choice with hd no higher than your level for the duration.*unwilling and its hd are higher than your level.*fails/i,
				],
				[
					/velocidade, passivos, sentidos, armadura, imunidades, fraquezas, ações e habilidades da fera/i,
					/beast's speed, passives, senses, armor, immune, weak, actions, and abilities/i,
				],
				[
					/mantém os próprios pv e, quando possível, suas próprias ações e habilidades/i,
					/target's hp and, if possible, its actions and abilities/i,
				],
			],
		],
		[
			'portal',
			[
				[
					/superfície que caiba na área.*mínimo.*5 pés.*segundo portal de mesmo tamanho.*a distância próxima/i,
					/surface that fits within the area.*minimum 5' square.*second portal of the same size on a surface near/i,
				],
				[
					/durante a duração.*o que for menor que o portal.*espaço aberto imediato ao outro portal/i,
					/remain for the duration.*anything smaller than the portal to an open close space at the other portal/i,
				],
				[
					/objetos soltos.*sem estarem equipados nem presos a uma estrutura.*sem gasto de mana/i,
					/unsecured object, neither equipped nor fastened to a structure, costs no mana/i,
				],
				[
					/teleportar um ser custa 1 mana.*sucesso em um teste de conjuração se ele for involuntário/i,
					/teleporting a being costs 1 mana.*passed cast check if the being is unwilling/i,
				],
			],
		],
		[
			'raise',
			[
				[
					/mortos-vivos sob seu controle, cadáveres na área.*não sejam artificiais nem mortos-vivos.*soma de dv seja igual ou inferior ao seu nível/i,
					/corpses in the area of non-artificial or undead beings with cumulative hd no higher than your level rise as an undead under your control/i,
				],
				[
					/depois da duração, eles morrem e não podem voltar a ser erguidos por este feitiço/i,
					/afterward.*die and can't be raised by this spell again/i,
				],
				[
					/ordens quando mantiver a concentração.*sua perícia de conjuração.*sua ficha original/i,
					/command your raised undead when you focus on this cast, using your cast skill.*original statblock/i,
				],
				[
					/tipo morto-vivo, visão no escuro, imunidade a veneno e à condição enjoado e fraqueza a armas prateadas/i,
					/it is an undead.*darksight.*immune to poison.*weak to silvered weapons.*can't be sickened/i,
				],
			],
		],
		[
			'rust',
			[
				[
					/objetos de metal na área que não sejam relíquias enferrujam durante a duração/i,
					/non-relic metal objects within the area rust for the duration/i,
				],
				[
					/a cada turno em que mantiver concentração, role d6 para cada item.*com 1, ele quebra/i,
					/each turn when you focus.*roll a d6 for each item.*on a roll of 1, the item breaks/i,
				],
				[
					/maior que médio.*buraco quadrado de 1 pé de lado e 1 pé de profundidade/i,
					/larger than medium.*1' square hole that is 1' deep/i,
				],
			],
		],
		[
			'shade',
			[
				[
					/escuridão mágica envolve o alvo até a distância imediata durante a duração e apaga luzes comuns/i,
					/target is surrounded by magic darkness out to close for the duration, which snuffs out nonmagic lights/i,
				],
			],
		],
		[
			'shrink',
			[
				[
					/tamanho do alvo e seus dados de dano diminuem uma categoria durante a duração/i,
					/target's size and damage dice are reduced by one size for the duration/i,
				],
			],
		],
		[
			'sleep',
			[
				[
					/dv dos alvos somarem no máximo 1 \+ seu nível.*inconscientes durante a duração.*sofrer dano ou for sacudido até acordar/i,
					/cumulative hd total.*1 \+ your level.*or lower.*unconscious for the duration, ending early if they take damage or are shaken awake/i,
				],
			],
		],
		[
			'speak',
			[
				[
					/alvo pode falar, compreender você e ser compreendido por você.*só ganhou a capacidade de falar com este feitiço.*perde a fala quando a conjuração acaba e nunca mais pode falar por meio deste feitiço/i,
					/able to speak, understand, and be understood by you.*not previously capable of speech.*can't speak through this spell again after the cast ends/i,
				],
			],
		],
		[
			'sprout',
			[
				[
					/plantas que crescem no alvo.*terreno difícil até a distância imediata/i,
					/growing plants on the target, causing difficult terrain out to close/i,
				],
				[
					/como alternativa.*plantas ou fungos.*quadrado de 5 pés de lado crescer até o ponto ideal de colheita ou coleta/i,
					/alternatively.*5' square patch of plants or fungus to magically grow to optimal harvesting and foraging/i,
				],
			],
		],
		[
			'tempo',
			[
				[
					/aumente ou reduza o velocidade do alvo em 5 pés durante a duração/i,
					/target's speed increases or decreases by 5' for the duration/i,
				],
			],
		],
		[
			'terraform',
			[
				[
					/terra ou pedra solta ao redor do alvo/i,
					/loose earth or stone around the target/i,
				],
				[
					/área.*terreno difícil ou em uma estrutura que caiba na área durante a duração/i,
					/area.*either causing it to be difficult terrain or a structure that can fit within the area for the duration/i,
				],
				[
					/incapaz de mover terreno que sustente um objeto/i,
					/can't move any terrain supporting an object/i,
				],
				[
					/ser ou objeto.*terra ou pedra imediata vira terreno difícil durante a duração/i,
					/being or object.*close earth or stone is difficult terrain for the duration/i,
				],
			],
		],
		[
			'truth',
			[
				[
					/alvo fica incapaz de mentir durante a duração/i,
					/target can't lie for the duration/i,
				],
			],
		],
		['ward', [[/alvo recebe \+1 de armadura/i, /target has \+1 armor/i]]],
		[
			'zap',
			[
				[
					/alvo fica atordoado durante a duração se puder sofrer dano de choques/i,
					/target is dazed for the duration if it can be damaged by shocks/i,
				],
			],
		],
	] as const;

	it('audita efeitos individuais nos dois idiomas para o conjunto completo da p. 92', () => {
		expect(effects.map(([id]) => id).sort()).toEqual(
			spellRows.map(({ id }) => id).sort(),
		);
	});

	it.each(effects)(
		'preserva em PT-BR e EN as cláusulas de efeito de %s',
		(id, clauses) => {
			for (const [pt, en] of clauses) {
				expect(bySpell.get(id)?.description).toMatch(pt);
				expect(englishSpells[id].description).toMatch(en);
			}
		},
	);

	const criticalEffects = [
		...'amplify apoplex babble charm color confuse enflesh fear freeze mute'
			.split(' ')
			.map(
				(id) =>
					[
						id,
						/a duração passa a ser contínua/i,
						/duration is continual/i,
					] as const,
			),
		...'guide hold shrink tempo'
			.split(' ')
			.map(
				(id) =>
					[
						id,
						/1 minuto, sem exigir concentração/i,
						/1 minute \(no focus required\)/i,
					] as const,
			),
		[
			'burn',
			/chamas começam com cd6 em lugar de cd4/i,
			/cd4 instead starts at a cd6/i,
		],
		[
			'dispel',
			/dissipe o efeito por completo se ele não for um poder de relíquia/i,
			/completely dispelled if it is not a relic's power/i,
		],
		[
			'erupt',
			/alvos ficam em chamas \(cd4 enquanto permanecerem na área\)/i,
			/targets burning \(cd4 while in the area\)/i,
		],
		[
			'frostburn',
			/em chamas \(d6\) em vez da versão normal de em chamas/i,
			/instead burning \(d6\)/i,
		],
		[
			'gas',
			/1 hora, salvo se o gás for disperso antes/i,
			/1 hour unless dispersed/i,
		],
		[
			'goop',
			/alvos na área também ficam contidos/i,
			/targets in the area are also restrained/i,
		],
		[
			'light',
			/seres à sua escolha dentro da luz no momento da conjuração ficam cegos \(cd4\)/i,
			/beings of your choice within the light when you cast the spell are blinded \(cd4\)/i,
		],
		['sprout', /o alvo fica contido/i, /the target is restrained/i],
		[
			'truth',
			/obrigado a responder a qualquer pergunta que lhe fizerem/i,
			/compelled to answer any questions when asked/i,
		],
		[
			'zap',
			/paralisado durante a duração em lugar de atordoado/i,
			/paralyzed, rather than dazed, for the duration/i,
		],
	] as const;

	const upcastEffects = [
		...'adhere control hold sleep'
			.split(' ')
			.map(
				(id) =>
					[
						id,
						/aumente seu nível efetivo em 1 por ponto de mana.*nesta conjuração/i,
						/increase your effective level for this casting by 1 per mana/i,
					] as const,
			),
		...'aqua gust'
			.split(' ')
			.map(
				(id) =>
					[
						id,
						/aumente em 1 o limite de espaços, nível ou dv por ponto de mana.*aumente o empurrão em 5 pés por ponto/i,
						/each mana.*eligibility limit adds 1 slot, level, or hd.*each mana.*distance adds 5 feet/i,
					] as const,
			),
		[
			'animate',
			/anime 1 espaço adicional de itens por ponto de mana/i,
			/animate one additional slot's worth of item\(s\) per mana/i,
		],
		[
			'disintegrate',
			/aumente o máximo de espaços do alvo em 1 por ponto de mana/i,
			/increase the maximum slots of the target by 1 per mana/i,
		],
		[
			'enchant',
			/poder de relíquia bônus pela duração.*por item.*\+1 custa 3 mana, \+2 custa 6 e \+3 custa 12.*armadura, testes de resistência, dano de feitiço ou dano de ataque/i,
			/relic power bonus for the same duration.*per item.*\+1 costs 3 mana, \+2 costs 6 mana, and \+3 costs 12 mana.*armor, saves, spell damage, or attack damage/i,
		],
		[
			'junk',
			/crie 1 item adicional por ponto de mana.*durante a conjuração/i,
			/create 1 additional item per additional mana/i,
		],
		[
			'kinesis',
			/aumente em 1 o limite de dv ou espaços do alvo por ponto de mana.*nesta conjuração/i,
			/increase the maximum slots or hd of the target by 1 per mana.*for this casting/i,
		],
		[
			'life',
			/cure o alvo ou os alvos em d6 pv por ponto de mana/i,
			/heal the target or targets for d6 hp per mana/i,
		],
		[
			'mend',
			/efeito de reviver sobre seres artificiais, cure d6 pv por ponto de mana/i,
			/life effect to artificials, heal d6 hp per mana/i,
		],
		[
			'tempo',
			/ajuste o velocidade em mais 5 pés por ponto de mana adicional.*durante a conjuração/i,
			/adjust the target’s speed by another 5 feet for every additional mana spent on this casting/i,
		],
		[
			'ward',
			/quando o alvo sofrer dano de um ataque ou conjuração.*amplificar.*teste de conjuração.*em caso de sucesso.*reduza o dano sofrido em 1d6 por ponto de mana/i,
			/when the target takes damage from an attack or cast.*upcast.*cast check to reduce the damage taken by 1d6 per mana spent.*if you pass/i,
		],
	] as const;

	it('audita todos os críticos e amplificações frente às descrições individuais', () => {
		expect(criticalEffects.map(([id]) => id).sort()).toEqual(
			[...spellCritical].sort(),
		);
		expect(upcastEffects.map(([id]) => id).sort()).toEqual(
			[...spellUpcast].sort(),
		);
		for (const [id, pt, en] of criticalEffects) {
			expect(bySpell.get(id)?.critical, id).toMatch(pt);
			expect(englishSpells[id].critical, id).toMatch(en);
		}
		for (const [id, pt, en] of upcastEffects) {
			expect(bySpell.get(id)?.upcast, id).toMatch(pt);
			expect(englishSpells[id].upcast, id).toMatch(en);
		}
	});

	it('preserva as exceções de duração e Concentração de cada feitiço nos dois idiomas', () => {
		const exceptions = {
			beast: [
				/após conjurar, manter a concentração custa 1 mana a cada turno/i,
				/pay 1 mana each turn you focus after the casting/i,
			],
			burn: [
				/cd4 ou até apagar as chamas. sem concentração/i,
				/cd4 or until doused.*burning status does not require focus/i,
			],
			junk: [
				/sem concentração.*desaparece quando você o dispensa ou conjura este feitiço novamente/i,
				/no focus.*disappears when dismissed or when you cast this spell again/i,
			],
			polymorph: [
				/concentração custa 1 mana nos seus turnos mesmo para alvos voluntários/i,
				/spend 1 mana on your turns to focus, even for willing targets/i,
			],
			ward: [
				/manter a concentração custa 1 mana por alvo, inclusive alvos voluntários/i,
				/spend 1 mana per target to focus, even for willing targets/i,
			],
		};
		for (const { id } of spellRows) {
			const [pt, en] = exceptions[id as keyof typeof exceptions] ?? [
				/^conjuração instantânea.*salvo duração própria.*efeito dura a rodada.*prolongado por concentração/i,
				/^the casting is instantaneous.*unless the effect specifies another duration.*lasts for the round.*extended with focus/i,
			];
			expect(bySpell.get(id)?.duration, id).toMatch(pt);
			expect(englishSpells[id].duration, id).toMatch(en);
		}
	});

	it('preserva custos, formas de entrega e Concentração das pp. 10 e 91', () => {
		expect(
			Object.fromEntries(deliveries.map(({ id, cost }) => [id, cost])),
		).toEqual({
			aura: 2,
			cone: 2,
			cube: 1,
			imbue: 0,
			glyph: 2,
			line: 2,
			remote: 0,
			sphere: 2,
			touch: 0,
		});
		expect(castingRules.join(' ')).toMatch(
			/pelo menos 5 de dano de uma única vez/,
		);
		expect(castingRules.join(' ')).toMatch(
			/primeira vez em cada Rodada que um Ser involuntário/,
		);
		expect(castingRules.join(' ')).toMatch(/1d6 por ponto de Mana/);
		expect(
			deliveries.find(({ id }) => id === 'imbue')?.description,
		).toContain('1 Mana por Alvo');
		expect(deliveries.find(({ id }) => id === 'line')?.upcast).toContain(
			'dobram o custo',
		);
		expect(bySpell.get('enchant')?.upcast).toMatch(
			/\+1 custa 3 Mana, \+2 custa 6 e \+3 custa 12/,
		);
		expect(bySpell.get('polymorph')?.duration).toContain(
			'1 Mana nos seus Turnos mesmo para Alvos voluntários',
		);
		expect(bySpell.get('ward')?.duration).toContain('1 Mana por Alvo');
		expect(bySpell.get('ward')?.upcast).toContain('1d6 por ponto de Mana');
		expect(trinketSuggestions.map(({ options }) => options.length)).toEqual(
			[20, 20, 20, 20],
		);
	});

	// Nas duas colunas da p. 91, as medidas da entrega e os modificadores de custo ficam em blocos diferentes.
	it.each([
		[
			'aura',
			2,
			/raio de 10 pés a partir de você.*alvos à sua escolha/i,
			/targets of your choice within a 10-foot radius of you/i,
			/\+1 mana a cada 5 pés adicionais de raio/i,
			/\+1 mana per additional 5 feet of radius/i,
		],
		[
			'cone',
			2,
			/cone de 15 pés à sua frente/i,
			/15-foot cone in front of you/i,
			/\+2 mana a cada 5 pés adicionais de comprimento/i,
			/\+2 mana per additional 5 feet of length/i,
		],
		[
			'cube',
			1,
			/cubo visível de 5 pés de lado/i,
			/visible 5-foot cube/i,
			/\+1 mana por cubo adicional de 5 pés de lado/i,
			/\+1 mana per additional 5-foot cube/i,
		],
		[
			'imbue',
			0,
			/arma até distância distante.*alvos do ataque.*1 mana por alvo.*teste de ataque como teste de conjuração.*armadura ao dano combinado uma única vez/i,
			/weapon within far.*against its attack targets for 1 mana per target.*attack check as the cast check.*apply armor once to the total damage/i,
		],
		[
			'glyph',
			2,
			/glifo de 5 pés em local sem outro glifo a distância imediata.*quando você decidir.*cubo de 5 pés de lado a partir dele.*desaparece/i,
			/5-foot glyph where no other glyph is close.*when you choose.*5-foot cube.*glyph disappears/i,
		],
		[
			'line',
			2,
			/5 pés de largura, 30 de comprimento e 10 de altura/i,
			/5 feet wide, 30 feet long, and 10 feet tall/i,
			/\+1 mana a cada 10 pés adicionais de comprimento.*cada 5 pés.*largura ou à altura dobram o custo/i,
			/\+1 mana per additional 10 feet of length.*width or height by 5 feet doubles the cost/i,
		],
		[
			'remote',
			0,
			/efeito ambiental sobre um alvo ou dispara contra ele/i,
			/ambience on or a bolt at a target/i,
			/\+1 mana por alvo adicional/i,
			/\+1 mana per additional target/i,
		],
		[
			'sphere',
			2,
			/esfera visível de raio de 5 pés/i,
			/visible sphere with a 5-foot radius/i,
			/\+1 mana a cada 5 pés adicionais de raio/i,
			/\+1 mana per additional 5 feet of radius/i,
		],
		[
			'touch',
			0,
			/você mesmo ou um alvo a distância imediata/i,
			/close target or yourself/i,
		],
	] as const)(
		'confronta alvos, dimensões, custo e amplificação de %s',
		(
			id,
			cost,
			effectPt,
			effectEn,
			upcastPt?: RegExp,
			upcastEn?: RegExp,
		) => {
			const pt = deliveries.find((delivery) => delivery.id === id);
			const en = englishDeliveries.find((delivery) => delivery.id === id);
			expect(pt?.cost).toBe(cost);
			expect(en?.cost).toBe(cost);
			expect(pt?.description).toMatch(effectPt);
			expect(en?.description).toMatch(effectEn);
			if (upcastPt && upcastEn) {
				expect(pt?.upcast).toMatch(upcastPt);
				expect(en?.upcast).toMatch(upcastEn);
			} else {
				expect(pt?.upcast).toBeUndefined();
				expect(en?.upcast).toBeUndefined();
			}
		},
	);

	it.each([
		[
			/conjurar é uma ação.*mãos abertas ou.*foco/i,
			/casting uses an action.*hands must be open or.*hold a trinket/i,
		],
		[
			/escolha primeiro a forma de entrega.*determina os alvos e o custo.*qualquer parte dele estiver dentro da área/i,
			/choose a delivery to determine the targets and its cost.*any part of it is inside the targetable area/i,
		],
		[
			/dano ou aplicar o efeito sem custo adicional de mana, ou ambos por 1 mana/i,
			/either damage or the spell effect at no extra mana cost, or both for 1 mana/i,
		],
		[
			/dano diretamente.*base de dano.*dano descrito no efeito segue as instruções do próprio efeito/i,
			/choose direct damage only when the spell has a damage base.*damage caused by the effect follows that effect/i,
		],
		[
			/gaste mana pela forma de entrega e amplificações escolhidas.*teste.*seres involuntários ou objetos complexos/i,
			/pay for the delivery and chosen upcasting.*cast check.*unwilling beings or complex objects/i,
		],
		[
			/dano inicial.*é d6.*ao conjurar, ou ao testar para manter a concentração no início do seu turno.*\+1d6 por ponto de mana/i,
			/deals d6 starting damage.*when you cast or make a check to focus at the start of your turn.*1d6 per mana/i,
		],
		[
			/role o dano uma vez para todos os alvos/i,
			/roll the damage once for all targets/i,
		],
		[
			/crítico de conjuração.*valor do atributo do teste ou aplicar o benefício de crítico do feitiço.*ganhar 1 sorte.*único benefício/i,
			/cast crit can add the check’s stat to damage or use the spell’s crit benefit.*gaining 1 luck.*choose one crit benefit/i,
		],
		[
			/conjuração é instantânea.*efeito só dura a rodada.*escolha se vai manter concentração quando conjurar/i,
			/casting is instantaneous.*lasts for the round unless you focus on it.*choose to focus when you cast/i,
		],
		[
			/concentração termina se você a abandonar.*pelo menos 5 de dano de uma única vez.*mantiver concentração em outro efeito/i,
			/focus ends if you drop it, take at least 5 damage from one damage instance, or focus on another effect/i,
		],
		[
			/um ser involuntário estiver afetado.*pague 1 mana e passe em um teste de conjuração a cada rodada.*primeira vez em cada rodada que um ser involuntário se tornar alvo/i,
			/focused spell affects an unwilling being, spend 1 mana and pass a cast check each round.*first time each round an unwilling being becomes a target/i,
		],
		[
			/efeitos instantâneos mantidos com concentração.*início do seu turno/i,
			/focused instantaneous effect.*occurs at the start of your turn/i,
		],
		[
			/duração contínua dispensa concentração.*encerrada sem ação.*acaba se o ser que causou o efeito morrer/i,
			/continual effect needs no focus and can be ended without an action.*ends if the being that caused it dies/i,
		],
		[
			/glifo e imbuir.*escolha dano, efeito ou ambos, pague o custo.*resolva o teste de conjuração ao acionar/i,
			/glyph and imbue.*choose damage, effect, or both, pay the corresponding cost.*resolve the cast check when the delayed casting is triggered/i,
		],
		[
			/dado regressivo \(cd\).*cada rodada.*se cair 1.*categoria imediatamente menor.*1 em um cd4 encerra/i,
			/countdown die \(cd\) each round.*on a 1, shrink the die by one size.*1 on a cd4 ends/i,
		],
		[
			/imediata até 5 pés, próxima de 5 a 30 pés, distante acima de 30 pés e à vista na cena/i,
			/close is within 5 feet, near is 5 to 30 feet, and far is beyond 30 feet and visible within the scene/i,
		],
	])('preserva a cláusula geral %s nos dois idiomas', (pt, en) => {
		expect(castingRules.join(' ')).toMatch(pt);
		expect(englishCastingRules.join(' ')).toMatch(en);
	});

	it('aplica a categoria Próxima às cinco ocorrências de Near nos feitiços', () => {
		for (const id of ['blink', 'kinesis', 'light', 'moon', 'portal']) {
			expect(bySpell.get(id)?.description, id).toContain(
				'distância Próxima',
			);
			expect(englishSpells[id].description, id).toMatch(/\bNear\b/);
		}
	});

	it('distingue o efeito crítico de Frostburn do efeito normal', () => {
		expect(bySpell.get('frostburn')?.description).toContain(
			'Em Chamas (d4, Velocidade reduzido em 10 pés)',
		);
		expect(bySpell.get('frostburn')?.critical).toContain(
			'em vez da versão normal de Em Chamas',
		);
		expect(englishSpells.frostburn.critical).toMatch(
			/instead.*Burning \(d6\)/,
		);
	});
});

describe('itens alquímicos e fórmulas', () => {
	it('reconcilia compras e fórmulas nos dois sentidos com a tabela de preços', () => {
		expect(alchemyItems.map(({ id }) => id).sort()).toEqual(
			alchemyRows.map(([id]) => id).sort(),
		);
		expect(formulaMaxPrice).toBe(5000);
		const referenceEligible = alchemyRows.filter(
			([, cost]) => cost <= 5000,
		);
		expect(referenceEligible).toHaveLength(32);
		expect(eligibleFormulas.map(({ id }) => id).sort()).toEqual(
			referenceEligible.map(([id]) => id).sort(),
		);
		expect(alchemyRules.join(' ')).toMatch(
			/4 fórmulas diferentes.*5 pratas de materiais e ferramentas de alquimia equipadas/,
		);
	});

	it.each(alchemyRows)('%s custa %i cobres e ocupa 1 Espaço', (id, price) => {
		const entry = byAlchemy.get(id);
		expect(entry).toMatchObject({
			price,
			slots: 1,
			singleUse: id !== 'tindertwig',
		});
		expect(entry?.description.length).toBeGreaterThan(15);
		expect(entry?.description).not.toMatch(hasPlaceholder);
		expect(entry?.description).not.toMatch(
			/Damage Base|Target|Spell|Round|upcast/i,
		);
	});

	it('confronta o conjunto das descrições com as 86 linhas da tabela', () => {
		expect(alchemyClauses.map(([id]) => id).sort()).toEqual(
			alchemyRows.map(([id]) => id).sort(),
		);
	});

	function verifyAlchemyClauses(id: string, pt: string, en: string) {
		for (const [actual, expectations] of [
			[byAlchemy.get(id)?.description ?? '', pt],
			[englishAlchemyItems[id] ?? '', en],
		]) {
			for (const clause of expectations.split('|'))
				expect(actual.toLowerCase(), `${id}: ${clause}`).toContain(
					clause.toLowerCase(),
				);
		}
	}

	it.each(alchemyClauses)(
		'%s mantém classificação, parâmetros e limites nos dois idiomas',
		(id, page, kind, pt, en) => {
			expect(byAlchemy.get(id)).toMatchObject({ page, kind });
			verifyAlchemyClauses(id, pt, en);
		},
	);

	it.each(['acid-defoliator', 'acid-oxidizing'])(
		'%s mantém a corrosão de objetos, armaduras e armas',
		(id) => {
			verifyAlchemyClauses(
				id,
				'Alvo não for uma Relíquia|1 pé de diâmetro|1 polegada de profundidade|reduza a Armadura em 1|chegue a 0|diminua seu dado de dano em uma categoria|até ser reparada|dado já era d4|Arma é destruída',
				"Target is a non-Relic|1' circle|1-inch deep|Armor is reduced by 1|breaking at 0|damage die by one size|until repaired|damage die is a d4|it is destroyed",
			);
		},
	);

	it.each(['candle-calming', 'candle-insectbane', 'candle-restful'])(
		'%s conserva a luz da vela básica',
		(id) => {
			verifyAlchemyClauses(id, 'Imediata por 1 hora', 'Close for 1 Hour');
		},
	);

	it.each([
		'oil-basic',
		'oil-anointing',
		'oil-bladefire',
		'oil-bloodletter',
		'oil-crones-ire',
		'oil-ghostflame',
		'oil-wyrmwound',
	])('%s conserva cada aplicação do óleo básico', (id) => {
		verifyAlchemyClauses(
			id,
			'5 pés de lado|Alvo Médio ou menor|até 1 semana|lavado|pode ser incendiado|Em Chamas (Cd6, a menos que seja apagado)|Outros Seres que toquem as chamas|d6 de dano|Em Chamas (d6)|enquanto estiverem em contato|frasco cheio alimenta uma lanterna acesa por uma Jornada',
			"5' square area|Medium or smaller Target|1 week|washed off|Target can then be ignited|Burning (Cd6, unless doused)|Other Beings that touch the flames|d6 damage|Burning (d6)|while still in contact|full flask fuels a burning lantern for a Shift",
		);
	});

	it.each([
		'potion-control-beast',
		'potion-control-person',
		'potion-control-monster',
	])('%s compartilha o procedimento de controle', (id) => {
		verifyAlchemyClauses(
			id,
			'Por 1 hora|controlar com Concentração|Ser visível|Escolha o Ser|teste de resistência de Vontade|Em caso de sucesso|Enfeitiçado e sob seu controle pela duração|ordens que claramente causem dano a si mesmo|Hostil ao final',
			'Being they can see for 1 Hour|requires their Focus|Once a Being is chosen|consumer must make a Will Save|On a pass|Charmed and under their control for the duration|will not obey commands that clearly cause harm to itself|Being becomes Hostile',
		);
	});

	it.each(['torch-frigidflame', 'torch-repel-beast', 'torch-sentry'])(
		'%s conserva a luz da tocha base',
		(id) => {
			verifyAlchemyClauses(id, 'Próxima por 1 hora', 'Near for 1 Hour');
		},
	);

	it('reconcilia as 36 formas da Poção de Metamorfose com a tabela impressa', () => {
		const forms = [
			['11', 'sapo', 'toad'],
			['12', 'ovelha', 'sheep'],
			['13', 'galinha', 'chicken'],
			['14', 'raposa', 'fox'],
			['15', 'javali', 'boar'],
			['16', 'falcão', 'hawk'],
			['21', 'cabra', 'goat'],
			['22', 'rato', 'rat'],
			['23', 'texugo', 'badger'],
			['24', 'polvo', 'octopus'],
			['25', 'coelho', 'rabbit'],
			['26', 'coruja', 'owl'],
			['31', 'camelo', 'camel'],
			['32', 'cavalo', 'horse'],
			['33', 'lhama', 'llama'],
			['34', 'gato', 'cat'],
			['35', 'crocodilo', 'crocodile'],
			['36', 'vaca', 'cow'],
			['41', 'alce', 'moose'],
			['42', 'uapiti', 'elk'],
			['43', 'aranha gigante', 'giant spider'],
			['44', 'víbora', 'viper'],
			['45', 'lobo', 'wolf'],
			['46', 'símio', 'ape'],
			['51', 'golfinho', 'dolphin'],
			['52', 'pombo', 'pigeon'],
			['53', 'tigre', 'tiger'],
			['54', 'leão', 'lion'],
			['55', 'touro', 'bull'],
			['56', 'tubarão', 'shark'],
			['61', 'águia', 'eagle'],
			['62', 'urso', 'bear'],
			['63', 'elefante', 'elephant'],
			['64', 'caranguejo', 'crab'],
			['65', 'enguia elétrica', 'electric eel'],
			['66', 'tiranossauro', 'tyrannosaurus'],
		];
		for (const [die, pt, en] of forms)
			verifyAlchemyClauses(
				'potion-polymorph',
				`${die} ${pt}`,
				`${die} ${en}`,
			);
		const codes = /\b[1-6]{2}(?= [\p{L}])/gu;
		expect(
			byAlchemy.get('potion-polymorph')?.description.match(codes),
		).toEqual(forms.map(([die]) => die));
		expect(englishAlchemyItems['potion-polymorph'].match(codes)).toEqual(
			forms.map(([die]) => die),
		);
	});

	it('preserva condições gerais de uso, categorias, Ofício e Catálise nos dois idiomas', () => {
		const generalRules = [
			[
				alchemyUseRules.join(' '),
				'1 espaço|uso único|arma improvisada|Arremessável|usar Ofício|arma comparável|rolar 1 no dado de dano|recipiente quebra|Próximos, ou Distantes com Desvantagem|como parte do ataque|mesmo sem treinamento',
			],
			[
				englishAlchemyUseRules.join(' '),
				'1 Slot|single-use|Crude Weapons|can use Craft|comparable Weapon|damage roll is 1|container breaks|Near, or Far with Hinder|as part of the attack|even if untrained',
			],
			[
				alchemyRules.join(' '),
				'pelo menos metade do valor|ferramentas ou ambiente adequado|18–17: 1 prata|16–15: 20 pratas|14–13: 50 pratas|12–11: 2 ouros e 50 pratas|10–9: 5 ouros|8–7: 7 ouros e 50 pratas|6: 10 ouros|não precisam ser consecutivas|mesma Jornada até o limite total|4 fórmulas diferentes|50 pratas cada|5 pratas de materiais e ferramentas de alquimia equipadas|Catálise|Ação Usar|não conta como gastar uma Jornada',
			],
			[
				englishAlchemyRules.join(' '),
				'at least half|reasonable tools or an appropriate environment|18–17: 1 silver|16–15: 20 silver|14–13: 50 silver|12–11: 2 gold and 50 silver|10–9: 5 gold|8–7: 7 gold and 50 silver|6: 10 gold|need not take consecutive Shifts|several Items in one Shift up to the total|4 different Formulae|at most 50 silver|Alchemy Tools and spend just 5 silver|Catalyze|Use Action|does not count as spending a Shift',
			],
			[
				alchemyItemUse.Óleo,
				'Arma|até 5 munições|5 pés de lado|Pequeno a Grande|1 Jornada ou até outro óleo',
			],
			[
				englishAlchemyItemUse.Óleo.description,
				'Weapon|up to 5 rounds of ammo|5-foot square|Small to Large Being|one Shift or until another oil',
			],
			[
				alchemyItemUse.Veneno,
				'formas indicadas|acertar um ataque|1 Jornada|ocorrer primeiro',
			],
			[
				englishAlchemyItemUse.Veneno.description,
				'ways indicated|hits with an attack|one Shift|whichever is first',
			],
			[
				alchemyItemUse.Poção,
				'efeito mágico quando consumido|forma de consumo indicada na descrição',
			],
			[
				englishAlchemyItemUse.Poção.description,
				'magical effect upon consumption|Follow the method of consumption',
			],
			[alchemyItemUse.Tocha, 'Próxima por 1 hora'],
			[englishAlchemyItemUse.Tocha.description, 'Near light for 1 Hour'],
		];
		for (const [actual, expectations] of generalRules)
			for (const clause of expectations.split('|'))
				expect(actual).toContain(clause);
	});

	it('preserva variantes, usos e distinções de fonte', () => {
		expect(byAlchemy.get('toothpaste')).toMatchObject({
			kind: null,
			page: 84,
		});
		expect(byAlchemy.get('poison-basic')?.description).toMatch(
			/ingerir ou for ferido.*Cd4/,
		);
		expect(byAlchemy.get('poison-truth-serum')?.description).toMatch(
			/ingerir.*Cd8/,
		);
		expect(byAlchemy.get('potion-speed-i')?.description).toContain('5 pés');
		expect(byAlchemy.get('potion-speed-ii')?.description).toContain(
			'10 pés',
		);
		expect(byAlchemy.get('potion-speed-iii')?.description).toContain(
			'15 pés',
		);
		expect(byAlchemy.get('potion-control-person')?.description).toMatch(
			/Anões, Elfos, Humanos e Goblins/,
		);
		expect(byAlchemy.get('potion-control-monster')?.description).toMatch(
			/Dragões, Plantas, Gigantes e Mortos-Vivos/,
		);
		expect(byAlchemy.get('potion-healing-iii')?.description).toContain(
			'3d6 + 3',
		);
		expect(
			byAlchemy.get('potion-invulnerability-iii')?.description,
		).toMatch(/\+3.*1 dia/);
		expect(byAlchemy.get('potion-mana-iii')?.description).toMatch(
			/3d6 \+ 3.*Descanso/,
		);
		expect(byAlchemy.get('potion-polymorph')?.description).toMatch(
			/11 sapo.*26 coruja.*45 lobo.*66 tiranossauro/,
		);
		expect(byAlchemy.get('acid-green-slime')?.description).toMatch(
			/2 DV \(9 PV\).*2d8.*bactérias/,
		);
		expect(byAlchemy.get('homunculus-soup')?.description).toMatch(
			/1 DV \(1 PV\).*1 \(d3\).*2 \(d4\)/,
		);
	});
});

describe('paridade do catálogo em inglês', () => {
	it('traduz todos os registros sem carregar páginas ou identificadores do PDF', () => {
		expect(Object.keys(englishSpells).sort()).toEqual(
			spellRows.map(({ id }) => id).sort(),
		);
		expect(Object.keys(englishAlchemyItems).sort()).toEqual(
			alchemyRows.map(([id]) => id).sort(),
		);
		expect(englishDeliveries.map(({ id, cost }) => [id, cost])).toEqual(
			deliveries.map(({ id, cost }) => [id, cost]),
		);
		expect(englishCastingRules).toHaveLength(castingRules.length);
		expect(englishAlchemyItems['holy-water']).not.toMatch(/homunculus/i);
		expect(
			JSON.stringify([englishSpells, englishAlchemyItems]),
		).not.toMatch(/\bp\. \d+|Generated for|\bA\. ITEM\b/);
		for (const { id, critical, upcast } of spells) {
			expect(Boolean(englishSpells[id].critical)).toBe(Boolean(critical));
			expect(Boolean(englishSpells[id].upcast)).toBe(Boolean(upcast));
		}
	});
});
