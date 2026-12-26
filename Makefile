# SPDX-FileCopyrightText: 2026 APS Conecta
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# src/aps/ is a committed copy of aps-common's JavaScript half. The sibling checkout must exist beside this repo.
APS ?= ../aps-common

.PHONY: aps-sync aps-drift

aps-sync:
	@test -d "$(APS)/js" || { echo "aps-common not found at $(APS) — clone the sibling first"; exit 1; }
	rm -rf src/aps
	mkdir -p src/aps
	git -C "$(APS)" archive HEAD js | tar -x -C src/aps --strip-components=1 --exclude='*.test.js'

# `git status --porcelain`, not diff --exit-code, so a file the package adds or drops is seen.
aps-drift: aps-sync
	@drift="$$(git status --porcelain -- src/aps)"; \
	if [ -n "$$drift" ]; then \
		printf '%s\n' "$$drift"; \
		echo "::error::src/aps is behind aps-common. Run 'make aps-sync' and commit the result."; \
		exit 1; \
	fi
