import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const {outputFiles}=await build({entryPoints:['ui.js'],inject:['browser.js'],bundle:true,minify:true,write:false,
  alias:{'node:crypto':resolve('browser.js'),'node:buffer':resolve('browser.js')}})
const notices=['upstream/LICENSE-MIT',...['buffer','base64-js','ieee754','@noble/ed25519','@noble/hashes'].map(x=>'node_modules/'+x+'/LICENSE')].map(p=>p+'\n'+read(p,'utf8')).join('\n\n')
writeFileSync('The Lantern Crossing.html',read('page.html','utf8').replace('ART',()=>read('grove.png').toString('base64')).replace('NOTICES',()=>notices.replaceAll('&','&amp;').replaceAll('<','&lt;')).replace('SCRIPT',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))

// Keep the standalone file, but send a small shell first on the web.
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
mkdirSync('dist',{recursive:true})
execFileSync('cwebp',['-quiet','-q','76','-resize','820','0','grove.png','-o','dist/grove.webp'])
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,12)
const js='game-'+hash(outputFiles[0].contents)+'.js'
writeFileSync('dist/'+js,outputFiles[0].contents)
const art='grove.webp?v='+hash(read('dist/grove.webp'))
const shell=read('page.html','utf8')
  .replace('data:image/png;base64,ART',art)
  .replace('<title>',`<link rel="preload" href="${js}" as="script"><title>`)
  .replace('NOTICES',()=>notices.replaceAll('&','&amp;').replaceAll('<','&lt;'))
  .replace('<script>SCRIPT</script>',`<script defer src="${js}"></script>`)
  .replace('aria-live="polite"></article>','aria-live="polite"><small>A quest for two Game Masters</small><h1>The Lantern<br>Crossing</h1><p>Preparing your crossing…</p><noscript>Enable JavaScript to play.</noscript></article>')
writeFileSync('dist/index.html',shell)
await build({entryPoints:['server.js'],platform:'node',format:'esm',bundle:true,outfile:'dist/server.mjs'})
