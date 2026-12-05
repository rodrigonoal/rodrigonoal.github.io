import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Decisions } from '../../src/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'
import { buyer } from '../fixtures/purchases'
import { downloadCharacter } from './export'

test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })

async function openSheet(page: Page, fixture: Decisions) {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, choices }))
  }, fixture)
  await page.goto('/')
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  return page.getByRole('region', { name: 'Progressão da ficha' })
}

test('registra XP, avança pelo teclado e conserva a ficha no celular', async ({ page }) => {
  const panel = await openSheet(page, buyer)
  const summary = panel.locator('summary').filter({ hasText: 'Progresso' })
  await summary.press('Enter')
  await panel.getByRole('combobox', { name: 'Método de progressão da mesa' }).selectOption('quick')
  const prepare = panel.getByRole('button', { name: 'Preparar nível 2' })
  const record = panel.getByRole('button', { name: 'Registrar XP da sessão' })
  await expect(prepare).toBeDisabled()
  await expect(record).toBeDisabled()
  for (const question of (await panel.getByRole('checkbox').all()).slice(0, 5)) await question.check()
  await record.tap()
  await expect(summary).toContainText('5 XP')
  await expect(record).toBeDisabled()
  await prepare.tap()
  const form = panel.getByRole('region', { name: 'Nível 2' })
  await expect(form.getByRole('heading', { name: 'Nível 2' })).toBeFocused()
  await expect(form.getByText('Muralha', { exact: true })).toBeVisible()
  const confirm = form.getByRole('button', { name: 'Confirmar avanço' })
  await expect(confirm).toBeDisabled()
  await form.getByRole('combobox', { name: 'Atributo a aumentar' }).selectOption('might')
  await expect(form.getByText('4 → 10')).toBeVisible()
  await expect(summary).toContainText('5 XP')
  await expect(page.getByRole('spinbutton')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /finalizar turno|rolar ataque|registrar dano/i })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await confirm.press('Enter')
  await expect(summary).toBeFocused()
  await expect(summary).toContainText('0 XP')
  await expect(panel.locator('.metric-hp dd')).toHaveText('10')

  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.identidade).toMatchObject({ nivel: 2, xp: 0 })
  expect(exported.progressao.avancos).toEqual([{ method: 'quick', choices: { stat: 'might' } }])

  await page.reload()
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await expect(page.locator('.character-edition')).toHaveText('Level 2')
  await expect(page.getByRole('region', { name: 'Character advancement' }).locator('.metric-hp dd')).toHaveText('10')
})

test('avança por Destino com um talento habilitado pelo feitiço do mesmo nível', async ({ page }) => {
  const panel = await openSheet(page, { ...advancedPlayClass('wizard', 2), progress: {
    method: 'destiny', xp: 0, milestones: 0, advances: [{ method: 'quick', choices: { stat: 'might' } }],
  } })
  await panel.locator('summary').filter({ hasText: 'Progresso' }).tap()
  const prepare = panel.getByRole('button', { name: 'Preparar nível 3' })
  await expect(prepare).toBeDisabled()
  await panel.getByRole('button', { name: 'Registrar marco' }).tap()
  await prepare.tap()
  const form = panel.getByRole('region', { name: 'Nível 3' })
  const perks = form.getByRole('combobox', { name: 'Talento', exact: true })
  const confirm = form.getByRole('button', { name: 'Confirmar avanço' })
  await expect(perks.locator('option[value="infesting-burst"]')).toHaveCount(0)
  await expect(confirm).toBeDisabled()
  await form.getByRole('combobox', { name: 'Novo feitiço de classe' }).selectOption('raise')
  await expect(perks.locator('option[value="infesting-burst"]')).toHaveCount(1)
  await perks.selectOption('infesting-burst')
  await confirm.tap()
  await expect(page.locator('.character-edition')).toHaveText('Nível 3')
  await expect(panel.locator('.metric-mana dd')).toHaveText('12')
  await expect(panel.getByRole('button', { name: 'Preparar nível 4' })).toBeDisabled()

  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.progressao.avancos[1]).toEqual({
    method: 'destiny', choices: { spell: 'raise', perk: { id: 'infesting-burst' } },
  })
})
