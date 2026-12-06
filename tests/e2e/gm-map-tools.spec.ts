import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { gmBackup, gmStorageKey } from '../../src/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

const grid = (page: Page) => page.locator('.gm-grid')
const viewport = (page: Page) => page.getByRole('region', { name: 'Grade de combate' })
const marker = (page: Page, name: string) => grid(page).getByRole('button', { name: new RegExp(`^${name} ·`) })
const tool = (page: Page, name: string) => page.getByRole('group', { name: 'Ferramentas do mapa' })
  .getByRole('button', { name, exact: true })
const center = async (target: Locator, x: number, y: number) => {
  const bounds = (await target.boundingBox())!
  const size = bounds.width / 12
  return { x: bounds.x + size * (x + .5), y: bounds.y + size * (y + .5) }
}
const clickCell = async (page: Page, x: number, y: number) => {
  const point = await center(grid(page), x, y)
  await page.mouse.click(point.x, point.y)
}
const dragBetween = async (page: Page, start: { x: number; y: number }, end: { x: number; y: number }, release = true) => {
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 6 })
  if (release) await page.mouse.up()
}
const addMarker = async (page: Page, name: string, width = 1) => {
  await tool(page, 'Marcador').click()
  const form = page.getByRole('dialog', { name: /Novo Marcador/i })
  await form.getByLabel('Nome', { exact: true }).fill(name)
  if (width > 1) {
    await form.getByLabel('Símbolo').selectOption('wall')
    await form.getByLabel('Largura em células').fill(String(width))
  }
  await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(marker(page, name)).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#gm')
  await expect(viewport(page)).toBeVisible()
})

test('preserva a âncora de peças largas e move grupos por teclado e mouse', async ({ page }) => {
  await addMarker(page, 'Muralha', 3)
  const wall = marker(page, 'Muralha')
  const held = await center(grid(page), 2, 0)
  await dragBetween(page, held, { x: held.x + 8, y: held.y + 1 })
  await expect(wall).toHaveAttribute('data-x', '0')

  await dragBetween(page, await center(grid(page), 0, 0), await center(grid(page), 11, 0), false)
  await expect(wall).toHaveCSS('left', '0px')
  await page.mouse.up()
  await expect(wall).toHaveAttribute('data-x', '0')

  await addMarker(page, 'Altar')
  const altar = marker(page, 'Altar')
  await altar.press('ArrowDown')
  await wall.click({ modifiers: ['Shift'] })
  await expect(viewport(page).locator('[aria-pressed=true]')).toHaveCount(2)
  await expect(page.getByText('2 marcadores selecionados')).toBeVisible()
  await dragBetween(page, await center(grid(page), 2, 0), await center(grid(page), 3, 0))
  await expect(wall).toHaveAttribute('data-x', '1')
  await expect(altar).toHaveAttribute('data-x', '4')
  await expect(altar).toHaveAttribute('data-y', '1')
  await wall.press('ArrowDown')
  await expect(wall).toHaveAttribute('data-y', '1')
  await expect(altar).toHaveAttribute('data-y', '2')
  await wall.press('Escape')
  await expect(viewport(page).locator('[aria-pressed=true]')).toHaveCount(0)
  await page.keyboard.down('Shift')
  await dragBetween(page, await center(grid(page), 0, 0), await center(grid(page), 5, 3))
  await page.keyboard.up('Shift')
  await expect(viewport(page).locator('[aria-pressed=true]')).toHaveCount(2)
})

test('mantém a célula sob a roda e usa as setas para navegar sem mover peças', async ({ page }) => {
  const hold = await center(grid(page), 4, 4)
  await page.mouse.move(hold.x, hold.y)
  await page.mouse.wheel(0, -250)
  await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('115%')
  await expect.poll(async () => Math.abs((await center(grid(page), 4, 4)).x - hold.x)).toBeLessThan(2)
  await expect.poll(async () => Math.abs((await center(grid(page), 4, 4)).y - hold.y)).toBeLessThan(2)
  await tool(page, 'Deslocar vista').click()
  const top = await viewport(page).evaluate((target) => target.scrollTop)
  await viewport(page).press('ArrowDown')
  await expect.poll(() => viewport(page).evaluate((target) => target.scrollTop)).toBeGreaterThan(top)
  await page.getByRole('button', { name: 'Ajustar e centralizar mapa' }).click()
  await tool(page, 'Régua').click()
  await clickCell(page, 2, 2)
  await clickCell(page, 4, 4)
  await expect(page.getByLabel('Distância medida')).toHaveText('4 m · 2 quadrados')
})

