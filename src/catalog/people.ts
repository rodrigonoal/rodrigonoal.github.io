import { glossary } from './glossary';
import {
	classFeatureTitles,
	editorialTitle,
	formerPerkTitles,
	perkTitles,
	spellTitles,
	traitTitles,
} from './editorial-names';

export type StatId =
	| 'might'
	| 'dexterity'
	| 'awareness'
	| 'reason'
	| 'presence'
	| 'luck';

export type Requirement =
	| { kind: 'stat'; stat: StatId; min: number }
	| { kind: 'training'; any: string[] }
	| { kind: 'spell'; any: string[] }
	| { kind: 'object-spell' }
	| { kind: 'chosen-stat' };

export interface Feature {
	id: string;
	name: string;
	aliases?: string[];
	original: string;
	page: number;
	text: string;
	englishText?: string;
	hideInPlayList?: true;
}

export interface Perk extends Feature {
	requires: Requirement[];
	homebrew?: true;
	repeat?: number | 'unlimited';
	choice?: 'attribute' | 'training' | 'spell' | 'being-type';
}

export interface Ancestry {
	id: string;
	name: string;
	original: string;
	page: number;
	type: string;
	size: string;
	features: Feature[];
	trainings?: string[];
	perks?: string[];
}

export interface HeroClass {
	id: string;
	name: string;
	original: string;
	page: number;
	features: Feature[];
	trainings: string[];
	perks?: string[];
	recommended: string[];
	perkChoice?: 'fighter' | 'hunter' | 'witch' | 'bard';
	casting?: {
		skill: string;
		spells: number;
		mana: number;
		castMax: number;
		requiredSpell?: string;
		damageBase?: true;
	};
	formulae?: { count: number; maxSilver: number };
	slotsBonus?: number;
}

type Text = [id: string, name: string, original: string, text: string];
// These entries are covered by other sections of the play sheet.
const featuresShownElsewhere = new Set([
	'aptitude', 'strong-potential', 'ascendancy', 'darksight', 'dwarf-tough', 'beefy', 'scale',
	'primal-mystic', 'theurgy', 'arcanum', 'righteous', 'glamour', 'occultist', 'spellcaster', 'deep-pockets',
	'advancement', 'new-training', 'secret-of-mana', 'scavenger', 'draconic-resilience',
]);
const feature = (
	page: number,
	[id, name, original, text]: Text,
	titles: Readonly<Record<string, string>>,
): Feature => ({
	id,
	...editorialTitle(titles, id, name),
	original,
	page,
	text,
	...(featuresShownElsewhere.has(id) && { hideInPlayList: true }),
});
const ancestry = (
	page: number,
	id: string,
	name: string,
	original: string,
	type: string,
	texts: Text[],
	options: Pick<Ancestry, 'perks' | 'trainings'> = {},
): Ancestry => ({
	id,
	name,
	original,
	page,
	type,
	size: 'Médio',
	features: texts.map((entry) => feature(page, entry, traitTitles)),
	...options,
});

export const ancestries: Ancestry[] = [
	ancestry(23, 'human', 'Humano', 'Human', 'Humanoide', [
		[
			'aptitude',
			'Aptidão',
			'Aptitude',
			'Ganhe um talento de sua escolha para o qual cumpra os pré-requisitos e um treinamento de sua escolha.',
		],
		[
			'strong-potential',
			'Grande potencial',
			'Strong Potential',
			'Aumente um atributo de sua escolha em 1, até o máximo de 7.',
		],
	]),
	ancestry(
		24,
		'dwarf',
		'Anão',
		'Dwarf',
		'Humanoide',
		[
			[
				'darksight',
				'Visão no escuro',
				'Darksight',
				`Você ganha o talento ${perkTitles.infravision}.`,
			],
			[
				'sturdy',
				'Robusto',
				'Sturdy',
				'Você tem Vantagem nos testes de resistência contra ficar Amedrontado, Enjoado ou ser Empurrado.',
			],
			[
				'dwarf-tough',
				'Resistente',
				'Tough',
				`Você ganha o talento ${perkTitles.tough}.`,
			],
		],
		{ perks: ['infravision', 'tough'] },
	),
	ancestry(
		24,
		'elf',
		'Elfo',
		'Elf',
		'Feérico',
		[
			[
				'ascendancy',
				'Ascendência',
				'Ascendancy',
				'Você é treinado em Detecção e em mais uma perícia de sua escolha.',
			],
			[
				'elven-eyes',
				'Olhos élficos',
				'Elven Eyes',
				'Você tem Vantagem nos testes de Detecção baseados na visão.',
			],
			[
				'naturally-attuned',
				'Sintonia natural',
				'Naturally Attuned',
				'Você conhece um feitiço de sua escolha e pode conjurá-lo com uma perícia de sua escolha. Uma vez por rodada, pode conjurá-lo com desconto de 1 Mana na forma de entrega.',
			],
		],
		{ trainings: ['detect'] },
	),
	ancestry(
		25,
		'halfling',
		glossary.people.halfling,
		'Halfling',
		'Humanoide',
		[
			[
				'fearless',
				'Destemido',
				'Fearless',
				'Você pode rerrolar um teste de resistência de Vontade fracassado contra ficar Amedrontado uma vez por teste de resistência.',
			],
			[
				'nimble',
				'Ágil',
				'Nimble',
				`Você ganha o talento ${perkTitles.skirmisher} e ignora Desvantagem nos testes de resistência de Reflexos.`,
			],
			[
				'tricksy',
				'Astucioso',
				'Tricksy',
				'Quando recupera Sorte com um Descanso, ganha 1 ponto adicional de Sorte.',
			],
		],
		{ perks: ['skirmisher'] },
	),
	ancestry(25, 'draken', glossary.people.draken, 'Draken', 'Criptídeo', [
		[
			'breath-attack',
			'Sopro',
			'Breath Attack',
			`Para preparar o ${traitTitles['breath-attack']}, gaste uma ação. Em um turno posterior da mesma cena, você pode gastar uma ação ou abrir mão do movimento para exalar energia em um cone de 15 pés, causando 2d6! de dano. Use um teste de resistência de Fortitude ou de Vontade.`,
		],
		['scale', 'Escamas', 'Scale', 'Você tem +1 de Armadura.'],
		[
			'draconic-resilience',
			'Resiliência dracônica',
			'Draconic Resilience',
			'Você sofre metade do dano, arredondada para baixo, de um tipo à sua escolha entre ácido, frio, fogo e choque.',
		],
	]),
	ancestry(
		26,
		'goblin',
		'Goblin',
		'Goblin',
		'Criptídeo',
		[
			[
				'darksight',
				'Visão no escuro',
				'Darksight',
				`Você ganha o talento ${perkTitles.infravision}.`,
			],
			[
				'nimble',
				'Ágil',
				'Nimble',
				`Você ganha o talento ${perkTitles.skirmisher} e ignora Desvantagem nos testes de resistência de Reflexos.`,
			],
			[
				'scavenger',
				'Catador',
				'Scavenger',
				'Você tem Vantagem nos testes de resistência contra ficar Enjoado.',
			],
		],
		{ perks: ['infravision', 'skirmisher'] },
	),
	ancestry(
		26,
		'orc',
		'Orc',
		'Orc',
		'Criptídeo',
		[
			[
				'darksight',
				'Visão no escuro',
				'Darksight',
				`Você ganha o talento ${perkTitles.infravision}.`,
			],
			[
				'beefy',
				'Parrudo',
				'Beefy',
				`Você ganha o talento ${perkTitles.bully}.`,
			],
			[
				'hulking',
				'Colossal',
				'Hulking',
				'Para Agarrar e Empurrar, você conta como uma categoria de tamanho maior.',
			],
		],
		{ perks: ['infravision', 'bully'] },
	),
];

