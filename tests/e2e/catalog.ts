import { expect, type Page } from '@playwright/test'

export async function openCatalog(page: Page, id: string, query?: string) {
  const slotted = page.locator(`#${id}-input`)
  const field = await slotted.count() ? slotted : page.locator(`#${id}`)
  await field.click()
  if (query !== undefined) await field.fill(query)
  if (await field.getAttribute('aria-expanded') !== 'true') await field.press('ArrowDown')
  if (query === undefined) await expect(field).toHaveAttribute('aria-expanded', 'true')
  return field
}

export async function chooseCatalog(page: Page, id: string, option: string, query?: string) {
  const native = page.locator(`select#${id}, select#${id}-input`)
  if (await native.count()) {
    await native.selectOption(option)
    return
  }
  await openCatalog(page, id, query)
  await page.getByRole('option').and(page.locator(`[data-option-id="${option}"]`)).click()
}

export async function chooseCatalogName(page: Page, id: string, name: string) {
  await openCatalog(page, id, name)
  await page.getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
}
