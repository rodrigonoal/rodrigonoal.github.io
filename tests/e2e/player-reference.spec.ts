import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
	chooseCatalog,
	chooseCatalogName,
	filterCatalog,
	openCatalog,
} from './catalog';
import { downloadCharacter } from './export';

const ancestries = [
	'Humano',
	'Anão',
	'Elfo',
	'Hobbit',
	'Draconato',
	'Goblin',
	'Orc',
];

// Number of filled Complexity symbols on the 18 Playing panels, Alpha 4 pp. 29–63.
const complexity = new Map([
	['Alquimista', 4],
	['Bárbaro', 2],
	['Bardo', 2],
	['Dançarino', 2],
	['Druida', 3],
	['Guerreiro', 1],
	['Pistoleiro', 3],
	['Caçador', 2],
	['Clérigo', 3],
	['Cavaleiro Arcano', 4],
	['Mercador', 3],
	['Pugilista', 2],
	['Paladino', 3],
	['Ladino', 2],
	['Feiticeiro', 3],
	['Vanguarda', 3],
	['Bruxo', 3],
	['Mago', 3],
]);

async function setDice(page: Page, sides: number, faces: number[]) {
	await page.evaluate(
		({ sides, faces }) => {
			const original = Math.random;
			Math.random = () => {
				const face = faces.shift();
				if (faces.length === 0) Math.random = original;
				return face === undefined ? original() : (face - 0.5) / sides;
			};
		},
		{ sides, faces },
	);
}

test('rola as tabelas de criação e de focos do Alpha 4', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/');
	await setDice(page, 6, [4, 6]);
	await page
		.getByRole('button', { name: 'Rolar d66 · Ancestralidade' })
		.click();
	await expect(page.locator('#ancestry option:checked')).toHaveText('Elfo');
	await setDice(page, 6, [3, 5]);
	await page.getByRole('button', { name: 'Rolar d66 · Classe' }).click();
	await expect(page.locator('#heroClass')).toHaveText('Clérigo');
	await setDice(page, 8, [8]);
	await page.getByRole('button', { name: 'Rolar d8 · Valores' }).click();
	await expect(page.locator('#array')).toHaveValue('7');
	await expect(
		page
			.getByRole('combobox', { name: 'Valores', exact: true })
			.locator('option:checked'),
	).toHaveText('7 / 7 / 3 / 3 / 2 / 2');
	await expect(page.locator('#awareness')).toHaveValue('');
	await expect(page.locator('#might')).toHaveValue('');
	await page.getByRole('button', { name: 'Distribuir atributos' }).click();
	await expect(page.locator('#awareness')).toHaveValue('7');
	await expect(page.locator('#might')).toHaveValue('2');
	await expect(
		page.locator('.rollable-field').getByRole('status'),
	).toHaveCount(0);
	await page
		.getByRole('button', { name: 'Preencher treinos livres' })
		.click();
	await expect(page.locator('#ancestryTraining')).not.toHaveValue('');
	await expect(page.locator('#train-0')).not.toHaveValue('');
	await expect(
		page.locator('#treinos .suggestion-controls').getByRole('status'),
	).toHaveCount(0);

	const pack = page.locator('#pack');
	await filterCatalog(page, 'pack', 'zzzz');
	await setDice(page, 6, [2, 2]);
	await pack
		.getByRole('button', { name: 'Rolar d66 · Pacote inicial' })
		.click();
	await expect(pack).toHaveAttribute('data-selected-id', 'conman');
	await expect(pack.locator('option:checked')).toHaveText('Vigarista');
	await expect(pack.getByRole('status')).toHaveCount(0);

	await page
		.getByText('Conjuração, Concentração e Formas de Entrega', {
			exact: true,
		})
		.click();
	const castingHelp = page.locator('.casting-guidance');
	await castingHelp.getByRole('button', { name: 'Foco', exact: true }).first().click();
	const trinketHelp = page.getByRole('dialog', { name: 'Foco', exact: true });
	await expect(trinketHelp).toContainText('duas mãos livres');
	await trinketHelp.getByRole('button', { name: 'Fechar' }).click();
	await page.getByText('Exemplos de Focos', { exact: true }).click();
	await setDice(page, 20, [20]);
	await page.getByRole('button', { name: 'Rolar d20 · Foco arcano' }).click();
	await expect(
		page
			.locator('.rolled-suggestion')
			.filter({ hasText: 'Leque de penas de coruja' }),
	).toHaveText('Leque de penas de coruja');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(
		page
			.locator('.rolled-suggestion')
			.filter({ hasText: 'Fan of owl feathers' }),
	).toHaveText('Fan of owl feathers');
	await setDice(page, 6, [5, 4]);
	await page.getByRole('button', { name: 'Roll d66 · Ancestry' }).click();
	await expect(page.locator('#ancestry option:checked')).toHaveText('Draken');
	await expect(
		page.getByRole('combobox', { name: 'Draconic element' }),
	).toHaveValue('');
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);
});

