import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

const button = (loc: Locator | Page, name: string) => loc.getByRole('button', { name, exact: true })
const inspector = (page: Page) => page.getByRole('region', { name: 'Participante selecionado' })
const creature = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const grid = (page: Page) => page.locator('.gm-grid')

async function addGoblin(page: Page) {
  const enemies = page.getByRole('region', { name: 'Inimigos', exact: true })
  await button(enemies, 'Bestiário').click()
  const bestiary = page.getByRole('dialog', { name: /Bestiário do Mestre/i })
  await bestiary.getByLabel('Buscar criatura').fill('Goblin')
  await bestiary.getByRole('button', { name: /^Goblin\s/ }).click()
  await bestiary.getByLabel('Cópias').fill('2')
  await button(bestiary, 'Adicionar ao encontro').click()
}

async function place(page: Page, touch = false) {
  await button(inspector(page), 'Colocar no mapa').click()
  const cell = (await grid(page).boundingBox())!.width / 12
  const options = { position: { x: cell * 1.5, y: cell * 1.5 } }
  if (touch) await grid(page).tap(options)
  else await grid(page).click(options)
  return grid(page).getByRole('button', { name: /^Goblin ·/ })
}

test('mantém o mapa e os participantes estáveis ao redimensionar, recolher e reabrir os painéis', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await addGoblin(page)
  const goblin = creature(page, 'Goblin')
  const marker = await place(page)
  const divider = page.getByRole('separator', { name: 'Largura dos participantes' })
  const layout = page.getByRole('group', { name: 'Layout da mesa' })
  const original = Number(await divider.getAttribute('aria-valuenow'))
  await divider.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', String(original + 12))

  await page.evaluate(() => window.scrollTo(0, 0))
  const bounds = (await divider.boundingBox())!
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + 30
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 36, y, { steps: 4 })
  await page.mouse.up()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original + 48))
  await button(layout, 'Focar mapa').click()
  await expect(goblin).toBeHidden()
  await expect(page.getByRole('region', { name: 'Relógios' })).toBeHidden()
  await expect(marker).toHaveAttribute('data-x', '1')
  await page.reload()
  await expect(button(layout, 'Focar mapa')).toHaveAttribute('aria-pressed', 'true')
  await button(layout, 'Focar mapa').click()
  await expect(goblin).toBeVisible()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original + 48))
  await button(layout, 'Restaurar layout').click()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original))
  await expect(marker).toHaveAttribute('data-x', '1')
})

