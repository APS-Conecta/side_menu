# AGENTS.md — side_menu

## What this repo is

A **vendored fork**: side_menu ("Custom menu"), Simon Vieille's Nextcloud app, seeded from
upstream's AGPL 6.0.1 tarball. Upstream is reachable at gitnet.fr (`deblan/side_menu`, its API
measured 2026-12-08 05:25 UTC) and lists 6.1.0 and 6.2.0 after 6.0.1; neither is merged here.
This repo carries upstream 6.0.1's frontend plus APS's own `lib/` changes (6.0.2). There is no
build manifest and nothing here is built: the `js/` bundle ships as committed bytes (the shared
release workflow's one `shipped-bundle` caller), `src/` is upstream's 6.0.1 frontend source,
byte for byte as its tarball carries it, kept for reading, and the release tarball is the
packer's default excludes over this tree.

- Change the app by committing to this tree; the suite installs Custom menu from the
  Nextcloud app store, not from this repo's releases (gestion-aio@02cde2f
  `aps/provisionador/apps.json:10`). Branding (the violet background) is configuration
  the installer writes — `occ config:app:set side_menu background-color` — never a patch here.
- Never add a `package.json`: it would turn the shipped bundle into a lie, and the packer
  refuses it beside `shipped-bundle`.
- `src/` must stay upstream's 6.0.1 bytes while nothing builds it: an edit there never reaches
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
