import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { buyer } from '../fixtures/purchases'
import { downloadCharacter } from './export'

test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })

test('administra inventário no celular e conserva os recursos já registrados', async ({ page }) => {
  const tracking = {
    hp: 2, hpMaxOffset: -1, mana: 1, luck: 8, fatigue: 2, currency: 10_802,
    conditions: [{ id: 'frightened', note: 'Caverna' }],
    modifiers: [{ kind: 'armor', amount: 2, note: '' }],
    counters: { study: 3 }, temporarySpells: ['aqua'], concentration: ['aqua'],
  }
  const wizard = {
    ...buyer,
    heroClass: 'wizard',
    trainings: { 0: 'brawl', 1: 'survival' },
    spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'rations', quantity: 2 }],
    tracking,
  }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, wizard)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.metric-hp dd')).toHaveText('2 / 3')
  await expect(page.locator('.metric-mana dd')).toHaveText('1 / 4')
  await expect(page.locator('.metric-luck dd')).toHaveText('8 / 4')
  await expect(page.locator('.metric-fatigue dd')).toHaveText('2 / 5')
  await expect(page.locator('.metric-armor dd')).toHaveText('3')
  await expect(page.locator('#magia-jogo').getByText('Hidrocinese', { exact: true })).toBeVisible()

  const inventory = page.locator('#equipamento-jogo')
  const balance = page.locator('#inventario-jogo .inventory-balance')
  await expect(balance).toHaveText('Saldo 1 o 8 p 2 c')
  await inventory.locator('summary').first().tap()
  await page.getByRole('combobox', { name: 'Mão esquerda' }).selectOption('weapon:dagger|1|1h')
  const rations = inventory.locator('.manual-entry-details').filter({ hasText: /Rações De Viagem/ }).first()
  await rations.locator('summary').first().tap()
  await rations.getByRole('button', { name: 'Retirar 1 consumível da carga' }).tap()
  await expect(rations.locator('summary').first()).toHaveText(/1 × Rações De Viagem/)
  const shop = page.getByRole('button', { name: 'Loja', exact: true })
  await shop.tap()
  const catalog = page.getByRole('dialog', { name: 'Loja', exact: true })
  await expect(catalog.getByRole('button', { name: /personalizado|custom/i })).toHaveCount(0)
  const rows = catalog.getByRole('list')
  const scrollTop = await rows.evaluate((list) => {
    const scrollArea = list.scrollHeight > list.clientHeight ? list : list.parentElement!
    scrollArea.scrollTop = 320
    scrollArea.scrollTop = 75
    return scrollArea.scrollTop
  })
  expect(scrollTop).toBe(75)
  const toolbar = catalog.locator('.inventory-shop-toolbar')
  const searchBottom = await toolbar.evaluate((filters) => filters.getBoundingClientRect().bottom)
  expect(await rows.evaluate((list) => list.getBoundingClientRect().top)).toBeGreaterThanOrEqual(searchBottom)
  await catalog.getByRole('button', { name: 'Armas', exact: true }).tap()
  await catalog.getByRole('searchbox', { name: 'Buscar itens' }).fill('dagger')
  await catalog.getByRole('button', { name: 'Comprar Adaga', exact: true }).tap()
  await expect(catalog.getByRole('status')).toContainText('Compra registrada')
  await expect(catalog.getByRole('status')).toHaveAttribute('data-tone', 'success')
  await catalog.getByRole('button', { name: 'Concluir' }).tap()
  await expect(shop).toBeFocused()
  await expect(balance).toHaveText('Saldo 98 p 2 c')
  const daggers = inventory.locator('.manual-entry-details').filter({ hasText: /2 × Adaga/ })
  await expect(daggers.locator('summary').first()).toBeVisible()
  await daggers.locator('summary').first().tap()
  await expect(daggers.getByLabel(/quantidade na carga|fora da carga/i)).toHaveCount(0)

  const readDraft = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!))
  const recorded = await readDraft()
  expect(recorded).toMatchObject({
    version: 2,
    choices: {
      tracking: { ...tracking, currency: tracking.currency - 1_000, inventory: [{ id: 'rations', quantity: -1 }, { id: 'dagger', quantity: 1 }] },
      weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    },
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await expect(balance).toHaveText('Balance 98 s 2 c')
  await expect(inventory.locator('summary').first()).toContainText('Equipment')
  expect(await readDraft()).toEqual(recorded)
  await page.reload()
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await expect(page.locator('.metric-hp dd')).toHaveText('2 / 3')
  await expect(page.locator('.metric-mana dd')).toHaveText('1 / 4')
  await expect(page.locator('.metric-luck dd')).toHaveText('8 / 4')
  await expect(page.locator('.metric-armor dd')).toHaveText('3')
  await inventory.locator('summary').first().tap()
  await expect(inventory.locator('.manual-entry-details > summary').filter({ hasText: /2 × Dagger/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /record attack|end turn|roll d\d/i })).toHaveCount(0)
  expect(await readDraft()).toEqual(recorded)
})

