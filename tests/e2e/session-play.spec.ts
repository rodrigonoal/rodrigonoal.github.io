import { expect, test } from '@playwright/test'
import { buyer } from '../fixtures/purchases'
import { downloadCharacter } from './export'
import { readFile } from 'node:fs/promises'

test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true })

test('registra uma sessão no celular, persiste ao recarregar e exporta o estado atual', async ({ page }) => {
  await page.goto('/')
  await page.evaluate((choices) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 1, choices })), {
    ...buyer, heroClass: 'magus', ancestry: 'halfling', resistance: '', trainings: { 0: 'brawl', 1: 'survival' },
    spells: { 'class-1': 'burn', 'class-2': 'ward' },
  })
  await page.reload()
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  const tracker = page.getByRole('region', { name: 'Acompanhar a sessão' })
  const hp = tracker.locator('.metric-hp dd')
  const mana = tracker.locator('.metric-mana dd')
  const luck = tracker.locator('.metric-luck dd')
  const fatigue = tracker.locator('.metric-fatigue dd')
  await expect(hp).toHaveText('4 / 4')
  await expect(mana).toHaveText('2 / 2')
  await expect(page.getByRole('button', { name: /Rolar d|Sortear/ })).toHaveCount(0)
  await tracker.getByText('Condições e Concentração', { exact: true }).tap()
  const focus = tracker.getByRole('combobox', { name: 'Feitiço em Concentração' })
  await focus.selectOption('ward')

  await tracker.getByText('Ajustar recursos', { exact: true }).tap()
  await tracker.getByRole('button', { name: 'Sofrer dano', exact: true }).tap()
  await tracker.getByRole('button', { name: 'Gastar Mana', exact: true }).tap()
  await tracker.getByRole('button', { name: 'Gastar 1 Sorte', exact: true }).tap()
  await tracker.getByRole('button', { name: 'Ganhar 1 Fadiga', exact: true }).tap()
  await expect(hp).toHaveText('3 / 4')
  await expect(mana).toHaveText('1 / 2')
  await expect(luck).toHaveText('3')
  await expect(fatigue).toHaveText('1 / 5')
  await expect(focus).toHaveValue('ward')
  await tracker.getByRole('combobox', { name: 'Condição a aplicar' }).selectOption('paralyzed')
  await tracker.getByRole('button', { name: 'Aplicar condição' }).tap()
  await expect(tracker.locator('.play-status-list li > strong').filter({ hasText: /^Incapacitado$/ })).toBeVisible()
  await expect(focus).toHaveValue('')
  await expect(focus).toBeDisabled()
  await expect(page.locator('.play-speed summary')).toContainText('0 m por turno')

  await tracker.getByText('Progresso', { exact: true }).tap()
  const method = tracker.getByRole('combobox', { name: 'Método de progressão da mesa' })
  await method.selectOption('epic')
  await expect(tracker.getByText('XP para chegar ao nível 2 · 14')).toBeVisible()
  await tracker.getByRole('checkbox', { name: 'Concluíram uma missão?' }).check()
  await tracker.getByRole('checkbox', { name: 'Fizeram uma descoberta?' }).check()
  await tracker.getByRole('button', { name: 'Registrar XP da sessão · +2 XP' }).tap()
  await expect(tracker.getByRole('button', { name: 'Registrar XP da sessão', exact: true })).toBeDisabled()

  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.recursos).toMatchObject({ pv: { atual: 3, maximo: 4 }, mana: { atual: 1, maximo: 2 }, sorte: { atual: 3 }, fadiga: 1 })
  expect(exported.recursos.condicoes.map(({ id }: { id: string }) => id)).toEqual(['paralyzed', 'incapacitated', 'vulnerable'])
  expect(exported.movimento.efetivoPes).toBe(0)
  expect(exported.identidade.xp).toBe(2)

  await page.reload()
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  await expect(hp).toHaveText('3 / 4')
  await expect(mana).toHaveText('1 / 2')
  await expect(tracker.locator('summary').filter({ hasText: 'Progresso' })).toContainText('2 XP')
  await tracker.getByText('Pausa e Descanso', { exact: true }).tap()
  await tracker.getByRole('button', { name: 'Concluir Descanso' }).tap()
  await expect(hp).toHaveText('4 / 4')
  await expect(mana).toHaveText('2 / 2')
  await expect(luck).toHaveText('5')
  await expect(fatigue).toHaveText('1 / 5')
  await tracker.getByRole('button', { name: 'Concluir Descanso' }).tap()
  await expect(fatigue).toHaveText('0 / 5')
  for (const panel of await tracker.locator('.play-tracker-panel').all()) {
    if (await panel.getAttribute('open') === null) await panel.locator('summary').press('Enter')
  }
  for (const language of ['PT — Português', 'EN — English']) {
    await page.getByRole('button', { name: language, exact: true }).tap()
    const activeTracker = page.getByRole('region', { name: language.startsWith('PT') ? 'Acompanhar a sessão' : 'Track the session' })
    await expect(activeTracker.locator('.play-tracker-panel[open]')).toHaveCount(4)
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      expect(await activeTracker.locator('summary').evaluateAll((summaries) => summaries.every((summary) => {
        const bounds = summary.getBoundingClientRect()
        return bounds.left >= 0 && bounds.right <= window.innerWidth && bounds.height >= 44
      }))).toBe(true)
    }
  }
})

test('avança níveis em Jogar, mantém foco e exporta o histórico', async ({ page }) => {
  await page.addInitScript((fixture) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, choices: fixture }))
  }, { ...buyer, progress: { method: 'quick', xp: 10, milestones: 0 } })
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  const tracker = page.getByRole('region', { name: 'Acompanhar a sessão' })
  const summary = tracker.locator('summary').filter({ hasText: 'Progresso' })
  await summary.press('Enter')
  await tracker.getByRole('button', { name: 'Preparar nível 2' }).tap()
  const form = tracker.getByRole('region', { name: 'Nível 2' })
  await expect(form.getByRole('heading', { name: 'Nível 2' })).toBeFocused()
  await expect(form.getByText('Muralha', { exact: true })).toBeVisible()
  const confirm = tracker.getByRole('button', { name: 'Confirmar avanço' })
  await expect(confirm).toBeDisabled()
  await form.getByRole('combobox', { name: 'Atributo a aumentar' }).selectOption('might')
  await expect(form.getByText('4 → 10')).toBeVisible()
  await expect(summary).toContainText('10 XP')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await confirm.press('Enter')
  await expect(summary).toBeFocused()
  await expect(summary).toContainText('5 XP')
  await expect(tracker.locator('.metric-hp dd')).toHaveText('4 / 10')
  await tracker.getByRole('button', { name: 'Preparar nível 3' }).tap()
  await tracker.getByRole('combobox', { name: 'Talento', exact: true }).selectOption('pack-mule')
  await confirm.tap()
  await expect(page.locator('.character-edition')).toHaveText('Nível 3')
  await expect(summary).toContainText('0 XP')
  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.identidade).toMatchObject({ nivel: 3, xp: 0 })
  expect(exported.progressao.avancos).toEqual([
    { method: 'quick', choices: { stat: 'might' } },
    { method: 'quick', choices: { perk: { id: 'pack-mule' } } },
  ])
  await page.reload()
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await expect(page.locator('.character-edition')).toHaveText('Level 3')
  await expect(page.getByRole('region', { name: 'Track the session' }).locator('.metric-hp dd')).toHaveText('4 / 15')
})
