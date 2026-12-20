import { Chess } from 'chess.js'
let worker:Worker|undefined, pending:(()=>void)|undefined
export function stop(){
 pending?.(); pending=undefined; worker?.terminate(); worker=undefined
}
export function evaluate(fen:string,depth=12,limit=900){
 const game=new Chess(fen)
 if(game.isGameOver())return Promise.resolve({value:game.isCheckmate()?(game.turn()==='w'?-10000:10000):0,line:[],move:null})
 if(pending)stop()
 return new Promise<any>((resolve,reject)=>{
  const w=worker ||= new Worker('./engine.js')
  let info='',timer
  const fail=()=>{clearTimeout(timer);w.terminate();worker=undefined;pending=undefined;reject(Error('Engine unavailable. Please retry.'))}
  pending=()=>{clearTimeout(timer);reject(Error('Cancelled'))}
  timer=setTimeout(fail,30000)
  w.onerror=fail
  w.onmessage=({data})=>{
   if(data.startsWith('info depth')&&data.includes(' score ')&&data.includes(' pv '))info=data
   if(!data.startsWith('bestmove '))return
   clearTimeout(timer);pending=undefined
   try{
    const [,kind,raw]=info.match(/score (cp|mate) (-?\d+)/)!
    const value=(game.turn()==='w'?1:-1)*(kind==='mate'?Math.sign(+raw)*(10000-Math.abs(+raw)):+raw)
    const move=data.split(' ')[1]
    const line=info.split(' pv ')[1].trim().split(/\s+/).slice(0,5).map(u=>game.move(u).san)
    resolve({value,line,move})
   }catch{fail()}
  }
  w.postMessage('position fen '+fen)
  w.postMessage('go depth '+depth+' movetime '+limit)
 })
}
export function score(v:number){
 if(Math.abs(v)>9000)return (v>0?'White':'Black')+' mate'+(Math.abs(v)===10000?'':' in '+(10000-Math.abs(v)))
 return (v>0?'+':'')+(v/100).toFixed(2)
}
