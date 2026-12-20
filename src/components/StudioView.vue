<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Chess, type Move, type Square } from 'chess.js'
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Crosshair,
  Dices,
  Eraser,
  Eye,
  EyeOff,
  FlipVertical2,
  GitFork,
  GraduationCap,
  Maximize2,
  Monitor,
  MousePointer2,
  MoveUpRight,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  SquareDashed,
  Trash2,
  Undo2,
} from 'lucide'
import ChessBoard, { type BoardToolMode } from './ChessBoard.vue'
import ClassroomPanel from './studio/ClassroomPanel.vue'
import RoundBoardModal from './studio/RoundBoardModal.vue'
import Icon from './Icon.vue'
import piecesImg from '../assets/pieces.json'
import { classroomStore, encodeStudioShareHash } from '../core/classroom'
import { t } from '../core/i18n'
import { playMoveSound, playSound } from '../core/sound'
import { progressStore } from '../core/srs'
import type { ArrowMark, CircleMark, LabKind } from '../core/types'

const props = defineProps<{
  initialFen?: string
  wide?: boolean
}>()

const emit = defineEmits<{
  (e: 'train-position', payload: { kind: LabKind; fen: string }): void
  (e: 'toast', message: string): void
}>()

const ALL_SQUARES: Square[] = Array.from({ length: 64 }, (_, i) => {
  const file = 'abcdefgh'[i % 8]
  const rank = 8 - Math.floor(i / 8)
  return `${file}${rank}` as Square
})

const ANNOTATION_COLORS = ['#137356', '#bc3836', '#eda519', '#2464ae']

interface HistoryEntry {
  fen: string
  move?: Move
}

const initialStartFen = new Chess().fen()
const history = ref<HistoryEntry[]>([{ fen: props.initialFen || initialStartFen }])
const cursor = ref(0)
const backup = ref<{ history: HistoryEntry[]; cursor: number } | null>(null)
const orientation = ref<'w' | 'b'>('w')

// Whiteboard tools
const toolMode = ref<BoardToolMode>('move')
const drawColor = ref(ANNOTATION_COLORS[0])
const arrows = ref<ArrowMark[]>([])
const circles = ref<CircleMark[]>([])
const keepMarks = ref(false)
const hideMarks = ref(false)
const hideMoves = ref(false)

// Vision & Hide overlays
type VisionMode = 'off' | 'w' | 'b' | 'attacked' | 'undefended' | 'king-w' | 'king-b'
type StudioTab = 'moves' | 'classroom' | 'vision' | 'hide' | 'clock' | 'saved'
const panelTab = ref<StudioTab>('moves')
const visionMode = ref<VisionMode>('off')
const hideSide = ref<'none' | 'w' | 'b' | 'all'>('none')
const hiddenSquares = ref<string[]>([])

// Hisense Smartboard Classroom state
const votingPairId = ref<number | null>(null)
const classroomModal = ref<null | 'freeze' | 'pairings'>(null)

// Position Editor
const editorOpen = ref(false)
const editorPieces = ref<Record<string, string>>({})
const editorBrush = ref('K')
const editorTurn = ref<'w' | 'b'>('w')
const editorCastle = ref(false)
const editorFen = ref('')

// Saved positions form
const saveTitle = ref('')
const saveNote = ref('')
const showSaveForm = ref(false)

// Chess Clock (clean lifecycle timer — only active while running!)
const clockMinutes = ref(5)
const clockMs = ref<{ w: number; b: number }>({ w: 300000, b: 300000 })
const clockRunning = ref(false)
const clockExpired = ref<'' | 'w' | 'b'>('')
const clockActiveSide = ref<'w' | 'b'>('w')
let clockStamp = 0
let clockTimer: ReturnType<typeof setInterval> | null = null

const historyScrollEl = ref<HTMLElement | null>(null)

watch(
  () => props.initialFen,
  (fen) => {
    if (fen && fen !== currentEntry.value.fen) {
      loadFen(fen)
    }
  }
)

const currentEntry = computed(() => history.value[cursor.value] ?? history.value[0])
const currentGame = computed(() => new Chess(currentEntry.value.fen))
const lastMove = computed(() =>
  currentEntry.value.move
    ? { from: currentEntry.value.move.from, to: currentEntry.value.move.to }
    : null
)

const statusText = computed(() => {
  const g = currentGame.value
  if (g.isCheckmate()) return t('checkmate')
  if (g.isStalemate()) return t('stalemate')
  if (g.isDraw()) return t('draw')
  const side = g.turn() === 'w' ? t('whiteToMove') : t('blackToMove')
  return g.isCheck() ? `${side} · ${t('check')}` : side
})

