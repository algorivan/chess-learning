<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Chess, type Move, type Square } from 'chess.js'
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
} from 'lucide'
import ChessBoard, { type BoardToolMode } from './ChessBoard.vue'
import Icon from './Icon.vue'
import {
  EngineCancelledError,
  evaluate,
  formatScore,
  stopEngine,
} from '../core/engine'
import { lang, pick, t } from '../core/i18n'
import { playSound } from '../core/sound'
import { progressStore } from '../core/srs'
import { SAMPLE_PGN } from '../data/curriculum'
import type { ArrowMark, EngineEval, LabKind, PuzzleItem } from '../core/types'

const PRESET_POSITIONS = [
  {
    id: 'italian',
    label: { en: 'Italian Game', id: 'Pembukaan Italia' },
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
  },
  {
    id: 'middlegame',
    label: { en: 'Tactical Middlegame', id: 'Tengah Permainan Taktis' },
    fen: 'r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 4 7',
  },
  {
    id: 'endgame',
    label: { en: 'Rook Endgame', id: 'Akhir Permainan Benteng' },
    fen: '4r1k1/5ppp/8/3p4/3P4/8/5PPP/4R1K1 w - - 0 1',
  },
  {
    id: 'start',
    label: { en: 'Starting Position', id: 'Posisi Awal' },
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
]

const props = defineProps<{
  kind: LabKind
  initialFen?: string
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'open-studio', fen: string): void
}>()

const CANDIDATE_COLORS = ['#137356', '#bc3836', '#2464ae']

const baseFen = ref(props.initialFen || PRESET_POSITIONS[0].fen)
const displayFen = ref(baseFen.value)
const orientation = ref<'w' | 'b'>(new Chess(baseFen.value).turn())
const lastMove = ref<{ from: string; to: string } | null>(null)
const arrows = ref<ArrowMark[]>([])
const evalScore = ref<number | null>(null)
const busy = ref(false)
const errorMsg = ref('')
let runToken = 0

// Candidate Moves state
interface CandidateEntry {
  move: Move
  analysis?: EngineEval
}
const candidates = ref<CandidateEntry[]>([])
const candidateRevealed = ref(false)
const candidatePreviewSan = ref('')

// Find the Threat state
const studentThreatArrow = ref<ArrowMark | null>(null)
const engineThreatArrow = ref<ArrowMark | null>(null)
const threatRevealed = ref(false)
const threatNote = ref('')
const defenseResult = ref<EngineEval | null>(null)

// Evaluate state
const evalPick = ref<'' | 'White' | 'Equal' | 'Black'>('')
const evalOutput = ref<EngineEval | null>(null)

// Calculation state
const calcGoal = ref(3)
const calcLine = ref<string[]>([])
const calcRevealed = ref(false)
const calcCursor = ref(0)
const calcReport = ref<{ ply: number; san: string; best: string; drop: number }[]>([])

// Play vs Stockfish / Partner state
const playMode = ref<'both' | 'White' | 'Black'>('White')
const playDepth = ref(6)
const playing = ref(false)
const playMoves = ref<string[]>([])

// Guess the Move & Blunder Lab state
interface BlunderPoint {
  plyIndex: number
  playedSan: string
  bestSan: string
  gap: number
  beforeVal: number
  afterVal: number
  severity: 'blunder' | 'mistake'
}
const pgnInput = ref('')
const records = ref<Move[]>([])
const recordIndex = ref(0)
const guessPick = ref('')
const guessShown = ref(false)
const guessEngineOut = ref<EngineEval | null>(null)
const scanProgress = ref(0)
const scanComplete = ref(false)
const evalSeries = ref<number[]>([])
const blunders = ref<BlunderPoint[]>([])
const blunderPointer = ref(0)
const deckMessage = ref('')

function cancelWork() {
  runToken += 1
  busy.value = false
  stopEngine()
}

onBeforeUnmount(cancelWork)

async function runEngineTask(fn: () => Promise<void>) {
  if (busy.value) return
  const token = ++runToken
  busy.value = true
  errorMsg.value = ''
  try {
    await fn()
  } catch (err) {
    if (token === runToken && !(err instanceof EngineCancelledError)) {
      errorMsg.value = t('engineError')
    }
  } finally {
    if (token === runToken) busy.value = false
  }
}

function resetLab(newFen = baseFen.value) {
  cancelWork()
  baseFen.value = newFen
  displayFen.value = newFen
  orientation.value = new Chess(newFen).turn()
  lastMove.value = null
  arrows.value = []
  evalScore.value = null
  errorMsg.value = ''

  candidates.value = []
  candidateRevealed.value = false
  candidatePreviewSan.value = ''

  studentThreatArrow.value = null
  engineThreatArrow.value = null
  threatRevealed.value = false
  threatNote.value = ''
  defenseResult.value = null

  evalPick.value = ''
  evalOutput.value = null

  calcLine.value = []
  calcRevealed.value = false
  calcCursor.value = 0
  calcReport.value = []

  playing.value = false
  playMoves.value = []

  guessPick.value = ''
  guessShown.value = false
  guessEngineOut.value = null
  deckMessage.value = ''
}

