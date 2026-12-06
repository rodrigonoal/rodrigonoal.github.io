import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { Decisions } from '../../src/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'
import { buyer } from '../fixtures/purchases'

const draftKey = 'vagabond-character-draft'

async function openSheet(page: Page, choices: Decisions) {
  await page.addInitScript(({ key, choices }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { key: draftKey, choices })
  await page.goto('/')
}

const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).choices as Decisions, draftKey)
const levelButton = (page: Page, level: number) => page.getByRole('button', { name: `Nível ${level}`, exact: true })

test('cria no nível 10, aprende Instinto Natural e salva a redução de nível sem gastar XP', async ({ page }) => {
  const start = advancedPlayClass('vanguard', 1)
  await openSheet(page, { ...start, tracking: undefined })
  const target = page.getByRole('combobox', { name: 'Nível do personagem' })
  const play = page.getByRole('button', { name: 'Jogar', exact: true })
  const choices = page.locator('#progressao .creation-levels > details > summary')
  await target.selectOption('10')
  await expect(play).toBeDisabled()
  const attributes = ['might', 'might', 'might', 'dexterity', 'presence']
  for (let level = 2; level <= 10; level++) {
    await choices.filter({ hasText: new RegExp(`^Nível ${level}(?:[^0-9]|$)`) }).click()
    if (level % 2 === 0) await page.locator(`#level-${level}-stat`).selectOption(attributes[level / 2 - 1])
    else await page.locator(`#level-${level}-perk`).selectOption(level === 3 ? 'natural-instinct' : 'pack-mule')
  }
  await expect(play).toBeEnabled()
  await play.click()
  await expect(page.locator('.character-edition')).toHaveText('Nível 10')
  const perk = page.locator('#habilidades-jogo details').filter({ hasText: 'Instinto Natural' })
  await expect(perk.getByRole('img', { name: 'Homebrew' })).toBeVisible()
  await perk.locator('summary').click()
  await expect(perk).toContainText('gastar 1 Sorte para usar Sobrevivência')
  const levelTen = await saved(page)
  expect(levelTen.progress?.advances).toHaveLength(9)
  expect(levelTen.progress?.xp).toBe(15)

  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await target.selectOption('2')
  expect(await saved(page)).toEqual(levelTen)
  await play.click()
  const confirmation = page.getByRole('dialog', { name: 'Salvar Alterações?' })
  await confirmation.getByRole('button', { name: 'Salvar e jogar' }).click()
  await expect(levelButton(page, 2)).toBeVisible()
  await expect(page.locator('#play-hp-value')).toHaveText('10 / 10')
  expect((await saved(page)).progress).toMatchObject({ xp: 15, advances: [{ method: 'manual', choices: { stat: 'might' } }] })
  await page.reload()
  await expect(levelButton(page, 2)).toBeVisible()
})

test('confirma ao voltar a jogar, permite continuar editando e descarta sem tocar na ficha salva', async ({ page }) => {
  const start = { ...advancedPlayClass('vanguard', 3), name: 'Antes' }
  await openSheet(page, start)
  const create = page.getByRole('button', { name: 'Editar', exact: true })
  const play = page.getByRole('button', { name: 'Jogar', exact: true })
  const confirmation = page.getByRole('dialog', { name: 'Salvar Alterações?' })
  await create.click()
  await play.click()
  await expect(confirmation).toBeHidden()
  await create.click()
  await page.getByLabel('Nome do personagem').fill('Depois')
  await page.getByRole('combobox', { name: 'Nível do personagem' }).selectOption('4')
  await play.click()
  await expect(confirmation.getByRole('button', { name: 'Salvar e jogar' })).toBeDisabled()
  await confirmation.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(page.getByLabel('Nome do personagem')).toHaveValue('Depois')
  expect((await saved(page)).name).toBe('Antes')
  await play.click()
  await confirmation.getByRole('button', { name: 'Descartar alterações' }).click()
  await expect(page.getByRole('heading', { name: 'Antes', exact: true })).toBeVisible()
  await expect(levelButton(page, 3)).toBeVisible()
  expect(await saved(page)).toEqual(start)
})

