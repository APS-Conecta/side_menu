// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { accessibilityFailures, changeWeek, expect, expectScores, newPerson, occ, openApp, openMenu, password, signIn, test } from './support.mjs'

const byName = ['Dashboard', 'Actividad', 'Archivos', 'Fotos', 'Office']

const appsOf = (menu) => menu.getByRole('listitem')
const orderButton = (menu) => menu.getByRole('button', { name: 'Ordenar las aplicaciones', exact: true })
const listOfOrders = (page) => page.getByRole('menu', { name: 'Ordenar las aplicaciones', exact: true })
const orderEntry = (page, name) => listOfOrders(page).getByRole('menuitemradio', { name, exact: true })

/** Chooses the order $name with the mouse in the open $menu, which stays open. */
async function chooseOrder(page, menu, name) {
  const saved = page.waitForResponse('**/apps/side_menu/user/valueSet')
  await orderButton(menu).click()
  await orderEntry(page, name).click()
  await expect(listOfOrders(page)).toHaveCount(0)
  await expect(menu).toBeVisible()
  await saved
}

/** Opens the menu on a page of no app, which counts no use while the menu asks for the scores. */
async function openMenuAnew(page) {
  await page.goto('/settings/user')
  return openMenu(page)
}

/** The background of the order button, once the pointer is away from it. */
async function expectPressed(page, menu, pressed) {
  await page.mouse.move(150, 700)
  await expect(orderButton(menu)).toHaveCSS('background-color', pressed ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0)')
}

test('«Más usadas» puts the app opened most after the default app, holds in another session, and «Por nombre» goes back', async ({ page, browser }) => {
  const person = newPerson()
  await signIn(page, person, password)
  await openApp(page, 'photos', { dashboard: 1, photos: 1 })
  await openApp(page, 'office', { dashboard: 1, photos: 1, office: 1 })
  await openApp(page, 'photos', { dashboard: 1, photos: 2, office: 1 })
  const byUse = ['Dashboard', 'Fotos', 'Office', 'Actividad', 'Archivos']

  const asked = []
  page.on('request', (request) => request.method() === 'GET' && request.url().endsWith('/apps/side_menu/use') && asked.push(request.url()))
  const menu = await openMenuAnew(page)
  await expect(appsOf(menu)).toHaveText(byName)
  await expectPressed(page, menu, false)
  expect(asked).toHaveLength(0)
  await chooseOrder(page, menu, 'Más usadas')
  await expect(appsOf(menu)).toHaveText(byUse)
  await expectPressed(page, menu, true)

  const other = await browser.newPage()
  await signIn(other, person, password)
  const otherMenu = await openMenu(other)
  await expect(appsOf(otherMenu)).toHaveText(byUse)
  await expectPressed(other, otherMenu, true)
  await other.close()

  await chooseOrder(page, menu, 'Por nombre')
  await expect(appsOf(menu)).toHaveText(byName)
  await expectPressed(page, menu, false)
  await chooseOrder(page, menu, 'Más usadas')
  await expect(appsOf(menu)).toHaveText(byUse)
  expect(asked).toHaveLength(1)

  // The answer to an earlier choice, held until a newer one is saved, does not undo it.
  const { promise: held, resolve: hold } = Promise.withResolvers()
  await page.route('**/apps/side_menu/user/valueSet', async (route) =>
    route.request().postDataJSON().value === 'name' ? hold({ route, response: await route.fetch() }) : route.continue(),
  )
  await orderButton(menu).click()
  await orderEntry(page, 'Por nombre').click()
  const { route, response } = await held
  await expect(appsOf(menu)).toHaveText(byName)
  await chooseOrder(page, menu, 'Más usadas')
  await route.fulfill({ response })
  const late = await route.request().response()
  expect(late.status()).toBe(200)
  await late.finished()
  await expect(appsOf(menu)).toHaveText(byUse)
  await expectPressed(page, menu, true)
  await page.unrouteAll()

  await chooseOrder(page, menu, 'Por nombre')
  await expect(appsOf(await openMenuAnew(page))).toHaveText(byName)
})

test("one person's use does not change another's order, and with no use the apps go by name", async ({ page, browser }) => {
  await signIn(page, newPerson(), password)
  await openApp(page, 'photos', { dashboard: 1, photos: 1 })
  const menu = await openMenuAnew(page)
  await chooseOrder(page, menu, 'Más usadas')
  await expect(appsOf(menu)).toHaveText(['Dashboard', 'Fotos', 'Actividad', 'Archivos', 'Office'])

  const other = await browser.newPage()
  await signIn(other, newPerson(), password)
  await expectScores(other, { dashboard: 1 })
  const otherMenu = await openMenuAnew(other)
  const scores = other.waitForResponse((response) => response.url().endsWith('/apps/side_menu/use'))
  await chooseOrder(other, otherMenu, 'Más usadas')
  await scores
  await expect(appsOf(otherMenu)).toHaveText(byName)
  await other.close()
})

test('an app opened once today passes one opened three times eight weeks ago', async ({ page }) => {
  const person = newPerson()
  await signIn(page, person, password)
  await openApp(page, 'photos', { dashboard: 1, photos: 1 })
  await openApp(page, 'dashboard', { dashboard: 2, photos: 1 })
  await openApp(page, 'photos', { dashboard: 2, photos: 2 })
  await openApp(page, 'dashboard', { dashboard: 3, photos: 2 })
  await openApp(page, 'photos', { dashboard: 3, photos: 3 })
  const menu = await openMenuAnew(page)
  await chooseOrder(page, menu, 'Más usadas')
  await expect(appsOf(menu)).toHaveText(['Dashboard', 'Fotos', 'Actividad', 'Archivos', 'Office'])

  changeWeek(person, (week) => week - 8)
  const old = expect.closeTo(0.7436, 4)
  await openApp(page, 'files', { dashboard: old, photos: old, files: 1 })
  await expect(appsOf(await openMenuAnew(page))).toHaveText(['Dashboard', 'Archivos', 'Fotos', 'Actividad', 'Office'])
})

