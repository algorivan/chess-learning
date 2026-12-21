import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../src/App.vue'
import ChessBoard from '../src/components/ChessBoard.vue'
import PuzzleSession from '../src/components/PuzzleSession.vue'
import MicroLessonPlayer from '../src/components/MicroLessonPlayer.vue'
import TrainingLabs from '../src/components/TrainingLabs.vue'
import piecesImg from '../src/assets/pieces.json'
import { MICRO_LESSONS } from '../src/data/curriculum'
import { PUZZLES } from '../src/data/puzzles'

describe('ChessBoard regression tests', () => {
  it('renders Black promotion pieces during Blind Calculation when inputFen is Black to move', async () => {
    // Visual fen is White to move, but hidden calculation inputFen has Black promoting on a1!
    const wrapper = mount(ChessBoard, {
      props: {
        fen: '4k3/8/8/8/8/8/p7/4K3 w - - 0 1',
        inputFen: '4k3/8/8/8/8/8/p7/4K3 b - - 0 1',
        blindInput: true,
        interactive: true,
      },
    })

    const boardEl = wrapper.find('.chess-board').element as HTMLElement
    boardEl.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800, x: 0, y: 0, toJSON: () => {} }) as DOMRect

    // Tap a2 (col 0, row 6 -> x=50, y=650), then tap a1 (col 0, row 7 -> x=50, y=750)
    await wrapper.find('[data-square="a2"]').trigger('pointerdown', {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      clientX: 50,
      clientY: 650,
    })
    await wrapper.find('.chess-board').trigger('pointerup', {
      isPrimary: true,
      pointerId: 1,
      clientX: 50,
      clientY: 650,
    })

    await wrapper.find('[data-square="a1"]').trigger('pointerdown', {
      isPrimary: true,
      button: 0,
      pointerId: 2,
      clientX: 50,
      clientY: 750,
    })
    await wrapper.find('.chess-board').trigger('pointerup', {
      isPrimary: true,
      pointerId: 2,
      clientX: 50,
      clientY: 750,
    })
    await nextTick()

    const queenBtn = wrapper.find('[data-promo="q"] img')
    expect(queenBtn.exists()).toBe(true)
    // Must render BLACK queen (`q`), NOT White queen (`Q`)!
    expect(queenBtn.attributes('src')).toBe((piecesImg as Record<string, string>).q)
  })

  it('highlights reachable squares immediately on press, lifts piece on hold/drag, and flags illegal drop', async () => {
    const wrapper = mount(ChessBoard, {
      props: {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        interactive: true,
        showLegal: true,
      },
    })

    const boardEl = wrapper.find('.chess-board').element as HTMLElement
    boardEl.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800, x: 0, y: 0, toJSON: () => {} }) as DOMRect

    // Press e2 pawn (col 4 -> x=450, row 6 -> y=650)
    await wrapper.find('[data-square="e2"]').trigger('pointerdown', {
      isPrimary: true,
      button: 0,
      pointerId: 10,
      pointerType: 'touch',
      clientX: 450,
      clientY: 650,
    })
    await nextTick()

    // Reachable squares e3 and e4 must be highlighted immediately while holding!
    expect(wrapper.find('[data-square="e3"]').classes()).toContain('reachable')
    expect(wrapper.find('[data-square="e4"]').classes()).toContain('reachable')

    // Drag to valid square e4 (row 4 -> y=450)
    await wrapper.find('.chess-board').trigger('pointermove', {
      isPrimary: true,
      pointerId: 10,
      clientX: 450,
      clientY: 450,
    })
    await nextTick()
    expect(wrapper.find('.floating-piece').exists()).toBe(true)
    expect(wrapper.find('[data-square="e4"]').classes()).toContain('drop-valid')

    // Drag further to illegal square e5 (row 3 -> y=350) and release
    await wrapper.find('.chess-board').trigger('pointerup', {
      isPrimary: true,
      pointerId: 10,
      clientX: 450,
      clientY: 350,
    })
    await nextTick()
    expect(wrapper.emitted('illegal')).toBeTruthy()
    expect(wrapper.find('[data-square="e5"]').classes()).toContain('tile-shake')
  })
})

