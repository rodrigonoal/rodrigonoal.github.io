import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { chooseCatalog } from './catalog';
import { downloadCharacter } from './export';

const scores = {
	might: 4,
	dexterity: 6,
	awareness: 6,
	reason: 3,
	presence: 3,
	luck: 4,
};

async function build(
	page: Page,
	name: string,
	ancestry: string,
	heroClass: string,
) {
	await page.goto('/');
	await page.getByLabel('Nome do personagem').fill(name);
	await chooseCatalog(page, 'ancestry', ancestry);
	await chooseCatalog(page, 'heroClass', heroClass);
	await page.locator('#array').selectOption('2');
	for (const [id, value] of Object.entries(scores))
		await page.locator(`#${id}`).selectOption(String(value));
}

async function exportSheet(page: Page) {
	const download = await downloadCharacter(page);
	return readFile(await download.path(), 'utf8');
}

test('ficha marcial alterna entre Criar e Jogar, preserva JSON e guarda perícias fixadas', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.addInitScript(() =>
		localStorage.setItem(
			'vagabond-portrait',
			'data:image/webp;base64,AA==',
		),
	);
	await build(page, 'Hazel', 'dwarf', 'rogue');
	await page.evaluate(() => window.scrollTo(0, 0));
	const attributes = page.locator('.stat-cell');
	await expect(attributes).toHaveCount(6);
	for (const attribute of await attributes.all())
		await expect(attribute).toBeInViewport({ ratio: 1 });
	await expect(page.locator('.character-monogram')).toHaveText('H');
	await expect(
		page.locator('.character-heading img, input[type="file"]'),
	).toHaveCount(0);
	await expect(page.getByText('Treino do talento ancestral', { exact: true })).toHaveCount(0);

	await page.locator('#train-0').selectOption('detect');
	await page.locator('#train-1').selectOption('survival');
	await chooseCatalog(page, 'perk-initial', 'ambusher');
	await page.locator('#compras summary').first().click();
	await chooseCatalog(page, 'gear-option', 'dagger', 'adaga');
	await page
		.locator('#compras')
		.getByRole('button', { name: /^Comprar/ })
		.click();
	await page.locator('#hand-left').selectOption('weapon:dagger|1|1h');
	await expect(
		page
			.getByRole('table', { name: 'Ataques disponíveis' })
			.getByRole('rowheader'),
	).toHaveText(['Adaga', 'Desarmado']);
	const before = await exportSheet(page);
	await page
		.getByRole('button', { name: 'Jogar', exact: true })
		.press('Enter');
	await expect(
		page.getByRole('button', { name: 'Jogar', exact: true }),
	).toHaveAttribute('aria-pressed', 'true');
	await expect(
		page.getByRole('button', { name: 'Reflexos 8' }),
	).toBeVisible();
	await expect(page.locator('#habilidades-jogo summary').filter({ hasText: 'Noturno' }).locator('small')).toHaveText('Anão');
	await expect(page.locator('#habilidades-jogo summary').filter({ hasText: 'Visão Noturna' })).toContainText('Talento concedido · Anão');
	await expect(page.locator('#habilidades-jogo summary').filter({ hasText: 'Duro Como Rocha' })).toBeVisible();
	const dagger = page
		.getByRole('list', { name: 'Ataques disponíveis' })
		.getByRole('listitem')
		.filter({ hasText: 'Adaga' });
	await expect(dagger).toContainText('Finesse 8');
	const thrown = dagger.getByRole('button', { name: 'Arremessável', exact: true });
	await thrown.hover();
	await expect(page.getByRole('tooltip')).toContainText(/arremessar a arma/);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	const sharp = dagger.getByRole('button', { name: 'Afiada', exact: true });
	await sharp.focus();
	await expect(page.getByRole('tooltip')).toContainText(/crítico/);
	await page.keyboard.press('Escape');
	await expect(page.getByText('Regras dos ataques', { exact: true })).toHaveCount(0);
	await expect(dagger).not.toContainText('Armas Brancas');
	await expect(
		page
			.getByRole('list', { name: 'Ataques disponíveis' })
			.getByRole('heading'),
	).toHaveText(['Adaga', 'Desarmado']);
	const skills = page.locator('.play-skill-list');
	const allSkills = page.getByText('Todas as perícias', { exact: true });
	await expect(skills).toBeHidden();
	await allSkills.click();
	await expect(skills).toBeVisible();
	await expect(skills.getByRole('listitem')).toHaveCount(14);
	const pinnedNames = page.locator('.pinned-skills dt');
    await expect(pinnedNames).toHaveCount(0);
    for (const skill of ['Finesse', 'Furtividade', 'Detecção']) {
        await skills.getByRole('button', { name: 'Fixar ' + skill, exact: true }).click();
    }
	await expect(
		skills.getByRole('button', { name: 'Fixar Briga', exact: true }),
	).toBeDisabled();
	await skills
		.getByRole('button', { name: 'Desafixar Detecção', exact: true })
		.click();
	await skills
		.getByRole('button', { name: 'Fixar Medicina', exact: true })
		.click();
	await allSkills.click();
	await expect(skills).toBeHidden();
	await expect(pinnedNames).toHaveText(['Finesse', 'Furtividade', 'Medicina']);
	const widths = await page.locator('#recursos-jogo, #resistencias-jogo, #pericias-jogo').evaluateAll(
		(sections) => sections.map((section) => section.getBoundingClientRect().toJSON()),
	);
	expect(widths[2].left).toBe(widths[0].left);
	expect(widths[2].right).toBe(widths[1].right);
	const enteredPlay = JSON.parse(await exportSheet(page));
	const created = JSON.parse(before);
	expect(enteredPlay).toEqual({ ...created, estado: { ...created.estado, tracking: { hp: 5, luck: 4 } } });
	await page.setViewportSize({ width: 768, height: 1024 });
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth),
	).toBe(768);
	const inventory = page.locator('#equipamento-jogo');
	const inventorySummary = inventory.locator(':scope > summary');
	await expect(inventory).not.toHaveAttribute('open', '');
	await inventorySummary.press('Enter');
	await expect(inventory).toHaveAttribute('open', '');
	await expect(inventorySummary).toBeFocused();
	await expect(inventory.getByText('1 × Adaga', { exact: true })).toBeVisible();
	await page.setViewportSize({ width: 1280, height: 800 });

	await page.getByRole('button', { name: 'Criar', exact: true }).click();
	await expect(page.getByLabel('Nome do personagem')).toHaveValue('Hazel');
	await expect(page.locator('#train-0')).toHaveValue('detect');
	await expect(page.locator('#perk-initial')).toHaveAttribute(
		'data-selected-id',
		'ambusher',
	);
	await page.reload();
	await expect(page.locator('.character-monogram')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Hazel', exact: true })).toBeVisible();
	expect(JSON.parse(await exportSheet(page))).toEqual(enteredPlay);
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(pinnedNames).toHaveText([
		'Finesse',
		'Furtividade',
		'Medicina',
	]);
	await expect(skills).toBeHidden();
	await allSkills.click();
	await expect(skills).toBeVisible();
	await page.getByRole('button', { name: 'Desafixar Finesse' }).click();
	await expect(
		page.getByRole('button', { name: 'Fixar Briga', exact: true }),
	).toBeEnabled();
});