test("with the administrator's configuration forced, the order is saved, only as one of the two, and the other settings are not", async ({
  page,
  setSetting,
}) => {
  setSetting('force', '1')
  await signIn(page, newPerson(), password)
  await openApp(page, 'photos', { dashboard: 1, photos: 1 })
  await chooseOrder(page, await openMenuAnew(page), 'Más usadas')

  const save = async (form) => (await page.request.post('/apps/side_menu/user/valueSet', { form })).json()
  expect(await save({ name: 'order', value: 'random' })).toEqual([])
  expect(await save({ name: 'target-blank-mode', value: '2' })).toEqual([])
  await expect(appsOf(await openMenuAnew(page))).toHaveText(['Dashboard', 'Fotos', 'Actividad', 'Archivos', 'Office'])
})

test('with opening on hover, choosing an order with the mouse leaves the menu open, and leaving the list closes both', async ({ page, setSetting }) => {
  setSetting('opener-hover', '1')
  await signIn(page, newPerson(), password)
  await page.goto('/settings/user')
  const menu = await openMenu(page, () => page.keyboard.press('Control+o'))
  await page.mouse.move(150, 600)
  await chooseOrder(page, menu, 'Más usadas')
  await page.mouse.move(150, 600)
  await expect(menu).toBeVisible()

  await orderButton(menu).click()
  await orderEntry(page, 'Por nombre').hover()
  await expect(menu).toBeVisible()
  await page.mouse.move(150, 600)
  await expect(menu).toBeVisible()
  await expect(listOfOrders(page)).toBeVisible()
  await orderEntry(page, 'Por nombre').hover()
  await page.mouse.move(1200, 700)
  await expect(menu).toBeHidden()
  await expect(listOfOrders(page)).toHaveCount(0)
})

test('the button, its two entries and closing work from the keyboard, and the open list is accessible', async ({ page }) => {
  await signIn(page, newPerson(), password)
  await openApp(page, 'photos', { dashboard: 1, photos: 1 })
  await page.goto('/settings/user')
  const before = page.getByRole('link', { name: 'Editar la visibilidad de su perfil' })
  const open = async () => {
    await before.focus()
    await page.keyboard.press('Control+o')
  }
  const menu = await openMenu(page, open)
  await page.keyboard.press('Shift+Tab')
  await expect(orderButton(menu)).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(orderEntry(page, 'Por nombre')).toBeFocused()
  await expect(orderEntry(page, 'Por nombre')).toBeChecked()
  expect(await accessibilityFailures(page, '#side-menu')).toEqual([])
  expect(await accessibilityFailures(page, '.v-popper__popper--shown')).toEqual([])
  await page.keyboard.press('Escape')
  await expect(listOfOrders(page)).toHaveCount(0)
  await expect(menu).toBeVisible()
  await expect(orderButton(menu)).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(orderEntry(page, 'Por nombre')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(appsOf(menu)).toHaveText(['Dashboard', 'Fotos', 'Actividad', 'Archivos', 'Office'])
  await expect(orderButton(menu)).toBeFocused()

  // Ctrl+O closes the menu with its list, and Escape is then the page's own.
  await page.keyboard.press('Enter')
  await expect(orderEntry(page, 'Más usadas')).toBeFocused()
  await page.keyboard.press('Control+o')
  await expect(menu).toBeHidden()
  await expect(listOfOrders(page)).toHaveCount(0)
  await expect(before).toBeFocused()
  await open()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})

test('the button keeps its place with the search box turned off, and the always-visible menu shows it only while open', async ({ page, setSetting }) => {
  await signIn(page)
  const place = async (menu) => ({ ...(await orderButton(menu).boundingBox()), list: (await menu.getByRole('list').boundingBox()).y })
  const corner = { x: 248, y: 52, width: 34, height: 34, list: 94 }
  const menu = await openMenu(page)
  expect(await place(menu)).toEqual(corner)

  setSetting('show-search-form', '0')
  await page.reload()
  await openMenu(page)
  expect(await place(menu)).toEqual(corner)

  setSetting('always-displayed', '1')
  await page.reload()
  const first = appsOf(menu).first()
  await expect(first).toBeVisible()
  await expect(orderButton(menu)).toHaveCount(0)
  const { y } = await first.boundingBox()
  await menu.getByRole('button', { name: 'Alternar el menú' }).click()
  await expect(orderButton(menu)).toBeVisible()
  expect((await first.boundingBox()).y).toBe(y)
  expect(await place(menu)).toEqual(corner)
})

test('with no scores the apps go by name and no error is shown, and an order that is not saved says so and goes back', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const person = newPerson()
  occ('user:setting', person, 'side_menu', 'order', 'use')
  await signIn(page, person, password)
  await openApp(page, 'files', { dashboard: 1, files: 1 })
  await page.route('**/apps/side_menu/use', (route) => route.abort())
  const failed = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/apps/side_menu/use') && request.method() === 'GET')
  const menu = await openMenuAnew(page)
  await failed
  await expect(appsOf(menu)).toHaveText(byName)
  await expectPressed(page, menu, true)
  await expect(page.locator('.toastify')).toHaveCount(0)

  await page.route('**/apps/side_menu/user/valueSet', (route) => route.fulfill({ status: 500 }))
  await chooseOrder(page, menu, 'Por nombre')
  await expect(page.locator('.toastify')).toHaveText(/No se guardaron todos los cambios/)
  await expectPressed(page, menu, true)
  expect(errors).toEqual([])
})
