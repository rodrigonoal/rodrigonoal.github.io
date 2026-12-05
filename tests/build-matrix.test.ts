import { describe, expect, it } from 'vitest';
import reference from '../docs/source-people.json';
import classReference from '../src/catalog/class-reference.json';
import { advanceLevel } from '../src/domain/advance';
import { deriveCharacter } from '../src/domain/character';
import { initialDecisions } from '../src/domain/choices';
import type { Decisions, PerkDecision, Skill } from '../src/domain/choices';
import type { LevelChoices } from '../src/domain/progress';
import { readCharacterBackup } from '../src/export/backup';
import { serializeSheet } from '../src/export/sheet';

// p. 20: printed arrays, kept independent of the engine catalog.
const arrays = [
	[5, 5, 5, 5, 3, 3],
	[6, 5, 5, 4, 3, 3],
	[6, 6, 4, 4, 3, 3],
	[6, 6, 5, 3, 3, 2],
	[7, 5, 4, 4, 3, 3],
	[7, 5, 5, 3, 3, 2],
	[7, 6, 4, 3, 3, 2],
	[7, 7, 3, 3, 2, 2],
];
const skills: Skill[] = [
	'detect',
	'melee',
	'brawl',
	'survival',
	'finesse',
	'ranged',
	'arcana',
	'influence',
	'sneak',
	'mysticism',
	'craft',
	'medicine',
	'leadership',
	'performance',
];
const printedSpell: Record<string, string> = {
	druid: 'polymorph',
	luminary: 'life',
};
const classPerks: Record<string, PerkDecision> = {
	bard: { id: 'bookworm' },
	fighter: { id: 'heavy-arms' },
	hunter: { id: 'animal-companion' },
	witch: { id: 'familiar' },
};
const requiredTraining: Partial<Record<string, Skill[]>> = {
	dwarf: ['detect'],
	halfling: ['melee'],
	goblin: ['detect', 'melee'],
	orc: ['detect', 'brawl'],
};
const fixedAttackSkills: Partial<Record<string, Skill>> = {
	druid: 'survival',
	luminary: 'mysticism',
	magus: 'arcana',
	revelator: 'leadership',
	sorcerer: 'influence',
	witch: 'mysticism',
	wizard: 'arcana',
};

type Ancestry = (typeof reference.ancestries)[number];
type HeroClass = (typeof reference.classes)[number];

function complete(
	ancestry: Ancestry,
	heroClass: HeroClass,
	array: number,
	usePack: boolean,
): Decisions {
	const [might, reason, dexterity, awareness, presence, luck] = arrays[array];
	const base = { might, dexterity, awareness, reason, presence, luck };
	const potential =
		ancestry.id === 'human' ? (reason === 7 ? 'luck' : 'reason') : '';
	const fixed = [
		...heroClass.trainings,
		...(ancestry.id === 'elf' ? ['detect'] : []),
	];
	const learningOrder = [
		...new Set([...(requiredTraining[ancestry.id] ?? []), ...skills]),
	].filter((skill) => !fixed.includes(skill));
	const hasAncestryTraining =
		ancestry.id === 'human' || ancestry.id === 'elf';
	const firstReasonSkill = Number(hasAncestryTraining);
	const reasonCount = Math.ceil(
		(reason + Number(potential === 'reason')) / 2,
	);
	const reasonSkills = learningOrder.slice(
		firstReasonSkill,
		firstReasonSkill + reasonCount,
	);
	const leftover = learningOrder.slice(firstReasonSkill + reasonCount);
	const spells = Object.fromEntries(
		['burn', 'guide', 'mend', 'blink']
			.slice(
				0,
				(heroClass.castingValues?.[0] ?? 0) -
					Number(Boolean(printedSpell[heroClass.id])),
			)
			.map((spell, index) => [`class-${index + 1}`, spell]),
	);
	if (ancestry.id === 'elf') spells.elf = 'ward';
	const perks: Record<string, PerkDecision> = {
		initial:
			might === 7
				? { id: 'tough' }
				: { id: 'new-training', variant: leftover[0] },
	};
	if (ancestry.id === 'human')
		perks.ancestry = { id: 'new-training', variant: leftover[1] };
	if (classPerks[heroClass.id])
		perks[`class-${heroClass.id}`] = classPerks[heroClass.id];
	return {
		...initialDecisions,
		name: `${ancestry.original} ${heroClass.original}`,
		ancestry: ancestry.id,
		heroClass: heroClass.id,
		array,
		base,
		potential,
		resistance: ancestry.id === 'draken' ? 'acid' : '',
		ancestryTraining: hasAncestryTraining ? learningOrder[0] : '',
		trainings: Object.fromEntries(
			reasonSkills.map((skill, index) => [index, skill]),
		),
		perks,
		spells,
		elfSkill: ancestry.id === 'elf' ? 'mysticism' : '',
		formulas:
			heroClass.id === 'alchemist'
				? ['acid-basic', 'acid-oxidizing', 'oil-basic', 'oil-anointing']
				: [],
		purchases: usePack
			? []
			: [
					{ id: 'light-armor', quantity: 1 },
					{ id: 'dagger', quantity: 1 },
				],
		pack: usePack ? 'conman' : '',
		backpack: usePack ? 'backpack' : '',
		armor: 'light-armor',
		clothing: 'casual-clothes',
		weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
	};
}

