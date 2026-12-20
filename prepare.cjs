const fs = require('node:fs')
const path = require('node:path')

const stockfishRoot = path.join(__dirname, 'node_modules', 'stockfish')
const stockfishSrc = path.join(stockfishRoot, 'src')
const publicDir = path.join(__dirname, 'public')

fs.mkdirSync(publicDir, { recursive: true })

for (const ext of ['js', 'wasm']) {
  const match = fs
    .readdirSync(stockfishSrc)
    .find((name) => name.startsWith('stockfish-17.1-lite-single-') && name.endsWith('.' + ext))
  if (!match) {
    throw new Error(`Missing stockfish lite-single .${ext} asset in ${stockfishSrc}`)
  }
  fs.copyFileSync(path.join(stockfishSrc, match), path.join(publicDir, `engine.${ext}`))
}

const licenseSrc = path.join(stockfishRoot, 'Copying.txt')
if (fs.existsSync(licenseSrc)) {
  fs.copyFileSync(licenseSrc, path.join(publicDir, 'stockfish-license.txt'))
}
