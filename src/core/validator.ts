import { Chess, type Move } from 'chess.js'
import { evaluate } from './engine'
import type { PuzzleItem } from './types'

export interface PuzzleMoveCheck {
  correct: boolean
  /** True when the puzzle line is completely solved. */
  solved: boolean
  /** Automatic opponent reply move (if any). */
  reply: Move | null
  /** Resulting FEN after user move (and optional reply). */
  nextFen: string
}

/**
 * Checks whether a player's move matches the puzzle's expected move at `plyIndex`,
 * supporting explicit alternate solutions (`altMoves`) and any legal mate-in-1
 * when the expected move is checkmate.
 */
export function checkPuzzleMove(
  puzzle: PuzzleItem,
  currentFen: string,
  plyIndex: number,
  playedSan: string
): PuzzleMoveCheck {
  const expectedSan = puzzle.line[plyIndex]
  const alternatives = puzzle.altMoves?.[plyIndex] ?? []

  const isExact = playedSan === expectedSan
  const isAlt = alternatives.includes(playedSan)
  const isEquivalentMate =
    Boolean(expectedSan?.endsWith('#')) && playedSan.endsWith('#')

  if (!isExact && !isAlt && !isEquivalentMate) {
    return { correct: false, solved: false, reply: null, nextFen: currentFen }
  }

  const game = new Chess(currentFen)
  game.move(playedSan)

  const nextPly = plyIndex + 1
  if (nextPly >= puzzle.line.length || game.isGameOver()) {
    return { correct: true, solved: true, reply: null, nextFen: game.fen() }
  }

  const replySan = puzzle.line[nextPly]
  const reply = game.move(replySan)
  const solved = nextPly + 1 >= puzzle.line.length || game.isGameOver()
  return { correct: true, solved, reply, nextFen: game.fen() }
}

export interface RefutationResult {
  replySan: string | null
  replyFrom: string | null
  replyTo: string | null
  evalAfter: number
  isCheckmate: boolean
}

/**
 * Runs a quick Stockfish check on a wrong move to show the student the opponent's
 * concrete refutation on the board.
 */
export async function findRefutation(
  fenBeforeMove: string,
  wrongMoveSan: string
): Promise<RefutationResult> {
  const afterGame = new Chess(fenBeforeMove)
  afterGame.move(wrongMoveSan)
  const afterFen = afterGame.fen()

  const ev = await evaluate(afterFen, 10, 450)
  if (!ev.move) {
    return {
      replySan: null,
      replyFrom: null,
      replyTo: null,
      evalAfter: ev.value,
      isCheckmate: afterGame.isCheckmate(),
    }
  }

  const replyGame = new Chess(afterFen)
  const reply = replyGame.move(ev.move)
  return {
    replySan: reply.san,
    replyFrom: reply.from,
    replyTo: reply.to,
    evalAfter: ev.value,
    isCheckmate: replyGame.isCheckmate(),
  }
}
