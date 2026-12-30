'use strict'
const {spawn}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
async function test(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alpha-http-'))
 const child=spawn(process.execPath,[path.join(__dirname,'app/server.cjs')],{env:{...process.env,SINAPTIX_HOME:dir},stdio:['ignore','pipe','inherit']})
 const exited=once(child,'exit')
 try {
 const origin=(await Promise.race([once(child.stdout,'data'),exited.then(()=>{throw Error('Server exited')})]))[0].toString().trim().replace(/\/$/,'')
 assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
 const headers={'x-sinaptix':'local',origin,'content-type':'application/json'}
 const get=async()=>await (await fetch(origin+'/records',{headers})).json()
 const post=(data,h=headers)=>fetch(origin+'/records',{method:'POST',headers:h,body:JSON.stringify(data)})
 assert.equal((await fetch(origin+'/records')).status,403)
 assert.equal((await post({seed:true},{...headers,origin:'https://example.org'})).status,403)
 assert.deepEqual(await get(),[])
 assert.equal((await post({seed:true})).status,201)
 assert.equal((await post({seed:true})).status,409)
 const t=(await get()).find(x=>x.kind==='task')
 assert.equal((await post({...t,replaces:t.id,done:true})).status,201)
 assert((await get()).some(x=>x.done&&x.replaces===t.id))
 console.log('PASS loopback API, origin check, seed protection and completion')
 } finally {child.kill();await exited;fs.rmSync(dir,{recursive:true,force:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1})
