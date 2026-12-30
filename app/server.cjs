'use strict'
const fs=require('node:fs'),p=require('node:path'),http=require('node:http')
process.umask(0o077)
const dir=require('./core/profile.cjs')()
const v=require('./sinaptix.cjs')(dir)
const server=http.createServer(async(q,r)=>{
 const host='127.0.0.1:'+server.address().port
 const send=(code,data)=>{r.writeHead(code,{'Content-Type':'application/json'});r.end(JSON.stringify(data))}
 r.setHeader('Cache-Control','no-store')
 r.setHeader('Referrer-Policy','no-referrer')
 r.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
 if(q.headers.host!==host||q.headers.origin&&q.headers.origin!=='http://'+host)return send(403,{})
 if(q.url==='/'&&q.method==='GET'){r.setHeader('Content-Type','text/html; charset=utf-8');return r.end(fs.readFileSync(p.join(__dirname,'index.html')))}
 if(q.url==='/forest'&&q.method==='GET'){r.setHeader('Content-Type','text/html; charset=utf-8');return r.end(fs.readFileSync(p.join(__dirname,'core/forest.html')))}
 if(!['/records','/graph','/mission','/search'].includes(q.url)||q.headers['x-sinaptix']!=='local')return send(403,{})
 try{
 if(q.method==='GET'&&q.url==='/graph')return send(200,{records:v.list(),tasks:require('./core/mission.cjs')(dir).tasks()})
 if(q.method==='GET'&&q.url==='/records')return send(200,v.list())
 if(q.method!=='POST'||q.headers.origin!=='http://'+host)return send(403,{})
 let raw=''
 q.setEncoding('utf8')
 for await(const chunk of q){raw+=chunk;if(raw.length>120000)return send(413,{})}
 const x=JSON.parse(raw)
 if(q.url==='/graph')return send(200,require('./core/graph.cjs')(dir,v.list(),x))
 if(q.url==='/search')return send(200,v.run('search',x))
 if(q.url==='/mission'){
 if(!['assign','reply'].includes(x.action))return send(400,{})
 return send(201,v.run(x.action,x))
 }
 if(x.seed===true){
 if(v.list().length)return send(409,{})
 const add=(kind,text,source,extra)=>v.run('remember',{topic:'My weekly review',kind,text,source,...extra})
 const a=add('decision','Review my projects on Friday morning.','Me')
 add('task','Collect unfinished work and propose three priorities.','Me',{assignee:'Planner'})
 add('decision','Move the review to Thursday at 16:00. Friday is reserved for writing.','Me',{replaces:a.id})
 add('note','Keep the first hour of each day free for focused work.','Planner')
 return send(201,{})
 }
 return send(201,v.run('remember',x))
 }catch{return send(400,{})}
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
