import { expect, test } from '@playwright/test'
import type { PresentationMessage } from '../../src/domain/gm-presentation'
import { gmBackup, gmStorageKey, placeParticipant } from '../../src/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

declare global {
  interface Window { receivedGmPresentation?: PresentationMessage[]; gmPresentationProbe?: BroadcastChannel }
}

test('exibe o mapa em outra janela, separa os dados e recupera a apresentação após recarga', async ({ context, page }) => {
  const { table, hero, encounter: tomb, session, creature } = presentationFixture()
  hero.color = 'indigo'
  hero.symbol = 'leaf'
  tomb.enemies.push({ ...creature, id: 3, name: 'Patrulheiro interno' })
  session.encounters[0] = placeParticipant(tomb, { type: 'creature', id: 3 }, 7, 3)
  await context.addInitScript(({ stored, key }) => {
    if (location.hash === '#gm' && !localStorage.getItem(key)) localStorage.setItem(key, stored)
  }, { stored: gmBackup(table, false), key: gmStorageKey })
  await page.goto('/#gm')
  const open = page.getByRole('button', { name: 'Exibir aos jogadores', exact: true })
  const opened = context.waitForEvent('page')
  await open.click()
  const display = await opened
  await expect(display.getByRole('heading', { name: 'Mesa para jogadores' })).toBeVisible()
  const heroMarker = display.getByRole('img', { name: 'Vera', exact: true })
  await expect(heroMarker.locator('.gm-public-marker-icon')).toHaveCSS('background-color', 'rgb(73, 59, 145)')
  await expect(heroMarker.locator('svg.lucide-leaf')).toBeVisible()
  await expect(display.getByRole('img', { name: 'Homem de sobretudo · Em Chamas', exact: true })).toBeVisible()
  await expect(display.getByRole('img', { name: 'Marcador 5', exact: true })).toBeVisible()
  await expect(display.getByRole('img', { name: 'Marcador 3', exact: true })).toHaveCount(0)
  const publicPatrol = display.getByRole('img', { name: 'Marcador 6', exact: true })
  const patrol = page.locator('.gm-marker[data-token="6"]')
  await expect(publicPatrol).toBeVisible()
  await patrol.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Ocultar dos jogadores' }).click()
  await expect(publicPatrol).toHaveCount(0)
  await patrol.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Mostrar aos jogadores' }).click()
  await expect(publicPatrol).toBeVisible()
  await patrol.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Duplicar marcador' }).click()
  await expect(display.getByRole('img', { name: 'Marcador 7', exact: true })).toBeVisible()
  const aura = display.locator('.gm-public-shape-aura')
  await expect(aura).toHaveCSS('border-top-style', 'dashed')
  expect(await aura.evaluate((element) =>
    element.getBoundingClientRect().width / (element.parentElement!.getBoundingClientRect().width / 12))).toBeCloseTo(6)
  await expect(display.locator('.gm-public-underlay')).toHaveCount(0)
  const settings = page.locator('summary[aria-label="Apresentação"]')
  expect((await settings.boundingBox())!.height).toBeCloseTo((await open.boundingBox())!.height)
  await settings.click()
  const boxes = await page.locator('.gm-presentation-settings-body input').evaluateAll((inputs) =>
    inputs.map((input) => { const { left, width } = input.getBoundingClientRect(); return { left, width } }))
  expect(boxes.length).toBeGreaterThan(1)
  for (const { left, width } of boxes) {
    expect(left).toBeCloseTo(boxes[0].left)
    expect(width).toBeLessThan(24)
  }
  await page.getByRole('checkbox', { name: 'Imagem de fundo', exact: true }).check()
  await settings.click()
  await expect(display.locator('.gm-public-underlay')).toBeVisible()
  await expect(display.getByRole('progressbar', { name: 'Portão' })).toBeVisible()
  await expect(display.getByRole('button', { name: 'Importar mesa' })).toHaveCount(0)
  await expect(display.locator('#gm')).toHaveCount(0)
  const channelName = `vagabond-gm-presentation/v1/${new URL(display.url()).hash.split('/').at(-1)}`
  await page.evaluate((name) => {
    const channel = new BroadcastChannel(name)
    window.gmPresentationProbe = channel
    window.receivedGmPresentation = []
    channel.onmessage = ({ data }) => window.receivedGmPresentation?.push(data)
    channel.postMessage({ type: 'request', revision: -1 })
  }, channelName)
  const getMessages = () => page.evaluate(() => JSON.stringify(window.receivedGmPresentation ?? []))
  await expect.poll(getMessages).toContain('Homem de sobretudo')
  for (const secret of ['Vampiro ancestral', 'Emboscador secreto', 'Patrulheiro interno', 'Dreno arcano', 'Túmulo secreto', 'A área esconde uma armadilha', 'Escolha secreta da protagonista',
    'Surge uma criatura secreta', 'Alarme secreto', 'Armadilha oculta', '"notes"', '"enemyId"', '"morale"']) {
    expect(await getMessages()).not.toContain(secret)
    await expect(display.locator('body')).not.toContainText(secret)
  }

  await display.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await expect(display.locator('output[aria-label="Zoom"]')).toHaveText('125%')
  await page.getByText('Apresentação', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Nomes públicos' }).uncheck()
  await expect(display.getByRole('img', { name: 'Marcador 1', exact: true })).toBeVisible()
  await expect(display.locator('body')).not.toContainText('Homem de sobretudo')
  await expect.poll(() => page.evaluate(() => window.receivedGmPresentation?.some((frame) =>
    frame.type === 'scene' && frame.baseRevision !== undefined && frame.scene.background === undefined))).toBe(true)
  await expect(display.locator('.gm-public-underlay')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Nomes públicos' }).check()
  await page.getByText('Apresentação', { exact: true }).click()
  const encounter = page.getByRole('combobox', { name: 'Encontro', exact: true })
  await encounter.selectOption('2')
  await expect(display.getByRole('img', { name: 'Vera no pátio', exact: true })).toBeVisible()
  await expect(display.getByRole('img', { name: /^Homem de sobretudo/ })).toHaveCount(0)
  await expect(display.locator('output[aria-label="Zoom"]')).toHaveText('125%')
  await page.evaluate(() => {
    const frames = window.receivedGmPresentation?.filter((frame) => frame.type === 'scene')
    if (!frames?.length || frames.length < 2) throw new Error('Public scene revisions missing')
    window.gmPresentationProbe?.postMessage(frames[0])
  })
  await expect(display.getByRole('img', { name: 'Vera no pátio', exact: true })).toBeVisible()
  await display.reload()
  await expect(display.getByRole('img', { name: 'Vera no pátio', exact: true })).toBeVisible()
  await display.close()
  const reopened = context.waitForEvent('page')
  await open.click()
  const restored = await reopened
  await expect(restored.getByRole('img', { name: 'Vera no pátio', exact: true })).toBeVisible()
  await expect(encounter).toHaveValue('2')
  await encounter.selectOption('1')
  await expect(restored.locator('.gm-public-underlay')).toBeVisible()
  await restored.reload()
  await expect(restored.locator('.gm-public-underlay')).toBeVisible()
  await settings.click()
  const follow = page.getByRole('checkbox', { name: 'Acompanhar a câmera do mestre' })
  await follow.check()
  await settings.click()
  await expect(restored.locator('.gm-public-viewport')).toHaveAttribute('data-follow', 'true')
  const publicWidth = async () => (await restored.locator('.gm-public-map').boundingBox())?.width ?? 0
  const beforeZoom = await publicWidth()
  await page.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await expect.poll(publicWidth).toBeGreaterThan(beforeZoom)
  await settings.click()
  await follow.uncheck()
  await settings.click()
  await page.setViewportSize({ width: 414, height: 800 })
  await expect(open).toHaveAccessibleName('Exibir aos jogadores')
  await expect(open.locator('.gm-presentation-short-label')).toBeVisible()
  await expect(settings.locator('.gm-presentation-label')).toBeHidden()
  await settings.click()
  await expect(page.getByRole('checkbox', { name: 'Grade', exact: true })).toBeVisible()
})
