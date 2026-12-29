import {chromium} from 'playwright'
import {play,issue,check,paths,energy,move} from './engine.js'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
for(const a of paths[0])for(const b of paths[1])for(const c of paths[2]){
 const ids=[a,b,c],q=play(ids)
 const {results}=check(issue(issue(q,0,2),1,1))
 assert.equal(results[0].reward!=='none',ids.reduce((s,id)=>s+energy(id),0)>=2)
 assert.equal(results[1].reward!=='none',ids.some(id=>move(id).category==='Control'))
 assert.throws(()=>check({...play(ids),rulings:issue(q,0,1).rulings}))
}
const b=await chromium.launch({channel:'chrome'})
try{
 const fresh=async(width=1250)=>{
 const p=await b.newPage({viewport:{width,height:850}})
 p.setDefaultTimeout(3500)
 p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,300)))
 await p.goto(pathToFileURL('The Lantern Crossing.html').href)
 return p
 }
 const click=async(p,a)=>p.locator('[data-act='+a+']').click()
 const load=async(p,q)=>{
 await p.locator('#file').setInputFiles({name:'quest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(q))})
 await p.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
 }
 async function save(p){
 const [d]=await Promise.all([p.waitForEvent('download'),click(p,'save')])
 const file=JSON.parse(readFileSync(await d.path()))
 check(file)
 return file
 }
 const p=await fresh()
 await p.screenshot({path:'preview.jpg'})
 for(const a of ['start','pick0','pick0','pick0'])await click(p,a)
 const q=await save(p),replies=[]
 for(const i of [0,1]){
 const g=await fresh(390)
 await load(g,q);await click(g,'sign'+i)
 assert(await g.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
 replies.push(await save(g))
 }
 for(const r of replies)await load(p,r)
 await p.locator('[data-act=world]').waitFor()
 const combined=await save(p)
 assert.deepEqual(check(combined).results.map(x=>x.reward),['flame','reed'])
 writeFileSync('Sample crossing.json',JSON.stringify(combined,null,2))
 await p.screenshot({path:'rulings.jpg',fullPage:true})
 await click(p,'world');await click(p,'take1');await click(p,'return')
 await p.locator('select').first().selectOption('3');await click(p,'sign0')
 assert.equal(check(await save(p)).results[0].reward,'none')
 const bad=structuredClone(q);bad.quest[0].value.data.$bytes='AAAA'
 const h=await fresh()
 await load(h,bad)
 assert.match(await h.locator('#notice').innerText(),/Could not verify/)
 const n=await fresh()
 await load(n,issue(play(paths.map(x=>x[1])),1,1))
 await click(n,'both')
 await click(n,'world')
 console.log('PASS: eight routes, independent rulings, browser ↔ Node, rule change, tampering, mismatched quest, third world')
}finally{await b.close()}
