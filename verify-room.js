// Read the public AT records directly. No seat key, cookies or gateway.
import {check,move,energy} from './engine.js'
const repo='did:plc:lmz4pd2ptvd5zzzhslcc2o7d'
const ref=process.argv[2]||'4456da5602de1b6dcf7d4461b6120ed2c8d5be6295539b2b18d5e93a928e10a0'
async function record(collection,rkey){
  if(!/^[a-f0-9]{64}$/.test(rkey))throw Error('Expected a quest reference or record key')
  const url=new URL('https://pds.stevenfan.dev/xrpc/com.atproto.repo.getRecord')
  url.search=new URLSearchParams({repo,collection,rkey})
  const response=await fetch(url)
  if(!response.ok)throw Error('Missing record '+rkey)
  const {cid,value,uri}=await response.json()
  if(uri!=='at://'+repo+'/'+collection+'/'+rkey)throw Error('Unexpected record URI')
  return {collection,rkey,cid,value}
}
const {value,cid}=await record('dev.stevenfan.lantern.room',ref)
const pair=keys=>keys?Promise.all(keys.map(k=>record('pub.rhizomatic.object2p1',k))):null
const [quest,...rulings]=await Promise.all([value.quest,value.ember,value.willow].map(pair))
const verified=check({quest,rulings})
if(verified.ref!==ref)throw Error('Reference mismatch')
console.log({ref,cid,moves:verified.ids.map(id=>[move(id).name,energy(id)]),verifiedRulings:verified.results})
