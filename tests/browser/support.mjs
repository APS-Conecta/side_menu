// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// What the browser tests share.

import { execFileSync } from 'node:child_process'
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