test('ordena habilidades de classe, talentos gerais e traços de ancestralidade no idioma da ficha', async ({ page }) => {
  const bard = advancedPlayClass('bard', 2)
  await openSheet(page, {
    ...bard,
    ancestry: 'halfling',
    gender: 'feminine',
    trainings: { ...bard.trainings, 0: 'medicine' },
    perks: { initial: { id: 'mithridatism' }, 'class-bard': { id: 'skirmisher' } },
    progress: {
      ...bard.progress!,
      advances: [...bard.progress!.advances!, { method: 'manual', choices: { perk: { id: 'extrovert' } } }],
    },
  })

  const rows = page.locator('#habilidades-jogo summary')
  const names = rows.locator('strong')
  await expect(names).toHaveText([
    'Mobilidade Tática', 'Versatilidade', 'Virtuoso', 'Afinação Perfeita',
    'Extrovertido', 'Resistência A Venenos',
    'Ágil', 'Destemido', 'Mobilidade Tática', 'Sortudo',
  ])
  const skirmishers = rows.filter({ hasText: 'Mobilidade Tática' }).locator('small')
  await expect(skirmishers).toHaveText(['Barda · Nv. 1', 'Talento concedido · Hobbit'])

  await levelButton(page, 3).click()
  const advance = page.getByRole('dialog', { name: 'Avançar Para O Nível 4' })
  const stat = advance.getByRole('combobox', { name: 'Atributo a aumentar' })
  const audacity = advance.locator('details').filter({ has: page.locator('summary', { hasText: 'Audácia' }) })
  expect((await audacity.boundingBox())!.y).toBeGreaterThan((await stat.boundingBox())!.y)
  await audacity.locator('summary').click()
  await expect(audacity.locator('.mechanics')).toContainText('Enfeitiçado')
  await expect(audacity.locator('.mechanics')).toContainText('A partir do nível 8, use Cd6')
  await advance.getByRole('button', { name: 'Cancelar', exact: true }).click()

  await page.getByRole('button', { name: 'EN — English' }).click()
  await expect(names).toHaveText([
    'Skirmisher', 'Virtuoso', 'Well-Versed', 'Overtuned',
    'Extrovert', 'Mithridatism',
    'Fearless', 'Nimble', 'Skirmisher', 'Tricksy',
  ])
})

test('ajusta XP por toque, cancela uma prévia e avança sem restaurar recursos', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })
  const starting = { ...buyer, progress: { xp: 9, milestones: 0 }, tracking: { hp: 2, fatigue: 1, luck: 3 } }
  try {
    await openSheet(page, starting)
    const xp = () => page.getByRole('button', { name: /^Editar XP/ })
    const change = page.getByRole('dialog', { name: 'Editar XP', exact: true })
    const xpInput = change.getByRole('spinbutton', { name: 'XP atual' })
    const save = change.getByRole('button', { name: 'Salvar', exact: true })
    await xp().tap()
    await xpInput.fill('-1')
    await expect(save).toBeDisabled()
    await xpInput.fill('2.5')
    await expect(save).toBeDisabled()
    await xpInput.fill('10')
    await change.getByRole('button', { name: 'Diminuir · XP atual' }).tap()
    await expect(xpInput).toHaveValue('9')
    await expect(save).toBeDisabled()
    await xpInput.fill('9')
    await change.getByRole('button', { name: 'Diminuir · XP atual' }).tap()
    await expect(xpInput).toHaveValue('8')
    await change.getByRole('button', { name: 'Fechar', exact: true }).tap()
    await expect(xp()).toHaveText('8 XP')
    await expect(xp()).toBeFocused()

    const advance = page.getByRole('dialog', { name: 'Avançar Para O Nível 2', exact: true })
    const confirm = advance.getByRole('button', { name: 'Confirmar avanço' })
    await levelButton(page, 1).tap()
    await expect(advance).not.toContainText(/XP|Ritmo da mesa/i)
    await advance.getByRole('combobox', { name: 'Atributo a aumentar' }).selectOption('might')
    await expect(confirm).toBeEnabled()
    await advance.getByRole('button', { name: 'Cancelar' }).tap()
    await expect(levelButton(page, 1)).toBeFocused()
    expect(await saved(page)).toMatchObject({ progress: { xp: 8, milestones: 0 }, tracking: starting.tracking })

    await xp().tap()
    await xpInput.fill('11')
    await change.getByRole('button', { name: 'Aumentar · XP atual' }).tap()
    await expect(xpInput).toHaveValue('12')
    await change.getByRole('button', { name: 'Fechar', exact: true }).tap()
    await levelButton(page, 1).tap()
    const stat = advance.getByRole('combobox', { name: 'Atributo a aumentar' })
    await expect(stat).toHaveValue('')
    await expect(confirm).toBeDisabled()
    await stat.selectOption('might')
    await expect(advance.locator('.advance-gains')).toContainText('PV máximos')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await confirm.tap()
    await expect(levelButton(page, 2)).toBeVisible()
    await expect(xp()).toHaveText('12 XP')
    await expect(page.locator('.metric-hp dd')).toHaveText('2 / 10')
    await expect(page.locator('.metric-fatigue dd')).toHaveText('1 / 5')
    const traits = page.locator('#habilidades-jogo')
    await expect(traits.locator('summary').filter({ hasText: 'Muralha' })).toContainText('Vanguarda · Nv. 2')
    await expect(traits.locator('summary').filter({ hasText: 'Sopro' })).toContainText('Draconato')
    const stored = await saved(page)
    await page.reload()
    await expect(levelButton(page, 2)).toBeVisible()
    expect(await saved(page)).toEqual(stored)
  } finally { await page.close() }
})

