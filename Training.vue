<script setup lang="ts">
import {ref,computed,onBeforeUnmount} from 'vue'
import {Chess} from 'chess.js'
import {evaluate,score,stop} from './engine'
const props=defineProps<{kind:string,root:string,record:any[],title:string}>()
const emit=defineEmits(['view','exit','arrows','orient','menu','say'])
const side=(f:string)=>new Chess(f).turn()==='w'?'White':'Black'
const base=ref(props.root),position=ref(props.root),kind=props.kind
const busy=ref(false),error=ref(''),out=ref<any>(),pick=ref(''),hint=ref(''),shown=ref(false)
const selection=ref<any[]>([]),line=ref<string[]>([]),cursor=ref(0),goal=ref(3)
const records=ref(props.record),index=ref(0),pgn=ref(''),review=ref<any[]>([]),progress=ref(0),scanned=ref(false)
const playing=ref(false),human=ref('both'),depth=ref(6)
const shade=['#177758','#b33739','#2464ae']
const turn=computed(()=>side(position.value))
const board=computed(()=>{const c=new Chess(base.value);if(kind==='Play from here')for(const m of line.value)c.move(m);return c})
const waiting=computed(()=>kind==='Calculation'&&!shown.value?side(calcFen()):turn.value)
const result=computed(()=>board.value.isCheckmate()?(board.value.turn()==='b'?'White wins':'Black wins'):board.value.isDraw()?'Draw':'')
const steps=['Observe','Threat','Evaluate','Candidates','Calculate','Verify','Commit']
const prompts=['What changed?','What does your opponent want?','Who has the better position?','Which moves would you consider?','How could they reply?','What might you have missed?','Which move will you play?']
const step=ref(0)
let id=0
function cancel(){id++;busy.value=false;stop()}
onBeforeUnmount(cancel)
function view(f){position.value=f;emit('view',f)}
function reset(f=base.value){
 cancel();base.value=f;view(f);error.value='';out.value=null;shown.value=false;pick.value='';hint.value='';selection.value=[];line.value=[];cursor.value=0;playing.value=false
}
async function run(fn){
 if(busy.value)return
 const token=++id;busy.value=true;error.value=''
 try{await fn()}catch(e){if(token===id)error.value='Could not analyze this position. Please retry.'}finally{if(token===id)busy.value=false}
}
const metrics=computed(()=>{
 const c=new Chess(base.value),pieces=c.board().flat().filter(Boolean)
 return ['w','b'].map(color=>{
  const own=pieces.filter(p=>p.color===color)
  const pawns=own.filter(p=>p.type==='p')
  return [own.reduce((v,p)=>v+({p:1,n:3,b:3,r:5,q:9,k:0}[p.type]),0),
  ['d4','d5','e4','e5'].filter(s=>c.isAttacked(s,color)).length,
  pawns.length-new Set(pawns.map(p=>p.square[0])).size,
  own.filter(p=>p.type!=='k'&&c.isAttacked(p.square,color==='w'?'b':'w')&&!c.isAttacked(p.square,color)).length]
 })
})
function assess(){run(async()=>{out.value=await evaluate(base.value);shown.value=true})}
function drawChoices(){emit('arrows',selection.value.map((m,i)=>({a:m.from,b:m.to,c:shade[i]})))}
function remove(i){selection.value.splice(i,1);shown.value=false;drawChoices()}
function compare(){view(base.value);drawChoices();run(async()=>{
 for(const m of selection.value)m.analysis=await evaluate(m.after)
 shown.value=true
})}
function preview(m){view(m.after);hint.value=m.san}
function back(){view(base.value);hint.value='';drawChoices()}
const threatFen=computed(()=>{const c=new Chess(base.value);if(c.isCheck()||c.isGameOver())return null
 const f=base.value.split(' ');f[1]=f[1]==='w'?'b':'w';f[3]='-';return f.join(' ')})
