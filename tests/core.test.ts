import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
  evalToWhitePercent,
  formatScore,
  parseEngineOutput,
} from '../src/core/engine'
import {
  computeNextSrsCard,
  createProgressStore,
  migrateLegacyPositions,
} from '../src/core/srs'
import { checkPuzzleMove } from '../src/core/validator'
import { t } from '../src/core/i18n'
import { pickMoveSoundEffect } from '../src/core/sound'
import { MICRO_LESSONS } from '../src/data/curriculum'
import { PUZZLES } from '../src/data/puzzles'

describe('Puzzle bank integrity & validator', () => {
  it('validates all 46 puzzles cleanly from start to finish', () => {
    expect(PUZZLES.length).toBe(46)
    for (const puzzle of PUZZLES) {
      let fen = puzzle.fen
      const g = new Chess(fen)
      expect(g.fen()).toBeTruthy()
      expect(puzzle.title.en.length).toBeGreaterThan(0)
      expect(puzzle.title.id.length).toBeGreaterThan(0)
      expect(puzzle.hint.en.length).toBeGreaterThan(0)
      expect(puzzle.explanation.id.length).toBeGreaterThan(0)

      let solved = false
      for (let ply = 0; ply < puzzle.line.length; ply += 2) {
        const res = checkPuzzleMove(puzzle, fen, ply, puzzle.line[ply])
        expect(res.correct, `Puzzle ${puzzle.id} ply ${ply}`).toBe(true)
        fen = res.nextFen
        solved = res.solved
      }
      expect(solved, `Puzzle ${puzzle.id} should finish solved`).toBe(true)
    }
  })

  it('accepts both Bb5+ and Bh5+ for the Double Check puzzle', () => {
    const doubleCheck = PUZZLES.find((p) => p.id === 't-05')!
    expect(doubleCheck).toBeDefined()
    expect(checkPuzzleMove(doubleCheck, doubleCheck.fen, 0, 'Bb5+').correct).toBe(true)
    expect(checkPuzzleMove(doubleCheck, doubleCheck.fen, 0, 'Bh5+').correct).toBe(true)
    expect(checkPuzzleMove(doubleCheck, doubleCheck.fen, 0, 'Bf3').correct).toBe(false)
  })
})

describe('Curriculum micro-lessons integrity', () => {
  it('every lesson step, accepted move, reply, and trap is legal', () => {
    expect(MICRO_LESSONS.length).toBeGreaterThanOrEqual(6)
    for (const lesson of MICRO_LESSONS) {
      for (const step of lesson.steps) {
        for (const acc of step.accepted) {
          const g = new Chess(step.fen)
          const m = g.move(acc.san)
          expect(m, `${lesson.id} accepted ${acc.san}`).toBeTruthy()
          if (acc.reply) {
            const r = g.move(acc.reply)
            expect(r, `${lesson.id} reply ${acc.reply}`).toBeTruthy()
          }
        }
        for (const trap of step.traps ?? []) {
          const g = new Chess(step.fen)
          const m = g.move(trap.san)
          expect(m, `${lesson.id} trap ${trap.san}`).toBeTruthy()
        }
      }
    }
  })
})

