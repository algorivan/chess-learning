# Chess Atelier

[Open the public teaching board](https://chess-atelier-kelas.ervanadia-stay.chatgpt.site)

Chess Atelier 1.2 is a touch-first Vue teaching board. Tap a piece and its destination or drag it. Select Train to practice at the current position. Exit restores the class board. The teacher chooses when to reveal analysis.

- Compare three candidates, predict a threat, or judge the position before revealing Stockfish.
- Play both sides or against Stockfish. Enter a hidden line in Calculation and replay it.
- Guess the move and Blunder Lab use the current line or one imported PGN game. Files are read locally. Saved positions use local browser storage.
- Quick scans flag estimated evaluation drops of 1.2 pawns or more. Positive scores favor White. Short searches and hypothetical passes are teaching aids, not proofs.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Use `npm run build` and `npm test` for the production build and classroom checks. Deploy the entire dist directory over HTTPS. Serve engine.wasm as application/wasm and allow same-origin workers. Opening index.html directly from disk does not support engine analysis.

## Credits

- Board rules: chess.js (BSD-2-Clause).
- Chess pieces: Cburnett via python-chess, recolored, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Adapted SVG artwork in pieces.json remains under this license.
- Stockfish.js 17.1.0 by the Stockfish team and Chess.com, GPLv3. The build copies the unmodified single-threaded Lite JS, WASM and license from the pinned npm package. [Engine source and build instructions](https://github.com/nmrugg/stockfish.js) and [release package](https://www.npmjs.com/package/stockfish/v/17.1.0).
- Intermediate positions 409–416 from Martin Bennedik’s Intermediate Chess Puzzles sample. Endgame positions from [Turkeyeng on Lichess](https://lichess.org/study/ku2td8E8).