const pairs = reference.ancestries.flatMap((ancestry, ai) =>
	reference.classes.map((heroClass, ci) => ({
		label: `${ancestry.original} × ${heroClass.original}`,
		ancestry,
		heroClass,
		index: ai * 18 + ci,
	})),
);
const editorialNames: Record<string, string> = {
	halfling: 'Hobbit',
	draken: 'Draconato',
	luminary: 'Clérigo',
	magus: 'Cavaleiro Arcano',
	revelator: 'Paladino',
};

it.each(pairs)('$label avança do nível 1 ao 10 com escolhas válidas', ({ ancestry, heroClass: entry, index }) => {
	const published: readonly { level: number; casting?: number[]; alchemy?: number[] }[] =
		classReference[entry.id as keyof typeof classReference].progression;
	let state: Decisions = {
		...complete(ancestry, entry, 2, false),
		progress: { xp: index, milestones: 0 },
	};
	const initial = deriveCharacter(state);
	const expectedStats = { ...initial.attributes };
	let tough = initial.countPerk('tough');
	expect(initial.issues).toEqual([]);
	expect(readCharacterBackup(serializeSheet(state, index % 2 === 0))).toMatchObject({
		backup: { state, character: { level: 1 } },
	});
	for (let level = 2; level <= 10; level++) {
		const preview = deriveCharacter(state, {});
		const options = preview.previewChoices!;
		const choices: LevelChoices = {};
		if (level % 2 === 0) {
			const preferred = (['might', 'reason', 'luck', 'dexterity', 'presence', 'awareness'] as const)[(index + level / 2) % 6];
			choices.stat = options.statOptions.includes(preferred) ? preferred : options.statOptions[0];
			if (choices.stat) expectedStats[choices.stat] = expectedStats[choices.stat]! + 1;
		}
		if (level % 2 === 1) {
			const available = options.perks.find(({ field }) => field === 'perk')!.options;
			const preferred = (index + level) % 3 === 0 ? ['pack-mule', 'tough'] : ['tough', 'pack-mule'];
			const id = preferred.find((id) => available.some((perk) => perk.id === id));
			choices.perk = id ? { id } : { id: 'new-training', variant: skills.find((skill) => !preview.trainings.has(skill)) };
			tough += Number(choices.perk.id === 'tough');
		}
		if (entry.id === 'fighter' && level % 4 === 0) {
			const available = options.perks.find(({ field }) => field === 'fightingStyle')?.options.find(({ choice }) => !choice);
			expect(available?.id, `Estilo no nível ${level}`).toBeTruthy();
			choices.fightingStyle = { id: available!.id };
		}
		choices.spell = options.spellOptions[0]?.id;
		choices.formula = preview.formulaOptions?.[0]?.id;
		choices.training = deriveCharacter(state, choices).previewChoices?.trainingOptions[0];
		expect(deriveCharacter(state, choices).issues, `Prévia do nível ${level}`).toEqual([]);
		state = advanceLevel(state, level, choices);
		const sheet = deriveCharacter(state);
		expect(sheet).toMatchObject({ ready: true, level });
		expect(state.progress?.xp).toBe(index);
		expect(sheet.attributes).toEqual(expectedStats);
		expect(sheet.hp).toBe((expectedStats.might! + tough) * level);
		expect(state.tracking?.hp).toBe(initial.hp);
		if ([4, 7, 10].includes(level)) {
			const backup = readCharacterBackup(serializeSheet(state, (index + level) % 2 === 0));
			expect(backup).toMatchObject({ backup: { character: { level, hp: sheet.hp, mana: sheet.mana } } });
			if ('backup' in backup) expect(JSON.parse(JSON.stringify(backup.backup.state))).toEqual(JSON.parse(JSON.stringify(state)));
		}
		if (choices.training) expect(sheet.trainings.get(choices.training)).toContain(`Razão · Nível ${level}`);
		const row = published.find((row) => row.level === level);
		if (row?.casting) expect([sheet.spells.length, sheet.mana, sheet.castMax]).toEqual([row.casting[0] + Number(ancestry.id === 'elf'), ...row.casting.slice(1)]);
		if (row?.alchemy) expect(sheet.formulas).toHaveLength(row.alchemy[0]);
		for (const feature of classReference[entry.id as keyof typeof classReference].features) {
			const highest = feature.levels.filter((at) => at <= level).at(-1);
			const shown = sheet.features.find(({ original }) => original === feature.name);
			expect(shown?.level, feature.name).toBe(highest);
		}
	}
	expect(advanceLevel(state, 11, { perk: { id: 'tough' } })).toBe(state);
	const restored = JSON.parse(JSON.stringify(state));
	const exported = JSON.parse(serializeSheet(restored));
	expect(exported.identidade).toMatchObject({ nivel: 10, xp: index });
	expect(exported.progressao.avancos).toHaveLength(9);
});

