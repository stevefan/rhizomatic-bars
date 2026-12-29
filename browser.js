// Adapt only the Node primitives used by the pinned Rhizomatic sources.
import {Buffer} from 'buffer/'
import {sha256,sha512} from '@noble/hashes/sha2.js'
import * as ed from '@noble/ed25519'
ed.hashes.sha512=sha512
export {Buffer}
export function isUtf8(bytes){
  try {new TextDecoder('utf-8',{fatal:true}).decode(bytes);return true} catch{return false}
}
export function createHash(name){
  if(name!=='sha256')throw Error(name)
  return sha256.create()
}
export function createPrivateKey({key}){return {seed:Uint8Array.from(key.subarray(-32))}}
export function createPublicKey({seed,key}){
  if(key)return Uint8Array.from(key.subarray(-32))
  return {export:()=>Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),ed.getPublicKey(seed)])}
}
export const sign=(_,data,{seed})=>ed.sign(data,seed)
export const verify=(_,data,key,sig)=>ed.verify(sig,data,key,{zip215:false})
// Node Buffer.equals accepts any Uint8Array. The browser package requires Buffer.
const equals=Buffer.prototype.equals
Buffer.prototype.equals=function(other){return equals.call(this,Buffer.from(other))}