test('rola Draconato na tabela e sorteia o elemento separadamente', async ({
	page,
}) => {
	await page.goto('/');
	await expect(
		page
			.locator('#ancestry')
			.getByRole('option', { name: 'Draconato', exact: true }),
	).toHaveCount(1);
	await setDice(page, 6, [5, 6]);
	await page
		.getByRole('button', { name: 'Rolar d66 · Ancestralidade' })
		.click();
	await expect(page.locator('#ancestry')).toHaveValue('draken');
	const element = page.getByRole('combobox', { name: 'Elemento dracônico' });
	await expect(element).toHaveValue('');
	await setDice(page, 4, [4]);
	await page
		.getByRole('button', { name: 'Rolar d4 · Elemento dracônico' })
		.click();
	await expect(element).toHaveValue('shock');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(
		page
			.getByRole('combobox', { name: 'Draconic element' })
			.locator('option:checked'),
	).toHaveText('Shock');
});

test('exibe uma única linha de Magia em combate e herda a perícia da classe', async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/');
	await chooseCatalog(page, 'ancestry', 'elf');
	await chooseCatalog(page, 'heroClass', 'wizard');
	await page.locator('#array').selectOption('2');
	await page.locator('#awareness').selectOption('6');
	await page.locator('#reason').selectOption('4');
	await expect(
		page.getByText('Consultar talentos e pré-requisitos', { exact: true }),
	).toHaveCount(0);
	await expect(
		page.getByText('Consultar feitiços na Referência', { exact: true }),
	).toHaveCount(0);
	const elfSkill = page.getByLabel(
		'Perícia de conjuração élfica (Afinidade mágica)',
	);
	await expect(elfSkill).toHaveCount(0);

	const combat = page.locator('#combate');
	const magicRow = combat.getByRole('row').filter({ hasText: 'Magia' });
	await expect(magicRow).toContainText('Arcanismo 12');
	await chooseCatalog(page, 'spell-class-1', 'burn');
	await chooseCatalog(page, 'spell-elf', 'guide');
	await expect(magicRow).toHaveCount(1);
	await expect(magicRow).toContainText('Arcanismo 12');

	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	const magicAttack = combat
		.getByRole('listitem')
		.filter({ hasText: 'Magia' });
	await expect(magicAttack).toContainText('Arcanismo 12');
	await expect(combat.getByRole('combobox')).toHaveCount(0);
	await expect(combat.getByRole('button', { name: /d20/ })).toHaveCount(0);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);

	await page.getByRole('button', { name: 'Criar', exact: true }).click();
	await chooseCatalog(page, 'heroClass', 'fighter');
	await expect(elfSkill).toBeVisible();
	expect(
		await elfSkill
			.locator('option')
			.evaluateAll((options) =>
				options.map((option) => (option as HTMLOptionElement).value),
			),
	).toEqual([
		'',
		'arcana',
		'influence',
		'leadership',
		'mysticism',
		'survival',
	]);
	await elfSkill.selectOption('survival');
	await page.locator('#ancestryTraining').selectOption('survival');
	await expect(magicRow).toContainText('Sobrevivência 8');
	await chooseCatalog(page, 'heroClass', 'wizard');
	await expect(elfSkill).toHaveCount(0);
	await expect(magicRow).toContainText('Arcanismo 12');
});

