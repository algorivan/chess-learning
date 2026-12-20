<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Chess, type Square } from 'chess.js'
import piecesImg from '../assets/pieces.json'
import CapturedBar from './CapturedBar.vue'
import { evalToWhitePercent, formatCompactScore } from '../core/engine'
import { t } from '../core/i18n'
import { playSound } from '../core/sound'
import { progressStore } from '../core/srs'
import type { ArrowMark, BoardTheme, CircleMark, MoveBadge, MoveBadgeKind } from '../core/types'

export type BoardToolMode =
  | 'move'
  | 'arrow'
  | 'mark'
  | 'erase'
  | 'pick-hide'
  | 'spotlight'
  | 'editor'

const props = withDefaults(
  defineProps<{
    fen: string
    /** Optional separate FEN used for move legality & promotion turn (e.g. Blind Calculation). */
    inputFen?: string
    orientation?: 'w' | 'b'
    interactive?: boolean
    toolMode?: BoardToolMode
    drawColor?: string
    lastMove?: { from: string; to: string } | null
    arrows?: ArrowMark[]
    circles?: CircleMark[]
    threats?: Record<string, 'red' | 'blue'>
    hiddenSquares?: string[]
    hideAllSide?: 'none' | 'w' | 'b' | 'all'
    hideMarks?: boolean
    hintSquare?: string
    showLegal?: boolean
    blindInput?: boolean
    evalScore?: number | null
    showEvalBar?: boolean
    showCaptured?: boolean
    moveBadge?: MoveBadge | null
    boardTheme?: BoardTheme
    smartboard?: boolean
    editorPieces?: Record<string, string> | null
    announcement?: string
  }>(),
  {
    orientation: 'w',
    interactive: true,
    toolMode: 'move',
    drawColor: '#137356',
    lastMove: null,
    arrows: () => [],
    circles: () => [],
    threats: () => ({}),
    hiddenSquares: () => [],
    hideAllSide: 'none',
    hideMarks: false,
    hintSquare: '',
    showLegal: true,
    blindInput: false,
    evalScore: null,
    showEvalBar: false,
    showCaptured: false,
    moveBadge: null,
    boardTheme: undefined,
    smartboard: false,
    editorPieces: null,
    announcement: '',
  }
)

const emit = defineEmits<{
  (e: 'move', payload: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }): void
  (e: 'draw-arrow', payload: { from: string; to: string }): void
  (e: 'toggle-mark', square: string): void
  (e: 'erase-square', square: string): void
  (e: 'toggle-hide', square: string): void
  (e: 'editor-action', payload: { from: string; to: string }): void
  (e: 'illegal'): void
}>()

const ALL_SQUARES: Square[] = Array.from({ length: 64 }, (_, i) => {
  const file = 'abcdefgh'[i % 8]
  const rank = 8 - Math.floor(i / 8)
  return `${file}${rank}` as Square
})

const orderedSquares = computed<Square[]>(() =>
  props.orientation === 'b' ? [...ALL_SQUARES].reverse() : ALL_SQUARES
)

const displayGame = computed(() => {
  try {
    return new Chess(props.fen)
  } catch {
    return new Chess()
  }
})

const logicGame = computed(() => {
  const targetFen = props.inputFen ?? props.fen
  try {
    return new Chess(targetFen)
  } catch {
    return displayGame.value
  }
})

const displayPieces = computed<Record<string, string>>(() => {
  if (props.toolMode === 'editor' && props.editorPieces) {
    return props.editorPieces
  }
  const map: Record<string, string> = {}
  for (const row of displayGame.value.board()) {
    for (const p of row) {
      if (p) {
        map[p.square] = p.color === 'w' ? p.type.toUpperCase() : p.type
      }
    }
  }
  return map
})

const selectedSquare = ref<string>('')
const holdingSquare = ref<string>('')
const spotlightSquare = ref<string>('')
const shakeSquare = ref<string>('')

const resolvedBoardTheme = computed<BoardTheme>(
  () => props.boardTheme ?? progressStore.state.prefs.boardTheme ?? 'walnut'
)