test('mantém as perícias explicitamente fixadas ao alterar a classe', async ({ page }) => {
    await build(page, 'Hazel', 'draken', 'rogue');
    await page.locator('#resistance').selectOption('acid');
    await page.locator('#train-0').selectOption('detect');
    await page.locator('#train-1').selectOption('brawl');
    await chooseCatalog(page, 'perk-initial', 'pack-mule');
    const play = page.getByRole('button', { name: 'Jogar', exact: true });
    const create = page.getByRole('button', { name: 'Criar', exact: true });
    await play.click();
    await page.getByText('Todas as perícias', { exact: true }).click();
    await page.getByRole('button', { name: 'Fixar Finesse', exact: true }).click();
    await create.click();
    await chooseCatalog(page, 'heroClass', 'merchant');
    await play.click();
    await expect(page.locator('.pinned-skills dt')).toHaveText(['Finesse']);
});

test('mostra o próximo passo e os contadores no celular', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await page.goto('/');
	const progress = page.locator('.creation-progress');
	const lockedExport = page.getByRole('button', { name: 'Exportar ficha' });
	await expect(lockedExport).toBeVisible();
	await expect(lockedExport).toBeDisabled();
	await expect(lockedExport).toHaveAccessibleDescription(
		'Conclua as pendências da ficha para exportar.',
	);
	await expect(progress.getByRole('status')).toHaveText(
		'3 seções a concluir',
	);
	const nextChoice = progress.getByRole('link');
	await expect(nextChoice).toBeInViewport();
	await nextChoice.press('Enter');
	await expect(page.locator('#ancestry')).toBeFocused();
	await expect(
		page.getByRole('combobox', { name: 'Ir para seção' }),
	).toHaveCount(0);
	await expect(page.locator('.stat-grid')).toBeHidden();
	await expect(
		page.getByRole('button', { name: 'Jogar', exact: true }),
	).toBeDisabled();
	await progress.getByText('Outras pendências', { exact: true }).click();
	await progress
		.getByRole('link', { name: 'Escolha um conjunto de atributos.' })
		.press('Enter');
	await expect(page.locator('#array')).toBeFocused();
	await page.locator('#array').selectOption('2');
	await expect(page.locator('.stat-grid')).toBeVisible();
	await expect(page.locator('#might')).toBeEnabled();

	await chooseCatalog(page, 'heroClass', 'magus');
	const magic = page.locator('#magia');
	await expect(
		magic.getByText('2 escolhas restantes', { exact: true }),
	).toBeVisible();
	await expect(magic.locator('.field-issues')).toHaveCount(0);
});