watch(
  () => [props.kind, props.initialFen] as const,
  ([kind, fen]) => {
    resetLab(fen || PRESET_POSITIONS[0].fen)
    if ((kind === 'guess' || kind === 'blunder') && !records.value.length) {
      loadPgnText(SAMPLE_PGN)
    }
  },
  { immediate: true }
)

const labTitle = computed(() => {
  const map: Record<LabKind, Parameters<typeof t>[0]> = {
    candidate: 'labCandidate',
    threat: 'labThreat',
    evaluate: 'labEvaluate',
    calculation: 'labCalculation',
    play: 'labPlay',
    guess: 'labGuess',
    blunder: 'labBlunder',
  }
  return t(map[props.kind])
})

const calcInputFen = computed(() => {
  const g = new Chess(baseFen.value)
  for (const san of calcLine.value) g.move(san)
  return g.fen()
})

const activeInputFen = computed(() =>
  props.kind === 'calculation' && !calcRevealed.value ? calcInputFen.value : displayFen.value
)

const activeToolMode = computed<BoardToolMode>(() => {
  if (props.kind === 'threat' && !threatRevealed.value) return 'arrow'
  return 'move'
})

const isBoardInteractive = computed(() => {
  if (busy.value) return false
  switch (props.kind) {
    case 'candidate':
      return !candidatePreviewSan.value
    case 'threat':
      return threatRevealed.value && !defenseResult.value
    case 'evaluate':
      return false
    case 'calculation':
      return !calcRevealed.value && calcLine.value.length < calcGoal.value
    case 'play':
      if (!playing.value) return false
      if (new Chess(displayFen.value).isGameOver()) return false
      if (playMode.value !== 'both') {
        const turnSide = new Chess(displayFen.value).turn() === 'w' ? 'White' : 'Black'
        if (turnSide !== playMode.value) return false
      }
      return true
    case 'guess':
      return Boolean(records.value.length) && !guessShown.value
    case 'blunder':
      return Boolean(scanComplete.value && activeBlunder.value) && !guessShown.value
  }
})

const activeTurnLabel = computed(() => {
  const g = new Chess(activeInputFen.value)
  if (g.isCheckmate()) return t('checkmate')
  if (g.isDraw()) return t('draw')
  return g.turn() === 'w' ? t('whiteToMove') : t('blackToMove')
})

const activeTurnIsBlack = computed(() => new Chess(activeInputFen.value).turn() === 'b')

// Structural metrics for Evaluate Lab
const structuralMetrics = computed(() => {
  const g = new Chess(baseFen.value)
  const all = g.board().flat().filter(Boolean)
  const vals: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
  return (['w', 'b'] as const).map((col) => {
    const own = all.filter((p) => p!.color === col)
    const pawns = own.filter((p) => p!.type === 'p')
    const material = own.reduce((sum, p) => sum + vals[p!.type], 0)
    const center = (['d4', 'd5', 'e4', 'e5'] as Square[]).filter((s) => g.isAttacked(s, col)).length
    const doubled = pawns.length - new Set(pawns.map((p) => p!.square[0])).size
    const loose = own.filter(
      (p) =>
        p!.type !== 'k' &&
        g.isAttacked(p!.square, col === 'w' ? 'b' : 'w') &&
        !g.isAttacked(p!.square, col)
    ).length
    return [material, center, doubled, loose]
  })
})

const showEvalBarOnBoard = computed(
  () => progressStore.state.prefs.showEvalBar && evalScore.value !== null
)

// ==================== HANDLERS ====================

function handleDrawArrow(payload: { from: string; to: string }) {
  if (props.kind !== 'threat' || threatRevealed.value) return
  studentThreatArrow.value = { from: payload.from, to: payload.to, color: '#2464ae' }
  arrows.value = [studentThreatArrow.value]
}

function handleBoardMove(payload: {
  from: string
  to: string
  promotion?: 'q' | 'r' | 'b' | 'n'
}) {
  if (!isBoardInteractive.value) return
  const g = new Chess(activeInputFen.value)
  let m: Move
  try {
    m = g.move(payload)
  } catch {
    playSound('wrong', progressStore.state.prefs.sound)
    return
  }

  playSound(m.captured ? 'capture' : m.san.includes('+') ? 'check' : 'move', progressStore.state.prefs.sound)

  switch (props.kind) {
    case 'candidate': {
      if (candidates.value.some((c) => c.move.san === m.san)) return
      if (candidates.value.length >= 3) return
      candidates.value.push({ move: m })
      candidateRevealed.value = false
      syncCandidateArrows()
      break
    }
    case 'threat': {
      displayFen.value = m.after
      lastMove.value = { from: m.from, to: m.to }
      runEngineTask(async () => {
        const res = await evaluate(m.after, 12, 800)
        defenseResult.value = res
        evalScore.value = res.value
        const reply = res.line[0]
        threatNote.value = reply
          ? `${m.san} · ${lang.value === 'id' ? 'Balasan terbaik' : 'Best reply'}: ${reply} (${formatScore(res.value, lang.value)})`
          : `${m.san} · ${formatScore(res.value, lang.value)}`
      })
      break
    }
    case 'calculation': {
      if (calcLine.value.length < calcGoal.value) {
        calcLine.value.push(m.san)
      }
      break
    }
    case 'play': {
      playMoves.value.push(m.san)
      displayFen.value = m.after
      lastMove.value = { from: m.from, to: m.to }
      maybePlayComputer()
      break
    }
    case 'guess':
    case 'blunder': {
      guessPick.value = m.san
      lastMove.value = { from: m.from, to: m.to }
      break
    }
  }
}

