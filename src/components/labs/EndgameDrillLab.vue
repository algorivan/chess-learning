<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { Chess, type Move } from 'chess.js'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Crown,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide'
import ChessBoard from '../ChessBoard.vue'
import Icon from '../Icon.vue'
import { EngineCancelledError, evaluate, stopEngine } from '../../core/engine'
import { pick, t } from '../../core/i18n'
import { playMoveSound, playSound } from '../../core/sound'
import { progressStore } from '../../core/srs'
import { PLAYABLE_ENDGAMES } from '../../data/curriculum'
import type { ArrowMark } from '../../core/types'

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'open-studio', fen: string): void
}>()

const activeIdx = ref(0)
const drill = computed(() => PLAYABLE_ENDGAMES[activeIdx.value])

const history = ref<{ fen: string; move?: Move }[]>([{ fen: drill.value.fen }])
const busy = ref(false)
const won = ref(false)
const failedReason = ref('')
const evalScore = ref<number | null>(null)
const arrows = ref<ArrowMark[]>([])
const showTip = ref(false)
let token = 0

const currentFen = computed(() => history.value[history.value.length - 1].fen)
const lastMove = computed(() => {
  const m = history.value[history.value.length - 1].move
  return m ? { from: m.from, to: m.to } : null
})
const currentGame = computed(() => new Chess(currentFen.value))
const playerMovesCount = computed(() => Math.ceil((history.value.length - 1) / 2))

function cancel() {
  token += 1
  busy.value = false
  stopEngine()
}

onBeforeUnmount(cancel)

function loadDrill(idx: number) {
  cancel()
  activeIdx.value = ((idx % PLAYABLE_ENDGAMES.length) + PLAYABLE_ENDGAMES.length) % PLAYABLE_ENDGAMES.length
  history.value = [{ fen: drill.value.fen }]
  won.value = false
  failedReason.value = ''
  evalScore.value = null
  arrows.value = []
  showTip.value = false
}

function handleMove(payload: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }) {
  if (busy.value || won.value || failedReason.value) return
  const g = new Chess(currentFen.value)
  if (g.turn() !== drill.value.playerColor) return

  let m: Move
  try {
    m = g.move(payload)
  } catch {
    playSound('illegal', progressStore.state.prefs.sound)
    return
  }

  arrows.value = []
  history.value.push({ fen: g.fen(), move: m })
  playMoveSound(m, progressStore.state.prefs.sound, g)

  // Check goal completion!
  if (g.isCheckmate()) {
    won.value = true
    progressStore.markEndgameComplete(drill.value.id)
    return
  }
  if (drill.value.goal === 'promote' && m.promotion) {
    won.value = true
    progressStore.markEndgameComplete(drill.value.id)
    playSound('solve', progressStore.state.prefs.sound)
    return
  }
  if (g.isStalemate() || g.isDraw()) {
    failedReason.value = t('stalemate')
    return
  }

  // Trigger Stockfish opponent reply
  const myToken = ++token
  busy.value = true
  void (async () => {
    try {
      const res = await evaluate(g.fen(), 8, 550, drill.value.stockfishSkill)
      if (myToken !== token) return
      evalScore.value = res.value
      if (res.move) {
        const nextGame = new Chess(g.fen())
        const reply = nextGame.move(res.move)
        history.value.push({ fen: nextGame.fen(), move: reply })
        playMoveSound(reply, progressStore.state.prefs.sound, nextGame)
        if (nextGame.isDraw() || nextGame.isStalemate()) {
          failedReason.value = t('draw')
        }
      }
    } catch (e) {
      if (!(e instanceof EngineCancelledError) && myToken === token) {
        failedReason.value = t('engineError')
      }
    } finally {
      if (myToken === token) busy.value = false
    }
  })()
}

function takeback() {
  if (busy.value || history.value.length <= 1) return
  // Pop back to player's turn
  history.value.pop()
  if (history.value.length > 1 && new Chess(currentFen.value).turn() !== drill.value.playerColor) {
    history.value.pop()
  }
  won.value = false
  failedReason.value = ''
  arrows.value = []
}