const heroClass = (
	page: number,
	id: string,
	name: string,
	original: string,
	trainings: string[],
	recommended: string[],
	texts: Text[],
	options: Partial<
		Pick<
			HeroClass,
			'perks' | 'perkChoice' | 'casting' | 'formulae' | 'slotsBonus'
		>
	> = {},
): HeroClass => ({
	id,
	name,
	original,
	page,
	trainings,
	recommended,
	features: texts.map((entry) => feature(page, entry, classFeatureTitles)),
	...options,
});

export const classes: HeroClass[] = [
	heroClass(
		29,
		'alchemist',
		'Alquimista',
		'Alchemist',
		['arcana', 'craft', 'medicine'],
		['alchemist', 'assassin'],
		[
			[
				'alchemy',
				'Alquimia',
				'Alchemy',
				'Escolha quatro fórmulas de itens alquímicos com valor de até 50 pratas cada. Para fabricar qualquer uma delas, você precisa apenas de 5 pratas em materiais e de ferramentas de alquimia equipadas.',
			],
			[
				'catalyze',
				'Catalisar',
				'Catalyze',
				`Você ganha o talento ${perkTitles['deft-hands']}. Pode fabricar itens alquímicos com a ação Usar. Fabricar com uma ação não conta como passar uma Jornada nessa atividade.`,
			],
		],
		{ perks: ['deft-hands'], formulae: { count: 4, maxSilver: 50 } },
	),
	heroClass(
		31,
		'barbarian',
		'Bárbaro',
		'Barbarian',
		['melee', 'survival'],
		['gladiator', 'warrior'],
		[
			[
				'rage',
				'Fúria',
				'Rage',
				'Quando sofre dano ou ataca um inimigo, você pode entrar em Fúria por 1 minuto. Em Fúria, os dados de dano dos seus ataques aumentam uma categoria e, se estiver sem armadura ou usando armadura leve, você reduz em 1 o dano recebido por dado de dano. O efeito termina antes se você acabar um turno sem ter atacado um inimigo ou sofrido dano desde o seu último turno.',
			],
			[
				'wrath',
				'Ira',
				'Wrath',
				`Você ganha o talento ${perkTitles.interceptor}. Também pode fazer o ataque desse talento contra um inimigo que realiza uma ação.`,
			],
		],
		{ perks: ['interceptor'] },
	),
	heroClass(
		33,
		'bard',
		'Bardo',
		'Bard',
		['finesse', 'influence', 'performance'],
		['musician'],
		[
			[
				'virtuoso',
				'Virtuose',
				'Virtuoso',
				'Gaste uma ação ou abra mão do movimento para escolher um benefício e fazer um teste de Atuação. Se passar, seu grupo recebe o benefício nesta rodada. Inspiração: bônus de d6 em rolagens de cura. Resolução: Vantagem nos testes de resistência. Valor: Vantagem nos testes de ataque e conjuração.',
			],
			[
				'well-versed',
				'Versado',
				'Well-Versed',
				'Você ignora os pré-requisitos de valor mínimo de atributo dos talentos e ganha um talento de sua escolha. Os demais pré-requisitos continuam valendo.',
			],
		],
		{ perkChoice: 'bard' },
	),
	heroClass(
		35,
		'dancer',
		'Dançarino',
		'Dancer',
		['finesse', 'performance'],
		['courtesan', 'musician'],
		[
			[
				'step-up',
				'Passo à frente',
				'Step Up',
				'Uma vez por rodada, quando se move, você pode fazer um teste de Finesse. Se passar, outro ser à sua escolha que possa vê-lo pode realizar imediatamente uma ação extra.',
			],
			[
				'footloose',
				'Pés livres',
				'Footloose',
				`Você ganha o talento ${perkTitles['fallaway-reverse']}. Ao fazer um teste de resistência de Reflexos, role dois d20 e use o resultado maior.`,
			],
		],
		{ perks: ['fallaway-reverse'] },
	),
	heroClass(
		37,
		'druid',
		'Druida',
		'Druid',
		['mysticism', 'survival'],
		['hermit'],
		[
			[
				'primal-mystic',
				'Místico primal',
				'Primal Mystic',
				`Conjure com Sobrevivência. Aprenda dois feitiços, um deles obrigatoriamente ${spellTitles.polymorph}. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de conjuração é 2 (1 mais metade do seu nível, arredondada para cima).`,
			],
			[
				'feral-shift',
				'Mudança feral',
				'Feral Shift',
				`Você ganha o talento ${perkTitles.shapechanger}. Ao conjurar ${spellTitles.polymorph} sobre si, você também pode realizar uma ação da fera.`,
			],
		],
		{
			perks: ['shapechanger'],
			casting: {
				skill: 'survival',
				spells: 2,
				mana: 2,
				castMax: 2,
				requiredSpell: 'polymorph',
			},
		},
	),
	heroClass(
		39,
		'fighter',
		'Guerreiro',
		'Fighter',
		['melee', 'ranged'],
		['gladiator', 'knight', 'warrior', 'watchman'],
		[
			[
				'fighting-style',
				'Estilo de combate',
				'Fighting Style',
				'Você ganha um talento que tenha como pré-requisito treinamento em Briga, Finesse, Armas Brancas ou Pontaria. Cumpra um desses requisitos de treinamento e ignore os demais pré-requisitos do talento.',
			],
			[
				'momentum',
				'Ímpeto',
				'Momentum',
				'Se passar em um teste de resistência contra um ataque inimigo ou reduzir o dano dele a 0, seu próximo ataque até o fim do seu turno tem Vantagem.',
			],
		],
		{ perkChoice: 'fighter' },
	),
	heroClass(
		41,
		'gunslinger',
		'Pistoleiro',
		'Gunslinger',
		['detect', 'ranged'],
		['bounty-hunter', 'tinker'],
		[
			[
				'deadeye',
				'Mira letal',
				'Deadeye',
				'Depois de realizar um ataque à distância, os seus ataques seguintes à distância têm o limiar de crítico no d20 reduzido em 1. O efeito acumula até três vezes. Ele zera ao fim do seu turno caso você não tenha acertado nenhum ataque à distância desde o início do seu turno anterior.',
			],
			[
				'shooting-irons',
				'Armas em punho',
				'Shooting Irons',
				`Você ganha o talento ${perkTitles['quick-draw']}. Uma vez por rodada, pode responder a um ataque que acertaria com um ataque à distância. Se passar no teste, reduza o dano do ataque do alvo pelo dano do seu próprio ataque.`,
			],
		],
		{ perks: ['quick-draw'] },
	),
	heroClass(
		43,
		'hunter',
		'Caçador',
		'Hunter',
		['melee', 'ranged', 'survival'],
		['scout', 'warrior'],
		[
			[
				'hunters-mark',
				'Marca do caçador',
				'Hunter’s Mark',
				'Ao atacar um alvo ou abrir mão do movimento, você pode declará-lo sua Marca até declarar uma nova. Contra sua Marca, armas com a propriedade Afiada ou Brutal também recebem a outra propriedade e você causa um crítico se um bônus elevar o resultado acima da sua faixa de crítico. Em testes para rastrear a Marca, role dois d20 e use o maior.',
			],
			[
				'survivalist',
				'Sobrevivencialista',
				'Survivalist',
				'Você ganha um talento que exija treinamento em Sobrevivência, ignorando os demais pré-requisitos. Você tem Vantagem nos testes de rastrear, navegar e resistir a temperaturas extremas. Pode coletar ao viajar em ritmo normal.',
			],
		],
		{ perkChoice: 'hunter' },
	),
	heroClass(
		45,
		'luminary',
		glossary.people.luminary,
		'Luminary',
		['influence', 'mysticism'],
		['devout'],
		[
			[
				'theurgy',
				'Teurgia',
				'Theurgy',
				`Conjure com Misticismo. Aprenda quatro feitiços, um deles obrigatoriamente ${spellTitles.life}. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de conjuração é 3 (2 mais seu nível).`,
			],
			[
				'radiant-healer',
				'Cura radiante',
				'Radiant Healer',
				`Você ganha o talento ${perkTitles['assured-healer']}. Além disso, as rolagens de cura dos seus feitiços também podem explodir no maior resultado do dado.`,
			],
		],
		{
			perks: ['assured-healer'],
			casting: {
				skill: 'mysticism',
				spells: 4,
				mana: 4,
				castMax: 3,
				requiredSpell: 'life',
			},
		},
	),
	heroClass(
		47,
		'magus',
		glossary.people.magus,
		'Magus',
		['arcana', 'melee'],
		['knight', 'gladiator', 'warrior'],
		[
			[
				'arcanum',
				'Arcano',
				'Arcanum',
				`Você ganha o talento ${perkTitles.gish} e conjura com Arcanismo. Aprenda dois feitiços, um deles obrigatoriamente com base de dano. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de conjuração é 2 (1 mais metade do seu nível, arredondada para cima).`,
			],
			[
				'enspell',
				'Enfeitiçar',
				'Enspell',
				'Você pode manter uma conjuração de Imbuir continuamente na sua arma e pode abrir mão do movimento para trocar o feitiço.',
			],
		],
		{
			perks: ['gish'],
			casting: {
				skill: 'arcana',
				spells: 2,
				mana: 2,
				castMax: 2,
				damageBase: true,
			},
		},
	),
	heroClass(
		49,
		'merchant',
		'Mercador',
		'Merchant',
		['craft', 'finesse', 'influence'],
		['blacksmith', 'cook', 'tinker'],
		[
			[
				'deep-pockets',
				'Bolsos fundos',
				'Deep Pockets',
				`Você ganha o talento ${perkTitles['deft-hands']} e recebe 2 espaços extras para itens no nível 1.`,
			],
			[
				'gold-sink',
				'Transmutação mercantil',
				'Gold Sink',
				'Com a ação Usar, coloque itens que não sejam Relíquias Lendárias dentro de um recipiente. Escolha um item de valor igual ou menor que o valor total dos itens depositados. O item escolhido surge no lugar dos originais. Se o valor do item escolhido exceder 1 ouro, gaste 1 ponto de Sorte.',
			],
		],
		{ perks: ['deft-hands'], slotsBonus: 2 },
	),
	heroClass(
		51,
		'pugilist',
		'Pugilista',
		'Pugilist',
		['brawl', 'influence'],
		['brawler', 'monk'],
		[
			[
				'fisticuffs',
				'Punhos prontos',
				'Fisticuffs',
				`Você ganha o talento ${perkTitles['dusted-knuckle']}. Suas armas de Briga equipadas têm a propriedade Brutal. Quando resolve um dado de dano da sua arma de Briga, escolha: aumente seus dados de dano seguintes de Briga em uma categoria até o início do seu turno ou Agarre ou Empurre o alvo, se puder fazê-lo.`,
			],
			[
				'rope-a-dope',
				'Jogo de cordas',
				'Rope-a-Dope',
				'Se não sofrer dano de um ataque de um inimigo Imediato, você pode imediatamente fazer um ataque ou mover-se 5 pés sem gastar velocidade.',
			],
		],
		{ perks: ['dusted-knuckle'] },
	),
	heroClass(
		53,
		'revelator',
		glossary.people.revelator,
		'Revelator',
		['leadership', 'melee'],
		['knight', 'warrior'],
		[
			[
				'righteous',
				'Justo',
				'Righteous',
				`Você ganha o talento ${perkTitles.gish} e conjura com Liderança. Aprenda dois feitiços, um deles obrigatoriamente com base de dano. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de conjuração é 2 (1 mais metade do seu nível, arredondada para cima).`,
			],
			[
				'nimbus',
				'Nimbo',
				'Nimbus',
				'Você pode manter uma conjuração de Imbuir continuamente na sua arma e tem desconto de 1 Mana na forma de entrega Aura.',
			],
		],
		{
			perks: ['gish'],
			casting: {
				skill: 'leadership',
				spells: 2,
				mana: 2,
				castMax: 2,
				damageBase: true,
			},
		},
	),
	heroClass(
		55,
		'rogue',
		'Ladino',
		'Rogue',
		['ranged', 'finesse', 'sneak'],
		['assassin', 'conman', 'investigator', 'scout'],
		[
			[
				'sneak-attack',
				'Ataque furtivo',
				'Sneak Attack',
				'A primeira vez em cada turno que acertar um ataque com Vantagem usando uma arma de Finesse, Afiada ou à distância, cause 1d4 de dano extra e ignore 1 de Armadura. A quantidade de d4 e de Armadura ignorada é seu nível dividido por 3, arredondado para cima.',
			],
			[
				'infiltrator',
				'Infiltrador',
				'Infiltrator',
				`Você ganha o talento ${perkTitles.resourceful} e tem Vantagem nos testes para preparar uma emboscada e contra armadilhas das quais tem conhecimento.`,
			],
		],
		{ perks: ['resourceful'] },
	),
	heroClass(
		57,
		'sorcerer',
		'Feiticeiro',
		'Sorcerer',
		['arcana', 'influence'],
		['mage', 'occultist'],
		[
			[
				'glamour',
				'Encanto inato',
				'Glamour',
				'Conjure com Influência. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de conjuração é 3 (2 mais seu nível).',
			],
			[
				'tap',
				'Drenagem vital',
				'Tap',
				`Você ganha o talento ${perkTitles['vehement-magic']}. Pode gastar PV como Mana, reduzindo também seus PV máximos pelo mesmo valor até Descansar. Se morrer por essa redução, a conjuração ainda é resolvida e seu corpo é vaporizado.`,
			],
		],
		{
			perks: ['vehement-magic'],
			casting: { skill: 'influence', spells: 4, mana: 4, castMax: 3 },
		},
	),
	heroClass(
		59,
		'vanguard',
		'Vanguarda',
		'Vanguard',
		['brawl', 'melee'],
		['sentinel'],
		[
			[
				'crowd-control',
				'Controle de multidão',
				'Crowd Control',
				'Sem gastar ação, tente Empurrar um alvo Imediato quando ele se mover para perto o bastante para ficar Imediato a você ou quando você rolar um dado de dano de uma arma com Defesa. No mesmo turno, você pode mover-se enquanto empurra esses alvos à sua frente. Se empurrar um alvo para um espaço ocupado, o alvo e o ocupante sofrem o dano da sua arma.',
			],
			[
				'stalwart',
				'Baluarte',
				'Stalwart',
				`Você ganha o talento ${perkTitles.protector}. Quando faz a ação Preparar, pode usar a ação ou o movimento preparado até o fim do seu próximo turno.`,
			],
		],
		{ perks: ['protector'] },
	),
	heroClass(
		61,
		'witch',
		'Bruxa',
		'Witch',
		['craft', 'mysticism'],
		['fortune-teller', 'mage'],
		[
			[
				'occultist',
				'Ocultista',
				'Occultist',
				'Ganhe um talento com o pré-requisito de treinamento em Misticismo, cumprindo os demais requisitos do talento. Conjure com Misticismo. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de conjuração é 3 (2 mais seu nível).',
			],
			[
				'hex',
				'Malefício',
				'Hex',
				'Quando o efeito de um feitiço seu afeta inimigos, você pode amaldiçoar um dos inimigos visados. O efeito fica ativo continuamente sem manter Concentração até você amaldiçoar um novo alvo, encerrar o efeito ou morrer.',
			],
		],
		{
			perkChoice: 'witch',
			casting: { skill: 'mysticism', spells: 4, mana: 4, castMax: 3 },
		},
	),
	heroClass(
		63,
		'wizard',
		'Mago',
		'Wizard',
		['arcana', 'craft', 'mysticism'],
		['astronomer', 'mage'],
		[
			[
				'spellcaster',
				'Conjurador',
				'Spellcaster',
				'Conjure com Arcanismo. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de conjuração é 3 (2 mais seu nível).',
			],
			[
				'page-master',
				'Mestre das páginas',
				'Page Master',
				`Você ganha o talento ${perkTitles.bookworm}. Pode gastar um dado de Estudo para aprender um feitiço pela Jornada.`,
			],
		],
		{
			perks: ['bookworm'],
			casting: { skill: 'arcana', spells: 4, mana: 4, castMax: 3 },
		},
	),
];

