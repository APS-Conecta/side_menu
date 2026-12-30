// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { accessibilityFailures, expect, openMenu, signIn, test } from './support.mjs'

const accented = 'Epidemiología'

/** Adds an app with an accent in its name, which a plain Nextcloud lacks, to the menu's list. */
async function addAccentedApp(page) {
  await page.route('**/apps/side_menu/nav/items', async (route) => {
    const response = await route.fetch()
    const { items } = await response.json()
    items[0].apps.epidemiologia = { ...Object.values(items[0].apps)[0], id: 'epidemiologia', name: accented }
    await route.fulfill({ response, json: { items } })
  })
}

const bottomOf = async (locator) => {
  const { y, height } = await locator.boundingBox()
  return y + height
}

for (const [layout, setting] of [
  ['plain side menu', null],
  ['side menu with categories', 'side-with-categories'],
  ['wide menu', 'big-menu'],
]) {
  test.describe(layout, () => {
    test.beforeEach(async ({ page, setSetting }) => {
      if (setting) {
        setSetting(setting, '1')
      }
      await addAccentedApp(page)
    })

    test('the search ignores accents, capitals and outer spaces, and × clears it', async ({ page }) => {
      await signIn(page)
      const address = page.url()
      const menu = await openMenu(page)
      const apps = menu.getByRole('listitem')
      const box = menu.getByRole('textbox', { name: 'Busca una aplicación', exact: true })
      const clear = menu.getByRole('button', { name: 'Borrar la búsqueda', exact: true })
      await expect(apps.filter({ hasText: accented })).toHaveCount(1)
      const all = await apps.allInnerTexts()
      expect(all.length).toBeGreaterThan(1)
      await expect(box).toHaveAttribute('placeholder', 'Busca una aplicación')
      await expect(clear).toHaveCount(0)

      for (const text of ['epidemiologia', 'EPIDEMIO', ' epidemiología ']) {
        await box.fill(text)
        await expect(apps).toHaveText([accented])
        await box.press('Enter')
        await clear.click()
        await expect(apps).toHaveText(all.map((name) => name.trim()))
        await expect(box).toHaveValue('')
        await expect(box).toBeFocused()
        await expect(clear).toHaveCount(0)
      }
      expect(page.url()).toBe(address)
    })

    test('a search with no match says so, and the menu is accessible with text in the box', async ({ page }) => {
      await signIn(page)
      const menu = await openMenu(page)
      const apps = menu.getByRole('listitem')
      const box = menu.getByRole('textbox')
      const message = menu.getByRole('status')
      await expect(message).toBeEmpty()

      await box.fill('zzz')
      await expect(message).toHaveText('Ninguna aplicación con ese nombre.')
      await expect(apps).toHaveCount(0)
      expect(await accessibilityFailures(page, '#side-menu')).toEqual([])

      await box.fill('epidemiologia')
      await expect(apps).toHaveText([accented])
      await expect(message).toBeEmpty()
      expect(await accessibilityFailures(page, '#side-menu')).toEqual([])
    })

    test('the last app can be reached under the search box in a short window', async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 260 })
      await signIn(page)
      const menu = await openMenu(page)
      const last = menu.getByRole('listitem').last()
      await expect(last).not.toBeInViewport({ ratio: 1 })
      await last.scrollIntoViewIfNeeded()
      await expect(last).toBeInViewport({ ratio: 1 })
    })

    test('with the search box turned off there is no box and the list is whole', async ({ page, setSetting }) => {
      setSetting('show-search-form', '0')
      await signIn(page)
      const menu = await openMenu(page)
      const served = await (await page.request.get('/index.php/apps/side_menu/nav/items')).json()
      const names = served.items.flatMap(({ apps }) => Object.values(apps).map(({ name }) => name))
      await expect.poll(async () => (await menu.getByRole('listitem').allInnerTexts()).map((name) => name.trim()).sort()).toEqual([...names, accented].sort())
      await expect(menu.getByRole('textbox')).toHaveCount(0)
    })
  })
}

test('the search box has a row of its own between the logo and the list, and shows the focus', async ({ page }) => {
  await signIn(page)
  const menu = await openMenu(page)
  const box = menu.locator('.cm-search-box')
  const { x, y, width, height } = await box.boundingBox()
  expect({ x, width, height }).toEqual({ x: 8, width: 274, height: 34 })
  expect(await bottomOf(menu.locator('.cm-logo img'))).toBeLessThanOrEqual(y)
  expect((await menu.getByRole('list').boundingBox()).y).toBe(y + height + 8)

  await expect(box).toHaveCSS('outline-style', 'none')
  await menu.getByRole('textbox').focus()
  await expect(box).toHaveCSS('outline-style', 'solid')
})

test('the always visible menu keeps its apps in place when it opens', async ({ page, setSetting }) => {
  setSetting('always-displayed', '1')
  await signIn(page)
  const menu = page.locator('#side-menu')
  const first = menu.getByRole('listitem').first()
  await expect(first).toBeVisible()
  await expect(menu.getByRole('textbox')).toHaveCount(0)
  const { y } = await first.boundingBox()
  await menu.getByRole('button', { name: 'Alternar el menú' }).click()
  await expect(menu.getByRole('textbox')).toBeVisible()
  expect((await first.boundingBox()).y).toBe(y)
  expect(await bottomOf(menu.locator('.cm-search-box'))).toBeLessThanOrEqual(y)
})
