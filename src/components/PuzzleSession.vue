<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Chess, type Square } from 'chess.js'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide'
import ChessBoard from './ChessBoard.vue'
import Icon from './Icon.vue'
import { stopEngine } from '../core/engine'
import { pick, t } from '../core/i18n'
import { playMoveSound, playSound } from '../core/sound'
import { progressStore } from '../core/srs'
import { checkPuzzleMove, findRefutation } from '../core/validator'
import { MOTIF_LABELS } from '../data/puzzles'
import type { ArrowMark, CircleMark, PuzzleItem } from '../core/types'

const props = withDefaults(
  defineProps<{
    puzzles: PuzzleItem[]
    startIndex?: number
    /** When true, hides motif/title spoilers until solved (SRS Blind Pattern Review). */
    blindMode?: boolean
  }>(),
  {
    startIndex: 0,
    blindMode: false,
  }
)

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'open-studio', fen: string): void
}>()

const index = ref(props.startIndex)
const puzzle = computed(() => props.puzzles[index.value] ?? props.puzzles[0])

const currentFen = ref(puzzle.value.fen)
const plyIndex = ref(0)
const lastMove = ref<{ from: string; to: string } | null>(null)
const orientation = ref<'w' | 'b'>('w')
const solved = ref(false)
const revealed = ref(false)
const hintLevel = ref<0 | 1 | 2>(0)
const hintSquare = ref('')
const mistakes = ref(0)

const feedbackText = ref('')
const feedbackTone = ref<'neutral' | 'success' | 'warn'>('neutral')
const lastWrongMove = ref<string>('')
const checkingRefutation = ref(false)
const arrows = ref<ArrowMark[]>([])
const circles = ref<CircleMark[]>([])

function initPuzzle(idx: number) {
  stopEngine()
  const clamped = ((idx % props.puzzles.length) + props.puzzles.length) % props.puzzles.length
  index.value = clamped
  const p = props.puzzles[clamped]
  currentFen.value = p.fen
  plyIndex.value = 0
  lastMove.value = null
  orientation.value = new Chess(p.fen).turn()
  solved.value = false
  revealed.value = false
  hintLevel.value = 0
  hintSquare.value = ''
  mistakes.value = 0
  feedbackText.value = ''
  feedbackTone.value = 'neutral'
  lastWrongMove.value = ''
  checkingRefutation.value = false
  arrows.value = []
  circles.value = []
}

watch(
  () => [props.puzzles, props.startIndex] as const,
  ([, start]) => initPuzzle(start),
  { immediate: true }
)

onBeforeUnmount(stopEngine)

const displayTitle = computed(() => {
  if (props.blindMode && !solved.value && !revealed.value) {
    return `${t('dailyReview')} #${index.value + 1}`
  }
  return pick(puzzle.value.title)
})

const displayPrompt = computed(() =>
  props.blindMode && !solved.value && !revealed.value
    ? pick(puzzle.value.blindPrompt)
    : pick(puzzle.value.guidedPrompt)
)

const turnLabel = computed(() => {
  const g = new Chess(currentFen.value)
  if (g.isCheckmate()) return t('checkmate')
  if (g.isStalemate()) return t('stalemate')
  const side = g.turn() === 'w' ? t('whiteToMove') : t('blackToMove')
  return g.isCheck() ? `${side} · ${t('check')}` : side
})

