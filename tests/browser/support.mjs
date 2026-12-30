// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// What the browser tests share.

import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { test as base, expect } from '@playwright/test'

const occ = (...args) =>
  execFileSync('docker', ['compose', 'exec', '-T', '--user', 'www-data', 'nextcloud', 'php', 'occ', ...args], { cwd: import.meta.dirname, encoding: 'utf8' })

export { expect }

export const test = base.extend({
  /** Sets one of the menu's administrator settings; after the test it is unset, as on a new instance. */
  setSetting: async ({}, use) => {
    const keys = []
    await use((key, value) => {
      keys.push(key)
      occ('config:app:set', 'side_menu', key, '--value', value)
    })
    keys.forEach((key) => occ('config:app:delete', 'side_menu', key))
  },
})

/**
 * Signs $user in: the sample person (post-installation.sh creates it) or `admin`, whose passwords
 * are their names, or another person with their $password. The page is then their default app.
 */
export async function signIn(page, user = 'sample-person', password = user) {
  await page.goto('/login')
  await page.locator('input[name=user]').fill(user)
  await page.locator('input[name=password]').fill(password)
  await page.locator('button[type=submit]').click()
  await page.waitForURL('**/apps/**')
}

/** The button that the menu adds to the top bar. */
export const menuButton = (page) => page.locator('#header').getByRole('button', { name: 'Alternar el menú' })

/** Opens the menu with its button, or with $open, and answers it once its first app has the focus. */
export async function openMenu(page, open = () => menuButton(page).click()) {
  const menu = page.locator('#side-menu')
  await expect(menuButton(page)).toBeVisible()
  await expect(menu).toBeHidden()
  await open()
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('listitem').first().getByRole('link')).toBeFocused()
  return menu
}

/**
 * The WCAG 2.1 AA failures in $region, a CSS selector, as «rule: element». $leftOut names, by
 * rule, the elements whose failure of that rule has a ticket.
 */
export async function accessibilityFailures(page, region, leftOut = {}) {
  const { violations } = await new AxeBuilder({ page }).include(region).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const failures = []
  for (const { id, nodes } of violations) {
    for (const { target } of nodes) {
      const known = id in leftOut && (await page.locator(target[0]).evaluate((element, selector) => element.matches(selector), leftOut[id]))
      if (!known) {
        failures.push(`${id}: ${target}`)
      }
    }
  }
  return failures
}

export { occ }

/** Each layout of the menu, with the administrator setting that turns it on. */
export const layouts = [
  ['plain side menu', null],
  ['side menu with categories', 'side-with-categories'],
  ['wide menu', 'big-menu'],
]

/** The names of the apps that $menu shows, sorted. */
export const appNames = async (menu) => (await menu.getByRole('listitem').allInnerTexts()).map((name) => name.trim()).sort()

/** Adds an app for each of $names, which a plain Nextcloud lacks, to the menu's list. */
export async function addApps(page, names) {
  await page.route('**/apps/side_menu/nav/items', async (route) => {
    const response = await route.fetch()
    const { items } = await response.json()
    const { apps } = items[0]
    const sample = Object.values(apps)[0]
    for (const name of names) {
      apps[name] = { ...sample, id: name, name }
    }
    await route.fulfill({ response, json: { items } })
  })
}

/** The $layouts and the one whose strip stays in view while the menu is closed. */
export const allLayouts = [...layouts, ['always-visible side menu', 'always-displayed']]

/** The password of each person that `newPerson` creates. */
export const password = 'sample-person'

/**
 * Creates a person with no use of any app. The person stays until run.sh removes the instance: its
 * SQLite fails `occ user:delete` as locked while a page left open still writes.
 */
export function newPerson() {
  const person = `person-${randomUUID()}`
  occ('user:add', '--password-from-env', person)
  return person
}

/** Sends $method to the menu's route of the uses, with Nextcloud's request token, as the page's person. */
export const ask = (page, method, app, query = '') =>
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
export const expectScores = (page, scores) => expect.poll(() => ask(page, 'GET')).toEqual(scores)

/** Opens the address of $app and waits until the scores of the page's person are exactly $scores. */
export async function openApp(page, app, scores) {
  await page.goto(`/apps/${app}/`)
  await expectScores(page, scores)
}

/** Writes over the week that $person's scores were last brought up to date in what $change makes of it. */
export function changeWeek(person, change) {
  const saved = JSON.parse(occ('user:setting', person, 'side_menu', 'use-scores'))
  occ('user:setting', person, 'side_menu', 'use-scores', JSON.stringify({ ...saved, week: change(saved.week) }))
}

/** Runs $script in the instance, as its administrator would on the server. */
const onServer = (script, input = '') => execFileSync('docker', ['compose', 'exec', '-T', 'nextcloud', 'sh', '-c', script], { cwd: import.meta.dirname, input })

/** Runs $body while the instance has a theme of $files, the text of each by its path. */
export async function withTheme(files, body) {
  try {
    for (const [path, text] of Object.entries(files)) {
      onServer(`mkdir -p "$(dirname themes/sample/${path})" && cat > themes/sample/${path}`, text)
    }
    occ('config:system:set', 'theme', '--value', 'sample')
    await body()
  } finally {
    occ('config:system:delete', 'theme')
    onServer('rm -rf themes/sample')
  }
}

/** The file of a theme that has the plain side menu's image, $width × 38. */
export const horizontalLogo = (width = 172) => ({
  'apps/side_menu/img/logo-horizontal.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="38"><rect width="${width}" height="38" rx="8" fill="#fff"/></svg>`,
})

/** The point at the middle of what $locator shows. */
export const centreOf = async (locator) => {
  const { x, y, width, height } = await locator.boundingBox()
  return { x: x + width / 2, y: y + height / 2 }
}

/** The page's first link, which is outside the menu. */
export const skipLink = (page) => page.getByRole('link', { name: 'Saltar al contenido principal' })