// --- Candidate Moves ---
function syncCandidateArrows() {
  arrows.value = candidates.value.map((c, idx) => ({
    from: c.move.from,
    to: c.move.to,
    color: CANDIDATE_COLORS[idx],
  }))
}

function removeCandidate(idx: number) {
  candidates.value.splice(idx, 1)
  candidateRevealed.value = false
  syncCandidateArrows()
}

function previewCandidate(entry: CandidateEntry) {
  displayFen.value = entry.move.after
  lastMove.value = { from: entry.move.from, to: entry.move.to }
  candidatePreviewSan.value = entry.move.san
  evalScore.value = entry.analysis?.value ?? null
}

function exitCandidatePreview() {
  displayFen.value = baseFen.value
  lastMove.value = null
  candidatePreviewSan.value = ''
  syncCandidateArrows()
}

function compareCandidates() {
  exitCandidatePreview()
  runEngineTask(async () => {
    for (const entry of candidates.value) {
      entry.analysis = await evaluate(entry.move.after, 12, 700)
    }
    candidateRevealed.value = true
    if (candidates.value[0]?.analysis) {
      evalScore.value = candidates.value[0].analysis.value
    }
  })
}

// --- Find the Threat ---
const passTurnFen = computed(() => {
  const g = new Chess(baseFen.value)
  if (g.isCheck() || g.isGameOver()) return null
  const parts = baseFen.value.split(' ')
  parts[1] = parts[1] === 'w' ? 'b' : 'w'
  parts[3] = '-'
  return parts.join(' ')
})

function revealOpponentThreat() {
  runEngineTask(async () => {
    if (!passTurnFen.value) {
      threatNote.value =
        lang.value === 'id'
          ? 'Raja sedang dalam skak — segera cari langkah penyelamatan legal.'
          : 'Your king is in check — find a legal escape immediately.'
      threatRevealed.value = true
      return
    }
    const res = await evaluate(passTurnFen.value, 12, 800)
    evalScore.value = res.value
    if (res.move) {
      const m = new Chess(passTurnFen.value).move(res.move)
      engineThreatArrow.value = { from: m.from, to: m.to, color: '#bc3836' }
      // Preserve student's blue prediction arrow side-by-side with Stockfish's red arrow!
      arrows.value = [
        ...(studentThreatArrow.value ? [studentThreatArrow.value] : []),
        engineThreatArrow.value,
      ]
      threatNote.value =
        lang.value === 'id'
          ? `Jika Anda lewatkan giliran, lawan mengancam ${m.san}. Sekarang mainkan pertahanan Anda!`
          : `If you passed, your opponent would threaten ${m.san}. Now play your defense!`
    }
    threatRevealed.value = true
  })
}

// --- Evaluate ---
function revealEvaluation() {
  runEngineTask(async () => {
    const res = await evaluate(baseFen.value, 12, 900)
    evalOutput.value = res
    evalScore.value = res.value
  })
}

// --- Calculation ---
function replayCalc(step: number) {
  calcCursor.value = Math.max(0, Math.min(calcLine.value.length, step))
  const g = new Chess(baseFen.value)
  let last: { from: string; to: string } | null = null
  for (const san of calcLine.value.slice(0, calcCursor.value)) {
    const m = g.move(san)
    last = { from: m.from, to: m.to }
  }
  displayFen.value = g.fen()
  lastMove.value = last
}

function checkCalculationWithEngine() {
  calcReport.value = []
  runEngineTask(async () => {
    const g = new Chess(baseFen.value)
    const findings: { ply: number; san: string; best: string; drop: number }[] = []
    for (let i = 0; i < calcLine.value.length; i++) {
      const beforeFen = g.fen()
      const bestEval = await evaluate(beforeFen, 10, 350)
      const moved = g.move(calcLine.value[i])
      const afterEval = await evaluate(g.fen(), 10, 350)
      const drop = (bestEval.value - afterEval.value) * (moved.color === 'w' ? 1 : -1)
      if (drop >= 100 && bestEval.line[0] && bestEval.line[0] !== moved.san) {
        findings.push({
          ply: i + 1,
          san: moved.san,
          best: bestEval.line[0],
          drop,
        })
      }
    }
    calcReport.value = findings
  })
}