const BADGE_GLYPH: Record<MoveBadgeKind, string> = {
  brilliant: '!!',
  best: '★',
  good: '✓',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
}

/** Computes all geometrically controlled rays/jumps for the Spotlight piece tool! */
const spotlightTargets = computed<string[]>(() => {
  if (props.toolMode !== 'spotlight' || !spotlightSquare.value) return []
  const sq = spotlightSquare.value as Square
  const piece = displayGame.value.get(sq)
  if (!piece) return []
  const file = sq.charCodeAt(0) - 97
  const rank = Number(sq[1]) - 1
  const out: string[] = []
  const toSq = (f: number, r: number) =>
    f >= 0 && f < 8 && r >= 0 && r < 8 ? (`${'abcdefgh'[f]}${r + 1}` as Square) : null

  const castRay = (df: number, dr: number) => {
    let f = file + df
    let r = rank + dr
    while (f >= 0 && f < 8 && r >= 0 && r < 8) {
      const target = toSq(f, r)!
      out.push(target)
      if (displayGame.value.get(target)) break
      f += df
      r += dr
    }
  }

  switch (piece.type) {
    case 'p': {
      const dir = piece.color === 'w' ? 1 : -1
      for (const df of [-1, 1]) {
        const s = toSq(file + df, rank + dir)
        if (s) out.push(s)
      }
      break
    }
    case 'n':
      for (const [df, dr] of [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ]) {
        const s = toSq(file + df, rank + dr)
        if (s) out.push(s)
      }
      break
    case 'b':
      for (const [df, dr] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) castRay(df, dr)
      break
    case 'r':
      for (const [df, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) castRay(df, dr)
      break
    case 'q':
      for (const [df, dr] of [
        [-1, -1], [-1, 1], [1, -1], [1, 1],
        [-1, 0], [1, 0], [0, -1], [0, 1],
      ]) castRay(df, dr)
      break
    case 'k':
      for (const df of [-1, 0, 1]) {
        for (const dr of [-1, 0, 1]) {
          if (!df && !dr) continue
          const s = toSq(file + df, rank + dr)
          if (s) out.push(s)
        }
      }
      break
  }
  return out
})
const keyboardCursor = ref<number>(28) // e4 default
const pendingPromotion = ref<{ from: string; to: string; color: 'w' | 'b' } | null>(null)
const boardEl = ref<HTMLElement | null>(null)

// Smooth FLIP slide animation state for moving pieces
interface SlideAnim {
  dx: number
  dy: number
  sliding: boolean
}
const slideAnims = ref<Record<string, SlideAnim>>({})
let slideCleanupTimer: ReturnType<typeof setTimeout> | null = null
let shakeTimer: ReturnType<typeof setTimeout> | null = null
let holdTimer: ReturnType<typeof setTimeout> | null = null
let lastDroppedMove: { from: string; to: string; at: number } | null = null

interface DragState {
  startSquare: string
  currentSquare: string
  startX: number
  startY: number
  pointerId: number
  pointerType: string
  moved: boolean
  lifted: boolean
  relX: number
  relY: number
}
const drag = ref<DragState | null>(null)

function clearHoldTimer() {
  if (holdTimer) {
    clearTimeout(holdTimer)
    holdTimer = null
  }
}

onBeforeUnmount(() => {
  clearHoldTimer()
  if (slideCleanupTimer) clearTimeout(slideCleanupTimer)
  if (shakeTimer) clearTimeout(shakeTimer)
})

function gridCoords(sq: string): [number, number] {
  const idx = orderedSquares.value.indexOf(sq as Square)
  if (idx < 0) return [0, 0]
  return [idx % 8, Math.floor(idx / 8)]
}

function squareCenter(sq: string): [number, number] {
  const [col, row] = gridCoords(sq)
  return [col + 0.5, row + 0.5]
}

function triggerPieceSlide(from: string, to: string, pieceCode: string | undefined) {
  if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') return
  const pairs: [string, string][] = [[from, to]]

  // Also animate the rook smoothly during kingside / queenside castling!
  if (pieceCode && pieceCode.toLowerCase() === 'k') {
    if (from === 'e1' && to === 'g1') pairs.push(['h1', 'f1'])
    else if (from === 'e1' && to === 'c1') pairs.push(['a1', 'd1'])
    else if (from === 'e8' && to === 'g8') pairs.push(['h8', 'f8'])
    else if (from === 'e8' && to === 'c8') pairs.push(['a8', 'd8'])
  }

  const initial: Record<string, SlideAnim> = {}
  for (const [f, dst] of pairs) {
    const [fx, fy] = gridCoords(f)
    const [tx, ty] = gridCoords(dst)
    initial[dst] = { dx: (fx - tx) * 100, dy: (fy - ty) * 100, sliding: false }
  }

  slideAnims.value = initial
  if (slideCleanupTimer) clearTimeout(slideCleanupTimer)

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const next: Record<string, SlideAnim> = {}
      for (const key of Object.keys(initial)) {
        next[key] = { dx: 0, dy: 0, sliding: true }
      }
      slideAnims.value = next
    })
  })

  slideCleanupTimer = setTimeout(() => {
    slideAnims.value = {}
  }, 240)
}

