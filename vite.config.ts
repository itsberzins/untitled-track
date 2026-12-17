import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export default defineConfig({
 base:'./',
 plugins:[tailwind(),{
  name:'notebook-offline-shell',
  generateBundle(_,bundle){
   const files=Object.keys(bundle).filter(f=>/^assets\/.*\.(js|css)$/.test(f))
   const version=createHash('sha256').update(files.join('|')).digest('hex').slice(0,12)
   const source=readFileSync('public/sw.js','utf8').replace('ut-static-v1-',`ut-static-${version}-`).replace("['./','./manifest.webmanifest'",JSON.stringify(files).slice(0,-1)+",'./','./manifest.webmanifest'")
   this.emitFile({type:'asset',fileName:'sw.js',source})
  }
 }]
})