describe('matriz inicial de ancestralidade, classe e exportação', () => {
	it('cobre as 126 combinações de identidades do PDF', () => {
		expect(new Set(pairs.map(({ label }) => label)).size).toBe(126);
	});

	it.each(pairs)(
		'$label fecha a ficha com decisões concretas e exportáveis',
		({ ancestry, heroClass, index }) => {
			const usePack = index % 7 === 0;
			const state = complete(
				ancestry,
				heroClass,
				index % arrays.length,
				usePack,
			);
			const result = deriveCharacter(state);
			expect(result.issues).toEqual([]);
			expect(result.traits.map(({ id }) => id)).toEqual(
				ancestry.featureIds,
			);
			expect(result.features.map(({ id }) => id)).toEqual(
				heroClass.featureIds,
			);
			expect(result.hp).toBe(
				state.base.might! +
					Number(state.base.might === 7) +
					Number(ancestry.id === 'dwarf'),
			);
			expect(result.gear.balance).toBe(usePack ? 15000 : 24000);
			expect(result.gear.armorRating).toBe(
				1 + Number(ancestry.id === 'draken'),
			);
			expect(result.skillList).toHaveLength(14);
			expect(result.saves).toHaveLength(3);
			for (const id of heroClass.trainings)
				expect(result.trainings.has(id as Skill)).toBe(true);
			const data = JSON.parse(serializeSheet(state));
			expect(data.identidade).toMatchObject({
				nivel: 1,
				xp: 0,
				ancestralidade: { id: ancestry.id },
				classe: { id: heroClass.id },
			});
			for (const [field, person] of [
				['ancestralidade', ancestry],
				['classe', heroClass],
			] as const) {
				if (!editorialNames[person.id]) continue;
				expect(data.identidade[field].nome).toBe(
					editorialNames[person.id] +
						(person.id === 'draken' ? ' (Ácido)' : ''),
				);
				expect(
					JSON.parse(serializeSheet(state, true)).identidade[field]
						.nome,
				).toBe(
					person.original + (person.id === 'draken' ? ' (Acid)' : ''),
				);
			}
			expect(data.recursos).toMatchObject({
				pv: { atual: result.hp, maximo: result.hp },
				sorte: { atributo: result.luck },
			});
			const [spellCount, mana, limit] = heroClass.castingValues ?? [
				0,
				null,
				null,
			];
			expect(data.recursos.mana).toEqual(
				mana === null ? null : { atual: mana, maximo: mana },
			);
			expect(data.recursos.limiteDeConjuracao).toBe(limit);
			// pp. 20–26, 49, 72, 74–76. Valores esperados a partir da distribuição escolhida,
			// com armadura leve e o pacote de Vigarista ou as compras explicitadas na fixture.
			const [might, rawReason, dex, awareness, presence, rawLuck] =
				arrays[index % arrays.length];
			const reason = rawReason + Number(state.potential === 'reason');
			const luck = rawLuck + Number(state.potential === 'luck');
			const speedBase = dex <= 3 ? 25 : dex <= 5 ? 30 : 35;
			const nimble = ['halfling', 'goblin'].includes(ancestry.id);
			const speed = speedBase + (nimble ? 5 : 0);
			const merchantSlots = heroClass.id === 'merchant' ? 2 : 0;
			const inventory = {
				ocupados: usePack ? 11 : 3,
				maximo: 8 + might + merchantSlots + (usePack ? 2 : 0),
				base: 8 + might,
				bonus: merchantSlots,
			};
			expect(data.recursos.sorte).toEqual({
				atual: luck,
				atributo: luck,
			});
			expect(result.trainingCount).toBe(Math.ceil(reason / 2));
			expect(data.movimento).toMatchObject({
				basePes: speedBase,
				efetivoPes: speed,
				exploracaoPes: speedBase * 3,
				viagemMilhasPorJornada: speed / 5,
			});
			expect(data.inventario.espacos).toEqual(inventory);
			expect(
				data.salvaguardas.map(
					({ difficulty }: { difficulty: number }) => difficulty,
				),
			).toEqual([
				20 - 2 * might,
				20 - dex - awareness + Number(!nimble),
				20 - reason - presence,
			]);
			expect(result.spells).toHaveLength(
				spellCount + Number(ancestry.id === 'elf'),
			);
			if (heroClass.castingValues) {
				const classSpell = data.magia.feiticos.find(
					({ id }: { id: string }) =>
						id === (printedSpell[heroClass.id] ?? 'burn'),
				);
				expect(classSpell.conjuracoes).toContainEqual(
					expect.objectContaining({
						id: fixedAttackSkills[heroClass.id],
					}),
				);
			}
			if (ancestry.id === 'elf')
				expect(
					data.magia.feiticos.some(
						({ id }: { id: string }) => id === 'ward',
					),
				).toBe(true);
			if (heroClass.id === 'alchemist')
				expect(data.alquimia.formulas).toHaveLength(4);
		},
	);
});

const hazel: Decisions = {
	...initialDecisions,
	name: 'Hazel',
	ancestry: 'dwarf',
	heroClass: 'rogue',
	array: 2,
	base: {
		might: 4,
		dexterity: 6,
		awareness: 6,
		reason: 3,
		presence: 3,
		luck: 4,
	},
	trainings: { 0: 'detect', 1: 'survival' },
	perks: { initial: { id: 'ambusher' } },
	purchases: [
		{ id: 'light-armor', quantity: 1 },
		{ id: 'dagger', quantity: 1 },
		{ id: 'shortbow', quantity: 1 },
		{ id: 'quiver', quantity: 1 },
	],
	armor: 'light-armor',
	weapons: [{ item: 'shortbow', copy: 1, grip: '2h' }],
	clothing: 'casual-clothes',
};

