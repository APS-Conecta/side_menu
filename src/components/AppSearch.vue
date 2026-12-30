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
  <div class="cm-search">
    <div class="cm-search-box">
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
      >
        <path
          fill="currentColor"
          d="M9.5 3A6.5 6.5 0 0 1 16 9.5c0 1.61-.59 3.09-1.56 4.23l.27.27h.79l5 5-1.5 1.5-5-5v-.79l-.27-.27A6.516 6.516 0 0 1 9.5 16 6.5 6.5 0 0 1 3 9.5 6.5 6.5 0 0 1 9.5 3m0 2C7 5 5 7 5 9.5S7 14 9.5 14 14 12 14 9.5 12 5 9.5 5Z"
        />
      </svg>
      <input
        ref="input"
        v-model="model"
        type="text"
        :placeholder="t('side_menu', 'Search for an app')"
        :aria-label="t('side_menu', 'Search for an app')"
      />
      <button
        v-if="model"
        type="button"
        :aria-label="t('side_menu', 'Clear the search')"
        @click="clear"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
        >
          <path
            fill="currentColor"
            d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41Z"
          />
        </svg>
      </button>
    </div>
    <!-- Always there, so that a screen reader announces the text when it appears. -->
    <p role="status">{{ noMatch ? t('side_menu', 'No app with that name.') : '' }}</p>
  </div>
</template>

<script setup>
import { useTemplateRef } from 'vue'

const model = defineModel({ type: String })
const { noMatch } = defineProps({
  noMatch: {
    type: Boolean,
    required: true,
  },
})
const input = useTemplateRef('input')

const clear = () => {
  model.value = ''
  input.value.focus()
}
</script>
