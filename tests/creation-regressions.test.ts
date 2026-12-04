import { describe, expect, it } from 'vitest';
import { rolledAncestry, rolledClass } from '../src/catalog/creation-rolls';
import { classes } from '../src/catalog/people';
import { deriveCharacter } from '../src/domain/character';
import { arrays, initialDecisions, skillIds } from '../src/domain/choices';
import type { Decisions } from '../src/domain/choices';
import {
	assignClassAttributes,
	attributePriorities,
	classSkillPins,
	suggestTrainings,
} from '../src/domain/creation-suggestions';
import { serializeSheet } from '../src/export/sheet';
import { buyer } from './fixtures/purchases';

it('reproduz as 36 entradas de cada tabela d66 de criação da p. 20', () => {
	const outcomes = [
		[11, 12, 13, 14, 15, 16],
		[21, 22, 23, 24, 25, 26],
		[31, 32, 33, 34, 35, 36],
		[41, 42, 43, 44, 45, 46],
		[51, 52, 53, 54, 55, 56],
		[61, 62, 63, 64, 65, 66],
	].flat();
	expect(outcomes.map(rolledAncestry)).toEqual([
		...Array(12).fill('human'),
		...Array(6).fill('dwarf'),
		...Array(6).fill('elf'),
		'halfling',
		'halfling',
		'halfling',
		'draken',
		'draken',
		'draken',
		'goblin',
		'goblin',
		'goblin',
		'orc',
		'orc',
		'orc',
	]);
	expect(outcomes.map(rolledClass)).toEqual(
		[
			'alchemist',
			'barbarian',
			'bard',
			'dancer',
			'druid',
			'fighter',
			'gunslinger',
			'hunter',
			'luminary',
			'magus',
			'merchant',
			'pugilist',
			'revelator',
			'rogue',
			'sorcerer',
			'vanguard',
			'witch',
			'wizard',
		].flatMap((id) => [id, id]),
	);
});

const dwarf: Decisions = {
	...initialDecisions,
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
};

it('sugere três perícias distintas por classe e inclui a perícia de conjuração', () => {
	expect(Object.keys(classSkillPins).sort()).toEqual(
		classes.map(({ id }) => id).sort(),
	);
	for (const { id, casting } of classes) {
		const pins = classSkillPins[id] ?? [];
		expect(new Set(pins).size, id).toBe(3);
		expect(skillIds, id).toEqual(expect.arrayContaining(pins));
		if (casting) expect(pins, id).toContain(casting.skill);
	}
});

it('pede revisão de uma perícia élfica antiga sem perder o feitiço conhecido', () => {
	const state: Decisions = {
		...dwarf,
		ancestry: 'elf',
		ancestryTraining: 'finesse',
		trainings: { 0: 'survival', 1: 'medicine' },
		elfSkill: 'finesse',
		spells: { elf: 'ward' },
	};
	const invalid = deriveCharacter(state);
	expect(invalid.issues).toContainEqual(
		expect.objectContaining({ field: 'elfSkill', severity: 'error' }),
	);
	expect(invalid.spells).toMatchObject([
		{ entry: { id: 'ward' }, casts: [] },
	]);

	const corrected = deriveCharacter({ ...state, elfSkill: 'survival' });
	expect(corrected.issues.some(({ field }) => field === 'elfSkill')).toBe(
		false,
	);
	expect(corrected.spells).toMatchObject([
		{
			entry: { id: 'ward' },
			casts: [
				{ id: 'survival', source: 'Elfo', difficulty: 8, discount: 1 },
			],
		},
	]);

	const caster = deriveCharacter({ ...state, heroClass: 'wizard' });
	expect(caster.issues.some(({ field }) => field === 'elfSkill')).toBe(false);
	expect(caster.castingSkill).toBe('arcana');
	expect(caster.spells).toMatchObject([
		{
			entry: { id: 'ward' },
			casts: [
				{ id: 'arcana', source: 'Elfo', difficulty: 14, discount: 1 },
			],
		},
	]);
});

