import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const dialog = (page: Page) => page.getByRole('dialog').last()
const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function newEncounter(page: Page, name: string) {
  await page.locator('.gm-toolbar').getByText('Encontros', { exact: true }).click()
  await action(page, 'Novo encontro').click()
  await dialog(page).getByLabel('Nome', { exact: true }).fill(name)
  await dialog(page).getByRole('button', { name: 'Salvar', exact: true }).click()
}

async function upload(page: Page, index: number) {
  const file = await page.evaluate((index) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 720 + index * 64, height: 480 })
    const context = canvas.getContext('2d')!
    context.fillStyle = `hsl(${30 + index * 32} 32% 62%)`; context.fillRect(0, 0, canvas.width, canvas.height)
    context.strokeStyle = '#533922'; context.lineWidth = 2
    for (let x = 0; x < canvas.width; x += 60) for (let y = 0; y < canvas.height; y += 60) context.strokeRect(x, y, 60, 60)
    context.lineWidth = 10; context.strokeRect(90, 90, 540, 300)
    return canvas.toDataURL('image/png').split(',')[1]
  }, index)
  await dialog(page).getByLabel('Arquivo de imagem do mapa').setInputFiles({
    name: `Ruína ${index}.png`, mimeType: 'image/png', buffer: Buffer.from(file, 'base64'),
  })
  await expect(dialog(page).locator('.gm-map-underlay')).toBeVisible()
}

test('mantém cinco mapas em IndexedDB, reutiliza por referência e restaura calibração e favoritos por backup', async ({ browser, page }) => {
  test.setTimeout(60_000)
  await page.goto('/#gm')
  for (let index = 1; index <= 5; index++) {
    await newEncounter(page, `Sala ${index}`)
    await action(page, 'Imagem de fundo').click()
    await upload(page, index)
    if (index === 5) {
      await dialog(page).getByRole('slider', { name: 'Escala', exact: true }).fill('137')
      await dialog(page).getByLabel('Travar calibração').check()
      await dialog(page).getByText('Aparência da grade', { exact: true }).click()
      await dialog(page).getByLabel('Mostrar grade').uncheck()
      await dialog(page).getByLabel('Cor da grade').fill('#206060')
    }
    await dialog(page).getByRole('button', { name: 'Aplicar imagem', exact: true }).click()
    await expect(dialog(page)).toHaveCount(0)
  }
  await action(page, 'Imagem de fundo').click()
  await expect(dialog(page).getByLabel('Travar calibração')).toBeChecked()
  await expect(dialog(page).getByRole('slider', { name: 'Escala', exact: true })).toBeDisabled()
  await action(page, 'Cancelar').click()
  await expect(page.locator('.gm-grid')).toHaveAttribute('data-grid-hidden', 'true')

  await newEncounter(page, 'Retorno')
  await action(page, 'Imagem de fundo').click()
  await dialog(page).getByText('Biblioteca de mapas', { exact: true }).click()
  await dialog(page).getByLabel('Buscar mapa').fill('Ruína 3')
  await expect(dialog(page).getByRole('button', { name: 'Excluir Ruína 3', exact: true })).toBeDisabled()
  await dialog(page).getByRole('button', { name: 'Renomear Ruína 3', exact: true }).click()
  await dialog(page).getByLabel('Nome do mapa').fill('Cisterna')
  await action(page, 'Salvar nome').click()
  await dialog(page).getByLabel('Buscar mapa').fill('Cisterna')
  await dialog(page).getByRole('button', { name: /Cisterna Em uso/ }).click()
  await action(page, 'Aplicar imagem').click()
  await expect(page.locator('.gm-grid img')).toBeVisible()

  await action(page, 'Moral').click()
  await dialog(page).getByRole('button', { name: /^Conduzir inimigos e Moral/i }).click()
  await dialog(page).getByRole('button', { name: 'Favoritar consulta' }).click()
  await expect(dialog(page).getByRole('button', { name: 'Favoritar consulta' })).toHaveAttribute('aria-pressed', 'true')
  await action(page, 'Fechar').click()
  const local = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-gm-table')!))
  expect(local.version).toBe(3)
  expect(local.table.mapLibrary).toHaveLength(5)
  expect(JSON.stringify(local)).not.toContain('data:image')
  const areas = local.table.sessions[0].encounters
  expect(areas.find(({ name }) => name === 'Sala 3').underlay.assetId).toBe(areas.find(({ name }) => name === 'Retorno').underlay.assetId)

  await page.reload()
  await expect(page.locator('.gm-grid img')).toBeVisible()
  const [backup] = await Promise.all([page.waitForEvent('download'), action(page, 'Backup da mesa').click()])
  const file = await readFile(await backup.path()!)
  expect(JSON.parse(file.toString()).table.mapLibrary).toHaveLength(5)
  const context = await browser.newContext()
  try {
    const clean = await context.newPage()
    await clean.goto('/#gm')
    await action(clean, 'Importar mesa').click()
    await dialog(clean).getByLabel('Arquivo JSON da mesa').setInputFiles({ name: 'mesa.json', mimeType: 'application/json', buffer: file })
    await action(clean, 'Substituir mesa').click()
    await expect(clean.locator('.gm-grid img')).toBeVisible()
    await clean.getByRole('combobox', { name: 'Encontro', exact: true }).selectOption({ label: 'Sala 5' })
    await expect(clean.locator('.gm-grid')).toHaveAttribute('data-grid-hidden', 'true')
    await expect(clean.locator('.gm-grid img')).toHaveAttribute('style', /\* 16\.44/)
    await action(clean, 'Imagem de fundo').click()
    await expect(dialog(clean).getByLabel('Travar calibração')).toBeChecked()
    await action(clean, 'Cancelar').click()
    await expect(clean.locator('.gm-quick button').first()).toHaveText('Conduzir inimigos e Moral')

    const encounters = clean.getByRole('combobox', { name: 'Encontro', exact: true })
    await encounters.selectOption({ label: 'Sala 1' })
    await action(clean, 'Imagem de fundo').click()
    await action(clean, 'Remover imagem').click()
    await action(clean, 'Aplicar remoção').click()
    await expect(clean.locator('.gm-grid img')).toHaveCount(0)
    await action(clean, 'Imagem de fundo').click()
    await dialog(clean).getByText('Biblioteca de mapas', { exact: true }).click()
    await dialog(clean).getByLabel('Buscar mapa').fill('Ruína 1')
    await action(clean, 'Excluir Ruína 1').click()
    await action(clean, 'Excluir da biblioteca').click()
    await expect(dialog(clean).getByText('Nenhum mapa encontrado.')).toBeVisible()
    await action(clean, 'Cancelar').click()
    await clean.reload()
    await encounters.selectOption({ label: 'Sala 2' })
    await expect(clean.locator('.gm-grid img')).toBeVisible()
  } finally { await context.close() }
})

