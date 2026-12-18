// Optional browser regression and visual tests. Run from the project directory.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,__dirname+'/../.pwtest']}))
const assert=require('node:assert/strict')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(__dirname+'/index.html').href
;(async()=>{
 const name=process.argv[2]||'play'
 const browser=await chromium.launch({channel:'chromium',args:['--use-angle=metal','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 try{
 const width=+process.env.W||(name==='seaclip'?1280:1920)
 const p=await browser.newPage({viewport:{width,height:width*9/16}})
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,1200))})
 p.on('pageerror',error=>{errors.push(error);console.log('error',error.message,error.stack)})
 const start=Date.now()
 if(name==='docs'){
   const fs=require('node:fs')
   const doc=fs.readFileSync('README.md','utf8')
   const titles=Array.from(doc.matchAll(/<img src="([^"]+)"/g),m=>m[1])
   await p.goto(new URL('previews/compare.html',url).href)
   await p.setContent('<base href="'+new URL('.',url).href+'"><body style="margin:0">'+
     titles.map(t=>'<img src="'+t+'" style="display:block;max-width:100%">').join('')+'</body>')
   await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
   await p.locator('img').first().screenshot({path:join(tmpdir(),'od-banner.png')})
   assert.equal(errors.length,0)
   console.log('README media loaded',titles.length)
   return
 }
 if(name==='compare'){
   await p.goto(new URL('previews/compare.html',url).href)
   const buttons=await p.locator('nav button').all()
   assert.equal(buttons.length,7)
   for(const b of buttons){
     await b.click()
     await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
     assert.equal(await p.locator('nav [aria-pressed="true"]').textContent(),await b.textContent())
   }
   await buttons[0].click()
   await p.locator('input').press('ArrowRight')
   assert.equal(await p.locator('input').inputValue(),'36')
   await p.waitForTimeout(254)
   await p.screenshot({path:join(tmpdir(),'ocean-compare.jpg'),quality:92})
   assert.equal(errors.length,0)
   console.log('All seven pairs loaded and divider moved.')
   return
 }
 if(['residents','city','route','coupe','gait','detail','signals','follow','town','collision','beach','flight','journey','review','swimming','chase','patrol','harbor','escape','recovery','seaclip','newclip'].includes(name)){
   const {build}=require('esbuild'),fs=require('node:fs')
   const source=fs.readFileSync('src/main.js','utf8')+
   `
window.stage=(x,z,a,ride=false,seat=false,angle=.031)=>{
  keys={};motor.park();driving=ride;cockpit=seat
  thirdPerson=${name==='follow'||name==='route'||name==='coupe'||['town','collision','beach','review','journey','swimming','chase','patrol','harbor','escape','recovery','seaclip','newclip'].includes(name)}
  if(ride){cp.set(x,0,z);car.root.rotation.y=a}
  else {walker.reset(x,z,a+Math.PI);yaw=a;pitch=angle;prevAxis='';lastLook=0}
  first=true;mounting=0
}
window.details=()=>({swim:walker.avatar.swim,effort:walker.avatar.effort,surface:walker.avatar.surface,eye:camera.position.toArray(),flight:flight.aboard,inCabin:flight.cockpit,alt:flight.pos.y,carY:cp.y,transfer:!!transfer,door:car.doors[-1].pivot.rotation.y,action:action.active?.type,cash:action.money,yaw,run:walker.avatar.run,air:walker.avatar.air,ground:walker.avatar.ground,damage:motor.damage,impact:residents.filter(n=>n.impact).length})
window.patrolReport=(n)=>events.report(n)
window.gameTrack=async()=>{
  sound.unlock()
  await sound.ctx.resume()
  const output=sound.ctx.createMediaStreamDestination()
  sound.master.connect(output)
  return output.stream.getAudioTracks()[0]
}
window.impactTime=()=>residents[0].impact?.t??-1
window.patrolState=()=>{
 const pos=driving?cp:walker.pos,stat=p=>({x:+p.x.toFixed(1),z:+p.z.toFixed(1),d:+Math.hypot(p.x-pos.x,wrap(p.z-pos.z)).toFixed(1),pace:+p.pace.toFixed(2),ang:+((p.a??p.yaw)%6.28).toFixed(2)})
 return {heat:events.police.heat,held:events.police.held,search:events.police.searching,
  player:[+pos.x.toFixed(2),+pos.z.toFixed(2)],cars:fleet.units.filter(q=>q.response).map(stat),
  cops:residents.filter(p=>p.assignment).map(stat)}
}
window.checkLights=()=>{
  cp.x=4.76
  const stats=fleet.moving.map(q=>({start:q.odometer,stopped:0,restarted:false}))
  for(let i=0;i<1600;i++){
    fleet.tick(.05,i*.05,cp,car,true)
    fleet.moving.forEach((q,k)=>{
      const s=stats[k]
      if(q.pace<.08)s.stopped++
      if(s.stopped&&q.pace>3)s.restarted=true
      s.travel=Math.round(q.odometer-s.start)
    })
  }
  return stats.map(s=>[s.travel,Math.round(s.stopped/20),s.restarted])
}
window.cab=()=>{const q=fleet.moving.find(v=>v.style===3);q.speed=q.pace=0;return {x:q.x,z:q.z,a:q.a}}
window.state=()=>({x:cp.x,z:cp.z,a:car.root.rotation.y,s:motor.speed,wx:walker.pos.x,wz:walker.pos.z,count:fleet.moving.length,red:car.red,walking:!driving,visible:renderer.info.render.calls})
window.followState=()=>{
  const a=walker.avatar
  return {yaw:a.yaw,walk:a.walk,run:a.run,stride:a.stride,ground:a.ground,
    thirdPerson,eye:camera.position.toArray(),distance:camera.position.distanceTo(walker.pos)}
}
window.testWalker=()=>({x:residents[1].x,z:residents[1].z})
window.positionForReview=(id,dx,dz)=>{
      const p=residents[id]
      thirdPerson=false;p.range=0
      walker.pos.set(p.x+dx,0,p.z+dz)
      yaw=Math.atan2(dx,dz);pitch=-.266
      p.yaw=yaw-.45
      first=true
    }`
   const bundle=await build({stdin:{contents:source,resolveDir:__dirname+'/src'},bundle:true,minify:true,write:false,target:'es2022'})
   const app=fs.readFileSync('index.html','utf8').split('<script>')[0]+'<script>'+bundle.outputFiles[0].text+'<'+ '/script></body></html>'
   await p.setContent(app)
 }else await p.goto(url,{timeout:80000})
 await p.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:60000})
 console.log('Capture folder',process.env.OUT||tmpdir())
 const shot=async key=>{await p.screenshot({path:join(process.env.OUT||tmpdir(),'ocean-'+key+'.jpg'),quality:96,timeout:60000})}
 const key=(k)=>p.keyboard.press(k)
 const wait=ms=>p.waitForTimeout(ms)
 const info=()=>p.evaluate(()=>['speed','gear','prompt','line','exit','station'].map(s=>[s,document.getElementById(s).innerText,document.getElementById(s).hidden]))
 console.log('render',Date.now()-start)
 await wait(525)
 await shot(name)
 if(name==='play'||name==='check'){
   await key('c');await wait(432);await shot('interior')
   await key('r');await wait(323);console.log('radio',await info())
   await key('f');await wait(2525);await shot('walk')
   assert(await p.locator('#jump').isVisible());console.log('Walking',await info())
   await key('f');await wait(2560);assert(await p.locator('#prompt').isVisible())
   await key('e');await wait(1591);await shot('chat')
   assert.equal(await p.locator('#name').textContent(),'Milo');console.log('First line',await info())
   await key('e');await wait(420);console.log('Second line',await info())
   await p.locator('#choices button').first().click({timeout:2400})
   await wait(440);console.log('Third line',await info());await shot('chat2')
   await key('Escape');await wait(530)
   await key('c');await wait(250)
   await p.keyboard.down('w');await wait(2400);assert(+await p.locator('#speed').textContent()>8);console.log('cruising',await info())
   await key('f');await wait(157);await shot('cruise')
   await p.keyboard.down('a');await p.keyboard.down('Space');await wait(697)
   await p.keyboard.up('w');await p.keyboard.up('a');await wait(1777);await p.keyboard.up('Space')
   await shot('drift');await p.keyboard.down('s');await wait(935);assert.equal(await p.locator('#gear').textContent(),'R');console.log('reverse',await info())
   await p.keyboard.up('s');await key('h');await wait(234);await shot('controls');await key('Escape')
 }
 if(name==='hands'||name==='faces'){
   await key('c');await wait(346);await shot('palm')
   await p.mouse.move(500,351);await p.mouse.down();await p.mouse.move(488,412,{steps:8});await p.mouse.up()
   await wait(333);await shot('grip')
   await p.keyboard.down('d');await wait(456);await shot('steer');await p.keyboard.up('d')
   await key('f');await wait(2525);await shot('stroll')
   await key('f');await wait(2510);await key('e');await wait(1308);await shot('close')
 }
 if(name==='radios'){

   for (const item of ['Neon Tide','Palm Funk','Afterglow','Radio off']){
     await key('r');await wait(600)
     assert.equal(await p.locator('#station span').textContent(),item)
   }
   await key('m');await key('m')
   await p.keyboard.down('d');await p.keyboard.down('w');await wait(642);await p.keyboard.up('w');await p.keyboard.up('d')
   await p.keyboard.down('Space');await wait(880);await p.keyboard.up('Space');await wait(354)
   await shot('curb');console.log('curb',await info());await key('e');await wait(1205);await shot('curbChat');assert(await p.locator('#dialogue').isVisible())
   await key('Escape');await wait(500)
   await p.setViewportSize({width:1200,height:900})
   await wait(325);console.log('16:9 resize',await p.locator('#view').boundingBox())
 }
 if(name==='residents'){
   await key('f');await wait(2525)
   const stage=async(id,capture,dx,dz,dialog=true)=>{
     await p.evaluate(({id,dx,dz})=>window.positionForReview(id,dx,dz),{id,dx,dz})
     await wait(572);await shot(capture)
     if(dialog){
      await key('e');await wait(1250);await shot(capture+'Chat')
      console.log(capture,await p.locator('#name').textContent())
      await key('Escape');await wait(252)
     }
   }
   await stage(1,'tourist',-.51,2.37)
   await stage(4,'bench',-2.29,1.2)
   await stage(2,'skater',-1.22,1.92)
   await stage(6,'cafe',1.75,-1.23)
 }
 if(name==='city'){
   const stage=async (capture,...args)=>{
     await p.evaluate(args=>window.stage(...args),args)
     await wait(362);await shot(capture)
   }
   await stage('junction',2,-59,0,true)
   await stage('side',-16,-85.94,Math.PI/2,true)
   await stage('middle',-72,-11,0,true)
   await stage('market',-76,-17,1.02)
   await stage('insideMarket',-90,-28.65,1.47,false,false,-.075)
   await stage('cinema',-160,-122,-1.125,false,false,.21)
   await stage('nowshowing',-145,-130.845,-Math.PI/2,false,false,.043)
   await stage('theater',-136,-136,-Math.PI/2,false,false,.148)
   await stage('gardens',-136,176,-1.24,false,false,.065)
   await stage('harbor',-228,-19,0,true)
   await stage('pier',-239.25,-48,1.524)
   await stage('courts',-162.18,70.15,1.06)
   await stage('beach',18,-34,-1.68,false,false,-.16)
   await stage('street',-82,5.5,.19,false,false,-.033)
   console.log(await p.evaluate(()=>window.state()))
 }
 if(name==='signals'){
   const stats=await p.evaluate(()=>window.checkLights())
   console.log('Metres, seconds stopped, restarted',stats)
   assert(stats.length===22&&stats.every(s=>s[0]>80))
   assert(stats.filter(s=>s[1]>1&&s[2]).length>9)
 }
 if(name==='detail'){
   await key('u')
   const stage=async (capture,x,z,dx,dz,lens=-.138)=>{
     await p.evaluate(args=>window.stage(...args),[x+dx,z+dz,Math.atan2(dx,dz),false,false,lens])
     await wait(310);await shot(capture)
   }
   await stage('sedan',-69.082,-40,-3.67,-4.58)
   await stage('suv',-78.91,-52.02,3.8,4.7)
   await stage('sports',-4.918,-247,4.02,4.07)
   await stage('tail',-4.918,-247,3.86,-4.41)
   await stage('avenue',-62.52,-37,-13.32,9.35,.221)
   await stage('corner',-51,-73,9,-15,.21)
   await stage('shops',-62.5,-30,-6.24,7.84,.083)
   await stage('storefront',-6,-9,10.14,7.84,.151)
   const q=await p.evaluate(()=>window.cab())
   await stage('cab',q.x,q.z,4*Math.cos(q.a)-4.62*Math.sin(q.a),-4.62*Math.cos(q.a)-4*Math.sin(q.a))
 }
 if(name==='route'){
   await p.evaluate(()=>window.stage(1.97,-65,0,true,true))
   await p.keyboard.down('w');await wait(1290);await p.keyboard.up('w')
   await p.waitForFunction(()=>window.state().z<-75.4,null,{timeout:8000})
   await p.keyboard.down('a')
   await p.waitForFunction(()=>window.state().a>1.26,null,{timeout:5000})
   await p.keyboard.up('a');await wait(510);console.log('turn',await p.evaluate(()=>window.state()))
   await p.keyboard.down('w');await wait(2100);await p.keyboard.up('w')
   const drive=await p.evaluate(()=>window.state());console.log('side street',drive);await shot('turn')
   assert(drive.x< -12&&Math.abs(drive.z+84)<6)
   await p.evaluate(()=>window.stage(-237,-48,Math.PI/2))
   await p.keyboard.down('Shift');await p.keyboard.down('w');await wait(3500);await p.keyboard.up('w');await p.keyboard.up('Shift')
   await shot('pierwalk');console.log('pier',await p.evaluate(()=>window.state()))
   assert((await p.evaluate(()=>window.state())).wx< -245)
   await p.evaluate(()=>window.stage(-79.1,-28.86,Math.PI/2))
   await p.keyboard.down('Shift');await p.keyboard.down('w');await wait(4050);await p.keyboard.up('w');await p.keyboard.up('Shift')
   await shot('aisle');const foot=await p.evaluate(()=>window.state())
   console.log('market',foot)
   assert(foot.wx< -90,'Walk into the central aisle')
   await p.evaluate(()=>window.stage(-144,-130.845,-Math.PI/2,false,false,.162))
   await p.keyboard.down('Shift');await p.keyboard.down('w');await wait(3200);await p.keyboard.up('w');await p.keyboard.up('Shift')
   const hall=await p.evaluate(()=>window.state());console.log('cinema',hall.wx,hall.wz)
   assert(hall.wx> -136,'Walk through the doors into the auditorium')
   await shot('cinemawalk')
 }
 if(name==='coupe'){
   await p.evaluate(()=>window.stage(-7.05,-28.33,-1.57,false,false,-.279))
   await wait(388);await shot('door')
   await key('f');await wait(3570);await shot('redchase')
   let state=await p.evaluate(()=>window.state())
   console.log('switched',state);assert(state.red&&!state.walking)
   await key('c');await wait(482);await shot('redseat')
   await p.keyboard.down('a');await p.keyboard.down('w');await wait(630)
   await p.keyboard.up('a');await wait(357);await shot('redturn')
   state=await p.evaluate(()=>window.state()); console.log('pulling out',state)
   assert(state.s>2.5&&state.z>-26,'Coupe should pull out into a lane')
   await p.keyboard.up('w');await p.keyboard.down('Space');await wait(1497);await p.keyboard.up('Space')
   await key('f');await wait(2525);await shot('redexit')
   await p.evaluate(()=>window.stage(4.63,6.21,1.7))
   await wait(375);await key('f');await wait(3570)
   state=await p.evaluate(()=>window.state())
   console.log('back',state);assert(!state.red&&!state.walking)
 }
 if(name==='gait'){
   await key('f');await wait(2525)
   await p.evaluate(()=>window.stage(5.61,-10,-1.57,false,false,-.236))
   await key('u')
   for(let n=0;n<7;n++){
     await p.evaluate(()=>{const p=window.testWalker();window.stage(p.x-3.8,p.z,-Math.PI/2,false,false,-.21)})
     await shot('steps'+n)
   }
 }
 if(name==='map'){
   await key('n');await wait(370);await shot('atlas')
   await p.locator('#destinations button').nth(2).click()
   await wait(450);await shot('nav')
   assert.equal(await p.locator('#destName').textContent(),'Collins Market')
   await key('n');await wait(350);await shot('routed')
   await key('Escape');await key('f');await wait(2525)
   await key('n');await wait(230);await shot('footmap')
   await key('9');await wait(500)
   assert.equal(await p.locator('#destName').textContent(),'Parked car')
   await key('h');await wait(261);await shot('help')
   await key('Escape')
 }
 if(name==='speed'){
   await key('c');await p.keyboard.down('w')
   await wait(3670);await shot('fast');console.log('mph',await p.locator('#speed').textContent())
   await p.keyboard.up('w')
   await p.mouse.move(600,301);await p.mouse.down();await p.mouse.move(583,487,{steps:7});await p.mouse.up()
   await wait(231);await shot('fastdown')
 }
 if(name==='walkclip'||name==='newclip'||name==='seaclip'){
   if(name==='seaclip'){
     await p.evaluate(()=>window.stage(7.34,5.92,0,false,false,.047))
     await wait(660)
   }
   if(name==='walkclip'){await key('f');await wait(2525)}
   await p.evaluate(async audio=>{
     const stream=document.getElementById('world').captureStream(30)
     if(audio)stream.addTrack(await window.gameTrack())
     const mimeType='video/webm;codecs=vp8'+(audio?',opus':'')
     const chunks=[],rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:12500000})
     rec.ondataavailable=e=>chunks.push(e.data)
     window.endClip=()=>new Promise(resolve=>{
       rec.onstop=()=>{
         stream.getTracks().forEach(t=>t.stop())
         const out=new FileReader();out.onload=()=>resolve(out.result.split(',')[1])
         out.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
       }
       rec.stop()
     })
     rec.start()
   },name==='seaclip')
   const dragView=async(dx,dy,n)=>{
     await p.mouse.move(885,328);await p.mouse.down()
     await p.mouse.move(885+dx,328+dy,{steps:n});await p.mouse.up()
   }
   if(name==='seaclip'){
     const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
     await wait(345);await key('j')
     await p.waitForFunction(()=>window.patrolState().heat===1)
     await wait(606)
     await down('Shift');await down('d');await wait(2020)
     await down('b');await wait(2720);await up('b')
     await p.waitForFunction(()=>window.details().swim>.99,null,{timeout:13000})
     await wait(2280)
     await up('d');await up('Shift');await wait(846)
     await p.mouse.wheel(0,-172);await wait(291)
     await down('b');await wait(1054)
     await down('w');await wait(2309)
     await up('w');await up('b')
     await p.evaluate(()=>{window.patrolReport(0);window.stage(2,-130,0,true)})
     await wait(248)
     await p.evaluate(()=>window.patrolReport(1))
     await wait(748);await down('w');await wait(1017)
     await down('b');await wait(3047)
     await up('w');await down('Space');await wait(1152)
     await up('Space');await up('b')
     await wait(869)
   }else if(name==='newclip'){
     const location=async(x,z,a,angle=.012)=>{
       await p.evaluate(args=>window.stage(...args),[x,z,a,false,false,angle])
       await wait(281)
     }
     await wait(369);await key('f');await wait(2618)
     await p.keyboard.down('w');await wait(2820)
     await p.keyboard.down('Shift');await wait(1212)
     await p.keyboard.up('w');await p.keyboard.down('d');await wait(1265)
     await key('Space');await wait(930)
     await p.keyboard.up('Shift');await wait(696);await p.keyboard.up('d');await wait(351)
     await location(28.82,16.59,.11,.093)
     await p.keyboard.down('w');await wait(3322);await p.keyboard.up('w')
     await location(33.47,-1.28,-1.17)
     await key('x');await wait(2736);await key('Escape')
     await location(-66.33,-5.32,-Math.PI/2)
     await p.keyboard.down('w');await wait(3495);await p.keyboard.up('w')
     await location(-58.6,-32,-Math.PI/2)
     await key('x');await wait(1736);await key('Escape')
     await location(24.97,56.72,-1.195,.14)
     await wait(505);await key('f');await wait(3040)
     await p.keyboard.down('w');await wait(1828)
     await p.keyboard.down('a');await wait(733);await p.keyboard.up('a')
     await wait(2000);await p.keyboard.up('w')
   }else{
   await wait(344)
   await p.keyboard.down('w');await wait(4720)
   await dragView(-73,0,16)
   await p.keyboard.down('Shift');await wait(2224)
   await p.keyboard.up('Shift');await wait(415)
   await key('c');await wait(1840);await key('c');await wait(648)
   await p.keyboard.up('w');await wait(252)
   await dragView(-393,-7,45)
   await p.keyboard.down('d');await wait(2133);await p.keyboard.up('d')
   await wait(465)
   }
   const clip=await p.evaluate(()=>window.endClip())
   require('node:fs').writeFileSync(join(tmpdir(),name==='seaclip'?'ocean-surf.webm':name==='newclip'?'ocean-citylife.webm':'ocean-walk.webm'),Buffer.from(clip,'base64'))
 }
 if(name==='walk'){
   await key('c');await wait(240)
   await key('f');await wait(2525)
   const btn=p.locator('#changeCamera')
   const checkMode=async text=>assert.equal(await btn.locator('span').textContent(),text)
   await checkMode('First person');await shot('onfoot')
   await key('c');await wait(388);await checkMode('Third person');await shot('pov')
   await btn.click();await wait(356);await checkMode('First person')
   await key('f');await wait(2525);await checkMode('Camera');await key('e');await wait(740);assert.equal(await p.locator('#name').textContent(),'Milo')
   await key('Escape');await wait(662);await shot('afterchat')
   await checkMode('Camera');await shot('afterwalk')
   await key('f');await wait(2525);await checkMode('First person')
   await p.keyboard.down('w');await wait(2431);await shot('takeastep')
   await p.keyboard.down('Shift');await wait(1426);await shot('running')
   await p.keyboard.up('Shift');await p.keyboard.up('w')
   await wait(567)
   await p.mouse.move(1284,325);await p.mouse.down();await p.mouse.move(495,340,{steps:17});await p.mouse.up()
   await wait(350);await shot('around')
   await p.mouse.wheel(0,-390);await wait(557);await shot('zoom')
   await key('c');await wait(380);await checkMode('Third person');await shot('backpov')
   await key('c');await key('h');await wait(360);await shot('walkkeys')
 }
 if(name==='follow'){
   const state=()=>p.evaluate(()=>window.followState())
   const stage=async(x,z,a,angle=0)=>{
     await p.evaluate(args=>window.stage(...args),[x,z,a,false,false,angle])
     await wait(494)
   }
   await stage(8.51,-21,0)
   const begin=await state()
   await p.keyboard.down('w');await wait(1362);await shot('promenade')
   const walking=await state();assert(walking.stride>begin.stride+4&&walking.walk>.8&&walking.run<.01)
   await p.keyboard.down('Shift');await wait(1624);await shot('sprint')
   const run=await state();assert(run.run>.95)
   await p.keyboard.up('Shift');await p.keyboard.up('w');await wait(589)
   await p.keyboard.down('s');await wait(940);await shot('return')
   const back=await state();assert(Math.cos(back.yaw)>.96)
   await p.keyboard.up('s');await wait(720)
   await stage(-94.86,-28.86,Math.PI/2);await shot('inmarket')
   await stage(-132.26,-130.845,-Math.PI/2);await shot('incinema')
   await stage(-249.3,-48,Math.PI/2);await shot('onpier')
   await stage(24,-34,-Math.PI/2);await shot('onsand')
   await stage(-141.7,-132,-Math.PI/2);await shot('outfront')
   await stage(-10.47,-19.9,-Math.PI/2);await shot('bywall')
   const wall=await state();assert(wall.eye[0]>-11.501)
   await stage(4.48,6.2,-Math.PI/2);await shot('bycar')
   const car=await state();assert(car.eye[1]>1.57)
   console.log({walking,run,back,wall,car})
 }
 const stage=async(x,z,a,ride=false,seat=false,angle=0)=>{
  await p.evaluate(args=>window.stage(...args),[x,z,a,ride,seat,angle]);await wait(449)
 }
 const state=()=>p.evaluate(()=>({...window.state(),...window.details()}))
 const hold=async(k,n)=>{await p.keyboard.down(k);await wait(n);await p.keyboard.up(k)}
 const pursuit=()=>p.evaluate(()=>window.patrolState())
 const report=n=>p.evaluate(n=>window.patrolReport(n),n)
 if(name==='chase'){
   await stage(6.86,5.9,0)
   await key('g');await wait(385);assert.equal((await pursuit()).heat,0)
   await key('Escape')
   await key('j')
   await p.waitForFunction(()=>window.patrolState().cars.length>0,null,{timeout:4200})
   const first=await pursuit()
   console.log('Initial response',first)
   assert.equal(first.heat,1)
   assert(first.cars.length===1)
   await p.keyboard.down('w');await p.keyboard.down('b')
   for(const n of [1,2,3,4,5]){
     await wait(784);await shot('footchase'+n)
     console.log('chase',n,await pursuit())
   }
   await p.keyboard.up('w')
   assert((await pursuit()).cars[0].d<first.cars[0].d)
   await p.waitForFunction(()=>window.patrolState().held,null,{timeout:13500})
   await wait(523);await shot('warning')
   console.log('caught',await pursuit())
   await p.keyboard.up('b');await wait(2132)
   assert.equal((await pursuit()).heat,0)
   assert.equal((await pursuit()).held,false)
   await hold('w',753);await shot('released')
 }
 if(name==='harbor'){
   for(const z of [-48,-241]){
     await stage(-264.796,z-.922,0)
     await key('x');await wait(828)
     assert.equal((await state()).action,'sit','Bench on pier '+z)
     await shot('dockseat'+z)
     await key('x')
     await stage(-267.83,z,Math.PI/2)
     await key('x');await wait(600)
     assert.equal((await state()).action,'fish','Casting from pier '+z)
     await key('Escape')
   }
   await stage(-257.071,-47.5,.048);await shot('yachts')
   await stage(-146.218,-32.342,-1.88);await shot('patrol-detail')
   await stage(-145.355,-134.841,-Math.PI/2,false,false,-.266);await shot('mirage')
   await stage(-144,-141.155,-Math.PI/2)
   await p.keyboard.down('w')
   try{
     await p.waitForFunction(()=>window.state().wx> -138,null,{timeout:8000})
   }finally{
     await p.keyboard.up('w');console.log('North entrance',await state())
     await shot('north-aisle')
   }
 }
 if(name==='patrol'){
   await stage(2,6.2,0,true)
   await report(1)
   await wait(424)
   const first=await pursuit();console.log('Cruiser',first)
   await p.keyboard.down('w');await p.keyboard.down('b')
   for(let i=0;i<6;i++){
     await wait(696);await shot('auto'+i)
     console.log('moving',await pursuit())
   }
   await p.keyboard.up('w')
   await p.keyboard.down('Space');await wait(2907);await p.keyboard.up('Space')
   console.log('Brake',await pursuit())
   await shot('carstop')
   await p.waitForFunction(()=>window.patrolState().held,null,{timeout:15000})
   await shot('pulledover')
   await p.keyboard.up('b');await wait(2300)
   assert.equal((await pursuit()).heat,0)
 }
 if(name==='escape'){
   await stage(7.34,5.92,-Math.PI/2)
   await key('j');await p.waitForFunction(()=>window.patrolState().heat===1)
   await wait(527);await shot('recoil')
   await p.keyboard.down('Shift');await p.keyboard.down('w')
   for(let n=0;n<6;n++){
     await wait(1515);await shot('escape'+n)
     console.log('crossing',n,await pursuit())
   }
   await p.waitForFunction(()=>window.details().swim>.989,null,{timeout:7000})
   await p.keyboard.up('w');await p.keyboard.up('Shift')
   await p.keyboard.down('b');await wait(1009)
   await shot('lost')
   await p.waitForFunction(()=>window.patrolState().heat===0,null,{timeout:14500})
   console.log('escaped',await pursuit())
   assert(!(await pursuit()).held)
   await p.keyboard.up('b');await shot('clear')
 }
 if(name==='recovery'){
   await stage(-2.2,4.74,-Math.PI/2,true)
   await p.keyboard.down('w')
   await p.waitForFunction(()=>window.impactTime()>0,null,{timeout:4500})
   await p.keyboard.up('w')
   await p.evaluate(()=>window.stage(8.7,8.1,.23,false,false,.295))
   assert((await pursuit()).heat>=1)
   await report(1)
   for(const [i,t] of [.28,.86,1.3,1.82,2.31,2.82].entries()){
     await p.waitForFunction(t=>window.impactTime()>=t||window.impactTime()===-1,t,{timeout:1700})
     await shot('recovery'+i)
     if(i===1){
       await p.waitForFunction(()=>window.patrolState().cars.length===2,null,{timeout:2200})
       console.log('backup',await pursuit())
       assert((await pursuit()).heat>=2)
     }
   }
   await wait(825)
   assert.equal((await state()).impact,0)
   // The officer may have reached the stationary observer by now.
   await report(0);await wait(581);assert.equal((await pursuit()).heat,0)
 }
 if(name==='swimming'){
   await stage(33.37,6,-Math.PI/2)
   await p.keyboard.down('Shift');await p.keyboard.down('w')
   await wait(1643);await shot('swade')
   await wait(2580);await shot('entersea')
   await wait(1961);await shot('crawl')
   console.log('Freestyle',await state())
   assert((await state()).swim>.995,'water entry')
   assert((await state()).effort>.95)
   await key('c');await wait(1100);await shot('seapov')
   for(let i=0;i<3;i++){await wait(166);await shot('spray'+i)}
   const pov=await state()
   assert(pov.eye[1]>pov.surface+.055,'camera submerged')
   await key('c')
   await p.keyboard.up('w');await p.keyboard.up('Shift');await wait(1697);await shot('tread')
   const idle=await state()
   console.log('Treading water',idle)
   assert(idle.effort<.1&&idle.swim>.99)
   await p.mouse.move(1450,435);await p.mouse.down()
   await p.mouse.move(664,419,{steps:24});await p.mouse.up()
   await wait(585);await shot('facewater')
   await p.keyboard.down('w');await p.keyboard.down('Shift')
   await wait(1647);await shot('shoreward')
   await wait(2208);await shot('shallow')
   await p.waitForFunction(()=>window.state().wx<34,null,{timeout:14000})
   await p.keyboard.up('w');await p.keyboard.up('Shift');await wait(506)
   console.log('Walk out',await state());await shot('dryland')
   assert.equal((await state()).swim,0)
   await stage(64.48,-27,0)
   await p.keyboard.down('w');await wait(1245);await shot('swimcoast')
   await p.mouse.move(1450,418);await p.mouse.down()
   await p.mouse.move(1060,382,{steps:8});await p.mouse.up()
   await wait(317);await shot('swimside')
   await p.keyboard.up('w')
 }
 if(name==='journey'){
   await stage(8.84,8.14,0)
   await hold('w',1003)
   await hold('d',1550)
   const turned=await state();console.log('Turn',turned)
   assert(Math.abs(turned.yaw+Math.PI/2)<.21)
   await key('Space');await wait(434)
   assert((await state()).ground>.91,'jump apex')
   await wait(719);assert((await state()).ground<.2,'touchdown')
   await stage(6.8,5.83,0)
   await key('e');await wait(853);assert.equal(await p.locator('#name').textContent(),'Milo')
   await key('Escape');await wait(440);await key('g');await wait(573);await shot('scold')
   await key('Escape');await key('j');await wait(409);await shot('react')
   assert((await state()).impact>=1)
   await key('Escape');await stage(10.91,-45.83,-Math.PI/2)
   await key('x');await wait(760);await shot('parkseat')
   await key('Escape');await stage(-209.5,-35.7,-Math.PI/2)
   await key('x');await wait(600);await shot('closet')
   await stage(-142,-32,-Math.PI/2)
   await shot('policecar')
   await stage(30.06,13,.36)
   await shot('beachgoers')
   await stage(31.72,28,.58)
   await shot('beachgoers2')
   await stage(27.8,2.35,0)
   await hold('w',2951);await shot('stairs')
   console.log('stairs',await state())
 }
 if(name==='review'){
   await key('f');await wait(1115);await shot('outnow');await wait(1505)
   await stage(10.89,-45.83,-Math.PI/2);await key('x');await wait(876);await shot('benchnow');await key('x')
   await stage(-145.14,-36.15,-2.94,false,false,.078);await shot('unit')
   await stage(-143.64,-27.37,2.53,false,false,-.082);await shot('patrolnow')
   await stage(-145.6,-32.9,-1.4,false,false,.189);await shot('stationnow')
   await stage(25.46,56.34,-1.09,false,false,.131);await shot('cabin')
   await stage(25.64,52.92,-2.51,false,false,.196);await shot('cabin2')
   await stage(7.81,-13.64,0);await p.mouse.wheel(0,-606);await wait(740);await shot('locks')
   await key('l');await p.mouse.move(1284,325);await p.mouse.down();await p.mouse.move(495,331,{steps:17});await p.mouse.up()
   await wait(317);await shot('laughnow')
   await key('Escape');await key('v');await wait(779);await shot('wavenow')
 }
 if(name==='town'){
   for(const [x,z,label] of [[-62.5,-5.32,'grocery'],[-62.5,-32,'fitness'],[-62.5,-58.68,'hotel'],[-140.5,-32,'police'],[-218.5,-32,'home'],[-218.5,-5.32,'tackle'],[-140.5,72,'home2']]){
     await stage(x-4.1,z,-Math.PI/2)
     await shot(label+'out')
     await p.keyboard.down('Shift');await hold('w',label==='fitness'?1970:2350);await p.keyboard.up('Shift')
     await wait(353);await shot(label)
     const data=await state()
     console.log(label,data.wx,data.wz)
     assert(data.wx>x+3,label+' doorway')
     if(!label.startsWith('home')){
       await key('x');await wait(664);await shot(label+'action')
       const s=await state();console.log(s.cash,s.action)
       await key('Escape')
     }
   }
   await stage(-215.42,-28.9,-Math.PI/2)
   await key('x');await wait(822);await shot('sit2');assert.equal((await state()).action,'sit')
   await key('x')
 }
 if(name==='flight'){
   await stage(24.92,55,-Math.PI/2);await shot('helipad')
   await key('f')
   await p.waitForFunction(()=>window.details().alt>12,null,{timeout:10000})
   const chase=await state()
   assert(chase.flight&&!chase.inCabin)
   await shot('lift')
   await p.mouse.move(width*.67,width*.25);await p.mouse.down()
   await p.mouse.move(width*.46,width*.226,{steps:7});await p.mouse.up();await wait(245)
   assert(Math.abs((await state()).eye[0]-chase.eye[0])>2)
   await shot('orbit')
   await key('c');await wait(340)
   assert((await state()).inCabin)
   await p.keyboard.down('w');await hold('Space',1400);await p.keyboard.up('w')
   assert((await state()).alt>chase.alt+5)
   await shot('pilot')
   await hold('a',520);await shot('bank')
   await key('c');await wait(290);assert(!(await state()).inCabin)
   await key('c');await wait(200);await key('f')
   await p.waitForFunction(()=>!window.details().flight,null,{timeout:18500})
   await wait(550)
   const landed=await state()
   assert(!landed.inCabin&&landed.walking&&Math.hypot(landed.wx-27.5,landed.wz-55)<3.42)
   await shot('disembark')
   console.log('Board, climb, orbit, cockpit, bank and return passed.')
 }
 if(name==='beach'){
   await stage(17.55,6,-Math.PI/2);await shot('ramp')
   await p.keyboard.down('Shift');await hold('w',3990);await p.keyboard.up('Shift')
   await wait(433);await shot('surf');console.log(await state())
   assert((await state()).wx>32)
   await key('x');await wait(1010);await shot('fish')
   await p.waitForFunction(()=>document.getElementById('action').classList.contains('bite'),null,{timeout:8900})
   await shot('bite');await key('x');await wait(177);assert.equal((await state()).cash,38)
   await stage(36.77,9,-2.6);await shot('wade')
   await stage(28.54,-8.26,.49);await shot('relax')
   await stage(30.46,-10,Math.PI-.55);await shot('tower')
   await stage(26.54,-8.28,Math.PI)
   await key('Space');await wait(1010);console.log('deck',await state());await shot('deck');assert((await state()).ground>.6)
   await stage(24.92,55,-Math.PI/2);await shot('pad')
   await key('f');await wait(2553);await shot('aloft')
   assert((await state()).flight)
   await hold('a',1326);await hold('w',3415);await shot('flight')
   assert((await state()).alt>32)
   await key('f');await p.waitForFunction(()=>!window.details().flight,null,{timeout:18500})
   await shot('landed')
 }
 if(name==='collision'){
   await stage(3.56,4.74,-Math.PI/2,true)
   await p.keyboard.down('w');await wait(681);await shot('collision1')
   console.log(await state());await wait(510);await shot('collision2')
   await p.keyboard.up('w')
   const result=await state()
   assert(result.impact>0,'Pedestrian missed the impact')
   assert(await p.locator('#patrol').isVisible(),'Missing patrol alert')
   await p.waitForFunction(()=>window.patrolState().cars.length>0)
   await report(0)
   await stage(0.44,3,0,true);await stage(7.41,6.13,0)
   await p.waitForFunction(()=>window.details().impact===0,null,{timeout:5000})
   console.log('Pedestrian recovered')
   await key('l');await wait(536);await shot('laugh')
   await key('Escape');await key('v');await wait(630);await shot('wave');await key('Escape')
   await stage(1.21,-14,-Math.PI/2,true);await hold('w',1810);await shot('curb2')
   console.log('curb',await state());assert((await state()).carY>.09)
   await hold('w',2600);await shot('impact2');assert((await state()).damage>0)
 }
 if(name==='movement'){
   await key('f');await wait(639);await shot('opening')
   await wait(256);await shot('stepout')
   await wait(364);await shot('closing')
   await wait(1380);await shot('driver')
   assert(await p.locator('#jump').isVisible())
   await key('f');await wait(2740);await shot('backin')
   assert(await p.locator('#gauge').isVisible())
   await key('f');await wait(2530)
   await p.keyboard.down('w');await wait(1150);await shot('walk2')
   await p.keyboard.down('Shift');await wait(740);await shot('run2')
   await key('Space');await wait(421);await shot('jump2')
   await wait(630);await p.keyboard.up('w');await p.keyboard.up('Shift')
   await p.keyboard.down('d');await wait(1640);await p.keyboard.up('d')
   await shot('turn2');await key('n');await wait(443);await shot('map2')
   await p.getByRole('button',{name:/Fishing beach/}).click({timeout:2500})
   await p.waitForFunction(()=>document.getElementById('destName').textContent==='Fishing beach',null,{timeout:2000})
   await key('n');await p.locator('#resetRoute').click()
   await key('h');await wait(450);await shot('help2')
 }
 if(name==='park'){
   await key('f');await wait(2525)
   await p.mouse.move(400,430);await p.mouse.down();await p.mouse.move(577,430,{steps:8});await p.mouse.up()
   await p.keyboard.down('w');await wait(5570);await p.keyboard.up('w');await wait(535);await shot('park1')
   await p.mouse.move(925,355);await p.mouse.down();await p.mouse.move(630,364,{steps:11});await p.mouse.up()
   await wait(560);await shot('park2')
   await key('u');await wait(181);await shot('park3')
 }
 console.log('fps',await p.evaluate(()=>new Promise(r=>{let start=performance.now(),i=0;function a(){if(++i>=50)return r(50000/(performance.now()-start));requestAnimationFrame(a)}a()})))
 if(errors.length)throw errors[0]
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
