// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios from '@nextcloud/axios'
import { generateUrl } from '@nextcloud/router'
import { getActiveAppId } from './app.js'

const lastUse = 'side_menu-last-use'

/** Counts a use of the page's app, unless it is the last one that this tab counted for the same person. */
const countUse = async () => {
  const app = getActiveAppId()
  const use = JSON.stringify([window.OC.currentUser, app])

  if (!window.OC.currentUser || !app || sessionStorage.getItem(lastUse) === use) {
    return
  }

  sessionStorage.setItem(lastUse, use)
  await axios.post(generateUrl('/apps/side_menu/use'), { app })
}

/** Counts this page's use, and that of a page which the browser brings back whole. A use that cannot be counted is dropped. */
export const countUses = () => {
  const count = () => countUse().catch(() => {})

  count()
  window.addEventListener('pageshow', count)
}