it('Hazel, ficha dourada da anã ladina com compra avulsa', () => {
	const result = deriveCharacter(hazel);
	expect(result.issues).toEqual([]);
	expect(result).toMatchObject({
		hp: 5,
		speedBase: 35,
		speed: 35,
		crawl: 105,
		travel: 7,
		luck: 4,
	});
	expect(result.saves.map(({ id, difficulty }) => [id, difficulty])).toEqual([
		['endure', 12],
		['reflex', 9],
		['will', 14],
	]);
	expect(result.skillList).toHaveLength(14);
	expect(
		result.skillList
			.filter(({ trained }) => trained)
			.map(({ id, difficulty }) => [id, difficulty]),
	).toEqual([
		['finesse', 8],
		['sneak', 8],
		['detect', 8],
		['survival', 8],
		['ranged', 8],
	]);
	expect(result.gear).toMatchObject({
		balance: 19000,
		capacity: 12,
		occupied: 6,
		armorRating: 1,
		weaponSlots: 2,
		hands: 2,
	});
	expect(result.gear.attacks).toHaveLength(1);
	expect(
		result.gear.attacks.find(({ id }) => id === 'shortbow-1'),
	).toMatchObject({ damage: 'd6', range: 'Distante', critic: 19 });
	expect(result.perks.map(({ entry }) => entry.id).sort()).toEqual([
		'ambusher',
		'infravision',
		'resourceful',
		'tough',
	]);
	expect(result.senses[0]?.name).toBe('Visão no escuro');
	const payload = JSON.parse(serializeSheet(hazel));
	expect(payload).toMatchObject({
		identidade: { nome: 'Hazel' },
		inventario: {
			riqueza: { cobre: 19000 },
			espacos: { ocupados: 6, maximo: 12 },
		},
		movimento: {
			basePes: 35,
			exploracaoPes: 105,
			viagemMilhasPorJornada: 7,
		},
	});
	expect(
		payload.habilidades.tracos.map(({ id }: { id: string }) => id),
	).toEqual(['darksight', 'sturdy', 'dwarf-tough']);
	expect(
		payload.habilidades.habilidadesDeClasse.map(
			({ id }: { id: string }) => id,
		),
	).toEqual(['sneak-attack', 'infiltrator']);
	expect(payload.habilidades.talentos).toContainEqual(
		expect.objectContaining({
			id: 'tough',
			origem: 'Anão',
			efeito: expect.stringContaining('PV máximos'),
		}),
	);
	expect(payload.habilidades.talentos).toContainEqual(
		expect.objectContaining({
			id: 'resourceful',
			origem: 'Ladino',
			efeito: expect.stringContaining('50 pratas'),
		}),
	);
	expect(payload.habilidades.talentos).toContainEqual(
		expect.objectContaining({
			id: 'ambusher',
			efeito: expect.stringContaining('Vantagem'),
		}),
	);
});

it('preserva as decisões, cálculos e termos consultáveis ao exportar Hazel em inglês', () => {
	const portuguese = JSON.parse(serializeSheet(hazel));
	const english = JSON.parse(serializeSheet(hazel, true));
	expect(portuguese.idioma).toBe('pt-BR');
	expect(english.idioma).toBe('en');
	expect(english.escolhas).toEqual(portuguese.escolhas);
	expect(english.recursos).toEqual(portuguese.recursos);
	expect(english.identidade.ancestralidade).toMatchObject({
		id: 'dwarf',
		nome: 'Dwarf',
		tipo: 'Humanlike',
		tamanho: 'Medium',
	});
	expect(english.habilidades.talentos).toContainEqual(
		expect.objectContaining({
			id: 'tough',
			nome: 'Tough',
			origem: 'Dwarf',
		}),
	);
	expect(
		portuguese.salvaguardas.map(
			({ name, difficulty }: { name: string; difficulty: number }) => [
				name,
				difficulty,
			],
		),
	).toEqual([
		['Fortitude', 12],
		['Reflexos', 9],
		['Vontade', 14],
	]);
	expect(
		english.salvaguardas.map(
			({ name, difficulty }: { name: string; difficulty: number }) => [
				name,
				difficulty,
			],
		),
	).toEqual([
		['Endure', 12],
		['Reflex', 9],
		['Will', 14],
	]);
	for (const [id, namePt, nameEn] of [
		['melee', 'Armas Brancas', 'Melee'],
		['finesse', 'Finesse', 'Finesse'],
		['ranged', 'Pontaria', 'Ranged'],
	]) {
		expect(portuguese.pericias).toContainEqual(
			expect.objectContaining({ id, name: namePt }),
		);
		expect(english.pericias).toContainEqual(
			expect.objectContaining({ id, name: nameEn }),
		);
	}
	expect(english.inventario.itens).toContainEqual(
		expect.objectContaining({ id: 'shortbow', nome: 'Shortbow' }),
	);
	expect(english.condicoesDeJogo).toContainEqual(
		expect.objectContaining({ id: 'restrained', name: 'Restrained' }),
	);
	expect(JSON.stringify(english)).not.toMatch(
		/"page":|Generated for|\bp\. \d+|Você ganha/u,
	);
});

