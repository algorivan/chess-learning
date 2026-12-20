const fs=require('node:fs')
const root='node_modules/stockfish/'
fs.mkdirSync('public',{recursive:true})
for(const ext of ['js','wasm']){
 const file=fs.readdirSync(root+'src').find(s=>s.startsWith('stockfish-17.1-lite-single-')&&s.endsWith('.'+ext))
 fs.copyFileSync(root+'src/'+file,'public/engine.'+ext)
}
fs.copyFileSync(root+'Copying.txt','public/stockfish-license.txt')
