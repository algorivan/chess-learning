import { Chess } from 'chess.js'
import type { EngineEval, Lang, MoveBadgeKind } from './types'

export class EngineCancelledError extends Error {
  constructor() {
    super('Cancelled')
    this.name = 'EngineCancelledError'
  }
}

/**
 * Pure parser for Stockfish UCI info + bestmove output.
 * Exported for deterministic unit testing across edge cases.
 */
export function parseEngineOutput(
  fen: string,
  lastInfoLine: string,
  bestMoveLine: string
): EngineEval {
  const game = new Chess(fen)
  const turnSign = game.turn() === 'w' ? 1 : -1

  const bestParts = bestMoveLine.trim().split(/\s+/)
  const rawMove = bestParts[1] && bestParts[1] !== '(none)' ? bestParts[1] : null

  let value = 0
  let mate: number | null = null
  let depth = 0
  let uciLine: string[] = []
  let line: string[] = []

  const depthMatch = lastInfoLine.match(/\bdepth\s+(\d+)/)
  if (depthMatch) depth = Number(depthMatch[1])

  const scoreMatch = lastInfoLine.match(/\bscore\s+(cp|mate)\s+(-?\d+)/)
  if (scoreMatch) {
    const kind = scoreMatch[1]
    const raw = Number(scoreMatch[2])
    if (kind === 'mate') {
      if (raw === 0) {
        // Side to move is checkmated
        value = -turnSign * 10000
        mate = 0
      } else {
        const sign = raw > 0 ? 1 : -1
        value = turnSign * sign * (10000 - Math.min(999, Math.abs(raw)))
        mate = turnSign * raw
      }
    } else {
      value = turnSign * raw
    }
  }

  const pvIndex = lastInfoLine.indexOf(' pv ')
  if (pvIndex !== -1) {
    uciLine = lastInfoLine
      .slice(pvIndex + 4)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6)
  } else if (rawMove) {
    uciLine = [rawMove]
  }

  const replay = new Chess(fen)
  for (const uci of uciLine) {
    try {
      const moved = replay.move(uci)
      if (!moved) break
      line.push(moved.san)
    } catch {
      break
    }
  }

  return {
    value,
    mate,
    line,
    uciLine,
    move: rawMove,
    depth,
  }
}

/**
 * Format centipawn / mate score into readable chess notation.
 */
export function formatScore(value: number, lang: Lang = 'en'): string {
  if (Math.abs(value) > 9000) {
    const side = value > 0 ? (lang === 'id' ? 'Putih' : 'White') : lang === 'id' ? 'Hitam' : 'Black'
    const plies = 10000 - Math.abs(value)
    if (plies <= 0) return lang === 'id' ? `${side} skakmat` : `${side} mate`
    return lang === 'id' ? `${side} mat dlm ${plies}` : `${side} mate in ${plies}`
  }
  const pawns = value / 100
  if (Math.abs(pawns) < 0.05) return '0.00'
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`
}

/**
 * Compact score badge for the vertical evaluation bar (e.g. "+1.4", "M3").
 */
export function formatCompactScore(value: number): string {
  if (Math.abs(value) > 9000) {
    const plies = Math.max(1, 10000 - Math.abs(value))
    return `${value > 0 ? '' : '-'}M${plies}`
  }
  const pawns = value / 100
  if (Math.abs(pawns) < 0.05) return '0.0'
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`
}

/**
 * Convert White-perspective centipawn evaluation to White advantage percentage (0..100).
 */
export function evalToWhitePercent(value: number): number {
  if (Math.abs(value) > 9000) return value > 0 ? 100 : 0
  // Smooth logistic curve: +/-400cp ≈ 88% / 12%
  const clamped = Math.max(-1500, Math.min(1500, value))
  const prob = 1 / (1 + Math.exp(-clamped / 240))
  return Math.round(Math.max(4, Math.min(96, prob * 100)))
}

/**
 * Classify move quality from centipawn loss (from the moving player's perspective).
 */
export function classifyMoveDrop(dropCp: number, isBestMove = false): MoveBadgeKind {
  if (isBestMove || dropCp <= 15) return 'best'
  if (dropCp <= 55) return 'good'
  if (dropCp <= 125) return 'inaccuracy'
  if (dropCp <= 240) return 'mistake'
  return 'blunder'
}

/**
 * Compute an intuitive 0..100 accuracy score from per-move centipawn drops.
 */
export function computeAccuracy(dropsCp: number[]): number {
  if (!dropsCp.length) return 100
  const avg =
    dropsCp.reduce((sum, raw) => {
      const clamped = Math.max(0, Math.min(600, raw))
      // Exponential decay: 0 drop = 100%, 100cp drop ≈ 74%, 250cp drop ≈ 47%
      return sum + 100 * Math.exp(-clamped / 330)
    }, 0) / dropsCp.length
  return Math.round(Math.max(0, Math.min(100, avg)))
}

function resolveEngineUrl(): string {
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL('./engine.js', document.baseURI).href
  }
  return './engine.js'
}

interface ActiveJob {
  cancel: () => void
  onMessage: (line: string) => void
  onError: (err: Error) => void
}