describe('Stockfish UCI parser edge cases', () => {
  const startFen = new Chess().fen()
  const blackTurnFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'

  it('flips score sign correctly for Black to move', () => {
    const res = parseEngineOutput(
      blackTurnFen,
      'info depth 12 score cp 150 pv c7c5 g1f3',
      'bestmove c7c5'
    )
    expect(res.value).toBe(-150)
    expect(res.line).toEqual(['c5', 'Nf3'])
    expect(res.move).toBe('c7c5')
    expect(res.depth).toBe(12)
  })

  it('handles mate 0 without turning checkmate into 0.00', () => {
    const res = parseEngineOutput(
      startFen,
      'info depth 1 score mate 0',
      'bestmove (none)'
    )
    expect(res.value).toBe(-10000)
    expect(res.mate).toBe(0)
    expect(res.move).toBeNull()
  })

  it('gracefully handles missing pv line by falling back to bestmove', () => {
    const res = parseEngineOutput(startFen, 'info depth 6 score cp 32', 'bestmove e2e4')
    expect(res.value).toBe(32)
    expect(res.line).toEqual(['e4'])
    expect(res.move).toBe('e2e4')
  })

  it('formats scores in EN and ID and maps eval bar percentage', () => {
    expect(formatScore(145, 'en')).toBe('+1.45')
    expect(formatScore(9997, 'en')).toBe('White mate in 3')
    expect(formatScore(9997, 'id')).toBe('Putih mat dlm 3')
    expect(evalToWhitePercent(0)).toBe(50)
    expect(evalToWhitePercent(10000)).toBe(100)
    expect(evalToWhitePercent(-10000)).toBe(0)
  })
})

describe('SRS scheduling & legacy migration', () => {
  it('progresses intervals on clean solves and resets on misses', () => {
    const t0 = 1_700_000_000_000
    const c1 = computeNextSrsCard(undefined, 't-01', 'clean', t0)
    expect(c1.intervalDays).toBe(1)
    expect(c1.reps).toBe(1)

    const c2 = computeNextSrsCard(c1, 't-01', 'clean', t0)
    expect(c2.intervalDays).toBe(3)
    expect(c2.reps).toBe(2)

    const c3 = computeNextSrsCard(c2, 't-01', 'missed', t0)
    expect(c3.intervalDays).toBe(0)
    expect(c3.reps).toBe(0)
  })

  it('migrates legacy v1 positions without overwriting custom notes', () => {
    const raw = JSON.stringify([
      ['Pembukaan Italia', 'My custom classroom note!', '', new Chess().fen()],
    ])
    const migrated = migrateLegacyPositions(raw)
    expect(migrated).toHaveLength(1)
    expect(migrated[0].title).toBe('Italian Game')
    expect(migrated[0].note).toBe('My custom classroom note!')
  })

  it('supports isolated progress store persistence', () => {
    const mem = new Map<string, string>()
    const fakeStorage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v)
      },
      removeItem: (k: string) => {
        mem.delete(k)
      },
      clear: () => mem.clear(),
      key: () => null,
      length: 0,
    } as unknown as Storage

    const store = createProgressStore(fakeStorage)
    store.markLessonComplete('lesson-italian')
    store.recordPuzzleOutcome('t-03', 'clean')
    expect(store.state.completedLessons).toContain('lesson-italian')
    expect(store.isPuzzleSolved('t-03')).toBe(true)
    expect(mem.get('chess_atelier_v2')).toContain('lesson-italian')
  })

  it('provides distinct English and Indonesian UI translations', () => {
    expect(t('modeLearn', 'en')).toBe('Learn')
    expect(t('modeLearn', 'id')).toBe('Belajar')
    expect(t('modeStudio', 'id')).toBe('Studio Kelas')
  })

  it('selects the right sound effect for checkmate, draw, promote, check, castle, capture, and move', () => {
    expect(pickMoveSoundEffect({ san: 'Qh7#' })).toBe('checkmate')
    expect(
      pickMoveSoundEffect(
        { san: 'Qg6' },
        { isCheckmate: () => false, isStalemate: () => true, isDraw: () => true, isCheck: () => false }
      )
    ).toBe('draw')
    expect(pickMoveSoundEffect({ san: 'e8=Q', promotion: 'q' })).toBe('promote')
    expect(pickMoveSoundEffect({ san: 'Bb5+' })).toBe('check')
    expect(pickMoveSoundEffect({ san: 'O-O', flags: 'k' })).toBe('castle')
    expect(pickMoveSoundEffect({ san: 'Nxe5', captured: 'p' })).toBe('capture')
    expect(pickMoveSoundEffect({ san: 'e4' })).toBe('move')
  })
})