function threat(){run(async()=>{
 const c=new Chess(base.value)
 if(!threatFen.value){hint.value=c.isGameOver()?'Game over. Choose a new position.':'Your king is in check. Find a legal escape.';shown.value=true;return}
 const x=await evaluate(threatFen.value)
 if(!x.move){hint.value='No legal reply in this hypothetical position.';shown.value=true;return}
 const m=new Chess(threatFen.value).move(x.move)
 hint.value='If you could pass, '+side(threatFen.value)+' could play '+m.san+'. Find a response.'
 emit('arrows',[{a:m.from,b:m.to,c:shade[1]}]);shown.value=true
})}
function defend(m){preview(m);run(async()=>{out.value=await evaluate(m.after);hint.value=m.san+' · '+(out.value.line[0]?'Possible reply '+out.value.line[0]:'Game over')})}
function replay(n){cursor.value=n;const c=new Chess(base.value);for(const m of line.value.slice(0,n))c.move(m);view(c.fen())}
function calcFen(){const c=new Chess(base.value);for(const m of line.value)c.move(m);return c.fen()}
function readGame(){
 try{
  const c=new Chess();c.loadPgn(pgn.value.trim())
  const ms=c.history({verbose:true});if(!ms.length)throw Error()
  records.value=ms;review.value=[];scanned.value=false;locate(0);pgn.value=''
 }catch{error.value='Paste one complete game in PGN notation.'}
}
async function upload(e){const f=e.target.files?.[0];if(!f)return;pgn.value=await f.text();readGame();e.target.value=''}
function locate(n){index.value=n;reset(records.value[n].before);emit('orient',new Chess(base.value).turn()==='b')}
function scan(){
 locate(0);
 const positions=[records.value[0].before,...records.value.map(m=>m.after)]
 review.value=[];scanned.value=false;progress.value=0
 run(async()=>{
  let prev=await evaluate(positions[0],9,200)
  for(let i=1;i<positions.length;i++){
   const next=await evaluate(positions[i],9,200),m=records.value[i-1]
   const gap=(prev.value-next.value)*(m.color==='w'?1:-1)
   if(gap>=120&&prev.line[0]&&prev.line[0]!==m.san)review.value.push({i:i-1,gap,best:prev.line[0],before:prev.value,after:next.value})
   prev=next;progress.value=i
  }
  review.value.sort((a,b)=>b.gap-a.gap);scanned.value=true
 })
}
const mistake=computed(()=>review.value.find(x=>x.i===index.value))
function revealGame(){shown.value=true;view(records.value[index.value].after)}
function computer(){
 if(!playing.value||human.value==='both'||human.value===turn.value||result.value)return
 run(async()=>{const r=await evaluate(position.value,depth.value,1100);if(r.move){const m=new Chess(position.value).move(r.move);line.value.push(m.san);view(m.after)}})
}
function start(){playing.value=true;if(human.value!=='both')emit('orient',human.value==='Black');computer()}
function accept(m){
 if(busy.value)return
 switch(kind){
 case 'Candidate moves':
  if(hint.value)return back()
  if(selection.value.some(x=>x.san===m.san))return
  if(selection.value.length===3)return emit('say','Remove a move before adding another.')
  selection.value.push(m);shown.value=false;drawChoices();break
 case 'Find the threat':
  if(out.value)return
  defend(m);break
 case 'Calculation':
  if(shown.value||line.value.length>=goal.value)return
  line.value.push(m.san);break
 case 'Guess the move':case 'Blunder Lab':
  if(!shown.value&&records.value.length){pick.value=m.san;hint.value=m.san===records.value[index.value].san?'Matches the game.':'A different idea.'}
  break
 case 'Play from here':
  if(!playing.value||result.value||human.value!=='both'&&turn.value!==human.value)return
  line.value.push(m.san);view(m.after);computer();break
 default: emit('say','Choose an evaluation first.')
 }
}
function inputFen(){
 if(busy.value||kind==='Blunder Lab'&&(!scanned.value||!mistake.value)||kind==='Evaluate'||kind==='Play from here'&&!playing.value||kind==='Calculation'&&(shown.value||line.value.length>=goal.value)||kind==='Candidate moves'&&hint.value||kind==='Find the threat'&&out.value||['Guess the move','Blunder Lab'].includes(kind)&&(!records.value.length||shown.value))return ''
 return kind==='Calculation'?calcFen():position.value
}
defineExpose({accept,inputFen})
if(['Guess the move','Blunder Lab'].includes(kind)&&records.value.length)locate(0)
</script>
<template>
<div class="coach">
<div class="row"><button @click="emit('menu')">‹ Train</button><button @click="emit('exit')">Exit ×</button></div>
<div class="train-turn"><span :class="{darkSide:waiting==='Black'}"></span>{{result&&kind==='Play from here'?result:waiting+' to move'}}</div>
<h1>{{kind}}</h1>
<div class="lesson">
<template v-if="kind==='Candidate moves'">
<p>{{hint?'Inspect the position after '+hint+'.':'Play up to three ideas on the same board.'}}</p>
<button v-if="hint" class="secondary" @click="back">Back to comparison</button>
<div class="row choice" v-for="(m,i) in selection"><button :disabled="busy" @click="preview(m)" :style="{color:shade[i]}">{{m.san}}</button><span v-if="shown">{{score(m.analysis.value)}} · {{m.analysis.line[0]||'End'}}</span><button title="Remove move" :disabled="busy" @click="remove(i)">×</button></div>
<button class="primary" :disabled="!selection.length||busy" @click="hint='';compare()">Reveal scores</button>
<small v-if="shown">White is positive. Tap a move to preview it.</small>
</template>
<template v-if="kind==='Evaluate'">
<p>Who stands better?</p>
<div class="options"><button v-for="v in ['White','Equal','Black']" :class="{on:pick===v}" @click="pick=v">{{v}}</button></div>
<button class="primary" :disabled="!pick||busy" @click="assess">Reveal evaluation</button>
<template v-if="shown"><h3>{{score(out.value)}} · {{Math.abs(out.value)<45?'Close':out.value>0?'White':'Black'}}</h3>
<div class="metric" v-for="(v,i) in ['Material','Central squares','Extra doubled pawns','Loose targets']"><span>{{v}}</span><b>{{metrics[0][i]}}</b><b>{{metrics[1][i]}}</b></div><small>White first · Black second</small>
<p>{{out.line.join(' ')}}</p></template>
</template>
<template v-if="kind==='Find the threat'">
<p>{{hint||'Mark the danger with an arrow. What would your opponent play next?'}}</p>
<button class="primary" v-if="!shown&&!out" :disabled="busy" @click="threat">Reveal the idea</button>
<p v-if="shown&&!out">Use Move to try a defense.</p>
<button v-if="out" class="secondary" @click="reset()">Try again</button>
</template>
<template v-if="kind==='Calculation'">
<p>Tap from and to squares for both sides. The board stays still.</p>
<div class="options"><button v-for="n in [1,2,3,5,7]" :class="{on:goal===n}" @click="reset();goal=n">{{n}}</button></div>
<b>{{line.length}} of {{goal}} half-moves</b>
<template v-if="!shown"><button class="secondary" :disabled="!line.length" @click="line.pop()">Undo</button><button class="primary" :disabled="!line.length" @click="shown=true;replay(1)">Reveal line</button></template>
<template v-else><div class="line"><button v-for="(s,j) in line" @click="replay(j+1)" :class="{on:cursor===j+1}">{{s}}</button></div><div class="row"><button class="secondary" @click="replay(cursor-1)" :disabled="!cursor">Back</button><button class="primary" @click="replay(cursor+1)" :disabled="cursor===line.length">Next</button></div><button @click="reset()">Start over</button></template>
</template>
<template v-if="kind==='Play from here'">
<template v-if="!playing"><p>Choose your side or play together.</p><div class="options"><button v-for="v in ['both','White','Black']" :class="{on:human===v}" @click="human=v">{{v==='both'?'Two players':v}}</button></div>
<select v-if="human!=='both'" v-model="depth"><option v-for="n in [2,6,12]" :value="n">Stockfish · depth {{n}}</option></select><button class="primary" @click="start">Start game</button></template>
<template v-else><h3>{{result||turn+' to move'}}</h3><p>{{line.slice(-12).join(' ')}}</p><button class="secondary" @click="reset()">Retry position</button><button v-if="human!=='both'&&!result" :disabled="busy" @click="human=human==='White'?'Black':'White';start()">Switch sides</button></template>
</template>
<template v-if="['Guess the move','Blunder Lab'].includes(kind)">
<details :open="!records.length"><summary>Import PGN</summary><input type="file" accept=".pgn,.txt" @change="upload"><textarea rows="3" v-model="pgn" placeholder="1. e4 e5 2. Nf3 Nc6"></textarea><button class="secondary" @click="readGame">Load game</button></details>
<template v-if="records.length">
<template v-if="kind==='Blunder Lab'">
<button class="primary" :disabled="busy" @click="scan">Scan {{records.length}} half-moves</button>
<div v-if="busy">{{progress}} / {{records.length}} <button @click="cancel">Stop</button></div>
<small v-if="scanned">{{review.length}} possible turning points · quick estimates</small>
<div v-if="scanned" class="options"><button v-for="r in review" @click="locate(r.i)" :class="{on:index===r.i}">Ply {{r.i+1}}</button></div>
</template>
<template v-if="kind==='Guess the move'||scanned&&mistake">
<div class="row"><button :disabled="!index" @click="locate(index-1)">‹ Prev</button><b>{{index+1}} / {{records.length}}</b><button :disabled="index===records.length-1" @click="locate(index+1)">Next ›</button></div>
<p v-if="!shown">{{side(base)}} to move. {{pick?'Your idea: '+pick:'Play your idea on the board.'}}</p>
<button v-if="!shown" class="primary" @click="revealGame">Reveal game move</button>
<template v-else><h3>Played {{records[index].san}}</h3><p v-if="pick">{{pick}} · {{hint}}</p><p v-if="mistake">Try {{mistake.best}}. Evaluation changed from {{score(mistake.before)}} to {{score(mistake.after)}}.</p>
<button class="secondary" v-else-if="!out" @click="assess">Compare with engine</button><p v-if="out">Engine line · {{out.line.join(' ')}}</p><button @click="locate(index)">Try again</button></template>
</template></template>
</template>
<div v-if="busy" role="status">Analyzing…</div><p v-if="error">{{error}}</p>
</div>
<details class="guide"><summary>Thinking routine</summary><strong>{{step+1}} · {{steps[step]}}</strong><p>{{prompts[step]}}</p><button @click="step=(step+1)%7">{{step===6?'Restart':'Next step'}} ›</button></details>
</div>
</template>