test('expõe as descrições das ancestralidades e os 18 valores de complexidade em português por padrão', async ({
	page,
}) => {
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
	await expect(
		page.getByRole('button', { name: 'PT — Português', exact: true }),
	).toHaveAttribute('aria-pressed', 'true');
	await expect(
		page.getByRole('heading', { name: 'Recursos e Resistências' }),
	).toBeVisible();
	await expect(
		page.getByRole('button', { name: /^Fortitude/ }),
	).toHaveAccessibleDescription(/Resista a venenos/);
	await expect(page.getByLabel('Descrição e notas de jogo')).toHaveCount(0);
	await expect(page.locator('.choice-description')).toHaveCount(0);
	await expect(
		page.getByText('Comparar ancestralidades', { exact: true }),
	).toHaveCount(0);
	await expect(
		page.getByText('Comparar classes', { exact: true }),
	).toHaveCount(0);
	for (const name of ancestries) {
		await chooseCatalogName(page, 'ancestry', name);
		const description = page.locator('#ancestry-help p');
		await expect(description).toBeVisible();
		expect(
			(await description.innerText()).match(/[^.!?]+[.!?](?=\s|$)/g),
		).toHaveLength(1);
	}

	for (const [name, value] of complexity) {
		await chooseCatalogName(page, 'heroClass', name);
		const description = page.locator('#class-help');
		await expect(
			description.getByRole('img', {
				name: `Complexidade ${value} de 5`,
			}),
		).toBeVisible();
		await expect(description.locator('[data-filled="true"]')).toHaveCount(
			value,
		);
		await expect(description.locator('[data-filled]')).toHaveCount(5);
		expect(
			(await description.locator('p').innerText()).match(
				/[^.!?]+[.!?](?=\s|$)/g,
			),
		).toHaveLength(1);
	}

	await chooseCatalog(page, 'ancestry', 'halfling');
	await chooseCatalog(page, 'heroClass', 'revelator');
	await expect(
		page
			.locator('.choice-description')
			.filter({ hasText: 'O paladino' })
			.getByRole('img', { name: 'Complexidade 3 de 5' }),
	).toBeVisible();
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(
		page
			.getByRole('combobox', { name: 'Ancestry', exact: true })
			.locator('option:checked'),
	).toHaveText('Halfling');
	await expect(
		page.getByRole('combobox', { name: 'Class', exact: true }),
	).toHaveText('Revelator');
	await openCatalog(page, 'heroClass');
	await expect(page.locator('[data-option-id="revelator"]')).toContainText(
		'Revelator',
	);
	await page.keyboard.press('Escape');
	await expect(
		page
			.locator('.choice-description')
			.filter({ hasText: 'The revelator' })
			.getByRole('img', { name: 'Complexity 3 of 5' }),
	).toBeVisible();
});

test('mantém os nomes editoriais e as chaves estáveis no JSON em português', async ({
	page,
}) => {
	await page.goto('/');
	await chooseCatalog(page, 'ancestry', 'halfling');
	await chooseCatalog(page, 'heroClass', 'magus');
	await page.locator('#array').selectOption('2');
	const scores = {
		might: 4,
		dexterity: 6,
		awareness: 6,
		reason: 3,
		presence: 3,
		luck: 4,
	};
	for (const [stat, score] of Object.entries(scores))
		await page.locator(`#${stat}`).selectOption(String(score));
	await page.locator('#train-0').selectOption('detect');
	await page.locator('#train-1').selectOption('brawl');
	for (const [id, value] of [
		['perk-initial', 'pack-mule'],
		['spell-class-1', 'burn'],
		['spell-class-2', 'ward'],
	]) {
		await chooseCatalog(page, id, value);
	}
	const button = page.getByRole('button', { name: /^Exportar ficha/ });
	await expect(button).toBeEnabled();
	const download = await downloadCharacter(page);
	const data = JSON.parse(await readFile(await download.path(), 'utf8'));
	expect(data.idioma).toBe('pt-BR');
	expect(data.identidade.ancestralidade).toMatchObject({
		id: 'halfling',
		nome: 'Hobbit',
	});
	expect(data.identidade.classe).toMatchObject({
		id: 'magus',
		nome: 'Cavaleiro Arcano',
	});

	const gender = page.getByRole('radiogroup', {
		name: 'Gênero do personagem',
	});
	await gender.getByText('Feminino', { exact: true }).click();
	await expect(gender.getByRole('radio', { name: 'Feminino' })).toBeChecked();
	await expect(page.locator('#heroClass')).toHaveText('Cavaleira Arcana');
	await expect(page.locator('#class-help')).toContainText(
		'A cavaleira arcana combina',
	);
	const feminineDownload = await downloadCharacter(page);
	const feminineData = JSON.parse(
		await readFile(await feminineDownload.path(), 'utf8'),
	);
	expect(feminineData.identidade.genero).toBe('feminine');
	expect(feminineData.identidade.classe).toEqual({
		id: 'magus',
		nome: 'Cavaleira Arcana',
	});
	expect(feminineData.escolhas).toEqual(data.escolhas);

	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(page.locator('.character-identity-line')).toHaveText(
		'Hobbit · Cavaleira Arcana',
	);
	await page.getByRole('link', { name: 'Referência', exact: true }).click();
	await page
		.getByRole('navigation', { name: 'Catálogos de regras' })
		.getByRole('link', { name: 'Classes' })
		.click();
	await page
		.getByRole('searchbox', { name: 'Buscar classes' })
		.fill('Cavaleiro Arcano');
	await page
		.getByRole('button', { name: 'Ver classe Cavaleira Arcana' })
		.click();
	await expect(
		page.getByRole('dialog', { name: 'Cavaleira Arcana' }),
	).toContainText('A cavaleira arcana combina');
	await page.keyboard.press('Escape');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(
		page.getByRole('button', { name: 'View class Magus' }),
	).toBeVisible();
	await page.getByRole('link', { name: 'Sheet', exact: true }).click();
	await expect(page.locator('.character-identity-line')).toHaveText(
		'Halfling · Magus',
	);
});

