// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { centreOf, expect, horizontalLogo, menuButton, openMenu, signIn, skipLink, test, withTheme } from './support.mjs'

/** The focus ring that the suite's theme draws on every element. */
const suiteRing = {
  'core/css/server.css': ':focus-visible:not(#_) { outline: 3px solid var(--color-primary-element) !important; outline-offset: 2px !important }',
}

const white = 'rgb(255, 255, 255)'

/** The frame that $locator shows around its element, and what cuts it: the sides of the elements that clip it, and of the menu. */
const ringOf = (locator) =>
  locator.evaluate((element) => {
    const { outlineStyle, outlineColor, outlineWidth, outlineOffset, boxShadow } = getComputedStyle(element)
    const reach = parseFloat(outlineWidth) + parseFloat(outlineOffset)
    // The ring of the logo's link goes around its image, which is higher than the link.
    const { top, left, bottom, right } = (element.querySelector(':scope > img[alt=Logo]') ?? element).getBoundingClientRect()
    const cuts = []
    for (let parent = element.parentElement; parent; parent = parent.id === 'side-menu' ? null : parent.parentElement) {
      if (parent.id === 'side-menu' || getComputedStyle(parent).overflow !== 'visible') {
        const edge = parent.getBoundingClientRect()
        if (top - reach < edge.top || left - reach < edge.left || bottom + reach > edge.bottom || right + reach > edge.right) {
          cuts.push(parent.className)
        }
      }
    }
    return { style: outlineStyle, colour: outlineColor, boxShadow, cuts }
  })

const wholeRing = { style: 'solid', colour: white, boxShadow: 'none', cuts: [] }

for (const [name, theme] of [
  ["the suite's theme", suiteRing],
  ['no theme', {}],
]) {
  test(`with ${name} the focus in the menu is a whole ring in the menu's text colour, and one frame around the search box`, async ({ page }) => {
    await withTheme({ ...horizontalLogo(), ...theme }, async () => {
      await signIn(page)
      const menu = await openMenu(page, () => page.keyboard.press('Control+o'))
      await expect(menu).toHaveCSS('color', white)
      const search = menu.getByRole('textbox')
      for (const [part, focused] of [
        ['first app', menu.getByRole('listitem').first().getByRole('link')],
        ['order button', menu.getByRole('button', { name: 'Ordenar las aplicaciones' })],
        ['search box', search],
        ['logo', menu.getByRole('link', { name: 'Logo', exact: true })],
      ]) {
        await expect(focused, part).toBeFocused()
        if (part === 'search box') {
          await expect(search).toHaveCSS('outline-style', 'none')
          await expect.poll(() => ringOf(menu.locator('.cm-search-box'))).toMatchObject({ style: 'solid', colour: white, cuts: [] })
        } else {
          // The menu's links change their colours in 0.2 s.
          await expect.poll(() => ringOf(focused), part).toEqual(wholeRing)
        }
        await page.keyboard.press('Shift+Tab')
      }
    })
  })
}

/** Moves the pointer from below onto $button's edge, which opens the menu, and on to its centre. */
async function hoverButton(page, button) {
  const { x, y } = await centreOf(button)
  await page.mouse.move(x, 300)
  await page.mouse.move(x, y, { steps: 60 })
  await expect(page.locator('#side-menu')).toBeVisible()
  return { x, y }
}

/** Does $press, a click or a tap, and expects that it lands on no link. */
async function expectNoLink(page, press) {
  await page.evaluate(() =>
    document.addEventListener('click', ({ target }) => (window.clickedLink = target.closest('a') !== null), { once: true, capture: true }),
  )
  await press()
  await expect.poll(() => page.evaluate(() => window.clickedLink)).toBe(false)
}

/** Clicks where the pointer is, without moving it. */
const click = async (page) => {
  await page.mouse.down()
  await page.mouse.up()
}

