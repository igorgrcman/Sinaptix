'use strict'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const dispatch=require('./app/core/dispatch.cjs'),queue=require('./app/core/mission.cjs')
const delay=ms=>new Promise(done=>setTimeout(done,ms))
async function wait(test){
 for(let i=0;i<100;i++){
  const item=test()
  if(item)return item
  await delay(25)
 }
 throw Error('Event not observed')
}
async function test(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sx-route-')),m=queue(dir)
 let d
 try{
  assert.throws(()=>dispatch(dir,[]))
  const prior=(to,text)=>m.reply(to,m.assign(to,'Prior question').id,'answer',text).id
  const evidence=prior('Warehouse','Delivery returnable glass crates')
  prior('Sales','Delivery contract billing crates')
  await delay(15)
  d=dispatch(dir,['Warehouse'])
  assert.equal(d.preview('Delivery crates').lane,null)
  assert.equal(d.preview('Glass').lane,null)
  d.start()
  const issue=text=>m.assign('Auto',text).id
  const tied=issue('Delivery crates'),blocked=issue('Contract billing'),request=issue('Returnable glass collection')
  const lookup=id=>m.tasks().find(t=>t.id===id)
  await wait(()=>lookup(request).state==='Answered')
  assert.equal(lookup(tied).state,'Waiting')
  assert.equal(lookup(blocked).state,'Waiting')
  assert(lookup(request).replies.at(-1).text.includes(evidence))
  d.close()
  const count=m.tasks().length
  d.start();d.close()
  assert.equal(m.tasks().length,count)
  const pending=issue('Returnable glass crates')
  d=dispatch(dir,['Warehouse'],'route')
  d.start()
  const child=m.tasks().find(t=>t.text.startsWith('[local-route '+pending+' '))
  assert.equal(child.state,'Waiting')
  d.close()
  d.start()
  assert.equal(m.tasks().filter(t=>t.text===child.text).length,1)
  m.reply('Warehouse',child.id,'receipt','Reading')
  m.reply('Warehouse',child.id,'answer','Revised collection window')
  await wait(()=>lookup(pending).state==='Answered')
  assert(lookup(pending).replies.at(-1).text.includes('Revised collection window'))
  assert.equal(lookup(pending).replies.length,2)
  console.log('PASS event pickup, cited evidence, unknown and tied abstention, worker restrictions, restart, deduplication and independent reply forwarding')
 }finally{d?.close();fs.rmSync(dir,{recursive:true,force:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1})
