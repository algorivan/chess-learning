# Chess Atelier 2.0

[Open Chess Atelier](https://algorivan.me/chess-learning/)

**Chess Atelier 2.0** is a bilingual (**EN / ID**), touch- and keyboard-accessible chess learning platform and classroom whiteboard powered by local **Stockfish 17.1 Lite (WASM)**.

## What’s New in 2.0

- **Dual Mode (`Learn` & `Studio`)**:
  - **Learn Mode (Guided Mastery Loop)**: *Sense → Plan → Execute → Reflect → Retain* with a 5-Tier interactive curriculum, spoiler-free **Blind Pattern Review** (SM-2 spaced repetition in `localStorage`), 3-tier graduated hints, Stockfish wrong-move refutations, and post-solve motif overlays.
  - **Studio Mode (Classroom Whiteboard)**: Full tactile teaching board with arrows, square marks, threat vision (White/Black control, Attacked, Undefended, White/Black king danger), Hide & Reveal, Position Editor, Chess Clock, Variations, and Saved Positions.
- **Upgraded Engine & Training Labs**:
  - Persistent warm Stockfish UCI worker with proper `uci`/`isready` handshake and safe cancellation.
  - **Blunder Lab (PGN)** with SVG evaluation sparkline, severity badges, fixed mistake-to-mistake stepper, and 1-click **Save to Review Deck**.
  - **Find the Threat** preserves your blue prediction arrow alongside Stockfish's red threat arrow.
  - **Blind Calculation** with fixed promotion color and post-reveal engine refutation check.
- **Bilingual EN / ID**: Instant language switcher in the header with full UI, curriculum, puzzle hints, and explanations in both English and Bahasa Indonesia.

## Development

```bash
npm install
npm run dev        # Start Vite dev server (auto-copies Stockfish assets into public/)
npm run typecheck  # Strict TypeScript + Vue template check
npm test           # Run Vitest unit & regression suite
npm run build      # Production build to dist/
```

Deploy the entire `dist/` directory over HTTPS (serving `engine.wasm` as `application/wasm`).

## Credits

- Board rules: `chess.js` (BSD-2-Clause).
- Chess pieces: Cburnett via `python-chess`, recolored, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Engine: `stockfish.js` 17.1.0 (GPLv3), copied unmodified from the pinned npm package. [Source](https://github.com/nmrugg/stockfish.js).
- Intermediate positions 409–416: Martin Bennedik’s *Intermediate Chess Puzzles* sample.
- Endgame positions: [Turkeyeng on Lichess](https://lichess.org/study/ku2td8E8).
