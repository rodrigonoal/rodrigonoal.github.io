import { describe, expect, it } from 'vitest';
import { initialDecisions } from '../src/domain/choices';
import type { Decisions } from '../src/domain/choices';
import { filename, serializeMarkdown } from '../src/export/sheet';
import { buyer } from './fixtures/purchases';

describe('Markdown export', () => {
	const wizard: Decisions = {
		...buyer,
		name: 'Érica | [aventureira]',
		gender: 'feminine',
		heroClass: 'wizard',
		trainings: { 0: 'detect', 1: 'brawl' },
		perks: { initial: { id: 'resourceful' } },
		spells: {
			'class-1': 'burn',
			'class-2': 'ward',
			'class-3': 'sleep',
			'class-4': 'light',
		},
		purchases: [{ id: 'dagger', quantity: 1 }],
		weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
	};

	it('exports localized character statistics, resources, weapons and spells as Markdown', () => {
		const pt = serializeMarkdown(wizard);
		expect(pt).toContain('# Érica \\| \\[aventureira\\]');
		expect(pt).toContain('Draconata (Ácido) · Maga · Nível 1');
		expect(pt).toContain('## Resistências');
		expect(pt).toContain('| Adaga | d4 |');
		expect(pt).toMatch(
			/^\| Sopro do dragão \| 2d6! \| — \| Cone de 5 m \| — \| (?:Fortitude|Vontade) \d+ \|$/m,
		);
		expect(pt).toMatch(
			/^\| Magia \| — \| — \| — \| — \| Arcanismo \d+ \|$/m,
		);
		expect(pt).toMatch(/^- \*\*Agarrar\*\*$/m);
		expect(pt).not.toContain('Um herói agarrado');
		expect(pt).toContain('### Combustão');
		expect(pt).toContain('**Mana Máx. por Feitiço** · 3');
		expect(pt).toContain('## Inventário');
		expect(pt).not.toContain('**Conjuração**');
		expect(pt.split('\n').filter((line) => line.startsWith('## '))).toEqual(
			[
				'## Atributos',
				'## Recursos',
				'## Velocidades',
				'## Resistências',
				'## Perícias',
				'## Ataques',
				'## Inventário',
				'## Modificadores e sentidos',
				'## Regras dos ataques',
				'## Traços e habilidades',
				'## Talentos',
				'## Feitiços',
			],
		);

		const en = serializeMarkdown(wizard, true);
		expect(en).toContain('Draken (Acid) · Wizard · Level 1');
		expect(en).toContain('## Saves');
		expect(en).toContain('### Burn');
		expect(en).toContain('**Damage** · Fire');
		expect(en).toMatch(/^\| Magic \| — \| — \| — \| — \| Arcana \d+ \|$/m);
		expect(en).toMatch(/^- \*\*Grapple\*\*$/m);
		expect(en).not.toContain('A grappled Hero');
		expect(filename(wizard.name, 'md')).toBe(
			'erica-aventureira-vagabond.md',
		);
	});

	it('includes the known formulas of an alchemist', () => {
		const markdown = serializeMarkdown(
			{
				...wizard,
				heroClass: 'alchemist',
				spells: {},
				formulas: [
					'acid-basic',
					'acid-oxidizing',
					'oil-basic',
					'oil-anointing',
				],
			},
			true,
		);
		expect(markdown).toContain('## Alchemical formulas');
		expect(markdown).toContain('### Acid, Basic');
		expect(markdown).toContain('**Requirement** · Equipped Alchemy Tools');
	});

	it('rejects an incomplete character with the same validation as the JSON export', () => {
		expect(() => serializeMarkdown(initialDecisions)).toThrow('pendências');
	});
});
