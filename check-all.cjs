'use strict'
const {execFileSync}=require('node:child_process'),p=require('node:path')
for(const test of ['parity','core','continuity','mission','forest','dispatch','worker','browser','handoff']){
 execFileSync(process.execPath,['--no-warnings',p.join(__dirname,'check-'+test+'.cjs')],{stdio:'inherit',cwd:__dirname})
}
console.log('SUITE PASS',process.platform,process.arch)
