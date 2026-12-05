import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { chooseCatalog } from './catalog';
import { downloadCharacter } from './export';

const normal = {
	might: 4,
	dexterity: 6,
	awareness: 6,
	reason: 3,
	presence: 3,
	luck: 4,
};
const higherReason = { ...normal, reason: 4, luck: 3 };

async function base(
	page: Page,
	ancestry: string,
	heroClass: string,
	{
		scores = normal,
		element,
	}: { scores?: typeof normal; element?: string } = {},
) {
	await chooseCatalog(page, 'ancestry', ancestry);
	if (element) await page.locator('#resistance').selectOption(element);
	await chooseCatalog(page, 'heroClass', heroClass);
	await page.locator('#array').selectOption('2');
	for (const [stat, score] of Object.entries(scores))
		await page.locator(`#${stat}`).selectOption(String(score));
}

async function training(page: Page, ...skills: string[]) {
	for (const [index, skill] of skills.entries())
		await page.locator(`#train-${index}`).selectOption(skill);
}

async function pick(page: Page, picker: string, id: string) {
	await chooseCatalog(page, picker, id);
	await expect(page.locator(`#${picker}`)).toHaveAttribute(
		'data-selected-id',
		id,
	);
}

async function buy(page: Page, id: string, query?: string) {
	const shop = page.locator('#compras');
	if ((await shop.getAttribute('open')) === null)
		await shop.locator('summary').first().click();
	await chooseCatalog(page, 'gear-option', id, query);
	await shop.getByRole('button', { name: /^Comprar/ }).click();
}

async function exportData(page: Page) {
	const download = await downloadCharacter(page);
	const path = await download.path();
	if (!path) throw new Error('Arquivo exportado não encontrado');
	return {
		data: JSON.parse(await readFile(path, 'utf8')),
		filename: download.suggestedFilename(),
	};
}

async function fit(page: Page) {
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('avisa quando a conjuração exige trocar o equipamento em mãos', async ({
	page,
}) => {
	await base(page, 'draken', 'wizard', { element: 'fire' });
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'resourceful');
	for (const [index, spell] of ['burn', 'ward', 'sleep', 'light'].entries())
		await pick(page, `spell-class-${index + 1}`, spell);
	const casting = page.locator('#casting-equipment');
	const { left, right } = {
		left: page.locator('#hand-left'),
		right: page.locator('#hand-right'),
	};
	const status = casting.getByRole('status');
	const combat = page.locator('#combate');
	await expect(status).toContainText('As duas mãos estão livres');
	await buy(page, 'dagger', 'adaga');
	await expect(left).toHaveValue('');
	await left.selectOption('weapon:dagger|1|1h');
	await expect(combat.getByRole('status')).toContainText(
		'libere as duas mãos',
	);
	await buy(page, 'trinket', 'foco');
	await expect(status).toContainText('segure um Foco válido');
	await expect(right).toHaveValue('');
	await expect(
		page.getByRole('button', { name: /^Exportar ficha/ }),
	).toBeEnabled();
	await right.selectOption('focus:trinket');
	await expect(status).toHaveText('Foco de conjuração em uso · Foco');
	await expect(combat).toContainText('2/2 mãos · 1/3 espaços');
	await expect(combat.getByRole('status')).toHaveCount(0);
	const { data } = await exportData(page);
	expect(data.escolhas.focoEmpunhado).toBe('trinket');
	expect(data.combate.maosOcupadas).toBe(2);

	const item = page.locator('#buy-trinket');
	await item.locator('summary').click();
	await expect(item.getByRole('spinbutton', { name: 'Quantidade deixada fora da carga' })).toHaveCount(0);
	await item.getByRole('button', { name: 'Remover uma unidade comprada' }).click();
	await expect(right).toHaveValue('');
	await expect(left).toHaveValue('weapon:dagger|1|1h');
	await expect(status).toContainText('segure um Foco válido');
	await pick(page, 'perk-initial', 'athame');
	await expect(status).toContainText('segure um Foco válido');
	await casting
		.getByRole('combobox', { name: 'Adaga designada no ritual' })
		.selectOption('dagger|1');
	await expect(status).toHaveText('Foco de conjuração em uso · Adaga');
	await expect(combat).toContainText('1/2 mãos · 1/3 espaços');
});

