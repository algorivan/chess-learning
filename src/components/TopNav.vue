<script setup lang="ts">
import {
  GraduationCap,
  Presentation,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PanelRightClose,
  PanelRightOpen,
  Settings,
} from 'lucide'
import Icon from './Icon.vue'
import pieces from '../assets/pieces.json'
import { lang, t } from '../core/i18n'
import { progressStore } from '../core/srs'
import type { AppMode } from '../core/types'

defineProps<{
  mode: AppMode
  fullscreen: boolean
  wide?: boolean
  canToggleWide?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:mode', mode: AppMode): void
  (e: 'toggle-fullscreen'): void
  (e: 'toggle-wide'): void
  (e: 'open-settings'): void
  (e: 'go-home'): void
}>()

function toggleLang() {
  lang.value = lang.value === 'en' ? 'id' : 'en'
}

function toggleSound() {
  progressStore.state.prefs.sound = !progressStore.state.prefs.sound
}
</script>

<template>
  <header class="app-header">
    <button
      type="button"
      class="brand-btn"
      :aria-label="t('hubWelcome')"
      @click="emit('go-home')"
    >
      <img :src="pieces.N" alt="" class="brand-emblem" />
      <span class="brand-title">Chess Atelier</span>
    </button>

    <div class="mode-switch" role="tablist" :aria-label="t('modeLearn')">
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'learn'"
        :class="['mode-pill', { active: mode === 'learn' }]"
        @click="emit('update:mode', 'learn')"
      >
        <Icon :icon="GraduationCap" :size="17" />
        <span>{{ t('modeLearn') }}</span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'studio'"
        :class="['mode-pill', { active: mode === 'studio' }]"
        @click="emit('update:mode', 'studio')"
      >
        <Icon :icon="Presentation" :size="17" />
        <span>{{ t('modeStudio') }}</span>
      </button>
    </div>

    <div class="header-actions">
      <button
        type="button"
        class="lang-toggle"
        :aria-label="t('langSwitch')"
        :title="t('langSwitch')"
        @click="toggleLang"
      >
        <span :class="{ active: lang === 'en' }">EN</span>
        <span class="sep">/</span>
        <span :class="{ active: lang === 'id' }">ID</span>
      </button>

      <button
        type="button"
        class="icon-btn"
        :aria-label="progressStore.state.prefs.sound ? t('soundOn') : t('soundOff')"
        :title="progressStore.state.prefs.sound ? t('soundOn') : t('soundOff')"
        @click="toggleSound"
      >
        <Icon :icon="progressStore.state.prefs.sound ? Volume2 : VolumeX" :size="18" />
      </button>

      <button
        type="button"
        class="icon-btn"
        :aria-label="t('settings')"
        :title="t('settings')"
        @click="emit('open-settings')"
      >
        <Icon :icon="Settings" :size="18" />
      </button>

      <button
        v-if="canToggleWide"
        type="button"
        class="icon-btn desktop-only"
        :aria-label="t('togglePanel')"
        :title="t('togglePanel')"
        @click="emit('toggle-wide')"
      >
        <Icon :icon="wide ? PanelRightOpen : PanelRightClose" :size="18" />
      </button>

      <button
        type="button"
        class="icon-btn desktop-only"
        :aria-label="t('fullscreen')"
        :title="t('fullscreen')"
        @click="emit('toggle-fullscreen')"
      >
        <Icon :icon="fullscreen ? Minimize : Maximize" :size="18" />
      </button>
    </div>
  </header>
</template>
