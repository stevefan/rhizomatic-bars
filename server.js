// Single-writer gateway. AT records are the durable state, never the seat secrets.
import {createServer} from 'node:http'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {check} from './engine.js'
const {PDS='https://pds.stevenfan.dev',ACCOUNT,APP_PASSWORD,HOST_SECRET,ORIGIN='https://lantern.stevenfan.dev'}=process.env
if(!ACCOUNT||!APP_PASSWORD||!HOST_SECRET||HOST_SECRET.length<40)throw Error('Missing service configuration')
const rooms='dev.stevenfan.lantern.room',objects='pub.rhizomatic.object2p1'
const idPattern=/^[0-9a-f]{64}$/
const cache=new Map()
const token=(ref,i)=>createHmac('sha256',HOST_SECRET).update('seat:'+ref+':'+i).digest('hex')
const equal=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
function demand(cond,status=400){if(!cond)throw Object.assign(Error('Rejected'),{status})}
let session,expires=0
async function rpc(method,data,auth){
 const url=new URL('/xrpc/com.atproto.'+method,PDS)
 const options={signal:AbortSignal.timeout(8000)}
 if(auth!==undefined){
   options.method='POST'
   options.headers={'content-type':'application/json'}
   if(auth)options.headers.authorization='Bearer '+auth
   options.body=JSON.stringify(data)
 }else url.search=new URLSearchParams(data)
 const res=await fetch(url,options)
 const body=await res.json()
 if(!res.ok){
   if(method==='repo.getRecord'&&body.error==='RecordNotFound')return null
   if(res.status===401)expires=0
   console.warn(method,res.status,body.error)
   throw Error('PDS request failed')
 }
 return body
}
async function login(){
 if(Date.now()>expires){
   session=await rpc('server.createSession',{identifier:ACCOUNT,password:APP_PASSWORD},'')
   expires=Date.now()+75*60*1000
 }
 return session
}
async function record(collection,rkey){
 return rpc('repo.getRecord',{repo:session.did,collection,rkey})
}
async function read(ref,refresh=false){
 const c=cache.get(ref)
 if(!refresh&&c&&Date.now()-c.time<20000)return c
 const room=await record(rooms,ref)
 if(!room)return null
 if(c?.cid===room.cid){c.time=Date.now();return c}
 async function pair(keys){
   if(!keys)return null
   return Promise.all(keys.map(async rkey=>{
     const {cid,value}=await record(objects,rkey)
     return {collection:objects,rkey,cid,value}
   }))
 }
 const [quest,...rulings]=await Promise.all([room.value.quest,room.value.ember,room.value.willow].map(pair))
 const packet={quest,rulings}
 demand(check(packet).ref===ref,502)
 const entry={packet,cid:room.cid,time:Date.now()}
 if(cache.size>=100)cache.delete(cache.keys().next().value)
 cache.set(ref,entry)
 return entry
}
function canonical(pair){
 demand(Array.isArray(pair)&&pair.length===2)
 return pair.map(({collection,rkey,cid,value})=>{
   demand(collection===objects&&idPattern.test(rkey)&&typeof value.data.$bytes==='string')
   return {collection,rkey,cid,value:{$type:objects,data:{$bytes:value.data.$bytes}}}
 })
}
async function publish(ref,packet,index){
 let verified
 try{verified=check(packet)}catch{demand(false)}
 demand(verified.ref===ref)
 const keys=p=>p.map(r=>r.rkey)
 const value={$type:rooms,quest:keys(packet.quest)}
 const [ember,willow]=packet.rulings
 if(ember)value.ember=keys(ember)
 if(willow)value.willow=keys(willow)
 const writes=[]
 for(const row of index===-1?packet.quest:packet.rulings[index]){
   const old=await record(objects,row.rkey)
   if(old){demand(old.cid===row.cid);continue}
   writes.push({$type:'com.atproto.repo.applyWrites#create',collection:objects,rkey:row.rkey,value:row.value})
 }
 writes.push({$type:'com.atproto.repo.applyWrites#'+(index===-1?'create':'update'),collection:rooms,rkey:ref,value})
 await rpc('repo.applyWrites',{repo:session.did,validate:false,writes},session.accessJwt)
 cache.delete(ref)
 const saved=await read(ref,true)
 demand(saved,502)
 return saved
}
let tail=Promise.resolve()
function transact(fn){
 const p=tail.then(fn)
 tail=p.catch(()=>{})
 return p
}
async function handle(req){
 demand(req.method==='POST'&&req.headers.origin===ORIGIN&&req.headers['content-type']==='application/json',403)
 const secret=req.headers.authorization?.match(/^Bearer ([a-zA-Z0-9_-]+)$/)?.[1]||''
 demand(/^[a-zA-Z0-9_-]{40,90}$/.test(secret),403)
 const chunks=[]
 let size=0
 for await(const x of req){size+=x.length;demand(size<=12288,413);chunks.push(x)}
 let data
 try{data=JSON.parse(Buffer.concat(chunks))}catch{demand(false)}
 demand(data&&typeof data==='object')
 const {ref,action}=data
 demand(typeof ref==='string'&&idPattern.test(ref))
 const role=[token(ref,0),token(ref,1)].findIndex(x=>equal(x,secret))
 if(action==='create')demand(equal(secret,HOST_SECRET),403)
 else demand(role>=0,403)
 return transact(async()=>{
   await login()
   const current=await read(ref,action!=='poll')
   if(action==='create'){
     if(!current)await publish(ref,{quest:canonical(data.quest),rulings:[null,null]},-1)
     return {seat:token(ref,0)}
   }
   demand(current,404)
   if(action==='poll')return {role,guest:role===0?token(ref,1):undefined,...(data.cid===current.cid?{}:current)}
   demand(action==='sign')
   const rulings=[...current.packet.rulings]
   demand((rulings[role]?.[0].rkey??null)===data.previous,409)
   rulings[role]=canonical(data.ruling)
   return {role,...await publish(ref,{quest:current.packet.quest,rulings},role)}
 })
}
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 try{res.end(JSON.stringify(await handle(req)))}
 catch(e){if(process.env.DEBUG)console.error(e);res.statusCode=e.status||502;res.end('{}')}
}).listen(3174,process.env.BIND||'127.0.0.1')