// p. 75: silver remaining, independent of the catalog prices and equipment totals.
const printedPacks = [
	['alchemist', 87],
	['assassin', 60],
	['astronomer', 7],
	['blacksmith', 47],
	['bounty-hunter', 15],
	['brawler', 146],
	['charlatan', 234],
	['conman', 150],
	['cook', 76],
	['courtesan', 163],
	['devout', 91],
	['entertainer', 61],
	['envoy', 145],
	['fortune-teller', 115],
	['gladiator', 95],
	['hermit', 105],
	['highwayman', 45],
	['investigator', 115],
	['knight', 20],
	['mage', 31],
	['miner', 155],
	['monk', 185],
	['musician', 75],
	['noble', 5],
	['nomad', 175],
	['occultist', 65],
	['physician', 35],
	['scout', 125],
	['seaman', 155],
	['sellsword', 95],
	['sentinel', 35],
	['spy', 155],
	['trapper', 24],
	['tinker', 60],
	['warrior', 74],
	['watchman', 33],
] as const;

// Fixtures record a table ruling where the printed listing lacks a usable slot count.
// This permits exercise of the real pack and export without treating the ruling as RAW.
const unclearSlots: Partial<Record<string, Record<string, string>>> = {
	blacksmith: { 'slots-materials:5000': '1' },
	cook: { 'slots-ingredients:10000': '1' },
	hermit: { 'slots-materials:5000': '1' },
	noble: { 'noble-ammo': 'container' },
	physician: { 'slots-materials:5000': '1' },
	spy: { 'slots-garrote': '1' },
};

describe('36 opções de pacote completas, com riqueza impressa', () => {
	it.each(printedPacks)('%s funciona no motor e no JSON', (pack, silver) => {
		const state: Decisions = {
			...initialDecisions,
			ancestry: 'human',
			heroClass: 'merchant',
			array: 4,
			base: {
				might: 7,
				dexterity: 4,
				awareness: 4,
				reason: 5,
				presence: 3,
				luck: 3,
			},
			potential: 'luck',
			ancestryTraining: 'brawl',
			trainings: { 0: 'melee', 1: 'detect', 2: 'ranged' },
			perks: {
				initial: { id: 'pack-mule' },
				ancestry: { id: 'pack-mule' },
			},
			pack,
			backpack: 'backpack',
			rulings: unclearSlots[pack] ?? {},
		};
		const result = deriveCharacter(state);
		expect(result.issues).toEqual([]);
		expect(result.gear.balance).toBe(silver * 100);
		expect(result.gear.capacity).toBe(23);
		const payload = JSON.parse(serializeSheet(state));
		expect(payload.inventario.pacote).toMatchObject({
			id: pack,
			saldoInicialCobre: silver * 100,
		});
		expect(payload.inventario.itens).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					id: 'casual-clothes',
					quantidade: 1,
				}),
				expect.objectContaining({ id: 'pouch', quantidade: 1 }),
				expect.objectContaining({ id: 'backpack', quantidade: 1 }),
				expect.objectContaining({ id: 'bedroll', quantidade: 1 }),
				expect.objectContaining({ id: 'rations', quantidade: 5 }),
				expect.objectContaining({ id: 'torch-basic', quantidade: 2 }),
				expect.objectContaining({ id: 'waterskin', quantidade: 1 }),
			]),
		);
		expect(
			payload.habilidades.talentos.filter(
				({ id }: { id: string }) => id === 'pack-mule',
			),
		).toHaveLength(2);
	});
});

// p. 92: spell list, reconciled against the descriptions on pp. 92–98.
const printedSpellIds =
	`adhere amplify animate apoplex aqua babble beast bless blink burn charm color
  confuse control cure disintegrate dispel enchant enflesh erupt exalt fade fear fog forge freeze frostburn
  gas goop guide gust hold hymn junk kinesis knock leech levitate life light mend mirage moon morph mute
  polymorph portal raise rust shade shrink sleep speak sprout tempo terraform truth ward zap`.split(
		/\s+/,
	);

const human = reference.ancestries.find(({ id }) => id === 'human')!;
const wizard = reference.classes.find(({ id }) => id === 'wizard')!;
const alchemist = reference.classes.find(({ id }) => id === 'alchemist')!;

const casterSources = [
	{ classId: 'druid', skill: 'survival', count: 2, required: 'polymorph' },
	{ classId: 'luminary', skill: 'mysticism', count: 4, required: 'life' },
	{ classId: 'magus', skill: 'arcana', count: 2 },
	{ classId: 'revelator', skill: 'leadership', count: 2 },
	{ classId: 'sorcerer', skill: 'influence', count: 4 },
	{ classId: 'witch', skill: 'mysticism', count: 4 },
	{ classId: 'wizard', skill: 'arcana', count: 4 },
];
it.each(
	casterSources.flatMap((source) =>
		printedSpellIds.map((spellId) => ({ ...source, spellId })),
	),
)(
	'$classId aprende e exporta $spellId',
	({ classId, skill, count, required, spellId }) => {
		const heroClass = reference.classes.find(({ id }) => id === classId)!;
		const state = complete(human, heroClass, 4, false);
		const chosen = [...new Set([spellId, 'burn', 'guide', 'mend', 'blink'])]
			.filter((id) => id !== required)
			.slice(0, count - Number(Boolean(required)));
		state.spells = Object.fromEntries(
			chosen.map((id, i) => [`class-${i + 1}`, id]),
		);
		const payload = JSON.parse(serializeSheet(state));
		// Percepção 4, Presença 3 ou Razão 6, com a respectiva perícia treinada pela classe.
		const expectedDifficulty =
			skill === 'arcana'
				? 8
				: skill === 'influence' || skill === 'leadership'
					? 14
					: 12;
		expect(payload.magia.feiticos).toContainEqual(
			expect.objectContaining({
				id: spellId,
				conjuracoes: [
					expect.objectContaining({
						id: skill,
						difficulty: expectedDifficulty,
					}),
				],
				description: expect.any(String),
				duration: expect.any(String),
			}),
		);
		expect(payload.magia.feiticos).toHaveLength(count);
	},
);

