<script setup lang="ts">
import {ref,computed,h,nextTick,watch} from 'vue'
import {Chess} from 'chess.js'
import img from './pieces.json'
import {MousePointer2,MoveUpRight,SquareDashed, Eraser,FlipVertical2, SlidersHorizontal,RotateCcw,ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,Maximize,Minimize,Volume2,VolumeX,GitFork,BookOpen,Bookmark,Grid2x2,X,Eye,EyeOff,Plus,Trash2,PanelRightClose,PanelRightOpen,Undo2,Check,Download} from 'lucide'
const I=({i}:any)=>h('svg',{viewBox:'0 0 24 24',width:21,height:21,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true},i.map(([el,a])=>h(el,a)))
const initial=new Chess().fen()
const lessons=[
['Italian Game','The bishop on c4 targets f7. Only the king protects it. How could Black defend?','e4 e5 Nf3 Nc6 Bc4'],
['Russian Defense','Black attacks e4 in return. What happens if White takes on e5?','e4 e5 Nf3 Nf6'],
['Queen’s Gambit','The c4 pawn challenges d5. If Black takes it, who can control the center?','d4 d5 c4'],
['Knight fork','Which jump attacks both the king and the rook?','','r3k3/8/8/3N4/8/8/8/6K1 w - - 0 1'],
['Pin','The knight on e6 shields its king. Can it move?','','4k3/8/4n3/8/8/8/8/4R1K1 b - - 0 1'],
['Back-rank mate','Three pawns trap the king. Where can the rook give mate?','','6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'],
['Starting position','Which first move opens a path for a bishop and controls the center?','']]
const tools=[[MousePointer2,'Move'],[MoveUpRight,'Arrow'],[SquareDashed,'Mark'],[Eraser,'Erase'],[FlipVertical2,'Flip'],[SlidersHorizontal,'Editor']]
const colors=['#137356','#bc3836','#eda519','#306eae']
const mode=ref(0),color=ref(colors[0]),flip=ref(false),sound=ref(true),wide=ref(false),full=ref(false),legal=ref(true),keep=ref(false),modal=ref(''),hint=ref(''),name=ref(''),sq=ref(''),marks=ref<any[]>([]),drag=ref<any>(null),promo=ref<any>(),board=ref(),table=ref(),backup=ref<any>(),editor=ref(false),draft=ref<any>({}),brush=ref('K'),turn=ref('w'),fen=ref(''),castle=ref(false)
let t,ac
function say(s){hint.value=s;clearTimeout(t);t=setTimeout(()=>hint.value='',2400)}
const squares=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)))
const order=computed(()=>flip.value?[...squares].reverse():squares)
const history=ref<any[]>([]),at=ref(0),topic=ref<any>(lessons[0])
function load(l){resetView();const c=new Chess(l[3]||initial);history.value=[{fen:c.fen()}];for(const s of l[2].split(' ').filter(Boolean)){const m=c.move(s);history.value.push({...m,fen:c.fen()})}at.value=history.value.length-1;topic.value=l;backup.value=null;modal.value='';editor.value=false;clean();mode.value=0;flip.value=false;scroll()}
function clean(){sq.value='';marks.value=[];drag.value=null}
function scroll(){nextTick(()=>table.value?.querySelector('.current')?.scrollIntoView?.({block:'nearest'}))}
const current=computed(()=>history.value[at.value]),game=computed(()=>{let c=new Chess(history.value[0].fen);for(let j=1;j<=at.value;j++)c.move(history.value[j].san);return c})
const pieces=computed(()=>{let out={};for(const p of game.value.board().flat())if(p)out[p.square]=p.color=='w'?p.type.toUpperCase():p.type;return out})
const end=computed(()=>game.value.isCheckmate()?'Checkmate':game.value.isStalemate()?'Stalemate':game.value.isDraw()?'Draw':game.value.isCheck()?'Check':'')
const rows=computed(()=>{let r=[];history.value.slice(1).forEach((m,i)=>{if(m.color=='w'||!r.length)r.push({num:m.before.split(' ')[5]});r.at(-1)[m.color]=i+1});return r})
function go(i){tip.value='';if(question.value&&!revealed.value&&i!==history.value.length-1)return;at.value=Math.min(history.value.length-1,Math.max(i,0));sq.value='';if(!keep.value)marks.value=[];scroll()}
function branch(){pauseClock();if(backup.value){history.value=backup.value.h;at.value=backup.value.a;marks.value=backup.value.m;backup.value=null;sq.value='';scroll()}else{backup.value={h:history.value,a:at.value,m:marks.value};history.value=history.value.slice(0,at.value+1);marks.value=[];say('Variation started')}}
function beep(){if(!sound.value)return;try{ac ||=new AudioContext();let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=330;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.085);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.09)}catch{}}
function move(from,to,promotion?){tick();if(expired.value&&panel.value==="Clock")return say("Reset the clock first.");const c=new Chess(training.value?coach.value.inputFen():current.value.fen);if(!promotion&&c.moves({square:from,verbose:true}).some(m=>m.to===to&&m.promotion)){promo.value={from,to};modal.value='Promotion';return}
try{let m=c.move({from,to,promotion});if(training.value){modal.value='';sq.value='';coach.value.accept(m);beep();return}if(question.value)return tryMove(m,c);history.value=[...history.value.slice(0,at.value+1),{...m,fen:c.fen()}];go(at.value+1);active.value=c.turn();if(game.value.isGameOver())pauseClock();beep();modal.value=''}catch{say('Illegal move');sq.value=''}}
const targets=computed(()=>training.value!=="Calculation"&&sq.value&&mode.value===0&&!editor.value&&legal.value?game.value.moves({square:sq.value,verbose:true}).map(m=>m.to):[])
function choose(i){sq.value='';if(i===4){flip.value=!flip.value;return}if(i===5){leave();mode.value=0;pauseClock();revealAll();vision.value="Off";draft.value={...pieces.value};turn.value=game.value.turn();fen.value=current.value.fen;castle.value=fen.value.split(' ')[2]!='-';editor.value=true;wide.value=false;clean();return}mode.value=i}
function point(s){const i=order.value.indexOf(s);return [i%8+.5,Math.floor(i/8)+.5]}
function annotate(a,b){let list=marks.value,old=list.find(m=>m.a==a&&m.b==b);marks.value=list.filter(m=>m!==old);if(old?.c!==color.value)marks.value.push({a,b,c:color.value});sq.value=''}
function down(e,s){if(e.isPrimary===false||drag.value)return;e.preventDefault();board.value.setPointerCapture(e.pointerId);drag.value={s,x:e.clientX,y:e.clientY,id:e.pointerId,b:s,moved:false}}
function track(e){let d=drag.value;if(!d||d.id!==e.pointerId)return;let r=board.value.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*8,y=(e.clientY-r.top)/r.height*8;d.b=x>=0&&x<8&&y>=0&&y<8?order.value[Math.floor(y)*8+Math.floor(x)]:'';if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7)d.moved=true;d.u=x;d.v=y}
function up(e){track(e);let d=drag.value;if(!d||d.id!==e.pointerId)return;drag.value=null;let {s,b}=d;if(!b)return
if(editor.value){if(s!==b&&draft.value[s]){draft.value[b]=draft.value[s];delete draft.value[s]}else if(brush.value)draft.value[b]=brush.value;else delete draft.value[b];syncFen();return}
if(mask.value==='Pick'){hidden.value=hidden.value.includes(b)?hidden.value.filter(x=>x!==b):[...hidden.value,b];return}
if(mode.value===3){marks.value=marks.value.filter(m=>m.a!==b&&m.b!==b);return}
if(mode.value===2){annotate(b,b);return}
if(mode.value===1){if(b!==s||sq.value)annotate(b!==s?s:sq.value,b);else sq.value=s;return}
const input=training.value?coach.value?.inputFen():current.value.fen
if(!input){say('Use the lesson controls first.');return}
const activeBoard=training.value?new Chess(input):game.value
if(activeBoard.isGameOver())return say(end.value+' • Game over')
let owns=z=>activeBoard.get(z)?.color===activeBoard.turn()
if(s!==b&&owns(s))return move(s,b)
if(owns(b))sq.value=sq.value===b?'':b
else if(sq.value)move(sq.value,b)}
const moving=computed(()=>training.value!=="Calculation"&&mask.value!=="Pick"&&(!drag.value||!blind(drag.value.s))&&!editor.value&&mode.value===0&&drag.value?.moved&&game.value.get(drag.value.s)?.color===game.value.turn())
const arrows=computed(()=>[...marks.value,...(mode.value===1&&drag.value?.b&&drag.value.b!==drag.value.s?[{a:drag.value.s,b:drag.value.b,c:color.value}]:[])].filter(m=>m.a!==m.b).map(m=>{let [x,y]=point(m.a),[u,v]=point(m.b);return {...m,x,y,len:Math.hypot(u-x,v-y),angle:Math.atan2(v-y,u-x)*180/Math.PI}}))
function syncFen(){let p=draft.value,rights='';for(const [r,k,q,a,b] of [['K','e1','K','h1','R'],['Q','e1','K','a1','R'],['k','e8','k','h8','r'],['q','e8','k','a8','r']])if(castle.value&&p[k]===q&&p[a]===b)rights+=r
fen.value=squares.map(s=>p[s]||'1').join('').match(/.{8}/g).map(r=>r.replace(/1+/g,x=>x.length)).join('/')+' '+turn.value+' '+(rights||'-')+' - 0 1'}
function apply(){try{let c=new Chess(fen.value.trim()),a=c.board().flat().filter(Boolean);if(['w','b'].some(col=>a.filter(p=>p.color==col&&p.type==='k').length!==1||a.filter(p=>p.color==col).length>16||a.filter(p=>p.color==col&&p.type==='p').length>8)||c.isAttacked(a.find(p=>p.color!==c.turn()&&p.type==='k').square,c.turn()))throw Error();load(['Custom position','What is under attack? Compare two moves before you choose.','',c.fen()])}catch{say('Check both kings, the turn and the FEN.')}}
let saved=ref<any[]>([])
try{saved.value=JSON.parse(localStorage.ca||'[]')}catch{}
function save(){let items=[[name.value.trim()||topic.value[0],topic.value[1],'',current.value.fen],...saved.value];try{localStorage.ca=JSON.stringify(items);saved.value=items;name.value='';modal.value='';say('Position saved')}catch{say('Storage is unavailable')}}
function remove(i){saved.value.splice(i,1);localStorage.ca=JSON.stringify(saved.value)}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{wide.value=!wide.value;say('Focus mode')}}
document.onfullscreenchange=()=>full.value=!!document.fullscreenElement
window.onkeydown=e=>{if(e.key==='Escape'){modal.value='';sq.value='';return}if(training.value||modal.value||editor.value||running.value)return;if(e.key==='ArrowLeft')go(at.value-1);if(e.key==='ArrowRight')go(at.value+1)}
import bank from './bank.json'
import {Puzzle,Timer,Lightbulb,ScanEye,Play,Pause,StepForward,StepBack} from 'lucide'
const panel=ref('Moves'),pid=ref(-1),group=ref('Foundations'),question=computed(()=>bank[pid.value]),revealed=ref(false),tip=ref(''),routine=ref(0),vision=ref('Off'),mask=ref('None'),hidden=ref<string[]>([]),hideMarks=ref(false),hideMoves=ref(false)
const openingNotes=[
['Start with the center. Which pawn opens the diagonal for the bishop on f1?','White takes space and frees the bishop on f1.','Black shares the center. Which knight can attack e5?','The knight attacks e5 and moves closer to the center.','The knight on c6 protects e5. Where could the bishop aim?',lessons[0][1]],
['Which move controls d5 and frees the bishop?','White occupies the center.','Black mirrors White. Can White attack e5?','White attacks e5. Can Black create a threat too?',lessons[1][1]],
['Which pawn can occupy d4?','White controls e5 and opens the c1 bishop.','Black contests the center. Which pawn can challenge d5?',lessons[2][1]]]
const note=computed(()=>{const i=lessons.findIndex(l=>l[0]===topic.value[0]&&!topic.value[3]);if(i<0||i>2)return topic.value[1];const line=topic.value[2].split(' ');return history.value.slice(1,at.value+1).every((m,j)=>line[j]===m.san)?openingNotes[i][at.value]:'What changed after that move? Check both kings and look for loose pieces.'})
const steps=[['Stop','What changed on the last move?'],['Look','Is your king safe? What is under attack?'],['Think','What are two possible moves? How could your opponent reply?'],['Move','Which move is safe and helps your plan?'],['Review','What did your move leave behind?']]
const blind=(s)=>!editor.value&&(hidden.value.includes(s)||mask.value==='All'||(mask.value==='White'&&game.value.get(s)?.color==='w')||(mask.value==='Black'&&game.value.get(s)?.color==='b'))
function revealAll(){hidden.value=[];mask.value='None';hideMarks.value=hideMoves.value=false}
const threats=computed(()=>{
 const result={};if(editor.value||vision.value==='Off')return result
 const g=game.value
 for(const s of squares){
  const p=g.get(s),col=p?.color,other=col==='w'?'b':'w'
  if(['White','Black'].includes(vision.value)){if(g.isAttacked(s,vision.value==='White'?'w':'b'))result[s]=vision.value==='White'?'blue':'red'}
  else if(vision.value==='King danger'){
   const side=g.turn(),k=Object.keys(pieces.value).find(x=>pieces.value[x]===(side==='w'?'K':'k'))
   if(!k||Math.max(...point(k).map((v,i)=>Math.abs(v-point(s)[i])))>1)continue
   if(k===s?g.isCheck():!g.moves({square:k,verbose:true}).some(m=>m.to===s)&&p?.color!==side)result[s]='red'
  }else if(p&&g.isAttacked(s,other)&&(vision.value==='Attacked'||!g.isAttacked(s,col)))result[s]='red'
 }
 return result
})
function freePlay(){const l=topic.value;resetView();topic.value=[l[0],"Explore another move from this position.","",current.value.fen];clean()}
function resetView(){resetClock();pid.value=-1;panel.value='Moves';routine.value=0;vision.value='Off';tip.value='';revealed.value=false;revealAll();wide.value=false}
function puzzle(i){const id=(i+bank.length)%bank.length,p=bank[id];load([p.name,p.desc,'',p.fen]);pid.value=id;group.value=p.group;flip.value=game.value.turn()==='b';panel.value='Puzzle'}
const done=computed(()=>question.value&&at.value===question.value.line.length)
function puzzleHint(){choose(0);revealAll();if(done.value)return;const c=new Chess(current.value.fen),m=c.move(question.value.line[at.value]);tip.value=m.from;say('Look at '+m.from+'.')}
function solve(show=false){
 const p=question.value;if(!p)return
 const c=new Chess(p.fen);const seq:any[]=[{fen:c.fen()}]
 for(const s of p.line){const m=c.move(s);seq.push({...m,fen:c.fen()})}
 history.value=seq;revealed.value=show;revealAll();choose(0);tip.value='';clean();go(show?0:p.line.length)
}
function tryMove(m,c){
 modal.value='';sq.value='';tip.value=''
 if(revealed.value||done.value){say('Choose Retry to play again.');return}
 if(m.san!==question.value.line[at.value]&&!(m.san.endsWith('#')&&question.value.line[at.value].endsWith('#'))){say('Try another move for this line.');return}
 const seq=[...history.value,{...m,fen:c.fen()}]
 if(seq.length<=question.value.line.length){const r=c.move(question.value.line[seq.length-1]);seq.push({...r,fen:c.fen()})}
 history.value=seq;go(seq.length-1);beep();if(done.value)say('Solved!')
}
const minutes=ref(5),times=ref({w:300000,b:300000}),running=ref(false),expired=ref(''),active=ref('w')
let stamp=0
function tick(){if(!running.value)return;let now=performance.now(),s=active.value;times.value[s]=Math.max(0,times.value[s]-(now-stamp));stamp=now;if(times.value[s]===0){running.value=false;expired.value=s;say((s==='w'?'White':'Black')+' ran out of time');beep()}}
function pauseClock(){tick();running.value=false}
function startClock(){if(running.value)return pauseClock();if(expired.value||game.value.isGameOver())return;stamp=performance.now();active.value=game.value.turn();running.value=true}
function resetClock(){pauseClock();expired.value='';times.value={w:minutes.value*60000,b:minutes.value*60000}}
function time(ms){let s=Math.ceil(ms/1000);return [Math.floor(s/60),s%60].map(a=>String(a).padStart(2,'0')).join(':')}
setInterval(tick,100)
function changePanel(p){tip.value='';panel.value=p;if(p!=='Vision')vision.value='Off';if(p!=='Clock')pauseClock();if(p!=='Hide'&&mask.value==='Pick')mask.value='None';if(p==='Hide')sq.value=''}
watch(modal,v=>{if(v&&v!=='Promotion')pauseClock()})

