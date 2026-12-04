import { expect, test } from '@playwright/test'
import { chooseCatalog } from './catalog'

test('mantém o tema claro com o seletor de tema oculto', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(242, 238, 229)')
  await expect(page.locator('.theme-toggle, .lucide-moon')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Tema escuro desativado' })).toHaveCount(0)

  await page.evaluate(() => localStorage.setItem('vagabond-color-mode', 'dark'))
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await page.getByRole('button', { name: 'EN — English', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Dark theme disabled' })).toHaveCount(0)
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
