#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 APS Conecta
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# The browser test in one command: the throwaway instance up, the tests, the instance removed,
# also after a failure. Arguments go to Playwright. A failed run leaves its traces and the
# server's log in test-results/.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

finish() {
	local rc=$?
	if [ "$rc" -ne 0 ]; then
		mkdir -p test-results
		docker compose logs --no-color --timestamps >test-results/server.log 2>&1
	fi
	docker compose down -v
	exit "$rc"
}
trap finish EXIT

docker compose up -d --wait && npx playwright test "$@"