test('variante metálica e uso alquímico de um personagem sem fórmulas', async ({
	page,
}) => {
	await base(page, 'draken', 'vanguard', { element: 'acid' });
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'pack-mule');
	const shop = page.locator('#compras');
	await shop.locator('summary').first().click();
	await chooseCatalog(page, 'gear-option', 'club');
	await shop.locator('#gear-metal').selectOption('adamant');
	const submit = shop.getByRole('button', { name: /^Comprar/ });
	await expect(submit).toBeDisabled();
	const approval = shop.getByRole('combobox', {
		name: 'Variante metálica · decisão da mesa',
	});
	await approval.focus();
	await approval.press('ArrowDown');
	await expect(submit).toBeEnabled();
	await submit.click();
	await page.locator('#hand-left').selectOption('weapon:club@adamant|1|1h');
	await buy(page, 'acid-basic');
	const alchemyUse = page.getByText('Usar itens alquímicos', { exact: true });
	await alchemyUse.click();
	await expect(
		alchemyUse
			.locator('..')
			.getByText(/arma improvisada com a propriedade Arremessável/i),
	).toBeVisible();
	const { data } = await exportData(page);
	expect(data.inventario.riqueza.cobre).toBe(15000);
	expect(data.combate.ataques[1]).toMatchObject({ damage: 'd4 + 1' });
	expect(data.inventario.regrasDeUsoAlquimico).toBeTruthy();
	expect(data.decisoesDaMesa).toContainEqual(
		expect.stringContaining('Clava em adamante'),
	);
});

test('Segredo arcano e concessão obrigatória preservam as duas formas de conjuração', async ({
	page,
}) => {
	await base(page, 'draken', 'druid', { element: 'cold' });
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'magical-secret');
	await pick(page, 'perk-spell-initial', 'polymorph');
	await pick(page, 'spell-class-1', 'ward');
	await expect(
		page.getByRole('button', { name: /^Exportar ficha/ }),
	).toBeDisabled();
	await page.locator('#spell-overlap').selectOption('class-replacement');
	await pick(page, 'spell-class-replacement', 'burn');
	const { data } = await exportData(page);
	expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual([
		'polymorph',
		'ward',
		'burn',
	]);
	expect(
		data.magia.feiticos[0].conjuracoes.map(({ id }: { id: string }) => id),
	).toEqual(['survival', 'arcana', 'influence', 'mysticism']);
});

