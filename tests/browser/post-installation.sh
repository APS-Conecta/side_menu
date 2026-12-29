#!/bin/sh
# SPDX-FileCopyrightText: 2026 APS Conecta
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# The Nextcloud image runs this once, after it installs and before its web server starts.
set -e

# With no memory cache, the web server sees a setting that a test writes with occ at once.
# The installer has copied the image's cache setting into config.php.
rm config/apcu.config.php
php occ config:system:delete memcache.local
# Nextcloud's own log goes to the container's.
php occ config:system:set log_type --value errorlog
php occ config:system:set force_language --value es
# The welcome window would cover the menu.
php occ app:disable firstrunwizard
php occ app:enable side_menu
php occ user:add --password-from-env sample-person
