import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { buyer } from '../fixtures/purchases'
import { downloadCharacter } from './export'

test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })

test('conserva os feitiços e as trocas de escolhas já salvas no rascunho', async ({ page }) => {
  const tracking = { hp: 3, mana: 1, luck: 3, fatigue: 2, concentration: ['ward'], counters: { study: 2 } }
  const location = { kind: 'spell', slot: 'class-2' }
  const revisions = [
    { method: 'study', before: 'ward', after: 'freeze', heroClass: 'wizard', level: 1, location },
    { method: 'recall', before: 'freeze', after: 'enchant', heroClass: 'wizard', level: 1, location },
  ]
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...buyer,
    heroClass: 'wizard',
    trainings: { 0: 'brawl', 1: 'detect' },
    perks: { initial: { id: 'esoteric-recall' } },
    spells: { 'class-1': 'burn', 'class-2': 'enchant', 'class-3': 'sleep', 'class-4': 'light' },
    tracking,
    progress: { xp: 0, milestones: 0, revisions },
  })
  await page.goto('/')
  const spells = page.locator('#magia-jogo')
  await expect(spells.getByText('Encantar', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: /Trocas? de escolhas/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'EN — English' }).tap()
  await expect(spells.getByText('Enchant', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Choice changes', exact: true })).toHaveCount(0)
  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.progressao.revisoesDeHabilidade).toEqual(revisions)

  await page.reload()
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  expect(persisted.tracking).toEqual(tracking)
  expect(persisted.spells['class-2']).toBe('enchant')
  expect(persisted.progress.revisions).toEqual(revisions)
})