describe('App dual-mode & bilingual EN/ID UI', () => {
  it('starts on the standard Studio board, switches EN/ID cleanly, and toggles into Studio Mode', async () => {
    const wrapper = mount(App)
    expect(wrapper.findAll('[data-square]')).toHaveLength(64)
    expect(wrapper.findAll('[data-square] img')).toHaveLength(32)
    expect(wrapper.find('[data-square="e2"] img').exists()).toBe(true)
    expect(wrapper.find('[data-square="e4"] img').exists()).toBe(false)
    await wrapper.findAll('.mode-pill')[0].trigger('click')
    expect(wrapper.text()).toContain('Guided Mastery Path')
    expect(wrapper.find('.lang-toggle').exists()).toBe(true)

    // Toggle to Indonesian
    await wrapper.find('.lang-toggle').trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Jalur Penguasaan Catur')
    expect(wrapper.text()).toContain('Studio Kelas')

    // Switch back to English for clarity
    await wrapper.find('.lang-toggle').trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Guided Mastery Path')

    // Switch to Studio Mode
    const studioTab = wrapper.findAll('.mode-pill')[1]
    await studioTab.trigger('click')
    await nextTick()
    expect(wrapper.findAll('.tile').length).toBe(64)
    expect(wrapper.text()).toContain('Move history')
    expect(wrapper.text()).toContain('5 Pairs')

    // Open 5 Pairs classroom tab & verify 5-pair scoreboard renders
    const classroomTab = wrapper.findAll('.studio-tab').find((b) => b.text().includes('5 Pairs'))
    expect(classroomTab).toBeDefined()
    await classroomTab!.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Set Up Boards!')
    expect(wrapper.text()).toContain('5-Table Pairings')
    expect(wrapper.findAll('.pair-row').length).toBe(5)

    // Open Settings modal and toggle Dark Study mode
    await wrapper.find('[aria-label="Settings"]').trigger('click')
    await nextTick()
    const darkBtn = wrapper.findAll('button').find((b) => b.text().includes('Dark Study'))
    expect(darkBtn).toBeDefined()
    await darkBtn!.trigger('click')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('dark')
    // Restore light theme for subsequent tests
    const lightBtn = wrapper.findAll('button').find((b) => b.text().includes('Warm Paper'))
    await lightBtn!.trigger('click')
    await nextTick()
  })
})

describe('Blind Mode PuzzleSession hides motif spoilers', () => {
  it('hides the puzzle title and motif tag in Blind Mode until revealed', async () => {
    const forkPuzzle = PUZZLES.find((p) => p.id === 't-03')!
    const wrapper = mount(PuzzleSession, {
      props: {
        puzzles: [forkPuzzle],
        blindMode: true,
      },
    })

    // Before solving, "Knight fork" must NOT appear
    expect(wrapper.text()).not.toContain('Knight fork')
    expect(wrapper.text()).toContain('Blind Mode')

    // Click Reveal solution
    const revealBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Reveal solution'))
    expect(revealBtn).toBeDefined()
    await revealBtn!.trigger('click')
    await nextTick()

    // After reveal, title & explanation appear
    expect(wrapper.text()).toContain('Knight fork')
    expect(wrapper.text()).toContain('Why this works')
  })
})

describe('MicroLessonPlayer & TrainingLabs regressions', () => {
  it('accepts valid move and detects trap in Italian Game micro-lesson', async () => {
    const italian = MICRO_LESSONS.find((l) => l.id === 'lesson-italian')!
    const wrapper = mount(MicroLessonPlayer, { props: { lesson: italian } })
    expect(wrapper.text()).toContain('Italian Game')
    expect(wrapper.text()).toContain('Step 1 / 4')

    // Emit e2->e4 move via ChessBoard
    wrapper.findComponent(ChessBoard).vm.$emit('move', { from: 'e2', to: 'e4' })
    await nextTick()
    expect(wrapper.text()).toContain('1.e4 claims central space')
  })

  it('locks board moves before threat reveal in Find the Threat and preserves student blue arrow', async () => {
    const wrapper = mount(TrainingLabs, { props: { kind: 'threat' } })
    const board = wrapper.findComponent(ChessBoard)
    expect(board.props('toolMode')).toBe('arrow')
    expect(board.props('interactive')).toBe(false)

    // Student draws a prediction arrow
    board.vm.$emit('draw-arrow', { from: 'c4', to: 'f7' })
    await nextTick()
    expect(board.props('arrows')).toEqual([{ from: 'c4', to: 'f7', color: '#2464ae' }])
  })

  it('auto-loads sample PGN in Blunder Lab ready to scan', async () => {
    const wrapper = mount(TrainingLabs, { props: { kind: 'blunder' } })
    await nextTick()
    expect(wrapper.text()).toContain('Scan game for mistakes (33)')
  })
})
