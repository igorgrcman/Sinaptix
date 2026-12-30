'use strict'
const fs=require('node:fs'), p=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const seed='70481a2b39ff8103'
assert.match(seed,/^[a-f0-9]{16}$/)
const key=x=>'K'+crypto.createHash('sha256').update(seed+'/'+x).digest('hex').slice(0,16)
const A=key('alpha'),B=key('beta'),C=key('gamma'),D=key('delta')
const rows=[[A,'glass bottles ordered Łódź mañana Straße'],[B,'glass green bottles returned'],[C,'tomorrow devolución đak čaj'],[D,'tomorrow devolución đak čaj'],[D,'duplicate-marker']]
const large=Array.from({length:10000},(_,i)=>[key(i),key('group'+(i%177))+' '+key('invoice'+i)+' green plastic '.repeat(i%4+1)])
const fixture={
  search:[
    [[],['absent','']],
    [rows,['glass','"glass bottles"','"green bot*"','bott*','čaj','caj','đak','dak','manana','lodz','straße','strasse','devolucio\u0301n','tomorrow glass','order*','vanished','   ','!!','#','"']],
    [large, ['green','plastic','green* glass','"green plastic"',...Array.from({length:24},(_,i)=>key('group'+i)),...Array.from({length:18},(_,i)=>key('invoice'+((1097*i+321)%10000)))]]
  ], revision:[], graph:[]
}
const ids=[A,B,C,D]
for(let mask=0;mask<625;mask++){
 const r=ids.map((id,i)=>{const t=Math.floor(mask/5**i)%5; return t?{id,replaces:ids[t-1]}:{id}})
 fixture.revision.push([r,A])
}
fixture.revision.push([[],A],[[{id:A},{id:A}],A],[[{id:A},{id:B,replaces:A},{id:C,replaces:B}],A],[[{id:A},{id:B,replaces:A},{id:C,replaces:A}],A])
for(let mask=0;mask<512;mask++){
 const edges=[]
 for(let n=0;n<9;n++)if(mask>>n&1)edges.push({id:ids[Math.floor(n/3)],ref:ids[n%3]})
 fixture.graph.push(edges)
}
fixture.graph.push([{id:A,ref:B},{id:A,ref:B},{id:B,ref:C}])
function exercise(m,f){
 const search=[]
 for(const [chunks,qs] of f.search){
  const db=m.index(chunks)
  try{for(const q of qs)for(const fallback of [false,true]){
    try{search.push(db.run(q,fallback))}catch(e){search.push({error:e.message})}
  }}finally{db.close()}
 }
 return {search,revision:f.revision.map(([rows,id])=>m.resolve(rows,id)),graph:f.graph.map(es=>m.infer(es))}
}

const expected={"search":"811caa8cbc88ace44089980aa09988416caa953fe7eb11769c927e778d6d4dad","revision":"1255c8552b7274ed80b33badedc7b621b90fda06d0cc6da4ea388e7f4f72c2d5","graph":"8ca2d465e1c83fe29a1fdf316f3fc7c7878bf6208c5e2f6206d4caddef4cb824"}
const dir=fs.mkdtempSync(p.join(require('os').tmpdir(),'candidate-'))
const env={...process.env,HOME:dir,USERPROFILE:dir}
delete env.SINAPTIX_HOME
execFileSync(process.execPath,[p.join(__dirname,'install.cjs')],{env})
const got=exercise(require(p.join(dir,'Sinaptix-Alpha02','core','memory.cjs')),fixture)
for(const [k,values] of Object.entries(got)){
 const hash=crypto.createHash('sha256').update(JSON.stringify(values)).digest('hex')
 console.log(process.platform,process.arch,process.version,k,values.length,hash)
 assert.equal(hash,expected[k],k)
}
console.log('MATCH 1278 including',got.search.filter(x=>x.error).length,'matching error outcomes')
