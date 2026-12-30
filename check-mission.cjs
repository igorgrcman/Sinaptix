'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const mission=require('./app/core/mission.cjs')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mission-'))
const empty=fs.mkdtempSync(path.join(os.tmpdir(),'mission-'))
try{
 const q=mission(dir)
 assert.deepEqual(q.tasks(),[])
 const to='Scheduler',text='Check the dispatch date',id=q.assign(to,text).id
 assert.deepEqual(q.assign(to,' '+text+' '),{id,duplicate:true})
 assert.deepEqual(q.inbox(to),[[id,'Waiting']])
 assert.deepEqual(q.inbox('Operations'),[])
 assert.throws(()=>q.reply('Operations',id,'answer','Wrong agent'))
 assert.throws(()=>q.reply(to,id,'question','Bad kind'))
 assert.throws(()=>q.assign(to,'-bad'))
 q.reply(to,id,'note','Check with buyer')
 assert.deepEqual(q.inbox(to),[[id,'Waiting']])
 q.reply(to,id,'receipt','Read')
 assert.deepEqual(mission(dir).inbox(to),[[id,'Acknowledged']])
 q.reply(to,id,'answer','Friday')
 assert.deepEqual(q.inbox(to),[])
 assert.equal(q.tasks()[0].state,'Answered')
 assert.equal(q.tasks()[0].replies.length,3)
 assert.throws(()=>q.reply(to,id,'answer','Again'))
 assert.notEqual(q.assign(to,text).id,id)
 assert.deepEqual(mission(empty).tasks(),[])
 if(process.platform!=='win32'){
  fs.symlinkSync(path.join(dir,'mission.json'),path.join(empty,'mission.json'))
  assert.throws(()=>mission(empty).tasks())
 }
 const script=fs.readFileSync(path.join(__dirname,'app/core/forest.html'),'utf8').split('<script>')[1].split('</script>')[0]
 new Function(script)
 console.log('PASS local queue, idempotence, recipient filtering, receipt, closure, profile isolation and Forest script syntax')
}finally{
 for(const root of [dir,empty])fs.rmSync(root,{recursive:true,force:true})
}
