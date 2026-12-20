<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { Chess } from 'chess.js'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide'
import ChessBoard from '../ChessBoard.vue'
import Icon from '../Icon.vue'
import { classroomStore } from '../../core/classroom'
import { t } from '../../core/i18n'
import { playSound } from '../../core/sound'
import { progressStore } from '../../core/srs'
import type { ArrowMark, CircleMark } from '../../core/types'

const props = defineProps<{
  mode: 'freeze' | 'pairings'
  fen: string
  orientation: 'w' | 'b'
  arrows: ArrowMark[]
  circles: CircleMark[]
}>()

defineEmits<{
  (e: 'close'): void
}>()

const pairings = computed(() => classroomStore.getCurrentRoundPairings())
const turnLabel = computed(() =>
  new Chess(props.fen).turn() === 'w' ? t('whiteToMove') : t('blackToMove')
)

// Whole-room Round Countdown Timer
const roundSecLeft = ref(classroomStore.state.roundMinutes * 60)
const roundRunning = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

function stopTimer() {
  roundRunning.value = false
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function setMinutes(mins: number) {
  stopTimer()
  classroomStore.state.roundMinutes = mins
  roundSecLeft.value = mins * 60
}

function toggleTimer() {
  if (roundRunning.value) {
    stopTimer()
    return
  }
  if (roundSecLeft.value <= 0) roundSecLeft.value = classroomStore.state.roundMinutes * 60
  roundRunning.value = true
  timer = setInterval(() => {
    roundSecLeft.value = Math.max(0, roundSecLeft.value - 1)
    if (roundSecLeft.value === 60) {
      playSound('check', progressStore.state.prefs.sound)
    }
    if (roundSecLeft.value === 0) {
      stopTimer()
      playSound('checkmate', progressStore.state.prefs.sound)
    }
  }, 1000)
}

function formatClock(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

onBeforeUnmount(stopTimer)
</script>

<template>
  <div class="modal-backdrop fullscreen-modal" role="dialog" aria-modal="true" @click.self="$emit('close')">
    <!-- FULLSCREEN "SET UP YOUR BOARDS!" PROJECTION -->
    <div v-if="mode === 'freeze'" class="freeze-shell">
      <div class="freeze-header">
        <div>
          <h2>{{ t('setupFreeze') }}</h2>
          <p>{{ t('setupFreezeSub') }}</p>
        </div>
        <div class="freeze-right">
          <span class="turn-pill">{{ turnLabel }}</span>
          <button type="button" class="btn-secondary" @click="$emit('close')">
            <Icon :icon="X" :size="18" />
            <span>{{ t('done') }}</span>
          </button>
        </div>
      </div>

      <div class="freeze-board-wrap">
        <ChessBoard
          :fen="fen"
          :orientation="orientation"
          :interactive="false"
          :arrows="arrows"
          :circles="circles"
          :smartboard="true"
        />
      </div>
    </div>

    <!-- 5-TABLE / 10-STUDENT ROUND-ROBIN PAIRING BOARD + ROOM TIMER -->
    <div v-else class="modal-card wide-modal">
      <div class="modal-head">
        <h2>{{ t('roundPairings') }} · {{ t('roundLabel') }} {{ classroomStore.state.roundNumber }} / 9</h2>
        <button type="button" class="ghost-btn compact" aria-label="Close" @click="$emit('close')">
          <Icon :icon="X" :size="20" />
        </button>
      </div>

      <div class="round-timer-bar">
        <div class="chip-group">
          <button
            v-for="m in [5, 10, 15, 20]"
            :key="m"
            type="button"
            :class="['chip-btn', { active: classroomStore.state.roundMinutes === m }]"
            @click="setMinutes(m)"
          >
            {{ m }} min
          </button>
        </div>
        <strong class="giant-clock" :class="{ urgent: roundRunning && roundSecLeft <= 60 }">
          {{ formatClock(roundSecLeft) }}
        </strong>
        <div class="btn-row">
          <button type="button" class="btn-primary" @click="toggleTimer">
            <Icon :icon="roundRunning ? Pause : Play" :size="17" />
            <span>{{ roundRunning ? t('pause') : t('start') }}</span>
          </button>
          <button type="button" class="btn-secondary icon-only" aria-label="Reset" @click="setMinutes(classroomStore.state.roundMinutes)">
            <Icon :icon="RotateCcw" :size="17" />
          </button>
        </div>
      </div>

      <div class="tables-grid">
        <div v-for="row in pairings" :key="row.table" class="table-card">
          <span class="table-num">Table {{ row.table }}</span>
          <div class="table-match">
            <span class="player-side white-side">♔ {{ row.white }}</span>
            <span class="vs-badge">vs</span>
            <span class="player-side black-side">♚ {{ row.black }}</span>
          </div>
        </div>
      </div>

      <div class="btn-row">
        <button type="button" class="btn-secondary" @click="classroomStore.prevRound()">
          <Icon :icon="ChevronLeft" :size="17" />
          <span>{{ t('prevItem') }}</span>
        </button>
        <button type="button" class="btn-primary" @click="classroomStore.nextRound()">
          <span>{{ t('nextRound') }}</span>
          <Icon :icon="ChevronRight" :size="17" />
        </button>
      </div>
    </div>
  </div>
</template>
