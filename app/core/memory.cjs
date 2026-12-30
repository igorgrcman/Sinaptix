'use strict'
// RC04 in-memory SFS search with optional SQLite FTS5 fallback.
const {Search}=require('./search.cjs'),{DatabaseSync}=require('node:sqlite')
function index(chunks){
 const list=chunks.map(([id,text],seq)=>({seq,text,id:seq,cls:'agent-record',time:null,role:'note'}))
 const s=new Search({list,meta:r=>({id:r.seq}),question:()=>null});s.index()
 const db=new DatabaseSync(':memory:')
 db.exec('create virtual table notes using fts5(body)')
 const put=db.prepare('insert into notes(rowid,body) values (?,?)')
 list.forEach(r=>put.run(r.seq+1,r.text))
 const find=db.prepare('select rowid from notes where notes match ? order by rank,rowid limit 10')
 function run(query,b){
 let idx=s.run({query,limit:10}).hits.map(x=>x.id),via='SFS'
 const tokens=query.match(/[\p{L}\p{N}]+/gu)||[]
 if(b&&!idx.length&&tokens.length){
 idx=find.all(tokens.slice(0,16).map(t=>'"'+t+'"').join(' OR ')).map(r=>r.rowid-1);via='FTS5'}
 return {via,hits:[...new Set(idx.map(i=>chunks[i][0]))]}}
 return {run,close:()=>db.close()}
}
// RC05 resolves a single revision chain. Ambiguous or broken chains yield null.
function resolve(rows,id){
 const seen=new Set()
 while(true){
 if(seen.has(id)||rows.filter(r=>r.id===id).length!==1)return null
 seen.add(id)
 const next=rows.filter(r=>r.replaces===id)
 if(!next.length)return id
 if(next.length>1)return null
 id=next[0].id
 }
}
// RC06 takes verified, workspace-local edges. Suggestions are not facts.
function infer(edges){
 const direct=new Set(edges.map(e=>e.id+' '+e.ref)),seen=new Set(),result=[]
 for(let a of edges)for(let b of edges){
 if(a.ref!==b.id||a.id===b.ref||direct.has(a.id+' '+b.ref)||seen.has(a.id+' '+a.ref+' '+b.ref))continue
 seen.add(a.id+' '+a.ref+' '+b.ref)
 result.push({from:a.id,via:a.ref,inspect:b.ref,evidence:[a,b],status:'candidate only'})
 }
 return result
}
module.exports={index,resolve,infer}