test('mantém o quadro do mapa ao reduzir o zoom e integra a coluna direita à rolagem da página', async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 752 })
  await page.evaluate(({ key, stored }) => localStorage.setItem(key, stored),
    { key: gmStorageKey, stored: gmBackup(presentationFixture().table, false) })
  await page.reload()
  const hero = marker(page, 'Vera')
  await hero.click()
  await expect(page.locator('.gm-desk-sidebar .gm-inspector-body')).toBeVisible()
  await expect(page.locator('.gm-desk-sidebar')).toHaveCSS('overflow-y', 'visible')
  await expect(page.locator('.gm-desk-sidebar .gm-inspector-body')).toHaveCSS('overflow-y', 'visible')

  const zoom = page.getByLabel('Zoom', { exact: true })
  const decrease = page.getByRole('button', { name: 'Diminuir zoom' })
  const increase = page.getByRole('button', { name: 'Aumentar zoom' })
  const frame = (await viewport(page).boundingBox())!
  await expect(zoom).toHaveText('100%')
  for (const level of ['75%', '50%', '25%', '20%']) {
    await decrease.click()
    await expect(zoom).toHaveText(level)
  }
  const reducedFrame = await viewport(page).boundingBox()
  expect(reducedFrame).toMatchObject({ width: frame.width, height: frame.height })
  for (const level of ['25%', '50%', '75%', '100%']) {
    await increase.click()
    await expect(zoom).toHaveText(level)
  }
  await page.getByRole('button', { name: 'Ajustar e centralizar mapa' }).click()
  await expect(zoom).not.toHaveText('100%')
  await expect.poll(() => viewport(page).evaluate((target) => {
    const map = target.firstElementChild!.getBoundingClientRect()
    const frame = target.getBoundingClientRect()
    return Math.max(map.right - frame.right, map.bottom - frame.bottom, frame.left - map.left, frame.top - map.top)
  })).toBeLessThan(1)
  await expect(hero).toHaveAttribute('data-x', '1')
  await expect(hero).toHaveAttribute('data-y', '1')

  await page.setViewportSize({ width: 1024, height: 752 })
  const narrowMap = (await viewport(page).boundingBox())!
  const sidebar = (await page.getByRole('region', { name: 'Relógios' }).boundingBox())!
  expect(sidebar.y).toBeGreaterThan(narrowMap.y + narrowMap.height)
})

test('desenha os raios e acrescenta um quadrado por cubo de amplificação', async ({ page }) => {
  const map = grid(page)
  const cellsWide = (selector: string) => map.locator(selector).evaluate((element) =>
    element.getBoundingClientRect().width / (element.parentElement!.getBoundingClientRect().width / 12))

  await tool(page, 'Aura').click()
  await clickCell(page, 4, 3)
  const aura = map.locator('.gm-shape-aura')
  await expect(aura).toHaveCSS('border-top-style', 'dashed')
  expect(await cellsWide('.gm-shape-aura')).toBeCloseTo(4)
  await page.getByLabel('Aumentos de raio · +2 m').fill('1')
  expect(await cellsWide('.gm-shape-aura')).toBeCloseTo(6)

  await tool(page, 'Esfera').click()
  await clickCell(page, 6, 3)
  await expect(map.locator('.gm-shape-sphere')).toHaveCSS('border-top-style', 'solid')
  expect(await cellsWide('.gm-shape-sphere')).toBeCloseTo(2)
  await page.getByLabel('Aumentos de raio · +2 m').fill('1')
  expect(await cellsWide('.gm-shape-sphere')).toBeCloseTo(4)

  await tool(page, 'Cubo').click()
  await page.getByLabel('Cubos adicionais').fill('2')
  await clickCell(page, 5, 3)
  await expect(map.locator('.gm-shape-cube .gm-map-area-cube')).toHaveCount(3)
  await page.getByRole('button', { name: 'Manter no mapa' }).click()
  await page.getByRole('button', { name: 'Salvar sobreposição' }).click()
  await page.reload()
  await expect(map.locator('.gm-saved-shape .gm-map-area-cube')).toHaveCount(3)
})