it.each(printedSpellIds)(
	'Elfo e Segredo arcano oferecem %s fora de classe conjuradora',
	(id) => {
		const elf = reference.ancestries.find((entry) => entry.id === 'elf')!;
		const barbarian = reference.classes.find(
			(entry) => entry.id === 'barbarian',
		)!;
		const ancestry = complete(elf, barbarian, 4, false);
		ancestry.spells.elf = id;
		const ancestral = JSON.parse(serializeSheet(ancestry));
		expect(ancestral.magia.feiticos).toEqual([
			expect.objectContaining({
				id,
				conjuracoes: [
					expect.objectContaining({ id: 'mysticism', discount: 1 }),
				],
			}),
		]);
		expect(ancestral.recursos.mana).toBeNull();
		const perk = complete(human, barbarian, 4, false);
		perk.perks = {
			initial: { id: 'magical-secret', variant: id },
			ancestry: { id: 'new-training', variant: 'arcana' },
		};
		const learned = JSON.parse(serializeSheet(perk));
		expect(learned.magia.feiticos[0].id).toBe(id);
		expect(
			learned.magia.feiticos[0].conjuracoes.map(
				(cast: { id: string }) => cast.id,
			),
		).toEqual(['arcana', 'influence', 'mysticism']);
		expect(learned.recursos.mana).toBeNull();
		expect(learned.recursos.limiteDeConjuracao).toBeNull();
	},
);

// p. 84: the complete subset priced at most 50 silver, including non-potions and item variants.
const levelOneFormula = [
	['acid-basic', 5000],
	['acid-defoliator', 5000],
	['acid-oxidizing', 5000],
	['adhesive', 5000],
	['alchemists-fire', 5000],
	['alkahest', 5000],
	['antitoxin', 5000],
	['candle-basic', 1],
	['candle-insectbane', 100],
	['clearbreath', 5000],
	['darksight-powder', 5000],
	['frigid-azote', 5000],
	['holy-water', 5000],
	['ice-skin', 5000],
	['insect-repellent', 5000],
	['levin-shell', 5000],
	['longbreath', 5000],
	['oil-basic', 1000],
	['oil-anointing', 5000],
	['oil-bladefire', 5000],
	['perfume', 5000],
	['poison-basic', 2000],
	['shriek-paste', 5000],
	['smelling-salts', 500],
	['smoke-stick', 1000],
	['soap', 2],
	['sunrod', 5000],
	['tanglefoot-bag', 5000],
	['thunderstone', 5000],
	['toothpaste', 500],
	['torch-basic', 100],
	['tindertwig', 5000],
] as const;

it.each(levelOneFormula)(
	'fórmula %s entra na ficha pelo valor impresso',
	(id, price) => {
		const state = complete(human, alchemist, 4, false);
		state.formulas = [...new Set([id, ...state.formulas])].slice(0, 4);
		const payload = JSON.parse(serializeSheet(state));
		expect(payload.alquimia.formulas).toHaveLength(4);
		expect(payload.alquimia.formulas).toContainEqual(
			expect.objectContaining({
				id,
				price,
				custoEmMateriaisCobre: 500,
				requisito: 'Ferramentas de alquimia equipadas',
				description: expect.any(String),
			}),
		);
		expect(
			payload.inventario.itens.some(
				(item: { id: string }) => item.id === id,
			),
		).toBe(false);
	},
);

it('preço acima de 50 pratas e duplicatas não liberam a exportação da fórmula', () => {
	const state = complete(human, alchemist, 4, false);
	const overLimit = {
		...state,
		formulas: ['dwarfblind-stone', ...state.formulas.slice(1)],
	};
	const duplicate = {
		...state,
		formulas: [state.formulas[1], ...state.formulas.slice(1)],
	};
	for (const invalid of [overLimit, duplicate]) {
		expect(
			deriveCharacter(invalid).issues.some(
				({ area, severity }) =>
					area === 'alquimia' && severity === 'error',
			),
		).toBe(true);
		expect(() => serializeSheet(invalid)).toThrow();
	}
});

