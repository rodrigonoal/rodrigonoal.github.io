import { expect, test } from '@playwright/test'
import { buyer } from '../fixtures/purchases'

test('alinha os controles da Mesa e rola dados misturados sem alterar a sessão', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.125 })
  await page.goto('/#gm')
  const toolbar = page.locator('.gm-toolbar')
  await expect(toolbar).toBeVisible()
  for (const pair of await toolbar.locator('.gm-session-control').all()) {
    const alignment = await pair.evaluate((element) => {
      const input = element.querySelector('select')!.getBoundingClientRect()
      const menu = element.querySelector('summary')!.getBoundingClientRect()
      return { height: menu.height - input.height, bottom: menu.bottom - input.bottom }
    })
    expect(alignment).toEqual({ height: 0, bottom: 0 })
  }
  const before = await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))
  const launcher = page.getByRole('button', { name: 'Rolador de dados' })
  await launcher.click()
  const panel = page.getByRole('dialog', { name: 'Rolar dados', exact: true })
  await expect(panel.getByRole('button', { name: 'Fechar rolador' })).toBeFocused()
  const roll = panel.getByRole('button', { name: 'Rolar', exact: true })
  await expect(roll).toBeDisabled()
  await panel.getByRole('button', { name: 'd6', exact: true }).click()
  await panel.getByRole('button', { name: 'Aumentar quantidade de d6' }).click()
  await panel.getByRole('button', { name: 'd20', exact: true }).click()
  await panel.getByRole('button', { name: 'Desvantagem', exact: true }).click()
  await roll.click()
  const result = panel.getByRole('status', { name: '', exact: true }).last()
  await expect(result.locator('.quick-dice-result-die')).toHaveText(['1', '1', '3'])
  await expect(result).toContainText('Desvantagem −1')
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(launcher).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))).toEqual(before)
  await launcher.click()
  await expect(panel.locator('.quick-dice-result-die')).toHaveText(['1', '1', '3'])
  await page.getByRole('heading', { name: 'Mesa do Mestre', exact: true }).click()
  await expect(panel).toBeHidden()
  await page.getByRole('link', { name: 'Guia do Mestre', exact: true }).click()
  await expect(launcher).toBeVisible()
})

test.describe('rolador no celular', () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true })

  test('mostra o rolador só na ficha de jogo e centraliza o marcador Homebrew na edição', async ({ page }) => {
    await page.addInitScript((choices) => {
      if (!localStorage.getItem('vagabond-character-draft')) {
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
      }
    }, { ...buyer, perks: { initial: { id: 'natural-instinct' } } })
    await page.goto('/')
    const launcher = page.getByRole('button', { name: 'Rolador de dados' })
    await expect(launcher).toHaveCount(0)
    const title = page.locator('#perk-initial .marked-title')
    await expect(title.getByRole('img', { name: 'Homebrew' })).toBeVisible()
    const centerOffset = await title.evaluate((element) => {
      const [text, icon] = Array.from(element.children, (child) => child.getBoundingClientRect())
      return Math.abs(text.y + text.height / 2 - icon.y - icon.height / 2)
    })
    expect(centerOffset).toBeLessThan(1)
    await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
    await launcher.tap()
    const panel = page.getByRole('dialog', { name: 'Rolar dados', exact: true })
    await panel.getByRole('button', { name: 'd8', exact: true }).tap()
    await panel.getByRole('button', { name: 'Dado explosivo d8' }).tap()
    const start = panel.getByRole('combobox', { name: 'd8 explode de' })
    const end = panel.getByRole('combobox', { name: 'd8 explode até' })
    await expect(start).toHaveValue('8')
    await start.selectOption('6')
    await expect(end).toHaveValue('8')
    await panel.getByRole('button', { name: 'Rolar', exact: true }).tap()
    await expect(panel.locator('.quick-dice-result-die')).not.toBeEmpty()
    await expect(panel).toBeInViewport({ ratio: 1 })
    await expect(launcher).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await page.getByRole('button', { name: 'Editar', exact: true }).tap()
    await expect(launcher).toHaveCount(0)
    await expect(panel).toHaveCount(0)
  })
})
