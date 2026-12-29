// Seat capabilities live in the fragment, never in the PDS, path or query.
export const host=location.hash.match(/^#host=([a-f0-9]{64})$/)?.[1]
const seat=location.hash.match(/^#room=([a-f0-9]{64})\.([a-f0-9]{64})$/)
export const live=!!seat
export const roomLink=key=>location.origin+'/#room='+seat[1]+'.'+key
export async function request(action,data={}){
 const response=await fetch('/api/room',{method:'POST',credentials:'omit',redirect:'error',
  signal:AbortSignal.timeout(15000),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+(action==='create'?host:seat[2])},
  body:JSON.stringify({action,ref:seat?.[1],...data})})
 if(!response.ok)throw Error(response.status===409?'This seat changed elsewhere. Refresh before signing again.':response.status===403?'Invalid invitation. Check the complete link.':'PDS unavailable. Please try again.')
 return response.json()
}
export async function share(ref,quest){
 const {seat:key}=await request('create',{ref,quest})
 location.replace('/#room='+ref+'.'+key)
 location.reload()
}
export const matches=ref=>ref===seat?.[1]