test('elfa maga aprende feitiço de classe e escolhe o feitiço de um talento', async ({ page }) => {
  const wizard = advancedPlayClass('wizard', 2)
  await openSheet(page, { ...wizard, ancestry: 'elf', gender: 'feminine', ancestryTraining: 'medicine',
    elfSkill: 'survival', spells: { ...wizard.spells, elf: 'guide' }, progress: { ...wizard.progress!, xp: 20 } })
  await levelButton(page, 2).click()
  const third = page.getByRole('dialog', { name: 'Avançar Para O Nível 3' })
  const spell = third.getByRole('combobox', { name: 'Novo feitiço de classe' })
  const perk = third.getByRole('combobox', { name: 'Talento', exact: true })
  const confirm = third.getByRole('button', { name: 'Confirmar avanço' })
  await expect(spell.locator('option[value="guide"], option[value="burn"]')).toHaveCount(0)
  await spell.selectOption('raise')
  await perk.selectOption('magical-secret')
  await expect(confirm).toBeDisabled()
  const variant = third.getByRole('combobox', { name: 'Feitiço do talento' })
  await expect(variant.locator('option[value="raise"]')).toHaveCount(0)
  await variant.selectOption('blink')
  const effect = third.locator('summary', { hasText: 'Efeito do talento' })
  expect((await effect.boundingBox())!.y).toBeGreaterThan((await variant.boundingBox())!.y)
  await effect.click()
  await expect(third.getByText(/Aprenda um feitiço de sua escolha/)).toBeVisible()
  await confirm.click()
  await expect(page.locator('.metric-mana dd')).toHaveText('4 / 12')
  await expect(page.locator('#magia-jogo .known-spells > details')).toHaveCount(7)
  await expect(page.locator('#habilidades-jogo summary').filter({ hasText: 'Segredo arcano' })).toContainText('Nv. 3')

  const afterThird = await saved(page)
  expect(afterThird.progress?.advances).toHaveLength(2)
  expect(afterThird.progress?.advances?.at(-1)?.choices).toMatchObject({ spell: 'raise', perk: { id: 'magical-secret', variant: 'blink' } })
})

test('humano ganha uma perícia sem treino ao aumentar a Razão e revisa a escolha se trocar de atributo', async ({ page }) => {
  const reasonHero = { ...buyer, ancestry: 'human', ancestryTraining: 'medicine', potential: 'reason' as const,
    perks: { ...buyer.perks, ancestry: { id: 'new-training', variant: 'arcana' } }, tracking: { hp: 2 }, progress: { xp: 10, milestones: 0 } }
  await openSheet(page, reasonHero)
  await levelButton(page, 1).click()
  const second = page.getByRole('dialog', { name: 'Avançar Para O Nível 2' })
  const reason = second.getByRole('combobox', { name: 'Atributo a aumentar' })
  await reason.selectOption('reason')
  const training = second.getByRole('combobox', { name: 'Novo treino de Razão' })
  await expect(training.locator('option[value="medicine"], option[value="arcana"]')).toHaveCount(0)
  await expect(second.getByRole('button', { name: 'Confirmar avanço' })).toBeDisabled()
  await training.selectOption('craft')
  await reason.selectOption('might')
  await expect(training).toHaveCount(0)
  await reason.selectOption('reason')
  await expect(training).toHaveValue('')
  await training.selectOption('craft')
  await second.getByRole('button', { name: 'Confirmar avanço' }).click()
  expect((await saved(page)).progress?.advances?.at(-1)?.choices).toMatchObject({ stat: 'reason', training: 'craft' })
})