test('Hazel no desktop, compra pesquisável, armadura, armas e download', async ({
	page,
}) => {
	await expect(page.getByPlaceholder('Novo personagem')).toBeVisible();
	await expect(
		page.getByRole('button', { name: 'Exportar ficha', exact: true }),
	).toBeDisabled();
	await fit(page);
	await page.screenshot({ path: 'docs/desktop-initial.png' });
	await base(page, 'dwarf', 'rogue');
	await page.getByLabel('Nome do personagem').fill('Hazel');
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'ambusher');
	await buy(page, 'light-armor', 'armadura leve');
	await buy(page, 'dagger', 'adaga');
	await buy(page, 'shortbow');
	await buy(page, 'quiver');
	await page.locator('#compras summary').first().click();
	await page.locator('#armor').selectOption('light-armor');
	const left = page.locator('#hand-left');
	const right = page.locator('#hand-right');
	await left.selectOption('weapon:dagger|1|1h');
	const attackTable = page.getByRole('table', {
		name: 'Ataques disponíveis',
	});
	const dagger = attackTable
		.getByRole('row')
		.filter({
			has: page.getByRole('rowheader', { name: 'Adaga', exact: true }),
		});
	await expect(dagger).toContainText('Finesse 8');
	await expect(dagger).not.toContainText('Armas Brancas');
	await expect(dagger.locator('.attack-maneuver')).toContainText('Arremesso');
	await expect(dagger.locator('.attack-maneuver')).toContainText('Finesse 8');
	const unarmed = attackTable
		.getByRole('row')
		.filter({ hasText: 'Desarmado' });
	await expect(unarmed).toContainText('Agarrar');
	await expect(unarmed).not.toContainText('Briga');
	await page.getByText('Regras dos ataques', { exact: true }).click();
	await expect(
		page.locator('.attack-rules').getByText(/Um herói agarrado/),
	).toBeVisible();
	await page.getByText('Regras dos ataques', { exact: true }).click();
	await left.selectOption('weapon:shortbow|1|2h');
	await expect(right).toHaveValue('weapon:shortbow|1|2h');
	const { data, filename } = await exportData(page);
	expect(filename).toBe('hazel-vagabond.json');
	expect(data.recursos.pv).toEqual({ atual: 5, maximo: 5 });
	expect(
		data.salvaguardas.map(
			({ difficulty }: { difficulty: number }) => difficulty,
		),
	).toEqual([12, 9, 14]);
	expect(data.pericias).toHaveLength(14);
	expect(data.inventario.riqueza.cobre).toBe(19000);
	expect(data.combate.ataques).toHaveLength(1);
	expect(
		data.habilidades.talentos.map(({ id }: { id: string }) => id),
	).toEqual(
		expect.arrayContaining([
			'tough',
			'ambusher',
			'infravision',
			'resourceful',
		]),
	);
	expect(JSON.stringify(data)).not.toContain('"page"');
	await expect(unarmed).toHaveCount(0);
	await expect(
		attackTable.getByRole('row').filter({ hasText: 'Arco curto' }),
	).toContainText('19+');
	const reflex = page.getByRole('button', { name: 'Reflexos 9' });
	await reflex.hover();
	const tooltip = page.getByRole('tooltip');
	await expect(tooltip).toContainText('Penalidade da armadura +1');
	await expect(tooltip).not.toContainText('Dificuldade base');
	await tooltip.hover();
	await expect(tooltip).toBeVisible();
	await page.mouse.move(0, 0);
	await expect(tooltip).toHaveCount(0);
	const endure = page.getByRole('button', { name: 'Fortitude 12' });
	await endure.focus();
	await expect(tooltip).toContainText('Resista a venenos');
	await page.keyboard.press('Escape');
	await expect(tooltip).toHaveCount(0);
	await expect(endure).toBeFocused();
	await fit(page);
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.screenshot({ path: 'docs/desktop-final.png', fullPage: true });
});

test('Humano ganha duas escolhas de talento e recálculo de Razão', async ({
	page,
}) => {
	await base(page, 'human', 'barbarian', { scores: higherReason });
	await page.locator('#potential').selectOption('reason');
	await page.locator('#ancestryTraining').selectOption('brawl');
	await training(page, 'detect', 'arcana', 'ranged');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-ancestry', 'new-training');
	await page.locator('#variant-ancestry').selectOption('craft');
	const { data } = await exportData(page);
	expect(
		data.atributos.find(({ id }: { id: string }) => id === 'reason').value,
	).toBe(5);
	expect(data.inventario.espacos.maximo).toBe(14);
	expect(
		data.pericias.find(({ id }: { id: string }) => id === 'craft').trained,
	).toBe(true);
});

test('Elfo Guerreiro exporta em português e inglês preservando as decisões', async ({
	page,
}) => {
	await base(page, 'elf', 'fighter');
	await page.locator('#ancestryTraining').selectOption('arcana');
	await training(page, 'brawl', 'survival');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-class-fighter', 'heavy-arms');
	await pick(page, 'spell-elf', 'ward');
	await page.locator('#elfSkill').selectOption('arcana');
	await pick(page, 'pack', 'conman');
	await expect(page.locator('#recursos')).not.toContainText('ferro frio');
	const pt = (await exportData(page)).data;
	expect(pt.recursos.mana).toBeNull();
	expect(pt.magia.feiticos[0].conjuracoes[0]).toMatchObject({
		id: 'arcana',
		difficulty: 14,
		discount: 1,
	});
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByRole('heading', { name: 'Identity' })).toBeVisible();
	await expect(
		page
			.getByRole('combobox', { name: 'Ancestry', exact: true })
			.locator('option:checked'),
	).toHaveText('Elf');
	const en = (await exportData(page)).data;
	expect(en.idioma).toBe('en');
	expect(en.identidade.ancestralidade.nome).toBe('Elf');
	expect(en.magia.feiticos[0].name).toBe('Ward');
	expect(en.escolhas).toEqual(pt.escolhas);
	await page
		.getByRole('button', { name: 'PT — Português', exact: true })
		.click();
	await expect(
		page.getByRole('heading', { name: 'Identidade' }),
	).toBeVisible();
	await pick(page, 'pack', 'charlatan');
	const updated = (await exportData(page)).data;
	expect(updated.inventario.riqueza.cobre).toBe(23400);
	expect(
		updated.inventario.itens.find(
			({ id }: { id: string }) => id === 'backpack',
		).quantidade,
	).toBe(1);
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(page.locator('#resistencias-jogo')).not.toContainText('ferro frio');
});

