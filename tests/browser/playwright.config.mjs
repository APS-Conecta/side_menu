// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { execFileSync } from 'node:child_process'
import { defineConfig } from '@playwright/test'

const address = execFileSync('docker', ['compose', 'port', 'nextcloud', '80'], { cwd: import.meta.dirname, encoding: 'utf8' }).trim()

export default defineConfig({
  forbidOnly: !!process.env.CI,
  // One instance: a test that changes a setting changes it for every page.
  workers: 1,
  // A fresh instance is slow to answer its first pages.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: {
    baseURL: `http://${address}`,
    locale: 'es-CL',
    trace: 'retain-on-failure',
  },
})