it('p. 27 resolve a sobreposição de Metamorfose entre Elfo e Druida com decisão explícita', () => {
	const elf = reference.ancestries.find(({ id }) => id === 'elf')!;
	const druid = reference.classes.find(({ id }) => id === 'druid')!;
	const state = complete(elf, druid, 4, false);
	state.spells.elf = 'polymorph';
	expect(deriveCharacter(state).issues).toContainEqual(
		expect.objectContaining({ field: 'spell-overlap' }),
	);
	expect(() => serializeSheet(state)).toThrow();

	const classReplacement = {
		...state,
		rulings: { 'spell-overlap': 'class-replacement' },
		spells: { ...state.spells, 'class-replacement': 'freeze' },
	};
	const classSheet = JSON.parse(serializeSheet(classReplacement));
	expect(
		classSheet.magia.feiticos.map(({ id }: { id: string }) => id).sort(),
	).toEqual(['burn', 'freeze', 'polymorph']);
	expect(
		classSheet.magia.feiticos.find(
			({ id }: { id: string }) => id === 'polymorph',
		).conjuracoes,
	).toEqual([
		expect.objectContaining({ id: 'survival', difficulty: 12 }),
		expect.objectContaining({
			id: 'survival',
			difficulty: 12,
			discount: 1,
		}),
	]);

	const elfReplacement = {
		...state,
		rulings: { 'spell-overlap': 'elf-replacement' },
		spells: { ...state.spells, 'elf-replacement': 'ward' },
	};
	const elfSheet = JSON.parse(serializeSheet(elfReplacement));
	expect(
		elfSheet.magia.feiticos.map(({ id }: { id: string }) => id).sort(),
	).toEqual(['burn', 'polymorph', 'ward']);
	expect(
		elfSheet.magia.feiticos.find(({ id }: { id: string }) => id === 'ward')
			.conjuracoes,
	).toContainEqual(
		expect.objectContaining({
			id: 'survival',
			difficulty: 12,
			discount: 1,
		}),
	);
});

it.each([
	['druid', 'polymorph', 'survival'],
	['luminary', 'life', 'mysticism'],
])(
	'p. 27 preserva Segredo arcano com concessão obrigatória de %s',
	(classId, required, classSkill) => {
		const state = complete(
			human,
			reference.classes.find(({ id }) => id === classId)!,
			4,
			false,
		);
		state.perks.initial = { id: 'magical-secret', variant: required };
		expect(deriveCharacter(state).issues).toContainEqual(
			expect.objectContaining({ field: 'spell-overlap' }),
		);
		expect(() => serializeSheet(state)).toThrow('pendências');
		const resolved = {
			...state,
			rulings: { 'spell-overlap': 'class-replacement' },
			spells: { ...state.spells, 'class-replacement': 'ward' },
		};
		expect(deriveCharacter(resolved).issues).toEqual([]);
		const payload = JSON.parse(serializeSheet(resolved));
		expect(
			payload.magia.feiticos.filter(
				({ id }: { id: string }) => id === required,
			),
		).toHaveLength(1);
		expect(
			payload.magia.feiticos
				.find(({ id }: { id: string }) => id === required)
				.conjuracoes.map((cast: { id: string }) => cast.id),
		).toEqual([classSkill, 'arcana', 'influence', 'mysticism']);
		expect(
			payload.magia.feiticos.find(
				({ id }: { id: string }) => id === 'ward',
			),
		).toBeTruthy();
		expect(payload.magia.redundancia).toContain('Segredo arcano');
	},
);

it.each(['aqua', 'sprout', 'terraform'])(
	'p. 69 exige decisão da mesa se %s for o único feitiço conhecido de criação de Objeto',
	(spell) => {
		const state = complete(human, wizard, 4, false);
		state.spells['class-1'] = spell;
		state.perks.initial = { id: 'instant-weapon' };
		expect(deriveCharacter(state).issues).toContainEqual(
			expect.objectContaining({ field: 'perk-initial' }),
		);
		expect(() => serializeSheet(state)).toThrow('pendências');
		const resolved = {
			...state,
			rulings: { [`object-spell-${spell}`]: 'confirmed' },
		};
		expect(
			JSON.parse(serializeSheet(resolved, true)).decisoesDaMesa,
		).toContainEqual(
			expect.stringContaining(
				'qualifies as object-creating for Instant Weapon',
			),
		);
	},
);

it('p. 27 resolve três origens de Reviver e preserva as duas substituições com perícias próprias', () => {
	const elf = reference.ancestries.find(({ id }) => id === 'elf')!;
	const luminary = reference.classes.find(({ id }) => id === 'luminary')!;
	const state = complete(elf, luminary, 4, false);
	state.perks.initial = { id: 'magical-secret', variant: 'life' };
	state.spells.elf = 'life';
	expect(() => serializeSheet(state)).toThrow('pendências');
	const oneReplacement = {
		...state,
		rulings: { 'spell-overlap': 'class-replacement' },
		spells: { ...state.spells, 'class-replacement': 'freeze' },
	};
	expect(deriveCharacter(oneReplacement).issues).toContainEqual(
		expect.objectContaining({ field: 'perk-initial' }),
	);
	const bothReplaced = {
		...state,
		rulings: { 'spell-overlap': 'class-and-elf-replacement' },
		spells: {
			...state.spells,
			'class-replacement': 'freeze',
			'elf-replacement': 'ward',
		},
	};
	const magic = JSON.parse(serializeSheet(bothReplaced)).magia;
	expect(magic.feiticos.map(({ id }: { id: string }) => id).sort()).toEqual([
		'burn',
		'freeze',
		'guide',
		'life',
		'mend',
		'ward',
	]);
	expect(
		magic.feiticos
			.find(({ id }: { id: string }) => id === 'life')
			.conjuracoes.map(({ id }: { id: string }) => id),
	).toEqual(['mysticism', 'arcana', 'influence', 'mysticism']);
	expect(
		magic.feiticos.find(({ id }: { id: string }) => id === 'ward')
			.conjuracoes,
	).toContainEqual(expect.objectContaining({ id: 'mysticism', discount: 1 }));
	expect(magic.redundancia).toContain('classe e do elfo');
});

