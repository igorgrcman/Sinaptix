'use strict'
const memory=require('./memory.cjs')
module.exports=function runtime(dir,list){
 const messages=require('./continuity.cjs')(dir).messages
 function query(name,x={}){
  if(name==='pickup'||name==='inbox'||name==='reply'||name==='assign'){
   const m=require('./mission.cjs')(dir)
   if(name==='pickup')return m.tasks().find(t=>t.to===x.to&&t.id===x.id)||null
   if(name==='inbox')return m.inbox(x.to)
   if(name==='assign')return m.assign(x.to,x.text)
   return m.reply(x.to,x.id,x.kind,x.text)
  }
  const rows=list()
  if(name==='original')return rows.find(r=>r.id===x.id)||require('./continuity.cjs')(dir).original(x.id)
  if(name==='resolve')return {current:rows.some(r=>r.id===x.id)?memory.resolve(rows,x.id):null}
  if(name==='suggest')return memory.infer(rows.filter(r=>r.replaces).map(r=>({id:r.id,ref:r.replaces}))).slice(0,20)
  const msgs=messages()
  if(name==='context')return {recent:msgs.slice(-5).map(r=>({...r,text:r.text.slice(0,600)})),open:rows.filter(r=>r.kind==='task'&&!r.done&&r.heads.includes(r.id)).slice(-10)}
  if(name!=='search'||typeof x.query!=='string'||!x.query.trim()||x.query.length>500)throw Error('Invalid query')
  const all=[...rows,...msgs],map=new Map(all.map(r=>[r.id,r]))
  if(!all.length)return {via:'empty',records:[]}
  const s=memory.index(all.map(r=>[r.id,r.topic+' '+r.text]))
  try{const {via,hits}=s.run(x.query,true)
   return {via,records:hits.map(id=>{const r=map.get(id);return {...r,text:r.text.slice(0,2000),superseded:r.heads?!r.heads.includes(id):false}})}
  }finally{s.close()}
 }
 return query
}