function pieceSlideStyle(sq: string): Record<string, string> | undefined {
  const anim = slideAnims.value[sq]
  if (!anim) return undefined
  return {
    transform: `translate3d(${anim.dx}%, ${anim.dy}%, 0)`,
    transition: anim.sliding ? 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
    zIndex: '5',
  }
}

watch(
  () => [props.fen, props.lastMove?.from, props.lastMove?.to] as const,
  ([newFen, from, to], [oldFen]) => {
    selectedSquare.value = ''
    holdingSquare.value = ''
    pendingPromotion.value = null
    drag.value = null
    clearHoldTimer()

    if (
      props.toolMode !== 'editor' &&
      !props.blindInput &&
      newFen !== oldFen &&
      from &&
      to &&
      from !== to
    ) {
      const justDropped =
        lastDroppedMove &&
        lastDroppedMove.from === from &&
        lastDroppedMove.to === to &&
        Date.now() - lastDroppedMove.at < 300
      if (!justDropped) {
        triggerPieceSlide(from, to, displayPieces.value[to])
      }
    }
  }
)

watch(
  () => [props.inputFen, props.toolMode],
  () => {
    selectedSquare.value = ''
    holdingSquare.value = ''
    if (props.toolMode !== 'spotlight') spotlightSquare.value = ''
    pendingPromotion.value = null
    drag.value = null
    clearHoldTimer()
  }
)

function isHidden(sq: string): boolean {
  if (props.toolMode === 'editor') return false
  if (props.hiddenSquares.includes(sq)) return true
  if (props.hideAllSide === 'all') return true
  const p = displayGame.value.get(sq as Square)
  if (props.hideAllSide === 'w' && p?.color === 'w') return true
  if (props.hideAllSide === 'b' && p?.color === 'b') return true
  return false
}

// Active origin square: immediately highlights reachable squares when pressing & holding OR tapping!
const activeOriginSquare = computed(() => holdingSquare.value || selectedSquare.value)

const legalTargets = computed<string[]>(() => {
  if (
    props.blindInput ||
    !props.showLegal ||
    props.toolMode !== 'move' ||
    !activeOriginSquare.value ||
    !props.interactive
  ) {
    return []
  }
  return logicGame.value
    .moves({ square: activeOriginSquare.value as Square, verbose: true })
    .map((m) => m.to)
})

const isFloatingPiece = computed(() => {
  if (
    props.blindInput ||
    !props.interactive ||
    props.toolMode !== 'move' ||
    !drag.value ||
    (!drag.value.lifted && !drag.value.moved) ||
    isHidden(drag.value.startSquare)
  ) {
    return false
  }
  const piece = logicGame.value.get(drag.value.startSquare as Square)
  return Boolean(piece && piece.color === logicGame.value.turn())
})

const floatingStyle = computed(() => {
  if (!drag.value) return {}
  // Lift slightly above finger on touchscreens so the player can clearly see the target square
  const touchOffset = drag.value.pointerType === 'touch' ? -4.8 : 0
  return {
    left: `${drag.value.relX * 12.5}%`,
    top: `${drag.value.relY * 12.5 + touchOffset}%`,
  }
})