test.describe('Ficha com toque', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

	test('Hobbit no celular veste armadura pesada com penalidade', async ({
		page,
	}) => {
		await fit(page);
		await page.screenshot({ path: 'docs/mobile-initial.png' });
		await base(page, 'halfling', 'dancer');
		await training(page, 'arcana', 'detect');
		await pick(page, 'perk-initial', 'new-training');
		await page.locator('#variant-initial').selectOption('survival');
		const movement = page.locator('.speed-grid');
		const combatSpeed = movement.locator('strong').nth(0);
		const crawl = movement.locator('strong').nth(1);
		const travel = movement.locator('strong').nth(2);
		await expect(movement.locator('dt')).toHaveText([
			'Combate',
			'Exploração',
			'Viagem',
		]);
		await expect(combatSpeed).toHaveText('12 m');
		await expect(crawl).toHaveText('31,5 m');
		await expect(movement.getByText('21 quadrados', { exact: true })).toBeVisible();
		await expect(travel).toHaveText('16 km');
		await page.getByRole('button', { name: 'EN — English', exact: true }).click();
		await expect(travel).toHaveText('16 km');
		await page.getByRole('button', { name: 'PT — Português', exact: true }).click();
		await buy(page, 'heavy-armor');
		await page.locator('#compras summary').first().click();
		await page.locator('#armor').selectOption('heavy-armor');
		await expect(combatSpeed).toHaveText('0 m');
		await expect(page.locator('.speed-condition')).toHaveText('Contido');
		await expect(travel).toHaveText('0 km');
		const reflex = page.getByRole('button', { name: 'Reflexos 10' });
		await reflex.tap();
		const tooltip = page.getByRole('tooltip');
		await expect(tooltip).toBeInViewport({ ratio: 1 });
		await expect(tooltip).toContainText(
			'Penalidade da armadura +2',
		);
		await expect(tooltip).toContainText('Role dois d20');
		await fit(page);
		await reflex.tap();
		await expect(tooltip).toHaveCount(0);
		const { data } = await exportData(page);
		expect(data.recursos.condicoes[0].id).toBe('restrained');
		expect(data.recursos.armadura).toBe(3);
		expect(data.movimento.efetivoPes).toBe(0);
		expect(
			data.salvaguardas.find(({ id }: { id: string }) => id === 'reflex')
				.difficulty,
		).toBe(10);
		await fit(page);
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.screenshot({
			path: 'docs/mobile-final.png',
			fullPage: true,
		});
		await page.getByRole('button', { name: 'Jogar', exact: true }).click();
		await expect(combatSpeed).toHaveText('0 m');
		await expect(crawl).toBeVisible();
		await expect(travel).toHaveText('0 km');
		await page
			.getByRole('button', { name: 'EN — English', exact: true })
			.click();
		await expect(combatSpeed).toHaveText('0 ft');
		await expect(travel).toHaveText('0 km');
		await expect(movement.locator('dt')).toHaveText([
			'Combat',
			'Crawl',
			'Travel',
		]);
		await expect(crawl).toHaveText('105 ft');
		await expect(movement.getByText('21 squares', { exact: true })).toBeVisible();
		await fit(page);
	});
});

