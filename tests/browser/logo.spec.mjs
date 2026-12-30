// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { accessibilityFailures, addApps, centreOf, expect, horizontalLogo, menuButton, openMenu, signIn, test, withTheme } from './support.mjs'

/** With the five apps of a plain Nextcloud, 15. */
const tenMore = Array.from({ length: 10 }, (_, i) => `Sample ${i + 1}`)

const logoOf = (menu) => menu.getByRole('img', { name: 'Logo', exact: true })

/**
 * Checks that the open $menu shows, of its header, the parts in $shown and no other; that those
 * of the first row are inside its 50 px; and that no part covers another, the list or the edge.
 */
async function expectHeader(menu, shown) {
  const firstRow = {
    button: menu.getByRole('button', { name: 'Alternar el menú' }),
    logo: logoOf(menu),
    settings: menu.getByRole('link', { name: 'Ajustes' }),
  }
  const parts = { ...firstRow, search: menu.locator('.cm-search-box'), list: menu.getByRole('list') }
  const boxes = []
  for (const [name, part] of Object.entries(parts)) {
    await expect(part, name).toHaveCount(shown.includes(name) ? 1 : 0)
    if (shown.includes(name)) {
      const box = await part.boundingBox()
      expect(box.x, `${name}: left edge`).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, `${name}: right edge`).toBeLessThanOrEqual(290)
      if (name in firstRow) {
        expect(box.y, `${name}: top of the row`).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height, `${name}: bottom of the row`).toBeLessThanOrEqual(50)
      }
      for (const [other, a] of boxes) {
        const apart = a.x + a.width <= box.x || box.x + box.width <= a.x || a.y + a.height <= box.y || box.y + box.height <= a.y
        expect(apart, `${other} and ${name} do not overlap`).toBe(true)
      }
      boxes.push([name, box])
    }
  }
  expect(await accessibilityFailures(menu.page(), '#side-menu')).toEqual([])
}

test("the theme's image is the logo, beside the menu button, and opens the logo's link", async ({ page }) => {
  await withTheme(horizontalLogo(), async () => {
    await signIn(page)
    await page.goto('/apps/photos/')
    const menu = await openMenu(page)
    await expect(logoOf(menu)).toHaveAttribute('src', '/themes/sample/apps/side_menu/img/logo-horizontal.svg')
    await expectHeader(menu, ['button', 'logo', 'search', 'list'])
    const { x, width, height } = await logoOf(menu).boundingBox()
    expect(x).toBe(48)
    expect(height).toBe(36)
    expect(width).toBeCloseTo(163, 0)
    await logoOf(menu).click()
    await expect(page).toHaveURL(/\/apps\/dashboard\//)
  })
})

test('a wide image takes the room that the settings button leaves, and keeps its shape', async ({ page, setSetting }) => {
  setSetting('show-settings', '1')
  await withTheme(horizontalLogo(600), async () => {
    await signIn(page)
    const menu = await openMenu(page)
    await expectHeader(menu, ['button', 'logo', 'settings', 'search', 'list'])
    const { width, height } = await logoOf(menu).boundingBox()
    expect(width).toBeGreaterThan(163)
    expect(width / height).toBeCloseTo(600 / 38, 0)
  })
})

test("with no such image, the logo is theming's, in the same row", async ({ page }) => {
  await signIn(page)
  const menu = await openMenu(page)
  await expect(logoOf(menu)).toHaveAttribute('src', /^\/core\/img\/logo\/logo\.svg/)
  await expectHeader(menu, ['button', 'logo', 'search', 'list'])
  expect((await logoOf(menu).boundingBox()).x).toBe(48)
})

test('the logo has no link when the administrator takes it away', async ({ page, setSetting }) => {
  setSetting('add-logo-link', '0')
  await signIn(page)
  const menu = await openMenu(page)
  await expect(logoOf(menu)).toBeVisible()
  await expect(menu.getByRole('link').filter({ has: logoOf(page) })).toHaveCount(0)
})

test("the person's picture wins over the theme's image", async ({ page, setSetting }) => {
  setSetting('use-avatar', '1')
  await withTheme(horizontalLogo(), async () => {
    await signIn(page)
    const menu = await openMenu(page)
    await expect(logoOf(menu)).toHaveAttribute('src', /\/avatar\/sample-person\//)
    await expectHeader(menu, ['button', 'logo', 'search', 'list'])
  })
})

for (const [state, settings, shown] of [
  ['the logo hidden', { 'display-logo': '0' }, ['button', 'search', 'list']],
  ['the settings button on', { 'show-settings': '1' }, ['button', 'logo', 'settings', 'search', 'list']],
  ['the settings button on and the logo hidden', { 'show-settings': '1', 'display-logo': '0' }, ['button', 'settings', 'search', 'list']],
  ['the search box off', { 'show-search-form': '0' }, ['button', 'logo', 'list']],
  ['no button, as the menu opens on hover', { 'opener-hover': '1', 'show-settings': '1' }, ['logo', 'settings', 'search', 'list']],
]) {
  test(`the header holds with ${state}`, async ({ page, setSetting }) => {
    for (const [key, value] of Object.entries(settings)) {
      setSetting(key, value)
    }
    await signIn(page)
    const menu = await openMenu(page, () => page.keyboard.press('Control+o'))
    await expectHeader(menu, shown)
    expect((await menu.getByRole('list').boundingBox()).y).toBe(94)
    if (shown.includes('settings')) {
      const { x, width } = await menu.getByRole('link', { name: 'Ajustes' }).boundingBox()
      expect(x + width).toBe(282)
    }
  })
}

test('the always visible menu has a strip with its button and no logo, and a whole header when open', async ({ page, setSetting }) => {
  setSetting('always-displayed', '1')
  setSetting('show-settings', '1')
  await signIn(page)
  const menu = page.locator('#side-menu')
  const button = menu.getByRole('button', { name: 'Alternar el menú' })
  await expect(menu.getByRole('listitem').first()).toBeVisible()
  expect((await menu.boundingBox()).width).toBe(50)
  await expect(logoOf(menu)).toHaveCount(0)
  await expect(menu.getByRole('link', { name: 'Ajustes' })).toHaveCount(0)
  const closed = await centreOf(button)
  await button.click()
  await expectHeader(menu, ['button', 'settings', 'search', 'list'])
  expect(await centreOf(button)).toEqual(closed)
})

test('beside a scrollbar the strip shows whole icons, and they keep their height when the menu opens', async ({ playwright, baseURL, setSetting }) => {
  setSetting('always-displayed', '1')
  // Headless Chromium hides the scrollbars, so this test has a browser of its own.
  const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })
  try {
    const page = await browser.newPage({ baseURL, locale: 'es-CL', viewport: { width: 1280, height: 400 } })
    await addApps(page, tenMore)
    await signIn(page)
    const menu = page.locator('#side-menu')
    const apps = menu.getByRole('listitem')
    await expect(apps).toHaveCount(15)
    const list = await menu
      .getByRole('list')
      .evaluate((element) => ({ right: element.getBoundingClientRect().left + element.clientWidth, scrollbar: element.offsetWidth - element.clientWidth }))
    expect(list.scrollbar).toBeGreaterThan(0)
    for (const app of await apps.all()) {
      const icon = await app.locator('img').boundingBox()
      const link = await app.getByRole('link').boundingBox()
      expect(icon.width).toBe(20)
      expect(icon.x).toBeGreaterThanOrEqual(link.x)
      expect(icon.x + icon.width).toBeLessThanOrEqual(Math.min(link.x + link.width, list.right))
    }

    const heights = async () => Promise.all((await apps.all()).map(async (app) => (await app.locator('img').boundingBox()).y))
    const closed = await heights()
    await menu.getByRole('button', { name: 'Alternar el menú' }).click()
    await expect(menu.getByRole('textbox')).toBeVisible()
    expect(await heights()).toEqual(closed)
  } finally {
    await browser.close()
  }
})

