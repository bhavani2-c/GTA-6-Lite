// Frame-accurate WebGL capture. Only the game canvas is recorded.
// Run from the project root with Playwright, Chromium and FFmpeg installed.
const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {build}=require('esbuild')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.resolve('../.pwtest')]}))
const [mode='proof',folder='.capture',range='']=process.argv.slice(2)
fs.mkdirSync(folder,{recursive:true})
const read=p=>fs.readFileSync(p,'utf8')
const dest=file=>path.join(folder,file)
const width=mode==='film'?2560:mode==='proof'?768:1280

async function run(){
  // Bind a deterministic director to the existing game loop in this copy only.
  const code=read('src/main.js')
    .replace('renderer.setAnimationLoop(draw)','window.director=director()')
    .replace('  cameras(dt,t,bob)','  if(!window.filmFrame)return\n  cameras(dt,t,bob)')
    .replace('  rearview(t)','  window.filmFrame()\n  if(cockpit)rearview(t)')
    .replace('  adapt(dt)','')
    .replace('soft?1152:1920', 'soft?1152:'+width)
    .replace('lighting.update(player.x,player.z,t)','lighting.update(player.x,player.z,t,true)')
    +'\n'+read('tools/film-light.js')+'\n'+read('tools/director.js')
  const {outputFiles}=await build({stdin:{contents:code,resolveDir:path.resolve('src')},
    plugins:[require('./lens.cjs')],bundle:true,minify:true,write:false,target:'es2022'})
  const page=read('index.html').split('<script>')[0]+'<script>'+outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script></body></html>'
  const browser=await chromium.launch({channel:'chromium',args:['--use-angle=metal','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try{
    const p=await browser.newPage({viewport:{width,height:width*9/16}})
    let error
    p.on('pageerror',e=>{error=e;console.error(e)})
    p.on('console',m=>{if(m.type()==='error'){error=m.text();console.error(error)}})
    await p.setContent(page)
    await p.waitForFunction(()=>!!window.director,null,{timeout:45000})
    const frame=async args=>{
      const s=await p.evaluate(args=>window.director.frame(...args),args)
      if(error)throw error
      if(s)return Buffer.from(s.split(',')[1],'base64')
    }
    if(mode==='heads'){
      for(let j=0;j<6;j++)fs.writeFileSync(dest('head'+j+'.jpg'),await frame(['heads',j,1,true]))
      return
    }
    if(mode==='film'){
      // Refuse a scaled-down render on unsupported hardware.
      if(width!==2560||await p.evaluate(()=>document.getElementById('world').width)!==width)throw Error('Expected 1440p source frames')
    }
    const cuts=await p.evaluate(()=>window.director.cuts)
    let frames=0
    for(const [name,n] of Object.entries(cuts)){
      const render=!range||range.split(',').includes(name)
      const video=render&&mode==='film'
      const out=video?spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
        '-vf','scale=1920:1080:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
        '-c:v','libx264','-threads','5','-preset','veryfast','-crf','14','-g','30',dest(name+'.mp4')],{stdio:['pipe','ignore','inherit']}):null
      const done=out?once(out,'exit'):null
      const stills=[0,Math.floor(n*.5),n-1]
      if(!render)await frame([name,-1,n,false])
      else for(let i=0;i<n;i++){
        if(!video&&!stills.includes(i))continue
        const jpg=await frame([name,i,n,true])
        if(video&&!out.stdin.write(jpg))await once(out.stdin,'drain')
        if(stills.includes(i))fs.writeFileSync(dest(name+'-'+stills.indexOf(i)+'.jpg'),jpg)
      }
      if(out){out.stdin.end();if((await done)[0])throw Error('Could not encode '+name)}
      frames+=n
      if(render)console.log(name,frames,await p.evaluate(()=>window.director.state()))
    }
    if(frames!==1200)throw Error('Expected 1,200 frames, got '+frames)
    fs.writeFileSync(dest('list.txt'),Object.keys(cuts).map(name=>"file '"+name+".mp4'").join('\n')+'\n')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