async function requestCoachHint() {
  if (busy.value || won.value) return
  const myToken = ++token
  busy.value = true
  try {
    const res = await evaluate(currentFen.value, 10, 600, 20)
    if (myToken !== token || !res.move) return
    const m = new Chess(currentFen.value).move(res.move)
    arrows.value = [{ from: m.from, to: m.to, color: '#137356' }]
    evalScore.value = res.value
  } catch {
    // ignore
  } finally {
    if (myToken === token) busy.value = false
  }
}
</script>

<template>
  <div class="workspace-grid">
    <ChessBoard
      :fen="currentFen"
      :orientation="drill.playerColor"
      :interactive="!busy && !won && !failedReason && currentGame.turn() === drill.playerColor"
      :last-move="lastMove"
      :arrows="arrows"
      :show-legal="progressStore.state.prefs.showLegal"
      :show-captured="true"
      :eval-score="evalScore"
      :show-eval-bar="progressStore.state.prefs.showEvalBar && evalScore !== null"
      @move="handleMove"
    />

    <aside class="coach-panel">
      <div class="panel-top-row">
        <button type="button" class="ghost-btn" @click="emit('back')">
          <Icon :icon="ArrowLeft" :size="16" />
          <span>{{ t('backToHub') }}</span>
        </button>
        <span class="step-pill">{{ activeIdx + 1 }} / {{ PLAYABLE_ENDGAMES.length }}</span>
      </div>

      <select
        class="select-input"
        :value="activeIdx"
        @change="loadDrill(Number(($event.target as HTMLSelectElement).value))"
      >
        <option v-for="(eg, i) in PLAYABLE_ENDGAMES" :key="eg.id" :value="i">
          {{ progressStore.state.completedEndgames.includes(eg.id) ? '✓ ' : '' }}{{ pick(eg.title) }}
        </option>
      </select>

      <h1 class="panel-heading">{{ pick(drill.title) }}</h1>

      <div class="panel-body">
        <p class="prompt-copy">{{ pick(drill.summary) }}</p>

        <div class="badge-row">
          <span class="mode-tag guided">
            <Icon :icon="Crown" :size="13" />
            {{ drill.goal === 'checkmate' ? t('checkmate') : t('promoteTo') }}
          </span>
          <span class="motif-tag">{{ playerMovesCount }} / {{ drill.targetMoves }} moves</span>
        </div>

        <div v-if="showTip" class="callout info">
          <Icon :icon="Lightbulb" :size="18" />
          <p>{{ pick(drill.tip) }}</p>
        </div>

        <div v-if="won" class="callout success">
          <Icon :icon="CheckCircle2" :size="20" />
          <div>
            <strong>{{ t('endgameMastered') }}</strong>
            <p>{{ pick(drill.tip) }}</p>
          </div>
        </div>

        <div v-else-if="failedReason" class="callout warn">
          <p>{{ failedReason }} — {{ t('tryAgain') }}</p>
        </div>

        <div v-if="!won" class="btn-row">
          <button type="button" class="btn-secondary" @click="showTip = !showTip">
            <Icon :icon="Lightbulb" :size="16" />
            <span>{{ t('hintConcept') }}</span>
          </button>
          <button type="button" class="btn-secondary" :disabled="busy" @click="requestCoachHint">
            <Icon :icon="Sparkles" :size="16" />
            <span>{{ t('coachHint') }}</span>
          </button>
        </div>

        <div class="btn-row nav-controls">
          <button
            type="button"
            class="btn-secondary"
            :disabled="busy || history.length <= 1"
            @click="takeback"
          >
            <Icon :icon="Undo2" :size="16" />
            <span>{{ t('takeback') }}</span>
          </button>
          <button type="button" class="btn-secondary" @click="loadDrill(activeIdx)">
            <Icon :icon="RotateCcw" :size="16" />
            <span>{{ t('tryAgain') }}</span>
          </button>
          <button type="button" class="btn-primary" @click="loadDrill(activeIdx + 1)">
            <span>{{ t('nextItem') }}</span>
            <Icon :icon="ChevronRight" :size="16" />
          </button>
        </div>
      </div>

      <div class="panel-footer">
        <button type="button" class="text-link-btn" @click="emit('open-studio', currentFen)">
          {{ t('openInStudio') }} →
        </button>
      </div>
    </aside>
  </div>
</template>