test('at 1280 × 720 the first of 15 apps starts 94 px from the top and the last is in view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await addApps(page, tenMore)
  await signIn(page)
  const menu = await openMenu(page)
  const apps = menu.getByRole('listitem')
  await expect(apps).toHaveCount(15)
  const { x, y, width, height } = await apps.first().boundingBox()
  expect({ x, y, width, height }).toEqual({ x: 8, y: 94, width: 274, height: 40 })
  await expect(apps.last()).toBeInViewport({ ratio: 1 })
  expect(await menu.getByRole('list').evaluate((list) => list.scrollHeight - list.clientHeight)).toBe(0)
})

test('at 360 × 740 the header and the list show', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await addApps(page, tenMore)
  await signIn(page)
  const menu = await openMenu(page)
  await expectHeader(menu, ['button', 'logo', 'search', 'list'])
  await expect(menu.getByRole('listitem').first()).toBeInViewport({ ratio: 1 })
})

test('the menu button stays in its place when the menu opens', async ({ page }) => {
  await signIn(page)
  const closed = await centreOf(menuButton(page))
  const menu = await openMenu(page)
  expect(await centreOf(menu.getByRole('button', { name: 'Alternar el menú' }))).toEqual(closed)
})

test("the current app stands out, in the administrator's colour when there is one", async ({ page, setSetting }) => {
  await signIn(page)
  await page.goto('/apps/photos/')
  const current = async () => (await openMenu(page)).getByRole('listitem').filter({ hasText: 'Fotos' })
  const app = await current()
  const others = page.locator('#side-menu').getByRole('listitem').filter({ hasNotText: 'Fotos' }).getByRole('link')
  await expect(others.first()).toBeFocused()
  await expect(others.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await others.last().hover()
  await expect(others.last()).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.1)')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(others.first()).toBeFocused()
  await expect(others.first()).not.toHaveCSS('outline-style', 'none')
  await expect(app).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.14)')
  await expect(app).toHaveCSS('border-radius', '8px')
  await expect(app.getByRole('link')).toHaveCSS('font-weight', '700')

  setSetting('current-app-background-color', '#123456')
  setSetting('dark-mode-current-app-background-color', '#123456')
  await page.reload()
  await expect(await current()).toHaveCSS('background-color', 'rgb(18, 52, 86)')
})
