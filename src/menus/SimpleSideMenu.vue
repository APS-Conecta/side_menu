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
  <div
    ref="menu"
    class="cm--simplesidemenu"
    :class="{ open: open }"
    @mousemove="followPointer"
    @touchstart.passive="isOverOpener = false"
  >
    <div class="cm-header">
      <OpenerButton
        v-if="!openerHover || isTouchDevice"
        @click="$emit('toggle')"
      />
      <MenuLogo
        v-if="displayLogo"
        class="cm-logo"
        :classes="{ avatardiv: false }"
        :image="useAvatarAsLogo ? avatar : logo"
        :link="logoLink"
        :style="{ pointerEvents: isOverOpener ? 'none' : null }"
      />
      <SettingsButton
        v-if="settings && open"
        :href="settings.href"
        :label="settings.name"
        :avatar="settings.avatar"
      />
      <div class="cm-tools">
        <AppSearch
          v-if="showSearchForm"
          v-model="search"
          :no-match="!containsAppsMatchingSearch(apps, search)"
        />
        <OrderButton
          v-model="order"
          :menu-open="open"
          @update:model-value="saveOrder"
        />
      </div>
    </div>

    <ul class="cm-apps">
      <template
        v-for="(app, key) in apps"
        :key="key"
      >
        <SideMenuApp
          v-if="isAppMatchingSearch(app, search)"
          class="cm-app"
          :classes="{ active: app.id === activeApp }"
          :icon="app.icon"
          :label="app.name"
          :href="app.href"
          :target="targetBlankApps.indexOf(app.id) !== -1 ? '_blank' : undefined"
        />
      </template>
    </ul>
  </div>
</template>

<script setup>
import { computed, ref, useTemplateRef, onMounted, watch } from 'vue'
import { useConfigStore } from '../store/config.js'
import { useNavStore } from '../store/nav.js'
import { containsAppsMatchingSearch, isAppMatchingSearch } from '../lib/search.js'
import { getActiveAppId } from '../lib/app.js'
import { orderApps } from '../lib/order.js'

import OpenerButton from '../components/OpenerButton'
import SettingsButton from '../components/SettingsButton'
import SideMenuApp from '../components/SideMenuApp'
import AppSearch from '../components/AppSearch'
import OrderButton from '../components/OrderButton'
import MenuLogo from '../components/MenuLogo'

const { open } = defineProps({
  open: {
    type: Boolean,
    required: true,
  },
})
const emit = defineEmits(['close', 'open', 'toggle'])

const navStore = useNavStore()
const configStore = useConfigStore()
const targetBlankApps = ref(null)
const forceLightIcon = ref(null)
const activeApp = ref(null)
const avatar = ref(null)
const logo = ref(null)
const logoLink = ref(null)
const settings = ref(null)
const openerHover = ref(false)
const alwaysDisplayed = ref(false)
const displayLogo = ref(false)
const useAvatarAsLogo = ref(false)
const showSearchForm = ref(true)
const search = ref('')
const items = ref([])
const defaultApp = ref(null)
const order = ref('name')
const scores = ref({})
const apps = computed(() => orderApps(items.value, defaultApp.value, order.value === 'use' ? scores.value : undefined))
const menu = useTemplateRef('menu')
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches

// With opening on hover, the logo comes up under a pointer that is going to the top bar's button.
// Until the pointer leaves the button's place, a press there is not the logo's. A touch that begins
// on the open menu is.
const opensOnHover = ref(false)
const isOverOpener = ref(false)

watch(
  () => open,
  (value) => {
    isOverOpener.value = value && opensOnHover.value && document.querySelector('#header .cm-opener:hover') !== null
  },
)

const followPointer = ({ clientX, clientY }) => {
  isOverOpener.value = isOverOpener.value && document.elementsFromPoint(clientX, clientY).some((element) => element.matches('#header .cm-opener'))
}

watch(apps, (val) => {
  document.querySelector('html').classList.toggle('cm-always-displayed', alwaysDisplayed.value && val.length)
})

watch(order, async (value) => {
  if (value === 'use') {
    scores.value = await navStore.getScores()
  }
})

const saveOrder = async (value) => {
  const saved = await configStore.saveOrder(value)

  // Another choice may have come meanwhile.
  if (order.value === value) {
    order.value = saved
  }
}

onMounted(async () => {
  const config = await configStore.getConfig()

  alwaysDisplayed.value = config['always-displayed']
  targetBlankApps.value = config['target-blank-apps']
  forceLightIcon.value = config['force-light-icon']
  showSearchForm.value = config['show-search-form']

  avatar.value = config['avatar']
  logo.value = config['horizontal-logo'] ?? config['logo']
  useAvatarAsLogo.value = config['use-avatar']
  displayLogo.value = config['display-logo'] && !alwaysDisplayed.value && ((!useAvatarAsLogo.value && logo.value) || (useAvatarAsLogo.value && avatar.value))

  logoLink.value = config['logo-link']
  settings.value = config['settings']
  opensOnHover.value = config['opener-hover']
  openerHover.value = opensOnHover.value && !isTouchDevice
  activeApp.value = getActiveAppId()

  defaultApp.value = config['default-app']
  order.value = config['order']

  items.value = (await navStore.getApps()).filter(({ id }) => !config['top-menu-apps'].includes(id) || config['top-side-menu-apps'].includes(id))

  if (openerHover.value) {
    menu.value.addEventListener('mouseleave', () => emit('close'))
  }

  if (alwaysDisplayed.value && openerHover.value) {
    menu.value.addEventListener('mouseenter', () => emit('open'))
    menu.value.addEventListener('mouseleave', () => emit('close'))
  }
})
</script>