it('preserva os seis valores e prioriza atributos-chave em todas as classes', () => {
	for (const heroClass of classes) {
		const { key, low } = attributePriorities[heroClass.id];
		for (const values of arrays) {
			const base = assignClassAttributes(
				values,
				heroClass,
				'',
				() => 0.76,
			);
			const keys = key.flat();
			expect(Object.values(base).sort((a, b) => b - a)).toEqual(values);
			expect(keys.map((id) => base[id]).sort((a, b) => b - a)).toEqual(
				values.slice(0, keys.length),
			);
			expect(base[low]).toBe(values.at(-1));
			const withPotential = assignClassAttributes(
				values,
				heroClass,
				keys[0],
				() => 0.76,
			);
			expect(withPotential[keys[0]]).toBeLessThan(7);
			expect(Object.values(withPotential).sort((a, b) => b - a)).toEqual(
				values,
			);
		}
	}
});

it('preenche vagas com perícias disponíveis do atributo mais alto e rola desempates', () => {
	const state: Decisions = {
		...buyer,
		array: 4,
		base: {
			might: 4,
			dexterity: 7,
			awareness: 4,
			reason: 5,
			presence: 3,
			luck: 3,
		},
		trainings: { 0: 'arcana' },
	};
	const { trainings, rolls } = suggestTrainings(
		state,
		deriveCharacter(state),
		() => 0.9,
	);
	expect(trainings).toEqual({ 0: 'arcana', 1: 'sneak', 2: 'finesse' });
	expect(rolls).toEqual([
		{ skill: 'sneak', sides: 2, face: 2 },
		{ skill: 'finesse', sides: 1, face: 1 },
	]);
});

it('reserva uma vaga para o requisito de treino de um talento ancestral concedido', () => {
	const state: Decisions = {
		...dwarf,
		array: 5,
		base: {
			might: 5,
			dexterity: 7,
			awareness: 2,
			reason: 3,
			presence: 3,
			luck: 5,
		},
		trainings: {},
	};
	const { trainings } = suggestTrainings(
		state,
		deriveCharacter(state),
		() => 0,
	);
	expect(trainings[0]).toBe('detect');
});

it.each([
	['acid', 'Ácido', 'Acid'],
	['cold', 'Frio', 'Cold'],
	['fire', 'Fogo', 'Fire'],
	['shock', 'Choque', 'Shock'],
] as const)(
	'usa o mesmo elemento de %s para resistência e Sopro no JSON bilíngue',
	(resistance, pt, en) => {
		const state = { ...buyer, resistance };
		const portuguese = JSON.parse(serializeSheet(state));
		const english = JSON.parse(serializeSheet(state, true));
		expect(portuguese.identidade.ancestralidade).toMatchObject({
			id: 'draken',
			nome: `Draconato (${pt})`,
		});
		expect(portuguese.resistencias).toEqual([
			`Metade do dano de ${pt.toLowerCase()}.`,
		]);
		expect(portuguese.combate.ataqueNatural.text).toContain(
			`O Sopro causa dano de ${pt.toLowerCase()}.`,
		);
		expect(portuguese.combate.ataqueNatural.text).toContain('2d6!');
		expect(english.identidade.ancestralidade).toMatchObject({
			id: 'draken',
			nome: `Draken (${en})`,
		});
		expect(english.resistencias).toEqual([`Half damage from ${en}.`]);
		expect(english.combate.ataqueNatural.text).toContain(
			`The breath deals ${en.toLowerCase()} damage.`,
		);
	},
);

