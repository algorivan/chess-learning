<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import {
  Dices,
  Eye,
  EyeOff,
  Maximize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
} from 'lucide'
import Icon from '../Icon.vue'
import { classroomStore } from '../../core/classroom'
import { t } from '../../core/i18n'
import { playSound } from '../../core/sound'
import { progressStore } from '../../core/srs'

defineProps<{
  votingPairId: number | null
}>()

const emit = defineEmits<{
  (e: 'toggle-vote-pair', pairId: number | null): void
  (e: 'open-freeze'): void
  (e: 'open-pairings'): void
  (e: 'flash-hide', hidden: boolean): void
  (e: 'toast', msg: string): void
}>()

// Pair Huddle Countdown Timer
const huddleLeft = ref(classroomStore.state.huddleSeconds)
const huddleRunning = ref(false)
let huddleTimer: ReturnType<typeof setInterval> | null = null

// 10-second Memory Flash Challenge
const flashLeft = ref(0)
let flashTimer: ReturnType<typeof setInterval> | null = null

function stopHuddle() {
  huddleRunning.value = false
  if (huddleTimer) {
    clearInterval(huddleTimer)
    huddleTimer = null
  }
}

function setHuddlePreset(secs: number) {
  stopHuddle()
  classroomStore.state.huddleSeconds = secs
  huddleLeft.value = secs
}

function toggleHuddle() {
  if (huddleRunning.value) {
    stopHuddle()
    return
  }
  if (huddleLeft.value <= 0) huddleLeft.value = classroomStore.state.huddleSeconds
  huddleRunning.value = true
  huddleTimer = setInterval(() => {
    huddleLeft.value = Math.max(0, huddleLeft.value - 1)
    if (huddleLeft.value === 10 || (huddleLeft.value > 0 && huddleLeft.value <= 3)) {
      playSound('tick', progressStore.state.prefs.sound)
    }
    if (huddleLeft.value === 0) {
      stopHuddle()
      playSound('check', progressStore.state.prefs.sound)
    }
  }, 1000)
}

function stopFlash() {
  if (flashTimer) {
    clearInterval(flashTimer)
    flashTimer = null
  }
  flashLeft.value = 0
}

function startMemoryFlash() {
  stopFlash()
  emit('flash-hide', false)
  flashLeft.value = 10
  playSound('pickup', progressStore.state.prefs.sound)
  flashTimer = setInterval(() => {
    flashLeft.value = Math.max(0, flashLeft.value - 1)
    if (flashLeft.value > 0 && flashLeft.value <= 3) {
      playSound('tick', progressStore.state.prefs.sound)
    }
    if (flashLeft.value === 0) {
      stopFlash()
      emit('flash-hide', true)
      playSound('check', progressStore.state.prefs.sound)
    }
  }, 1000)
}

function pickFairPair() {
  const chosen = classroomStore.pickFairPair()
  playSound('solve', progressStore.state.prefs.sound)
  emit('toast', `${chosen.label}: ${chosen.studentA} & ${chosen.studentB}`)
}

function addScore(pairId: number, delta: number) {
  classroomStore.awardPoints(pairId, delta)
  if (delta > 0) playSound('solve', progressStore.state.prefs.sound)
}

function formatSec(s: number) {
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${m}:${String(rem).padStart(2, '0')}`
}

onBeforeUnmount(() => {
  stopHuddle()
  stopFlash()
})
</script>

<template>
  <div class="classroom-panel">
    <!-- Quick Physical Board Actions -->
    <div class="btn-row">
      <button type="button" class="btn-primary" @click="emit('open-freeze')">
        <Icon :icon="Maximize2" :size="16" />
        <span>{{ t('setupFreeze') }}</span>
      </button>
      <button type="button" class="btn-secondary" @click="emit('open-pairings')">
        <Icon :icon="Users" :size="16" />
        <span>{{ t('roundPairings') }}</span>
      </button>
    </div>

    <!-- Think-Pair-Share Huddle Timer -->
    <div class="classroom-card">
      <div class="section-inline-head">
        <strong><Icon :icon="Timer" :size="15" /> {{ t('huddleTimer') }}</strong>
        <strong class="huddle-clock" :class="{ urgent: huddleRunning && huddleLeft <= 10 }">
          {{ formatSec(huddleLeft) }}
        </strong>
      </div>
      <div class="chip-group">
        <button
          v-for="sec in [30, 45, 60, 90]"
          :key="sec"
          type="button"
          :class="['chip-btn', { active: classroomStore.state.huddleSeconds === sec }]"
          @click="setHuddlePreset(sec)"
        >
          {{ sec }}s
        </button>
        <button type="button" class="btn-secondary compact-btn" @click="toggleHuddle">
          <Icon :icon="huddleRunning ? Pause : Play" :size="15" />
          <span>{{ huddleRunning ? t('pause') : t('start') }}</span>
        </button>
      </div>
    </div>

    <!-- 5-Pair Scoreboard, Fair Turn Rotator & P1-P5 Voting Arrows -->
    <div class="classroom-card">
      <div class="section-inline-head">
        <strong>{{ t('classroomMode') }} · {{ t('pairVote') }}</strong>
        <button type="button" class="ghost-btn compact" @click="pickFairPair">
          <Icon :icon="Dices" :size="16" />
          <span>{{ t('pickFairPair') }}</span>
        </button>
      </div>

      <div class="pair-list">
        <div
          v-for="pair in classroomStore.state.pairs"
          :key="pair.id"
          :class="[
            'pair-row',
            {
              active: classroomStore.state.activePairId === pair.id,
              voting: votingPairId === pair.id,
            },
          ]"
        >
          <button
            type="button"
            class="pair-vote-pill"
            :style="{ background: pair.color }"
            :title="t('pairVote')"
            @click="emit('toggle-vote-pair', votingPairId === pair.id ? null : pair.id)"
          >
            {{ pair.label }}
          </button>

          <div class="pair-names">
            <input v-model="pair.studentA" type="text" class="pair-input" aria-label="Student A" />
            <input v-model="pair.studentB" type="text" class="pair-input" aria-label="Student B" />
          </div>

          <strong class="pair-score">{{ pair.score }}</strong>
          <button
            type="button"
            class="ghost-btn compact"
            aria-label="+10 points"
            @click="addScore(pair.id, 10)"
          >
            <Icon :icon="Plus" :size="15" />
          </button>
        </div>
      </div>

      <button type="button" class="ghost-btn compact" @click="classroomStore.resetScores()">
        <Icon :icon="RotateCcw" :size="14" />
        <span>{{ t('resetScores') }}</span>
      </button>
    </div>

    <!-- 10-Second Memory Flash Game -->
    <div class="classroom-card">
      <div class="section-inline-head">
        <strong><Icon :icon="Sparkles" :size="15" /> {{ t('memoryFlash') }}</strong>
        <strong v-if="flashLeft > 0" class="huddle-clock urgent">{{ flashLeft }}s</strong>
      </div>
      <p class="tiny-desc">{{ t('memoryFlashDesc') }}</p>
      <div class="btn-row">
        <button type="button" class="btn-secondary" @click="startMemoryFlash">
          <Icon :icon="EyeOff" :size="15" />
          <span>{{ t('startFlash') }}</span>
        </button>
        <button type="button" class="btn-secondary" @click="stopFlash(); emit('flash-hide', false)">
          <Icon :icon="Eye" :size="15" />
          <span>{{ t('revealAll') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
