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

// Copy any ElevenLabs-generated sound assets from src/assets/sounds into public/sounds
const soundsSrc = path.join(__dirname, 'src', 'assets', 'sounds')
const soundsDest = path.join(publicDir, 'sounds')
if (fs.existsSync(soundsSrc)) {
  fs.mkdirSync(soundsDest, { recursive: true })
  for (const file of fs.readdirSync(soundsSrc)) {
    if (/\.(mp3|ogg|wav)$/i.test(file)) {
      fs.copyFileSync(path.join(soundsSrc, file), path.join(soundsDest, file))
    }
  }
}

// Copy PWA manifest & offline service worker into public/
for (const pwaFile of ['manifest.webmanifest', 'sw.js']) {
  const srcFile = path.join(__dirname, 'src', 'assets', pwaFile)
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(publicDir, pwaFile))
  }
}
