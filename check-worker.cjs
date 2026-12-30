'use strict'
const assert=require('assert/strict'),p=require('path'),fs=require('fs')
const dir=fs.mkdtempSync(p.join(require('os').tmpdir(),'auto-test-'))
const m=require('./app/core/mission.cjs')(dir),worker=require('./app/core/worker.cjs')
const d=require('./app/core/dispatch.cjs')(dir,['Sales'],'route')
const sleep=t=>new Promise(r=>setTimeout(r,t))
async function run(){
 let count=0,stop
 try{
 const prior=m.assign('Sales','Training example')
 m.reply('Sales',prior.id,'answer','Invoice subtotal for orders')
 await sleep(30)
 d.start()
 stop=worker(dir,'Sales',async text=>{count++;assert.match(text,/invoice subtotal/);return 'Computed '+17*13},e=>{if(e)throw e})
 const id=m.assign('Auto','Calculate invoice subtotal').id
 for(let i=0;i<100;i++){
 await sleep(40)
 const a=m.tasks().find(t=>t.id===id).replies.find(r=>r.kind==='answer')
 if(a){assert.match(a.text,/Computed 221/);assert.equal(count,1);console.log('PASS one-shot local test worker and routed return');return}
 }
 throw Error('Timeout')
 }finally{d.close();stop?.()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
