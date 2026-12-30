# side_menu

The suite's side menu, as a vendored fork of Simon Vieille's Custom menu. This glossary fixes
the words.

**Vendored fork**:
An app whose source of truth is a tarball we fetched and now own: upstream's 6.2.1, which
this repo carries with APS's own `lib/` changes and the build setup of upstream's tag v6.2.1.
Upstream is reachable at gitnet.fr (its API measured 2026-12-08 18:02 UTC). Not a git fork —
the repo's history starts at the tarball, not at upstream's commits — and not a store app: the
bytes are ours to change, released from this repo.
_Avoid_: mirror (this repo changes, not reflects), fork of record

**Bundle**:
The `js/` directory: what the browser loads, built from `src/`. The release builds it before it
packs, and git never holds it.
_Avoid_: compiled assets

**Use**:
Entering an app, from anywhere: the menu, «Inicio», a link or a notification. Moving inside the
app, or reloading it, is the same use. The menu counts each person's uses for that person alone,
and recent weeks count more.

**The freeze**:
The period from 2026-08-13 during which the suite carried the 6.0.1 tarball baked into its
images, while upstream published 6.1.0 (2026-09-07) and 6.2.0 (2026-09-18) at gitnet.fr. The
suite installs Custom menu from this repo's releases (gestion-aio@9c784bf
`aps/provisionador/apps.json:10`, `"source": "fork"`).

**Branding as configuration**:
The suite's violet menu background, written by the installer as app configuration
(`background-color` / `background-color-to`) on every install. It survives app updates because
it lives in the database, and it never enters this tree as a patch.
_Avoid_: brand patch, fork customisation

**Order**:
How the side menu lists a person's apps, one per person: by name or by use. By name, the
person's Nextcloud default app goes first and the rest follow in Spanish order. By use, the default
app stays first, the rest follow by the person's own **Use**, and those used the same go by name.
Each person chooses in the plain side menu, by name until then, also where an administrator forces
the menu's configuration.
