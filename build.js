import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const {outputFiles}=await build({entryPoints:['ui.js'],inject:['browser.js'],bundle:true,minify:true,write:false,
  alias:{'node:crypto':resolve('browser.js'),'node:buffer':resolve('browser.js')}})
const notices=['upstream/LICENSE-MIT',...['buffer','base64-js','ieee754','@noble/ed25519','@noble/hashes'].map(x=>'node_modules/'+x+'/LICENSE')].map(p=>p+'\n'+read(p,'utf8')).join('\n\n')
writeFileSync('The Lantern Crossing.html',read('page.html','utf8').replace('ART',()=>read('grove.png').toString('base64')).replace('NOTICES',()=>notices.replaceAll('&','&amp;').replaceAll('<','&lt;')).replace('SCRIPT',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
