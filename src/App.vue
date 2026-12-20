<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import TopNav from './components/TopNav.vue'
import LearnView from './components/LearnView.vue'
import StudioView from './components/StudioView.vue'
import { progressStore } from './core/srs'
import type { AppMode, LabKind } from './core/types'

const appMode = computed<AppMode>({
  get: () => progressStore.state.prefs.mode,
  set: (v) => progressStore.setMode(v),
})

const fullscreen = ref(false)
const studioWide = ref(false)
const studioFen = ref<string | undefined>(undefined)
const launchLab = ref<{ kind: LabKind; fen?: string; nonce: number } | null>(null)
const homeNonce = ref(0)
const toastText = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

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
  appMode.value = 'learn'
  homeNonce.value += 1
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

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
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
      @go-home="goHome"
    />

    <main class="app-main">
      <LearnView
        v-if="appMode === 'learn'"
        :launch-lab="launchLab"
        :home-nonce="homeNonce"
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

    <div v-if="toastText" class="toast-banner" role="status" aria-live="polite">
      {{ toastText }}
    </div>
  </div>
</template>