// --- Play vs Stockfish / Partner ---
function startPlay() {
  playing.value = true
  playMoves.value = []
  displayFen.value = baseFen.value
  lastMove.value = null
  if (playMode.value !== 'both') {
    orientation.value = playMode.value === 'Black' ? 'b' : 'w'
  }
  maybePlayComputer()
}

function maybePlayComputer() {
  if (!playing.value || playMode.value === 'both') return
  const g = new Chess(displayFen.value)
  if (g.isGameOver()) return
  const sideToMove = g.turn() === 'w' ? 'White' : 'Black'
  if (sideToMove === playMode.value) return

  runEngineTask(async () => {
    const res = await evaluate(displayFen.value, playDepth.value, 900)
    evalScore.value = res.value
    if (res.move) {
      const m = new Chess(displayFen.value).move(res.move)
      playMoves.value.push(m.san)
      displayFen.value = m.after
      lastMove.value = { from: m.from, to: m.to }
      playSound(m.captured ? 'capture' : m.san.includes('+') ? 'check' : 'move', progressStore.state.prefs.sound)
    }
  })
}

// --- PGN / Guess the Move / Blunder Lab ---
function loadPgnText(raw: string) {
  try {
    const g = new Chess()
    g.loadPgn(raw.trim())
    const ms = g.history({ verbose: true })
    if (!ms.length) throw new Error('Empty PGN')
    records.value = ms
    blunders.value = []
    evalSeries.value = []
    scanComplete.value = false
    blunderPointer.value = 0
    pgnInput.value = ''
    errorMsg.value = ''
    jumpToRecord(0)
  } catch {
    errorMsg.value =
      lang.value === 'id'
        ? 'Tempel satu partai PGN yang valid.'
        : 'Paste one complete valid PGN game.'
  }
}

async function handlePgnFile(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  loadPgnText(await file.text())
  input.value = ''
}

function jumpToRecord(plyIdx: number) {
  const clamped = Math.max(0, Math.min(records.value.length - 1, plyIdx))
  recordIndex.value = clamped
  const rec = records.value[clamped]
  if (!rec) return
  baseFen.value = rec.before
  displayFen.value = rec.before
  orientation.value = rec.color
  lastMove.value = clamped > 0 ? { from: records.value[clamped - 1].from, to: records.value[clamped - 1].to } : null
  arrows.value = []
  guessPick.value = ''
  guessShown.value = false
  guessEngineOut.value = null
  deckMessage.value = ''
  evalScore.value = evalSeries.value[clamped] ?? null
}

const activeBlunder = computed<BlunderPoint | null>(() => {
  if (!blunders.value.length) return null
  return blunders.value.find((b) => b.plyIndex === recordIndex.value) ?? blunders.value[blunderPointer.value] ?? null
})

function selectBlunderByIndex(bIdx: number) {
  if (!blunders.value.length) return
  const clamped = ((bIdx % blunders.value.length) + blunders.value.length) % blunders.value.length
  blunderPointer.value = clamped
  jumpToRecord(blunders.value[clamped].plyIndex)
}

function scanPgnForBlunders() {
  if (!records.value.length) return
  cancelWork()
  blunders.value = []
  evalSeries.value = []
  scanComplete.value = false
  scanProgress.value = 0

  const positions = [records.value[0].before, ...records.value.map((r) => r.after)]

  runEngineTask(async () => {
    const scores: number[] = []
    let prev = await evaluate(positions[0], 9, 220)
    scores.push(prev.value)

    const found: BlunderPoint[] = []
    for (let i = 1; i < positions.length; i++) {
      const next = await evaluate(positions[i], 9, 220)
      scores.push(next.value)
      const move = records.value[i - 1]
      const gap = (prev.value - next.value) * (move.color === 'w' ? 1 : -1)
      if (gap >= 120 && prev.line[0] && prev.line[0] !== move.san) {
        found.push({
          plyIndex: i - 1,
          playedSan: move.san,
          bestSan: prev.line[0],
          gap,
          beforeVal: prev.value,
          afterVal: next.value,
          severity: gap >= 220 ? 'blunder' : 'mistake',
        })
      }
      prev = next
      scanProgress.value = i
      evalSeries.value = [...scores]
    }

    found.sort((a, b) => b.gap - a.gap)
    blunders.value = found
    scanComplete.value = true
    // Automatically jump to the biggest blunder so the user sees results immediately!
    if (found.length) {
      selectBlunderByIndex(0)
    }
  })
}

function revealRecordedMove() {
  const rec = records.value[recordIndex.value]
  if (!rec) return
  guessShown.value = true
  displayFen.value = rec.after
  lastMove.value = { from: rec.from, to: rec.to }
  if (activeBlunder.value) {
    try {
      const bestM = new Chess(rec.before).move(activeBlunder.value.bestSan)
      arrows.value = [{ from: bestM.from, to: bestM.to, color: '#137356' }]
    } catch {
      // ignore
    }
  }
}

function compareGuessWithEngine() {
  runEngineTask(async () => {
    const res = await evaluate(baseFen.value, 12, 800)
    guessEngineOut.value = res
    evalScore.value = res.value
  })
}

