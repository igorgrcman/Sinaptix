'use strict'
// Optional SessionStart adapter. Require both an explicit profile and an exact project.
const fs=require('node:fs'),p=require('node:path')
process.umask(0o077)
function hook(input,root,to){
 if(!['SessionStart','UserPromptSubmit'].includes(input.hook_event_name)||!root||!p.isAbsolute(root)||!p.isAbsolute(input.cwd||'')||p.resolve(root)!==p.resolve(input.cwd)||!process.env.SINAPTIX_HOME)return {}
 const dir=require('./core/profile.cjs')()
 if(!fs.existsSync(p.join(dir,'hook-project.json')))return {}
 const file=p.join(dir,'hook-project.json')
 if(!fs.lstatSync(file).isFile()||JSON.parse(fs.readFileSync(file)).project!==p.resolve(root))return {}
 const {report}=require("./core/continuity.cjs")(dir,p.resolve(root)).build(input,undefined,to)
 return {hookSpecificOutput:{hookEventName:input.hook_event_name,additionalContext:report}}
}
if(require.main===module){
 const [root,to]=process.argv.slice(2)
 if(to==='--enable'){
 if(!process.env.SINAPTIX_HOME||!p.isAbsolute(root)||!fs.statSync(root).isDirectory())throw Error('Specify an absolute project and explicit profile')
 const dir=require('./core/profile.cjs')()
 require("./core/continuity.cjs")(dir,p.resolve(root)).verify()
 fs.writeFileSync(p.join(dir,'hook-project.json'),JSON.stringify({project:p.resolve(root)}),{flag:'wx',mode:384})
 }else{
 try{console.log(JSON.stringify(hook(JSON.parse(fs.readFileSync(0,'utf8')),root,to)))}
 catch{console.error('Sinaptix context unavailable');console.log('{}')}
 }
}
