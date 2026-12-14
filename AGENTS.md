<!-- aps-agent-rules: start 683480799c1ec8bc422e3ac1b5788e418bba62ff; generated, edit in APS-Conecta/.github -->
<!-- SPDX-FileCopyrightText: 2026 APS Conecta -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# AGENTS.md: APS-Conecta/side_menu

These shared rules are written once in APS-Conecta/.github. The rules of this repo alone sit under "This repo", below the block.

- Language: code, identifiers, comments, tests, commits, PRs and issues are English. Text a person reads is Spanish (es-CL) in «tú». Domain terms keep the spelling `CONTEXT.md` gives them.
- Names: a shipped table, column, route, operation id or API field is never renamed; anything else is renamed only in code the change already touches.
- Change: the smallest change that fixes the root cause. DRY, KISS, YAGNI, SOLID.
- Gate: before a PR, run what CI runs (the "This repo" section lists the commands). A step not run is named in the PR, never reported as passed. Never weaken a gate; fix the input.
- Never hand-edit lockfiles, generated files, or dependency lists outside a ticket that names the dependency.
- One ticket per PR, holding every change its description claims; under 50 lines of hand-written source (generated output and upstream syncs excluded).
- Commits and PR titles: English Conventional Commits; trailer `Assisted-by: <agent>:<model>`; author = the identity of `main`'s commits; no `Signed-off-by`; never force-push `main`.
- New files carry SPDX headers (`2026 APS Conecta`, `AGPL-3.0-or-later`).
- Secrets never appear on a command line or in a log.
- Security work starts with the repo's threat model when it has one.
- Cross-repo citations: `APS-Conecta/<repo>#N` and `<repo>#ADR-NNNN`.
- Agent skills: issues on GitHub (`APS-Conecta/side_menu`) through `gh`, see `docs/agents/issue-tracker.md`; canonical triage labels, see `docs/agents/triage-labels.md`; `CONTEXT.md` plus `docs/adr/`, see `docs/agents/domain.md`.
- `docs/agents/` and `.github/workflows/aps-agent-rules.yml` are rendered with this block from APS-Conecta/.github: edit them there.
<!-- aps-agent-rules: end -->

## This repo

# AGENTS.md — side_menu

## What this repo is

A **vendored fork**: side_menu ("Custom menu"), Simon Vieille's Nextcloud app, carried from
upstream's AGPL 6.2.0 tarball. Upstream is reachable at gitnet.fr (`deblan/side_menu`); 6.2.0,
its newest release (its API measured 2026-12-08 18:02 UTC), is merged here. This repo carries
upstream 6.2.0 plus APS's own `lib/` changes (6.2.1). There is no build manifest and
nothing here is built: the `js/` bundle ships as committed bytes (the shared release workflow's
one `shipped-bundle` caller), `src/` is upstream's 6.2.0 frontend source, byte for byte as its
tarball carries it, kept for reading, and the release tarball is the packer's default excludes
over this tree.

- Change the app by committing to this tree; the suite installs Custom menu from the
  Nextcloud app store, not from this repo's releases (gestion-aio@02cde2f
  `aps/provisionador/apps.json:10`), until APS-Conecta/gestion-aio#199 switches it to this
  repo's releases. Branding (the violet background) is configuration
  the installer writes — `occ config:app:set side_menu background-color` — never a patch here.
- Never add a `package.json`: it would turn the shipped bundle into a lie, and the packer
  refuses it beside `shipped-bundle`.
- `src/` must stay upstream's 6.2.0 bytes while nothing builds it: an edit there never reaches
  the shipped bundle.
- Never add `appinfo/signature.json`: a release never carries an upstream code signature. The
  packer's default excludes drop it from this repo's tarball (APS-Conecta/.github@064711d
  `scripts/pack-app.sh:72`), and the packer refuses a tarball that still carries one
  (`scripts/pack-app.sh:115-116`).
- The tag must equal `v` + the `<version>` in `appinfo/info.xml`, dotted numbers, monotonically
  increasing (the release workflow marks a release latest only when its tag sorts highest by
  version, APS-Conecta/.github@064711d `.github/workflows/app-release.yml:180-182`).

## Agent skills

### Issue tracker

GitHub Issues on `APS-Conecta/side_menu`, via the `gh` CLI.

### Domain docs

[`CONTEXT.md`](CONTEXT.md) for the vocabulary.
