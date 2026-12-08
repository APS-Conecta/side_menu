# side_menu

The suite's side menu, as a vendored fork of Simon Vieille's Custom menu. This glossary fixes
the words.

**Vendored fork**:
An app whose source of truth is a tarball we fetched and now own: upstream's 6.2.0, which
this repo carries with APS's own `lib/` changes. Upstream is reachable at gitnet.fr (its API
measured 2026-12-08 18:02 UTC); 6.2.0, its newest release, is merged here. Not a git fork —
the repo's history starts at the tarball, not at upstream's commits — and not a store app: the
bytes are ours to change, released from this repo.
_Avoid_: mirror (this repo changes, not reflects), fork of record

**Shipped bundle**:
The `js/` directory, committed. Upstream's tarball carries it built and carries no build
manifest, so the release ships those bytes instead of building them; the shared workflow
accepts it only for this repo's `shipped-bundle: true`, and never beside a `package.json`.
_Avoid_: committed bundle, vendored dist

**The freeze**:
The period from 2026-08-13 during which the suite carried the 6.0.1 tarball baked into its
images, while upstream published 6.1.0 (2026-09-07) and 6.2.0 (2026-09-18) at gitnet.fr. The
suite installs Custom menu from the Nextcloud app store (gestion-aio@02cde2f
`aps/provisionador/apps.json:10`), not from this repo's releases, until
APS-Conecta/gestion-aio#199 switches it to this repo's releases.

**Branding as configuration**:
The suite's violet menu background, written by the installer as app configuration
(`background-color` / `background-color-to`) on every install. It survives app updates because
it lives in the database, and it never enters this tree as a patch.
_Avoid_: brand patch, fork customisation
