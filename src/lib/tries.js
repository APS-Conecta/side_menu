// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

/** Runs $attempt at once and, until it answers something truthy, after waits of 2, 5 and 15 seconds. */
export async function tryUntilAnswered(attempt) {
  for (const delay of [0, 2000, 5000, 15000]) {
    await new Promise((resolve) => setTimeout(resolve, delay))
    const answer = await attempt()

    if (answer) {
      return answer
    }
  }

  return null
}