test('Draconato registra escamas, resistência escolhida e o sopro de energia', async ({ page }) => {
	await base(page, 'draken', 'vanguard');
	await training(page, 'detect', 'arcana');
	const perk = page.locator('#perk-initial');
	await expect(perk.locator('select')).not.toHaveAttribute('multiple');
	await expect(perk).toHaveAttribute('data-selected-id', '');
	await pick(page, 'perk-initial', 'new-training');
	await page.locator('#variant-initial').selectOption('survival');
	const element = page.getByRole('combobox', { name: 'Elemento dracônico' });
	await expect(element.locator('option')).toHaveText([
		'Selecione',
		'Ácido',
		'Frio',
		'Fogo',
		'Choque',
	]);
	await expect(
		page.getByRole('button', { name: 'Exportar ficha' }),
	).toBeDisabled();
	await page
		.getByRole('link', { name: 'Escolha o elemento do Draconato.' })
		.click();
	await expect(element).toBeFocused();
	await element.selectOption('shock');
	const breathRow = page
		.getByRole('row')
		.filter({ hasText: 'Sopro do dragão' });
	await expect(breathRow).toContainText('2d6!');
	await expect(breathRow).not.toContainText('Choque');
	await expect(breathRow).toContainText('Fortitude 12');
	await expect(breathRow).toContainText('Vontade 14');
	const { data } = await exportData(page);
	expect(data.identidade.ancestralidade).toMatchObject({
		id: 'draken',
		nome: 'Draconato (Choque)',
	});
	expect(data.recursos.armadura).toBe(1);
	expect(data.resistencias).toEqual(['Metade do dano de choque.']);
	expect(data.combate.ataqueNatural.text).toContain('2d6');
	expect(data.combate.ataqueNatural.text).toContain('cone de 15 pés');
	await element.selectOption('fire');
	await expect(breathRow).not.toContainText('Fogo');
	const { data: fire } = await exportData(page);
	expect(fire.resistencias).toEqual(['Metade do dano de fogo.']);
	expect(fire.combate.ataqueNatural).toEqual(data.combate.ataqueNatural);
	await page.locator('#presence').selectOption('');
	await page.locator('#might').selectOption('3');
	await page.locator('#presence').selectOption('4');
	await expect(breathRow).toContainText('Vontade 13');
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	const playBreath = page
		.getByRole('listitem')
		.filter({
			has: page.getByRole('heading', { name: 'Sopro do dragão' }),
		});
	await expect(playBreath).toContainText('Vontade 13');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	const englishBreath = page
		.getByRole('listitem')
		.filter({ has: page.getByRole('heading', { name: 'Breath Attack' }) });
	await expect(englishBreath).toContainText('Will 13');
	await page
		.getByRole('button', { name: 'PT — Português', exact: true })
		.click();
	await page.getByRole('button', { name: 'Criar', exact: true }).click();
	await chooseCatalog(page, 'ancestry', 'orc');
	await expect(element).toHaveCount(0);
	await expect(
		page.getByRole('row').filter({ hasText: 'Sopro' }),
	).toHaveCount(0);
	await chooseCatalog(page, 'ancestry', 'draken');
	await expect(element).toHaveValue('');
});

test('mostra o ataque mais fácil da adaga e prefere Armas Brancas no empate', async ({
	page,
}) => {
	await base(page, 'draken', 'vanguard', { element: 'fire' });
	await buy(page, 'dagger', 'adaga');
	await page.locator('#hand-left').selectOption('weapon:dagger|1|1h');
	const dagger = page
		.getByRole('row')
		.filter({
			has: page.getByRole('rowheader', { name: 'Adaga', exact: true }),
		});
	await expect(dagger).toContainText('Armas Brancas 12');
	await expect(dagger).not.toContainText('Finesse');

	await training(page, 'finesse');
	await expect(dagger).toContainText('Finesse 8');
	await expect(dagger).not.toContainText('Treinada');
	await expect(dagger).not.toContainText('Armas Brancas');

	await page.locator('#luck').selectOption('');
	await page.locator('#dexterity').selectOption('4');
	await page.locator('#luck').selectOption('6');
	await expect(dagger).toContainText('Armas Brancas 12');
	await expect(dagger).not.toContainText('Finesse');
	await expect(dagger.locator('.attack-maneuver')).toContainText('Arremesso');
	await expect(dagger.locator('.attack-maneuver')).toContainText(
		'Armas Brancas 12',
	);
});

test('a vaga de Bruxa explica Misticismo e aceita um só talento', async ({
	page,
}) => {
	await base(page, 'draken', 'witch', { element: 'fire' });
	const slot = page.locator('#perk-class-witch');
	const select = slot.locator('select');
	await expect(select).toHaveAccessibleDescription(/Treinamento: Misticismo/);
	await expect(
		slot.getByText('Treinamento: Misticismo', { exact: true }),
	).toBeVisible();
	await expect(
		slot.getByRole('button', { name: /Consultar indisponíveis/ }),
	).toHaveCount(0);
	await expect(select.locator('option[value="climber"]')).toHaveCount(0);
	await select.selectOption('familiar');
	await expect(select).toHaveValue('familiar');
	await expect(select.locator('option:checked')).toHaveCount(1);
	await slot.locator('summary').click();
	await expect(
		slot.getByText('Treino em Arcanismo ou Misticismo', { exact: true }),
	).toBeVisible();
});

