// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { allLayouts, expect, signIn, test } from './support.mjs'

/** The request for the menu's settings. */
const settingsRequest = '**/apps/side_menu/js/config'

/** The one menu button in view: the top bar's or, in the always-visible menu, its strip's. */
const visibleButton = (page) => page.getByRole('button', { name: 'Alternar el menú' })

for (const [layout, setting] of allLayouts) {
  test(`with the first settings request blocked, the button of the ${layout} comes without a reload`, async ({ page, setSetting }) => {
    if (setting) {
      setSetting(setting, '1')
    }
    const blocked = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/js/config'))
    await page.route(settingsRequest, (route) => route.abort(), { times: 1 })
    await signIn(page)
    await blocked
    await visibleButton(page).click()
    await expect(page.locator('#side-menu').getByRole('listitem').first().getByRole('link')).toBeFocused()
  })

  test(`each button of the ${layout} has one Spanish name, in its label and in its text`, async ({ page, setSetting }) => {
    if (setting) {
      setSetting(setting, '1')
    }
    await signIn(page)
    await visibleButton(page).click()
    await expect(page.locator('#side-menu').getByRole('textbox')).toBeVisible()
    const names = await page
      .locator('.cm-opener')
      .evaluateAll((buttons) => buttons.map((button) => [button.getAttribute('aria-label'), button.textContent.trim()]))
    const toggle = ['Alternar el menú', 'Alternar el menú']
    expect(names).toEqual(setting === 'big-menu' ? [toggle, ['Cerrar el menú', 'Cerrar el menú'], toggle] : [toggle, toggle])
  })
}

test('the top bar shows its apps after a blocked settings request and an answer that is not the settings', async ({ page, setSetting }) => {
  setSetting('top-menu-apps', '["photos"]')
  const answers = [(route) => route.abort(), (route) => route.fulfill({ contentType: 'text/html', body: '<p>Sin conexión</p>' })]
  await page.route(settingsRequest, (route) => answers.shift()(route), { times: answers.length })
  await signIn(page)
  await expect(page.locator('#header').getByRole('link', { name: 'Fotos' })).toBeVisible()
  await expect(visibleButton(page)).toBeVisible()
})

test('with the first request for the list of apps blocked, the menu comes without a click', async ({ page }) => {
  await page.route('**/apps/side_menu/nav/items', (route) => route.abort(), { times: 1 })
  await signIn(page)
  await expect(visibleButton(page)).toBeVisible()
  await expect(page.locator('#side-menu')).toBeAttached()
})

test('with every settings request blocked, the page tries four times, works and shows no menu', async ({ page }) => {
  let tries = 0
  await page.clock.install()
  await page.route(settingsRequest, (route) => {
    tries++
    return route.abort()
  })
  await signIn(page)
  await expect.poll(() => tries, { timeout: 30_000 }).toBe(4)

  await page.getByRole('button', { name: 'Menú de configuraciones' }).click()
  await expect(page.getByRole('link', { name: 'Cerrar sesión' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#side-menu, .cm-opener')).toHaveCount(0)
  await expect(page.locator('#app-menu-container').getByRole('button')).toHaveCount(0)
  await expect(page.locator('#app-menu-container').getByRole('link')).toHaveCount(0)

  await page.clock.fastForward(60_000)
  await page.getByRole('button', { name: 'Menú de configuraciones' }).click()
  await expect(page.getByRole('link', { name: 'Cerrar sesión' })).toBeVisible()
  expect(tries).toBe(4)
})
