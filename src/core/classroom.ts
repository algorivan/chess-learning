import { reactive, watch } from 'vue'
import type { PairTeam, TablePairing } from './types'

const CLASSROOM_KEY = 'chess_atelier_classroom_v1'

export const PAIR_COLORS = ['#137356', '#bc3836', '#d48d11', '#2464ae', '#7b3fa0']

export interface ClassroomData {
  pairs: PairTeam[]
  activePairId: number
  roundNumber: number
  huddleSeconds: number
  roundMinutes: number
}

function defaultClassroom(): ClassroomData {
  return {
    pairs: [
      { id: 1, label: 'P1', color: PAIR_COLORS[0], studentA: 'Student 1', studentB: 'Student 2', score: 0, turns: 0 },
      { id: 2, label: 'P2', color: PAIR_COLORS[1], studentA: 'Student 3', studentB: 'Student 4', score: 0, turns: 0 },
      { id: 3, label: 'P3', color: PAIR_COLORS[2], studentA: 'Student 5', studentB: 'Student 6', score: 0, turns: 0 },
      { id: 4, label: 'P4', color: PAIR_COLORS[3], studentA: 'Student 7', studentB: 'Student 8', score: 0, turns: 0 },
      { id: 5, label: 'P5', color: PAIR_COLORS[4], studentA: 'Student 9', studentB: 'Student 10', score: 0, turns: 0 },
    ],
    activePairId: 1,
    roundNumber: 1,
    huddleSeconds: 45,
    roundMinutes: 10,
  }
}

function loadClassroom(storage?: Storage): ClassroomData {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined)
  const fallback = defaultClassroom()
  if (!store) return fallback
  try {
    const raw = store.getItem(CLASSROOM_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<ClassroomData>
    return {
      pairs: Array.isArray(parsed.pairs) && parsed.pairs.length === 5 ? parsed.pairs : fallback.pairs,
      activePairId: parsed.activePairId ?? 1,
      roundNumber: parsed.roundNumber ?? 1,
      huddleSeconds: parsed.huddleSeconds ?? 45,
      roundMinutes: parsed.roundMinutes ?? 10,
    }
  } catch {
    return fallback
  }
}

/**
 * Generates a balanced 10-player Berger Round-Robin schedule (5 physical boards per round).
 * Cycles cleanly across 9 unique rounds so every student plays different opponents and alternates colors.
 */
export function generateBergerRound(players: string[], roundNumber: number): TablePairing[] {
  const n = players.length
  if (n < 2) return []
  const list = [...players]
  if (list.length % 2 === 1) list.push('Bye')

  const total = list.length
  const rot = ((roundNumber - 1) % (total - 1) + (total - 1)) % (total - 1)
  const fixed = list[0]
  const rest = list.slice(1)
  const rotated = [...rest.slice(rest.length - rot), ...rest.slice(0, rest.length - rot)]
  const arranged = [fixed, ...rotated]

  const pairings: TablePairing[] = []
  for (let i = 0; i < total / 2; i++) {
    const a = arranged[i]
    const b = arranged[total - 1 - i]
    const swap = (roundNumber + i) % 2 === 0
    pairings.push({
      table: i + 1,
      white: swap ? b : a,
      black: swap ? a : b,
    })
  }
  return pairings
}

export interface StudioSharePayload {
  fen: string
  note?: string
  orientation?: 'w' | 'b'
}

export function encodeStudioShareHash(payload: StudioSharePayload): string {
  const params = new URLSearchParams()
  params.set('fen', payload.fen)
  if (payload.note) params.set('note', payload.note)
  if (payload.orientation) params.set('side', payload.orientation)
  return `#studio?${params.toString()}`
}

export function decodeStudioShareHash(hash: string): StudioSharePayload | null {
  if (!hash || !hash.startsWith('#studio?')) return null
  try {
    const params = new URLSearchParams(hash.slice('#studio?'.length))
    const fen = params.get('fen')
    if (!fen) return null
    const side = params.get('side')
    return {
      fen,
      note: params.get('note') || undefined,
      orientation: side === 'b' ? 'b' : 'w',
    }
  } catch {
    return null
  }
}

export function createClassroomStore(storage?: Storage) {
  const state = reactive<ClassroomData>(loadClassroom(storage))
  const targetStorage = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined)

  function save() {
    if (!targetStorage) return
    try {
      targetStorage.setItem(CLASSROOM_KEY, JSON.stringify(state))
    } catch {
      // ignore
    }
  }

  watch(state, save, { deep: true })

  function awardPoints(pairId: number, delta = 10) {
    const pair = state.pairs.find((p) => p.id === pairId)
    if (!pair) return
    pair.score = Math.max(0, pair.score + delta)
    save()
  }

  function resetScores() {
    for (const p of state.pairs) {
      p.score = 0
      p.turns = 0
    }
    state.activePairId = 1
    save()
  }

  /**
   * Fair Turn Rotator: picks randomly from pairs with the fewest turns so far,
   * ensuring all 5 pairs get balanced turns at the Hisense smartboard.
   */
  function pickFairPair(): PairTeam {
    const minTurns = Math.min(...state.pairs.map((p) => p.turns))
    const candidates = state.pairs.filter((p) => p.turns === minTurns)
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? state.pairs[0]
    chosen.turns += 1
    state.activePairId = chosen.id
    save()
    return chosen
  }

  function nextRelayPair(): PairTeam {
    const idx = state.pairs.findIndex((p) => p.id === state.activePairId)
    const next = state.pairs[(idx + 1) % state.pairs.length]
    next.turns += 1
    state.activePairId = next.id
    save()
    return next
  }

  function getAllPlayers(): string[] {
    return state.pairs.flatMap((p) => [p.studentA || `S${p.id * 2 - 1}`, p.studentB || `S${p.id * 2}`])
  }

  function getCurrentRoundPairings(): TablePairing[] {
    return generateBergerRound(getAllPlayers(), state.roundNumber)
  }

  function nextRound() {
    state.roundNumber = (state.roundNumber % 9) + 1
    save()
  }

  function prevRound() {
    state.roundNumber = state.roundNumber <= 1 ? 9 : state.roundNumber - 1
    save()
  }

  return {
    state,
    awardPoints,
    resetScores,
    pickFairPair,
    nextRelayPair,
    getAllPlayers,
    getCurrentRoundPairings,
    nextRound,
    prevRound,
    save,
  }
}

export const classroomStore = createClassroomStore()
