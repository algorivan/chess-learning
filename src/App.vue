<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import TopNav from './components/TopNav.vue'
import LearnView from './components/LearnView.vue'
import StudioView from './components/StudioView.vue'
import SettingsModal from './components/SettingsModal.vue'
import { decodeStudioShareHash } from './core/classroom'
import { progressStore } from './core/srs'
import type { AppMode, LabKind } from './core/types'

const appMode = computed<AppMode>({
  get: () => progressStore.state.prefs.mode,
  set: (v) => progressStore.setMode(v),
})

// Always open the teaching board, even after a previous Learn session.
appMode.value = 'studio'

const fullscreen = ref(false)
const studioWide = ref(false)
const settingsOpen = ref(false)
const studioFen = ref<string | undefined>(undefined)
const launchLab = ref<{ kind: LabKind; fen?: string; nonce: number } | null>(null)
const toastText = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

watchEffect(() => {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = progressStore.state.prefs.theme || 'light'
  }
})

function showToast(msg: string) {
  toastText.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastText.value = ''
  }, 2600)
}

function openInStudio(fen: string) {
  studioFen.value = fen
  appMode.value = 'studio'
}

function trainFromStudio(payload: { kind: LabKind; fen: string }) {
  launchLab.value = { ...payload, nonce: Date.now() }
  appMode.value = 'learn'
}

function goHome() {
  appMode.value = 'studio'
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      await document.documentElement.requestFullscreen()
    }
  } catch {
    if (appMode.value === 'studio') {
      studioWide.value = !studioWide.value
    }
  }
}

function onFullscreenChange() {
  fullscreen.value = Boolean(document.fullscreenElement)
}

function applyHashIfPresent() {
  const shared = decodeStudioShareHash(window.location.hash)
  if (shared) {
    studioFen.value = shared.fen
    appMode.value = 'studio'
  }
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
  window.addEventListener('hashchange', applyHashIfPresent)
  applyHashIfPresent()
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  window.removeEventListener('hashchange', applyHashIfPresent)
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <div class="app-shell">
    <TopNav
      v-model:mode="appMode"
      :fullscreen="fullscreen"
      :wide="studioWide"
      :can-toggle-wide="appMode === 'studio'"
      @toggle-fullscreen="toggleFullscreen"
      @toggle-wide="studioWide = !studioWide"
      @open-settings="settingsOpen = true"
      @go-home="goHome"
    />

    <main class="app-main">
      <LearnView
        v-if="appMode === 'learn'"
        :launch-lab="launchLab"
        :home-nonce="0"
        @open-studio="openInStudio"
      />
      <StudioView
        v-else
        :initial-fen="studioFen"
        :wide="studioWide"
        @train-position="trainFromStudio"
        @toast="showToast"
      />
    </main>

    <SettingsModal v-if="settingsOpen" @close="settingsOpen = false" />

    <div v-if="toastText" class="toast-banner" role="status" aria-live="polite">
      {{ toastText }}
    </div>
  </div>
</template>