describe('escolhas válidas e limites de equipamento', () => {
	it('marca com ! o dado explosivo de Punhos de ferro', () => {
		const state: Decisions = {
			...dwarf,
			heroClass: 'pugilist',
			trainings: { 0: 'detect', 1: 'sneak' },
		};
		expect(deriveCharacter(state).gear.attacks[0]).toMatchObject({
			damage: '1',
			alternativeDamage: 'd4!',
		});
		expect(
			JSON.parse(serializeSheet(state, true)).combate.ataques[0]
				.alternativeDamage,
		).toBe('d4!');
	});

	it('p. 64 aplica Gatilho ambidestro a duas armas à distância de uma mão', () => {
		const state: Decisions = {
			...buyer,
			trainings: { 0: 'detect', 1: 'ranged' },
			perks: { initial: { id: 'akimbo-trigger' } },
			purchases: [
				{ id: 'handgun', quantity: 2 },
				{ id: 'bullet-box', quantity: 1 },
			],
			weapons: [
				{ item: 'handgun', copy: 1, grip: '1h' },
				{ item: 'handgun', copy: 2, grip: '1h' },
			],
		};
		const both = deriveCharacter(state);
		expect(both.ready).toBe(true);
		expect(
			both.gear.attacks
				.filter(({ id }) => id.startsWith('handgun'))
				.map(({ closeHindered }) => closeHindered),
		).toEqual([false, false]);
		const single = deriveCharacter({
			...state,
			weapons: [state.weapons[0]],
		});
		expect(single.gear.attacks[1].closeHindered).toBe(true);
		const ordinary = deriveCharacter({ ...state, perks: buyer.perks });
		expect(ordinary.gear.attacks[1].closeHindered).toBe(true);
		expect(
			JSON.parse(serializeSheet(state, true)).combate.ataques[1].notes,
		).toContainEqual(expect.stringContaining('Akimbo Trigger'));
	});

	it('pp. 76 e 83 registram uso alquímico para quem comprou o item sem conhecer fórmulas', () => {
		const state = {
			...buyer,
			purchases: [{ id: 'acid-basic', quantity: 1 }],
		};
		const pt = JSON.parse(serializeSheet(state));
		const en = JSON.parse(serializeSheet(state, true));
		expect(pt.alquimia).toBeNull();
		expect(pt.inventario.regrasDeUsoAlquimico.join(' ')).toMatch(
			/Arremess|arremess/,
		);
		expect(en.inventario.regrasDeUsoAlquimico.join(' ')).toContain(
			'Crude Weapon',
		);
	});
	it('saldo exato, fração de moeda e compra insuficiente ou inválida', () => {
		const spent = {
			...dwarf,
			purchases: [{ id: 'light-armor', quantity: 6 }],
		};
		expect(deriveCharacter(spent).gear.balance).toBe(0);
		expect(deriveCharacter(spent).ready).toBe(true);
		const extra = {
			...spent,
			purchases: [...spent.purchases, { id: 'bullet', quantity: 1 }],
		};
		expect(deriveCharacter(extra).gear.balance).toBe(-5);
		expect(
			deriveCharacter(extra).issues.map(({ field }) => field),
		).toContain('balance');
		expect(() => serializeSheet(extra)).toThrow('pendências');
		for (const quantity of [-1, 0, 0.5, Infinity, NaN]) {
			expect(
				deriveCharacter({
					...dwarf,
					purchases: [{ id: 'bullet', quantity }],
				}).ready,
			).toBe(false);
		}
		expect(
			deriveCharacter({
				...dwarf,
				purchases: [{ id: 'bullet', quantity: 1 }],
			}).gear.balance,
		).toBe(29995);
	});

	it('agrupar 10 e 11 itens de zero espaço, sem cobrar as roupas vestidas', () => {
		const state = { ...dwarf, purchases: [{ id: 'pouch', quantity: 9 }] };
		expect(deriveCharacter(state).gear.occupied).toBe(1);
		const oneMore = {
			...dwarf,
			purchases: [{ id: 'pouch', quantity: 10 }],
		};
		expect(deriveCharacter(oneMore).gear.occupied).toBe(2);
		expect(
			deriveCharacter({ ...oneMore, clothing: '' }).gear.occupied,
		).toBe(3);
	});

	it('uma concessão de Malabarista altera o transporte das adagas, em ambos os sentidos', () => {
		const state: Decisions = {
			...dwarf,
			purchases: [{ id: 'dagger', quantity: 10 }],
			weapons: [
				{ item: 'dagger', copy: 1, grip: '1h' },
				{ item: 'dagger', copy: 2, grip: '1h' },
			],
			perks: { initial: { id: 'knife-juggler' } },
		};
		const withPerk = deriveCharacter(state);
		expect(withPerk.gear).toMatchObject({
			occupied: 2,
			weaponSlots: 2,
			hands: 2,
		});
		expect(
			deriveCharacter({ ...state, perks: dwarf.perks }).gear.occupied,
		).toBe(11);
	});

	it('versátil usa uma ou duas mãos, escudo usa uma mão e não concede Armadura', () => {
		const bought: Decisions = {
			...dwarf,
			purchases: [
				{ id: 'longsword', quantity: 1 },
				{ id: 'shield', quantity: 1 },
			],
		};
		const oneHand: Decisions = {
			...bought,
			weapons: [
				{ item: 'longsword', copy: 1, grip: '1h' },
				{ item: 'shield', copy: 1, grip: '1h' },
			],
		};
		const twoHands: Decisions = {
			...bought,
			weapons: [{ item: 'longsword', copy: 1, grip: '2h' }],
		};
		const first = deriveCharacter(oneHand);
		expect(first.ready).toBe(true);
		expect(first.gear.armorRating).toBe(0);
		expect(
			first.gear.attacks.find(({ id }) => id === 'shield-1')?.properties,
		).toContainEqual(
			expect.objectContaining({ id: 'defense', active: true }),
		);
		expect(
			first.gear.attacks.find(({ id }) => id === 'longsword-1'),
		).toMatchObject({
			damage: 'd8',
			critic: 20,
			skills: [{ id: 'melee', difficulty: 16, trained: false }],
		});
		expect(
			deriveCharacter(twoHands).gear.attacks.find(
				({ id }) => id === 'longsword-1',
			)?.damage,
		).toBe('d10');
		const excessHands: Decisions = {
			...twoHands,
			weapons: [
				...twoHands.weapons,
				{ item: 'shield', copy: 1, grip: '1h' },
			],
		};
		expect(
			deriveCharacter(excessHands).issues.map(({ field }) => field),
		).toContain('wielding');
	});

	it('admite o uso de Arremessável sem treino e reserva as demais propriedades', () => {
		const state: Decisions = {
			...dwarf,
			heroClass: 'wizard',
			purchases: [{ id: 'dagger', quantity: 1 }],
			weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
		};
		const attack = deriveCharacter(state).gear.attacks[1];
		expect(attack.properties).toEqual([
			expect.objectContaining({ id: 'keen', active: false }),
			expect.objectContaining({ id: 'thrown', active: true }),
		]);
		expect(attack.skills.map(({ difficulty }) => difficulty)).toEqual([
			14, 16,
		]);
	});

	it('armadura e Escaramuçador alteram a dificuldade e o movimento sem bônus fantasmas', () => {
		const naked = deriveCharacter(dwarf);
		const armored: Decisions = {
			...dwarf,
			purchases: [{ id: 'heavy-armor', quantity: 1 }],
			armor: 'heavy-armor',
		};
		const heavy = deriveCharacter(armored);
		const mitigated = deriveCharacter({
			...armored,
			perks: { initial: { id: 'skirmisher' } },
		});
		expect(naked.saves[1].difficulty).toBe(8);
		expect(naked.hp).toBe(5);
		expect(heavy.ready).toBe(true);
		expect(heavy.saves[1].difficulty).toBe(11);
		expect(mitigated.saves[1].difficulty).toBe(10);
		expect(heavy.conditions.map(({ id }) => id)).toEqual(['restrained']);
		expect(heavy.speed).toBe(0);
		expect(deriveCharacter({ ...armored, armor: '' }).conditions).toEqual(
			[],
		);
		const noDwarf = deriveCharacter({
			...dwarf,
			ancestry: 'draken',
			resistance: 'fire',
		});
		expect(noDwarf.hp).toBe(4);
		expect(noDwarf.gear.armorRating).toBe(1);
		expect(noDwarf.senses).toEqual([]);
	});

	it('p. 76 deixa a velocidade efetiva pendente enquanto falta a Força da armadura pesada', () => {
		const state = {
			...dwarf,
			base: { ...dwarf.base, might: undefined },
			purchases: [{ id: 'heavy-armor', quantity: 1 }],
			armor: 'heavy-armor',
		};
		const draft = deriveCharacter(state);
		expect(draft).toMatchObject({
			speedBase: 35,
			speed: null,
			travel: null,
			gear: { armorRating: 3, armorPenalty: 3, restrained: null },
		});
		expect(deriveCharacter({ ...state, base: dwarf.base })).toMatchObject({
			speed: 0,
			gear: { restrained: true },
		});
	});

	it('mochila vestida dá dois espaços, ocupa zero e ignora decisões antigas', () => {
		const state = {
			...dwarf,
			pack: 'conman',
			backpack: 'backpack',
			purchases: [{ id: 'pouch', quantity: 1 }],
		};
		const worn = deriveCharacter(state);
		expect(worn.gear).toMatchObject({ capacity: 14, balance: 14900 });
		expect(
			worn.gear.lines.find(({ key }) => key === 'backpack')?.occupancy,
		).toBe(0);
		expect(worn.issues).toEqual([]);

		const legacy = { ...state, rulings: { backpack: 'occupied-3' } };
		expect(deriveCharacter(legacy).gear).toEqual(worn.gear);
		expect(
			JSON.parse(serializeSheet(legacy)).escolhas.regrasDaMesa,
		).not.toHaveProperty('backpack');

		const carried = deriveCharacter({ ...state, backpack: '' });
		expect(carried.gear.capacity).toBe(12);
		expect(
			carried.gear.lines.find(({ key }) => key === 'backpack')?.occupancy,
		).toBe(1);
		const spare = deriveCharacter({
			...state,
			purchases: [...state.purchases, { id: 'backpack', quantity: 1 }],
		});
		expect(spare.gear.capacity).toBe(14);
		expect(
			spare.gear.lines.find(({ key }) => key === 'backpack')?.occupancy,
		).toBe(1);

		const stored = deriveCharacter({ ...state, stored: { pouch: 2 } });
		expect(stored.gear.balance).toBe(14900);
		expect(
			stored.gear.lines.find(({ key }) => key === 'pouch'),
		).toMatchObject({ carried: 0, quantity: 2, occupancy: 0 });
		expect(
			deriveCharacter({ ...state, pack: 'charlatan' }).gear.balance,
		).toBe(23300);
	});

	it('não resolve diferenças de balde, saco ou munição do Nobre silenciosamente', () => {
		const bucket = { ...dwarf, purchases: [{ id: 'bucket', quantity: 1 }] };
		expect(deriveCharacter(bucket).ready).toBe(false);
		expect(
			deriveCharacter({
				...bucket,
				rulings: { 'bucket-price': 'five-copper' },
			}).gear.balance,
		).toBe(29995);
		expect(
			deriveCharacter({
				...bucket,
				rulings: { 'bucket-price': 'five-silver' },
			}).gear.balance,
		).toBe(29500);
		const sack = { ...dwarf, purchases: [{ id: 'sack', quantity: 2 }] };
		expect(deriveCharacter(sack).gear.occupied).toBeNull();
		expect(
			deriveCharacter({ ...sack, rulings: { 'slots-sack': '0' } }).gear
				.occupied,
		).toBe(2);
		expect(
			deriveCharacter({ ...sack, rulings: { 'slots-sack': '1' } }).gear
				.occupied,
		).toBe(3);
		const noble: Decisions = {
			...dwarf,
			pack: 'noble',
			weapons: [{ item: 'handgun', copy: 1, grip: '1h' }],
		};
		expect(
			deriveCharacter(noble).issues.map(({ field }) => field),
		).toContain('noble-ammo');
		const loose = deriveCharacter({
			...noble,
			rulings: { 'noble-ammo': 'loose', 'noble-ammo-quantity': '7' },
		});
		expect(loose.gear.attacks[1].ammunition).toEqual([
			{ name: 'Bala', quantity: 7, unlimitedTracking: false },
		]);
		const container = deriveCharacter({
			...noble,
			rulings: { 'noble-ammo': 'container' },
		});
		expect(container.gear.attacks[1].ammunition).toEqual([
			{ name: 'Caixa de balas', quantity: 1, unlimitedTracking: true },
		]);
	});
});

