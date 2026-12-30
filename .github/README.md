# side_menu

Custom Menu, el menú lateral de Nextcloud de Simon Vieille, continuado como repositorio propio sobre su versión 6.2.1.

[![Estado de CI](https://github.com/APS-Conecta/side_menu/actions/workflows/release.yml/badge.svg)](https://github.com/APS-Conecta/side_menu/actions/workflows/release.yml)
[![Última versión](https://img.shields.io/github/v/release/APS-Conecta/side_menu)](https://github.com/APS-Conecta/side_menu/releases/latest)
[![Licencia AGPL-3.0-or-later](https://img.shields.io/badge/licencia-AGPL--3.0--or--later-blue)](https://github.com/APS-Conecta/side_menu/blob/main/LICENSE)

![Menú lateral de Custom Menu en Nextcloud](https://aps-conecta.github.io/documentation/_images/side_menu.png)

## Qué hace

- Cambia la presentación del menú principal de Nextcloud: un panel a la izquierda, con o sin categorías, o un menú grande en la parte superior.
- En las Configuraciones de administración se eligen la presentación del menú, sus colores (`background-color` y `background-color-to`) y las aplicaciones del menú superior; cada persona puede desactivar el menú y elegir las del menú superior, salvo cuando la administración fuerza su configuración (`force`). En el menú lateral sin categorías, cada persona ordena además las aplicaciones «Por nombre» o «Más usadas», también con la configuración forzada.
- Respecto del original 6.2.1, los 19 archivos PHP de `lib/` declaran tipos estrictos (`declare(strict_types=1)`) y las 20 llamadas a `in_array` comparan en modo estricto.
- Respecto del original, el menú muestra las aplicaciones por nombre, en el orden del español, y no en un orden armado a mano; el menú lateral sin categorías pone primero la aplicación predeterminada de Nextcloud.
- Respecto del original, el menú lateral sin categorías tiene un botón, «Ordenar las aplicaciones», que las pone por nombre o por el uso reciente de cada persona; la elección se guarda en su cuenta.
- Respecto del original, el menú cuenta el uso que cada persona hace de las aplicaciones: guarda un puntaje por aplicación y el número de la semana, sin fecha ni hora de uso, y en el menú cada persona lee solo sus propios puntajes.
- Respecto del original, se publica como versión firmada de este repositorio, verificable con la clave pública de aplicaciones de la suite (`apps.pub`) y sin `appinfo/signature.json`; el `js/` publicado se compila desde `src/` en cada versión.

## Estructura

```text
side_menu/
├── .github/      flujos de publicación (release.yml), de comprobación de la copia de aps-common (ci.yml), de las reglas de agentes (aps-agent-rules.yml), de las esperas (aps-loading-check.yml) y del menú en un navegador (browser.yml), y esta página
├── appinfo/      manifiesto de la aplicación (info.xml)
├── changelog.d/  cambios que esperan la próxima versión, un archivo por ticket
├── docs/         README del original, tal como venía en su paquete 6.2.1, y guías para agentes (agents/), en inglés
├── img/          íconos de la aplicación
├── l10n/         traducciones de la interfaz
├── lib/          servidor en PHP: controladores, servicios y ajustes
├── screenshots/  capturas del original
├── src/          fuente de la interfaz, de la que se compila js/ (fuera de git); no se publica. aps/ es la copia de aps-common
├── templates/    plantillas PHP de la hoja de estilos y de los formularios de ajustes
├── tests/        prueba en un navegador (browser/), con su instancia desechable de Nextcloud; no se publica
├── vendor/       biblioteca html5sortable, tal como venía en el paquete del original
├── AGENTS.md     reglas de trabajo para agentes, en inglés
├── CHANGELOG.md  registro de cambios de este repositorio y del original
├── CONTEXT.md    glosario del dominio, en inglés
├── LICENSE       texto de la licencia AGPL-3.0
├── Makefile      copia de aps-common en src/aps/ (aps-sync) y su comprobación (aps-drift)
├── NOVEDADES.md  novedades de cada versión, en español
├── package.json  dependencias y órdenes de compilación del original 6.2.1, fijadas en package-lock.json
└── webpack.*.js  configuración del compilador, la del original 6.2.1
```

## Requisitos

- Nextcloud 34 o 35, las versiones que admite `appinfo/info.xml`, con PHP 8.1 a 8.5.
- Para instalar a mano: `curl`, `signify-openbsd`, `sha256sum` y `tar`.
- Para compilar: Node.js 24 con su `npm`.
- Para empaquetar: `bash`, `git`, `python3`, `rsync`, `tar`, `gzip` y `sha256sum`, que usa el empaquetador de la organización.

## Instalación

**En la suite:** [gestion-aio](https://github.com/APS-Conecta/gestion-aio) instala Custom Menu desde las versiones de este repositorio y le aplica el morado de la marca.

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
5. Compilar `js/`: `npm ci --ignore-scripts && npm run build`.
6. Empaquetar la aplicación como lo hace cada pull request: `bash ../aps-github/scripts/pack-app.sh pack side_menu . ../dist`.

## Publicación de versiones

Una versión es una etiqueta `v` más la versión de `appinfo/info.xml`; `.github/workflows/release.yml` la empaqueta, la firma y la publica con el flujo compartido de la organización.

1. Fijar la versión nueva (aquí, 6.3.0) en `appinfo/info.xml`: `sed -i 's|<version>[^<]*</version>|<version>6.3.0</version>|' appinfo/info.xml`.
2. Pasar los cambios de `changelog.d/` a la sección de la versión en `CHANGELOG.md`, borrar esos archivos, escribir en `NOVEDADES.md` la sección `## 6.3.0 - AAAA-MM-DD` con lo que nota una persona (sin ella, `release.yml` falla) y fusionar el pull request en `main`.
3. Crear y publicar la etiqueta desde `main`; solo un administrador de la organización puede crear una etiqueta `v*` (conjunto de reglas `v-tags-owner-only`):

   ```bash
   git switch main
   git pull
   git tag v6.3.0
   git push origin v6.3.0
   ```

4. Aprobar la ejecución como revisor obligatorio del entorno `release`: el flujo comprueba que la etiqueta coincida con `appinfo/info.xml`, firma `SHA256SUMS` con la clave de aplicaciones, la comprueba contra `apps.pub` de la suite y publica `side_menu.tar.gz`, `info.xml`, `SHA256SUMS` y `SHA256SUMS.minisig`.

## Documentación

- [side_menu](https://aps-conecta.github.io/documentation/desarrollo/side_menu.html): la página del repositorio en el sitio.
- [Novedades de side_menu](https://aps-conecta.github.io/documentation/proyecto/novedades/side_menu.html): los cambios visibles, agrupados por versión.

## Proyecto original

Custom Menu es la aplicación de [Simon Vieille](https://www.deblan.fr/), en [gitnet.fr/deblan/side_menu](https://gitnet.fr/deblan/side_menu), con su [README](https://gitnet.fr/deblan/side_menu/src/branch/master/README.md). Este repositorio lleva el paquete AGPL de la versión 6.2.1 del original, cuyo README conserva sin cambios en [docs/upstream-README.md](https://github.com/APS-Conecta/side_menu/blob/main/docs/upstream-README.md). Las reglas de este fork están en [AGENTS.md](https://github.com/APS-Conecta/side_menu/blob/main/AGENTS.md), en inglés, y sus cambios propios sobre el paquete original, en [CHANGELOG.md](https://github.com/APS-Conecta/side_menu/blob/main/CHANGELOG.md). La documentación y las traducciones del original siguen en [deblan.gitnet.page](https://deblan.gitnet.page/side_menu_doc/) y en [translate.codeberg.org](https://translate.codeberg.org/projects/custom-menu/application/).

## Licencia

`AGPL-3.0-or-later`, en [LICENSE](https://github.com/APS-Conecta/side_menu/blob/main/LICENSE), como el original. Vea el [aviso legal](https://aps-conecta.github.io/documentation/aviso.html).