const renderedArrows = computed(() => {
  const list: ArrowMark[] = [...props.arrows]
  if (
    props.toolMode === 'arrow' &&
    drag.value?.currentSquare &&
    drag.value.currentSquare !== drag.value.startSquare
  ) {
    list.push({
      from: drag.value.startSquare,
      to: drag.value.currentSquare,
      color: props.drawColor,
    })
  }
  return list
    .filter((a) => a.from !== a.to)
    .map((a) => {
      const [x1, y1] = squareCenter(a.from)
      const [x2, y2] = squareCenter(a.to)
      const len = Math.hypot(x2 - x1, y2 - y1)
      const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
      const lx = x1 + (x2 - x1) * 0.62
      const ly = y1 + (y2 - y1) * 0.62
      return { ...a, x1, y1, len, angle, lx, ly }
    })
})

const evalWhitePercent = computed(() =>
  props.evalScore == null ? 50 : evalToWhitePercent(props.evalScore)
)

const evalBadge = computed(() =>
  props.evalScore == null ? '' : formatCompactScore(props.evalScore)
)

function triggerIllegalFeedback(sq: string) {
  playSound('illegal', progressStore.state.prefs.sound)
  shakeSquare.value = sq
  if (shakeTimer) clearTimeout(shakeTimer)
  shakeTimer = setTimeout(() => {
    shakeSquare.value = ''
  }, 340)
  emit('illegal')
}

function attemptMove(
  from: string,
  to: string,
  promotion?: 'q' | 'r' | 'b' | 'n',
  viaDrag = false
) {
  const g = logicGame.value
  const legalMoves = g.moves({ square: from as Square, verbose: true })
  const matching = legalMoves.filter((m) => m.to === to)

  if (!matching.length) {
    selectedSquare.value = ''
    holdingSquare.value = ''
    triggerIllegalFeedback(to)
    return
  }

  if (!promotion && matching.some((m) => m.promotion)) {
    // Always use logicGame.turn() so Black promotion in Blind Calculation shows Black pieces!
    pendingPromotion.value = { from, to, color: g.turn() }
    return
  }

  if (viaDrag) {
    lastDroppedMove = { from, to, at: Date.now() }
  } else {
    lastDroppedMove = null
  }

  pendingPromotion.value = null
  selectedSquare.value = ''
  holdingSquare.value = ''
  emit('move', { from, to, promotion })
}

function choosePromotion(piece: 'q' | 'r' | 'b' | 'n') {
  if (!pendingPromotion.value) return
  const { from, to } = pendingPromotion.value
  attemptMove(from, to, piece, false)
}

function squareFromPoint(clientX: number, clientY: number): { sq: string; relX: number; relY: number } {
  const el = boardEl.value
  if (!el) return { sq: '', relX: 0, relY: 0 }
  const rect = el.getBoundingClientRect()
  const relX = ((clientX - rect.left) / rect.width) * 8
  const relY = ((clientY - rect.top) / rect.height) * 8
  if (relX < 0 || relX >= 8 || relY < 0 || relY >= 8) {
    return { sq: '', relX, relY }
  }
  const idx = Math.floor(relY) * 8 + Math.floor(relX)
  return { sq: orderedSquares.value[idx] ?? '', relX, relY }
}

function onPointerDown(e: PointerEvent, sq: string) {
  if (e.isPrimary === false || drag.value || pendingPromotion.value) return
  if (e.button === 2) return
  e.preventDefault()
  try {
    boardEl.value?.setPointerCapture(e.pointerId)
  } catch {
    // JSDOM / unsupported pointer capture
  }

  const pos = squareFromPoint(e.clientX, e.clientY)
  const pointerType = e.pointerType || 'mouse'
  drag.value = {
    startSquare: sq,
    currentSquare: sq,
    startX: e.clientX,
    startY: e.clientY,
    pointerId: e.pointerId,
    pointerType,
    moved: false,
    lifted: false,
    relX: pos.relX,
    relY: pos.relY,
  }

  // In move mode: immediately highlight reachable squares & start press-and-hold lift timer!
  if (props.toolMode === 'move' && props.interactive && !props.blindInput) {
    const g = logicGame.value
    if (!g.isGameOver() && g.get(sq as Square)?.color === g.turn()) {
      holdingSquare.value = sq
      playSound('pickup', progressStore.state.prefs.sound)
      clearHoldTimer()
      holdTimer = setTimeout(() => {
        if (drag.value && drag.value.startSquare === sq) {
          drag.value.lifted = true
          if (pointerType === 'touch' && typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
              navigator.vibrate(10)
            } catch {
              // ignore
            }
          }
        }
      }, 130)
    }
  }
}

