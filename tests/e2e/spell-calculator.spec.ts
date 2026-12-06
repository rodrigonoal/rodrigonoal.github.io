import { expect, test } from '@playwright/test'
import { buyer } from '../fixtures/purchases'

test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })

test('estima custos a 320 px nos dois idiomas sem registrar gasto de Mana', async ({ page }) => {
  const choices = {
    ...buyer,
    heroClass: 'wizard',
    trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'enchant', 'class-4': 'gust' },
    tracking: { hp: 4, mana: 1, luck: 4 },
  }
  await page.addInitScript((fixture) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, choices: fixture }))
  }, choices)
  await page.goto('/')

  const draft = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  const before = await draft()
  const open = page.getByRole('button', { name: 'Abrir calculadora de magia' })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(open).toHaveCount(1)
  const castingRow = page.locator('#combate .play-attack-magic')
  await expect(castingRow).toContainText('Arcanismo 14')
  await castingRow.getByRole('heading', { name: 'Conjurar', exact: true }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await open.tap()
  const calculator = page.getByRole('dialog', { name: 'Calculadora De Magia' })
  await calculator.getByRole('combobox', { name: 'Feitiço' }).selectOption('freeze')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await expect(calculator.getByText('Comprimento · 6 m · 3 quadrados')).toBeVisible()
  await expect(calculator.getByRole('status')).toContainText('2 Mana')
  await expect(calculator.getByRole('alert')).toHaveText('Excede a Mana disponível.')
  await calculator.getByRole('button', { name: /Aumentar.*comprimento/i }).tap()
  await expect(calculator.getByText('Comprimento · 8 m · 4 quadrados')).toBeVisible()
  await expect(calculator.getByRole('status')).toContainText('4 Mana')
  await expect(calculator.getByRole('alert')).toHaveCount(1)
  await expect(calculator.getByRole('alert')).toHaveText('Excede o limite por conjuração.')
  await expect(calculator.getByText('Regras do feitiço', { exact: true })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await expect(castingRow.getByRole('heading', { name: 'Cast', exact: true })).toBeVisible()
  await expect(castingRow).toContainText('Arcana 14')
  await expect(castingRow.getByRole('button', { name: 'Cast', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open spell calculator' }).tap()
  const english = page.getByRole('dialog', { name: 'Spell Calculator' })
  await expect(english.getByRole('combobox', { name: 'Spell', exact: true })).toHaveValue('freeze')
  await expect(english.getByRole('combobox', { name: 'Delivery', exact: true })).toHaveValue('cone')
  await expect(english.getByRole('status')).toContainText('4 Mana')
  await expect(english.getByText('Exceeds the casting limit.')).toBeVisible()
  expect(await draft()).toEqual(before)
  await page.reload()
  await open.tap()
  await expect(calculator).toContainText('1 / 4')
  expect(await draft()).toEqual(before)
})
