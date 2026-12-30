<!--
SPDX-FileCopyrightText: 2026 APS Conecta
SPDX-License-Identifier: AGPL-3.0-or-later
-->
<template>
  <NcActions
    ref="actions"
    v-model:open="listOpen"
    class="cm-order"
    :class="{ 'cm-order--pressed': listOpen || order === 'use' }"
    :aria-label="t('side_menu', 'Order the apps')"
    placement="bottom-end"
    force-menu
  >
    <template #icon>
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
      >
        <path
          fill="currentColor"
          d="M18 21l-4-4h3V7h-3l4-4 4 4h-3v10h3M2 19v-2h10v2M2 13v-2h7v2M2 7V5h4v2z"
        />
      </svg>
    </template>
    <NcActionButton
      v-for="[value, label] in orders"
      :key="value"
      v-model="order"
      type="radio"
      :value="value"
      @click="actions.closeMenu()"
    >
      {{ label }}
    </NcActionButton>
  </NcActions>
</template>

<script setup>
import { ref, useTemplateRef, watch } from 'vue'
import { NcActions, NcActionButton } from '@nextcloud/vue'
import { translate as t } from '@nextcloud/l10n'

const order = defineModel({ type: String })
const { menuOpen } = defineProps({
  menuOpen: {
    type: Boolean,
    required: true,
  },
})
const orders = [
  ['name', t('side_menu', 'By name')],
  ['use', t('side_menu', 'Most used')],
]
const listOpen = ref(false)
// Its closeMenu() gives the focus back to the button, which `close-after-click` does not.
const actions = useTemplateRef('actions')

// The list is drawn outside the menu, and would stay on the page without it.
watch(
  () => menuOpen,
  (open) => {
    listOpen.value = listOpen.value && open
  },
)
</script>