interface MoveRow {
  num: string
  w?: number
  b?: number
}

const moveRows = computed<MoveRow[]>(() => {
  const out: MoveRow[] = []
  history.value.slice(1).forEach((entry, idx) => {
    const m = entry.move!
    if (m.color === 'w' || !out.length) {
      out.push({ num: m.before.split(' ')[5] ?? String(out.length + 1) })
    }
    out[out.length - 1][m.color] = idx + 1
  })
  return out
})

const threats = computed<Record<string, 'red' | 'blue'>>(() => {
  const out: Record<string, 'red' | 'blue'> = {}
  if (editorOpen.value || visionMode.value === 'off') return out
  const g = currentGame.value

  if (visionMode.value === 'w' || visionMode.value === 'b') {
    for (const sq of ALL_SQUARES) {
      if (g.isAttacked(sq, visionMode.value)) {
        out[sq] = visionMode.value === 'w' ? 'blue' : 'red'
      }
    }
    return out
  }

  if (visionMode.value === 'king-w' || visionMode.value === 'king-b') {
    const targetSide = visionMode.value === 'king-w' ? 'w' : 'b'
    const enemySide = targetSide === 'w' ? 'b' : 'w'
    const kingSq = ALL_SQUARES.find((s) => {
      const p = g.get(s)
      return p?.type === 'k' && p.color === targetSide
    })
    if (!kingSq) return out
    const kf = kingSq.charCodeAt(0)
    const kr = Number(kingSq[1])
    for (const sq of ALL_SQUARES) {
      if (Math.abs(sq.charCodeAt(0) - kf) > 1 || Math.abs(Number(sq[1]) - kr) > 1) continue
      const p = g.get(sq)
      if (sq === kingSq) {
        if (g.isAttacked(sq, enemySide)) out[sq] = 'red'
      } else if (p?.color !== targetSide && g.isAttacked(sq, enemySide)) {
        out[sq] = 'red'
      }
    }
    return out
  }

  for (const sq of ALL_SQUARES) {
    const p = g.get(sq)
    if (!p) continue
    const enemy = p.color === 'w' ? 'b' : 'w'
    if (g.isAttacked(sq, enemy)) {
      if (visionMode.value === 'attacked' || !g.isAttacked(sq, p.color)) {
        out[sq] = 'red'
      }
    }
  }
  return out
})

function loadFen(fen: string) {
  pauseClock()
  history.value = [{ fen }]
  cursor.value = 0
  backup.value = null
  arrows.value = []
  circles.value = []
  editorOpen.value = false
  toolMode.value = 'move'
}

function goTo(idx: number) {
  cursor.value = Math.max(0, Math.min(history.value.length - 1, idx))
  if (!keepMarks.value) {
    arrows.value = []
    circles.value = []
  }
  nextTick(() => {
    historyScrollEl.value?.querySelector('.current')?.scrollIntoView?.({ block: 'nearest' })
  })
}

function handleMove(payload: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }) {
  tickClock()
  if (clockExpired.value && panelTab.value === 'clock') {
    emit('toast', t('reset'))
    return
  }
  const g = new Chess(currentEntry.value.fen)
  let moved: Move
  try {
    moved = g.move(payload)
  } catch {
    playSound('illegal', progressStore.state.prefs.sound)
    emit('toast', t('illegalMove'))
    return
  }

  history.value = [...history.value.slice(0, cursor.value + 1), { fen: g.fen(), move: moved }]
  goTo(cursor.value + 1)
  clockActiveSide.value = g.turn()
  if (g.isGameOver()) pauseClock()
  playMoveSound(moved, progressStore.state.prefs.sound, g)
}

function handleDrawArrow(payload: { from: string; to: string }) {
  const votePair = votingPairId.value
    ? classroomStore.state.pairs.find((p) => p.id === votingPairId.value)
    : null
  const color = votePair ? votePair.color : drawColor.value
  const label = votePair ? votePair.label : undefined

  if (label) {
    // Replace any previous arrow voted by this same pair so each pair has 1 clear vote!
    arrows.value = arrows.value.filter((a) => a.label !== label)
    arrows.value.push({ from: payload.from, to: payload.to, color, label })
    playSound('pickup', progressStore.state.prefs.sound)
    return
  }

  const existing = arrows.value.findIndex((a) => a.from === payload.from && a.to === payload.to)
  if (existing >= 0) {
    const sameColor = arrows.value[existing].color === color
    arrows.value.splice(existing, 1)
    if (sameColor) return
  }
  arrows.value.push({ from: payload.from, to: payload.to, color })
}