describe('modificadores de efeitos e tipos confrontados com a fonte', () => {
	it.each([
		{ reason: 2, array: 3, ordinary: 100, trained: 2000 },
		{ reason: 3, array: 2, ordinary: 100, trained: 5000 },
		{ reason: 4, array: 2, ordinary: 2000, trained: 25000 },
		{ reason: 5, array: 1, ordinary: 2000, trained: 50000 },
		{ reason: 6, array: 2, ordinary: 5000, trained: 75000 },
		{ reason: 7, array: 4, ordinary: 5000, trained: 100000 },
	])(
		'p. 19 limita o valor de Ofício com Razão $reason',
		({ reason, array, ordinary, trained }) => {
			const state = { ...buyer, array, base: { reason }, trainings: {} };
			expect(deriveCharacter(state).craftLimit).toBe(ordinary);
			expect(
				deriveCharacter({ ...state, trainings: { 0: 'craft' } })
					.craftLimit,
			).toBe(trained);
		},
	);
	it('pp. 24 e 26 vinculam Vantagem ao efeito resistido, sem limitar a Fortitude', () => {
		const anvil = deriveCharacter(dwarf);
		expect(anvil.saves[0].modifiers).toEqual([]);
		expect(anvil.saveConditions).toContainEqual(
			expect.objectContaining({
				id: 'sturdy',
				pt: expect.stringContaining(
					'Amedrontado, Enjoado ou ser Empurrado',
				),
			}),
		);
		const goblin = { ...dwarf, ancestry: 'goblin' };
		const scavenger = deriveCharacter(goblin);
		expect(scavenger.saves[0].modifiers).toEqual([]);
		expect(
			JSON.parse(serializeSheet(goblin, true))
				.modificadoresSituacionaisDeSalvaguarda,
		).toEqual([
			{
				id: 'scavenger',
				text: 'Favor on Saves against becoming Sickened.',
			},
		]);
	});

	it('respeita a regra da mesa de isentar elfos jogadores da fraqueza a ferro frio', () => {
		const state: Decisions = {
			...dwarf,
			ancestry: 'elf',
			ancestryTraining: 'arcana',
			trainings: { 0: 'survival', 1: 'medicine' },
			elfSkill: 'arcana',
			spells: { elf: 'ward' },
		};
		expect(deriveCharacter(state)).toMatchObject({
			ancestry: { type: 'Feérico' },
			weaknesses: [],
		});
		expect(JSON.parse(serializeSheet(state)).fraquezas).toEqual([]);
		expect(JSON.parse(serializeSheet(state, true)).fraquezas).toEqual([]);
	});

	it('p. 72 reduz apenas o limiar do crítico social de Influência por ocorrência', () => {
		const state: Decisions = {
			...dwarf,
			ancestry: 'human',
			heroClass: 'bard',
			potential: 'luck',
			ancestryTraining: 'medicine',
			perks: {
				initial: { id: 'silver-tongued' },
				ancestry: { id: 'silver-tongued' },
				'class-bard': { id: 'silver-tongued' },
			},
		};
		const third = deriveCharacter(state);
		expect(third.issues).toEqual([]);
		expect(
			third.skillList.find(({ id }) => id === 'influence'),
		).toMatchObject({ difficulty: 14, socialCrit: 17 });
		const second = deriveCharacter({
			...state,
			perks: { ...state.perks, initial: { id: 'bookworm' } },
		});
		expect(
			second.skillList.find(({ id }) => id === 'influence'),
		).toMatchObject({ difficulty: 14, socialCrit: 18 });
		expect(
			deriveCharacter(dwarf).skillList.find(
				({ id }) => id === 'influence',
			)?.socialCrit,
		).toBeUndefined();
	});

	it.each([
		'artificial',
		'beast',
		'cryptid',
		'fae',
		'humanlike',
		'outer',
		'primordial',
		'undead',
		'beyonder',
		'divine',
		'djinn',
		'hellspawn',
		'plant',
		'shapechanger',
		'slime',
		'wyrm',
	])(
		'pp. 68, 109 e 190 aceitam %s como tipo de ser para Criptozoólogo',
		(variant) => {
			const state = {
				...buyer,
				trainings: { 0: 'mysticism', 1: 'survival' } as const,
				perks: { initial: { id: 'cryptozoologist', variant } },
			};
			expect(deriveCharacter(state).issues).toEqual([]);
			expect(
				JSON.parse(serializeSheet(state)).escolhas.talentos.initial,
			).toEqual({ id: 'cryptozoologist', variant });
		},
	);
});