const oldTitles=['Pembukaan Italia','Pertahanan Rusia','Gambit Menteri','Garpu kuda','Ikatan','Mat baris belakang','Posisi awal']
saved.value=saved.value.map(l=>[lessons[oldTitles.indexOf(l[0])]?.[0]||(l[0]==='Posisi khusus'?'Custom position':l[0]),'Explore this saved position. What is under attack?','',l[3]])
import Training from './Training.vue'
import {GraduationCap,Target,Brain,ChartNoAxesColumn,Search,Route,Swords,Goal} from 'lucide'
const exercises=[
 ['Candidate moves','Compare up to three moves',Route],
 ['Find the threat','Predict and defend',Target],
 ['Evaluate','Choose the stronger side',ChartNoAxesColumn],
 ['Play from here','Partner or Stockfish',Swords],
 ['Guess the move','Predict the next move in a game',Goal],
 ['Blunder Lab','Review a game or import PGN',Search],
 ['Calculation','Visualize a line before replaying it',Brain]]
const coach=ref<any>(),training=ref(''),session=ref<any>()
function leave(){
 if(!training.value)return
 const x=session.value
 training.value='';history.value=x.h;at.value=x.a;flip.value=x.f;mode.value=0;clean();marks.value=x.m;panel.value=x.panel;wide.value=false;scroll()
}
function previewPosition(fen){
 history.value=[{fen}];at.value=0;clean()
}
function train(name){
 leave();pauseClock()
 const record=history.value.slice(1)
 session.value={h:history.value,a:at.value,m:marks.value,f:flip.value,root:current.value.fen,record,panel:panel.value}
 modal.value='';training.value=name;editor.value=false;wide.value=false;mode.value=0;vision.value='Off';revealAll();tip.value='';previewPosition(session.value.root)
}
function navTo(i,label){
 if(i===2){modal.value='Train';return}
 leave()
 if(i)modal.value=label
 else if(question.value)load(lessons[6]);else editor.value=false
}
load(lessons[0])
</script>
<template>
<header><div class="brand"><img :src="img.N">Chess Atelier</div>
<nav><button v-for="([icon,label],i) in [[Grid2x2,'Board'],[BookOpen,'Lessons'],[GraduationCap,'Train'],[Puzzle,'Puzzles'],[Bookmark,'Saved']]" :class="{active:i===(training?2:question?3:0)&&!editor}" @click="navTo(i,label)"><I :i="icon"/>{{label}}</button></nav>
<div class="icons"><button title="Sound" @click="sound=!sound"><I :i="sound?Volume2:VolumeX"/></button><button title="Toggle panel" v-if="!editor&&!training" @click="wide=!wide"><I :i="wide?PanelRightOpen:PanelRightClose"/></button><button title="Full screen" @click="fullscreen"><I :i="full?Minimize:Maximize"/></button></div></header>
<main :class="{wide}">
<aside><button v-for="([icon,label],i) in tools" :disabled="editor&&i<4" :class="{chosen:editor?i===5:mode===i}" @click="choose(i)"><I :i="icon"/>{{label}}</button>
<div class="dots" v-if="!editor"><button v-for="(c,i) in colors" :title="['Green','Red','Yellow','Blue'][i]" :style="{background:c}" :class="{sel:color===c}" @click="color=c;if(![1,2].includes(mode))choose(1)"/></div></aside>
<section class="frame">
<div class="board" ref="board" @pointermove="track" @pointerup="up" @pointercancel="drag=null" @contextmenu.prevent>
<div v-for="(s,i) in order" :key="s" :data-square="s" @pointerdown="down($event,s)" :class="['tile',{dark:(i+Math.floor(i/8))%2,last:!editor&&[current.from,current.to].includes(s),pick:sq===s,danger:!editor&&game.isCheck()&&game.get(s)?.type==='k'&&game.get(s)?.color===game.turn()}]">
<small v-if="i%8===0">{{s[1]}}</small><small v-if="i>=56" class="file">{{s[0]}}</small>
<img draggable="false" v-if="!blind(s)&&(editor?draft:pieces)[s]&&!(moving&&s===drag.s)" :src="img[(editor?draft:pieces)[s]]"/>
<div v-if="threats[s]" :class="['zone',threats[s]]"></div><div v-if="s===tip" class="tip"></div><div v-if="targets.includes(s)" :class="pieces[s]?'ring':'dot'"/>
</div>
<svg v-show="!hideMarks" class="overlay" viewBox="0 0 8 8">
<template v-for="m in marks"><circle v-if="m.a===m.b" :cx="point(m.a)[0]" :cy="point(m.a)[1]" r=".436" :stroke="m.c" stroke-width=".079" :fill="m.c" fill-opacity=".19"/></template>
<g v-for="m in arrows" :transform="'translate('+m.x+' '+m.y+') rotate('+m.angle+')'" opacity=".85" :fill="m.c"><path :d="'M0 -.073 H'+(m.len-.41)+' V-.23 L'+m.len+' 0 L'+(m.len-.41)+' .23 V.073 H0Z'"/></g>
</svg>
<img class="floating" v-if="moving" :src="img[pieces[drag.s]]" :style="{left:drag.u*12.5+'%',top:drag.v*12.5+'%'}">
</div>
<div class="bubble" v-if="!editor&&(mode!==0||!training&&marks.length&&!hideMarks)"><button v-if="mode!==0" @click="choose(0)"><I :i="Check"/>Done</button><button @click="keep=!keep" :class="{lit:keep}">Keep marks</button><button @click="clean">Clear</button></div>
</section>
<section class="panel" v-if="!wide">
<Training v-if="training" ref="coach" :kind="training" :root="session.root" :record="session.record" :title="topic[0]" @menu="modal='Train'" @view="previewPosition" @exit="leave" @arrows="v=>marks=v" @orient="v=>flip=v" @say="say"/>
<template v-else-if="!editor">
<div class="lead"><div class="status"><b :class="{black:game.turn()==='b'}"></b>{{end&&game.isGameOver()?end:(game.turn()==='w'?'White':'Black')+' to move'+(end?' • '+end:'')}}<button title="Save position" @click="modal='Save position'"><I :i="Bookmark"/></button></div>
<h1>{{backup?'Variation':topic[0]}}</h1>
<p>{{backup?'Try another line. Your main position is saved.':note}}</p></div><div class="tabs"><button v-for="k in [question?'Puzzle':'Moves','Think','Vision','Hide',...(question?[]:['Clock'])]" @click="changePanel(k)" :class="{on:panel===k}">{{k}}</button></div>
<div class="teaching" v-if="panel!=='Moves'">
<template v-if="panel==='Puzzle'&&question">
<div class="row"><h3>{{done&&!revealed?'Solved!':revealed?'Solution':question.group}}</h3><span>{{pid+1}} / {{bank.length}}</span></div>
<div class="line" v-if="(revealed||at)&&!hideMoves"><button v-for="(m,j) in history.slice(1)" :disabled="!revealed" :class="{on:j+1===at}" @click="go(j+1)">{{m.color==='w'?m.before.split(' ')[5]+'. ':j===0?m.before.split(' ')[5]+'... ':''}}{{m.san}}</button></div>
<div v-if="revealed" class="row"><button class="secondary" :disabled="!at" @click="go(at-1)">Back</button><button class="primary" :disabled="done" @click="go(at+1)">Step forward</button></div>
<div v-else-if="!done" class="row"><button class="secondary" @click="puzzleHint"><I :i="Lightbulb"/>Hint</button><button class="primary" @click="solve(true)">Reveal</button></div>
<p v-else>What made that move work?</p>
<button class="secondary" @click="puzzle(pid)">Retry</button><a v-if="question.url" :href="question.url" target="_blank" rel="noopener noreferrer">Original study</a>
</template>
<template v-if="panel==='Think'"><h3>{{routine+1}}. {{steps[routine][0]}}</h3><p>{{steps[routine][1]}}</p><div class="row"><button class="secondary" :disabled="!routine" @click="routine--">Back</button><button class="primary" @click="routine=(routine+1)%5">{{routine===4?'Restart':'Next'}}</button></div></template>
<template v-if="panel==='Vision'"><h3>Threat vision</h3><div class="options"><button v-for="v in ['White','Black','Attacked','Undefended','King danger','Off']" :class="{on:vision===v}" @click="vision=v">{{v}}</button></div><p>{{vision==='Off'?'Choose a view.':vision==='Undefended'?'Attacked pieces with no friendly guard.':vision==='King danger'?'Unsafe squares around the moving king.':vision==='Attacked'?'Pieces under attack on both sides.':vision+' controls these squares.'}}</p></template>
<template v-if="panel==='Hide'"><h3>Hide &amp; reveal</h3><div class="options"><button v-for="m in ['White','Black','All','Pick','None']" @click="mask=m;sq=''" :class="{on:mask===m}">{{m}}</button></div><p v-if="mask==='Pick'">Tap pieces to hide or reveal them.</p><label><input type="checkbox" v-model="hideMarks"> Hide arrows and marks</label><label><input type="checkbox" v-model="hideMoves"> Hide notation</label><button class="primary" @click="revealAll">Reveal all</button></template>
<template v-if="panel==='Clock'"><div class="row"><h3>Chess clock</h3><select aria-label="Time per side" v-model="minutes" @change="resetClock"><option v-for="m in [1,3,5,10,15]" :value="m">{{m}} min</option></select></div><div class="clocks"><div v-for="s in ['w','b']" :class="{on:game.turn()===s}">{{s==='w'?'White':'Black'}}<strong>{{time(times[s])}}</strong></div></div><p>{{expired?'Time is up.':'The clock switches after each move.'}}</p><div class="row"><button class="primary" @click="startClock" :disabled="!!expired||game.isGameOver()">{{running?'Pause':'Start'}}</button><button class="secondary" @click="resetClock">Reset</button></div></template>
</div>