test('mantém estado e posição ao alternar a seleção e editar no inspetor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await addGoblin(page)
  const goblin = creature(page, 'Goblin')
  const other = creature(page, 'Goblin 2')
  const marker = await place(page)
  await marker.click()
  await expect(inspector(page).getByRole('heading', { name: 'Goblin', exact: true })).toBeVisible()
  await expect(goblin.getByLabel('PV a ajustar')).toHaveCount(0)
  await expect(other).toBeInViewport()

  await inspector(page).getByLabel('Adicionar estado').selectOption('frightened')
  await inspector(page).getByLabel('Adicionar estado').selectOption('burning')
  await expect(goblin.getByLabel('Estados ativos')).toContainText('Amedrontado')
  await expect(goblin.getByLabel('Estados ativos')).toContainText('Em Chamas')
  await button(goblin, 'Retirar Amedrontado').click()
  await expect(inspector(page).getByLabel('Estados ativos')).not.toContainText('Amedrontado')
  await inspector(page).getByLabel('PV a ajustar').fill('4')
  await button(inspector(page), 'Dano').click()
  await expect(goblin.getByLabel('Pontos de vida')).toHaveText('0/4')
  await expect(goblin).toHaveAttribute('data-defeated', 'true')
  await expect(marker).toBeVisible()
  await expect(other.getByLabel('Pontos de vida')).toHaveText('4/4')

  const acted = button(goblin, 'Ação realizada')
  const actionBounds = (await acted.boundingBox())!
  const pinBounds = (await goblin.getByRole('img', { name: 'No mapa', exact: true }).boundingBox())!
  const hpBounds = (await goblin.getByLabel('Pontos de vida').boundingBox())!
  expect(pinBounds.x + pinBounds.width).toBeLessThan(actionBounds.x)
  expect(actionBounds.y + actionBounds.height).toBeLessThan(hpBounds.y)
  await acted.click()
  await expect(acted).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Aumentar Rodada').click()
  await expect(acted).toHaveAttribute('aria-pressed', 'true')
  await inspector(page).getByText('Contadores', { exact: true }).click()
  await button(inspector(page), 'Contador').click()
  const counterDialog = page.getByRole('dialog', { name: 'Novo Contador' })
  await counterDialog.getByLabel('Nome', { exact: true }).fill('Flechas')
  await counterDialog.getByLabel('Valor', { exact: true }).fill('2')
  await counterDialog.getByLabel('Limite opcional').fill('3')
  await button(counterDialog, 'Salvar').click()
  await button(inspector(page), 'Aumentar Flechas').click()
  await expect(inspector(page).getByRole('article', { name: 'Flechas' }).getByLabel('Valor')).toHaveText('3/3')
  await expect(button(inspector(page), 'Aumentar Flechas')).toBeDisabled()

  await button(inspector(page), 'Fechar inspetor').click()
  await expect(inspector(page)).toBeHidden()
  await expect(goblin).toHaveAttribute('data-selected', 'true')
  await expect(marker).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(acted).toHaveAttribute('aria-pressed', 'true')
  await marker.click()
  await inspector(page).getByText('Contadores (1)', { exact: true }).click()
  await expect(inspector(page).getByRole('article', { name: 'Flechas' }).getByLabel('Valor')).toHaveText('3/3')
})

test('agrupa, reordena e filtra criaturas sem alterar a reserva nem a posição', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await addGoblin(page)
  const enemies = page.getByRole('region', { name: 'Inimigos', exact: true })
  for (const name of ['Goblin', 'Goblin 2']) {
    await button(creature(page, name), name).click()
    await button(inspector(page), 'Editar inimigo').click()
    const form = page.getByRole('dialog', { name: 'Editar Inimigo' })
    await form.getByLabel('Grupo', { exact: true }).fill('Patrulha')
    await button(form, 'Salvar').click()
  }
  await inspector(page).getByText('Gerenciar participante', { exact: true }).click()
  await button(inspector(page), 'Mover para cima').click()
  await expect(enemies.getByRole('article').first()).toHaveAttribute('aria-label', 'Goblin 2')
  const group = enemies.getByText('Patrulha', { exact: true })
  await group.click()
  await expect(creature(page, 'Goblin')).toBeHidden()
  await group.click()
  await button(creature(page, 'Goblin'), 'Goblin').click()
  const marker = await place(page)
  const filter = enemies.getByLabel('Filtrar participantes')
  await filter.selectOption('placed')
  await expect(creature(page, 'Goblin 2')).toBeHidden()
  await expect(marker).toHaveAttribute('data-x', '1')
  await filter.selectOption('all')
  await expect(creature(page, 'Goblin 2').getByRole('img', { name: 'Fora do mapa', exact: true })).toBeVisible()
})

test.describe('Mesa por toque', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('apresenta o inspetor no enquadramento do mapa, com controles de PV tocáveis', async ({ page }) => {
    await page.goto('/#gm')
    await addGoblin(page)
    const marker = await place(page, true)
    await marker.tap()
    await expect(inspector(page)).toBeInViewport()
    const reduce = button(inspector(page), 'Reduzir PV em 1')
    await expect(reduce).toBeInViewport()
    const bounds = (await reduce.boundingBox())!
    expect(bounds.width).toBeGreaterThanOrEqual(44)
    expect(bounds.height).toBeGreaterThanOrEqual(44)
    await reduce.tap()
    await expect(inspector(page).getByLabel('Pontos de vida')).toHaveText('3/4')
    await button(inspector(page), 'Fechar inspetor').tap()
    await expect(marker).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})