test('apaga a ficha e as perícias fixadas depois de confirmar o reset em Jogar', async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await build(page, 'Hazel', 'human', 'druid');
    await page.locator('#potential').selectOption('might');
    await page.locator('#ancestryTraining').selectOption('medicine');
    await page.locator('#train-0').selectOption('detect');
    await page.locator('#train-1').selectOption('brawl');
    await chooseCatalog(page, 'perk-initial', 'pack-mule');
    await chooseCatalog(page, 'perk-ancestry', 'pack-mule');
    await chooseCatalog(page, 'spell-class-1', 'burn');
	await page.reload();
	const name = page.getByRole('textbox', { name: 'Nome do personagem' });
	const reset = page.getByRole('button', {
		name: 'Resetar ficha',
		exact: true,
	});
	await expect(name).toHaveValue('Hazel');
	await expect(page.locator('#ancestry option:checked')).toHaveText('Humano');
	await expect(page.locator('#heroClass')).toHaveText('Druida');
	await expect(reset).toBeInViewport();
	const dialog = page.getByRole('dialog', { name: 'Apagar A Ficha?' });
	await reset.click();
	await dialog.getByRole('button', { name: 'Cancelar' }).click();
	await expect(reset).toBeFocused();
	await expect(name).toHaveValue('Hazel');

	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(
		page.getByRole('heading', { name: 'Hazel', exact: true }),
	).toBeVisible();
    await page.getByText('Todas as perícias', { exact: true }).click();
    await page.getByRole('button', { name: 'Fixar Sobrevivência', exact: true }).click();
    await expect(page.locator('.pinned-skills dt')).toHaveCount(1);
	await reset.scrollIntoViewIfNeeded();
	await expect(reset).toBeInViewport();
	await reset.click();
	await dialog.getByRole('button', { name: 'Apagar ficha' }).click();
	await expect(page.locator('#ancestry')).toBeFocused();
	await expect(
		page.getByRole('button', { name: 'Criar', exact: true }),
	).toHaveAttribute('aria-pressed', 'true');
	await expect(reset).toHaveCount(0);
	await expect(name).toHaveValue('');
	await page.reload();
	await expect(name).toHaveValue('');
	await expect(page.locator('#ancestry')).toHaveValue('');
	await expect(page.locator('#heroClass')).toHaveText('Selecione');
	await expect(page.locator('#array')).toHaveValue('');
	const saved = await page.evaluate(() => [
		localStorage.getItem('vagabond-character-draft'),
		localStorage.getItem('vagabond-pinned-skills'),
	]);
	expect(saved).toEqual([null, null]);
});