for (const position of ['before', 'after']) {
  test(`with opening on hover, a click on the menu button ${position} Nextcloud's logo stays on the page, and one on the menu's logo opens its link`, async ({
    page,
    setSetting,
  }) => {
    setSetting('opener-hover', '1')
    setSetting('opener-position', position)
    await withTheme(horizontalLogo(), async () => {
      await signIn(page)
      await page.goto('/apps/files')
      await hoverButton(page, menuButton(page))
      await expectNoLink(page, () => click(page))
      const { x, y, width } = await page.locator('#side-menu').getByRole('img', { name: 'Logo', exact: true }).boundingBox()
      await page.mouse.move(x + width - 5, y + 15, { steps: 5 })
      await click(page)
      await expect(page).toHaveURL(/\/apps\/dashboard\//)

      // The logo is also in the button's place for somebody who comes back to it.
      await page.goto('/apps/files')
      const place = await hoverButton(page, menuButton(page))
      await page.mouse.move(place.x, 200, { steps: 5 })
      await page.mouse.move(place.x, place.y, { steps: 5 })
      await click(page)
      await expect(page).toHaveURL(/\/apps\/dashboard\//)
    })
  })
}

test("with opening on hover, a tap on the menu button after Nextcloud's logo stays on the page", async ({ browser, baseURL, setSetting }) => {
  setSetting('opener-hover', '1')
  setSetting('opener-position', 'after')
  await withTheme(horizontalLogo(), async () => {
    const page = await browser.newPage({ baseURL, locale: 'es-CL', hasTouch: true, isMobile: true, viewport: { width: 1280, height: 720 } })
    await signIn(page)
    await page.goto('/apps/files')
    await expect(menuButton(page)).toBeVisible()
    const { x, y } = await centreOf(menuButton(page))
    await expectNoLink(page, () => page.touchscreen.tap(x, y))
    await expect(page.locator('#side-menu')).toBeVisible()
    await expect(page).toHaveURL(/\/apps\/files/)

    // The second tap in the same place begins on the menu's logo.
    await page.touchscreen.tap(x, y)
    await expect(page).toHaveURL(/\/apps\/dashboard\//)
    await page.close()
  })
})

test('with opening on a click, the logo that comes up under the pointer opens its link', async ({ page, setSetting }) => {
  setSetting('opener-position', 'after')
  await withTheme(horizontalLogo(), async () => {
    await signIn(page)
    await page.goto('/apps/files')
    await openMenu(page)
    await click(page)
    await expect(page).toHaveURL(/\/apps\/dashboard\//)
  })
})

test('with opening on hover, Escape gives the focus back to the field that had it', async ({ page, setSetting }) => {
  setSetting('opener-hover', '1')
  await signIn(page)
  await page.goto('/settings/user')
  const earlier = page.getByRole('textbox', { name: 'Cargo' })
  const menu = await openMenu(page, async () => {
    await earlier.focus()
    await page.keyboard.press('Control+o')
  })
  await page.keyboard.press('Escape')
  await expect(earlier).toBeFocused()

  const field = page.getByRole('textbox', { name: 'Ubicación' })
  await field.focus()
  await hoverButton(page, menuButton(page))
  await expect(field).toBeFocused()
  await menu.getByRole('textbox').click()
  await expect(menu.getByRole('textbox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(field).toBeFocused()
})

test('the pointer over a strip that the keyboard opened does not change where the focus returns', async ({ page, setSetting }) => {
  setSetting('opener-hover', '1')
  setSetting('always-displayed', '1')
  await signIn(page)
  const menu = page.locator('#side-menu')
  const firstApp = menu.getByRole('listitem').first().getByRole('link')
  await expect(firstApp).toBeVisible()
  await page.mouse.move(1000, 600)
  await skipLink(page).focus()
  await page.keyboard.press('Control+o')
  await expect(firstApp).toBeFocused()
  await firstApp.hover()
  await page.keyboard.press('Escape')
  await expect(skipLink(page)).toBeFocused()
})