it('Treinamento adicional libera Segredo arcano de outra origem e o feitiço mantém três perícias', () => {
	const barbarian = reference.classes.find(({ id }) => id === 'barbarian')!;
	const state = complete(human, barbarian, 4, false);
	state.perks = {
		initial: { id: 'magical-secret', variant: 'life' },
		ancestry: { id: 'new-training', variant: 'arcana' },
	};
	const payload = JSON.parse(serializeSheet(state));
	expect(payload.recursos.mana).toBeNull();
	expect(payload.recursos.limiteDeConjuracao).toBeNull();
	expect(payload.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual([
		'life',
	]);
	expect(
		payload.magia.feiticos[0].conjuracoes.map(
			({ id, difficulty }: { id: string; difficulty: number }) => [
				id,
				difficulty,
			],
		),
	).toEqual([
		['arcana', 8],
		['influence', 17],
		['mysticism', 16],
	]);

	const invalid = {
		...state,
		perks: {
			...state.perks,
			ancestry: { id: 'new-training', variant: 'medicine' },
		},
	};
	expect(deriveCharacter(invalid).spells).toEqual([]);
	expect(deriveCharacter(invalid).issues).toContainEqual(
		expect.objectContaining({ field: 'perk-initial' }),
	);
	expect(() => serializeSheet(invalid)).toThrow();
});

it('Aprimoramento atravessa o limiar de Razão e trocar a fonte remove o treinamento resultante', () => {
	const state: Decisions = {
		...complete(
			human,
			reference.classes.find(({ id }) => id === 'barbarian')!,
			2,
			false,
		),
		base: {
			might: 6,
			dexterity: 6,
			awareness: 4,
			reason: 4,
			presence: 3,
			luck: 3,
		},
		potential: 'presence',
		ancestryTraining: 'detect',
		trainings: { 0: 'brawl', 1: 'finesse', 2: 'ranged' },
		perks: {
			initial: { id: 'advancement', variant: 'reason' },
			ancestry: { id: 'new-training', variant: 'medicine' },
		},
	};
	const advanced = deriveCharacter(state);
	expect(advanced.issues).toEqual([]);
	expect(advanced.attributes.reason).toBe(5);
	expect(advanced.trainingCount).toBe(3);
	expect(advanced.skillList.find(({ id }) => id === 'ranged')).toMatchObject({
		trained: true,
		difficulty: 12,
	});

	const downgraded = {
		...state,
		perks: {
			...state.perks,
			initial: { id: 'new-training', variant: 'craft' },
		},
	};
	const result = deriveCharacter(downgraded);
	expect(result.attributes.reason).toBe(4);
	expect(result.trainingCount).toBe(2);
	expect(result.skillList.find(({ id }) => id === 'ranged')).toMatchObject({
		trained: false,
		difficulty: 16,
	});
	expect(() => serializeSheet(downgraded)).toThrow();
	expect(
		deriveCharacter({
			...downgraded,
			trainings: { 0: 'brawl', 1: 'finesse' },
		}).issues,
	).toEqual([]);
});

it('Segredo da Mana acrescenta reserva e limite a um feitiço élfico existente', () => {
	const elf = reference.ancestries.find(({ id }) => id === 'elf')!;
	const rogue = reference.classes.find(({ id }) => id === 'rogue')!;
	const state = complete(elf, rogue, 4, false);
	expect(deriveCharacter(state)).toMatchObject({
		ready: true,
		mana: null,
		castMax: null,
	});
	const talent = { ...state, perks: { initial: { id: 'secret-of-mana' } } };
	expect(deriveCharacter(talent)).toMatchObject({
		ready: true,
		mana: 2,
		castMax: 1,
	});
	const payload = JSON.parse(serializeSheet(talent));
	expect(payload.recursos.mana).toEqual({ atual: 2, maximo: 2 });
	expect(payload.recursos.limiteDeConjuracao).toBe(1);
});

it('fonte de ancestralidade, duas ocorrências escolhidas e penalidade de armadura de Mobilidade Tática', () => {
	const halfling = reference.ancestries.find(({ id }) => id === 'halfling')!;
	const bard = reference.classes.find(({ id }) => id === 'bard')!;
	const state = complete(halfling, bard, 4, false);
	state.perks = {
		initial: { id: 'skirmisher' },
		'class-bard': { id: 'skirmisher' },
	};
	state.purchases = [
		{ id: 'heavy-armor', quantity: 1 },
		{ id: 'dagger', quantity: 1 },
	];
	state.armor = 'heavy-armor';
	const three = deriveCharacter(state);
	expect(three).toMatchObject({
		ready: true,
		speedBase: 30,
		speed: 45,
		speedBonus: 15,
		gear: { armorPenalty: 0 },
	});
	expect(
		three.perks.filter(({ entry }) => entry.id === 'skirmisher'),
	).toHaveLength(3);
	const two = deriveCharacter({
		...state,
		perks: { ...state.perks, 'class-bard': { id: 'bookworm' } },
	});
	expect(two).toMatchObject({
		ready: true,
		speedBase: 30,
		speed: 40,
		speedBonus: 10,
		gear: { armorPenalty: 1 },
	});
});