const stat = (id: StatId, min: number): Requirement => ({
	kind: 'stat',
	stat: id,
	min,
});
const training = (...any: string[]): Requirement => ({ kind: 'training', any });
const spell = (...any: string[]): Requirement => ({ kind: 'spell', any });

const perk = (
	page: number,
	entry: Text,
	requires: Requirement[],
	repeat?: Perk['repeat'],
	choice?: Perk['choice'],
): Perk => {
	const title = feature(page, entry, perkTitles);
	const former = formerPerkTitles[title.id];
	if (former) title.aliases = [...new Set([...(title.aliases ?? []), ...former])];
	return { ...title, requires, ...(repeat && { repeat }), ...(choice && { choice }) };
};

export const perks: Perk[] = [
	{
		id: 'natural-instinct', name: 'Instinto Natural', original: 'Natural Instinct', page: 0, homebrew: true,
		requires: [training('survival'), stat('awareness', 4)],
		text: 'Ao fazer um teste de perícia para obter informações a partir de sinais físicos ou naturais, como rastros, corpos, cheiros, animais ou o terreno, você pode gastar 1 Sorte para usar Sobrevivência no lugar da perícia original.',
		englishText: 'When making a Skill Check to learn something from physical or natural signs, such as tracks, bodies, smells, animals, or terrain, you may spend 1 Luck to use Survival instead of the original Skill.',
	},
	perk(
		64,
		[
			'abjurer',
			'Abjurador',
			'Abjurer',
			`Enquanto mantiver Concentração em ${spellTitles.ward} com outro ser como alvo, você também recebe os benefícios do feitiço.`,
		],
		[spell('ward')],
	),
	perk(
		64,
		[
			'advancement',
			'Aprimoramento',
			'Advancement',
			'Aumente um atributo de sua escolha em 1, até o máximo de 7. Você pode pegar esse talento mais de uma vez.',
		],
		[{ kind: 'chosen-stat' }],
		'unlimited',
		'attribute',
	),
	perk(
		64,
		[
			'akimbo-trigger',
			'Gatilhos duplos',
			'Akimbo Trigger',
			'Ao empunhar duas armas à distância de uma mão, seus ataques à distância ignoram o Desvantagem por visar alvos Imediatos.',
		],
		[stat('awareness', 4), training('ranged')],
	),
	perk(
		64,
		[
			'ambusher',
			'Emboscador',
			'Ambusher',
			'Você tem Vantagem nos ataques que iniciam o combate e nos ataques contra seres que ainda não agiram nesse combate.',
		],
		[stat('awareness', 4), training('sneak')],
	),
	perk(
		64,
		[
			'animal-companion',
			'Companheiro animal',
			'Animal Companion',
			'Durante uma Jornada, dome e treine uma Fera não hostil com quantidade de DV igual ou inferior ao seu nível para que ela o acompanhe. Comande-a gastando sua ação ou abrindo mão do movimento. Sem comando, ela ataca seus inimigos por instinto. Ela usa sua perícia Sobrevivência nos testes. Você pode ter somente um companheiro assim por vez.',
		],
		[stat('presence', 4), training('leadership'), training('survival')],
	),
	perk(
		64,
		[
			'arcane-artisan',
			'Artesão arcano',
			'Arcane Artisan',
			'Ao fabricar, você pode complementar os materiais em 5 pratas por ponto de Mana gasto. Também pode realizar um ritual de 10 minutos para desmontar magicamente um item que não seja relíquia, ocupe até dois espaços e valha pelo menos 5 pratas. Toque-o durante todo o ritual. O item vira 5 pratas em materiais por espaço que ocupava.',
		],
		[spell(), training('arcana'), training('craft')],
	),
	perk(
		64,
		[
			'archaeologist',
			'Arqueólogo',
			'Archaeologist',
			'Você tem Vantagem nos testes de perícia e de resistência contra armadilhas. Se for afetado por uma maldição, pode fazer um teste de resistência de Vontade para tentar quebrar imediatamente o controle que ela exerce sobre você.',
		],
		[stat('reason', 4), training('craft')],
	),
	perk(
		64,
		[
			'assured-healer',
			'Cura garantida',
			'Assured Healer',
			'As rolagens de cura dos seus feitiços explodem ao tirar 1.',
		],
		[spell('life')],
	),
	perk(
		64,
		[
			'athame',
			'Adaga ritual',
			'Athame',
			'Faça um ritual de 10 minutos com uma adaga para torná-la sua adaga ritual até realizar o ritual novamente. Ela se torna uma relíquia e pode ser seu Foco. Quando vinculada, seu poder Lealdade a faz voltar magicamente à sua mão após ser arremessada para atacar. Vincule-se à relíquia em um ritual de 10 minutos com ela. Cada relíquia só pode estar vinculada a um ser por vez e você pode se vincular a até três relíquias.',
		],
		[training('arcana', 'mysticism')],
	),
	perk(
		64,
		[
			'beat-rush',
			'Investida violenta',
			'Beat Rush',
			'Ao fazer a ação Correr, você também pode fazer um ataque com uma arma de Briga.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		67,
		[
			'bookworm',
			'Rato de biblioteca',
			'Bookworm',
			'Você ganha um dado de Estudo adicional quando Estuda. Cada dado de Estudo é um d6 que você pode gastar para obter Vantagem em uma rolagem de d20 nas próximas quatro Jornadas. Você pode pegar esse talento mais de uma vez.',
		],
		[stat('reason', 4)],
		'unlimited',
	),
	perk(
		67,
		[
			'bravado',
			'Bravata',
			'Bravado',
			'Se o alvo Imediato do seu ataque não estiver Imediato a nenhum dos próprios aliados, ele conta como Flanqueado para os seus ataques. Aplique Vulnerável ao alvo para esses ataques e cause 2 de dano a mais ao acertar.',
		],
		[training('brawl', 'finesse', 'melee')],
	),
	perk(
		67,
		[
			'briar-healer',
			'Cura espinhosa',
			'Briar Healer',
			`Se o alvo de um feitiço ${spellTitles.life} no qual você mantém Concentração sofrer dano de um ataque de Armas Brancas, o atacante sofre 1d6 de dano.`,
		],
		[spell('life')],
	),
	perk(
		67,
		[
			'bully',
			'Brutamontes',
			'Bully',
			'Você tem Vantagem em testes para Agarrar ou Empurrar alvos menores. Pode usar um ser do seu tamanho ou menor como arma de Briga de duas mãos com Defesa e dano de 1d4. Ao acertar, cause esse dano ao alvo e ao ser usado como arma. Se reduzir dano com Defesa usando esse ser, ele ainda sofre o dano integral. Seus ataques com o ser mantêm o agarrão.',
		],
		[stat('might', 7), training('brawl')],
	),
	perk(
		67,
		[
			'cardistry',
			'Cartomagia',
			'Cardistry',
			'Você pode usar um baralho como Foco e atacar com as cartas usando sua perícia de conjuração. As cartas atacam como adagas: alcance Imediato, empunhadura de uma mão, 1d4 de dano e propriedades Afiada e Arremessável. Elas são repostas magicamente depois de usadas.',
		],
		[spell(), stat('dexterity', 4)],
	),
	perk(
		67,
		[
			'cat-like-reflexes',
			'Reflexos felinos',
			'Cat-Like Reflexes',
			'Você sofre metade do dano de queda e pode se levantar gastando 5 pés de velocidade.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		67,
		[
			'celestial-illuminator',
			'Iluminação celestial',
			'Celestial Illuminator',
			'Você pode fazer a luz dos feitiços que conjura ser luar ou luz solar.',
		],
		[spell('light')],
	),
	perk(
		68,
		[
			'check-hook',
			'Gancho de bloqueio',
			'Check Hook',
			'Uma vez por rodada, quando um inimigo Imediato se mover ou atacar, você pode fazer um ataque com uma arma de Briga sem gastar ação.',
		],
		[stat('dexterity', 4), training('brawl')],
	),
	perk(
		68,
		[
			'chicanery',
			'Trapaça',
			'Chicanery',
			'Quando falha em um teste, a falha não alerta seres da sua presença nem avança relógios de progresso.',
		],
		[stat('dexterity', 4), training('sneak')],
	),
	perk(
		68,
		[
			'climber',
			'Escalador',
			'Climber',
			'Você ganha Escalada. Ignore terreno difícil causado por escalada.',
		],
		[stat('dexterity', 4)],
	),
	perk(
		68,
		[
			'conjurer',
			'Invocador',
			'Conjurer',
			'Em um ritual de 10 minutos, determine a invocação: um ser com quantidade de DV igual ou inferior ao seu nível. Use a ação Conjurar para invocá-lo e gaste Mana igual à quantidade de DV. Comande-o com sua ação ou abrindo mão do movimento. Ele usa sua perícia de conjuração para testes de perícia e de resistência. Você tem de manter Concentração nele gastando 1 Mana por turno, ou ele é banido. Se cair a 0 PV, ele é banido. Habilidades com recarga ou usos limitados não recarregam ao banir e invocar o mesmo perfil de criatura.',
		],
		[training('arcana', 'influence', 'mysticism')],
	),
	perk(
		68,
		[
			'cross-counter',
			'Revide cruzado',
			'Cross Counter',
			'Uma vez por rodada, você pode escolher falhar no teste de resistência de Reflexos contra o ataque de um ser Imediato para fazer um ataque contra ele.',
		],
		[stat('might', 7), training('brawl', 'melee')],
	),
	perk(
		68,
		[
			'cryptozoologist',
			'Criptozoólogo',
			'Cryptozoologist',
			'Escolha um tipo de ser. Gaste uma ação ou abra mão do movimento para gastar um dado de Estudo. Os seres desse tipo ficam Fracos contra a próxima instância de dano que você causar nesta rodada. Você pode pegar esse talento mais de uma vez para escolher outros tipos de ser.',
		],
		[stat('awareness', 4), training('mysticism'), training('survival')],
		'unlimited',
		'being-type',
	),
	perk(
		68,
		[
			'deft-hands',
			'Mãos hábeis',
			'Deft Hands',
			'Você pode abrir mão do movimento para fazer a ação Usar.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		68,
		[
			'diplomat',
			'Diplomata',
			'Diplomat',
			'Uma vez por Jornada, se passar por 10 ou mais em um teste de Liderança para negociar uma trégua ou encerrar o combate pacificamente, ganhe um dado de Estudo.',
		],
		[stat('presence', 4), training('leadership')],
	),
	perk(
		68,
		[
			'drunken-master',
			'Mestre bêbado',
			'Drunken Master',
			'Você pode atacar com armas Improvisadas usando Briga ou Finesse. Use o perfil de uma arma convencional comparável. A arma improvisada quebra em uma rolagem de dano de 1.',
		],
		[training('brawl', 'finesse')],
	),
	perk(
		68,
		[
			'dusted-knuckle',
			'Punhos de ferro',
			'Dusted Knuckle',
			'Você pode usar d4! para o dano das armas de Briga.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		68,
		[
			'endless-stamina',
			'Vigor sem fim',
			'Endless Stamina',
			'A Fadiga não impede que você faça a ação Correr. Uma vez por dia, você pode remover 1 ponto de Fadiga durante uma Pausa.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		68,
		[
			'esoteric-recall',
			'Memória esotérica',
			'Esoteric Recall',
			'Gaste uma ação ou abra mão do movimento para trocar um dos seus feitiços conhecidos. Para usar essa habilidade novamente, você precisa Descansar ou ganhar 1 ponto de Fadiga.',
		],
		[spell(), training('arcana', 'mysticism')],
	),
	perk(
		68,
		[
			'extrovert',
			'Extrovertido',
			'Extrovert',
			'Uma vez por Jornada, se passar por 10 ou mais em um teste social de Influência ou se conhecer uma pessoa amistosa, ganhe um dado de Estudo.',
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		68,
		[
			'fallaway-reverse',
			'Contrapasso',
			'Fallaway Reverse',
			'Se tirar um crítico em um teste de resistência contra um ataque de Armas Brancas, o atacante fica Caído.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		68,
		[
			'familiar',
			'Familiar',
			'Familiar',
			'Com um ritual de 10 minutos, invoque um familiar: qualquer ser Pequeno com 1 DV. Controle-o gastando sua ação ou abrindo mão do movimento. Ele usa sua perícia de conjuração para testes. Você pode conjurar a partir do familiar como se o feitiço partisse de você. O familiar é banido se cair a 0 PV ou se você repetir o ritual para criar outro familiar.',
		],
		[training('arcana', 'mysticism')],
	),
	perk(
		69,
		[
			'favors-the-bold',
			'A Sorte favorece os ousados',
			'Favors the Bold',
			'Se gastar Sorte para dar um bônus a um teste que passaria mesmo sem o bônus, recupere a Sorte gasta.',
		],
		[stat('luck', 7)],
	),
	perk(
		69,
		[
			'fluid-motion',
			'Movimento fluido',
			'Fluid Motion',
			'Durante seu movimento, você pode caminhar sobre líquidos ou pelas paredes. Se terminar o movimento fora de solo firme, afunde ou caia.',
		],
		[stat('dexterity', 7)],
	),
	perk(
		69,
		[
			'gish',
			'Lâmina arcana',
			'Gish',
			'Você pode usar armas como Focos de conjuração.',
		],
		[spell(), training('melee', 'ranged')],
	),
	perk(
		69,
		[
			'grim-harvest',
			'Colheita sombria',
			'Grim Harvest',
			'Quando um dos seus feitiços matar um inimigo que não seja Artificial nem Morto-vivo, recupere PV iguais ao dano do feitiço.',
		],
		[spell('raise')],
	),
	perk(
		69,
		[
			'guardian-angel',
			'Anjo da guarda',
			'Guardian Angel',
			'Uma vez por rodada, se um inimigo escolher um aliado seu como alvo, você pode gastar 1 ponto de Sorte para atacar o inimigo. Se acertar, o aliado tem Vantagem no teste de resistência.',
		],
		[stat('awareness', 4), training('melee', 'ranged')],
	),
	perk(
		69,
		[
			'harmonic-resonance',
			'Ressonância harmônica',
			'Harmonic Resonance',
			'Você pode usar um instrumento musical como Foco. Quando o usa, tem desconto de 1 Mana nas formas de aplicação Aura e Cone, desde que o feitiço não seja conjurado para causar dano.',
		],
		[spell(), training('performance')],
	),
	perk(
		69,
		[
			'heavy-arms',
			'Armas pesadas',
			'Heavy Arms',
			'Quando tirar 1 ou 2 em um dado de dano de uma única arma empunhada com duas mãos, você pode rerrolá-lo. Se fizer um ataque de Armas Brancas com duas mãos e rolar 10 acima da sua dificuldade, pode Empurrar o alvo como parte do ataque.',
		],
		[stat('might', 7), training('melee')],
	),
	perk(
		69,
		[
			'heightened-cognition',
			'Cognição aguçada',
			'Heightened Cognition',
			'Você pode gastar um dado de Estudo para passar em um teste de Detecção, Misticismo ou Sobrevivência que tenha falhado.',
		],
		[stat('awareness', 7)],
	),
	perk(
		69,
		[
			'heightened-intellect',
			'Intelecto aguçado',
			'Heightened Intellect',
			'Você pode gastar um dado de Estudo para passar em um teste de Arcanismo, Ofício ou Medicina que tenha falhado.',
		],
		[stat('reason', 7)],
	),
	perk(
		69,
		[
			'heightened-magnetism',
			'Magnetismo aguçado',
			'Heightened Magnetism',
			'Você pode gastar 1 ponto de Sorte para passar em um teste de Influência, Liderança ou Atuação que tenha falhado.',
		],
		[stat('presence', 7)],
	),
	perk(
		69,
		[
			'ice-knife',
			'Lâmina de gelo',
			'Ice Knife',
			'Objetos de gelo que você cria com Congelar duram até 1 minuto sem exigir Concentração.',
		],
		[spell('freeze')],
	),
	perk(
		69,
		[
			'impersonator',
			'Imitador',
			'Impersonator',
			'Você pode imitar sem falhas a voz de qualquer humanoide que já tenha ouvido falar.',
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		69,
		[
			'infesting-burst',
			'Explosão infestante',
			'Infesting Burst',
			`Quando cria um Morto-vivo com ${spellTitles.raise}, você pode escolher reanimá-lo como Zumbi explosivo. Esse Morto-vivo Médio tem 3 DV, 13 PV, velocidade de 20 pés, Moral 12, Visão no escuro e Armadura 0. É imune a veneno e às condições Em Fúria, Enfeitiçado, Confuso, Fadiga, Amedrontado, Enjoado e Sufocando. Explodir é uma ação em Aura a alcance Próximo com teste de resistência de Reflexos que causa 7 (2d6) de dano. O alvo deve passar num teste de resistência de Fortitude ou fica Enjoado (dano Cd4). O zumbi morre ao explodir. Ele não pode se mover ou visar através de linhas de sal ou em áreas iluminadas pela luz solar. Sob o sol, fica Incapacitado e Em Chamas (d8). Seus PV não caem abaixo de 1, salvo por dano de um crítico, de uma fonte à qual tenha fraqueza ou sob luz solar. Consulte também as regras de ${spellTitles.raise}, como Fraqueza contra armas prateadas e o controle durante a Concentração.`,
		],
		[spell('raise')],
	),
	perk(
		69,
		[
			'infravision',
			'Infravisão',
			'Infravision',
			'Você consegue enxergar na escuridão.',
		],
		[stat('awareness', 4), training('detect')],
	),
	perk(
		69,
		[
			'inspiring-presence',
			'Presença inspiradora',
			'Inspiring Presence',
			'Gaste uma ação ou abra mão do movimento. Aliados que consigam vê-lo ou ouvi-lo e estejam em Fúria, Enfeitiçados, Confusos ou Amedrontados podem repetir o teste de resistência contra essas condições com Vantagem.',
		],
		[stat('presence', 4), training('leadership')],
	),
	perk(
		69,
		[
			'instant-weapon',
			'Arma instantânea',
			'Instant Weapon',
			'Quando cria uma arma com um feitiço, você pode fazer um ataque como parte da ação.',
		],
		[{ kind: 'object-spell' }],
	),
	perk(
		69,
		[
			'interceptor',
			'Interceptador',
			'Interceptor',
			'Uma vez por rodada, quando um inimigo ao seu alcance começar a se mover, você pode atacá-lo imediatamente uma vez com um ataque de Armas Brancas.',
		],
		[stat('awareness', 4), training('melee')],
	),
	perk(
		70,
		[
			'knife-juggler',
			'Malabarista de facas',
			'Knife Juggler',
			'Ao calcular a ocupação do inventário, trate armas Arremessáveis de uma mão como itens de 0 espaço. Seus ataques com elas não têm Desvantagem por visar até a distância Distante.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		70,
		[
			'limit-break',
			'Ruptura de limite',
			'Limit Break',
			'Quando seus PV caírem abaixo da metade, se você estiver sem Fadiga, pode imediatamente fazer uma ação e ganhar 1 ponto de Fadiga.',
		],
		[stat('might', 7)],
	),
	perk(
		70,
		[
			'mage-slayer',
			'Caçador de magos',
			'Mage Slayer',
			'Quando causa dano a um ser que mantém Concentração, os dados de dano podem explodir. Se superar a dificuldade do teste por 10 ou mais, a Concentração termina.',
		],
		[training('arcana', 'mysticism')],
	),
	perk(
		70,
		[
			'magical-secret',
			'Segredo mágico',
			'Magical Secret',
			'Aprenda um feitiço de sua escolha. Ao conjurá-lo, você pode usar Arcanismo, Influência ou Misticismo. Você pode pegar esse talento mais de uma vez.',
		],
		[training('arcana', 'influence', 'mysticism')],
		'unlimited',
		'spell',
	),
	perk(
		70,
		[
			'marksmanship',
			'Pontaria',
			'Marksmanship',
			'Os dados de dano das suas armas à distância aumentam uma categoria.',
		],
		[stat('awareness', 7), training('ranged')],
	),
	perk(
		70,
		[
			'master-artisan',
			'Mestre artesão',
			'Master Artisan',
			'Quando passa uma Jornada fabricando, ela conta como duas Jornadas de trabalho na fabricação do item.',
		],
		[stat('reason', 4), training('craft')],
	),
	perk(
		70,
		[
			'master-breaker',
			'Mestre arrombador',
			'Master Breaker',
			'Se falhar em um teste de Finesse para abrir uma fechadura, sua gazua não quebra e você tem Vantagem nos testes de resistência contra armadilhas acionadas pela tentativa.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		70,
		[
			'master-chef',
			'Mestre cozinheiro',
			'Master Chef',
			'Durante uma cena, use materiais no valor de 5 pratas para cozinhar 1d6+1 rações. Quem consumir uma durante uma Pausa recupera 1d6 PV. Depois de uma Jornada, elas funcionam como rações comuns.',
		],
		[stat('presence', 4), training('survival')],
	),
	perk(
		70,
		[
			'medic',
			'Socorrista',
			'Medic',
			'Como ação ou durante uma Pausa, cure um ser Imediato em PV iguais a 1d6 mais sua Percepção ou Razão, e remova a condição Cego ou Enjoado. Para usar como ação, passe em um teste de Medicina ou Sobrevivência. Um ser curado não pode ser afetado por essa habilidade novamente por uma Jornada.',
		],
		[training('medicine', 'survival')],
	),
	perk(
		70,
		[
			'medium',
			'Médium',
			'Medium',
			'Faça um ritual de 10 minutos para fazer ao mestre até três perguntas que só possam ser respondidas com “sim” ou “não”. O mestre responde com a verdade se possível. Depois desse ritual, complete uma missão antes de realizá-lo novamente.',
		],
		[stat('awareness', 4), training('mysticism')],
	),
	perk(
		70,
		[
			'mesmer',
			'Hipnotista',
			'Mesmer',
			'Quando superar por 10 ou mais a dificuldade do teste de conjuração ao deixar um alvo Enfeitiçado ou Amedrontado, você também pode escolher como o alvo agirá no turno seguinte: mover-se até metade da velocidade, atacar um alvo (inclusive a si mesmo) ou largar ou apanhar um item.',
		],
		[spell('charm', 'fear')],
	),
	perk(
		70,
		[
			'mithridatism',
			'Mitridatismo',
			'Mithridatism',
			'Você tem Vantagem nos testes de resistência contra ficar Enjoado e reduz o dano de veneno recebido em 2 por dado do efeito.',
		],
		[stat('might', 4), training('medicine')],
	),
	perk(
		70,
		[
			'mounted-combatant',
			'Combatente montado',
			'Mounted Combatant',
			'Você tem Vantagem nos testes para evitar cair de uma montaria. Montado, pode empunhar armas brancas de duas mãos ou Versáteis com uma mão e recebe os benefícios da empunhadura de duas mãos.',
		],
		[stat('might', 4), training('survival')],
	),
	perk(
		70,
		[
			'necromancer',
			'Necromante',
			'Necromancer',
			`Ao manter Concentração em ${spellTitles.raise}, escolha um Morto-vivo sob seu controle. Ele recupera PV iguais à metade do seu nível, arredondada para cima.`,
		],
		[spell('raise')],
	),
	perk(
		70,
		[
			'new-training',
			'Novo treinamento',
			'New Training',
			'Você ganha um treinamento de sua escolha. Você pode pegar esse talento mais de uma vez.',
		],
		[],
		'unlimited',
		'training',
	),
	perk(
		71,
		[
			'pack-mule',
			'Mula de carga',
			'Pack Mule',
			'Você ganha dois espaços para itens. Você pode pegar esse talento mais de uma vez.',
		],
		[stat('might', 4), training('brawl')],
		'unlimited',
	),
	perk(
		71,
		[
			'panache',
			'Estilo',
			'Panache',
			'Se acertar um ataque em um inimigo ao seu alcance, o próximo teste de resistência que fizer contra um ataque antes do seu próximo turno tem Vantagem.',
		],
		[stat('dexterity', 4), training('brawl', 'finesse', 'melee')],
	),
	perk(
		71,
		[
			'patience',
			'Paciência',
			'Patience',
			'Se encerrar o turno com uma arma de Briga, de Finesse ou do tipo Armas Brancas equipada e não a tiver usado para atacar ou conjurar, ela recebe a propriedade Defesa até o seu próximo turno ou até você rolar um dado de dano dela.',
		],
		[stat('might', 4), training('detect')],
	),
	perk(
		71,
		[
			'peerless-athlete',
			'Atleta incomparável',
			'Peerless Athlete',
			'No início do seu turno, você pode se levantar da condição Caído sem gastar ação. Você pode abrir mão do movimento para Saltar.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		71,
		[
			'perfect-parry',
			'Aparo perfeito',
			'Perfect Parry',
			'Se um ataque contra você não lhe causar dano, você pode desviá-lo para um alvo válido, inclusive o atacante, e rolar o dano novamente.',
		],
		[stat('dexterity', 7)],
	),
	perk(
		71,
		[
			'poisoner',
			'Envenenador',
			'Poisoner',
			'Ao atacar com sua arma equipada, você pode revesti-la com veneno.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		71,
		[
			'protector',
			'Protetor',
			'Protector',
			'Se um aliado Imediato for sofrer dano por falhar em um teste de resistência de Reflexos e você estiver com uma arma equipada com a propriedade Defesa, pode usar essa propriedade em favor dele.',
		],
		[stat('might', 4), training('melee')],
	),
	perk(
		71,
		[
			'provoker',
			'Provocador',
			'Provoker',
			'Use sua ação para intimidar ou provocar um inimigo que consiga vê-lo ou ouvi-lo. Faça um teste de Influência. Se passar, seus aliados têm Vantagem em todos os testes de resistência provocados pelos ataques desse inimigo até o início do próximo turno do seu grupo.',
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		71,
		[
			'quality-assurance',
			'Garantia de qualidade',
			'Quality Assurance',
			'Se gastar Mana em uma conjuração e o alvo não for afetado ou o teste de conjuração falhar, recupere metade da Mana gasta, arredondada para baixo.',
		],
		[spell()],
	),
	perk(
		71,
		[
			'quick-draw',
			'Saque rápido',
			'Quick Draw',
			'Quando começar um combate, você pode fazer um ataque à distância ou com uma arma Arremessável antes do primeiro turno. O ataque sofre Desvantagem se usar uma arma de duas mãos.',
		],
		[stat('awareness', 7), training('detect'), training('ranged')],
	),
	perk(
		71,
		[
			'rally',
			'Reagrupar',
			'Rally',
			'Uma vez por Jornada, use uma ação para elevar a moral dos aliados. Cada um ganha 1 ponto de Sorte e perde uma condição entre Enfeitiçado ou Amedrontado que o esteja afetando.',
		],
		[stat('presence', 4), training('leadership')],
	),
	perk(
		71,
		[
			'reanimator',
			'Reanimador',
			'Reanimator',
			`Faça um ritual de 10 minutos com o cadáver de um ser que não era Artificial nem Morto-vivo e cuja quantidade de DV era igual ou inferior ao seu nível. Ele se ergue sob seu controle até você repetir o ritual e usa seu Arcanismo, Ofício ou Misticismo para testes. Conforme ${spellTitles.raise}, ele mantém o perfil original e passa a ser um Morto-vivo com Visão no escuro, Imunidade a veneno e Fraqueza contra armas prateadas. Ele não pode ficar Enjoado. Ao fim do efeito, morre e não pode voltar pelo feitiço ${spellTitles.raise}. O procedimento para dar ordens por meio do ritual fica a cargo da mesa.`,
		],
		[training('craft'), training('arcana', 'mysticism')],
	),
	perk(
		71,
		[
			'resourceful',
			'Engenhoso',
			'Resourceful',
			'Gaste 1 ponto de Sorte para lembrar que colocou no seu inventário um item de até 50 pratas. O item sempre esteve lá. Faça isso gastando sua ação ou abrindo mão do movimento.',
		],
		[stat('luck', 4), training('craft')],
	),
	perk(
		71,
		[
			'ricochet',
			'Ricochete',
			'Ricochet',
			'Seus ataques com armas à distância e Arremessáveis podem visar ao redor de esquinas, desde que tenha visto ou ouvido o alvo na última rodada.',
		],
		[stat('awareness', 4), training('detect')],
	),
	perk(
		72,
		[
			'ritualist',
			'Ritualista',
			'Ritualist',
			'Uma vez por Jornada, você pode realizar um ritual de 10 minutos como uma ação.',
		],
		[training('arcana', 'mysticism')],
	),
	perk(
		72,
		[
			'sage',
			'Sábio',
			'Sage',
			'Gaste uma ação ou abra mão do movimento para dar um dos seus dados de Estudo a um aliado que possa vê-lo ou ouvi-lo.',
		],
		[stat('reason', 4), training('leadership')],
	),
	perk(
		72,
		[
			'salbenist',
			'Ungidor',
			'Salbenist',
			'Faça um ritual de 10 minutos com uma arma e um óleo. Até repetir o ritual, você pode usar Ofício para atacar com a arma e pode fazer o óleo revesti-la por vontade no seu turno, sem gastar ação ou consumir o óleo. Ela permanece revestida até dispensar o efeito ou revesti-la com outro óleo.',
		],
		[training('craft'), training('mysticism')],
	),
	perk(
		72,
		[
			'scout',
			'Batedor',
			'Scout',
			'Você pode coletar ou caçar enquanto passa uma Jornada viajando e não pode se perder durante a viagem. Você também ganha um dado de Estudo ao passar uma Jornada viajando.',
		],
		[stat('awareness', 4), training('detect'), training('survival')],
	),
	perk(
		72,
		[
			'second-wind',
			'Segundo fôlego',
			'Second Wind',
			'Uma vez por Jornada, gaste uma ação ou abra mão do movimento para recuperar PV iguais a 1d6 mais sua Força.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		72,
		[
			'secret-of-mana',
			'Segredo da Mana',
			'Secret of Mana',
			'Sua Mana máxima aumenta em 2 e seu limite de conjuração em 1. Você pode pegar esse talento mais de uma vez.',
		],
		[spell()],
		'unlimited',
	),
	perk(
		72,
		[
			'selfless',
			'Altruísta',
			'Selfless',
			'Uma vez por turno, quando um aliado Próximo sofrer dano, você pode sofrer o dano por ele. Esse dano não pode ser reduzido.',
		],
		[spell('bless')],
	),
	perk(
		72,
		[
			'sentinel',
			'Sentinela',
			'Sentinel',
			'Se você acertar com um ataque de Briga ou de Armas Brancas um inimigo ao seu alcance que poderia Agarrar, ele não pode se mover pelo resto do turno.',
		],
		[stat('might', 4), training('brawl', 'melee')],
	),
	perk(
		72,
		[
			'shapechanger',
			'Metamorfo',
			'Shapechanger',
			`Quando você é alvo da própria ${spellTitles.polymorph}, usa sua perícia de conjuração para as ações da forma assumida e não gasta Mana para manter a Concentração exigida por esse feitiço.`,
		],
		[spell('polymorph')],
	),
	perk(
		72,
		[
			'sharpshooter',
			'Atirador de elite',
			'Sharpshooter',
			'Abra mão do movimento para começar a manter Concentração nessa habilidade. A rolagem necessária para causar crítico nos seus ataques à distância diminui em 1 até você se mover.',
		],
		[stat('awareness', 7), training('ranged')],
	),
	perk(
		72,
		[
			'silver-tongued',
			'Língua de prata',
			'Silver Tongued',
			'A rolagem necessária para obter crítico nos testes sociais de Influência diminui em 1. Você pode pegar esse talento até quatro vezes. Uma vez por cena, se falhar em um teste social de Influência, você pode rerrolá-lo.',
		],
		[stat('presence', 7), training('influence')],
		4,
	),
	perk(
		72,
		[
			'situational-awareness',
			'Atenção situacional',
			'Situational Awareness',
			'Você tem Vantagem nos testes contra surpresa e ser Flanqueado não deixa você Vulnerável.',
		],
		[stat('awareness', 7), training('detect')],
	),
	perk(
		72,
		[
			'sixth-sense',
			'Sexto sentido',
			'Sixth Sense',
			'Você ignora a condição Cego para testes de perícia e de resistência que dependam da visão.',
		],
		[stat('awareness', 6), training('detect')],
	),
	perk(
		72,
		[
			'skirmisher',
			'Escaramuçador',
			'Skirmisher',
			'Sua penalidade de armadura nos testes de resistência de Reflexos diminui em 1 e sua velocidade aumenta em 5 pés. Você também pode atravessar espaços ocupados por seres. Você pode pegar esse talento até três vezes.',
		],
		[stat('dexterity', 4), training('finesse', 'melee')],
		3,
	),
	perk(
		72,
		[
			'snareroot-trapper',
			'Armadilheiro de raízes',
			'Snareroot Trapper',
			'Você pode manter uma conjuração de Brotar com a forma de entrega Glifo ativa sem manter Concentração. Essa conjuração não gasta Mana na forma de entrega.',
		],
		[spell('sprout')],
	),
	perk(
		72,
		[
			'steady-aim',
			'Mira firme',
			'Steady Aim',
			'No seu turno, seus ataques à distância causam +2 de dano contra alvos que não se moveram desde o seu último turno.',
		],
		[training('detect'), training('ranged')],
	),
	perk(
		73,
		[
			'storm-raiser',
			'Invocador de tempestades',
			'Storm Raiser',
			'Faça um ritual de 10 minutos para provocar ou encerrar tempestades a até 6 milhas por Cd4 Jornadas (role um d4 a cada Jornada e encerre o efeito quando sair 1).',
		],
		[stat('awareness', 4), training('mysticism')],
	),
	perk(
		73,
		[
			'strategist',
			'Estrategista',
			'Strategist',
			'Seus ataques contra inimigos Imediatos aos seus aliados têm Vantagem se o aliado não estiver Incapacitado. Você pode gastar uma ação ou abrir mão do movimento para fazer um teste de Liderança. Se passar, conceda esse Vantagem também a um aliado que possa vê-lo ou ouvi-lo.',
		],
		[stat('awareness', 4), training('leadership')],
	),
	perk(
		73,
		[
			'swimmer',
			'Nadador',
			'Swimmer',
			'Você ganha Natação e ignora terreno difícil causado por líquidos. Se já tem Natação, só começa a Sufocar depois de ficar uma cena inteira sem ar. Você pode pegar esse talento duas vezes.',
		],
		[stat('might', 4)],
		2,
	),
	perk(
		73,
		[
			'telepath',
			'Telepata',
			'Telepath',
			'Gaste uma ação ou abra mão do movimento para começar a manter Concentração nessa habilidade. Enquanto mantiver Concentração, você percebe por Telepatia seres capazes de pensar até a distância Distante.',
		],
		[stat('reason', 7)],
	),
	perk(
		73,
		[
			'tough',
			'Resistente',
			'Tough',
			'Seus PV máximos recebem bônus igual ao seu nível. Você pode pegar esse talento mais de uma vez.',
		],
		[stat('might', 7)],
		'unlimited',
	),
	perk(
		73,
		[
			'transvection',
			'Voo de objetos',
			'Transvection',
			`Quando conjura ${spellTitles.levitate} em um item, ele ganha velocidade de voo de 30 pés. A conjuração tem duração contínua e termina antes se você usar esse talento de novo.`,
		],
		[spell('levitate')],
	),
	perk(
		73,
		[
			'treads-lightly',
			'Passos leves',
			'Treads Lightly',
			'Sua velocidade aumenta em 5 pés. Terreno difícil não mágico não reduz sua velocidade, exceto água e superfícies verticais. Você não aciona armadilhas ao passar sobre elas. Você pode pegar esse talento mais de uma vez.',
		],
		[stat('dexterity', 4), training('sneak')],
		'unlimited',
	),
	perk(
		73,
		[
			'unfailing-guidance',
			'Orientação infalível',
			'Unfailing Guidance',
			`Seus aliados ignoram Desvantagem nos testes de resistência provocados pelo alvo do seu feitiço ${spellTitles.guide}.`,
		],
		[spell('guide')],
	),
	perk(
		73,
		[
			'ungarmax',
			'Ungarmax',
			'Ungarmax',
			`Aliados que você coloca em Fúria com ${spellTitles.apoplex} ganham bônus de +1 em cada dado de dano que causarem.`,
		],
		[spell('apoplex')],
	),
	perk(
		73,
		[
			'vehement-magic',
			'Magia veemente',
			'Vehement Magic',
			'As rolagens de dano de feitiços que você conjura explodem ao tirar 1.',
		],
		[spell()],
	),
	perk(
		73,
		[
			'vigilance',
			'Vigilância',
			'Vigilance',
			'Você pode Descansar sem dormir. Para remover Fadiga, continua precisando do Descanso normal.',
		],
		[stat('might', 4), training('detect')],
	),
	perk(
		73,
		[
			'vituperation',
			'Vitupério',
			'Vituperation',
			'Gaste sua ação ou abra mão do movimento para fazer um teste de Influência contra um inimigo com penalidade igual à Moral dele. Se passar, ele fica Vulnerável até o seu próximo turno ou até causar dano. Seres sem Moral não podem ser afetados.',
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		73,
		[
			'wander-the-wooded',
			'Andarilho da mata',
			'Wander the Wooded',
			'Terreno difícil natural não reduz sua velocidade e você tem Vantagem nos testes de resistência contra perigos naturais, como avalanches e calor extremo.',
		],
		[stat('dexterity', 4), training('survival')],
	),
	perk(
		73,
		[
			'water-walker',
			'Passos sobre a água',
			'Water Walker',
			'Você pode caminhar sobre a água.',
		],
		[spell('aqua')],
	),
	perk(
		73,
		[
			'witchsight',
			'Vista sobrenatural',
			'Witchsight',
			'Gaste sua ação ou abra mão do movimento para começar a manter Concentração nessa habilidade. Enquanto mantiver Concentração, você tem Visão plena e não é enganado por ilusões nem invisibilidade.',
		],
		[stat('awareness', 4), training('arcana', 'mysticism')],
	),
];
