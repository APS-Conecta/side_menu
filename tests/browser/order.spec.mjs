// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, occ, openMenu, signIn, test } from './support.mjs'

// An order saved from 6.2.3: neither the default app first nor by name.
const savedOrder = '["photos","office","files","dashboard","activity"]'

// Photos goes by a name that a comparison of bytes would send to the end.
test.beforeAll(() => occ('config:app:set', 'photos', 'app.navigation.name', '--value', 'Álbum de fotos'))
test.afterAll(() => occ('config:app:delete', 'photos', 'app.navigation.name'))

const byName = ['Dashboard', 'Actividad', 'Álbum de fotos', 'Archivos', 'Office']

/** The apps that $list shows. */
const appsOf = (list) => list.getByRole('listitem')

/** Clicks «Guardar» in $settings and waits for the page that the menu loads after saving. */
async function save(page, settings) {
  await Promise.all([page.waitForEvent('load'), settings.getByRole('button', { name: 'Guardar' }).filter({ visible: true }).click()])
}

test('the default app goes first and the rest by name, in Spanish order', async ({ page }) => {
  await signIn(page)
  await expect(appsOf(await openMenu(page))).toHaveText(byName)
})

test('another default app of Nextcloud goes first', async ({ page }) => {
  occ('config:system:set', 'defaultapp', '--value', 'photos')
  try {
    await signIn(page)
    await expect(appsOf(await openMenu(page))).toHaveText(['Álbum de fotos', 'Actividad', 'Archivos', 'Dashboard', 'Office'])
  } finally {
    occ('config:system:delete', 'defaultapp')
  }
})

for (const user of ['sample-person', 'admin']) {
  test(`${user}, with an order saved from 6.2.3, sees the apps by name`, async ({ page, setSetting }) => {
    setSetting('apps-order', savedOrder)
    occ('user:setting', user, 'side_menu', 'apps-order', savedOrder)
    try {
      await signIn(page, user)
      await expect(appsOf(await openMenu(page))).toHaveText(byName)
    } finally {
      occ('user:setting', user, 'side_menu', 'apps-order', '--delete')
    }
  })
}

test('the top bar goes by name, and the default app kept only there leaves the side menu by name', async ({ page, setSetting }) => {
  setSetting('apps-order', savedOrder)
  setSetting('top-menu-apps', '["dashboard","photos","office","activity","files"]')
  setSetting('top-side-menu-apps', '["photos","office","activity","files"]')
  await signIn(page)
  const topBar = appsOf(page.getByRole('navigation', { name: 'Menú Aplicaciones' }))
  await expect(topBar).toHaveText(['Actividad', 'Álbum de fotos', 'Archivos', 'Dashboard', 'Office'])
  const places = await topBar.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().x))
  expect(places).toEqual([...places].sort((a, b) => a - b))
  await expect(appsOf(await openMenu(page))).toHaveText(['Actividad', 'Álbum de fotos', 'Archivos', 'Office'])
})

for (const [layout, setting] of [
  ['side menu with categories', 'side-with-categories'],
  ['wide menu', 'big-menu'],
]) {
  test(`the ${layout} lists the apps of a category by name`, async ({ page, setSetting }) => {
    setSetting(setting, '1')
    setSetting('apps-order', savedOrder)
    setSetting('apps-categories-custom', '{"dashboard":"multimedia","activity":"multimedia","photos":"multimedia","files":"multimedia","office":"multimedia"}')
    await signIn(page)
    await expect(appsOf(await openMenu(page))).toHaveText(['Actividad', 'Álbum de fotos', 'Archivos', 'Dashboard', 'Office'])
  })
}

test("a person's settings page has no list to drag apps, and saves", async ({ page }) => {
  occ('user:setting', 'sample-person', 'side_menu', 'apps-order', savedOrder)
  try {
    await signIn(page)
    await page.goto('/settings/user/side_menu')
    const settings = page.locator('#side-menu-user-settings')
    const newTab = settings.getByRole('combobox')
    await newTab.selectOption({ label: 'Utilizar mi selección' })
    await expect(settings.getByText('Personalizar la clasificación')).toHaveCount(0)
    await save(page, settings)
    await expect(newTab.locator('option:checked')).toHaveText('Utilizar mi selección')
    expect(occ('user:setting', 'sample-person', 'side_menu', 'apps-order').trim()).toBe(savedOrder)
  } finally {
    occ('user:setting', 'sample-person', 'side_menu', 'target-blank-mode', '--delete')
    occ('user:setting', 'sample-person', 'side_menu', 'apps-order', '--delete')
  }
})

test("the administrator's settings page has no list to drag apps, and saves the order of the categories", async ({ page, setSetting }) => {
  test.slow() // It takes back, one occ at a time, every setting that the page saves.
  setSetting('side-with-categories', '1')
  setSetting('apps-order', savedOrder)
  const settingsSaved = () => Object.keys(JSON.parse(occ('config:list', 'side_menu')).apps.side_menu)
  const before = settingsSaved()
  try {
    await signIn(page, 'admin')
    const categories = (await openMenu(page)).getByRole('heading')
    const [first, second, ...rest] = (await categories.allInnerTexts()).filter((name) => name)

    await page.goto('/settings/admin/side_menu')
    const settings = page.locator('#side-menu-admin-settings')
    const sorting = settings.getByText('Personalizar la clasificación').filter({ visible: true })
    await settings.getByRole('link', { name: 'Aplicaciones' }).click()
    await expect(settings.getByText('Abrir las aplicaciones en una nueva pestaña').filter({ visible: true })).toHaveCount(1)
    await expect(sorting).toHaveCount(0)

    await settings.getByRole('link', { name: 'Categorías' }).click()
    await expect(sorting).toHaveCount(1)
    const orderBy = settings.getByRole('combobox').filter({ visible: true })
    await orderBy.selectOption({ label: 'Personalizado' })
    await settings.locator('.cm-settings-form-catsort').getByRole('button').click()
    const list = page.getByRole('dialog')
    await list.getByText(second).dragTo(list.getByText(first), { targetPosition: { x: 5, y: 2 } })
    await list.getByRole('button', { name: 'Cerrar' }).last().click()
    await save(page, settings)

    await expect(orderBy.locator('option:checked')).toHaveText('Personalizado')
    await openMenu(page)
    await expect(categories.filter({ hasText: /./ })).toHaveText([second, first, ...rest])
    expect(occ('config:app:get', 'side_menu', 'apps-order').trim()).toBe(savedOrder)
  } finally {
    // The page saves every setting; the ones that were not set leave as they came.
    settingsSaved()
      .filter((key) => !before.includes(key))
      .forEach((key) => occ('config:app:delete', 'side_menu', key))
  }
})