test('consulta regras no celular offline sem alterar a ficha, a exportação ou o idioma da ficha', async ({
	context,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await chooseCatalog(page, 'ancestry', 'dwarf');
	await chooseCatalog(page, 'heroClass', 'rogue');
	await page.getByLabel('Nome do personagem').fill('Hazel');
	await page.locator('#array').selectOption('2');
	const scores = {
		might: 4,
		dexterity: 6,
		awareness: 6,
		reason: 3,
		presence: 3,
		luck: 4,
	};
	for (const [stat, score] of Object.entries(scores))
		await page.locator(`#${stat}`).selectOption(String(score));
	await page.locator('#train-0').selectOption('detect');
	await page.locator('#train-1').selectOption('survival');
	await chooseCatalog(page, 'perk-initial', 'ambusher');
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(
		page.getByRole('heading', { name: 'Anotações', exact: true }),
	).toHaveCount(0);
	await expect(
		page.getByRole('link', { name: 'Anotações', exact: true }),
	).toHaveCount(0);
	await expect(page.getByLabel('Descrição e notas de jogo')).toHaveCount(0);

	const exportButton = page.getByRole('button', { name: /^Exportar ficha/ });
	const exportFile = async () => {
		await expect(exportButton).toBeEnabled();
		const download = await downloadCharacter(page);
		expect(download.suggestedFilename()).toBe('hazel-vagabond.json');
		return readFile(await download.path(), 'utf8');
	};
	const before = await exportFile();
	await context.setOffline(true);
	const navigation = page.getByRole('navigation', { name: 'Navegação principal' });
	await expect(navigation.getByRole('link')).toHaveText([
		'Ficha', 'Guia do Jogador', 'Referência', 'Sobre',
	]);
	const aboutLink = navigation.getByRole('link', { name: 'Sobre', exact: true });
	await aboutLink.press('Enter');
	const about = page.locator('#sobre');
	await expect(about).toBeFocused();
	await expect(aboutLink).toHaveAttribute('aria-current', 'page');
	await expect(about.getByRole('heading', { name: 'Sobre Vagabond' })).toBeVisible();
	await expect(about).toContainText('Taron “Indestructoboy” Pounds');
	await expect(about.getByRole('region', { name: 'Como se joga?' })).toContainText('role 1d20');
	await expect(about.getByRole('region', { name: 'Magia livre' })).toContainText('Minha parte favorita');
	await expect(
		about.getByRole('link', { name: 'Livro oficial na Land of the Blind' }),
	).toHaveAttribute('href', 'https://landoftheblind.myshopify.com/');
	const guideLink = page.getByRole('link', {
		name: 'Guia do Jogador',
		exact: true,
	});
	await guideLink.focus();
	await page.keyboard.press('Enter');
	const guide = page.getByRole('main');
	await expect(guide).toBeFocused();
	await expect(
		guide.getByRole('heading', { name: 'Guia do Jogador' }),
	).toBeVisible();
	await expect(guide.getByRole('heading', { name: 'Sobre Vagabond' })).toHaveCount(0);
	const ruleHeadings = guide.getByRole('heading', { level: 2 });
	const categories = guide.getByRole('combobox', {
		name: 'Ir para categoria',
	});
	await expect(categories).toBeVisible();
	const firstCategory = await categories
		.locator('option:not(:disabled)')
		.first()
		.getAttribute('value');
	await categories.selectOption(firstCategory!);
	await expect(guide.locator(`#${firstCategory} h2`)).toBeFocused();
	await expect(guideLink).toHaveAttribute('aria-current', 'page');
	await expect(exportButton).toHaveCount(0);
	await expect(ruleHeadings).toHaveCount(12);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);

	const search = guide.getByRole('searchbox', { name: 'Buscar regras' });
	await search.fill('critico dificuldade');
	await expect(
		guide.getByText('Testes, dificuldade e críticos', { exact: true }),
	).toBeVisible();
	await expect(guide.getByText(/20 natural é um crítico/)).toBeVisible();
	await search.fill('Hinder');
	await expect(
		guide.getByText('Vantagem e Desvantagem', { exact: true }),
	).toBeVisible();
	const modifiers = guide
		.locator('.guide-text p')
		.filter({ hasText: 'subtraia 1d6' });
	await expect(modifiers).toBeVisible();
	await expect(modifiers.locator('strong')).toHaveText([
		'Vantagem',
		'Desvantagem',
		'Desvantagem',
	]);
	await search.fill('Trinket');
	await expect(
		guide.getByText('Foco de conjuração', { exact: true }),
	).toBeVisible();
	await expect(
		guide
			.locator('.guide-text p')
			.filter({ hasText: 'as duas mãos livres ou com um Foco em mãos' }),
	).toBeVisible();
	await expect(
		guide
			.locator('.guide-text p')
			.filter({ hasText: 'Ressonância harmônica' }),
	).toContainText('instrumento musical');
	await search.fill('Concentracao');
	await expect(
		guide.getByText('Concentração, duração e efeitos contínuos', {
			exact: true,
		}),
	).toBeVisible();
	await search.fill('Formas de entrega');
	const figures = guide.locator('.guide-delivery figure');
	await expect(figures).toHaveCount(9);
	await expect(figures.first()).toBeVisible();
	await expect(guide.getByRole('img', { name: 'A área circular tem o conjurador no centro.' })).toBeVisible();
	await expect(guide.getByRole('img', { name: 'A esfera tem seu próprio centro à distância.' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
	await search.fill('Tempo e rituais');
	const time = guide.getByRole('table', { name: 'Unidades de tempo' });
	await expect(time.getByRole('rowheader')).toHaveText(['Rodada', 'Cena', 'Jornada']);
	await expect(time.getByText('6 horas · 36 Cenas')).toBeVisible();
	await search.fill('dados de estudo');
	await expect(guide.getByText(/resultado é 15/)).toBeVisible();
	await search.fill('capacidade espaços carga');
	await expect(guide.getByText(/sete flechas/)).toBeVisible();
	await search.fill('Mana Max por Feitico');
	await expect(
		guide.getByText('Mana, limite e amplificação', { exact: true }),
	).toBeVisible();
	await search.fill('1d6!');
	await expect(guide.getByText(/Em 1d6!,/)).toBeVisible();
	await search.fill('zzzz-sem-regra');
	await expect(guide.getByRole('status')).toHaveText(
		'Nenhuma regra encontrada.',
	);
	const clear = guide.getByRole('button', { name: 'Limpar busca' });
	await clear.focus();
	await page.keyboard.press('Enter');
	await expect(search).toHaveValue('');
	await expect(search).toBeFocused();
	await expect(ruleHeadings).toHaveCount(12);

	await search.fill('Fadiga');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(
		guide.getByRole('heading', { name: 'Player Guide' }),
	).toBeVisible();
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await expect(about.getByRole('heading', { name: 'About Vagabond' })).toBeVisible();
	await expect(about).toContainText('pulp fantasy tabletop RPG');
	await page.getByRole('link', { name: 'Player Guide' }).click();
	await expect(guide).toHaveAttribute('lang', 'en');
	const englishSearch = guide.getByRole('searchbox', {
		name: 'Search rules',
	});
	await expect(englishSearch).toHaveValue('Fadiga');
	await expect(
		guide.getByText('Rest, Breather and Fatigue', { exact: true }),
	).toBeVisible();
	await englishSearch.fill('Casting Trinkets');
	await expect(guide.getByText(/Cast with both hands free/)).toBeVisible();
	await englishSearch.fill('no-such-rule');
	await expect(guide.getByRole('status')).toHaveText('No rules found.');
	await guide.getByRole('button', { name: 'Clear search' }).click();
	await expect(
		guide.getByRole('combobox', { name: 'Jump to category' }),
	).toBeVisible();
	await page.getByRole('link', { name: 'Sheet', exact: true }).click();
	await expect(page.getByRole('main')).toBeFocused();
	await expect(
		page.getByRole('heading', { name: 'Hazel', exact: true }),
	).toBeVisible();
	await expect(
		page.getByRole('button', { name: /^Export sheet/ }),
	).toBeEnabled();
	await page
		.getByRole('button', { name: 'PT — Português', exact: true })
		.click();
	await expect(
		page.getByRole('button', { name: 'Jogar', exact: true }),
	).toHaveAttribute('aria-pressed', 'true');
	expect(await exportFile()).toBe(before);
});