test('a decisão da mesa continua acessível antes de selecionar Arma instantânea', async ({
	page,
}) => {
	await base(page, 'draken', 'wizard', { element: 'fire' });
	await pick(page, 'spell-class-1', 'aqua');
	const talent = page.locator('#perk-initial-input');
	await expect(talent.locator('option[value="instant-weapon"]')).toHaveCount(
		0,
	);
	await page
		.getByText('Arma Instantânea · Decisão Da Mesa', { exact: true })
		.click();
	await page.locator('#object-spell-aqua').selectOption('confirmed');
	await talent.selectOption('instant-weapon');
	await expect(talent).toHaveValue('instant-weapon');
});

test('Goblin Alquimista consulta um item caro e escolhe quatro fórmulas elegíveis', async ({
	page,
}) => {
	await base(page, 'goblin', 'alchemist');
	await training(page, 'detect', 'melee');
	await pick(page, 'perk-initial', 'new-training');
	await page.locator('#variant-initial').selectOption('survival');
	const formula = page.locator('#formula-0').getByRole('combobox');
	await expect(
		formula.locator('option[value="acid-green-slime"]'),
	).toHaveCount(0);
	await pick(page, 'formula-2', 'oil-basic');
	await expect(formula).toHaveValue('');
	await expect(formula.locator('option[value="oil-basic"]')).toHaveCount(0);
	await page.getByRole('link', { name: 'Consultar alquimia' }).click();
	await page
		.getByRole('searchbox', { name: 'Buscar itens alquímicos' })
		.fill('lodo verde');
	await page
		.getByRole('button', {
			name: 'Ler item alquímico Ácido De Lodo Verde',
			exact: true,
		})
		.click();
	await expect(
		page.getByRole('dialog', { name: 'Ácido De Lodo Verde' }),
	).toContainText('5 o');
	await page.keyboard.press('Escape');
	await page.goBack();
	await expect(page.locator('#formula-2').getByRole('combobox')).toHaveValue(
		'oil-basic',
	);
	await pick(page, 'formula-0', 'acid-basic');
	await pick(page, 'formula-1', 'acid-oxidizing');
	await pick(page, 'formula-3', 'oil-anointing');
	await expect(
		page
			.locator('#alquimia')
			.getByRole('img', { name: 'Dano: Ácido · d6', exact: true }),
	).toHaveCount(2);
	const { data } = await exportData(page);
	expect(data.alquimia.formulas).toHaveLength(4);
	expect(data.escolhas.formulas).toEqual([
		'acid-basic',
		'acid-oxidizing',
		'oil-basic',
		'oil-anointing',
	]);
	expect(
		data.inventario.itens.map(({ id }: { id: string }) => id),
	).not.toContain('acid-basic');
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await page.locator('#alquimia-jogo').scrollIntoViewIfNeeded();
	await expect(page.locator('#alquimia-jogo')).toBeInViewport();
	await expect(
		page
			.locator('#alquimia-jogo')
			.getByRole('img', {
				name: 'Dano ao tocar as chamas: Fogo · d6',
				exact: true,
			}),
	).toHaveCount(2);
});

test('Orc Caçador usa a exceção de Sobrevivência, com companheiro futuro', async ({
	page,
}) => {
	await base(page, 'orc', 'hunter');
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-class-hunter', 'animal-companion');
	const { data } = await exportData(page);
	expect(data.identidade.tamanhoEfetivo).toContain('Agarrar');
	expect(data.habilidades.talentos).toContainEqual(
		expect.objectContaining({
			id: 'animal-companion',
			efeito: expect.stringContaining('Jornada'),
		}),
	);
	expect(
		data.pericias.find(({ id }: { id: string }) => id === 'leadership')
			.trained,
	).toBe(false);
});

