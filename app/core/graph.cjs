'use strict'
const {Search}=require('./search.cjs'),crypto=require('node:crypto')
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
// SFS 05B. Bound graph computation to a visible working set. Search the full archive.
function rank(rows){
 const n=rows.length,f=new Map(),sets=rows.map(r=>new Set((norm(r.text).match(/[a-z]{5,}/g)||[]).map(t=>t.slice(0,7))))
 for(const s of sets)for(const t of s)f.set(t,1+(f.get(t)||0))
 const terms=sets.map(s=>[...s].filter(t=>f.get(t)>1&&f.get(t)<n/4).map(t=>[t,Math.log(n/f.get(t))**2])),size=terms.map(l=>Math.sqrt(l.reduce((s,x)=>s+x[1],0)))
 const adj=rows.map(()=>new Map())
 for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
  let dot=0;const why=[]
  for(const [t,w] of terms[i])if(sets[j].has(t)){dot+=w;why.push(t)}
  const v=dot/(size[i]*size[j])
  if(why.length>=3&&v>=.06){const edge={score:v,terms:why.slice(0,12)};adj[i].set(j,edge);adj[j].set(i,edge)}
 }
 const stats=adj.map(m=>{
  let b=0,s=0
  for(const [j,x] of m){s+=x.score;for(const [k,y] of m)if(j<k&&!adj[j].has(k))b+=x.score*y.score}
  return {b,d:m.size,s}
 })
 for(const key of ['b','d','s'])stats.slice().sort((a,b)=>b[key]-a[key]).forEach((r,i)=>r[key+'Rank']=i+1)
 return {adj,stats}
}
let cache
module.exports=function graph(dir,records,{query='',id}={}){
 if(typeof query!=='string'||query.length>500)throw Error('Check query')
 const all=records.concat(require('./continuity.cjs')(dir).messages())
 const digest=crypto.createHash('sha256')
 for(const r of all)digest.update(JSON.stringify([r.id,r.time,r.text,r.topic,r.source,r.previous,r.replaces]))
 const rev=digest.digest('hex')
 if(!cache||cache.rev!==rev||cache.dir!==dir){
  const groups=new Map(),by=new Map()
  for(const r of all){
   const prior=r.source==='assistant'&&by.get(r.previous)
   if(prior&&prior.topic===r.topic){
    prior.parts.push(r);prior.text+='\n'+r.text;by.set(r.id,prior)
   }else{
    const entry={...r,parts:[r]}
    groups.set(r.id,entry);by.set(r.id,entry)
   }
  }
  const items=[...groups.values()].sort((a,b)=>a.time.localeCompare(b.time))
  const list=items.map((r,seq)=>({seq,id:r.id,text:r.topic+' '+r.text,time:null,cls:'agent-record',role:'note'}))
  const search=new Search({list,meta:r=>({id:r.id}),question:()=>null});search.index()
  cache={rev,dir,items,search,by}
 }
 const {items,search,by}=cache
 const hits=query.trim()?search.run({query,limit:50}):null
 const chosen=by.get(id)||by.get(hits?.hits[0]?.id)||items.at(-1)
 const preview=r=>({id:r.id,time:r.time,topic:r.topic,kind:r.kind,source:r.source,text:r.text.slice(0,140),replaces:r.replaces})
 const matches=hits?.hits.map(z=>({...preview(by.get(z.id)),score:z.score}))||[]
 if(!chosen)return {records:[],matches,total:0}
 const end=Math.min(items.length,Math.max(320,items.indexOf(chosen)+160))
 if(cache.end!==end){
  const window=items.slice(Math.max(0,end-320),end)
  cache.view={window,...rank(window)};cache.end=end
 }
 const {window,adj,stats}=cache.view,i=window.indexOf(chosen)
 const nearby=[...adj[i]].sort((a,b)=>b[1].score-a[1].score).map(([j,e])=>({id:window[j].id,...e}))
 const paths=new Map()
 function walk(k,weight,path){
  for(const [j,e] of adj[k])if(window[j].time&&window[j].time<window[k].time){
   const score=weight*e.score,ids=[...path,window[j].id]
   if((paths.get(j)?.score||0)<score)paths.set(j,{score,ids})
   if(!path.length)walk(j,score,ids)
  }
 }
 walk(i,1,[])
 return {rev,total:items.length,found:hits?.total,matches,records:window.map(preview),selected:chosen.id,parts:chosen.parts,nearby,stats:stats[i],paths:[...paths.values()].sort((a,b)=>b.score-a.score)}
}
module.exports.rank=rank
