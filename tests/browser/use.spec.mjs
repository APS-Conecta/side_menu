// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto'
import { expect, layouts, menuButton, occ, openMenu, signIn, test as base } from './support.mjs'

const password = 'sample-person'

const test = base.extend({
  /** Creates a person with no use of any app; after the test the person is deleted. */
  newPerson: async ({}, use) => {
    const people = []
    await use(() => {
      const person = `person-${randomUUID()}`
      occ('user:add', '--password-from-env', person)
      people.push(person)
      return person
    })
    people.forEach((person) => occ('user:delete', person))
  },
})

/** Sends $method to the menu's route of the uses, with Nextcloud's request token, as the page's person. */
const ask = (page, method, app, query = '') =>
  page.evaluate(
    async ([method, app, query]) => {
      const response = await fetch(OC.generateUrl('/apps/side_menu/use') + query, {
        method,
        headers: { requesttoken: OC.requestToken, 'Content-Type': 'application/json' },
        body: app && JSON.stringify({ app }),
      })
      return response.json()
    },
    [method, app, query],
  )

/** Waits until the scores of the page's person are exactly $scores. */
const expectScores = (page, scores) => expect.poll(() => ask(page, 'GET')).toEqual(scores)

/** Opens the address of $app and waits until the scores of the page's person are exactly $scores. */
async function openApp(page, app, scores) {
  await page.goto(`/apps/${app}/`)
  await expectScores(page, scores)
}

/** Writes over the week that $person's scores were last brought up to date in what $change makes of it. */
function changeWeek(person, change) {
  const saved = JSON.parse(occ('user:setting', person, 'side_menu', 'use-scores'))
  occ('user:setting', person, 'side_menu', 'use-scores', JSON.stringify({ ...saved, week: change(saved.week) }))
}

for (const [layout, setting] of layouts) {
  test(`with the ${layout}, an app opened from the menu and one from a direct link count one use each`, async ({ page, newPerson, setSetting }) => {
    if (setting) {
      setSetting(setting, '1')
    }
    await signIn(page, newPerson(), password)
    await expectScores(page, { dashboard: 1 })
    await (await openMenu(page)).getByRole('link', { name: 'Fotos' }).click()
    await page.waitForURL('**/apps/photos/**')
    await expectScores(page, { dashboard: 1, photos: 1 })
    await openApp(page, 'files', { dashboard: 1, photos: 1, files: 1 })
  })
}

test('reloading an app and moving inside it are the same use, and coming back from another app is a new one', async ({ page, newPerson }) => {
  await signIn(page, newPerson(), password)
  await openApp(page, 'files', { dashboard: 1, files: 1 })
  await page.reload()
  await page.goto('/apps/files/recent')
  await page.goto('/settings/user')
  await page.goto('/settings/user/side_menu')
  await page.goto('/apps/files/')
  // An extra use of Archivos would be in the scores by the time that of the next app is.
  await openApp(page, 'dashboard', { dashboard: 2, files: 1 })
  await page.goBack()
  await expectScores(page, { dashboard: 2, files: 2 })
})

