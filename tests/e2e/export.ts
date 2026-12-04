import type { Page } from '@playwright/test'

export async function downloadCharacter(page: Page, format = 'JSON (.json)') {
  await page.getByRole('button', { name: /^(Exportar ficha|Export sheet)$/ }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: format, exact: true }).click(),
  ])
  return download
}
