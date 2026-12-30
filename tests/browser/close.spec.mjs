// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { allLayouts, expect, openMenu, signIn, test } from './support.mjs'

const skipLink = (page) => page.getByRole('link', { name: 'Saltar al contenido principal' })

/**
 * Signs in and opens the menu in $setting's layout with Ctrl+O, with the focus on the page's
 * skip link before. Answers the menu and its search box, which is there only while it is open.
 */
async function openLayout(page, setSetting, setting) {
  if (setting) {
    setSetting(setting, '1')
  }
  await signIn(page)
  const menu = page.locator('#side-menu')
  const search = menu.getByRole('textbox')
  if (setting === 'always-displayed') {
    const firstApp = menu.getByRole('listitem').first().getByRole('link')
    await expect(firstApp).toBeVisible()
    await expect(search).toBeHidden()
    await skipLink(page).focus()
    await page.keyboard.press('Control+o')
    await expect(firstApp).toBeFocused()
  } else {
    await openMenu(page, async () => {
      await skipLink(page).focus()
      await page.keyboard.press('Control+o')
    })
  }
  await expect(search).toBeVisible()
  return { menu, search }
}

for (const [layout, setting] of allLayouts) {
  test(`Escape closes the ${layout} from the first app and from the search box, and the focus returns`, async ({ page, setSetting }) => {
    const { menu, search } = await openLayout(page, setSetting, setting)
    await page.keyboard.press('Escape')
    await expect(search).toBeHidden()
    await expect(skipLink(page)).toBeFocused()

    await page.keyboard.press('Control+o')
    await expect(menu.getByRole('listitem').first().getByRole('link')).toBeFocused()
    await search.fill('foto')
    await page.keyboard.press('Escape')
    await expect(search).toBeHidden()
    await expect(skipLink(page)).toBeFocused()
  })

  test(`a click outside closes the ${layout} without moving the focus, and one inside does not`, async ({ page, setSetting }) => {
    const { menu, search } = await openLayout(page, setSetting, setting)
    // The header's corner holds no app and no button, and the page's loading bar lies over it.
    const header = await menu.locator('.cm-header').boundingBox()
    await page.mouse.click(header.x + 2, header.y + 2)
    await search.fill('foto')

    // Selecting the text of the search box may end outside the menu.
    const box = await search.boundingBox()
    await page.mouse.move(box.x + 5, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(1200, 700, { steps: 3 })
    await page.mouse.up()
    await expect(search).toBeVisible()

    await page.mouse.click(1200, 700)
    await expect(search).toBeHidden()
    await expect(page.locator('body')).toBeFocused()
  })
}

test('a link clicked outside the menu opens', async ({ page }) => {
  await signIn(page)
  await page.goto('/settings/user')
  const menu = await openMenu(page)
  await page.getByRole('link', { name: 'Editar la visibilidad de su perfil' }).click()
  await expect(page).toHaveURL(/#profile-visibility$/)
  await expect(menu).toBeHidden()
})

test('Escape closes only the menu, and with the menu closed it stays with Nextcloud', async ({ page }) => {
  await signIn(page)
  await page.goto('/apps/files')
  const selected = page.getByRole('checkbox', { name: 'Alternar selección para la carpeta "Documents"' })
  await selected.check({ force: true })
  const menu = await openMenu(page)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(selected).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(selected).not.toBeChecked()

  await page.getByRole('link', { name: 'Configuración de archivos' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
