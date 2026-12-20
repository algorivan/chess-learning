import { reactive, watch } from 'vue'
import type {
  AppMode,
  Lang,
  PersistedState,
  PuzzleItem,
  SavedPosition,
  SrsCard,
} from './types'

const STORAGE_KEY = 'chess_atelier_v2'
const LEGACY_KEY = 'ca'
const DAY_MS = 24 * 60 * 60 * 1000

const OLD_ID_TITLES: Record<string, string> = {
  'Pembukaan Italia': 'Italian Game',
  'Pertahanan Rusia': 'Russian Defense',
  'Gambit Menteri': "Queen's Gambit",
  'Garpu kuda': 'Knight fork',
  Ikatan: 'Pin',
  'Mat baris belakang': 'Back-rank mate',
  'Posisi awal': 'Starting position',
  'Posisi khusus': 'Custom position',
}

function todayKey(now = Date.now()): string {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function defaultState(): PersistedState {
  return {
    version: 2,
    prefs: {
      lang: 'en',
      mode: 'learn',
      sound: true,
      showLegal: true,
      showEvalBar: false,
    },
    completedLessons: [],
    srs: {},
    personalPuzzles: [],
    savedPositions: [],
    dailyStreak: { count: 0, lastDay: '' },
  }
}

/**
 * Safely migrate legacy v1 `localStorage.ca` saved positions WITHOUT wiping
 * the user's custom notes/descriptions.
 */
export function migrateLegacyPositions(rawLegacy: string | null): SavedPosition[] {
  if (!rawLegacy) return []
  try {
    const parsed = JSON.parse(rawLegacy)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string[] => Array.isArray(item) && typeof item[3] === 'string')
      .map((item, idx) => ({
        id: `legacy-${idx}-${Date.now()}`,
        title: OLD_ID_TITLES[item[0]] ?? item[0] ?? 'Saved position',
        note: typeof item[1] === 'string' && item[1].trim() ? item[1] : '',
        fen: item[3],
        createdAt: Date.now() - idx * 1000,
      }))
  } catch {
    return []
  }
}

export function loadPersistedState(storage?: Storage): PersistedState {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined)
  const fallback = defaultState()
  if (!store) return fallback

  try {
    const raw = store.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      return {
        version: 2,
        prefs: { ...fallback.prefs, ...(parsed.prefs ?? {}) },
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
        personalPuzzles: Array.isArray(parsed.personalPuzzles) ? parsed.personalPuzzles : [],
        savedPositions: Array.isArray(parsed.savedPositions) ? parsed.savedPositions : [],
        dailyStreak: parsed.dailyStreak ?? fallback.dailyStreak,
      }
    }

    // One-time migration from v1 `ca`
    const migrated = migrateLegacyPositions(store.getItem(LEGACY_KEY))
    if (migrated.length) {
      fallback.savedPositions = migrated
    }
  } catch {
    // Ignore storage quota / parse failures
  }
  return fallback
}

/**
 * SM-2 lite scheduler for chess pattern retention.
 * - 'clean': solved on 1st attempt without hints (interval grows 1d -> 3d -> 7d -> ...)
 * - 'assisted': solved with hint or after 1 retry (short 1d review)
 * - 'missed': revealed solution or multiple errors (due immediately / 10 min later)
 */
export function computeNextSrsCard(
  existing: SrsCard | undefined,
  puzzleId: string,
  outcome: 'clean' | 'assisted' | 'missed',
  now = Date.now()
): SrsCard {
  const base: SrsCard = existing
    ? { ...existing }
    : {
        puzzleId,
        ease: 2.3,
        intervalDays: 0,
        reps: 0,
        dueAt: now,
        attempts: 0,
        firstTrySolves: 0,
      }

  base.attempts += 1
  base.lastResult = outcome

  if (outcome === 'clean') {
    base.firstTrySolves += 1
    base.reps += 1
    if (base.reps === 1) base.intervalDays = 1
    else if (base.reps === 2) base.intervalDays = 3
    else base.intervalDays = Math.min(60, Math.round(base.intervalDays * base.ease))
    base.ease = Math.min(2.8, Number((base.ease + 0.1).toFixed(2)))
    base.dueAt = now + base.intervalDays * DAY_MS
  } else if (outcome === 'assisted') {
    base.reps = Math.max(1, base.reps)
    base.intervalDays = 1
    base.ease = Math.max(1.5, Number((base.ease - 0.1).toFixed(2)))
    base.dueAt = now + DAY_MS
  } else {
    base.reps = 0
    base.intervalDays = 0
    base.ease = Math.max(1.3, Number((base.ease - 0.2).toFixed(2)))
    // Due again in 10 minutes so missed patterns reappear in the same / next session
    base.dueAt = now + 10 * 60 * 1000
  }

  return base
}