function saveActiveBlunderToDeck() {
  const b = activeBlunder.value
  const rec = records.value[recordIndex.value]
  if (!b || !rec) return
  const puzzle: PuzzleItem = {
    id: `personal-${Date.now()}`,
    tier: 5,
    group: 'Personal',
    motif: 'combo',
    title: {
      en: `Fix Ply ${b.plyIndex + 1} (${b.playedSan}?)`,
      id: `Perbaiki Langkah ${b.plyIndex + 1} (${b.playedSan}?)`,
    },
    guidedPrompt: {
      en: `In your game you played ${b.playedSan}. Find the much stronger move!`,
      id: `Di partai Anda bermain ${b.playedSan}. Temukan langkah yang jauh lebih kuat!`,
    },
    blindPrompt: {
      en: rec.color === 'w' ? 'White to move — find the strongest move.' : 'Black to move — find the strongest move.',
      id: rec.color === 'w' ? 'Giliran Putih — temukan langkah terkuat.' : 'Giliran Hitam — temukan langkah terkuat.',
    },
    hint: {
      en: `The game move ${b.playedSan} dropped ${(b.gap / 100).toFixed(1)} pawns. Look for a sharper option.`,
      id: `Langkah ${b.playedSan} turun ${(b.gap / 100).toFixed(1)} pion. Cari langkah yang lebih tajam.`,
    },
    explanation: {
      en: `Best was ${b.bestSan} instead of ${b.playedSan} (swing: ${(b.gap / 100).toFixed(1)} pawns).`,
      id: `Terbaik adalah ${b.bestSan} dibanding ${b.playedSan} (selisih: ${(b.gap / 100).toFixed(1)} pion).`,
    },
    fen: rec.before,
    line: [b.bestSan],
  }
  const added = progressStore.addPersonalPuzzle(puzzle)
  deckMessage.value = added ? t('savedToDeck') : t('alreadyInDeck')
}