test('salva, move e duplica a direção de uma sobreposição e consulta a nota privada de um ponto', async ({ page }) => {
  await tool(page, 'Cone').click()
  await clickCell(page, 1, 1)
  await clickCell(page, 1, 1)
  await expect(page.getByText('Escolha outra célula para indicar a direção.')).toBeVisible()
  await expect(grid(page).locator('.gm-shape-cone')).toHaveCount(0)
  await clickCell(page, 3, 1)
  await page.getByRole('button', { name: 'Manter no mapa' }).click()
  const form = page.getByRole('dialog', { name: /Sobreposição no mapa/i })
  await form.getByLabel('Nome', { exact: true }).fill('Chama contínua')
  await form.getByLabel('Nota privada', { exact: true }).fill('Dura até o fim da cena.')
  await form.getByRole('button', { name: 'Salvar sobreposição' }).click()
  await expect(grid(page).locator('.gm-saved-shape')).toHaveCount(1)
  await page.getByText('Sobreposições · 1', { exact: true }).click()
  const area = page.getByRole('listitem').filter({ hasText: 'Chama contínua' })
  await expect(area).toContainText('Dura até o fim da cena.')
  await area.getByRole('button', { name: 'Mover', exact: true }).click()
  await clickCell(page, 4, 3)
  await area.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(form.getByLabel('Coluna de direção')).toHaveValue('7')
  await expect(form.getByLabel('Linha de direção')).toHaveValue('4')
  await form.getByRole('button', { name: 'Cancelar' }).click()
  await area.getByRole('button', { name: 'Duplicar', exact: true }).click()
  await expect(grid(page).locator('.gm-saved-shape')).toHaveCount(2)
  await page.getByRole('listitem').filter({ hasText: 'Chama contínua · Cópia' }).getByRole('button', { name: 'Remover' }).click()
  await expect(grid(page).locator('.gm-saved-shape')).toHaveCount(1)

  await addMarker(page, 'Altar oculto')
  const altar = marker(page, 'Altar oculto')
  await altar.press('Shift+F10')
  await page.getByRole('menuitem', { name: 'Editar marcador' }).click()
  const markerForm = page.getByRole('dialog', { name: /Editar Marcador/i })
  await markerForm.getByLabel('Nota privada do mapa').fill('Chave sob a base.')
  await markerForm.getByText('Apresentação aos jogadores', { exact: true }).click()
  await markerForm.getByLabel('Nome público').fill('Altar')
  await markerForm.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Chave sob a base.', { exact: true })).toBeVisible()
  await altar.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Mostrar aos jogadores' }).click()
  await page.reload()
  await expect(grid(page).locator('.gm-saved-shape')).toHaveCount(1)
  await altar.click()
  await expect(page.getByText('Chave sob a base.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ações do marcador', exact: true }).click()
  await expect(page.getByRole('menuitem', { name: 'Ocultar dos jogadores' })).toBeVisible()
})

test('distingue inimigos vermelhos de protagonistas da mesma cor', async ({ page }) => {
  const { table, hero, encounter } = presentationFixture()
  hero.color = 'red'
  encounter.enemies[1].color = 'purple'
  encounter.enemies[0].hp = 0
  await page.evaluate(({ key, stored }) => localStorage.setItem(key, stored),
    { key: gmStorageKey, stored: gmBackup(table, false) })
  await page.reload()
  const protagonist = marker(page, 'Vera')
  const enemy = marker(page, 'Vampiro ancestral')
  const customEnemy = marker(page, 'Emboscador secreto')
  await expect(protagonist).toHaveCSS('background-color', 'rgb(137, 59, 53)')
  await expect(enemy).toHaveCSS('background-color', 'rgb(43, 32, 44)')
  await expect(enemy).toHaveCSS('border-top-style', 'dashed')
  await expect(customEnemy).toHaveCSS('background-color', 'rgb(105, 81, 120)')
})

test('desfaz a aparência e a nota do protagonista em uma ação', async ({ page }) => {
  await page.evaluate(({ key, stored }) => localStorage.setItem(key, stored),
    { key: gmStorageKey, stored: gmBackup(presentationFixture().table, false) })
  await page.reload()
  const hero = marker(page, 'Vera')
  await expect(hero).toHaveAttribute('data-color', 'green')
  await hero.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Editar marcador' }).click()
  const form = page.getByRole('dialog', { name: /Editar Marcador/i })
  await form.getByRole('combobox', { name: 'Cor', exact: true }).selectOption('purple')
  await form.getByLabel('Nota privada do mapa').fill('Ponto de encontro.')
  await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(hero).toHaveAttribute('data-color', 'purple')
  await expect(page.getByText('Ponto de encontro.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
  await expect(hero).toHaveAttribute('data-color', 'green')
  await expect(page.getByText('Ponto de encontro.', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Refazer', exact: true }).click()
  await expect(hero).toHaveAttribute('data-color', 'purple')
  await expect(page.getByText('Ponto de encontro.', { exact: true })).toBeVisible()
})

test.describe('mapa por toque', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('usa pinça em Deslocar sem alterar as coordenadas do marcador', async ({ page, context }) => {
    await page.setViewportSize({ width: 430, height: 900 })
    await addMarker(page, 'Entrada')
    await tool(page, 'Deslocar vista').click()
    await viewport(page).scrollIntoViewIfNeeded()
    const bounds = (await viewport(page).boundingBox())!
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    const points = (offset: number) => [{ x: x - offset, y, id: 1 }, { x: x + offset, y, id: 2 }]
    const client = await context.newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(35) })
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(60) })
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('171%')
    await expect(marker(page, 'Entrada')).toHaveAttribute('data-x', '0')
    await expect(marker(page, 'Entrada')).toHaveAttribute('data-y', '0')
  })
})