test.describe('conjurador no celular', () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		colorScheme: 'dark',
		reducedMotion: 'reduce',
	});

	test('conclui Cavaleiro Arcano elfo, joga e consulta feitiço em painel de largura total', async ({
		page,
	}) => {
		await build(page, 'Érica da Conceição', 'elf', 'magus');
		await page.evaluate(async () => {
			await document.fonts.ready;
		});
		await page.evaluate(() => window.scrollTo(0, 0));
		const top = await page
			.locator('.stat-cell')
			.first()
			.evaluate((element) => element.getBoundingClientRect().top);
		expect(top).toBeLessThan(980);
		await expect(page.locator('#ancestryTraining option[value="finesse"]')).toHaveText('Finesse [DEX]');
		await expect(page.locator('#train-0 option[value="survival"]')).toHaveText('Sobrevivência [PER]');
		await page.locator('#ancestryTraining').selectOption('medicine');
		await page.locator('#train-0').selectOption('survival');
		await page.locator('#train-1').selectOption('brawl');
		await chooseCatalog(page, 'perk-initial', 'pack-mule');
		await chooseCatalog(page, 'spell-class-1', 'ward');
		await chooseCatalog(page, 'spell-class-2', 'burn');
		await chooseCatalog(page, 'spell-elf', 'guide');
		const creationSpell = page
			.locator('#magia .spell-title')
			.filter({ hasText: 'Combustão' });
		await expect(
			creationSpell.getByRole('img', { name: 'Dano: Fogo' }),
		).toBeVisible();
		await expect(
			page.getByRole('button', { name: /^Exportar ficha/ }),
		).toBeEnabled();
		await page.getByRole('button', { name: 'Jogar', exact: true }).tap();
		await expect(page.locator('.character-identity-line')).toHaveText(
			'Elfo · Cavaleiro Arcano',
		);
		await expect(page.locator('.metric-mana')).toContainText(
			'Mana',
		);
		await expect(page.locator('.metric-mana dd')).toHaveText('2 / 2');
		const resourceRows = await page
			.locator('.play-metrics .play-metric')
			.evaluateAll((metrics) =>
				metrics.map((metric) => metric.getBoundingClientRect().top),
			);
		expect(resourceRows[0]).toBe(resourceRows[1]);
		expect(resourceRows[2]).toBe(resourceRows[1]);
		expect(resourceRows[3]).toBeGreaterThan(resourceRows[2]);
		expect(resourceRows[3]).toBe(resourceRows[4]);
	expect(resourceRows[3]).toBe(resourceRows[5]);
		await expect(
			page.locator('.play-cast-limit'),
		).toHaveText('Mana Máx. por Feitiço 2');
		await expect(
			page.getByRole('button', { name: 'Fortitude 12' }),
		).toBeVisible();
		const speed = page.locator('.speed-grid');
		await expect(speed.locator('strong').first()).toHaveText(/\d+ m/);
		await expect(speed.getByText('Viagem', { exact: true })).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'Desarmado', exact: true }),
		).toBeVisible();
		await expect(page.locator('#magia-jogo')).toContainText('Combustão');
		const knownSpells = page.locator('#magia-jogo');
		const classSpell = knownSpells
			.locator('details')
			.filter({ has: page.getByText('Combustão', { exact: true }) });
		const elvenSpell = knownSpells
			.locator('details')
			.filter({
				has: page.getByText('Marca Mística', { exact: true }),
			});
		await expect(
			classSpell
				.locator('.spell-title')
				.getByRole('img', { name: 'Dano: Fogo' }),
		).toBeVisible();
		await classSpell.locator('summary').click();
		await elvenSpell.locator('summary').click();
		await expect(classSpell.locator('.spell-facts')).toContainText('Duração');
		await expect(elvenSpell.locator('.mechanic-key', { hasText: '1 Mana' })).toBeVisible();
		await expect(knownSpells).not.toContainText('Arcanismo · Dificuldade');
		await expect(classSpell).not.toContainText(
			'desconto na Forma de Entrega',
		);
		await expect(
			elvenSpell.getByText(
				'1 Mana de desconto na Forma de Entrega, uma vez por rodada.',
			),
		).toBeVisible();
		const exportButton = page.getByRole('button', {
			name: 'Exportar ficha',
		});
		await exportButton.tap();
		const markdownDownload = page.waitForEvent('download');
		await page.getByRole('menuitem', { name: 'Markdown (.md)' }).tap();
		const markdown = await markdownDownload;
		expect(markdown.suggestedFilename()).toBe(
			'erica-da-conceicao-vagabond.md',
		);
		const markdownText = await readFile(await markdown.path(), 'utf8');
		expect(markdownText).toContain('# Érica da Conceição');
		expect(markdownText).toContain('## Feitiços');
		expect(markdownText).toContain('### Combustão');
		await expect(exportButton).toBeFocused();
		const pdf = await downloadCharacter(page, 'PDF (.pdf)');
		expect(pdf.suggestedFilename()).toBe('erica-da-conceicao-vagabond.pdf');
		const pdfData = await readFile(await pdf.path());
		expect(pdfData.subarray(0, 7).toString()).toBe('%PDF-1.');
		expect(pdfData.byteLength).toBeGreaterThan(10_000);
		const spellTop = await page
			.locator('#magia-jogo')
			.evaluate((element) => element.getBoundingClientRect().top);
		const skillTop = await page
			.locator('#pericias-jogo')
			.evaluate((element) => element.getBoundingClientRect().top);
		const savesTop = await page
			.locator('.play-saves')
			.evaluate((element) => element.getBoundingClientRect().top);
		const attackTop = await page
			.locator('#combate')
			.evaluate((element) => element.getBoundingClientRect().top);
		expect(savesTop).toBeLessThan(attackTop);
	expect(skillTop).toBeLessThan(spellTop);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBe(390);

		await page.getByRole('link', { name: 'Referência', exact: true }).tap();
		await page
			.getByRole('searchbox', { name: 'Buscar feitiços' })
			.fill('queimar');
		await page.getByRole('button', { name: 'Ler feitiço Combustão' }).tap();
		const panel = page.getByRole('dialog', { name: 'Combustão' });
		await expect(panel).toHaveCSS('width', '390px');
		await expect(panel).toContainText('Duração');
		await panel.getByRole('button', { name: 'Fechar descrição' }).tap();
		await expect(
			page.getByRole('searchbox', { name: 'Buscar feitiços' }),
		).toHaveValue('queimar');
		await page.getByRole('link', { name: 'Ficha', exact: true }).tap();
		await expect(
			page.getByRole('button', { name: 'Jogar', exact: true }),
		).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('#magia-jogo')).toContainText('Combustão');
	});
});