for (const [heroClass, mandatory, available, mana] of [
	['druid', 'polymorph', 1, 2],
	['luminary', 'life', 3, 4],
] as const) {
	test(`${heroClass} tem feitiço obrigatório e vagas corretas`, async ({
		page,
	}) => {
		await base(page, 'draken', heroClass, { element: 'cold' });
		await training(page, 'detect', 'brawl');
		await pick(page, 'perk-initial', 'pack-mule');
		for (let index = 0; index < available; index++)
			await pick(
				page,
				`spell-class-${index + 1}`,
				['ward', 'blink', 'guide'][index],
			);
		const { data } = await exportData(page);
		expect(data.magia.feiticos).toHaveLength(available + 1);
		expect(data.magia.feiticos[0].id).toBe(mandatory);
		expect(data.recursos.mana.maximo).toBe(mana);
	});
}

test('Cavaleiro Arcano exige um feitiço com base de dano', async ({ page }) => {
	await base(page, 'draken', 'magus', { element: 'fire' });
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'spell-class-1', 'ward');
	const remainingSpell = page.locator('#spell-class-2').getByRole('combobox');
	await expect(remainingSpell.locator('option[value="guide"]')).toHaveCount(0);
	await expect(
		page.getByRole('button', { name: 'Exportar ficha', exact: true }),
	).toBeDisabled();
	await expect(page.locator('#damage-base')).toBeVisible();
	await pick(page, 'spell-class-2', 'burn');
	expect(
		(await exportData(page)).data.magia.feiticos.find(
			({ id }: { id: string }) => id === 'burn',
		).damageBase,
	).toBe('Fogo');
});

test('a vaga de classe preserva a escolha explícita e exclui o feitiço já conhecido', async ({
	page,
}) => {
	await base(page, 'draken', 'magus', { element: 'fire' });
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'spell-class-1', 'ward');
	const slot = page.locator('#spell-class-2');
	const field = slot.getByRole('combobox', { name: 'Feitiço de classe 2' });
	await expect(field).toHaveValue('');
	await expect(
		field.getByRole('option', { name: 'Escudo Arcano', exact: true }),
	).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Exportar ficha', exact: true })).toBeDisabled();
	await pick(page, 'spell-class-2', 'burn');
	await expect(field).toHaveValue('burn');
	await expect(field.locator('option:checked')).toContainText('Dano:');
	await expect(slot.getByRole('status')).toHaveCount(0);
	await expect(
		page.getByRole('button', { name: 'Exportar ficha', exact: true }),
	).toBeEnabled();
});

test('Afinidade mágica e Segredo arcano pedem escolhas próprias sem repetir feitiços conhecidos', async ({
	page,
}) => {
	await base(page, 'elf', 'wizard');
	await pick(page, 'spell-class-1', 'bless');
	await pick(page, 'perk-initial', 'magical-secret');
	const elf = page.locator('#spell-elf');
	const secret = page.locator('#perk-spell-initial');
	await expect(elf.getByRole('combobox')).toHaveValue('');
	await expect(elf.locator('option[value="bless"]')).toHaveCount(0);
	await pick(page, 'spell-elf', 'ward');
	await expect(secret.getByRole('combobox')).toHaveValue('');
	await expect(secret.locator('option[value="bless"], option[value="ward"]')).toHaveCount(0);
	await pick(page, 'perk-spell-initial', 'burn');
	await expect(page.locator('#spell-class-1-input')).toHaveValue('bless');
});

test('Mudança na Razão invalida treino extra e permite retirar decisão', async ({
	page,
}) => {
	await base(page, 'human', 'barbarian', { scores: higherReason });
	await page.locator('#potential').selectOption('reason');
	await page.locator('#ancestryTraining').selectOption('brawl');
	await training(page, 'detect', 'arcana', 'ranged');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-ancestry', 'new-training');
	await page.locator('#variant-ancestry').selectOption('craft');
	await expect(
		page.getByRole('button', { name: 'Exportar ficha', exact: true }),
	).toBeEnabled();
	await page.locator('#potential').selectOption('dexterity');
	await expect(
		page.getByRole('button', { name: 'Exportar ficha', exact: true }),
	).toBeDisabled();
	await page.getByRole('button', { name: /Retirar treino sem vaga/ }).click();
	const { data } = await exportData(page);
	expect(
		data.pericias.find(({ id }: { id: string }) => id === 'ranged').trained,
	).toBe(false);
});