function onPointerMove(e: PointerEvent) {
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  const pos = squareFromPoint(e.clientX, e.clientY)
  d.currentSquare = pos.sq
  d.relX = pos.relX
  d.relY = pos.relY
  if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6) {
    d.moved = true
    d.lifted = true
    clearHoldTimer()
  }
}

function onPointerUp(e: PointerEvent) {
  onPointerMove(e)
  clearHoldTimer()
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  drag.value = null
  holdingSquare.value = ''

  const from = d.startSquare
  const to = d.currentSquare
  if (!to) {
    // Dropped outside board: cancel cleanly without illegal beep
    return
  }

  if (props.toolMode === 'editor') {
    emit('editor-action', { from, to })
    return
  }
  if (props.toolMode === 'spotlight') {
    spotlightSquare.value = spotlightSquare.value === to ? '' : to
    playSound('pickup', progressStore.state.prefs.sound)
    return
  }
  if (props.toolMode === 'pick-hide') {
    emit('toggle-hide', to)
    return
  }
  if (props.toolMode === 'erase') {
    emit('erase-square', to)
    return
  }
  if (props.toolMode === 'mark') {
    emit('toggle-mark', to)
    return
  }
  if (props.toolMode === 'arrow') {
    if (to !== from) {
      emit('draw-arrow', { from, to })
      selectedSquare.value = ''
    } else if (selectedSquare.value && selectedSquare.value !== to) {
      emit('draw-arrow', { from: selectedSquare.value, to })
      selectedSquare.value = ''
    } else {
      selectedSquare.value = selectedSquare.value === to ? '' : to
    }
    return
  }

  // Standard move interaction (supports both press-and-hold drag & tap-to-move)
  if (!props.interactive) return
  const g = logicGame.value
  if (g.isGameOver()) return

  const owns = (s: string) => g.get(s as Square)?.color === g.turn()

  if (from !== to && owns(from)) {
    attemptMove(from, to, undefined, d.moved || d.lifted)
    return
  }
  if (owns(to)) {
    // If user held & released back on the same square, keep it selected so reachable area stays visible
    selectedSquare.value = d.lifted ? to : selectedSquare.value === to ? '' : to
  } else if (selectedSquare.value) {
    attemptMove(selectedSquare.value, to, undefined, false)
  }
}

function onPointerCancel() {
  clearHoldTimer()
  drag.value = null
  holdingSquare.value = ''
}

function onKeyDown(e: KeyboardEvent) {
  if (!props.interactive || props.toolMode !== 'move') return
  const row = Math.floor(keyboardCursor.value / 8)
  const col = keyboardCursor.value % 8

  if (e.key === 'ArrowUp') {
    e.preventDefault()
    keyboardCursor.value = Math.max(0, row - 1) * 8 + col
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    keyboardCursor.value = Math.min(7, row + 1) * 8 + col
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    keyboardCursor.value = row * 8 + Math.max(0, col - 1)
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    keyboardCursor.value = row * 8 + Math.min(7, col + 1)
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    const sq = orderedSquares.value[keyboardCursor.value]
    const g = logicGame.value
    if (!selectedSquare.value) {
      if (g.get(sq)?.color === g.turn()) {
        selectedSquare.value = sq
        playSound('pickup', progressStore.state.prefs.sound)
      }
    } else if (selectedSquare.value === sq) {
      selectedSquare.value = ''
    } else {
      attemptMove(selectedSquare.value, sq, undefined, false)
    }
  } else if (e.key === 'Escape') {
    selectedSquare.value = ''
    holdingSquare.value = ''
    pendingPromotion.value = null
  }
}

