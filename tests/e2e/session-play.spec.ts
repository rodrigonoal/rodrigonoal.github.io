import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { advancedPlayClass } from '../fixtures/class-play'
import { downloadCharacter } from './export'

const layouts = [
  { width: 320, height: 800, touch: true },
  { width: 1024, height: 800, touch: false },
  { width: 1440, height: 900, touch: false },
]

const removedPortuguese = /^(Progresso|Editar recursos|Moedas|Condições e modificadores|Habilidades e usos|Formas, familiares e invocações|Regras da ancestralidade|Regras e progressão da classe|Trocas? de escolhas)/i
const removedEnglish = /^(Progress|Edit resources|Coins|Conditions and modifiers|Features and uses|Forms, familiars and summons|Ancestry rules|Class rules and advancement|Choice changes)/i

for (const { width, height, touch } of layouts) {
  test.describe(`Ficha de jogo a ${width} px`, () => {
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch })

    test('exibe a ficha de consulta sem os blocos removidos e conserva o avanço salvo', async ({ page }) => {
      const fixture = advancedPlayClass('druid', 4)
      await page.addInitScript((choices) => {
        const key = 'vagabond-character-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
      }, fixture)
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toHaveAttribute('aria-pressed', 'true')
      const sheet = page.locator('#ficha')
      await expect(sheet.locator('summary, h2, h3').filter({ hasText: removedPortuguese })).toHaveCount(0)
      await expect(sheet.getByRole('region', { name: /Trocas? de escolhas/i })).toHaveCount(0)
      await expect(sheet.getByRole('button', { name: /preparar nível|confirmar avanço|registrar troca|finalizar turno|rolar ataque/i })).toHaveCount(0)
      await expect(sheet.locator('.character-edition')).toHaveText('Nível 4')
      await expect(sheet.locator('.metric-hp dd')).toHaveText('4 / 24')
      await expect(sheet.locator('.metric-mana dd')).toHaveText('2 / 8')
      await expect(sheet.getByRole('heading', { name: 'Ataques', exact: true })).toBeVisible()
      await expect(sheet.getByRole('heading', { name: 'Perícias', exact: true })).toBeVisible()
      await expect(sheet.locator('#magia-jogo').getByText('Metamorfose', { exact: true })).toBeVisible()
      await expect(sheet.getByRole('heading', { name: 'Inventário', exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      const position = (id: string) => sheet.locator(`#${id}`).evaluate((node) => {
        const { top, bottom, left, right, height } = node.getBoundingClientRect()
        return { top: top + window.scrollY, bottom: bottom + window.scrollY, left, right, height }
      })
      const skillsList = sheet.locator('.play-skill-list')
      const stats = sheet.locator('#atributos-jogo')
      if (touch) {
        const positions = await Promise.all(['recursos-jogo', 'resistencias-jogo', 'combate', 'habilidades-jogo',
          'pericias-jogo', 'magia-jogo', 'atributos-jogo', 'inventario-jogo'].map(position))
        expect(positions.map(({ left }) => left)).toEqual(Array(8).fill(positions[0].left))
        expect(positions.map(({ top }) => top)).toEqual(positions.map(({ top }) => top).sort((a, b) => a - b))
        await expect(skillsList).toBeHidden()
        await sheet.getByText('Todas as perícias', { exact: true }).click()
        await expect(stats.locator('dl')).toBeHidden()
        await stats.locator('summary').click()
      } else {
        const wide = width >= 1440
        const board = sheet.locator('.play-board')
        await expect(board).toHaveAttribute('data-layout', wide ? 'wide' : 'compact')
        await expect(board.locator('.play-column')).toHaveCount(wide ? 3 : 2)
        await expect(skillsList).toBeVisible()
        await expect(sheet.getByText('Todas as perícias', { exact: true })).toHaveCount(0)
        const [resources, saves, attacks, skills, spells, inventory, traits] = await Promise.all(['recursos-jogo',
          'resistencias-jogo', 'combate', 'pericias-jogo', 'magia-jogo', 'inventario-jogo', 'habilidades-jogo'].map(position))
        expect(resources.top).toBe(saves.top)
        expect(attacks.left).toBe(resources.left)
        expect(skills.left).toBe(saves.left)
        expect((await position('atributos-jogo')).left).toBe(saves.left)
        expect(resources.right).toBeLessThan(saves.left)
        expect(inventory.left).toBe(attacks.left)
        expect(inventory.top).toBeGreaterThan(attacks.bottom)
        await expect(board.locator('.play-column > #combate + #inventario-jogo:last-child')).toBeVisible()
        expect(spells.left).toBe(traits.left)
        if (wide) expect(spells.left).toBeGreaterThan(saves.right)
        else expect(spells.left).toBe(saves.left)
        await sheet.locator('#equipamento-jogo > summary').click()
        const expandedInventory = await position('inventario-jogo')
        expect(expandedInventory.height).toBeGreaterThan(inventory.height)
        expect(await position('habilidades-jogo')).toEqual(traits)
        expect(await position('pericias-jogo')).toEqual(skills)
        expect(await position('combate')).toEqual(attacks)
        await skillsList.locator('summary').first().click()
        expect(await position('inventario-jogo')).toEqual(expandedInventory)
        await expect(sheet.locator('#inventario-jogo .inventory-overview-load')).toContainText('espaços')
      }
      await expect(skillsList.getByRole('listitem')).toHaveCount(14)
      await expect(sheet.locator('.character-monogram')).toHaveCount(0)
      await expect(stats.locator('dl')).toBeVisible()
      await expect(stats.getByText('Carisma', { exact: true })).toBeVisible()
      await expect(skillsList.getByText('CAR', { exact: true }).first()).toBeVisible()
      await expect(sheet.getByText('Alpha 4', { exact: false })).toHaveCount(0)
      await expect(sheet.locator('a').filter({ hasText: /^(Recursos|Resistências|Ataques|Feitiços|Perícias)$/ })).toHaveCount(0)

      await page.getByRole('button', { name: 'EN — English' }).click()
      await expect(sheet.locator('summary, h2, h3').filter({ hasText: removedEnglish })).toHaveCount(0)
      await expect(sheet.getByRole('region', { name: 'Choice changes', exact: true })).toHaveCount(0)
      await expect(sheet.getByRole('button', { name: /prepare level|confirm advancement|record exchange|end turn|roll attack/i })).toHaveCount(0)
      await expect(sheet.locator('.character-edition')).toHaveText('Level 4')
      await expect(sheet.getByRole('heading', { name: 'Inventory', exact: true })).toBeVisible()
      const download = await downloadCharacter(page)
      const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
      expect(exported.identidade).toMatchObject({ nivel: 4, xp: fixture.progress?.xp })
      expect(exported.progressao.avancos).toEqual(fixture.progress?.advances)

      await page.reload()
      await expect(sheet.locator('.character-edition')).toHaveText('Nível 4')
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
      expect(saved.progress).toEqual(fixture.progress)
      expect(saved.tracking).toEqual(fixture.tracking)
    })

    test('seleciona vários estados, conserva a ficha e remove cada estado separadamente', async ({ page }) => {
      await page.addInitScript((choices) => {
        const key = 'vagabond-character-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
      }, advancedPlayClass('druid', 4))
      await page.goto('/')

      const states = page.getByRole('region', { name: 'Estados', exact: true })
      const open = states.getByRole('button', { name: 'Adicionar estados' })
      await expect(states.getByText('Nenhum estado ativo.')).toBeVisible()
      const resources = (await page.locator('#recursos-jogo').boundingBox())!
      const panel = (await states.boundingBox())!
      expect(panel.x).toBe(resources.x)
      expect(panel.width).toBe(resources.width)
      expect(panel.y - resources.y - resources.height).toBeLessThan(12)

      await open.click()
      const dialog = page.getByRole('dialog', { name: 'Adicionar Estados' })
      const burning = dialog.getByRole('checkbox', { name: 'Em Chamas', exact: true })
      const prone = dialog.getByRole('checkbox', { name: 'Caído', exact: true })
      const confirm = dialog.getByRole('button', { name: 'Adicionar', exact: true })
      await expect(confirm).toBeDisabled()
      await expect(dialog.getByRole('checkbox', { name: 'Fadiga' })).toHaveCount(0)
      await burning.check()
      await page.keyboard.press('Escape')
      await expect(open).toBeFocused()
      await expect(states.getByRole('listitem')).toHaveCount(0)

      await open.click()
      await expect(burning).not.toBeChecked()
      await burning.check()
      await prone.check()
      await confirm.click()
      await expect(open).toBeFocused()
      await expect(states.getByRole('listitem')).toHaveText(['Em Chamas', 'Caído'])
      await open.click()
      await expect(burning).toHaveCount(0)
      await expect(prone).toHaveCount(0)
      await dialog.getByRole('button', { name: 'Fechar' }).click()

      await page.reload()
      await expect(states.getByRole('listitem')).toHaveCount(2)
      await states.getByRole('button', { name: 'Remover Caído' }).click()
      await expect(states.getByRole('listitem')).toHaveText(['Em Chamas'])
      await expect(open).toBeFocused()
      await page.getByRole('button', { name: 'EN — English' }).click()
      const englishStates = page.getByRole('region', { name: 'Conditions', exact: true })
      await expect(englishStates.getByRole('listitem')).toHaveText(['Burning'])
      await englishStates.getByRole('button', { name: 'Remove Burning' }).click()
      await expect(englishStates.getByText('No active conditions.')).toBeVisible()
      await page.reload()
      await expect(states.getByText('Nenhum estado ativo.')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  })
}

test('ajusta os cinco recursos sem ultrapassar os limites e conserva os valores após recarregar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const hero = advancedPlayClass('druid', 4)
  await page.addInitScript((draft) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices: draft }))
  }, { ...hero, tracking: { ...hero.tracking, hpMaxOffset: -1, fatigue: 4, luck: 6, counters: { study: 2, deadeye: 1 } } })
  await page.goto('/')

  const resources = page.getByRole('region', { name: 'Recursos', exact: true })
  const dialog = page.getByRole('dialog')
  const open = async (label: string, title = label) => {
    const trigger = resources.getByRole('button', { name: `Ajustar ${label}`, exact: true })
    await trigger.click()
    await expect(dialog).toHaveAccessibleName(title)
    return trigger
  }
  const amount = dialog.getByRole('spinbutton', { name: 'Valor' })
  const decrease = dialog.getByRole('button', { name: 'Diminuir · Valor' })
  const increase = dialog.getByRole('button', { name: 'Aumentar · Valor' })
  const save = dialog.getByRole('button', { name: 'Salvar' })

  const hp = await open('Pontos de Vida', 'Pontos De Vida')
  await increase.click()
  await expect(amount).toHaveValue('5')
  await increase.click()
  await expect(amount).toHaveValue('6')
  await decrease.click()
  await expect(amount).toHaveValue('5')
  await amount.fill('6')
  await decrease.click()
  await expect(amount).toHaveValue('5')
  await expect(save).toBeDisabled()
  await amount.fill('24')
  await expect(save).toBeDisabled()
  await amount.fill('23')
  await expect(increase).toBeDisabled()
  await save.click()
  await expect(hp).toBeFocused()
  await expect(resources.locator('.metric-hp dd')).toHaveText('23 / 23')
  await open('Pontos de Vida', 'Pontos De Vida')
  await amount.fill('22')
  await page.keyboard.press('Escape')
  await expect(resources.locator('.metric-hp dd')).toHaveText('23 / 23')

  await open('Mana')
  await decrease.click()
  await page.keyboard.press('Escape')
  await open('Fadiga')
  await increase.click()
  await expect(increase).toBeDisabled()
  await expect(dialog.locator('.quantity-stepper')).toBeFocused()
  await page.keyboard.press('Escape')
  await open('Sorte')
  await expect(increase).toBeDisabled()
  await decrease.click()
  await page.keyboard.press('Escape')
  await expect(resources.locator('.metric-luck dd')).toHaveText('5 / 4')
  await open('Dados de Estudo', 'Dados De Estudo')
  await amount.fill('0')
  await expect(decrease).toBeDisabled()
  await increase.click()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Abrir calculadora de magia' }).click()
  await expect(page.getByRole('dialog', { name: 'Calculadora De Magia' })).toContainText('1 / 8')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(resources.locator('.metric-hp dd')).toHaveText('23 / 23')
  await expect(resources.locator('.metric-mana dd')).toHaveText('1 / 8')
  await expect(resources.locator('.metric-fatigue dd')).toHaveText('5 / 5')
  await expect(resources.locator('.metric-luck dd')).toHaveText('5 / 4')
  await expect(resources.locator('.metric-study dd')).toHaveText('1')
  const tracking = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  expect(tracking).toMatchObject({ hp: 23, hpMaxOffset: -1, mana: 1, fatigue: 5, luck: 5, counters: { study: 1, deadeye: 1 } })
})