test('Guerreiro humano compra peças e resolve conflito de armas do kit no inventário', async ({
	page,
}) => {
	await base(page, 'human', 'fighter', {
		scores: {
			might: 6,
			dexterity: 4,
			awareness: 6,
			reason: 3,
			presence: 3,
			luck: 4,
		},
	});
	await page.locator('#potential').selectOption('luck');
	await page.locator('#ancestryTraining').selectOption('brawl');
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-ancestry', 'new-training');
	await page.locator('#variant-ancestry').selectOption('medicine');
	await pick(page, 'perk-class-fighter', 'heavy-arms');
	const starting = (await exportData(page)).data;
	expect(starting.inventario.riqueza.cobre).toBe(30000);
	expect(starting.inventario.espacos.maximo).toBe(16);
	await buy(page, 'light-armor', 'ARMADURA LEVE');
	await buy(page, 'dagger', 'ADAGA');
	await page.locator('#armor').selectOption('light-armor');
	await page.locator('#hand-right').selectOption('weapon:dagger|1|1h');
	const fitted = (await exportData(page)).data;
	expect(fitted.inventario.riqueza.cobre).toBe(24000);
	expect(fitted.recursos.armadura).toBe(1);
	expect(
		fitted.salvaguardas.find(({ id }: { id: string }) => id === 'reflex')
			.difficulty,
	).toBe(11);
	await pick(page, 'pack', 'warrior');
	await expect(page.locator('#hand-right')).toHaveValue('weapon:dagger|1|1h');
	await expect(page.locator('#armor')).toHaveValue('light-armor');
	await expect(page.locator('#backpack')).toHaveValue('');
	await expect(page.locator('#clothing')).toHaveValue('');
	await page.locator('#backpack').selectOption('backpack');
	await page.locator('#clothing').selectOption('casual-clothes');
	const { data: dressed } = await exportData(page);
	expect(dressed.escolhas).toMatchObject({ mochilaVestida: 'backpack', roupaVestida: 'casual-clothes' });
	expect(dressed.inventario.espacos.maximo).toBe(18);
	const axe = 'weapon:greataxe|1|2h';
	await expect(page.locator(`#hand-left option[value="${axe}"]`)).toHaveCount(
		0,
	);
	await page.locator('#hand-right').selectOption('');
	await page.locator('#hand-left').selectOption(axe);
	await expect(page.locator('#hand-right')).toHaveValue(axe);
});

test('Cavaleiro Arcano elfo combina os feitiços de classe e de Afinidade mágica', async ({
	page,
}) => {
	await base(page, 'elf', 'magus');
	await page.locator('#ancestryTraining').selectOption('medicine');
	await training(page, 'survival', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'spell-class-1', 'ward');
	await pick(page, 'spell-class-2', 'burn');
	await pick(page, 'spell-elf', 'guide');
	await expect(page.locator('#elfSkill')).toHaveCount(0);
	const { data } = await exportData(page);
	expect(data.recursos.mana.maximo).toBe(2);
	expect(data.escolhas.periciaElfica).toBe('arcana');
	expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual(
		expect.arrayContaining(['burn', 'guide', 'ward']),
	);
	expect(
		data.magia.feiticos.find(({ id }: { id: string }) => id === 'guide')
			.conjuracoes,
	).toEqual([expect.objectContaining({ id: 'arcana', discount: 1 })]);
});

for (const [heroClass, spells, mana, skill] of [
	['revelator', ['ward', 'burn'], 2, 'leadership'],
	['wizard', ['burn', 'ward', 'guide', 'blink'], 4, 'arcana'],
] as const) {
	test(`completa e exporta ${heroClass}`, async ({ page }) => {
		await base(page, 'dwarf', heroClass);
		await training(page, 'detect', 'brawl');
		await pick(page, 'perk-initial', 'pack-mule');
		for (const [index, spell] of spells.entries())
			await pick(page, `spell-class-${index + 1}`, spell);
		const { data } = await exportData(page);
		expect(data.recursos.mana.maximo).toBe(mana);
		expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual(
			spells,
		);
		expect(
			data.magia.feiticos.every(
				({ conjuracoes }: { conjuracoes: { id: string }[] }) =>
					conjuracoes.some((cast) => cast.id === skill),
			),
		).toBe(true);
	});
}
