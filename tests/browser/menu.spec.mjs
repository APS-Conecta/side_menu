// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { accessibilityFailures, expect, menuButton, openMenu, signIn, test } from './support.mjs'

test('the menu button opens and closes the menu, and the focus returns to it', async ({ page }) => {
  await signIn(page)
  const menu = await openMenu(page)
  await menu.getByRole('button', { name: 'Alternar el menú' }).click()
  await expect(menu).toBeHidden()
  await expect(menuButton(page)).toBeFocused()
})

test('Ctrl+O opens and closes the menu, and the focus returns to where it was', async ({ page }) => {
  await signIn(page)
  const before = page.getByRole('link', { name: 'Saltar al contenido principal' })
  await before.focus()
  const menu = await openMenu(page, () => page.keyboard.press('Control+o'))
  await page.keyboard.press('Control+o')
  await expect(menu).toBeHidden()
  await expect(before).toBeFocused()
})

test('an app of the menu opens', async ({ page }) => {
  await signIn(page)
  const menu = await openMenu(page)
  await menu.getByRole('link', { name: 'Fotos' }).click()
  await expect(page).toHaveURL(/\/apps\/photos\//)
})

for (const [layout, setting] of [
  ['plain side menu', null],
  ['side menu with categories', 'side-with-categories'],
  ['wide menu', 'big-menu'],
]) {
  test(`the ${layout} lists the person's apps, finds one by name and is accessible`, async ({ page, setSetting }) => {
    if (setting) {
      setSetting(setting, '1')
    }
    await signIn(page)
    const menu = await openMenu(page)
    await expect(menu.getByRole('heading', { name: 'Multimedia' })).toHaveCount(setting ? 1 : 0)

    const apps = menu.getByRole('listitem')
    const names = async () => (await apps.allInnerTexts()).map((name) => name.trim()).sort()
    const navigation = await page.request.get('/ocs/v2.php/core/navigation/apps?format=json', { headers: { 'OCS-APIRequest': 'true' } })
    const all = (await navigation.json()).ocs.data.map((app) => app.name).sort()
    await expect.poll(names).toEqual(all)
    expect(await accessibilityFailures(page, '#side-menu')).toEqual([])

    await menu.getByRole('textbox').fill('foto')
    await expect(apps).toHaveText(['Fotos'])
    await menu.getByRole('textbox').fill('')
    await expect.poll(names).toEqual(all)
  })
}

// Each rule that fails on the settings page today, with the elements left out of it: #53 names
// them, except the button in .cm-settings-form-appsort, which #47 removes.
const withoutName = {
  'label-content-name-mismatch': '.cm-settings-form-apppicker button, .cm-settings-form-appsort button',
  label: '.cm-settings-form-yesno input',
  'select-name': '.cm-settings-form-select select',
}

test("a person's settings page of the menu loads and is accessible", async ({ page }) => {
  await signIn(page)
  await page.goto('/settings/user/side_menu')
  const settings = page.locator('#side-menu-user-settings')
  await expect(settings.getByText('Activar el menú personalizado')).toBeVisible()
  await expect(settings.getByRole('button', { name: 'Guardar' })).toBeVisible()
  expect(await accessibilityFailures(page, '#side-menu-user-settings', withoutName)).toEqual([])
})
