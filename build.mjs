import {build} from 'esbuild'
import {readFileSync, writeFileSync, readdirSync} from 'node:fs'
const read = file=>readFileSync(file,'utf8')
const js = await build({entryPoints:['src/main.js'], platform:'browser', format:'iife',target:'es2022',bundle:true,minify:true,write:false,legalComments:'inline'})
const cast=Object.fromEntries(readdirSync('assets').filter(n=>/\.(webp|gz)$/.test(n)).map(n=>[n,readFileSync('assets/'+n).toString('base64')]))
const html=read('src/index.html').replace('/* STYLE */',()=>read('src/style.css'))
  .replace('/* APP */',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
  .replace('CAST_ASSETS',()=>JSON.stringify(cast))
  .replace('LICENSE_THREE',()=>read('node_modules/three/LICENSE'))
writeFileSync('index.html',html)
console.log('Built standalone index.html ('+Math.round(html.length/1024)+' KB)')
