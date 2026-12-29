import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {prepareJsonRecord} from './upstream/src/at.ts'
import {issue} from './engine.js'
const online=!!process.env.LIVE_TEST
const origin=online?'https://lantern.stevenfan.dev':'http://127.0.0.1:3478'
const key=online?readFileSync(0,'utf8').trim():randomBytes(32).toString('hex')
const records=new Map()
let service,server
if(!online){
 server=createServer(async(req,res)=>{
   const url=new URL(req.url,origin)
   let text=''
   for await(const chunk of req)text+=chunk
   const send=data=>res.end(JSON.stringify(data))
   if(url.pathname==='/api/room'){
     const r=await fetch('http://127.0.0.1:3174',{method:'POST',headers:{'content-type':'application/json',origin,authorization:req.headers.authorization},body:text})
     res.statusCode=r.status
     res.end(await r.text());return
   }
   if(url.pathname.endsWith('createSession'))return send({did:'did:example:test',accessJwt:'local'})
   if(url.pathname.endsWith('getRecord')){
     const k=url.searchParams.get('collection')+url.searchParams.get('rkey')
     if(!records.has(k)){res.statusCode=400;return send({error:'RecordNotFound'})}
     return send(records.get(k))
   }
   if(url.pathname.endsWith('applyWrites')){
     for(const {value,rkey,collection} of JSON.parse(text).writes){
       const cid=value.data?prepareJsonRecord(new Uint8Array(Buffer.from(value.data.$bytes,'base64'))).cid:randomBytes(16).toString('hex')
       records.set(collection+rkey,{cid,value})
     }
     return send({})
   }
   if(!/^\/(game-\w+\.js|grove.webp)?$/.test(url.pathname)){res.statusCode=404;return res.end()}
   res.setHeader('content-type',url.pathname==='/'?'text/html':url.pathname.endsWith('.js')?'text/javascript':'image/webp')
   res.end(readFileSync('dist'+(url.pathname==='/'?'/index.html':url.pathname)))
 }).listen(3478,'127.0.0.1')
 service=spawn(process.execPath,['dist/server.mjs'],{env:{ACCOUNT:'test',APP_PASSWORD:'test',HOST_SECRET:key,PDS:origin,ORIGIN:origin},stdio:'inherit'})
}
const b=await chromium.launch({channel:'chrome'})
try{
 const e=await b.newPage(),w=await b.newPage({viewport:{width:390,height:830}})
 await e.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.invite=text}}}))
 const click=(p,a)=>p.locator('[data-act="'+a+'"]').click({timeout:16000})
 if(online&&process.env.TEST_REF){
   const ref=process.env.TEST_REF
   const response=await fetch(origin+'/api/room',{method:'POST',headers:{origin,'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify({action:'create',ref})})
   const {seat}=await response.json()
   await e.goto(origin+'/#room='+ref+'.'+seat)
 }else{
   await e.goto(origin+'/#host='+key)
   await click(e,'sample');await click(e,'create')
 }
 await click(e,'invite')
 const link=await e.evaluate(()=>window.invite)
 assert(link.startsWith(origin+'/#room='))
 await w.goto(link)
 await w.locator('[data-act=sign1]').waitFor({timeout:12000})
 assert.equal(await w.locator('[data-act=sign0]').count(),0)
 assert.equal(await e.locator('[data-act=sign1]').count(),0)
 const [ref,token]=link.split('=')[1].split('.')
 async function api(data){
   return fetch(origin+'/api/room',{method:'POST',headers:{'content-type':'application/json',origin,authorization:'Bearer '+token},body:JSON.stringify({ref,...data})})
 }
 const {packet}=await (await api({action:'poll'})).json()
 assert.equal((await api({action:'create',quest:packet.quest})).status,403)
 const wrong=issue(packet,0,2).rulings[0]
 assert(!(await api({action:'sign',previous:null,ruling:wrong})).ok)
 await Promise.all([click(e,'sign0'),click(w,'sign1')])
 await Promise.all([e,w].map(p=>p.locator('[data-act=world]').waitFor({timeout:18000})))
 await w.reload()
 await click(w,'world');await click(w,'take1')
 await e.locator('select').first().selectOption('3')
 await click(e,'sign0')
 await e.getByText('No reward',{exact:true}).waitFor({timeout:15000})
 await w.reload();await w.getByText('No reward',{exact:true}).waitFor()
 console.log('PASS',online?'live':'mock','two seats, authorization, simultaneous signatures, reload, revised ruling, reward',ref)
}finally{await b.close();server?.close();service?.kill()}
