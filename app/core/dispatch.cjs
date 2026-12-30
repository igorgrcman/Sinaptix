'use strict'
// RC08 word overlap routing. A worker returns cited local evidence only.
// "Auto" is reserved for explicit routing. Workers never evaluate record content.
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const queue=require('./mission.cjs')
function tokens(s){return [...new Set(s.normalize('NFC').toLowerCase().match(/[\p{L}\d]{4,}/gu)||[])]}
function route(question,docs){
 const words=tokens(question).slice(0,80),rows=[]
 for(const d of docs){
 const match=words.filter(x=>d.set.has(x))
 if(match.length>=2)rows.push({lane:d.lane,id:d.id,match})
 }
 rows.sort((a,b)=>b.match.length-a.match.length)
 const best=rows.filter(x=>x.match.length===rows[0].match.length)
 const lanes=[...new Set(best.map(x=>x.lane))]
 return {lane:lanes.length===1?lanes[0]:null,reason:lanes.length===0?'Insufficient evidence':lanes.length>1?'Tied evidence':'Unique best overlap',sources:lanes.map(k=>best.find(x=>x.lane===k))}
}

function dispatch(dir,labels,mode='watch') {
 if(!['watch','route'].includes(mode))throw Error('Invalid dispatch mode')
 if(!Array.isArray(labels)||!labels.length||labels.some(s=>typeof s!=='string'||s==='Auto'||!s.trim()||s!==s.trim()||s.length>72||/[\x00-\x1f\x7f]/.test(s)))throw Error('Register at least one valid local worker')
 const allowed=new Set(labels),m=queue(dir)
 let watcher,timer
 function evidence(tasks,cut){
  return tasks.filter(t=>t.to!=='Auto'&&!t.text.startsWith('[local-route ')).flatMap(t=>t.replies
   .filter(r=>r.kind==='answer'&&r.timestamp<cut&&!r.text.startsWith('Local evidence '))
   .map(r=>({lane:t.to,id:r.id,text:r.text,set:new Set(tokens(r.text))})))
 }
 function preview(text){
  return route(text,evidence(m.tasks(),'9999'))
 }
 function drain(){
  const tasks=m.tasks()
  for(const t of tasks){
   if(t.to!=='Auto'||t.state==='Answered')continue
   const docs=evidence(tasks,t.time)
   const {lane,sources,reason}=route(t.text,docs)
   if(!lane||!allowed.has(lane)){
    const note='Routing paused. '+(lane?'Worker not registered':reason)+'.'
    if(!t.replies.some(r=>r.text===note))m.reply('Auto',t.id,'note',note)
    continue
   }
   const ref=docs.find(x=>x.id===sources[0].id)
   const hash=createHash('sha256').update(JSON.stringify([mode,t.id,t.text,lane,ref.id,ref.text])).digest('hex')
   const prefix='[local-route '+t.id+' '+hash+'] '
   const task=prefix+t.text
   if(task.length>4000){
    if(!t.replies.some(r=>r.text==='Routing paused. Shorten the request.'))m.reply('Auto',t.id,'note','Routing paused. Shorten the request.')
    continue
   }
   const ack='Local routing '+mode+' to '+lane+' · '+hash
   if(t.replies.some(r=>r.kind==='receipt'&&r.text!==ack))continue
   if(t.state==='Waiting')m.reply('Auto',t.id,'receipt',ack)
   const find=()=>m.tasks().find(c=>c.text===task&&c.to===lane)
   let child=find()
   if(!child){m.assign(lane,task);child=find()}
   if(!child)throw Error('Missing route')
   if(mode==='route'){
    const reply=child.replies.find(r=>r.kind==='answer')
    if(reply)m.reply('Auto',t.id,'answer','Reply from '+lane+' · task '+child.id+' · answer '+reply.id+'\n'+reply.text.slice(0,3700)+(reply.text.length>3700?'…':''))
    continue
   }
   const answer='Local evidence '+ref.id+' from '+lane+' ('+sources[0].match.slice(0,4).join(', ').slice(0,200)+'). Prior answer, verify before use:\n'+ref.text.slice(0,3200)+(ref.text.length>3200?'…':'')
   if(child.state==='Waiting')m.reply(lane,child.id,'receipt',ack)
   if(child.state!=='Answered')m.reply(lane,child.id,'answer',answer)
   if(find().replies.some(r=>r.kind==='answer'&&r.text===answer)){
    m.reply('Auto',t.id,'answer',answer+'\nTask '+child.id)
   }
  }
 }
 function wake(){
  if(timer)return
  timer=setTimeout(()=>{
   timer=null
   try{drain()}catch(e){console.error('Local routing interrupted. Check the ledger and restart.',e.code||e.name)}
  },35)
 }
 function close(){clearTimeout(timer);timer=null;watcher?.close();watcher=null}
 function start(){
  if(watcher)return
  watcher=fs.watch(dir,(_event,file)=>{if(!file||file==='mission.json'||file==='.mission-writing')wake()})
  try{drain()}catch(e){close();throw e}
 }
 return {start,close,drain,preview}
}
module.exports=dispatch
module.exports.route=route
if(require.main===module){
 if(!['watch','route'].includes(process.argv[2])||process.argv.length<4)throw Error('Usage: node dispatch.cjs watch|route <worker> [...]')
 const d=dispatch(require('./profile.cjs')(),process.argv.slice(3),process.argv[2])
 d.start()
 console.log('Local routing active for Auto. Stop with Ctrl-C.')
 process.once('SIGINT',d.close)
}