let worker: Worker | null = null
let readyPromise: Promise<Worker> | null = null
let activeJob: ActiveJob | null = null
let awaitingStopFlush = false

function resetWorker(): void {
  if (worker) {
    try {
      worker.terminate()
    } catch {
      // ignore
    }
  }
  worker = null
  readyPromise = null
  awaitingStopFlush = false
}

function ensureWorker(): Promise<Worker> {
  if (readyPromise) return readyPromise
  readyPromise = new Promise<Worker>((resolve, reject) => {
    let w: Worker
    try {
      w = new Worker(resolveEngineUrl())
    } catch {
      readyPromise = null
      reject(new Error('Engine unavailable. Please retry.'))
      return
    }

    worker = w
    let uciOk = false
    const bootTimer = setTimeout(() => {
      resetWorker()
      reject(new Error('Engine startup timed out. Please retry.'))
    }, 25000)

    const onBootError = () => {
      clearTimeout(bootTimer)
      resetWorker()
      reject(new Error('Engine unavailable. Please retry.'))
    }

    w.onerror = onBootError
    w.onmessage = ({ data }) => {
      const line = String(data ?? '')
      if (!uciOk && line.includes('uciok')) {
        uciOk = true
        w.postMessage('isready')
        return
      }
      if (uciOk && line.includes('readyok')) {
        clearTimeout(bootTimer)
        // Hand off permanent message dispatcher
        w.onerror = () => {
          const job = activeJob
          activeJob = null
          resetWorker()
          job?.onError(new Error('Engine crashed. Please retry.'))
        }
        w.onmessage = (ev) => {
          const msg = String(ev.data ?? '')
          if (awaitingStopFlush) {
            if (msg.startsWith('bestmove ')) {
              awaitingStopFlush = false
            }
            return
          }
          activeJob?.onMessage(msg)
        }
        resolve(w)
      }
    }

    w.postMessage('uci')
  })

  return readyPromise
}

/**
 * Stop any ongoing search while keeping the Stockfish WASM worker warm.
 */
export function stopEngine(): void {
  if (activeJob) {
    const job = activeJob
    activeJob = null
    job.cancel()
    if (worker) {
      awaitingStopFlush = true
      try {
        worker.postMessage('stop')
      } catch {
        resetWorker()
      }
    }
  }
}

/**
 * Fully dispose the worker (useful for cleanup or hard reset).
 */
export function disposeEngine(): void {
  stopEngine()
  resetWorker()
}

function waitForReady(w: Worker, timeoutMs = 4000): Promise<void> {
  return new Promise((resolve, reject) => {
    const prev = w.onmessage
    const timer = setTimeout(() => {
      w.onmessage = prev
      reject(new Error('Engine did not respond to isready'))
    }, timeoutMs)

    w.onmessage = (ev) => {
      const msg = String(ev.data ?? '')
      if (msg.startsWith('bestmove ')) {
        awaitingStopFlush = false
        return
      }
      if (msg.includes('readyok')) {
        clearTimeout(timer)
        awaitingStopFlush = false
        w.onmessage = prev
        resolve()
      }
    }
    w.postMessage('isready')
  })
}

export async function evaluate(
  fen: string,
  depth = 12,
  movetime = 900,
  skillLevel = 20
): Promise<EngineEval> {
  const game = new Chess(fen)
  if (game.isGameOver()) {
    const isMate = game.isCheckmate()
    const value = isMate ? (game.turn() === 'w' ? -10000 : 10000) : 0
    return { value, mate: isMate ? 0 : null, line: [], uciLine: [], move: null, depth: 0 }
  }

  // Cancel any in-flight job cleanly
  stopEngine()

  let w: Worker
  try {
    w = await ensureWorker()
    if (awaitingStopFlush) {
      await waitForReady(w)
    }
  } catch {
    resetWorker()
    w = await ensureWorker()
  }

  return new Promise<EngineEval>((resolve, reject) => {
    let lastInfo = ''
    const timer = setTimeout(() => {
      activeJob = null
      resetWorker()
      reject(new Error('Engine timed out. Please retry.'))
    }, Math.max(15000, movetime + 12000))

    activeJob = {
      cancel: () => {
        clearTimeout(timer)
        reject(new EngineCancelledError())
      },
      onError: (err) => {
        clearTimeout(timer)
        reject(err)
      },
      onMessage: (msg) => {
        if (msg.startsWith('info depth') && msg.includes(' score ')) {
          if (msg.includes(' pv ') || !lastInfo) {
            lastInfo = msg
          }
        }
        if (!msg.startsWith('bestmove ')) return
        clearTimeout(timer)
        activeJob = null
        try {
          resolve(parseEngineOutput(fen, lastInfo, msg))
        } catch {
          reject(new Error('Could not parse engine evaluation.'))
        }
      },
    }

    const clampedSkill = Math.max(0, Math.min(20, Math.round(skillLevel)))
    w.postMessage(`setoption name Skill Level value ${clampedSkill}`)
    w.postMessage(`position fen ${fen}`)
    w.postMessage(`go depth ${depth} movetime ${movetime}`)
  })
}
