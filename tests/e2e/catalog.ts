import { expect, type Page } from '@playwright/test'

export async function openCatalog(page: Page, id: string) {
  const field = page.locator(`#${id}`)
  await field.click()
  await expect(field).toHaveAttribute('aria-expanded', 'true')
}

export async function filterCatalog(page: Page, id: string, query: string) {
  const catalog = page.locator('.filterable-select').filter({ has: page.locator(`select#${id}, select#${id}-input`) })
  const search = catalog.getByRole('searchbox')
  if (!await search.isVisible()) await catalog.locator('summary').click()
  await search.fill(query)
}

export async function chooseCatalog(page: Page, id: string, option: string, query?: string) {
  await page.locator(`#${id}, select#${id}-input`).first().waitFor({ state: 'attached' })
  const native = page.locator(`select#${id}, select#${id}-input`)
  if (await native.count()) {
    if (query !== undefined) await filterCatalog(page, id, query)
    await native.selectOption(option)
    return
  }
  await openCatalog(page, id)
  await page.getByRole('option').and(page.locator(`[data-option-id="${option}"]`)).click()
}

export async function chooseCatalogName(page: Page, id: string, name: string) {
  await page.locator(`#${id}`).waitFor({ state: 'attached' })
  const native = page.locator(`select#${id}`)
  if (await native.count()) {
    await native.selectOption({ label: name })
    return
  }
  await openCatalog(page, id)
  await page.getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
}
