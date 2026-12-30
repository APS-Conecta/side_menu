// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { accessibilityFailures, expect, signIn, test } from './support.mjs'

// The failures left out of the accessibility check, as the elements of each rule. Neither is about
// a name: the entries of the administrator's navigation are in no list, and a row that does not
// apply to the layout is dimmed.
const leftOut = {
  listitem: '.cm-settings-nav li',
  'color-contrast': '.cm-settings-item--disabled *',
}

/** Checks that $region has $controls, how many of each by role and exact name, and is accessible. A switch has the role «checkbox». */
async function expectNamed(page, region, controls) {
  for (const [role, names] of Object.entries(controls)) {
    for (const [name, count] of Object.entries(names)) {
      await expect(page.locator(region).getByRole(role, { name, exact: true }), `${role} «${name}»`).toHaveCount(count)
    }
  }
  expect(await accessibilityFailures(page, region, leftOut)).toEqual([])
}

test("a person's settings page of the menu names its controls and is accessible", async ({ page }) => {
  await signIn(page)
  await page.goto('/settings/user/side_menu')
  const openIn = page.getByRole('combobox', { name: 'Abrir las aplicaciones en una nueva pestaña', exact: true })
  await openIn.selectOption('Utilizar mi selección')
  await expectNamed(page, '#side-menu-user-settings', {
    checkbox: { 'Activar el menú personalizado': 1 },
    button: { 'Selecciona las aplicaciones (0)': 3, Guardar: 1 },
  })
})

// The administrator's page shows one section at a time.
for (const [section, controls] of Object.entries({
  Global: {
    checkbox: { 'El menú está activado por defecto para los usuarios': 1, 'Forzar esta configuración a todos los usuarios': 1, 'Cargador activado': 1 },
  },
  Panel: {
    checkbox: { 'Mostrar el logotipo': 1, 'Mostrar el formulario de búsqueda': 1 },
    combobox: { Iconos: 1, Textos: 1 },
  },
  Colores: { slider: { 'Color de fondo': 2, Icono: 4 } },
  Abrir: {
    checkbox: { 'Mostrar solo abrir (ocultar logotipo)': 1 },
    combobox: { Abrir: 1, 'Abridor del modo oscuro': 1, Posición: 1 },
  },
  Aplicaciones: { button: { 'Selecciona las aplicaciones (0)': 2 } },
  Categorías: { combobox: { 'Ordenar por': 1 }, button: { Ordenar: 1, Personalizar: 1 } },
  'Menu principal': { button: { 'Selecciona las aplicaciones (0)': 2 } },
  Soporte: {},
})) {
  test(`the section «${section}» of the administrator's page names its controls and is accessible`, async ({ page }) => {
    await signIn(page, 'admin')
    await page.goto('/settings/admin/side_menu')
    await page.locator('.cm-settings-nav').getByRole('link', { name: section, exact: true }).click()
    await expect(page.locator('#side-menu-admin-settings').getByRole('heading', { name: section, exact: true })).toBeVisible()
    await expectNamed(page, '#side-menu-admin-settings', controls)

    if (section === 'Categorías') {
      await page.getByRole('button', { name: 'Personalizar', exact: true }).click()
      const window = '.cm-settings-form-appcategory-modal'
      // The window and its backdrop fade in: until then, its texts lack contrast.
      for (const layer of [window, `${window} .modal-wrapper`]) {
        await expect(page.locator(layer)).toHaveCSS('opacity', '1')
      }
      await expectNamed(page, window, {
        button: { Categorías: 1, Aplicaciones: 1 },
        combobox: { Archivos: 1, Fotos: 1 },
      })
    }
  })
}

test("the administrator's page keeps the menu's own navigation in view while a section scrolls to its end", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await signIn(page, 'admin')
  await page.goto('/settings/admin/side_menu')
  const navigation = page.locator('.cm-settings-nav')
  await navigation.getByRole('link', { name: 'Panel', exact: true }).click()
  const settings = page.locator('#side-menu-admin-settings')
  const save = settings.getByRole('button', { name: 'Guardar', exact: true })
  await expect(save).toBeVisible()
  await expect(save).not.toBeInViewport()

  const firstEntry = navigation.getByRole('link', { name: 'Global', exact: true })
  const { y } = await firstEntry.boundingBox()
  await settings.getByRole('heading', { name: 'Panel', exact: true }).hover()
  await page.mouse.wheel(0, 2000)
  await expect(save).toBeInViewport({ ratio: 1 })
  expect((await firstEntry.boundingBox()).y).toBe(y)
})

for (const [width, height] of [
  [1280, 720],
  [390, 844],
]) {
  test(`the administrator's page shows the whole Ctrl+O line at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await signIn(page, 'admin')
    await page.goto('/settings/admin/side_menu')
    const line = page.getByText('Usa la combinación de teclas Ctrl+o')
    await expect(line).toBeVisible()
    // Each row of the line's text has both its ends on screen, with nothing over them.
    const rows = await line.evaluate((element) => {
      const text = document.createRange()
      text.selectNodeContents(element)
      return [...text.getClientRects()].map(({ left, right, top, bottom }) =>
        [left + 1, right - 1].every((x) => document.elementFromPoint(x, (top + bottom) / 2) === element),
      )
    })
    expect(rows).toContain(true)
    expect(rows).not.toContain(false)
  })
}