function handleMove(payload: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }) {
  if (solved.value || revealed.value) return
  const game = new Chess(currentFen.value)
  let moved
  try {
    moved = game.move(payload)
  } catch {
    playSound('wrong', progressStore.state.prefs.sound)
    return
  }

  const res = checkPuzzleMove(puzzle.value, currentFen.value, plyIndex.value, moved.san)

  if (!res.correct) {
    mistakes.value += 1
    lastWrongMove.value = moved.san
    feedbackText.value = t('wrongMove')
    feedbackTone.value = 'warn'
    arrows.value = []
    playSound('wrong', progressStore.state.prefs.sound)
    return
  }

  // Correct move!
  lastWrongMove.value = ''
  hintSquare.value = ''
  arrows.value = []

  // Step 1: display user's move immediately
  const afterUser = new Chess(currentFen.value)
  const userMove = afterUser.move(moved.san)
  currentFen.value = afterUser.fen()
  lastMove.value = { from: userMove.from, to: userMove.to }

  if (res.solved) {
    plyIndex.value = puzzle.value.line.length
    finishSolved(afterUser.isCheckmate())
    return
  }

  playMoveSound(userMove, progressStore.state.prefs.sound, afterUser)

  // Step 2: play opponent reply smoothly
  if (res.reply) {
    const reply = res.reply
    plyIndex.value += 2
    setTimeout(() => {
      currentFen.value = res.nextFen
      lastMove.value = { from: reply.from, to: reply.to }
      playMoveSound(reply, progressStore.state.prefs.sound, new Chess(res.nextFen))
    }, 360)
  }
}

function finishSolved(isMate = false) {
  solved.value = true
  const outcome =
    revealed.value
      ? 'missed'
      : mistakes.value === 0 && hintLevel.value === 0
        ? 'clean'
        : 'assisted'
  progressStore.recordPuzzleOutcome(puzzle.value.id, outcome)
  feedbackTone.value = 'success'
  feedbackText.value = outcome === 'clean' ? t('solvedClean') : t('solvedAssisted')
  arrows.value = [...(puzzle.value.postArrows ?? [])]
  circles.value = [...(puzzle.value.postCircles ?? [])]
  playSound(isMate ? 'checkmate' : 'solve', progressStore.state.prefs.sound)
}

function requestNextHint() {
  if (solved.value || revealed.value) return
  if (hintLevel.value === 0) {
    hintLevel.value = 1
    return
  }
  if (hintLevel.value === 1) {
    hintLevel.value = 2
    try {
      const g = new Chess(currentFen.value)
      const expected = puzzle.value.line[plyIndex.value]
      const m = g.move(expected)
      hintSquare.value = m.from
    } catch {
      // ignore
    }
  }
}

function revealSolution() {
  if (solved.value || revealed.value) return
  revealed.value = true
  mistakes.value += 1
  progressStore.recordPuzzleOutcome(puzzle.value.id, 'missed')

  const g = new Chess(puzzle.value.fen)
  let last: { from: string; to: string } | null = null
  for (const san of puzzle.value.line) {
    const m = g.move(san)
    last = { from: m.from, to: m.to }
  }
  currentFen.value = g.fen()
  lastMove.value = last
  plyIndex.value = puzzle.value.line.length
  arrows.value = [...(puzzle.value.postArrows ?? [])]
  circles.value = [...(puzzle.value.postCircles ?? [])]
  feedbackTone.value = 'neutral'
  feedbackText.value = `${puzzle.value.line.join(' ')}`
}

async function inspectWrongMoveRefutation() {
  if (!lastWrongMove.value || checkingRefutation.value) return
  checkingRefutation.value = true
  try {
    const res = await findRefutation(currentFen.value, lastWrongMove.value)
    if (res.replySan && res.replyFrom && res.replyTo) {
      feedbackText.value = `${lastWrongMove.value}? ${t('refutationPrefix')} ${res.replySan}!`
      arrows.value = [{ from: res.replyFrom as Square, to: res.replyTo as Square, color: '#bc3836' }]
    } else {
      feedbackText.value = t('wrongMove')
    }
  } catch {
    feedbackText.value = t('engineError')
  } finally {
    checkingRefutation.value = false
  }
}
</script>

