<script setup lang="ts">
import { Volume2, X } from 'lucide'
import Icon from './Icon.vue'
import { t } from '../core/i18n'
import { playSound } from '../core/sound'
import { progressStore } from '../core/srs'
import type { BoardTheme } from '../core/types'

defineEmits<{
  (e: 'close'): void
}>()

const boardThemes: { id: BoardTheme; light: string; dark: string; key: 'boardWalnut' | 'boardEmerald' | 'boardSlate' }[] = [
  { id: 'walnut', light: '#f3dfbc', dark: '#b5825e', key: 'boardWalnut' },
  { id: 'emerald', light: '#ececd4', dark: '#5e8b69', key: 'boardEmerald' },
  { id: 'slate', light: '#e3e8ee', dark: '#6d8299', key: 'boardSlate' },
]

function testAudio() {
  playSound('solve', true)
}
</script>

<template>
  <div class="modal-backdrop" role="dialog" aria-modal="true" :aria-label="t('settings')" @click.self="$emit('close')">
    <div class="modal-card">
      <div class="modal-head">
        <h2>{{ t('settings') }}</h2>
        <button type="button" class="ghost-btn compact" aria-label="Close" @click="$emit('close')">
          <Icon :icon="X" :size="20" />
        </button>
      </div>

      <div class="settings-section">
        <strong>{{ t('appearance') }}</strong>
        <div class="chip-group">
          <button
            type="button"
            :class="['chip-btn', { active: progressStore.state.prefs.theme === 'light' }]"
            @click="progressStore.state.prefs.theme = 'light'"
          >
            {{ t('themeLight') }}
          </button>
          <button
            type="button"
            :class="['chip-btn', { active: progressStore.state.prefs.theme === 'dark' }]"
            @click="progressStore.state.prefs.theme = 'dark'"
          >
            {{ t('themeDark') }}
          </button>
        </div>
      </div>

      <div class="settings-section">
        <strong>{{ t('boardTheme') }}</strong>
        <div class="theme-swatches">
          <button
            v-for="bt in boardThemes"
            :key="bt.id"
            type="button"
            :class="['swatch-btn', { active: progressStore.state.prefs.boardTheme === bt.id }]"
            @click="progressStore.state.prefs.boardTheme = bt.id"
          >
            <span class="swatch-preview">
              <i :style="{ background: bt.light }" />
              <i :style="{ background: bt.dark }" />
              <i :style="{ background: bt.dark }" />
              <i :style="{ background: bt.light }" />
            </span>
            <span>{{ t(bt.key) }}</span>
          </button>
        </div>
      </div>

      <div class="settings-section">
        <strong>{{ t('audioSettings') }}</strong>
        <div class="chip-group">
          <button
            type="button"
            :class="['chip-btn', { active: progressStore.state.prefs.audioSource === 'elevenlabs' }]"
            @click="progressStore.state.prefs.audioSource = 'elevenlabs'"
          >
            {{ t('audioEleven') }}
          </button>
          <button
            type="button"
            :class="['chip-btn', { active: progressStore.state.prefs.audioSource === 'synth' }]"
            @click="progressStore.state.prefs.audioSource = 'synth'"
          >
            {{ t('audioSynth') }}
          </button>
        </div>

        <label class="volume-row">
          <span>{{ t('audioVolume') }} ({{ Math.round(progressStore.state.prefs.volume * 100) }}%)</span>
          <input
            v-model.number="progressStore.state.prefs.volume"
            type="range"
            min="0"
            max="1"
            step="0.05"
          />
        </label>

        <button type="button" class="btn-secondary" @click="testAudio">
          <Icon :icon="Volume2" :size="16" />
          <span>{{ t('testSound') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