describe('cada distribuição derivada conserva o multiconjunto do livro', () => {
	const printed = [
		[5, 5, 5, 5, 3, 3],
		[6, 5, 5, 4, 3, 3],
		[6, 6, 4, 4, 3, 3],
		[6, 6, 5, 3, 3, 2],
		[7, 5, 4, 4, 3, 3],
		[7, 5, 5, 3, 3, 2],
		[7, 6, 4, 3, 3, 2],
		[7, 7, 3, 3, 2, 2],
	];
	function* permutations(values: number[]): Generator<number[]> {
		if (!values.length) yield [];
		for (const value of new Set(values)) {
			const rest = values.slice();
			rest.splice(rest.indexOf(value), 1);
			for (const tail of permutations(rest)) yield [value, ...tail];
		}
	}
	it.each(printed.map((values, id) => ({ values, id })))(
		'conjunto $id, todas as distribuições únicas',
		({ values, id }) => {
			let tested = 0;
			for (const [
				might,
				dexterity,
				awareness,
				reason,
				presence,
				luck,
			] of permutations(values)) {
				const base = {
					might,
					dexterity,
					awareness,
					reason,
					presence,
					luck,
				};
				const sheet = deriveCharacter({ ...dwarf, array: id, base });
				expect(
					sheet.issues.every(({ area }) => area !== 'atributos'),
				).toBe(true);
				expect(sheet.stats.map(({ value }) => value)).toEqual(
					Object.values(base),
				);
				expect(
					sheet.skillList.find((skill) => skill.id === 'ranged')!
						.difficulty,
				).toBe(20 - 2 * awareness);
				expect(sheet.trainingCount).toBe(Math.ceil(reason / 2));
				expect(sheet.hp).toBe(might + 1);
				tested++;
			}
			expect(tested).toBe([15, 180, 90, 180, 180, 180, 360, 90][id]);
		},
	);

	it('rejeita distribuir um 6 a mais e não coloca zero em atributo indefinido', () => {
		const impossible = deriveCharacter({
			...dwarf,
			base: { ...dwarf.base, luck: 6 },
		});
		expect(impossible.issues.map(({ field }) => field)).toContain('luck');
		expect(impossible.luck).toBeNull();
		expect(deriveCharacter(initialDecisions).hp).toBeNull();
	});

	it('rejeita escolhas registradas em atributos e vagas sem fonte', () => {
		const state: Decisions = {
			...dwarf,
			base: { ...dwarf.base, other: 2 } as Decisions['base'],
			spells: { 'class-1': 'burn' },
			formulas: ['acid-basic'],
			perks: { ...dwarf.perks, 'class-fighter': { id: 'heavy-arms' } },
		};
		expect(deriveCharacter(state).issues.map(({ field }) => field)).toEqual(
			expect.arrayContaining([
				'array',
				'spell-class-1',
				'formulas',
				'perk-class-fighter',
			]),
		);
		expect(() => serializeSheet(state)).toThrow('pendências');
	});

	it('exporta de forma estável e sem modificar escolhas', () => {
		const copy = structuredClone(dwarf);
		expect(serializeSheet(dwarf)).toBe(serializeSheet(dwarf));
		expect(dwarf).toEqual(copy);
		expect(() => serializeSheet(initialDecisions)).toThrow('pendências');
	});

	it('um treino de classe repetido não preenche uma vaga de Razão', () => {
		const state: Decisions = {
			...dwarf,
			trainings: { 0: 'finesse', 1: 'detect' },
		};
		const sheet = deriveCharacter(state);
		expect(sheet.trainings.get('finesse')).toEqual(['Ladino']);
		expect(sheet.issues).toContainEqual(
			expect.objectContaining({ field: 'train-0', severity: 'error' }),
		);
		expect(() => serializeSheet(state)).toThrow('pendências');
	});

	it('Segredo de Mana não pode se apoiar num feitiço de um talento ainda inelegível', () => {
		const state: Decisions = {
			...dwarf,
			ancestry: 'human',
			heroClass: 'barbarian',
			potential: 'luck',
			ancestryTraining: 'brawl',
			trainings: { 0: 'detect', 1: 'ranged' },
			perks: {
				initial: { id: 'secret-of-mana' },
				ancestry: { id: 'magical-secret', variant: 'burn' },
			},
		};
		const unsupported = deriveCharacter(state);
		expect(unsupported.spells).toEqual([]);
		expect(unsupported.mana).toBeNull();
		expect(unsupported.ready).toBe(false);
		const supported = deriveCharacter({
			...state,
			trainings: { 0: 'detect', 1: 'arcana' },
		});
		expect(supported.ready).toBe(true);
		expect(supported.spells.map(({ entry }) => entry.id)).toEqual(['burn']);
		expect(supported.mana).toBe(2);
		expect(supported.castMax).toBe(1);
	});
});