export function createProgressStore(storage?: Storage) {
  const state = reactive<PersistedState>(loadPersistedState(storage))
  const targetStorage = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined)

  function save() {
    if (!targetStorage) return
    try {
      targetStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors
    }
  }

  watch(state, save, { deep: true })

  function bumpStreak(now = Date.now()) {
    const today = todayKey(now)
    if (state.dailyStreak.lastDay === today) return
    const yesterday = todayKey(now - DAY_MS)
    if (state.dailyStreak.lastDay === yesterday) {
      state.dailyStreak.count += 1
    } else {
      state.dailyStreak.count = 1
    }
    state.dailyStreak.lastDay = today
  }

  function recordPuzzleOutcome(
    puzzleId: string,
    outcome: 'clean' | 'assisted' | 'missed',
    now = Date.now()
  ) {
    state.srs[puzzleId] = computeNextSrsCard(state.srs[puzzleId], puzzleId, outcome, now)
    if (outcome !== 'missed') bumpStreak(now)
    save()
  }

  function markLessonComplete(lessonId: string, now = Date.now()) {
    if (!state.completedLessons.includes(lessonId)) {
      state.completedLessons.push(lessonId)
    }
    bumpStreak(now)
    save()
  }

  function addPersonalPuzzle(puzzle: PuzzleItem) {
    if (state.personalPuzzles.some((p) => p.fen === puzzle.fen)) return false
    state.personalPuzzles.unshift(puzzle)
    // Make it immediately due in SRS review queue
    state.srs[puzzle.id] = {
      puzzleId: puzzle.id,
      ease: 2.1,
      intervalDays: 0,
      reps: 0,
      dueAt: Date.now(),
      attempts: 0,
      firstTrySolves: 0,
    }
    save()
    return true
  }

  function removePersonalPuzzle(puzzleId: string) {
    state.personalPuzzles = state.personalPuzzles.filter((p) => p.id !== puzzleId)
    delete state.srs[puzzleId]
    save()
  }

  function savePosition(title: string, note: string, fen: string) {
    state.savedPositions.unshift({
      id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || 'Saved position',
      note,
      fen,
      createdAt: Date.now(),
    })
    save()
  }

  function deletePosition(id: string) {
    state.savedPositions = state.savedPositions.filter((p) => p.id !== id)
    save()
  }

  function setLang(lang: Lang) {
    state.prefs.lang = lang
    save()
  }

  function setMode(mode: AppMode) {
    state.prefs.mode = mode
    save()
  }

  function getDuePuzzleIds(allPuzzleIds: string[], now = Date.now()): string[] {
    // Include previously seen due cards first (most overdue first), plus personal puzzles
    const dueSeen = Object.values(state.srs)
      .filter((c) => allPuzzleIds.includes(c.puzzleId) && c.dueAt <= now)
      .sort((a, b) => a.dueAt - b.dueAt)
      .map((c) => c.puzzleId)

    // Also include up to 5 unseen puzzles if due queue is small, so learners always have fresh blind practice
    const unseen = allPuzzleIds.filter((id) => !state.srs[id])
    const combined = [...dueSeen]
    for (const id of unseen) {
      if (combined.length >= 10) break
      combined.push(id)
    }
    return combined
  }

  function isPuzzleSolved(puzzleId: string): boolean {
    const card = state.srs[puzzleId]
    return Boolean(card && (card.lastResult === 'clean' || card.lastResult === 'assisted'))
  }

  return {
    state,
    recordPuzzleOutcome,
    markLessonComplete,
    addPersonalPuzzle,
    removePersonalPuzzle,
    savePosition,
    deletePosition,
    setLang,
    setMode,
    getDuePuzzleIds,
    isPuzzleSolved,
    save,
  }
}

export const progressStore = createProgressStore()
