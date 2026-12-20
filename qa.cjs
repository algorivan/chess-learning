const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert')
let html=fs.readFileSync('dist/index.html','utf8')
let dom=new JSDOM(html,{url:'https://example.org',runScripts:'outside-only'}),w=dom.window,d=w.document
w.eval(d.querySelector('script').textContent)
let $=s=>d.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,0)),btn=async s=>{let z=[...d.querySelectorAll('button')].find(el=>el.textContent.trim()==s||el.title==s);assert(z,s);z.click();await wait()}
async function test(){
await wait();assert.equal(d.querySelectorAll('.tile').length,64);let board=$('.board');board.setPointerCapture=()=>{};board.getBoundingClientRect=()=>({left:0,top:0,width:800,height:800})
async function tap(s,b=s){for(let [ev,sq] of [['pointerdown',s],['pointerup',b]]){let el=$('[data-square='+sq+']'),i=[...board.children].indexOf(el);el.dispatchEvent(new w.MouseEvent(ev,{bubbles:true,clientX:i%8*100+50,clientY:Math.floor(i/8)*100+50}));await wait()}}
for(const uri of Object.values(require('./pieces.json'))){
 const svg=Buffer.from(uri.split(',')[1],'base64').toString()
 assert(!/#[\da-f]{7,}/i.test(svg))
}
async function train(title){
 await btn('Train')
 const b=[...d.querySelectorAll('.exercise')].find(n=>n.textContent.startsWith(title))
 assert(b,title);b.click();await wait();assert.equal(d.querySelector('.coach h1').textContent,title)
}
await train('Candidate moves');await tap('g8','f6');await tap('f8','c5');assert.equal(d.querySelectorAll('.choice').length,2)
await btn('Nf6');await btn('Back to comparison');await btn('Exit ×')
assert.equal($('.current').textContent,'Bc4')
await train('Calculation');await tap('g8','f6');await tap('d2','d3');await tap('f6','e4')
assert($('.lesson').textContent.includes('3 of 3'));await btn('Reveal line');await btn('Next');await btn('Exit ×')
await train('Guess the move');await tap('e2','e4');await btn('Reveal game move');assert($('.lesson').textContent.includes('Played e4'));await btn('Exit ×')
await train('Play from here');await btn('Start game');await tap('g8','f6');assert($('.lesson').textContent.includes('White to move'));await btn('Exit ×')
await train('Evaluate');await btn('Equal');assert(!$('.metric'));await btn('Exit ×')
await train('Find the threat');await btn('Exit ×')
await train('Blunder Lab');const area=$('textarea');area.value='1. e4 e5 2. Nf3 Nc6';area.dispatchEvent(new w.Event('input'));await wait();await btn('Load game');assert($('.lesson').textContent.includes('Scan 4'));await btn('Exit ×')
console.log('PASS training modes, color syntax and PGN')
assert.equal($('.current').textContent,'Bc4');await btn('Try variation');await tap('g8','f6');assert.equal($('.current').textContent,'Nf6');await btn('Return to main line');assert.equal($('.current').textContent,'Bc4')
await btn('Arrow');await tap('c4');await tap('f7');assert($('.overlay path'));await btn('Mark');await tap('f7');assert($('.overlay circle'));await btn('Clear');await btn('Move');await btn('Reset board');await btn('Start a new game');await tap('e2');await tap('e4');assert.equal($('.current').textContent,'e4');await btn('Previous');await btn('Next');assert.equal($('.current').textContent,'e4')
await btn('Save position');await btn('Save');assert(w.localStorage.ca)
await btn('Editor');await btn('Play');await btn('Flip');assert.equal($('.tile').dataset.square,'h1')
for(let i=0;i<7;i++){await btn('Lessons');d.querySelectorAll('.item')[i].click();await wait();assert.equal(d.querySelectorAll('.tile').length,64);console.log($('h1').textContent)}
await btn('Lessons');d.querySelector('.item').click();await wait();await btn('Next');assert.equal($('.current').textContent,'e4')
await btn('Think');await btn('Next');assert($('h3').textContent.includes('Look'))
await btn('Vision');await btn('White');assert($('.zone'))
await btn('Hide');await btn('Pick');await tap('e4');assert(!$('[data-square=e4] img'));await btn('Reveal all');assert($('[data-square=e4] img'))
await btn('Clock');await btn('Start');await tap('e7','e5');assert($('.clocks .on').textContent.includes('White'));await btn('Pause')
const {Chess}=require('chess.js'),bank=require('./bank.json')
await btn('Puzzles');$('.dialog .item').click();await wait();await btn('Hint');assert($('.tip'));await btn('Reveal');await btn('Step forward');await btn('Retry')
for(let i=0;i<bank.length;i++){
 const p=bank[i],c=new Chess(p.fen);assert.equal($('h1').textContent,p.name)
 for(let j=0;j<p.line.length;j++){
 let m=c.move(p.line[j]);if(j%2)continue
 await tap(m.from,m.to);if(m.promotion){d.querySelectorAll('.dialog img')['qrbn'.indexOf(m.promotion)].click();await wait()}
 }
 assert.equal($('h3').textContent,'Solved!',p.name);await btn('Next puzzle')
}
console.log('PASS',bank.length);w.close()}
test().catch(e=>{console.log(e.stack.slice(0,600));process.exit(1)})
