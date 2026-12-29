<!-- aps-agent-rules: start f55540fc5da9596de29fe4dbb6eaa3faaa0cceb9; generated, edit in APS-Conecta/.github -->
<!-- SPDX-FileCopyrightText: 2026 APS Conecta -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# AGENTS.md: APS-Conecta/side_menu

These shared rules are written once in APS-Conecta/.github. The rules of this repo alone sit under "This repo", below the block.

- Language: code, identifiers, comments, tests, commits, PRs and issues are English. Text a person reads is Spanish (es-CL) in «tú». Domain terms keep the spelling `CONTEXT.md` gives them.
- Names: a shipped table, column, route, operation id or API field is never renamed; anything else is renamed only in code the change already touches.
- Change: the smallest change that fixes the root cause. DRY, KISS, YAGNI, SOLID.
- Gate: before a PR, run what CI runs (the "This repo" section lists the commands). A step not run is named in the PR, never reported as passed. Never weaken a gate; fix the input.
- Never hand-edit lockfiles, generated files, or dependency lists outside a ticket that names the dependency.
- One ticket per PR, holding every change its description claims; under 50 added lines of hand-written source (deleted lines don't count; generated output, upstream syncs and text-only rewrites excluded). A text-only rewrite changes only text a person reads (strings, prose and the tests that assert that text), never logic, names or structure.
- Commits and PR titles: English Conventional Commits; trailer `Assisted-by: <agent>:<model>`; author = the identity of `main`'s commits; no `Signed-off-by`; never force-push `main`.
- New files carry SPDX headers (`2026 APS Conecta`, `AGPL-3.0-or-later`).
- Secrets never appear on a command line or in a log.
- Security work starts with the repo's threat model when it has one.
- Cross-repo citations: `APS-Conecta/<repo>#N` and `<repo>#ADR-NNNN`.
- Agent skills: issues on GitHub (`APS-Conecta/side_menu`) through `gh`, see `docs/agents/issue-tracker.md`; canonical triage labels, see `docs/agents/triage-labels.md`; `CONTEXT.md` plus `docs/adr/`, see `docs/agents/domain.md`.
- `docs/agents/` and `.github/workflows/aps-agent-rules.yml` are rendered with this block from APS-Conecta/.github: edit them there.
<!-- aps-agent-rules: end -->

## This repo

- Vendored fork of Simon Vieille's side_menu (Custom menu): upstream is gitnet.fr
  `deblan/side_menu`, and the base is its AGPL 6.2.1 tarball plus APS's own `lib/` changes. The
  build setup is upstream's at tag v6.2.1 (commit 07493d02a820e124edca4492b6d930627ea55567):
  `package.json`, whose `engines` APS sets, `package-lock.json`, where APS updates packages
  that `npm audit` flags, `webpack.config.js`, `webpack.rules.js`, `.eslintrc.js` and
  `.prettierrc.json`.
- Gate: the jobs a pull request runs in `.github/workflows/ci.yml`,
  `.github/workflows/release.yml`, `.github/workflows/browser.yml`, `.github/workflows/aps-agent-rules.yml` and `.github/workflows/aps-loading-check.yml`; a job that calls a reusable workflow (`uses:`) runs
  that workflow's steps at its pinned commit, with the inputs under `with:`.
- Browser test: `npm test --prefix tests/browser` starts a throwaway Nextcloud 34 with this tree's
  app, runs the Playwright tests of `tests/browser` and removes the instance. It needs Docker, a
  built `js/` and the two setup steps that `.github/workflows/browser.yml` runs in that folder.
  `SIDE_MENU_BROWSER_PORT` changes the instance's port, 8098. What the tests share is in
  `tests/browser/support.mjs`.
- Change the app by committing to this tree: the suite installs Custom menu from this repo's
  releases (APS-Conecta/gestion-aio@9c784bf `aps/provisionador/apps.json:10`). Branding (the
  violet background) is configuration the installer writes —
  `occ config:app:set side_menu background-color` — never a patch here.
- Never commit `js/`: `npm ci --ignore-scripts && npm run build` on Node.js 24 makes it from
  `src/`, the release builds it the same way, and the packer refuses a committed bundle
  (APS-Conecta/.github@064711d `scripts/pack-app.sh:94-95`).
- Never edit `src/aps/`: it is a copy of aps-common's `js/`. Change it in APS-Conecta/aps-common,
  then run `make aps-sync` with that repo's clone beside this one and commit the result.
- Install with `npm ci`, never `npm install`: npm moves locked packages when it rewrites
  upstream's lockfile.
- A new development file at the root needs its line in `.nextcloudignore`, or it ships.
- Never add `appinfo/signature.json`: a release never carries an upstream code signature.
  `.nextcloudignore` drops it from this repo's tarball, and the packer refuses a tarball that
  still carries one (APS-Conecta/.github@064711d `scripts/pack-app.sh:115-116`).
- The tag must equal `v` + the `<version>` in `appinfo/info.xml`, dotted numbers, monotonically
  increasing (the release workflow marks a release latest only when its tag sorts highest by
  version, APS-Conecta/.github@064711d `.github/workflows/app-release.yml:180-182`).