function toggleVotePair(pairId: number | null) {
  votingPairId.value = pairId
  if (pairId !== null) {
    toolMode.value = 'arrow'
    keepMarks.value = true
  } else if (toolMode.value === 'arrow') {
    toolMode.value = 'move'
  }
}

async function copyShareLink() {
  const hash = encodeStudioShareHash({
    fen: currentEntry.value.fen,
    orientation: orientation.value,
  })
  const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`
  try {
    await navigator.clipboard.writeText(fullUrl)
    emit('toast', t('linkCopied'))
  } catch {
    window.location.hash = hash
    emit('toast', t('linkCopied'))
  }
}

function quickPickFairPair() {
  const chosen = classroomStore.pickFairPair()
  playSound('solve', progressStore.state.prefs.sound)
  emit('toast', `${chosen.label}: ${chosen.studentA} & ${chosen.studentB}`)
}

function handleToggleMark(square: string) {
  const existing = circles.value.findIndex((c) => c.square === square)
  if (existing >= 0) {
    const sameColor = circles.value[existing].color === drawColor.value
    circles.value.splice(existing, 1)
    if (sameColor) return
  }
  circles.value.push({ square, color: drawColor.value })
}

function handleEraseSquare(square: string) {
  arrows.value = arrows.value.filter((a) => a.from !== square && a.to !== square)
  circles.value = circles.value.filter((c) => c.square !== square)
}

function handleToggleHide(square: string) {
  hiddenSquares.value = hiddenSquares.value.includes(square)
    ? hiddenSquares.value.filter((s) => s !== square)
    : [...hiddenSquares.value, square]
}

function clearMarks() {
  arrows.value = []
  circles.value = []
}

function revealAllHidden() {
  hideSide.value = 'none'
  hiddenSquares.value = []
  hideMarks.value = false
  hideMoves.value = false
  if (toolMode.value === 'pick-hide') toolMode.value = 'move'
}

function toggleVariation() {
  pauseClock()
  if (backup.value) {
    history.value = backup.value.history
    cursor.value = backup.value.cursor
    backup.value = null
  } else {
    backup.value = { history: [...history.value], cursor: cursor.value }
    history.value = history.value.slice(0, cursor.value + 1)
    clearMarks()
  }
}

function resetStudioBoard() {
  if (backup.value && !window.confirm(t('confirmDiscardVar'))) return
  loadFen(initialStartFen)
  resetClock()
}

// --- Position Editor ---
function openEditor() {
  if (backup.value && !window.confirm(t('confirmDiscardVar'))) return
  pauseClock()
  revealAllHidden()
  visionMode.value = 'off'
  const map: Record<string, string> = {}
  for (const row of currentGame.value.board()) {
    for (const p of row) {
      if (p) map[p.square] = p.color === 'w' ? p.type.toUpperCase() : p.type
    }
  }
  editorPieces.value = map
  editorTurn.value = currentGame.value.turn()
  editorFen.value = currentEntry.value.fen
  editorCastle.value = currentEntry.value.fen.split(' ')[2] !== '-'
  editorOpen.value = true
  toolMode.value = 'editor'
  clearMarks()
}

function syncEditorFen() {
  const p = editorPieces.value
  let rights = ''
  const checks: [string, string, string, string, string][] = [
    ['K', 'e1', 'K', 'h1', 'R'],
    ['Q', 'e1', 'K', 'a1', 'R'],
    ['k', 'e8', 'k', 'h8', 'r'],
    ['q', 'e8', 'k', 'a8', 'r'],
  ]
  for (const [flag, kSq, kPiece, rSq, rPiece] of checks) {
    if (editorCastle.value && p[kSq] === kPiece && p[rSq] === rPiece) rights += flag
  }
  const boardPart = ALL_SQUARES.map((s) => p[s] || '1')
    .join('')
    .match(/.{8}/g)!
    .map((row) => row.replace(/1+/g, (zeros) => String(zeros.length)))
    .join('/')
  editorFen.value = `${boardPart} ${editorTurn.value} ${rights || '-'} - 0 1`
}

function handleEditorAction(payload: { from: string; to: string }) {
  const next = { ...editorPieces.value }
  if (payload.from !== payload.to && next[payload.from]) {
    next[payload.to] = next[payload.from]
    delete next[payload.from]
  } else if (editorBrush.value) {
    next[payload.to] = editorBrush.value
  } else {
    delete next[payload.to]
  }
  editorPieces.value = next
  syncEditorFen()
}

function applyEditorFen() {
  try {
    const testGame = new Chess(editorFen.value.trim())
    const all = testGame.board().flat().filter(Boolean)
    const validKings = (['w', 'b'] as const).every(
      (col) => all.filter((p) => p!.color === col && p!.type === 'k').length === 1
    )
    if (!validKings) throw new Error('Kings')
    const oppKing = all.find((p) => p!.color !== testGame.turn() && p!.type === 'k')
    if (oppKing && testGame.isAttacked(oppKing.square, testGame.turn())) {
      throw new Error('Opponent king already in check')
    }
    loadFen(testGame.fen())
  } catch {
    emit('toast', 'Check both kings, side to move, and FEN syntax.')
  }
}

// --- Chess Clock ---
function tickClock() {
  if (!clockRunning.value) return
  const now = performance.now()
  const side = clockActiveSide.value
  clockMs.value[side] = Math.max(0, clockMs.value[side] - (now - clockStamp))
  clockStamp = now
  if (clockMs.value[side] === 0) {
    pauseClock()
    clockExpired.value = side
    playSound('wrong', progressStore.state.prefs.sound)
  }
}

function startOrPauseClock() {
  if (clockRunning.value) {
    pauseClock()
    return
  }
  if (clockExpired.value || currentGame.value.isGameOver()) return
  clockStamp = performance.now()
  clockActiveSide.value = currentGame.value.turn()
  clockRunning.value = true
  clockTimer = setInterval(tickClock, 100)
}

function pauseClock() {
  tickClock()
  clockRunning.value = false
  if (clockTimer) {
    clearInterval(clockTimer)
    clockTimer = null
  }
}

function resetClock() {
  pauseClock()
  clockExpired.value = ''
  clockMs.value = {
    w: clockMinutes.value * 60000,
    b: clockMinutes.value * 60000,
  }
}

function formatClock(ms: number): string {
  const totalSec = Math.ceil(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function saveCurrentPosition() {
  progressStore.savePosition(
    saveTitle.value || `Position (${moveRows.value.length} moves)`,
    saveNote.value,
    currentEntry.value.fen
  )
  saveTitle.value = ''
  saveNote.value = ''
  showSaveForm.value = false
  emit('toast', t('positionSaved'))
}

function onGlobalKeydown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  if (editorOpen.value || clockRunning.value) return
  if (e.key === 'ArrowLeft') goTo(cursor.value - 1)
  if (e.key === 'ArrowRight') goTo(cursor.value + 1)
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => {
  pauseClock()
  window.removeEventListener('keydown', onGlobalKeydown)
})

function selectPanelTab(tab: StudioTab) {
  panelTab.value = tab
  if (tab !== 'vision') visionMode.value = 'off'
  if (tab !== 'clock') pauseClock()
  if (tab !== 'hide' && toolMode.value === 'pick-hide') toolMode.value = 'move'
  if (tab !== 'classroom') votingPairId.value = null
}

const pieceLookup = piecesImg as Record<string, string>
</script>

<template>
  <div
    class="studio-layout"
    :class="{
      wide,
      mirrored: progressStore.state.prefs.mirrorStudio,
      'smartboard-active': progressStore.state.prefs.smartboardMode,
    }"
  >
    <!-- Classroom Whiteboard Tool Rail -->
    <aside class="tool-rail" aria-label="Board tools">
      <button
        type="button"
        :class="['tool-btn', { active: toolMode === 'move' && !editorOpen }]"
        :disabled="editorOpen"
        @click="toolMode = 'move'; votingPairId = null"
      >
        <Icon :icon="MousePointer2" :size="20" />
        <span>{{ t('toolMove') }}</span>
      </button>
      <button
        type="button"
        :class="['tool-btn', { active: toolMode === 'arrow' }]"
        :disabled="editorOpen"
        @click="toolMode = 'arrow'"
      >
        <Icon :icon="MoveUpRight" :size="20" />
        <span>{{ t('toolArrow') }}</span>
      </button>
      <button
        type="button"
        :class="['tool-btn', { active: toolMode === 'mark' }]"
        :disabled="editorOpen"
        @click="toolMode = 'mark'; votingPairId = null"
      >
        <Icon :icon="SquareDashed" :size="20" />
        <span>{{ t('toolMark') }}</span>
      </button>
      <button
        type="button"
        :class="['tool-btn', { active: toolMode === 'spotlight' }]"
        :disabled="editorOpen"
        @click="toolMode = 'spotlight'; votingPairId = null"
      >
        <Icon :icon="Crosshair" :size="20" />
        <span>{{ t('toolSpotlight') }}</span>
      </button>
      <button
        type="button"
        :class="['tool-btn', { active: toolMode === 'erase' }]"
        :disabled="editorOpen"
        @click="toolMode = 'erase'; votingPairId = null"
      >
        <Icon :icon="Eraser" :size="20" />
        <span>{{ t('toolErase') }}</span>
      </button>
      <div class="rail-divider" />
      <button
        type="button"
        class="tool-btn"
        @click="orientation = orientation === 'w' ? 'b' : 'w'"
      >
        <Icon :icon="FlipVertical2" :size="20" />
        <span>{{ t('toolFlip') }}</span>
      </button>
      <button
        type="button"
        :class="['tool-btn', { active: progressStore.state.prefs.smartboardMode }]"
        @click="progressStore.state.prefs.smartboardMode = !progressStore.state.prefs.smartboardMode"
      >
        <Icon :icon="Monitor" :size="20" />
        <span>{{ t('smartboardMode') }}</span>
      </button>
      <button
        type="button"
        :class="['tool-btn', { active: editorOpen }]"
        @click="editorOpen ? (editorOpen = false, toolMode = 'move') : openEditor()"
      >
        <Icon :icon="SlidersHorizontal" :size="20" />
        <span>{{ t('toolEditor') }}</span>
      </button>

      <div v-if="!editorOpen" class="color-dots">
        <button
          v-for="c in ANNOTATION_COLORS"
          :key="c"
          type="button"
          class="color-dot"
          :class="{ selected: drawColor === c }"
          :style="{ background: c }"
          :aria-label="`Color ${c}`"
          @click="drawColor = c; if (toolMode !== 'arrow' && toolMode !== 'mark') toolMode = 'arrow'"
        />
      </div>
    </aside>

    <!-- Board Stage -->
    <ChessBoard
      :fen="currentEntry.fen"
      :orientation="orientation"
      :tool-mode="toolMode"
      :draw-color="drawColor"
      :last-move="lastMove"
      :arrows="arrows"
      :circles="circles"
      :threats="threats"
      :hidden-squares="hiddenSquares"
      :hide-all-side="hideSide"
      :hide-marks="hideMarks"
      :show-captured="true"
      :smartboard="progressStore.state.prefs.smartboardMode"
      :show-legal="progressStore.state.prefs.showLegal"
      :editor-pieces="editorOpen ? editorPieces : null"
      @move="handleMove"
      @draw-arrow="handleDrawArrow"
      @toggle-mark="handleToggleMark"
      @erase-square="handleEraseSquare"
      @toggle-hide="handleToggleHide"
      @editor-action="handleEditorAction"
      @illegal="emit('toast', t('illegalMove'))"
    >
      <template #footer>
        <div
          v-if="!editorOpen && (toolMode !== 'move' || arrows.length || circles.length)"
          class="mark-pill"
        >
          <button
            v-if="toolMode !== 'move'"
            type="button"
            @click="toolMode = 'move'"
          >
            <Icon :icon="Check" :size="15" />
            <span>{{ t('done') }}</span>
          </button>
          <button
            type="button"
            :class="{ lit: keepMarks }"
            @click="keepMarks = !keepMarks"
          >
            {{ t('keepMarks') }}
          </button>
          <button type="button" @click="clearMarks">{{ t('clear') }}</button>
        </div>
      </template>
    </ChessBoard>

    <!-- Studio Right Panel -->
    <aside v-if="!wide" class="coach-panel studio-panel">
      <!-- Position Editor View -->
      <template v-if="editorOpen">
        <h1 class="panel-heading">{{ t('positionEditor') }}</h1>
        <div class="panel-body">
          <div class="piece-palette">
            <button
              v-for="p in 'KQRBNPkqrbnp'"
              :key="p"
              type="button"
              :class="['palette-btn', { active: editorBrush === p }]"
              @click="editorBrush = p"
            >
              <img :src="pieceLookup[p]" alt="" />
            </button>
          </div>
          <div class="btn-row">
            <button
              type="button"
              :class="['btn-secondary', { active: !editorBrush }]"
              @click="editorBrush = ''"
            >
              {{ t('toolErase') }}
            </button>
            <button
              type="button"
              class="btn-secondary"
              @click="editorPieces = {}; editorCastle = false; syncEditorFen()"
            >
              {{ t('clearBoard') }}
            </button>
          </div>
          <div class="field-row">
            <label>Turn</label>
            <select v-model="editorTurn" class="select-input" @change="syncEditorFen">
              <option value="w">{{ t('whiteBetter') }}</option>
              <option value="b">{{ t('blackBetter') }}</option>
            </select>
          </div>
          <label class="checkbox-row">
            <input v-model="editorCastle" type="checkbox" @change="syncEditorFen" />
            <span>{{ t('allowCastling') }}</span>
          </label>
          <label class="stack-field">
            <span>FEN</span>
            <textarea v-model="editorFen" rows="3" spellcheck="false" />
          </label>
          <div class="btn-row">
            <button
              type="button"
              class="btn-secondary"
              @click="editorOpen = false; toolMode = 'move'"
            >
              {{ t('cancel') }}
            </button>
            <button type="button" class="btn-primary" @click="applyEditorFen">
              {{ t('applyPosition') }}
            </button>
          </div>
        </div>
      </template>

      <!-- Standard Studio Tabs -->
      <template v-else>
        <div class="turn-indicator">
          <span class="turn-dot" :class="{ dark: currentGame.turn() === 'b' }" />
          <span>{{ statusText }}</span>
          <button
            type="button"
            class="ghost-btn compact push-right"
            :title="t('swapLayout')"
            :aria-label="t('swapLayout')"
            @click="progressStore.state.prefs.mirrorStudio = !progressStore.state.prefs.mirrorStudio"
          >
            <Icon :icon="ArrowLeftRight" :size="17" />
          </button>
          <button
            type="button"
            class="ghost-btn compact"
            :title="t('shareLink')"
            :aria-label="t('shareLink')"
            @click="copyShareLink"
          >
            <Icon :icon="Share2" :size="17" />
          </button>
          <button
            type="button"
            class="ghost-btn compact"
            :title="t('savePosition')"
            :aria-label="t('savePosition')"
            @click="panelTab = 'saved'; showSaveForm = true"
          >
            <Icon :icon="Bookmark" :size="17" />
          </button>
        </div>

        <div v-if="backup" class="callout info compact">
          <p>{{ t('variationBanner') }}</p>
        </div>

        <div class="studio-tabs" role="tablist">
          <button
            v-for="tab in (['moves', 'classroom', 'vision', 'hide', 'clock', 'saved'] as const)"
            :key="tab"
            type="button"
            role="tab"
            :aria-selected="panelTab === tab"
            :class="['studio-tab', { active: panelTab === tab }]"
            @click="selectPanelTab(tab)"
          >
            {{
              tab === 'moves'
                ? t('tabMoves')
                : tab === 'classroom'
                  ? t('classroomMode')
                  : tab === 'vision'
                    ? t('tabVision')
                    : tab === 'hide'
                      ? t('tabHide')
                      : tab === 'clock'
                        ? t('tabClock')
                        : t('tabSaved')
            }}
          </button>
        </div>

        <div class="panel-body">
          <!-- MOVES TAB -->
          <template v-if="panelTab === 'moves'">
            <div class="section-inline-head">
              <strong>{{ t('moveHistory') }}</strong>
              <button
                type="button"
                class="ghost-btn compact"
                :title="progressStore.state.prefs.showLegal ? t('legalHintsOn') : t('legalHintsOff')"
                @click="progressStore.state.prefs.showLegal = !progressStore.state.prefs.showLegal"
              >
                <Icon :icon="progressStore.state.prefs.showLegal ? Eye : EyeOff" :size="17" />
              </button>
            </div>

            <div v-if="hideMoves" class="empty-state">
              <button type="button" class="btn-secondary" @click="hideMoves = false">
                {{ t('revealAll') }}
              </button>
            </div>
            <div v-else class="move-table-wrap">
              <div class="move-table-head">
                <span>#</span>
                <span>{{ t('whiteBetter') }}</span>
                <span>{{ t('blackBetter') }}</span>
              </div>
              <div ref="historyScrollEl" class="move-table-scroll">
                <div v-for="row in moveRows" :key="row.num" class="move-table-row">
                  <span class="ply-num">{{ row.num }}.</span>
                  <button
                    v-for="side in (['w', 'b'] as const)"
                    :key="side"
                    type="button"
                    :disabled="!row[side]"
                    :class="{ current: cursor === row[side] }"
                    @click="row[side] && goTo(row[side]!)"
                  >
                    {{ row[side] ? history[row[side]!].move?.san : '·' }}
                  </button>
                </div>
                <div v-if="!moveRows.length" class="empty-state">
                  {{ t('noMovesYet') }}
                </div>
              </div>
            </div>

            <div class="transport-bar">
              <button type="button" :disabled="cursor === 0" aria-label="First" @click="goTo(0)">
                <Icon :icon="ChevronsLeft" :size="18" />
              </button>
              <button type="button" :disabled="cursor === 0" aria-label="Previous" @click="goTo(cursor - 1)">
                <Icon :icon="ChevronLeft" :size="18" />
              </button>
              <button
                type="button"
                :disabled="cursor === history.length - 1"
                aria-label="Next"
                @click="goTo(cursor + 1)"
              >
                <Icon :icon="ChevronRight" :size="18" />
              </button>
              <button
                type="button"
                :disabled="cursor === history.length - 1"
                aria-label="Last"
                @click="goTo(history.length - 1)"
              >
                <Icon :icon="ChevronsRight" :size="18" />
              </button>
            </div>

            <div class="btn-row">
              <button type="button" class="btn-primary" @click="toggleVariation">
                <Icon :icon="backup ? Undo2 : GitFork" :size="16" />
                <span>{{ backup ? t('returnMainLine') : t('tryVariation') }}</span>
              </button>
              <button
                type="button"
                class="btn-secondary icon-only"
                :title="t('resetBoard')"
                :aria-label="t('resetBoard')"
                @click="resetStudioBoard"
              >
                <Icon :icon="RotateCcw" :size="17" />
              </button>
            </div>

            <button
              type="button"
              class="btn-secondary"
              @click="emit('train-position', { kind: 'candidate', fen: currentEntry.fen })"
            >
              <Icon :icon="GraduationCap" :size="17" />
              <span>{{ t('trainFromHere') }}</span>
            </button>
          </template>

          <!-- CLASSROOM 5-PAIR TAB -->
          <ClassroomPanel
            v-else-if="panelTab === 'classroom'"
            :voting-pair-id="votingPairId"
            @toggle-vote-pair="toggleVotePair"
            @open-freeze="classroomModal = 'freeze'"
            @open-pairings="classroomModal = 'pairings'"
            @flash-hide="(h) => (hideSide = h ? 'all' : 'none')"
            @toast="(m) => emit('toast', m)"
          />

          <!-- VISION TAB -->
          <template v-else-if="panelTab === 'vision'">
            <strong>{{ t('threatVision') }}</strong>
            <div class="chip-group">
              <button
                v-for="[id, key] in ([
                  ['off', 'visionOff'],
                  ['w', 'visionWhite'],
                  ['b', 'visionBlack'],
                  ['attacked', 'visionAttacked'],
                  ['undefended', 'visionUndefended'],
                  ['king-w', 'visionWhiteKing'],
                  ['king-b', 'visionBlackKing'],
                ] as const)"
                :key="id"
                type="button"
                :class="['chip-btn', { active: visionMode === id }]"
                @click="visionMode = id"
              >
                {{ t(key) }}
              </button>
            </div>
          </template>

          <!-- HIDE TAB -->
          <template v-else-if="panelTab === 'hide'">
            <strong>{{ t('hideReveal') }}</strong>
            <div class="chip-group">
              <button
                v-for="modeOpt in (['w', 'b', 'all', 'none'] as const)"
                :key="modeOpt"
                type="button"
                :class="['chip-btn', { active: hideSide === modeOpt && toolMode !== 'pick-hide' }]"
                @click="hideSide = modeOpt; if (toolMode === 'pick-hide') toolMode = 'move'"
              >
                {{ modeOpt === 'w' ? t('whiteBetter') : modeOpt === 'b' ? t('blackBetter') : modeOpt === 'all' ? 'All' : t('visionOff') }}
              </button>
              <button
                type="button"
                :class="['chip-btn', { active: toolMode === 'pick-hide' }]"
                @click="toolMode = toolMode === 'pick-hide' ? 'move' : 'pick-hide'"
              >
                Pick
              </button>
            </div>
            <label class="checkbox-row">
              <input v-model="hideMarks" type="checkbox" />
              <span>{{ t('hideArrows') }}</span>
            </label>
            <label class="checkbox-row">
              <input v-model="hideMoves" type="checkbox" />
              <span>{{ t('hideNotation') }}</span>
            </label>
            <button type="button" class="btn-primary" @click="revealAllHidden">
              {{ t('revealAll') }}
            </button>
          </template>

          <!-- CLOCK TAB -->
          <template v-else-if="panelTab === 'clock'">
            <div class="section-inline-head">
              <strong>{{ t('chessClock') }}</strong>
              <select v-model="clockMinutes" class="select-input compact" @change="resetClock">
                <option v-for="m in [1, 3, 5, 10, 15]" :key="m" :value="m">{{ m }} min</option>
              </select>
            </div>
            <div class="clock-cards">
              <div
                v-for="s in (['w', 'b'] as const)"
                :key="s"
                :class="['clock-box', { active: currentGame.turn() === s, expired: clockExpired === s }]"
              >
                <span>{{ s === 'w' ? t('whiteBetter') : t('blackBetter') }}</span>
                <strong>{{ formatClock(clockMs[s]) }}</strong>
              </div>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn-primary"
                :disabled="Boolean(clockExpired) || currentGame.isGameOver()"
                @click="startOrPauseClock"
              >
                <Icon :icon="clockRunning ? Pause : Play" :size="16" />
                <span>{{ clockRunning ? t('pause') : t('start') }}</span>
              </button>
              <button type="button" class="btn-secondary" @click="resetClock">
                {{ t('reset') }}
              </button>
            </div>
          </template>

          <!-- SAVED POSITIONS TAB -->
          <template v-else-if="panelTab === 'saved'">
            <button
              v-if="!showSaveForm"
              type="button"
              class="btn-primary"
              @click="showSaveForm = true"
            >
              <Icon :icon="Plus" :size="16" />
              <span>{{ t('savePosition') }}</span>
            </button>

            <form v-else class="save-form" @submit.prevent="saveCurrentPosition">
              <input
                v-model="saveTitle"
                type="text"
                maxlength="40"
                :placeholder="t('savePosition')"
                required
              />
              <input
                v-model="saveNote"
                type="text"
                maxlength="120"
                placeholder="Note (optional)"
              />
              <div class="btn-row">
                <button type="button" class="btn-secondary" @click="showSaveForm = false">
                  {{ t('cancel') }}
                </button>
                <button type="submit" class="btn-primary">{{ t('done') }}</button>
              </div>
            </form>

            <p v-if="!progressStore.state.savedPositions.length" class="empty-state">
              {{ t('noSavedPositions') }}
            </p>
            <div v-else class="saved-list">
              <div
                v-for="pos in progressStore.state.savedPositions"
                :key="pos.id"
                class="saved-row"
              >
                <button type="button" class="saved-load-btn" @click="loadFen(pos.fen); panelTab = 'moves'">
                  <strong>{{ pos.title }}</strong>
                  <small v-if="pos.note">{{ pos.note }}</small>
                </button>
                <button
                  type="button"
                  class="ghost-btn compact danger-text"
                  aria-label="Delete"
                  @click="progressStore.deletePosition(pos.id)"
                >
                  <Icon :icon="Trash2" :size="16" />
                </button>
              </div>
            </div>
          </template>
        </div>
      </template>
    </aside>

    <!-- Lower-Reach Smartboard Bottom Bar (for tall Hisense screens & shorter students!) -->
    <div v-if="progressStore.state.prefs.smartboardMode" class="smartboard-dock">
      <button type="button" class="dock-btn" @click="goTo(cursor - 1)" :disabled="cursor === 0">
        <Icon :icon="ChevronLeft" :size="20" />
        <span>{{ t('prevItem') }}</span>
      </button>
      <button
        type="button"
        class="dock-btn"
        @click="goTo(cursor + 1)"
        :disabled="cursor === history.length - 1"
      >
        <span>{{ t('nextItem') }}</span>
        <Icon :icon="ChevronRight" :size="20" />
      </button>
      <button type="button" class="dock-btn" @click="quickPickFairPair">
        <Icon :icon="Dices" :size="20" />
        <span>{{ t('pickFairPair') }}</span>
      </button>
      <button type="button" class="dock-btn accent" @click="classroomModal = 'freeze'">
        <Icon :icon="Maximize2" :size="20" />
        <span>{{ t('setupFreeze') }}</span>
      </button>
      <button
        type="button"
        class="dock-btn"
        @click="progressStore.state.prefs.mirrorStudio = !progressStore.state.prefs.mirrorStudio"
      >
        <Icon :icon="ArrowLeftRight" :size="20" />
        <span>{{ t('swapLayout') }}</span>
      </button>
      <button type="button" class="dock-btn" @click="clearMarks">
        <Icon :icon="Eraser" :size="20" />
        <span>{{ t('clear') }}</span>
      </button>
    </div>

    <RoundBoardModal
      v-if="classroomModal"
      :mode="classroomModal"
      :fen="currentEntry.fen"
      :orientation="orientation"
      :arrows="arrows"
      :circles="circles"
      @close="classroomModal = null"
    />
  </div>
</template>