test('preserva itens personalizados e anotações já salvos ao trocar de idioma e exportar', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...buyer,
    purchases: [{ id: 'dagger', quantity: 1 }],
    tracking: { customInventory: [{ id: 1, name: 'Selo de prata', quantity: 11, carried: 2, slots: 0, note: 'Marca de Windara' }] },
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator('summary').first().tap()

  const dagger = inventory.locator('.manual-entry-details').filter({ hasText: /1 × Adaga/ })
  await dagger.locator('summary').first().tap()
  await dagger.getByRole('textbox', { name: 'Anotação do item' }).fill('Adaga vinculada ao herói.')

  const recorded = inventory.locator('.manual-entry-details').filter({ hasText: /11 × Selo de prata/ })
  await expect(inventory.getByText('Registrar item da mesa', { exact: true })).toHaveCount(0)
  await expect(recorded.locator('summary').first()).toHaveText(/2 na carga · 1 esp\./)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.reload()
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await inventory.locator('summary').first().tap()
  await expect(recorded.locator('summary').first()).toHaveText(/Selo de prata.*2 carried · 1 slot/)
  await recorded.locator('summary').first().tap()
  await expect(recorded.getByText('Marca de Windara', { exact: true })).toBeVisible()
  const englishDagger = inventory.locator('.manual-entry-details').filter({ hasText: /1 × Dagger/ })
  await englishDagger.locator('summary').first().tap()
  await expect(englishDagger.getByRole('textbox', { name: 'Item note' })).toHaveValue('Adaga vinculada ao herói.')

  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.inventario.itensPersonalizados).toEqual([{
    id: 1, nome: 'Selo de prata', quantidade: 11, quantidadeCarregada: 2,
    espacosPorUnidade: 0, espacosOcupados: 1, anotacao: 'Marca de Windara',
  }])
  expect(exported.inventario.itens.find(({ id }: { id: string }) => id === 'dagger')).toMatchObject({
    nome: 'Dagger', anotacao: 'Adaga vinculada ao herói.',
  })
})

test('compra uma montaria fora da carga pessoal e protege o saldo quando um lote excede a capacidade', async ({ page }) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...buyer, tracking: { currency: 100_000 } })
  await page.goto('/')
  const load = page.locator('#equipamento-jogo > summary small')
  const initialLoad = await load.innerText()
  await expect(page.locator('#equipamento-jogo')).not.toHaveAttribute('open', '')
  await page.getByRole('button', { name: 'Loja', exact: true }).tap()
  const shop = page.getByRole('dialog', { name: 'Loja', exact: true })
  const search = shop.getByRole('searchbox', { name: 'Buscar itens' })
  await shop.getByRole('button', { name: 'Animais e transporte', exact: true }).tap()
  await search.fill('Mula')
  await expect(shop.getByRole('button', { name: /Mula.*11 espaços.*12 km\/jornada/ })).toBeVisible()
  await shop.getByRole('button', { name: 'Comprar Mula', exact: true }).tap()
  await expect(shop.locator('.inventory-shop-balance')).toHaveText('Saldo 7 o')
  await shop.getByRole('button', { name: 'Armas', exact: true }).tap()
  await search.fill('Adaga')
  await shop.getByRole('button', { name: /^Adaga ·|^Adaga Armas/ }).tap()
  await shop.getByRole('spinbutton', { name: 'Quantidade' }).fill('50')
  await shop.getByRole('button', { name: 'Comprar Adaga', exact: true }).tap()
  await expect(shop.getByRole('status')).toHaveText('Carga insuficiente para essa compra.')
  await expect(shop.locator('.inventory-shop-balance')).toHaveText('Saldo 7 o')
  await shop.getByRole('button', { name: 'Concluir' }).tap()
  await expect(load).toHaveText(initialLoad)
  await page.locator('#equipamento-jogo > summary').tap()
  await expect(page.getByText('1 × Mula', { exact: true })).toBeVisible()
  await expect(page.getByText('50 × Adaga', { exact: true })).toHaveCount(0)
})
