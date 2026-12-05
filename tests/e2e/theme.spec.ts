import { expect, test } from '@playwright/test'
import { chooseCatalog } from './catalog'

test('começa no tema claro mesmo com o sistema escuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(242, 238, 229)')
  const toggle = page.getByRole('button', { name: 'Tema escuro', exact: true })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(await page.evaluate(() => localStorage.getItem('vagabond-color-mode'))).toBeNull()
})

test('mantém a escolha manual ao recarregar e sincroniza a alternância entre abas', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const togglePt = page.getByRole('button', { name: 'Tema escuro', exact: true })
  await togglePt.click()
  await expect(togglePt).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#191714')
  expect(await page.evaluate(() => localStorage.getItem('vagabond-color-mode'))).toBe('dark')
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')

  const secondTab = await context.newPage()
  await secondTab.emulateMedia({ colorScheme: 'light' })
  await secondTab.goto('/')
  await expect(secondTab.locator('html')).toHaveCSS('color-scheme', 'dark')
  await secondTab.getByRole('button', { name: 'EN — English', exact: true }).click()
  const toggleEn = secondTab.getByRole('button', { name: 'Dark mode', exact: true })
  await toggleEn.focus()
  await toggleEn.press('Space')
  await expect(toggleEn).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f2eee5')
  expect(await page.evaluate(() => localStorage.getItem('vagabond-color-mode'))).toBe('light')
})

test('mostra o foco do teclado nos botões do diálogo nos dois temas', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Nome do personagem').fill('Hazel')
  const reset = page.getByRole('button', { name: 'Resetar ficha', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Apagar A Ficha?' })
  const cancel = dialog.getByRole('button', { name: 'Cancelar', exact: true })
  const confirm = dialog.getByRole('button', { name: 'Apagar ficha', exact: true })

  for (const outline of ['rgb(147, 69, 31)', 'rgb(255, 210, 162)']) {
    await reset.click()
    await expect(cancel).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(confirm).toBeFocused()
    await expect(confirm).toHaveCSS('outline-style', 'solid')
    await expect(confirm).toHaveCSS('outline-color', outline)
    await page.keyboard.press('Shift+Tab')
    await expect(cancel).toHaveCSS('outline-width', '2px')
    await page.keyboard.press('Escape')
    await expect(reset).toBeFocused()
    if (outline === 'rgb(147, 69, 31)') await page.getByRole('button', { name: 'Tema escuro', exact: true }).click()
  }
})

const reviewCycle = process.env.UI_REVIEW_CYCLE
for (const [layout, width, height] of [['desktop', 1440, 940], ['mobile', 390, 844]] as const) {
  test(`revisão visual ${layout} em tema claro`, async ({ page }) => {
    test.skip(!reviewCycle, 'Execute com UI_REVIEW_CYCLE para registrar os screenshots.')
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
    await chooseCatalog(page, 'ancestry', 'dwarf')
    await chooseCatalog(page, 'heroClass', 'rogue')
    await page.getByLabel('Nome do personagem').fill('Hazel')
    await page.locator('#array').selectOption('2')
    for (const [id, score] of Object.entries({ might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 })) {
      await page.locator(`#${id}`).selectOption(String(score))
    }
    await page.locator('#train-0').selectOption('detect')
    await page.locator('#train-1').selectOption('survival')
    await chooseCatalog(page, 'perk-initial', 'ambusher')
    await page.locator('#compras summary').first().click()
    await chooseCatalog(page, 'gear-option', 'light-armor', 'armadura leve')
    await page.locator('#compras').getByRole('button', { name: /^Comprar/ }).click()
    await chooseCatalog(page, 'gear-option', 'dagger', 'adaga')
    await page.locator('#compras').getByRole('button', { name: /^Comprar/ }).click()
    await page.locator('#compras summary').first().click()
    await expect(page.getByRole('button', { name: /^Exportar ficha/ })).toBeEnabled()
    const metrics = page.locator('.hero-metrics')
    if (layout === 'desktop') await expect(metrics).toBeVisible()
    else await expect(metrics).toBeHidden()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0) })
    await page.screenshot({ path: `docs/ui-review/${reviewCycle}-${layout}-light.png`, animations: 'disabled' })
  })
}