function pieceAriaLabel(sq: string): string {
  const code = displayPieces.value[sq]
  if (!code || isHidden(sq)) return sq
  const color = code === code.toUpperCase() ? 'White' : 'Black'
  const names: Record<string, string> = {
    k: 'King',
    q: 'Queen',
    r: 'Rook',
    b: 'Bishop',
    n: 'Knight',
    p: 'Pawn',
  }
  return `${sq} ${color} ${names[code.toLowerCase()] ?? ''}`
}

const pieceLookup = piecesImg as Record<string, string>
</script>

<template>
  <div
    class="board-stage"
    :class="[
      `theme-${resolvedBoardTheme}`,
      { 'has-eval': showEvalBar, 'smartboard-board': smartboard },
    ]"
  >
    <!-- Optional Vertical Evaluation Bar -->
    <div
      v-if="showEvalBar"
      class="eval-bar"
      :class="{ flipped: orientation === 'b' }"
      role="meter"
      :aria-label="t('evalBarLabel')"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="evalWhitePercent"
    >
      <div class="eval-fill-white" :style="{ height: `${evalWhitePercent}%` }" />
      <span
        v-if="evalBadge"
        class="eval-label"
        :class="evalScore != null && evalScore >= 0 ? 'white-lead' : 'black-lead'"
      >
        {{ evalBadge }}
      </span>
    </div>

    <div class="board-column">
      <CapturedBar
        v-if="showCaptured && toolMode !== 'editor'"
        :fen="fen"
        :side="orientation === 'w' ? 'b' : 'w'"
      />

      <div class="board-frame">
      <div
        ref="boardEl"
        class="chess-board"
        :class="{ 'is-dragging': isFloatingPiece }"
        role="grid"
        tabindex="0"
        aria-label="Chessboard"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
        @keydown="onKeyDown"
        @contextmenu.prevent
      >
        <div
          v-for="(sq, idx) in orderedSquares"
          :key="sq"
          :data-square="sq"
          role="gridcell"
          :aria-label="pieceAriaLabel(sq)"
          :class="[
            'tile',
            {
              dark: (idx + Math.floor(idx / 8)) % 2 === 1,
              last:
                toolMode !== 'editor' &&
                lastMove &&
                (lastMove.from === sq || lastMove.to === sq),
              selected: activeOriginSquare === sq || spotlightSquare === sq,
              reachable: legalTargets.includes(sq),
              'spotlight-hit': spotlightTargets.includes(sq),
              'drop-valid':
                isFloatingPiece &&
                drag?.currentSquare === sq &&
                legalTargets.includes(sq),
              'drop-invalid':
                isFloatingPiece &&
                drag?.currentSquare === sq &&
                sq !== drag.startSquare &&
                !legalTargets.includes(sq),
              'tile-shake': shakeSquare === sq,
              danger:
                toolMode !== 'editor' &&
                displayGame.isCheck() &&
                displayGame.get(sq)?.type === 'k' &&
                displayGame.get(sq)?.color === displayGame.turn(),
              'kb-focus': idx === keyboardCursor,
            },
          ]"
          @pointerdown="onPointerDown($event, sq)"
        >
          <span v-if="idx % 8 === 0" class="coord rank">{{ sq[1] }}</span>
          <span v-if="idx >= 56" class="coord file">{{ sq[0] }}</span>

          <!-- Ghost silhouette at origin while dragging -->
          <img
            v-if="
              !isHidden(sq) &&
              displayPieces[sq] &&
              isFloatingPiece &&
              drag?.startSquare === sq
            "
            :src="pieceLookup[displayPieces[sq]]"
            draggable="false"
            alt=""
            class="piece-img drag-origin-ghost"
          />

          <!-- Active piece with smooth FLIP slide transition -->
          <img
            v-else-if="!isHidden(sq) && displayPieces[sq]"
            :src="pieceLookup[displayPieces[sq]]"
            draggable="false"
            alt=""
            class="piece-img"
            :style="pieceSlideStyle(sq)"
          />

          <div v-if="threats[sq]" :class="['threat-zone', threats[sq]]" />
          <div v-if="sq === hintSquare" class="hint-ring" />
          <div
            v-if="moveBadge && moveBadge.square === sq"
            :class="['move-badge', moveBadge.kind]"
            aria-hidden="true"
          >
            {{ BADGE_GLYPH[moveBadge.kind] }}
          </div>
          <div
            v-if="legalTargets.includes(sq)"
            :class="displayPieces[sq] ? 'legal-capture' : 'legal-dot'"
          />
        </div>

        <!-- SVG Annotations Overlay -->
        <svg v-show="!hideMarks" class="board-overlay" viewBox="0 0 8 8" aria-hidden="true">
          <circle
            v-for="(c, i) in circles"
            :key="`c-${i}-${c.square}`"
            :cx="squareCenter(c.square)[0]"
            :cy="squareCenter(c.square)[1]"
            r="0.435"
            :stroke="c.color"
            stroke-width="0.075"
            :fill="c.color"
            fill-opacity="0.18"
          />
          <g
            v-for="(a, i) in renderedArrows"
            :key="`a-${i}-${a.from}-${a.to}`"
            :transform="`translate(${a.x1} ${a.y1}) rotate(${a.angle})`"
            :opacity="a.dashed ? 0.72 : 0.86"
            :fill="a.color"
          >
            <path
              v-if="!a.dashed"
              :d="`M0 -0.072 H${Math.max(0.1, a.len - 0.38)} V-0.21 L${a.len} 0 L${Math.max(0.1, a.len - 0.38)} 0.21 V0.072 H0 Z`"
            />
            <g v-else>
              <line
                x1="0"
                y1="0"
                :x2="Math.max(0.1, a.len - 0.34)"
                y2="0"
                :stroke="a.color"
                stroke-width="0.13"
                stroke-dasharray="0.22 0.14"
                stroke-linecap="round"
              />
              <polygon
                :points="`${Math.max(0.1, a.len - 0.38)},-0.2 ${a.len},0 ${Math.max(0.1, a.len - 0.38)},0.2`"
              />
            </g>
          </g>
          <g
            v-for="(a, i) in renderedArrows.filter((x) => x.label)"
            :key="`lbl-${i}-${a.from}-${a.to}`"
          >
            <circle :cx="a.lx" :cy="a.ly" r="0.25" :fill="a.color" stroke="#fffcf4" stroke-width="0.045" />
            <text
              :x="a.lx"
              :y="a.ly + 0.08"
              text-anchor="middle"
              fill="#fff"
              font-size="0.24"
              font-weight="700"
              font-family="DM Sans, sans-serif"
            >
              {{ a.label }}
            </text>
          </g>
        </svg>

        <!-- Floating Lifted Drag Piece (touch-offset & elevated) -->
        <img
          v-if="isFloatingPiece && drag"
          class="floating-piece"
          :class="{ 'is-touch': drag.pointerType === 'touch' }"
          :src="pieceLookup[displayPieces[drag.startSquare]]"
          alt=""
          :style="floatingStyle"
        />

        <!-- Inline Promotion Picker (always matches active turn color!) -->
        <div
          v-if="pendingPromotion"
          class="promo-overlay"
          role="dialog"
          aria-modal="true"
          :aria-label="t('promoteTo')"
          @click.self="pendingPromotion = null"
        >
          <div class="promo-card">
            <span class="promo-title">{{ t('promoteTo') }}</span>
            <div class="promo-choices">
              <button
                v-for="p in (['q', 'r', 'b', 'n'] as const)"
                :key="p"
                type="button"
                class="promo-btn"
                :data-promo="p"
                :aria-label="p.toUpperCase()"
                @click="choosePromotion(p)"
              >
                <img
                  :src="
                    pieceLookup[
                      pendingPromotion.color === 'w' ? p.toUpperCase() : p
                    ]
                  "
                  alt=""
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      <slot name="footer" />
      </div>

      <CapturedBar
        v-if="showCaptured && toolMode !== 'editor'"
        :fen="fen"
        :side="orientation"
      />
    </div>

    <!-- Screen-reader live region -->
    <div class="sr-only" aria-live="polite">{{ announcement }}</div>
  </div>
</template>