test('recusa substituir a mesa quando a gravação falha e permite refazer por teclado', async ({ page }) => {
  await page.goto('/#gm')
  await page.getByLabel('Anotações da sessão').fill('Mesa local')
  const [download] = await Promise.all([page.waitForEvent('download'), action(page, 'Backup da mesa').click()])
  const file = JSON.parse(await readFile(await download.path()!, 'utf8'))
  file.table.sessions[0].notes = 'Mesa do arquivo'
  await page.evaluate(() => {
    const previous = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'vagabond-gm-table' && value.includes('Mesa do arquivo')) throw new DOMException('Quota cheia', 'QuotaExceededError')
      previous.call(this, key, value)
    }
  })
  await action(page, 'Importar mesa').click()
  await dialog(page).getByLabel('Arquivo JSON da mesa').setInputFiles({
    name: 'mesa.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)),
  })
  await action(page, 'Substituir mesa').click()
  await expect(dialog(page).getByRole('alert')).toContainText('não conseguiu salvar o backup')
  await action(page, 'Fechar').click()
  await expect(page.getByLabel('Anotações da sessão')).toHaveValue('Mesa local')
  await action(page, 'Aumentar Rodada').click()
  await action(page, 'Desfazer').click()
  await expect(page.getByRole('group', { name: 'Rodada' }).locator('output')).toHaveText('0')
  await action(page, 'Refazer').press('Control+Shift+z')
  await expect(page.getByRole('group', { name: 'Rodada' }).locator('output')).toHaveText('1')
})

test('mantém a preferência de tema da Mesa com a ficha no tema claro', async ({ page }) => {
  await page.goto('/#gm')
  await page.locator('summary[aria-label="Configurações da mesa"]').click()
  await action(page, 'Tema escuro').click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.getByRole('link', { name: 'Ficha', exact: true }).click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
})
