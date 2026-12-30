'use strict'
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),{randomUUID}=require('node:crypto')
module.exports=function profile(){
 const dir=process.env.SINAPTIX_HOME||p.join(os.homedir(),'.sinaptix','alpha02')
 if(!p.isAbsolute(dir)||p.resolve(dir)===p.parse(dir).root)throw Error('Choose an absolute private profile path')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const st=fs.lstatSync(dir)
 if(!st.isDirectory()||process.getuid&&(st.uid!==process.getuid()||(st.mode&63)))throw Error('Expected private profile')
 const file=p.join(dir,'profile.json')
 if(!fs.existsSync(file)){
  const tmp=file+'.'+randomUUID()
  fs.writeFileSync(tmp,JSON.stringify({version:2,id:randomUUID(),created:new Date().toISOString(),platform:process.platform,arch:process.arch,units:[]}),{flag:'wx',mode:384})
  try{fs.linkSync(tmp,file)}catch(e){if(e.code!=='EEXIST')throw e}finally{fs.unlinkSync(tmp)}
 }
 if(!fs.lstatSync(file).isFile()||JSON.parse(fs.readFileSync(file)).version!==2)throw Error('Unknown profile')
 return dir
}
