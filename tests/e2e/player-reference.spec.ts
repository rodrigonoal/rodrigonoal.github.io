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
    await page.evaluate(({ sides, faces }) => {
        const original = Math.random
        Math.random = () => {
            const face = faces.shift()
            if (!faces.length) Math.random = original
            return face === undefined ? original() : (face - 0.5) / sides
        }
    }, { sides, faces })
}

test('mantém escolhas manuais e sorteia um exemplo de Foco nos dois idiomas', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await chooseCatalog(page, 'heroClass', 'luminary')
    await page.locator('#array').selectOption('7')
    await expect(page.locator('#array option:checked')).toHaveText('7 / 7 / 3 / 3 / 2 / 2')
    await expect(page.locator('#might')).toHaveValue('')
    await expect(page.locator('#awareness')).toHaveValue('')
    await expect(page.locator('#ancestryTraining')).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Distribuir atributos' })).toBeEnabled()
    await expect(page.getByRole('button', { name: 'Preencher treinos livres' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toBeDisabled()
    await page.getByText('Conjuração, Concentração E Formas De Entrega', { exact: true }).click()
    const castingHelp = page.locator('.casting-guidance')
    await castingHelp.getByRole('button', { name: 'Foco', exact: true }).first().click()
    const trinketHelp = page.getByRole('dialog', { name: 'Foco', exact: true })
    await expect(trinketHelp).toContainText('duas mãos livres')
    await trinketHelp.getByRole('button', { name: 'Fechar' }).click()
    await page.getByText('Exemplos De Focos', { exact: true }).click()
    await expect(castingHelp.getByRole('button', { name: /^Rolar d20 · Foco/ })).toHaveCount(4)
    await setDice(page, 20, [20])
    await castingHelp.getByRole('button', { name: 'Rolar d20 · Foco arcano' }).click()
    await expect(castingHelp.getByText('Leque de penas de coruja', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'EN — English', exact: true }).click()
    await expect(castingHelp.getByText('Fan of owl feathers', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('rola Draconato na tabela d66 e sorteia a resistência separadamente', async ({ page }) => {
    await page.goto('/')
    await setDice(page, 6, [5, 6])
    await page.getByRole('button', { name: 'Rolar d66 · Ancestralidade' }).click()
    await expect(page.locator('#ancestry')).toHaveValue('draken')
    const element = page.getByRole('combobox', { name: 'Elemento dracônico' })
    await expect(element).toHaveValue('')
    await setDice(page, 4, [4])
    await page.getByRole('button', { name: 'Rolar d4 · Elemento dracônico' }).click()
    await expect(element).toHaveValue('shock')
    await page.getByRole('button', { name: 'EN — English', exact: true }).click()
    await expect(page.getByRole('combobox', { name: 'Draconic element' }).locator('option:checked')).toHaveText('Shock')
})

test('rola classe, valores e pacote na criação e preenche somente treinos livres', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await setDice(page, 6, [3, 5])
    await page.getByRole('button', { name: 'Rolar d66 · Classe' }).click()
    await expect(page.locator('#heroClass')).toHaveText('Clérigo')
    await setDice(page, 8, [8])
    await page.getByRole('button', { name: 'Rolar d8 · Valores' }).click()
    await expect(page.locator('#array')).toHaveValue('7')
    await expect(page.locator('#awareness')).toHaveValue('')
    await page.getByRole('button', { name: 'Distribuir atributos' }).click()
    await expect(page.locator('#awareness')).toHaveValue('7')
    await expect(page.locator('#might')).toHaveValue('2')
    await page.locator('#ancestryTraining').selectOption('medicine')
    await page.getByRole('button', { name: 'Preencher treinos livres' }).click()
    await expect(page.locator('#ancestryTraining')).toHaveValue('medicine')
    await expect(page.locator('#train-0')).not.toHaveValue('')
    await expect(page.getByRole('button', { name: 'Preencher treinos livres' })).toBeDisabled()
    await filterCatalog(page, 'pack', 'zzzz')
    await setDice(page, 6, [2, 2])
    await page.getByRole('button', { name: 'Rolar d66 · Pacote inicial' }).click()
    await expect(page.locator('#pack')).toHaveAttribute('data-selected-id', 'conman')
    await expect(page.locator('#pack option:checked')).toHaveText('Vigarista')
    await expect(page.locator('#backpack')).toHaveValue('')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('sorteia talentos e feitiços elegíveis sem repetir o que já foi escolhido', async ({ page }) => {
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await chooseCatalog(page, 'heroClass', 'magus')
    await page.locator('#array').selectOption('2')
    await page.getByRole('button', { name: 'Distribuir atributos' }).click()
    const perk = page.locator('#perk-initial')
    const eligible = await perk.locator('option:not([value=""])').evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value))
    await setDice(page, 1, [1])
    await perk.getByRole('button', { name: 'Sortear talento' }).click()
    expect(eligible).toContain(await perk.getAttribute('data-selected-id'))
    await chooseCatalog(page, 'spell-class-1', 'ward')
    const classSlot = page.locator('#spell-class-2')
    const rollClassSpell = classSlot.getByRole('button', { name: 'Sortear feitiço' })
    await setDice(page, 1, [1])
    await rollClassSpell.click()
    await expect(classSlot.locator('option:checked')).toContainText('Dano:')
    const first = await classSlot.getAttribute('data-selected-id')
    await setDice(page, 1, [1])
    await rollClassSpell.click()
    await expect(classSlot).not.toHaveAttribute('data-selected-id', first!)
    await expect(classSlot.locator('option:checked')).toContainText('Dano:')
    const chosenClassSpell = await classSlot.getAttribute('data-selected-id')
    await chooseCatalog(page, 'perk-initial', 'magical-secret')
    const elf = page.locator('#spell-elf')
    const secret = page.locator('#perk-spell-initial')
    await setDice(page, 1, [1])
    await elf.getByRole('button', { name: 'Sortear feitiço' }).click()
    await setDice(page, 1, [1])
    await secret.getByRole('button', { name: 'Sortear feitiço' }).click()
    expect(new Set(['ward', chosenClassSpell, await elf.getAttribute('data-selected-id'), await secret.getAttribute('data-selected-id')]).size).toBe(4)
    await expect(elf.getByRole('combobox')).not.toHaveValue('')
    await expect(secret.getByRole('combobox')).not.toHaveValue('')
})

test('elfo marcial escolhe entre cinco perícias de conjuração e elfo conjurador usa a da classe', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await chooseCatalog(page, 'heroClass', 'fighter')
    await page.locator('#array').selectOption('2')
    await page.locator('#awareness').selectOption('6')
    await page.locator('#reason').selectOption('4')
    const elfSkill = page.getByLabel(/Perícia de conjuração élfica/)
    await expect(elfSkill).toHaveValue('')
    expect(await elfSkill.locator('option').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value).sort())).toEqual(
        ['', 'arcana', 'influence', 'leadership', 'mysticism', 'survival'],
    )
    await elfSkill.selectOption('survival')
    await page.locator('#ancestryTraining').selectOption('survival')
    await chooseCatalog(page, 'spell-elf', 'guide')
    const castRow = page.locator('#combate').getByRole('row').filter({
        has: page.getByRole('rowheader', { name: 'Conjurar', exact: true }),
    })
    await expect(castRow).toHaveCount(1)
    await expect(castRow).toContainText('Sobrevivência 8')
    await chooseCatalog(page, 'heroClass', 'wizard')
    await expect(elfSkill).toHaveCount(0)
    await expect(castRow).toContainText('Arcanismo 12')
    await page.locator('#magia .known-spells summary').getByText('Marca Mística', { exact: true }).click()
    await expect(page.locator('#magia .known-spells')).not.toContainText('Dificuldade')
})

test('expõe as descrições das ancestralidades e os 18 valores de complexidade em português por padrão', async ({
	page,
}) => {
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
	await expect(
		page.getByRole('button', { name: 'PT — Português', exact: true }),
	).toHaveAttribute('aria-pressed', 'true');
	await expect(
		page.getByRole('heading', { name: 'Recursos E Resistências' }),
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
				name: `Dificuldade de jogar · ${value} de 5`,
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
			.getByRole('img', { name: 'Dificuldade de jogar · 3 de 5' }),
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
			.getByRole('img', { name: 'Class difficulty · 3 of 5' }),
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
	await expect(page.getByRole('main').getByRole('searchbox')).toHaveCount(0);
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
	await expect(page.getByRole('button', { name: /sortear|rolar d|preencher treinos|distribuir atributos/i })).toHaveCount(0);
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
		'Ficha', 'Guia Do Jogador', 'Referência', 'Sobre',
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
		name: 'Guia Do Jogador',
		exact: true,
	});
	await guideLink.focus();
	await page.keyboard.press('Enter');
	const guide = page.getByRole('main');
	await expect(guide).toBeFocused();
	await expect(
		guide.getByRole('heading', { name: 'Guia Do Jogador' }),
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
		guide.getByText('Testes, Dificuldade E Críticos', { exact: true }),
	).toBeVisible();
	await expect(guide.getByText(/20 natural é um crítico/)).toBeVisible();
	const critBenefits = guide.locator('.guide-rule').filter({
		has: page.getByRole('heading', { name: 'Benefício Do Crítico' }),
	});
	await expect(critBenefits.getByRole('listitem')).toHaveCount(3);
	await search.fill('Hinder');
	await expect(
		guide.getByText('Vantagem E Desvantagem', { exact: true }),
	).toBeVisible();
	const modifiers = guide
		.locator('.guide-text p')
		.filter({ hasText: 'subtraia 1d6' });
	await expect(modifiers).toBeVisible();
	await expect(modifiers.locator('strong')).toHaveText([
		'Vantagem',
		'Desvantagem',
	]);
	await expect(guide.getByText(/Com duas Vantagens e uma Desvantagem/)).toBeVisible();
	await search.fill('Trinket');
	await expect(
		guide.getByText('Foco De Conjuração', { exact: true }),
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
		guide.getByText('Concentração, Duração E Efeitos Contínuos', {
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
	await search.fill('velocidade base');
	const speed = guide.getByRole('table', { name: 'Velocidade base' });
	await expect(speed.getByRole('rowheader')).toHaveText(['2–3', '4–5', '6–7']);
	await expect(speed.getByRole('cell')).toHaveText(['10 m', '5', '12 m', '6', '14 m', '7']);
	await expect(guide.getByText(/Cada quadrado mede 2 m/)).toBeVisible();
	await search.fill('alcance áreas visão sentidos');
	const ranges = guide.getByRole('table', { name: 'Alcances de combate' });
	await expect(ranges.getByRole('rowheader')).toHaveText(['Imediato', 'Próximo', 'Distante']);
	await expect(ranges.getByRole('cell')).toHaveText(['Até 2 m', 'Até 1', 'Mais de 2 m até 12 m', 'Mais de 1 até 6',
		'Mais de 12 m, à vista na Cena', 'Mais de 6']);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
	await search.fill('dados de estudo');
	await expect(guide.getByText(/resultado é 15/)).toBeVisible();
	await search.fill('capacidade espaços carga');
	await expect(guide.getByText(/sete flechas/)).toBeVisible();
	await search.fill('Mana Max por Feitico');
	await expect(
		guide.getByText('Mana, Limite E Amplificação', { exact: true }),
	).toBeVisible();
	await search.fill('1d6!');
	await expect(guide.getByText(/Em 1d6!,/)).toBeVisible();
	await search.fill('ganhar xp ou seguir o destino');
	const sessionXp = guide.locator('.guide-rule').filter({
		has: page.getByRole('heading', { name: 'XP Da Sessão' }),
	});
	await expect(sessionXp.getByRole('listitem')).toHaveCount(6);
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
		guide.getByText('Rest, Breather And Fatigue', { exact: true }),
	).toBeVisible();
	await englishSearch.fill('Casting Trinkets');
	await expect(guide.getByText(/Cast with both hands free/)).toBeVisible();
	await englishSearch.fill('velocidade base');
	await expect(guide.getByRole('table', { name: 'Base Speed' }).getByRole('cell'))
		.toHaveText(['25 ft', '5', '30 ft', '6', '35 ft', '7']);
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
