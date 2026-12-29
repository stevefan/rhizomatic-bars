import {getMoveById, getEnergyDelta} from './upstream/moves.ts'
import {GENERATION, PROFILE, localSigner, signAssertion, verifyProof, decodeAssertion, encodeAssertion,
  E,T,Op,encodeProgram,checkProgram,programPin,rel,makeValue,runProgramObserved,runResult,setSize} from './upstream/src/algebra.ts'
import {prepareJsonRecord, inspectJsonDelivery} from './upstream/src/at.ts'

export const paths=[['wood_fire','metal_transcend'],['fire_metal','fire_earth'],['water_transcend','wood_earth']]
export const move=id=>getMoveById(id)
export const energy=id=>getEnergyDelta(move(id).category)
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
const enc=new TextEncoder()
const ok=r=>{if(!r.ok)throw Error(r.reason||'Invalid Rhizomatic record');return r}
function requireThat(condition){if(!condition)throw Error('The signed quest, rule or reward does not match.')}
function wrap(bytes){
  const {collection,key,cid,json}=ok(prepareJsonRecord(bytes))
  return {collection,rkey:key,cid,value:JSON.parse(new TextDecoder().decode(json))}
}
function unwrap({collection,rkey,cid,value}){
  // Local carrier only. No repository identity is asserted by this file.
  return ok(inspectJsonDelivery({did:'did:example:offline',collection,key:rkey,cid,
    record:enc.encode(JSON.stringify(value))})).member
}
function signed(fields,link){
  const who=localSigner(crypto.getRandomValues(new Uint8Array(32)))
  const pointers=Object.entries(fields).map(([role,value])=>({role,target:{kind:'text',value},context:null}))
  if(link)pointers.push({role:'quest',target:{kind:'ref',address:link},context:null})
  const {bytes}=ok(encodeAssertion({generation:GENERATION,profile:PROFILE,author:who.key,authored:null,lower:null,upper:null,pointers}))
  return [wrap(bytes),wrap(ok(signAssertion(bytes,'author',who)).proof)]
}
function read(pair,names,link){
  requireThat(Array.isArray(pair)&&pair.length===2)
  const [bytes,proof]=pair.map(unwrap)
  requireThat(ok(verifyProof(bytes,proof)).supportsAuthor)
  const {body,ref}=ok(decodeAssertion(bytes)), p=body.pointers
  requireThat(p.length===names.length+Number(!!link)&&p.every(x=>x.context===null))
  const fields={}
  names.forEach((n,i)=>{
    requireThat(p[i].role===n&&p[i].target.kind==='text')
    fields[n]=p[i].target.value
  })
  if(link)requireThat(p.at(-1).role==='quest'&&p.at(-1).target.kind==='ref'&&hex(p.at(-1).target.address)===hex(link))
  return {ref,key:hex(body.author),fields}
}
const scenes=['shore','bridge','grove']
const version='lantern/1/bars-1f40ea4'
export function play(ids){
  const quest=signed({game:version,shore:ids[0],bridge:ids[1],grove:ids[2]})
  return {quest,rulings:[null,null]}
}
function journey(packet){
  const {ref,key,fields}=read(packet.quest,['game',...scenes])
  const ids=scenes.map(n=>fields[n])
  requireThat(fields.game===version&&ids.every((id,i)=>paths[i].includes(id)))
  return {ref,key,ids}
}
// Each program receives the same ordered BARS deltas. In this BARS release
// only Control moves have negative energy. Count these inside the second program.
export function judge(ids,index,limit){
  requireThat([0,1].includes(index)&&Number.isInteger(limit)&&limit>=1&&limit<=(index?3:6))
  const type=T.set(T.record({shore:T.number,bridge:T.number,grove:T.number}))
  const num=x=>E.literal(T.number,x)
  const terms=scenes.map(n=>E.field(E.row,n)).map(x=>index?E.if(E.lt(x,num(0)),num(1),num(0)):x)
  const test=E.ge(terms.reduce((a,b)=>E.add(a,b)),num(limit))
  const {bytes}=ok(encodeProgram({parameters:[{name:'path',kind:'relation',type}],
    instructions:[{name:'earn',...Op.where(rel('path'),test)}],
    outputs:[{name:'reward',type,relation:rel('earn','rows')}]}))
  const {plan}=ok(checkProgram(bytes))
  const input=ok(makeValue(type,[scenes.map((n,i)=>[n,{kind:'number',numerator:BigInt(energy(ids[i])),denominator:1n}])])).value
  const {run}=ok(runProgramObserved(plan,[['path',input]],['reward'],'answer',null,[],[],[],d=>d.kind==='execution'))
  const pass=setSize(runResult(run,0).value)>0
  return {master:index?'willow':'ember',limit:String(limit),pin:hex(programPin(plan)),reward:pass?(index?'reed':'flame'):'none'}
}
export function issue(packet,index,limit){
  const {ids,ref}=journey(packet)
  const rulings=[...packet.rulings]
  rulings[index]=signed(judge(ids,index,limit),ref)
  return {quest:packet.quest,rulings}
}
export function check(packet){
  const {ids,ref,key}=journey(packet)
  requireThat(Array.isArray(packet.rulings)&&packet.rulings.length===2)
  const results=packet.rulings.map((pair,i)=>{
    if(pair===null)return null
    const {fields,key:author}=read(pair,['master','limit','pin','reward'],ref)
    const result=judge(ids,i,Number(fields.limit))
    requireThat(Object.keys(result).every(k=>fields[k]===result[k]))
    return {...result,author}
  })
  return {ids,ref:hex(ref),key,results}
}
