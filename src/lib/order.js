// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { compareText } from '../aps/filters.js'

/**
 * The apps by their score in `scores`, from high to low, and those with the same one, or none, by
 * name in Spanish order; the one whose id is `first`, when given, goes before them.
 */
export const orderApps = (apps, first, scores = {}) =>
  [...apps].sort((a, b) => (b.id === first) - (a.id === first) || (scores[b.id] ?? 0) - (scores[a.id] ?? 0) || compareText(a.name, b.name))