test('painel de referência no desktop devolve foco e rolagem à lista', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 940 });
	await page.goto('/#referencia');
	const trigger = page.getByRole('button', {
		name: 'Ler feitiço Escuridão',
		exact: true,
	});
	await trigger.scrollIntoViewIfNeeded();
	const y = await page.evaluate(() => window.scrollY);
	expect(y).toBeGreaterThan(0);
	await trigger.press('Enter');
	const panel = page.getByRole('dialog', { name: 'Escuridão', exact: true });
	await expect(panel).toBeVisible();
	const bounds = await panel.boundingBox();
	expect(bounds?.width).toBeLessThan(650);
	expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBe(1440);
	await page.keyboard.press('Escape');
	await expect(trigger).toBeFocused();
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
});

test('realça o atributo atribuído e respeita a preferência por movimento reduzido', async ({
	page,
}) => {
	for (const reducedMotion of ['no-preference', 'reduce'] as const) {
		await page.emulateMedia({ reducedMotion });
		await page.goto('/');
		await page.locator('#array').selectOption('2');
		const might = page.locator('#might');
		await might.selectOption('');
		await might.selectOption('4');
		// Let the post-render effect run before reading the animation on the field.
		const animated = await might.evaluate(async (element) => {
			await new Promise<void>((resolve) =>
				requestAnimationFrame(() => resolve()),
			);
			return element.closest('label')!.getAnimations().length;
		});
		expect(animated).toBe(reducedMotion === 'reduce' ? 0 : 1);
	}
});