test('alquimista recebe fórmula no nível certo e mantém a fórmula e os recursos após recarregar', async ({ page }) => {
  await openSheet(page, { ...advancedPlayClass('alchemist', 3), ancestry: 'goblin', rulings: { ancestryGrant: 'grant-without-training' } })
  await levelButton(page, 3).click()
  const dialog = page.getByRole('dialog', { name: 'Avançar Para O Nível 4' })
  const formula = dialog.getByRole('combobox', { name: 'Nova fórmula' })
  await expect(formula.locator('option[value="acid-basic"]')).toHaveCount(0)
  await expect(dialog.getByRole('combobox', { name: 'Novo feitiço de classe' })).toHaveCount(0)
  await dialog.getByRole('combobox', { name: 'Atributo a aumentar' }).selectOption('presence')
  await formula.selectOption('alchemists-fire')
  await dialog.getByRole('button', { name: 'Confirmar avanço' }).click()
  await expect(levelButton(page, 4)).toBeVisible()
  await expect(page.locator('#alquimia-jogo details')).toHaveCount(5)
  await page.reload()
  await expect(page.locator('#alquimia-jogo details')).toHaveCount(5)
  expect((await saved(page)).progress?.advances?.at(-1)?.choices).toMatchObject({ stat: 'presence', formula: 'alchemists-fire' })
})

test('guerreiro recebe estilo no nível 4 e talentos e habilidades repetidos mostram o maior nível', async ({ page }) => {
  const fighter = { ...advancedPlayClass('vanguard', 3), ancestry: 'dwarf', heroClass: 'fighter',
    trainings: { 0: 'detect', 1: 'brawl' } as const, perks: { initial: { id: 'pack-mule' }, 'class-fighter': { id: 'heavy-arms' } } }
  await openSheet(page, fighter)
  await levelButton(page, 3).click()
  const fourth = page.getByRole('dialog', { name: 'Avançar Para O Nível 4' })
  await fourth.getByRole('combobox', { name: 'Atributo a aumentar' }).selectOption('luck')
  const style = fourth.getByRole('combobox', { name: 'Estilo de combate' })
  await expect(style.locator('option[value="heavy-arms"]')).toHaveCount(0)
  await expect(fourth.getByRole('button', { name: 'Confirmar avanço' })).toBeDisabled()
  await style.selectOption('pack-mule')
  await fourth.getByRole('button', { name: 'Confirmar avanço' }).click()
  const traits = page.locator('#habilidades-jogo')
  await expect(traits.locator('summary').filter({ hasText: 'Estilo de combate' })).toContainText('Guerreiro · Nv. 4')
  await expect(traits.locator('summary').filter({ hasText: 'Burro De Carga ×2' })).toContainText('Nv. 3')
  await expect(traits.locator('summary').filter({ hasText: /^Burro De CargaGuerreiro|^Burro De Carga\s*Guerreiro/ })).toContainText('Nv. 4')
})

test('nível 10 encerra os avanços e pode ser alcançado com zero XP', async ({ page }) => {
  const ninth = advancedPlayClass('vanguard', 9)
  await openSheet(page, { ...ninth, progress: { ...ninth.progress!, xp: 0 } })
  await page.getByRole('button', { name: 'EN — English' }).click()
  await page.getByRole('button', { name: 'Level 9', exact: true }).click()
  const tenth = page.getByRole('dialog', { name: 'Advance To Level 10' })
  await tenth.getByRole('combobox', { name: 'Stat to increase' }).selectOption('presence')
  await expect(tenth).not.toContainText(/XP|Advancement pace/i)
  await tenth.getByRole('button', { name: 'Confirm advancement' }).click()
  await expect(page.locator('.character-edition')).toHaveText('Level 10')
  await expect(page.getByRole('button', { name: 'Level 10', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Edit XP · 0 XP' })).toBeVisible()
  const wall = page.locator('#habilidades-jogo summary').filter({ hasText: 'Wall' })
  await expect(wall).toHaveCount(1)
  await expect(wall).toContainText('Vanguard · Lv. 10')
  const last = await saved(page)
  expect(last.progress?.advances).toHaveLength(9)
  expect(last.progress?.advances?.at(-1)).toEqual({ method: 'manual', choices: { stat: 'presence' } })
  await page.reload()
  await expect(page.locator('.character-edition')).toHaveText('Nível 10')
  expect(await saved(page)).toEqual(last)
})
