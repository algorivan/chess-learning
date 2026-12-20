<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Chess } from 'chess.js'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide'
import ChessBoard from './ChessBoard.vue'
import Icon from './Icon.vue'
import { pick, t } from '../core/i18n'
import { playSound } from '../core/sound'
import { progressStore } from '../core/srs'
import type { ArrowMark, CircleMark, MicroLesson } from '../core/types'

const props = defineProps<{
  lesson: MicroLesson
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'completed', lessonId: string): void
  (e: 'open-studio', fen: string): void
}>()

const stepIndex = ref(0)
const currentFen = ref(props.lesson.steps[0].fen)
const lastMove = ref<{ from: string; to: string } | null>(null)
const stepSolved = ref(false)
const showHint = ref(false)
const feedbackText = ref('')
const feedbackTone = ref<'neutral' | 'success' | 'warn'>('neutral')
const stepArrows = ref<ArrowMark[]>([])
const stepCircles = ref<CircleMark[]>([])
const lessonDone = ref(false)

const step = computed(() => props.lesson.steps[stepIndex.value])
const orientation = computed<'w' | 'b'>(() => {
  if (step.value.orientation) return step.value.orientation
  return new Chess(step.value.fen).turn()
})

const turnLabel = computed(() => {
  const g = new Chess(currentFen.value)
  return g.turn() === 'w' ? t('whiteToMove') : t('blackToMove')
})

function loadStep(idx: number) {
  stepIndex.value = idx
  const s = props.lesson.steps[idx]
  currentFen.value = s.fen
  lastMove.value = null
  stepSolved.value = false
  showHint.value = false
  feedbackText.value = ''
  feedbackTone.value = 'neutral'
  stepArrows.value = [...(s.arrows ?? [])]
  stepCircles.value = [...(s.circles ?? [])]
  lessonDone.value = false
}

watch(
  () => props.lesson.id,
  () => loadStep(0)
)

function handleMove(payload: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }) {
  if (stepSolved.value) return
  const game = new Chess(currentFen.value)
  let move
  try {
    move = game.move(payload)
  } catch {
    playSound('wrong', progressStore.state.prefs.sound)
    return
  }

  const accepted = step.value.accepted.find(
    (a) => a.san === move.san || (a.san.endsWith('#') && move.san.endsWith('#'))
  )

  if (accepted) {
    lastMove.value = { from: move.from, to: move.to }
    currentFen.value = game.fen()
    stepArrows.value = [...(accepted.arrows ?? [])]
    feedbackText.value = pick(accepted.feedback)
    feedbackTone.value = 'success'
    stepSolved.value = true
    playSound(
      move.san.includes('#') ? 'solve' : move.captured ? 'capture' : move.san.includes('+') ? 'check' : 'move',
      progressStore.state.prefs.sound
    )

    if (accepted.reply) {
      const replySan = accepted.reply
      setTimeout(() => {
        if (!stepSolved.value) return
        try {
          const nextGame = new Chess(currentFen.value)
          const r = nextGame.move(replySan)
          currentFen.value = nextGame.fen()
          lastMove.value = { from: r.from, to: r.to }
          playSound(r.captured ? 'capture' : 'move', progressStore.state.prefs.sound)
        } catch {
          // ignore if step changed
        }
      }, 420)
    }
    return
  }

  // Check if the learner fell into an explicit teaching trap
  const trap = step.value.traps?.find((tr) => tr.san === move.san)
  playSound('wrong', progressStore.state.prefs.sound)
  if (trap) {
    feedbackText.value = pick(trap.feedback)
    feedbackTone.value = 'warn'
    stepArrows.value = [...(trap.arrows ?? [])]
  } else {
    feedbackText.value = pick(step.value.fallbackFeedback)
    feedbackTone.value = 'warn'
  }
}

function advance() {
  if (stepIndex.value + 1 < props.lesson.steps.length) {
    loadStep(stepIndex.value + 1)
  } else {
    lessonDone.value = true
    progressStore.markLessonComplete(props.lesson.id)
    playSound('solve', progressStore.state.prefs.sound)
    emit('completed', props.lesson.id)
  }
}
</script>

<template>
  <div class="workspace-grid">
    <ChessBoard
      :fen="currentFen"
      :orientation="orientation"
      :interactive="!stepSolved"
      :last-move="lastMove"
      :arrows="stepArrows"
      :circles="stepCircles"
      :show-legal="progressStore.state.prefs.showLegal"
      :announcement="feedbackText"
      @move="handleMove"
    />

    <aside class="coach-panel">
      <div class="panel-top-row">
        <button type="button" class="ghost-btn" @click="emit('back')">
          <Icon :icon="ArrowLeft" :size="16" />
          <span>{{ t('backToHub') }}</span>
        </button>
        <span class="step-pill">
          {{ t('stepOf') }} {{ stepIndex + 1 }} / {{ lesson.steps.length }}
        </span>
      </div>

      <div class="turn-indicator">
        <span class="turn-dot" :class="{ dark: new Chess(currentFen).turn() === 'b' }" />
        <span>{{ turnLabel }}</span>
      </div>

      <h1 class="panel-heading">{{ pick(lesson.title) }}</h1>

      <div class="progress-track" aria-hidden="true">
        <div
          class="progress-fill"
          :style="{
            width: `${((stepIndex + (stepSolved ? 1 : 0)) / lesson.steps.length) * 100}%`,
          }"
        />
      </div>

      <div class="panel-body">
        <template v-if="lessonDone">
          <div class="callout success">
            <Icon :icon="Sparkles" :size="20" />
            <div>
              <strong>{{ t('lessonComplete') }}</strong>
              <p>{{ pick(lesson.summary) }}</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-secondary" @click="loadStep(0)">
              <Icon :icon="RotateCcw" :size="16" />
              <span>{{ t('tryAgain') }}</span>
            </button>
            <button type="button" class="btn-primary" @click="emit('back')">
              <span>{{ t('backToHub') }}</span>
              <Icon :icon="ChevronRight" :size="16" />
            </button>
          </div>
        </template>

        <template v-else>
          <p class="prompt-copy">{{ pick(step.prompt) }}</p>

          <div v-if="showHint && !stepSolved" class="callout info">
            <Icon :icon="Lightbulb" :size="18" />
            <p>{{ pick(step.hint) }}</p>
          </div>

          <div v-if="feedbackText" :class="['callout', feedbackTone]">
            <Icon v-if="feedbackTone === 'success'" :icon="CheckCircle2" :size="18" />
            <p>{{ feedbackText }}</p>
          </div>

          <div class="btn-row">
            <button
              v-if="!stepSolved"
              type="button"
              class="btn-secondary"
              @click="showHint = true"
            >
              <Icon :icon="Lightbulb" :size="16" />
              <span>{{ t('hintConcept') }}</span>
            </button>

            <button
              v-if="stepSolved"
              type="button"
              class="btn-primary"
              @click="advance"
            >
              <span>
                {{
                  stepIndex + 1 < lesson.steps.length
                    ? t('nextItem')
                    : t('finishLesson')
                }}
              </span>
              <Icon :icon="ChevronRight" :size="16" />
            </button>
          </div>
        </template>
      </div>

      <div class="panel-footer">
        <button
          type="button"
          class="text-link-btn"
          @click="emit('open-studio', currentFen)"
        >
          {{ t('openInStudio') }} →
        </button>
      </div>
    </aside>
  </div>
</template>
