import { expect, test } from '@playwright/test'
import { chooseCatalog } from './catalog'

test('mantém o tema claro com o sistema escuro e uma preferência antiga', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.addInitScript(() => localStorage.setItem('vagabond-color-mode', 'dark'))
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(242, 238, 229)')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f2eee5')
  await expect(page.getByRole('button', { name: 'Tema escuro', exact: true })).toHaveCount(0)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await page.getByRole('button', { name: 'EN — English', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Dark mode', exact: true })).toHaveCount(0)
})

test('mostra o foco do teclado nos botões do diálogo', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Nome do personagem').fill('Hazel')
  const reset = page.getByRole('button', { name: 'Resetar ficha', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Apagar A Ficha?' })
  const cancel = dialog.getByRole('button', { name: 'Cancelar', exact: true })
  const confirm = dialog.getByRole('button', { name: 'Apagar ficha', exact: true })

  await reset.click()
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(confirm).toBeFocused()
  await expect(confirm).toHaveCSS('outline-style', 'solid')
  await expect(confirm).toHaveCSS('outline-color', 'rgb(147, 69, 31)')
  await page.keyboard.press('Shift+Tab')
  await expect(cancel).toHaveCSS('outline-width', '2px')
  await page.keyboard.press('Escape')
  await expect(reset).toBeFocused()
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