// SVG Eval Sparkline coordinates
const sparklinePoints = computed(() => {
  if (evalSeries.value.length < 2) return ''
  const w = 280
  const h = 58
  return evalSeries.value
    .map((v, i) => {
      const x = (i / (evalSeries.value.length - 1)) * w
      const clamped = Math.max(-600, Math.min(600, v))
      const y = h / 2 - (clamped / 600) * (h / 2 - 4)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})
</script>

<template>
  <div class="workspace-grid">
    <ChessBoard
      :fen="displayFen"
      :input-fen="activeInputFen"
      :orientation="orientation"
      :interactive="isBoardInteractive"
      :tool-mode="activeToolMode"
      draw-color="#2464ae"
      :last-move="lastMove"
      :arrows="arrows"
      :show-legal="progressStore.state.prefs.showLegal"
      :blind-input="kind === 'calculation' && !calcRevealed"
      :eval-score="evalScore"
      :show-eval-bar="showEvalBarOnBoard"
      @move="handleBoardMove"
      @draw-arrow="handleDrawArrow"
    />

    <aside class="coach-panel">
      <div class="panel-top-row">
        <button type="button" class="ghost-btn" @click="emit('back')">
          <Icon :icon="ArrowLeft" :size="16" />
          <span>{{ t('backToHub') }}</span>
        </button>

        <label class="toggle-chip">
          <input
            v-model="progressStore.state.prefs.showEvalBar"
            type="checkbox"
          />
          <span>{{ t('evalBarLabel') }}</span>
        </label>
      </div>

      <div class="turn-indicator">
        <span class="turn-dot" :class="{ dark: activeTurnIsBlack }" />
        <span>{{ activeTurnLabel }}</span>
      </div>

      <h1 class="panel-heading">{{ labTitle }}</h1>

      <!-- Position Picker for non-PGN Labs -->
      <div
        v-if="!['guess', 'blunder'].includes(kind)"
        class="preset-row"
      >
        <select
          :aria-label="t('choosePosition')"
          class="select-input"
          @change="resetLab(($event.target as HTMLSelectElement).value)"
        >
          <option v-if="initialFen" :value="initialFen">
            {{ lang === 'id' ? 'Posisi saat ini' : 'Current position' }}
          </option>
          <option v-for="p in PRESET_POSITIONS" :key="p.id" :value="p.fen">
            {{ pick(p.label) }}
          </option>
        </select>
      </div>

      <div class="panel-body">
        <!-- 1. CANDIDATE MOVES -->
        <template v-if="kind === 'candidate'">
          <p class="prompt-copy">{{ t('candidatePrompt') }}</p>
          <button
            v-if="candidatePreviewSan"
            type="button"
            class="btn-secondary"
            @click="exitCandidatePreview"
          >
            {{ t('backToComparison') }}
          </button>

          <div
            v-for="(entry, idx) in candidates"
            :key="entry.move.san"
            class="candidate-row"
          >
            <button
              type="button"
              class="candidate-san"
              :style="{ color: CANDIDATE_COLORS[idx] }"
              :disabled="busy"
              @click="previewCandidate(entry)"
            >
              {{ entry.move.san }}
            </button>
            <span v-if="candidateRevealed && entry.analysis" class="candidate-score">
              {{ formatScore(entry.analysis.value, lang) }} ·
              {{ entry.analysis.line[0] || '—' }}
            </span>
            <button
              type="button"
              class="ghost-btn compact"
              aria-label="Remove"
              :disabled="busy"
              @click="removeCandidate(idx)"
            >
              ×
            </button>
          </div>

          <button
            type="button"
            class="btn-primary"
            :disabled="!candidates.length || busy"
            @click="compareCandidates"
          >
            <Icon :icon="Sparkles" :size="16" />
            <span>{{ t('revealScores') }}</span>
          </button>
        </template>

        <!-- 2. FIND THE THREAT -->
        <template v-else-if="kind === 'threat'">
          <p class="prompt-copy">
            {{ threatNote || (threatRevealed ? t('threatStep2') : t('threatStep1')) }}
          </p>
          <div v-if="!threatRevealed" class="btn-row">
            <button
              v-if="studentThreatArrow"
              type="button"
              class="btn-secondary"
              @click="studentThreatArrow = null; arrows = []"
            >
              {{ t('clearArrow') }}
            </button>
            <button
              type="button"
              class="btn-primary"
              :disabled="busy"
              @click="revealOpponentThreat"
            >
              {{ t('revealThreat') }}
            </button>
          </div>
          <div v-if="defenseResult" class="btn-row">
            <button type="button" class="btn-secondary" @click="resetLab()">
              <Icon :icon="RotateCcw" :size="16" />
              <span>{{ t('tryAgain') }}</span>
            </button>
          </div>
        </template>

        <!-- 3. EVALUATE -->
        <template v-else-if="kind === 'evaluate'">
          <p class="prompt-copy">{{ t('whoStandsBetter') }}</p>
          <div class="chip-group">
            <button
              v-for="opt in (['White', 'Equal', 'Black'] as const)"
              :key="opt"
              type="button"
              :class="['chip-btn', { active: evalPick === opt }]"
              @click="evalPick = opt"
            >
              {{ opt === 'White' ? t('whiteBetter') : opt === 'Black' ? t('blackBetter') : t('equalPos') }}
            </button>
          </div>
          <button
            type="button"
            class="btn-primary"
            :disabled="!evalPick || busy"
            @click="revealEvaluation"
          >
            {{ t('revealEval') }}
          </button>

          <div v-if="evalOutput" class="explanation-card">
            <strong>
              {{ formatScore(evalOutput.value, lang) }} ·
              {{
                Math.abs(evalOutput.value) < 45
                  ? t('equalPos')
                  : evalOutput.value > 0
                    ? t('whiteBetter')
                    : t('blackBetter')
              }}
            </strong>
            <div class="metrics-table">
              <div
                v-for="(label, idx) in (lang === 'id'
                  ? ['Materi', 'Kontrol pusat', 'Pion bertumpuk', 'Perwira tak terjaga']
                  : ['Material', 'Central control', 'Doubled pawns', 'Loose pieces'])"
                :key="label"
                class="metric-row"
              >
                <span>{{ label }}</span>
                <b class="m-white">{{ structuralMetrics[0][idx] }}</b>
                <b class="m-black">{{ structuralMetrics[1][idx] }}</b>
              </div>
            </div>
            <p class="pv-line">{{ evalOutput.line.join(' ') }}</p>
          </div>
        </template>

        <!-- 4. BLIND CALCULATION -->
        <template v-else-if="kind === 'calculation'">
          <p class="prompt-copy">{{ t('calcPrompt') }}</p>
          <div class="chip-group">
            <button
              v-for="n in [2, 3, 5, 7]"
              :key="n"
              type="button"
              :class="['chip-btn', { active: calcGoal === n }]"
              @click="resetLab(); calcGoal = n"
            >
              {{ n }}
            </button>
          </div>
          <strong class="calc-counter">
            {{ calcLine.length }} / {{ calcGoal }} {{ t('halfMoves') }}
          </strong>

          <template v-if="!calcRevealed">
            <div class="btn-row">
              <button
                type="button"
                class="btn-secondary"
                :disabled="!calcLine.length"
                @click="calcLine.pop()"
              >
                {{ t('undo') }}
              </button>
              <button
                type="button"
                class="btn-primary"
                :disabled="!calcLine.length"
                @click="calcRevealed = true; replayCalc(1)"
              >
                {{ t('revealLine') }}
              </button>
            </div>
          </template>
          <template v-else>
            <div class="solution-line">
              <button
                v-for="(san, j) in calcLine"
                :key="j"
                type="button"
                :class="['move-chip', { active: calcCursor === j + 1 }]"
                @click="replayCalc(j + 1)"
              >
                {{ san }}
              </button>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn-secondary"
                :disabled="calcCursor <= 0"
                @click="replayCalc(calcCursor - 1)"
              >
                {{ t('prevItem') }}
              </button>
              <button
                type="button"
                class="btn-primary"
                :disabled="calcCursor >= calcLine.length"
                @click="replayCalc(calcCursor + 1)"
              >
                {{ t('nextItem') }}
              </button>
            </div>
            <button
              type="button"
              class="btn-secondary"
              :disabled="busy"
              @click="checkCalculationWithEngine"
            >
              <Icon :icon="Sparkles" :size="16" />
              <span>{{ t('checkWithCoach') }}</span>
            </button>
            <div v-if="calcReport.length" class="callout warn">
              <div class="callout-stack">
                <p v-for="item in calcReport" :key="item.ply">
                  Ply {{ item.ply }} ({{ item.san }}):
                  <strong>{{ item.best }}</strong>
                  (−{{ (item.drop / 100).toFixed(1) }})
                </p>
              </div>
            </div>
            <button type="button" class="ghost-btn" @click="resetLab()">
              {{ t('startOver') }}
            </button>
          </template>
        </template>

        <!-- 5. PLAY FROM HERE -->
        <template v-else-if="kind === 'play'">
          <template v-if="!playing">
            <div class="chip-group">
              <button
                v-for="opt in (['White', 'Black', 'both'] as const)"
                :key="opt"
                type="button"
                :class="['chip-btn', { active: playMode === opt }]"
                @click="playMode = opt"
              >
                {{ opt === 'both' ? t('twoPlayers') : opt === 'White' ? t('whiteBetter') : t('blackBetter') }}
              </button>
            </div>
            <select v-if="playMode !== 'both'" v-model="playDepth" class="select-input">
              <option :value="2">Stockfish · Depth 2 (Casual)</option>
              <option :value="6">Stockfish · Depth 6 (Club)</option>
              <option :value="12">Stockfish · Depth 12 (Strong)</option>
            </select>
            <button type="button" class="btn-primary" @click="startPlay">
              {{ t('startGame') }}
            </button>
          </template>
          <template v-else>
            <div class="move-strip">{{ playMoves.slice(-14).join(' ') || t('noMovesYet') }}</div>
            <div class="btn-row">
              <button type="button" class="btn-secondary" @click="resetLab()">
                <Icon :icon="RotateCcw" :size="16" />
                <span>{{ t('tryAgain') }}</span>
              </button>
              <button
                v-if="playMode !== 'both'"
                type="button"
                class="btn-secondary"
                :disabled="busy"
                @click="playMode = playMode === 'White' ? 'Black' : 'White'; orientation = playMode === 'Black' ? 'b' : 'w'; maybePlayComputer()"
              >
                {{ t('switchSides') }}
              </button>
            </div>
          </template>
        </template>

        <!-- 6 & 7. GUESS THE MOVE + BLUNDER LAB -->
        <template v-else>
          <details class="pgn-drawer" :open="!records.length">
            <summary>{{ t('importPgn') }}</summary>
            <input type="file" accept=".pgn,.txt" @change="handlePgnFile" />
            <textarea
              v-model="pgnInput"
              rows="3"
              placeholder="1. e4 e5 2. Nf3 Nc6 ..."
            />
            <div class="btn-row">
              <button type="button" class="btn-secondary" @click="loadPgnText(SAMPLE_PGN)">
                {{ t('loadSamplePgn') }}
              </button>
              <button type="button" class="btn-primary" @click="loadPgnText(pgnInput)">
                {{ t('loadGame') }}
              </button>
            </div>
          </details>

          <template v-if="records.length">
            <!-- Blunder Lab Scan & Eval Sparkline -->
            <template v-if="kind === 'blunder'">
              <button
                type="button"
                class="btn-primary"
                :disabled="busy"
                @click="scanPgnForBlunders"
              >
                {{ t('scanGame') }} ({{ records.length }})
              </button>

              <div v-if="busy" class="scan-progress">
                <span>{{ scanProgress }} / {{ records.length }}</span>
                <button type="button" class="ghost-btn" @click="cancelWork">
                  {{ t('stopScan') }}
                </button>
              </div>

              <!-- Clickable Eval Sparkline -->
              <svg
                v-if="evalSeries.length > 1"
                class="eval-sparkline"
                viewBox="0 0 280 58"
                aria-label="Evaluation graph"
              >
                <line x1="0" y1="29" x2="280" y2="29" stroke="#d9ceba" stroke-dasharray="3 3" />
                <polyline
                  :points="sparklinePoints"
                  fill="none"
                  stroke="#143e34"
                  stroke-width="2"
                  stroke-linejoin="round"
                />
                <circle
                  v-for="(b, idx) in blunders"
                  :key="b.plyIndex"
                  :cx="(b.plyIndex / Math.max(1, evalSeries.length - 1)) * 280"
                  :cy="29 - (Math.max(-600, Math.min(600, b.afterVal)) / 600) * 25"
                  r="4"
                  :fill="b.severity === 'blunder' ? '#bc3836' : '#d48d11'"
                  class="spark-dot"
                  @click="selectBlunderByIndex(idx)"
                />
              </svg>

              <template v-if="scanComplete">
                <p v-if="!blunders.length" class="callout success">
                  {{ t('noBlunders') }}
                </p>
                <template v-else>
                  <div class="chip-group">
                    <button
                      v-for="(b, idx) in blunders"
                      :key="b.plyIndex"
                      type="button"
                      :class="[
                        'chip-btn',
                        b.severity,
                        { active: blunderPointer === idx },
                      ]"
                      @click="selectBlunderByIndex(idx)"
                    >
                      Ply {{ b.plyIndex + 1 }} · {{ b.playedSan }}?
                    </button>
                  </div>

                  <!-- Fixed Blunder Stepper: strictly steps between mistakes! -->
                  <div class="btn-row">
                    <button
                      type="button"
                      class="btn-secondary"
                      @click="selectBlunderByIndex(blunderPointer - 1)"
                    >
                      <Icon :icon="ChevronLeft" :size="16" />
                      <span>{{ t('prevMistake') }}</span>
                    </button>
                    <button
                      type="button"
                      class="btn-secondary"
                      @click="selectBlunderByIndex(blunderPointer + 1)"
                    >
                      <span>{{ t('nextMistake') }}</span>
                      <Icon :icon="ChevronRight" :size="16" />
                    </button>
                  </div>
                </template>
              </template>
            </template>

            <!-- Guess-the-Move Stepper -->
            <div v-if="kind === 'guess'" class="btn-row">
              <button
                type="button"
                class="btn-secondary"
                :disabled="recordIndex <= 0"
                @click="jumpToRecord(recordIndex - 1)"
              >
                <Icon :icon="ChevronLeft" :size="16" />
                <span>{{ t('prevItem') }}</span>
              </button>
              <strong class="step-pill">{{ recordIndex + 1 }} / {{ records.length }}</strong>
              <button
                type="button"
                class="btn-secondary"
                :disabled="recordIndex >= records.length - 1"
                @click="jumpToRecord(recordIndex + 1)"
              >
                <span>{{ t('nextItem') }}</span>
                <Icon :icon="ChevronRight" :size="16" />
              </button>
            </div>

            <!-- Interactive Move Guess + Reveal Area -->
            <template v-if="kind === 'guess' || (scanComplete && activeBlunder)">
              <p v-if="!guessShown" class="prompt-copy">
                {{
                  guessPick
                    ? `${lang === 'id' ? 'Pilihan Anda' : 'Your idea'}: ${guessPick}`
                    : lang === 'id'
                      ? 'Mainkan langkah terbaik Anda di papan sebelum membuka jawaban.'
                      : 'Play your candidate move on the board before revealing.'
                }}
              </p>

              <button
                v-if="!guessShown"
                type="button"
                class="btn-primary"
                @click="revealRecordedMove"
              >
                {{ t('revealSolution') }}
              </button>

              <div v-else class="explanation-card">
                <strong>
                  {{ lang === 'id' ? 'Dimainkan' : 'Played' }}:
                  {{ records[recordIndex].san }}
                </strong>
                <p v-if="guessPick">
                  {{ lang === 'id' ? 'Tebakan Anda' : 'Your move' }}:
                  <strong>{{ guessPick }}</strong>
                  {{
                    activeBlunder && guessPick === activeBlunder.bestSan
                      ? ' ✓'
                      : guessPick === records[recordIndex].san
                        ? ' ✓'
                        : ''
                  }}
                </p>
                <p v-if="activeBlunder">
                  {{ lang === 'id' ? 'Lebih kuat' : 'Stronger' }}:
                  <strong>{{ activeBlunder.bestSan }}</strong>
                  ({{ formatScore(activeBlunder.beforeVal, lang) }} →
                  {{ formatScore(activeBlunder.afterVal, lang) }})
                </p>

                <div class="btn-row">
                  <button
                    v-if="activeBlunder"
                    type="button"
                    class="btn-secondary"
                    @click="saveActiveBlunderToDeck"
                  >
                    <Icon :icon="deckMessage ? Check : BookmarkPlus" :size="16" />
                    <span>{{ deckMessage || t('saveToDeck') }}</span>
                  </button>
                  <button
                    v-else-if="!guessEngineOut"
                    type="button"
                    class="btn-secondary"
                    :disabled="busy"
                    @click="compareGuessWithEngine"
                  >
                    {{ t('revealEval') }}
                  </button>
                </div>

                <p v-if="guessEngineOut" class="pv-line">
                  {{ formatScore(guessEngineOut.value, lang) }} ·
                  {{ guessEngineOut.line.join(' ') }}
                </p>
              </div>
            </template>
          </template>
        </template>

        <div v-if="busy" class="status-note" role="status">
          {{ t('analyzing') }}
        </div>
        <div v-if="errorMsg" class="callout warn">
          <p>{{ errorMsg }}</p>
        </div>
      </div>

      <div class="panel-footer">
        <button
          type="button"
          class="text-link-btn"
          @click="emit('open-studio', displayFen)"
        >
          {{ t('openInStudio') }} →
        </button>
      </div>
    </aside>
  </div>
</template>