test('a page that the browser brings back whole counts its app', async ({ page, newPerson }) => {
  await signIn(page, newPerson(), password)
  await openApp(page, 'files', { dashboard: 1, files: 1 })
  // Chromium keeps no whole page under Playwright: this is the event with which it brings one
  // back, in a tab that has counted another app since.
  await page.evaluate(() => {
    sessionStorage.clear()
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expectScores(page, { dashboard: 1, files: 2 })
})

test('each person has their own scores, and an administrator reads only their own', async ({ page, browser, newPerson }) => {
  const person = newPerson()
  const administrator = newPerson()
  occ('group:adduser', 'admin', administrator)
  await signIn(page, person, password)
  await openApp(page, 'files', { dashboard: 1, files: 1 })

  const other = await browser.newPage()
  await signIn(other, administrator, password)
  await openApp(other, 'photos', { dashboard: 1, photos: 1 })
  expect(await ask(other, 'GET', undefined, `?userId=${person}&user=${person}`)).toEqual({ dashboard: 1, photos: 1 })
  await other.close()

  await expectScores(page, { dashboard: 1, files: 1 })
})

test('the next person who signs in on the same tab starts anew', async ({ page, context, newPerson }) => {
  await signIn(page, newPerson(), password)
  await expectScores(page, { dashboard: 1 })
  await context.clearCookies()
  await signIn(page, newPerson(), password)
  await expectScores(page, { dashboard: 1 })
})

test('an app opened once today scores more than one opened three times eight weeks ago', async ({ page, newPerson }) => {
  const person = newPerson()
  await signIn(page, person, password)
  await openApp(page, 'photos', { dashboard: 1, photos: 1 })
  await openApp(page, 'dashboard', { dashboard: 2, photos: 1 })
  await openApp(page, 'photos', { dashboard: 2, photos: 2 })
  await openApp(page, 'dashboard', { dashboard: 3, photos: 2 })
  await openApp(page, 'photos', { dashboard: 3, photos: 3 })

  changeWeek(person, (week) => week - 8)
  // Eight weeks at 0.84 leave 3 uses in 0.7436.
  const old = expect.closeTo(0.7436, 4)
  await openApp(page, 'files', { dashboard: old, photos: old, files: 1 })
  await openApp(page, 'activity', { dashboard: old, photos: old, files: 1, activity: 1 })
})

test('a saved week that is still to come changes no score, and one that cannot be read starts them anew', async ({ page, newPerson }) => {
  const person = newPerson()
  await signIn(page, person, password)
  await expectScores(page, { dashboard: 1 })
  changeWeek(person, (week) => week + 1)
  await openApp(page, 'files', { dashboard: 1, files: 1 })
  changeWeek(person, () => 'unreadable')
  await openApp(page, 'photos', { photos: 1 })
})

test("a request for an app that is not the person's, with no session or with no request token changes nothing", async ({
  page,
  playwright,
  baseURL,
  newPerson,
}) => {
  await signIn(page, newPerson(), password)
  await expectScores(page, { dashboard: 1 })
  occ('app:enable', 'office', '--groups', 'admin')
  try {
    for (const app of ['office', 'settings', 'no-such-app', undefined]) {
      await ask(page, 'POST', app)
    }
  } finally {
    // Enabling alone would leave it to the group: it is enabled already.
    occ('app:disable', 'office')
    occ('app:enable', 'office')
  }
  const use = { data: { app: 'files' } }
  const nobody = await playwright.request.newContext({ baseURL })
  expect((await nobody.post('/apps/side_menu/use', use)).status()).toBe(401)
  expect((await nobody.get('/apps/side_menu/use')).status()).toBe(401)
  await nobody.dispose()
  expect((await page.request.post('/apps/side_menu/use', use)).status()).toBe(412)
  await expectScores(page, { dashboard: 1 })

  await ask(page, 'POST', 'files')
  await expectScores(page, { dashboard: 1, files: 1 })
})

test('with the request blocked, the app and the menu work and no error is shown', async ({ page, newPerson }) => {
  const errors = []
  const blocked = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (request) => {
    if (request.url().endsWith('/apps/side_menu/use')) {
      blocked.push(request.postDataJSON().app)
    }
  })
  await page.route('**/apps/side_menu/use', (route) => route.abort())
  await signIn(page, newPerson(), password)
  await (await openMenu(page)).getByRole('link', { name: 'Archivos' }).click()
  await expect(page.getByRole('button', { name: 'Nuevo' })).toBeVisible()
  await openMenu(page)
  await expect.poll(() => blocked).toEqual(['dashboard', 'files'])
  await expect(page.locator('.toastify')).toHaveCount(0)
  expect(errors).toEqual([])
})

test("with the administrator's configuration forced, uses still count", async ({ page, newPerson, setSetting }) => {
  setSetting('force', '1')
  await signIn(page, newPerson(), password)
  await openApp(page, 'files', { dashboard: 1, files: 1 })
})

test('while the person has the menu off, nothing counts', async ({ page, newPerson }) => {
  const person = newPerson()
  occ('user:setting', person, 'side_menu', 'enabled', '0')
  await signIn(page, person, password)
  await page.goto('/apps/photos/')
  await expect(page.locator('#header .app-menu')).toBeVisible()
  await expect(menuButton(page)).toHaveCount(0)
  await expectScores(page, {})
  occ('user:setting', person, 'side_menu', 'enabled', '1')
  await openApp(page, 'files', { files: 1 })
})
