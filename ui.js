import {play,paths,move,energy,issue,check} from './engine.js'
const $=s=>document.querySelector(s)
const scenes=[
 ['The shore','A storm has put out every light but yours. Across the river, the village waits. A stranger asks if you know the way.',
 ['Tell them you’ll bring the last flame to the willow.','Admit you’re afraid and take the first step together.']],
 ['The bridge','Halfway across, a plank gives way. The stranger reaches for your lantern as the wind rises.',
 ['Stop and test each board before going farther.','Tie the lantern to your staff so you can offer a hand.']],
 ['The grove','At the willow, a hundred empty lanterns hang from the branches. Your companion wants to light them all before dawn.',
 ['Relight the lantern of someone the village has lost.','Agree to light just the path home and rest.']]
]
let ids=[],packet=null,limits=[2,1]
const btn=(id,t,cls='')=>`<button data-act="${id}" class="${cls}">${t}</button>`
const plus=x=>x>0?'+'+x:String(x)
const total=()=>ids.reduce((sum,id)=>sum+energy(id),0)
const log=()=>ids.map((id,i)=>`<div class="row"><span>${i+1}. ${move(id).name}</span><span>${move(id).category} &nbsp; ${plus(energy(id))}</span></div>`).join('')
function show(body){
 $('#app').innerHTML=body
 $('#notice').textContent=''
}
function intro(){
 ids=[];packet=null;limits=[2,1]
 show(`<small>A quest for two Game Masters</small><h1>The Lantern<br>Crossing</h1>
 <p class="story">You carry the last flame in the valley. Can you get it across the river before dawn?</p>
 ${btn('start','Begin the crossing →','primary')}<hr>
 <p class="hint">Make three choices. Ember rewards the energy you bring home. Willow looks for the moments you held back. Take either reward into a third world.</p>
 ${btn('sample','Try a completed quest ↗','link')}`)
}
function step(){
 const i=ids.length
 if(i===3){packet=play(ids);return council()}
 const [title,text,actions]=scenes[i]
 show(`<small>Chapter 0${i+1} &nbsp; / &nbsp; 03</small><h2>${title}</h2><p class="story">${text}</p>`+
 paths[i].map((id,j)=>btn('pick'+j,`<b>${plus(energy(id))}</b><small>${move(id).category}</small><strong>${move(id).name}</strong><span>${actions[j]}</span>`,'choice')).join('')+
 `<div class="row">${btn('back','← Back','link')}<span class="hint">Energy so far &nbsp; ${plus(total())}</span></div>`)
}
function seat(i,r){
 const score=i?ids.filter(id=>move(id).category==='Control').length:total()
 const name=i?'Willow':'Ember',token=i?'Silver Reed':'Sunflame'
 return `<section><div class="row"><strong>${i?'❧':'☼'} &nbsp;${name}</strong><small>${r?r.reward==='none'?'No reward':'Earned · '+token:token}</small></div>
 <p class="hint">${i?'Control moves':'Net energy'} &nbsp; ${score} &nbsp; / &nbsp; minimum
 <select aria-label="${name} minimum" data-index="${i}">${Array.from({length:i?3:6},(_,j)=>`<option ${limits[i]===j+1?'selected':''}>${j+1}</option>`).join('')}</select></p>
 ${r?`<div class="hint">${score} ${r.reward==='none'?'falls short of':'meets'} the signed minimum of ${r.limit}. ${limits[i]!==Number(r.limit)?'Sign again to apply your change.':''}</div>`:''}
 ${!r||limits[i]!==Number(r.limit)?btn('sign'+i,r?'Replace ruling':'Sign as '+name):''}
 </section>`
}
function council(){
 const {ref,key,results}=check(packet)
 const count=results.filter(Boolean).length
 const changed=results.some((r,i)=>r&&Number(r.limit)!==limits[i])
 const control=ids.find(id=>move(id).category==='Control')
 const note=control?move(control).name+' costs one energy under Ember’s rule. That same move counts in your favor with Willow.':'You kept your energy. Willow saw no Control moves on this crossing.'
 show(`<small>Two Game Masters · ${count} / 2 signed</small><h2>At the willow</h2>
 <div class="hint">${log()}</div><p style="margin:12px 0">${note}</p>
 ${results.map((r,i)=>seat(i,r)).join('')}
 <div class="row">${btn('save',changed?'Save signed version ↓':count?'Save rulings ↓':'Save quest ↓')}${changed?btn('apply','Sign changed rules →','primary'):count<2?btn('both',count?'Sign remaining ruling →':'Run both rules →','primary'):btn('world','Visit the estuary →','primary')}</div>
 <details><summary>Verified quest · ${ref.slice(0,12)}…</summary>
 <p>Share this reference separately to check you’re judging the same crossing.</p><code>${ref}<br>Player key · ${key}</code>
 ${results.map(r=>r?`<p>${r.master} · signature checked and rule recomputed</p><code>Program · ${r.pin}<br>Signer · ${r.author}</code>`:'').join('')}
 <p>Each signature uses a fresh demo key. Identities are unverified. File format uses pub.rhizomatic.object2p1 records.</p></details>
 ${btn('reset','Start over','link')}`)
}
function world(){
 const {results}=check(packet)
 show(`<small>Third world · The estuary</small><h2>The ferryman’s price</h2><p class="story">“I’ll take you to the sea. Show me one gift from the willow, and you may choose your passage.”</p>`+
 results.map((r,i)=>r.reward==='none'?'':btn('take'+i,i?'<small>Silver Reed</small><strong>Call the herons</strong><span>Travel the hidden channels.</span>':'<small>Sunflame</small><strong>Light the beacon</strong><span>Take the tide road.</span>','choice')).join('')+
 btn('walk','Keep your gifts and walk the shore','link')+'<hr>'+btn('return','← Review rulings'))
}
function save(){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}))
 el.download='crossing-'+check(packet).ref.slice(0,8)+'-'+(check(packet).results.filter(Boolean).map(r=>r.master).join('-')||'quest')+'.json'
 el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
}
function act(a){
 if(a==='reset')return intro()
 if(a==='start')return step()
 if(a==='sample'){ids=paths.map(p=>p[0]);return step()}
 if(a==='back'){if(!ids.length)return intro();ids.pop();return step()}
 if(a.startsWith('pick')){ids.push(paths[ids.length][+a.at(-1)]);return step()}
 if(a==='save')return save()
 if(a==='world')return world()
 if(a==='return')return council()
 if(a==='apply'){
   check(packet).results.forEach((r,i)=>{if(r&&Number(r.limit)!==limits[i])packet=issue(packet,i,limits[i])})
   return council()
 }
 if(a==='both'||a.startsWith('sign')){
   for(let i=0;i<2;i++)if(a==='sign'+i||(a==='both'&&!packet.rulings[i]))packet=issue(packet,i,limits[i])
   return council()
 }
 const endings={take0:'Your flame catches in the lighthouse mirror. A line of boats turns home with you.',take1:'The reed whistles once. White wings rise out of the fog and guide you through the shallows.',walk:'You take the long way home. At sunrise the stranger is still beside you.'}
 show(`<small>The estuary · Journey complete</small><h2>First light</h2><p class="story">${endings[a]}</p>${btn('return','Review the same quest')} ${btn('reset','Play again','primary')}`)
}
function fail(e){console.error(e);$('#notice').textContent='Could not verify this crossing. Check the file and try again.'}
$('#app').onclick=e=>{const a=e.target.closest('button')?.dataset.act;if(a)try{act(a)}catch(err){fail(err)}}
$('#app').onchange=e=>{limits[+e.target.dataset.index]=+e.target.value;council()}
$('#about').onclick=()=>$('dialog').showModal()
$('#open').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
   if(file.size>65536)throw Error('Oversize file')
   const incoming=JSON.parse(await file.text())
   const v=check(incoming)
   const same=packet&&check(packet).ref===v.ref
   if(same)incoming.rulings=incoming.rulings.map((r,i)=>r??packet.rulings[i])
   const merged=check(incoming)
   ids=merged.ids;packet={quest:incoming.quest,rulings:incoming.rulings}
   limits=merged.results.map((r,i)=>r?Number(r.limit):[2,1][i])
   council();$('#notice').textContent=same?'Same quest verified. Rulings combined.':'Quest verified. All supplied rules checked.'
 }catch(err){fail(err)}
}
intro()