<div class="history" v-if="panel==='Moves'"><div class="row"><h3>Move history</h3><button :title="legal?'Hide legal moves':'Show legal moves'" @click="legal=!legal;say(legal?'Move hints on':'Move hints off')"><I :i="legal?Eye:EyeOff"/></button></div>
<div v-if="hideMoves" class="empty" style="flex:1"><button @click="hideMoves=false">Reveal notation</button></div><div v-show="!hideMoves" class="grid headings"><span>#</span><span>White</span><span>Black</span></div>
<div v-show="!hideMoves" class="scroll" ref="table">
<div class="grid entry" v-for="r in rows"><span>{{r.num}}.</span><button v-for="side in ['w','b']" :disabled="!r[side]" @click="go(r[side])" :class="{current:at===r[side]}">{{history[r[side]]?.san||'·'}}</button></div>
<div v-if="!rows.length" class="empty">No moves yet</div></div>
<div class="transport"><button v-for="(ic,i) in [ChevronsLeft,ChevronLeft,ChevronRight,ChevronsRight]" :title="['First','Previous','Next','Last'][i]" @click="go([0,at-1,at+1,history.length-1][i])" :disabled="i<2?!at:at===history.length-1"><I :i="ic"/></button></div></div>
<div class="actions" v-if="question"><button class="secondary" title="Previous puzzle" @click="puzzle(pid-1)"><I :i="ChevronLeft"/></button><button class="primary" @click="puzzle(pid+1)">Next puzzle <I :i="ChevronRight"/></button><button class="secondary" title="Free play" @click="freePlay">Play</button></div><div class="actions" v-else><button class="primary" @click="branch"><I :i="backup?Undo2:GitFork"/>{{backup?'Return to main line':'Try variation'}}</button><button class="secondary" title="Reset board" @click="modal='Reset'"><I :i="RotateCcw"/></button></div>
</template>
<div class="edit" v-else><h1>Position editor</h1><p>Pick a piece and tap a square. Drag to move.</p>
<div class="palette"><button v-for="p in 'KQRBNPkqrbnp'" :class="{selected:brush===p}" @click="brush=p"><img :src="img[p]"></button></div>
<div class="row"><button class="secondary" :class="{selected:!brush}" @click="brush=''">Erase</button><button class="secondary" @click="draft={};castle=false;syncFen()">Clear board</button></div>
<div class="row">Turn <select v-model="turn" @change="syncFen"><option value="w">White</option><option value="b">Black</option></select></div>
<label><input type="checkbox" v-model="castle" @change="syncFen"> Allow castling</label>
<label>FEN<textarea v-model="fen" rows="3" spellcheck="false"/></label>
<div class="row"><button class="secondary" @click="editor=false">Cancel</button><button class="primary" @click="apply">Play</button></div></div>
</section></main>
<div v-if="modal" class="shade" @click.self="modal=''"><section class="dialog" role="dialog"><div class="row"><h1>{{modal}}</h1><button title="Close" @click="modal=''"><I :i="X"/></button></div>
<template v-if="modal==='Train'">
<button class="item exercise" v-for="[label,desc,icon] in exercises" @click="train(label)"><I :i="icon"/><span>{{label}}<small>{{desc}}</small></span><I :i="ChevronRight"/></button>
<small>Stockfish 17.1 Lite · <a href="./stockfish-license.txt" target="_blank">GPLv3</a> · <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Source</a></small>
</template>
<template v-if="modal==='Puzzles'">
<div class="options"><button v-for="g in ['Foundations','Tactics','Mastery','Intermediate','Endgame']" :class="{on:g===group}" @click="group=g">{{g}}</button></div>
<template v-for="(p,i) in bank"><button class="item" v-if="p.group===group" @click="puzzle(i)"><span>{{String(i+1).padStart(2,'0')}}</span>{{p.name}}<I :i="ChevronRight"/></button></template>
<small v-if="group==='Endgame'">Mate in one · Turkeyeng, Lichess endgame study</small><small v-if="group==='Intermediate'">Martin Bennedik · Intermediate Chess Puzzles · 409–416</small>
</template>
<template v-if="modal==='Lessons'"><button class="item" v-for="(l,i) in lessons" @click="load(l);if(i<3)go(0)"><img :src="img['BNQNRKP'[i]]">{{l[0]}}<I :i="ChevronRight"/></button><small>Piece artwork by Cburnett · CC BY-SA 3.0</small></template>
<template v-if="modal==='Saved'"><p v-if="!saved.length">No positions saved on this device.</p><div class="row" v-for="(l,i) in saved"><button class="item" @click="load(l)">{{l[0]}}</button><button title="Delete position" @click="remove(i)"><I :i="Trash2"/></button></div><button class="primary" @click="modal='Save position'"><I :i="Plus"/>Save this position</button></template>
<form v-if="modal==='Save position'" @submit.prevent="save"><input v-model="name" :placeholder="topic[0]" maxlength="36"><button class="primary">Save</button></form>
<div v-if="modal==='Promotion'" class="row"><button v-for="s in 'qrbn'" @click="move(promo.from,promo.to,s)"><img width="56" :src="img[game.turn()==='w'?s.toUpperCase():s]"></button></div>
<template v-if="modal==='Reset'"><p>This will clear the current move history.</p><button class="item" @click="load(topic)">Restart lesson</button><button class="item" @click="load(lessons[6])">Start a new game</button></template>
</section></div>
<div class="toast" v-if="hint">{{hint}}</div>
</template>