<!--
@license GNU AGPL version 3 or any later version

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <http://www.gnu.org/licenses/>.
-->
<template>
  <template v-if="display && hasApps">
    <!-- The bar lies over the menu's top edge: a click there is the menu's. -->
    <PageLoader
      v-if="hasPageLoader"
      style="pointer-events: none"
    />
    <TopWideMenu
      v-if="display === 'big-menu'"
      id="side-menu"
      :open="isOpen"
      class="cm"
      @close="closeMenu"
    />
    <SideMenuWithCategories
      v-else-if="display === 'side-with-categories'"
      id="side-menu"
      :open="isOpen"
      class="cm"
      @close="closeMenu"
    />
    <SimpleSideMenu
      v-else-if="display === 'simple-side-menu'"
      id="side-menu"
      :open="isOpen"
      class="cm"
      @close="closeMenu"
      @open="openMenu"
      @toggle="toggleMenu(!isOpen)"
    />
  </template>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useConfigStore } from '../store/config.js'
import { useNavStore } from '../store/nav.js'
import { createElement } from '../lib/dom.js'
import { tryUntilAnswered } from '../lib/tries.js'
import { translate as t } from '@nextcloud/l10n'

import SimpleSideMenu from './SimpleSideMenu'
import TopWideMenu from './TopWideMenu'
import SideMenuWithCategories from './SideMenuWithCategories'
import PageLoader from '../components/PageLoader'

const config = ref(null)
const configStore = useConfigStore()
const navStore = useNavStore()
const display = ref(null)
const hasPageLoader = ref(false)
const isOpen = ref(false)
const hasApps = ref(false)
const hasOpener = ref(false)
const openerHover = ref(false)
let previousFocus = null

const loadApps = async () => {
  const apps = await navStore.getApps().catch(() => null)

  hasApps.value = apps?.length > 0
  // With no answer the button is there too: opening the menu asks for the list again.
  hasOpener.value = hasOpener.value || hasApps.value || apps === null

  return hasApps.value
}

// The list that a button of the menu has open. @nextcloud/vue draws it at the end of <body> and
// marks the button.
const getOpenList = () => {
  const button = document.querySelector('#side-menu [data-popper-shown]')

  return document.getElementById(button?.getAttribute('aria-controls'))?.closest('.v-popper__popper')
}

const isInMenu = (element) => Boolean(element?.closest('#side-menu') || getOpenList()?.contains(element))

const toggleMenu = async (value) => {
  if (value && !hasApps.value) {
    await loadApps()
  }

  isOpen.value = value && hasApps.value

  if (isOpen.value) {
    previousFocus = document.activeElement
    window.setTimeout(() => document.querySelector('#side-menu.open .cm-app a')?.focus())
  } else if (isInMenu(document.activeElement)) {
    previousFocus?.focus()
  }
}

// The pointer passing over the menu opens it without taking the focus.
const openMenu = () => {
  if (!isOpen.value) {
    previousFocus = document.activeElement
  }

  isOpen.value = hasApps.value
}

// The pointer going from the menu into its open list has not left it yet.
const closeMenu = () => {
  const list = getOpenList()

  if (list?.matches(':hover')) {
    list.addEventListener('mouseleave', onListLeave, { once: true })
  } else {
    toggleMenu(false)
  }
}

const onListLeave = ({ relatedTarget }) => {
  if (!isInMenu(relatedTarget)) {
    closeMenu()
  }
}

const createOpener = () => {
  const nextcloud = document.querySelector('#nextcloud')
  const logo = document.querySelector('.header-left .logo, .header-start .logo')

  if (!nextcloud || !logo) {
    return
  }

  if (logo.parentNode !== nextcloud) {
    nextcloud.appendChild(logo)
  }

  const opener = createElement('button', {
    class: 'cm-opener',
    'aria-label': t('side_menu', 'Toggle the menu'),
    html: `<span>${t('side_menu', 'Toggle the menu')}</span>`,
  })

  if (config.value['opener-position'] === 'before') {
    nextcloud.parentNode.insertBefore(opener, nextcloud)
  } else {
    nextcloud.parentNode.insertBefore(opener, nextcloud.nextSibling)
  }

  opener.addEventListener('click', () => toggleMenu(true), true)

  if (openerHover.value) {
    opener.addEventListener('mouseenter', openMenu, true)
  }
}

watch(hasOpener, createOpener)

onMounted(async () => {
  // The server has no apps for somebody who is not signed in.
  if (!window.OC.currentUser) {
    return
  }

  config.value = await configStore.getConfig()

  if (config.value['big-menu']) {
    display.value = 'big-menu'
  } else if (config.value['side-with-categories']) {
    display.value = 'side-with-categories'
  } else {
    display.value = 'simple-side-menu'
  }

  hasPageLoader.value = config.value['loader-enabled']
  openerHover.value = config.value['opener-hover']

  window.document.addEventListener('keydown', (e) => {
    const key = e.key || e.keyCode

    if ((key === 'o' || key === 79) && e.ctrlKey === true) {
      e.preventDefault()
      toggleMenu(!isOpen.value)
    } else if (key === 'Escape' && isOpen.value && !e.defaultPrevented) {
      // What is under the menu keeps its own Escape for the next press.
      e.stopPropagation()
      toggleMenu(false)
    }
  })

  // The press, not the click: selecting the text of the search box may end outside the menu.
  window.document.addEventListener(
    'mousedown',
    ({ target }) => {
      if (isOpen.value && !isInMenu(target)) {
        isOpen.value = false
      }
    },
    true,
  )

  await tryUntilAnswered(() => hasApps.value || loadApps())
})
</script>
