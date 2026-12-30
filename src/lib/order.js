// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

import { compareText } from '../aps/filters.js'

/** The apps by name, in Spanish order; the one whose id is `first`, when given, goes before them. */
export const orderApps = (apps, first) => [...apps].sort((a, b) => (b.id === first) - (a.id === first) || compareText(a.name, b.name))
