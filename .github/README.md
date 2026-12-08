# side_menu

Custom Menu, el menú lateral de Nextcloud de Simon Vieille, continuado como repositorio propio sobre su versión 6.2.0.

[![Estado de CI](https://github.com/APS-Conecta/side_menu/actions/workflows/release.yml/badge.svg)](https://github.com/APS-Conecta/side_menu/actions/workflows/release.yml)
[![Última versión](https://img.shields.io/github/v/release/APS-Conecta/side_menu)](https://github.com/APS-Conecta/side_menu/releases/latest)
[![Licencia AGPL-3.0-or-later](https://img.shields.io/badge/licencia-AGPL--3.0--or--later-blue)](https://github.com/APS-Conecta/side_menu/blob/main/LICENSE)

![Menú lateral de Custom Menu en Nextcloud](https://aps-conecta.github.io/documentation/_images/side_menu.png)

## Qué hace

- Cambia la presentación del menú principal de Nextcloud: un panel a la izquierda, con o sin categorías, o un menú grande en la parte superior.
- En las Configuraciones de administración se eligen la presentación del menú, sus colores (`background-color` y `background-color-to`) y las aplicaciones del menú superior; cada persona puede desactivar el menú, ordenar sus aplicaciones y elegir las del menú superior, salvo cuando la administración fuerza su configuración (`force`).
- Respecto del original 6.2.0, los 17 archivos PHP de `lib/` declaran tipos estrictos (`declare(strict_types=1)`) y las 19 llamadas a `in_array` comparan en modo estricto.
- Respecto del original, se publica como versión firmada de este repositorio, verificable con la clave pública de aplicaciones de la suite (`apps.pub`) y sin `appinfo/signature.json`; el `js/` publicado es el del original 6.2.0, sin cambios, porque nada lo compila.

## Estructura

```text
side_menu/
├── .github/      flujo de publicación (release.yml) y esta página
├── appinfo/      manifiesto de la aplicación (info.xml)
├── docs/         README del original, tal como venía en su paquete 6.2.0
├── img/          íconos de la aplicación
├── js/           interfaz compilada del original 6.2.0, que se publica tal como está
├── l10n/         traducciones de la interfaz
├── lib/          servidor en PHP: controladores, servicios y ajustes
├── screenshots/  capturas del original
├── src/          fuente de la interfaz del original 6.2.0, la misma versión que js/; no se publica
├── templates/    plantillas PHP de la hoja de estilos y de los formularios de ajustes
├── vendor/       biblioteca html5sortable, tal como venía en el paquete del original
├── AGENTS.md     reglas de trabajo para agentes, en inglés
├── CHANGELOG.md  registro de cambios de este repositorio y del original
├── CONTEXT.md    glosario del dominio, en inglés
└── LICENSE       texto de la licencia AGPL-3.0
```

## Requisitos

- Nextcloud 34 o 35, las versiones que admite `appinfo/info.xml`, con PHP 8.1 a 8.5.
- Para instalar a mano: `curl`, `signify-openbsd`, `sha256sum` y `tar`.
- Para empaquetar: `bash`, `git`, `python3`, `rsync`, `tar`, `gzip` y `sha256sum`, que usa el empaquetador de la organización.

## Instalación

**En la suite:** [gestion-aio](https://github.com/APS-Conecta/gestion-aio) instala Custom Menu desde la tienda de aplicaciones de Nextcloud, no desde este repositorio, y le aplica el morado de la marca; [gestion-aio#199](https://github.com/APS-Conecta/gestion-aio/issues/199) cambia esa instalación a las versiones de este repositorio.

**En un Nextcloud 34 o 35 existente**, desde la última versión firmada de este repositorio:

```bash
base=https://github.com/APS-Conecta/side_menu/releases/latest/download
curl -fsSL -O "$base/side_menu.tar.gz" -O "$base/info.xml" -O "$base/SHA256SUMS" -O "$base/SHA256SUMS.minisig"
curl -fsSL -O https://raw.githubusercontent.com/APS-Conecta/gestion-aio/main/aps/provisionador/apps.pub
signify-openbsd -V -p apps.pub -m SHA256SUMS -x SHA256SUMS.minisig
sha256sum -c SHA256SUMS
nc=/var/www/nextcloud    # la carpeta de Nextcloud
sudo tar -xzf side_menu.tar.gz -C "$nc/apps"
sudo chown -R www-data:www-data "$nc/apps/side_menu"
sudo -u www-data php "$nc/occ" app:enable side_menu
```

## Inicio rápido de desarrollo

1. Clonar el repositorio: `git clone https://github.com/APS-Conecta/side_menu.git`.
2. Entrar en el clon: `cd side_menu`.
3. Leer el commit del flujo compartido que fija `release.yml`: `pin=$(grep -o 'app-release.yml@[0-9a-f]*' .github/workflows/release.yml | cut -d @ -f 2)`.
4. Clonar el empaquetador de la organización en ese commit: `git clone https://github.com/APS-Conecta/.github.git ../aps-github && git -C ../aps-github checkout "$pin"`.
5. Empaquetar la aplicación como lo hace cada pull request, con el `js/` tal como está: `SHIPPED_BUNDLE=1 bash ../aps-github/scripts/pack-app.sh pack side_menu . ../dist`.

## Publicación de versiones

Una versión es una etiqueta `v` más la versión de `appinfo/info.xml`; `.github/workflows/release.yml` la empaqueta, la firma y la publica con el flujo compartido de la organización.

1. Fijar la versión nueva (aquí, 6.2.2) en `appinfo/info.xml`: `sed -i 's|<version>[^<]*</version>|<version>6.2.2</version>|' appinfo/info.xml`.
2. Registrar los cambios de la versión en `CHANGELOG.md` y fusionar el pull request en `main`.
3. Crear y publicar la etiqueta desde `main`; solo un administrador de la organización puede crear una etiqueta `v*` (conjunto de reglas `v-tags-owner-only`):

   ```bash
   git switch main
   git pull
   git tag v6.2.2
   git push origin v6.2.2
   ```

4. Aprobar la ejecución como revisor obligatorio del entorno `release`: el flujo comprueba que la etiqueta coincida con `appinfo/info.xml`, firma `SHA256SUMS` con la clave de aplicaciones, la comprueba contra `apps.pub` de la suite y publica `side_menu.tar.gz`, `info.xml`, `SHA256SUMS` y `SHA256SUMS.minisig`.

## Documentación

- [side_menu](https://aps-conecta.github.io/documentation/desarrollo/side_menu.html): la página del repositorio en el sitio.
- [Novedades de side_menu](https://aps-conecta.github.io/documentation/proyecto/novedades/side_menu.html): los cambios visibles, agrupados por versión.

## Proyecto original

Custom Menu es la aplicación de [Simon Vieille](https://www.deblan.fr/), en [gitnet.fr/deblan/side_menu](https://gitnet.fr/deblan/side_menu), con su [README](https://gitnet.fr/deblan/side_menu/src/branch/master/README.md). Este repositorio lleva el paquete AGPL de la versión 6.2.0 del original, la más reciente que publicó, cuyo README conserva sin cambios en [docs/upstream-README.md](https://github.com/APS-Conecta/side_menu/blob/main/docs/upstream-README.md). Las reglas de este fork están en [AGENTS.md](https://github.com/APS-Conecta/side_menu/blob/main/AGENTS.md), en inglés, y sus cambios propios sobre el paquete original, en [CHANGELOG.md](https://github.com/APS-Conecta/side_menu/blob/main/CHANGELOG.md). La documentación y las traducciones del original siguen en [deblan.gitnet.page](https://deblan.gitnet.page/side_menu_doc/) y en [translate.codeberg.org](https://translate.codeberg.org/projects/custom-menu/application/).

## Licencia

`AGPL-3.0-or-later`, en [LICENSE](https://github.com/APS-Conecta/side_menu/blob/main/LICENSE), como el original. Vea el [aviso legal](https://aps-conecta.github.io/documentation/aviso.html).
