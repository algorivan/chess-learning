export type Lang = 'en' | 'id'

export interface BiText {
  en: string
  id: string
}

export type AppMode = 'learn' | 'studio'

export interface ArrowMark {
  from: string
  to: string
  color: string
  dashed?: boolean
}

export interface CircleMark {
  square: string
  color: string
}

export type BoardMark =
  | { kind: 'arrow'; from: string; to: string; color: string; dashed?: boolean }
  | { kind: 'circle'; square: string; color: string }

export interface EngineEval {
  /** White-perspective score in centipawns. Mate is +/- (10000 - ply). */
  value: number
  /** Mate in N moves from White perspective (+N White mates, -N Black mates), or null. */
  mate: number | null
  /** Principal variation in SAN (up to 6 plies). */
  line: string[]
  /** Principal variation in UCI notation. */
  uciLine: string[]
  /** Best move in UCI notation, or null if game over / unavailable. */
  move: string | null
  /** Reached search depth. */
  depth: number
}

export type TacticalMotif =
  | 'foundation'
  | 'fork'
  | 'pin'
  | 'skewer'
  | 'discovered'
  | 'double-check'
  | 'back-rank'
  | 'decoy'
  | 'deflection'
  | 'remove-guard'
  | 'zugzwang'
  | 'combo'
  | 'underpromotion'
  | 'checkmate'

export type PuzzleGroup =
  | 'Foundations'
  | 'Tactics'
  | 'Mastery'
  | 'Intermediate'
  | 'Endgame'
  | 'Personal'

export interface PuzzleItem {
  id: string
  tier: 1 | 2 | 3 | 4 | 5
  group: PuzzleGroup
  motif: TacticalMotif
  title: BiText
  guidedPrompt: BiText
  blindPrompt: BiText
  hint: BiText
  explanation: BiText
  fen: string
  line: string[]
  /** Alternate accepted SAN moves at a given 0-based ply index (e.g. { 0: ['Bb5+', 'Bh5+'] }). */
  altMoves?: Record<number, string[]>
  /** Motif geometry arrows shown after solving. */
  postArrows?: ArrowMark[]
  /** Motif geometry circles shown after solving. */
  postCircles?: CircleMark[]
  url?: string
  source?: string
}

export interface LessonAcceptedMove {
  san: string
  /** Optional automatic opponent reply in SAN. */
  reply?: string
  feedback: BiText
  arrows?: ArrowMark[]
}

export interface LessonTrapMove {
  san: string
  /** Optional refutation move shown on board. */
  refutation?: string
  feedback: BiText
  arrows?: ArrowMark[]
}

export interface LessonStep {
  fen: string
  orientation?: 'w' | 'b'
  prompt: BiText
  hint: BiText
  accepted: LessonAcceptedMove[]
  traps?: LessonTrapMove[]
  fallbackFeedback: BiText
  arrows?: ArrowMark[]
  circles?: CircleMark[]
}

export interface MicroLesson {
  id: string
  tier: 1 | 2 | 3 | 4 | 5
  icon: 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'
  title: BiText
  summary: BiText
  steps: LessonStep[]
}

export interface SrsCard {
  puzzleId: string
  ease: number
  intervalDays: number
  reps: number
  dueAt: number
  attempts: number
  firstTrySolves: number
  lastResult?: 'clean' | 'assisted' | 'missed'
}

export interface SavedPosition {
  id: string
  title: string
  note: string
  fen: string
  createdAt: number
}

export interface UserPreferences {
  lang: Lang
  mode: AppMode
  sound: boolean
  showLegal: boolean
  showEvalBar: boolean
}

export interface PersistedState {
  version: 2
  prefs: UserPreferences
  completedLessons: string[]
  srs: Record<string, SrsCard>
  personalPuzzles: PuzzleItem[]
  savedPositions: SavedPosition[]
  dailyStreak: {
    count: number
    lastDay: string
  }
}

export type LabKind =
  | 'candidate'
  | 'threat'
  | 'evaluate'
  | 'calculation'
  | 'play'
  | 'guess'
  | 'blunder'
