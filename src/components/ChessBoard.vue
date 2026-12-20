<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Chess, type Square } from 'chess.js'
import piecesImg from '../assets/pieces.json'
import { evalToWhitePercent, formatCompactScore } from '../core/engine'
import { t } from '../core/i18n'
import type { ArrowMark, CircleMark } from '../core/types'

export type BoardToolMode = 'move' | 'arrow' | 'mark' | 'erase' | 'pick-hide' | 'editor'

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
const keyboardCursor = ref<number>(28) // e4 default
const pendingPromotion = ref<{ from: string; to: string; color: 'w' | 'b' } | null>(null)
const boardEl = ref<HTMLElement | null>(null)

interface DragState {
  startSquare: string
  currentSquare: string
  startX: number
  startY: number
  pointerId: number
  moved: boolean
  relX: number
  relY: number
}
const drag = ref<DragState | null>(null)

watch(
  () => [props.fen, props.inputFen, props.toolMode],
  () => {
    selectedSquare.value = ''
    pendingPromotion.value = null
    drag.value = null
  }
)

function squareCenter(sq: string): [number, number] {
  const idx = orderedSquares.value.indexOf(sq as Square)
  if (idx < 0) return [0, 0]
  return [(idx % 8) + 0.5, Math.floor(idx / 8) + 0.5]
}

function isHidden(sq: string): boolean {
  if (props.toolMode === 'editor') return false
  if (props.hiddenSquares.includes(sq)) return true
  if (props.hideAllSide === 'all') return true
  const p = displayGame.value.get(sq as Square)
  if (props.hideAllSide === 'w' && p?.color === 'w') return true
  if (props.hideAllSide === 'b' && p?.color === 'b') return true
  return false
}

const legalTargets = computed<string[]>(() => {
  if (
    props.blindInput ||
    !props.showLegal ||
    props.toolMode !== 'move' ||
    !selectedSquare.value ||
    !props.interactive
  ) {
    return []
  }
  return logicGame.value
    .moves({ square: selectedSquare.value as Square, verbose: true })
    .map((m) => m.to)
})

const isFloatingPiece = computed(() => {
  if (
    props.blindInput ||
    !props.interactive ||
    props.toolMode !== 'move' ||
    !drag.value?.moved ||
    isHidden(drag.value.startSquare)
  ) {
    return false
  }
  const piece = logicGame.value.get(drag.value.startSquare as Square)
  return Boolean(piece && piece.color === logicGame.value.turn())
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
      return { ...a, x1, y1, len, angle }
    })
})

const evalWhitePercent = computed(() =>
  props.evalScore == null ? 50 : evalToWhitePercent(props.evalScore)
)

const evalBadge = computed(() =>
  props.evalScore == null ? '' : formatCompactScore(props.evalScore)
)

function attemptMove(from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') {
  const g = logicGame.value
  const legalMoves = g.moves({ square: from as Square, verbose: true })
  const matching = legalMoves.filter((m) => m.to === to)

  if (!matching.length) {
    selectedSquare.value = ''
    emit('illegal')
    return
  }

  if (!promotion && matching.some((m) => m.promotion)) {
    // Always use logicGame.turn() so Black promotion in Blind Calculation shows Black pieces!
    pendingPromotion.value = { from, to, color: g.turn() }
    return
  }

  pendingPromotion.value = null
  selectedSquare.value = ''
  emit('move', { from, to, promotion })
}

function choosePromotion(piece: 'q' | 'r' | 'b' | 'n') {
  if (!pendingPromotion.value) return
  const { from, to } = pendingPromotion.value
  attemptMove(from, to, piece)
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
  drag.value = {
    startSquare: sq,
    currentSquare: sq,
    startX: e.clientX,
    startY: e.clientY,
    pointerId: e.pointerId,
    moved: false,
    relX: pos.relX,
    relY: pos.relY,
  }
}

function onPointerMove(e: PointerEvent) {
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  const pos = squareFromPoint(e.clientX, e.clientY)
  d.currentSquare = pos.sq
  d.relX = pos.relX
  d.relY = pos.relY
  if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 7) {
    d.moved = true
  }
}

function onPointerUp(e: PointerEvent) {
  onPointerMove(e)
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  drag.value = null
  const from = d.startSquare
  const to = d.currentSquare
  if (!to) return

  if (props.toolMode === 'editor') {
    emit('editor-action', { from, to })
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

  // Standard move interaction
  if (!props.interactive) return
  const g = logicGame.value
  if (g.isGameOver()) return

  const owns = (s: string) => g.get(s as Square)?.color === g.turn()

  if (from !== to && owns(from)) {
    attemptMove(from, to)
    return
  }
  if (owns(to)) {
    selectedSquare.value = selectedSquare.value === to ? '' : to
  } else if (selectedSquare.value) {
    attemptMove(selectedSquare.value, to)
  }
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
      if (g.get(sq)?.color === g.turn()) selectedSquare.value = sq
    } else if (selectedSquare.value === sq) {
      selectedSquare.value = ''
    } else {
      attemptMove(selectedSquare.value, sq)
    }
  } else if (e.key === 'Escape') {
    selectedSquare.value = ''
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
  <div class="board-stage" :class="{ 'has-eval': showEvalBar }">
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

    <div class="board-frame">
      <div
        ref="boardEl"
        class="chess-board"
        role="grid"
        tabindex="0"
        aria-label="Chessboard"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="drag = null"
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
              selected: selectedSquare === sq,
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

          <img
            v-if="
              !isHidden(sq) &&
              displayPieces[sq] &&
              !(isFloatingPiece && drag?.startSquare === sq)
            "
            :src="pieceLookup[displayPieces[sq]]"
            draggable="false"
            alt=""
            class="piece-img"
          />

          <div v-if="threats[sq]" :class="['threat-zone', threats[sq]]" />
          <div v-if="sq === hintSquare" class="hint-ring" />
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
        </svg>

        <!-- Floating Drag Piece -->
        <img
          v-if="isFloatingPiece && drag"
          class="floating-piece"
          :src="pieceLookup[displayPieces[drag.startSquare]]"
          alt=""
          :style="{
            left: `${drag.relX * 12.5}%`,
            top: `${drag.relY * 12.5}%`,
          }"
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

    <!-- Screen-reader live region -->
    <div class="sr-only" aria-live="polite">{{ announcement }}</div>
  </div>
</template>