<template>
  <div class="workspace-grid">
    <ChessBoard
      :fen="currentFen"
      :orientation="orientation"
      :interactive="!solved && !revealed"
      :last-move="lastMove"
      :arrows="arrows"
      :circles="circles"
      :hint-square="hintSquare"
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
        <span class="step-pill">{{ index + 1 }} / {{ puzzles.length }}</span>
      </div>

      <div class="badge-row">
        <span :class="['mode-tag', blindMode ? 'blind' : 'guided']">
          {{ blindMode ? t('blindBadge') : t('guidedBadge') }}
        </span>
        <span v-if="!blindMode || solved || revealed" class="motif-tag">
          {{ pick(MOTIF_LABELS[puzzle.motif]) }}
        </span>
      </div>

      <div class="turn-indicator">
        <span class="turn-dot" :class="{ dark: new Chess(currentFen).turn() === 'b' }" />
        <span>{{ turnLabel }}</span>
      </div>

      <h1 class="panel-heading">{{ displayTitle }}</h1>

      <div class="panel-body">
        <p class="prompt-copy">{{ displayPrompt }}</p>

        <!-- Active Thinking Routine Accordion -->
        <details v-if="!solved && !revealed" class="thinking-cue">
          <summary>{{ t('thinkingCue') }}</summary>
          <ul>
            <li>{{ t('cue1') }}</li>
            <li>{{ t('cue2') }}</li>
            <li>{{ t('cue3') }}</li>
          </ul>
        </details>

        <!-- Conceptual Hint (Tier 1) -->
        <div v-if="hintLevel >= 1 && !solved && !revealed" class="callout info">
          <Icon :icon="Lightbulb" :size="18" />
          <p>{{ pick(puzzle.hint) }}</p>
        </div>

        <!-- Live Feedback & Engine Refutation -->
        <div v-if="feedbackText" :class="['callout', feedbackTone]">
          <Icon
            v-if="feedbackTone === 'success'"
            :icon="CheckCircle2"
            :size="18"
          />
          <Icon
            v-else-if="feedbackTone === 'warn'"
            :icon="ShieldAlert"
            :size="18"
          />
          <div class="callout-stack">
            <p>{{ feedbackText }}</p>
            <button
              v-if="lastWrongMove && !solved && !revealed"
              type="button"
              class="inline-action-btn"
              :disabled="checkingRefutation"
              @click="inspectWrongMoveRefutation"
            >
              <Icon :icon="Target" :size="14" />
              <span>
                {{
                  checkingRefutation
                    ? t('checkingRefutation')
                    : t('showWhyFails')
                }}
              </span>
            </button>
          </div>
        </div>

        <!-- Post-Solve Explanation Card -->
        <div v-if="solved || revealed" class="explanation-card">
          <div class="explanation-header">
            <Icon :icon="Sparkles" :size="16" />
            <strong>{{ t('whyItWorks') }}</strong>
          </div>
          <p>{{ pick(puzzle.explanation) }}</p>
          <div class="solution-line">
            <span v-for="(san, i) in puzzle.line" :key="i" class="move-chip">
              {{ san }}
            </span>
          </div>
          <a
            v-if="puzzle.url"
            :href="puzzle.url"
            target="_blank"
            rel="noopener noreferrer"
            class="source-link"
          >
            {{ t('sourceStudy') }} ↗
          </a>
          <small v-else-if="puzzle.source" class="source-note">
            {{ puzzle.source }}
          </small>
        </div>

        <!-- Action Controls -->
        <div v-if="!solved && !revealed" class="btn-row">
          <button
            v-if="hintLevel < 2"
            type="button"
            class="btn-secondary"
            @click="requestNextHint"
          >
            <Icon :icon="Lightbulb" :size="16" />
            <span>{{ hintLevel === 0 ? t('hintConcept') : t('hintPiece') }}</span>
          </button>
          <button type="button" class="btn-secondary" @click="revealSolution">
            <Icon :icon="Eye" :size="16" />
            <span>{{ t('revealSolution') }}</span>
          </button>
        </div>

        <div class="btn-row nav-controls">
          <button
            type="button"
            class="btn-secondary icon-only"
            :aria-label="t('prevItem')"
            @click="initPuzzle(index - 1)"
          >
            <Icon :icon="ChevronLeft" :size="18" />
          </button>
          <button
            type="button"
            class="btn-secondary"
            @click="initPuzzle(index)"
          >
            <Icon :icon="RotateCcw" :size="16" />
            <span>{{ t('tryAgain') }}</span>
          </button>
          <button
            type="button"
            class="btn-primary"
            @click="initPuzzle(index + 1)"
          >
            <span>{{ t('nextItem') }}</span>
            <Icon :icon="ChevronRight" :size="18" />
          </button>
        </div>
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
