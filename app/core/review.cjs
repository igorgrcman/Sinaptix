'use strict'
// RC05 review candidates are suggestions for inspection, never instructions.
function review(rows){
 const index=new Map(rows.map(r=>[r.id,r]))
 const links=[],candidates=[]
 const related=new Map()
 for(const r of rows){
  for(const parent of r.parents||[]){
   if(!related.has(parent))related.set(parent,[])
   related.get(parent).push(r)
  }
  for(const key of ['previous','replaces']){
   const ref=r[key],prior=index.get(ref)
   if(prior&&ref!==r.id&&r.topic===prior.topic)links.push({id:r.id,ref,relation:key})
  }
 }
 for(const q of rows.filter(r=>r.kind==='question')){
  const same=(related.get(q.id)||[]).filter(r=>r.scope===q.scope)
  if(!same.some(r=>r.kind==='answer'))for(const r of same.filter(r=>r.kind==='note'))
   candidates.push({question:q.id,note:r.id,scope:q.scope,proposal:'Verify note before repeating work'})
 }
 return {links,review:candidates}
}
module.exports=review
