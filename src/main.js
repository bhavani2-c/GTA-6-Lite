import * as T from 'three'
import {PointerLockControls} from 'three/addons/controls/PointerLockControls.js'
import {V,time,PI,clamp,wrap,delta,damp,cos,sin,abs,smoothstep,lerp} from './core.js'
import {lightScene,film} from './lighting.js'
import {waterEffects,waveHeight} from './ocean.js'
import {horizon} from './horizon.js'
import {boulevard} from './boulevard.js'
import {traffic} from './traffic.js'
import {guide} from './guide.js'
import {clearSight} from './layout.js'
import {carDoor} from './access.js'
import {activities} from './activities.js'
import {incidents} from './incidents.js'
import {aviation} from './aviation.js'
import {followCamera} from './follow.js'
import {vehicle} from './coachwork.js'
import {people,residents,conversationBearing} from './people.js'
import {drivetrain,walking,carSpace} from './motion.js'
import {Soundscape} from './audio.js'
import {interfaceLayer,$} from './interface.js'

const canvas=$('world')
function createRenderer(){
  try{return new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})}
  catch(e){$('boot').textContent='Enable WebGL 2 to visit Ocean Drive.';throw e}
}
const renderer=createRenderer()
const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
const soft=debug&&/SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.038,1750)
const lighting=lightScene(renderer,scene,soft)
const street=boulevard(scene),skyline=horizon(scene)
const post=film(renderer,soft)
let quality=1
function resize(){
  const w=Math.max(16,Math.round(Math.min(soft?1152:1920,$('view').clientWidth*devicePixelRatio)*quality/16)*16)
  post.resize(w,Math.round(w*9/16))
}
window.addEventListener('resize',resize);resize()
lighting.bake()
const convertible=vehicle(scene),coupe=vehicle(scene,true)
let populate
const fleet=traffic(scene,coupe)
const walker=walking(),follow=followCamera()
let thirdPerson=true
for(const v of [convertible,coupe])v.motor=drivetrain(scene,v,fleet)
let car=convertible,cp=car.root.position,motor=car.motor
cp.set(2.81,0,6.2)
const sound=new Soundscape(),ui=interfaceLayer(dispatch)
const surf=waterEffects(scene,sound)
const events=incidents(scene,fleet,[convertible,coupe],ui,sound)
const action=activities(scene,walker,ui,sound,events.report)
const flight=aviation(scene,sound,walker,ui)
let transfer=null,inputYaw=0,prevAxis='',lastLook=0
const navigation=guide(()=>dispatch('KeyN'))
let keys={},driving=true,cockpit=false,person=null,chat=null,paused=false,hidden=false
let yaw=0,pitch=0,orbit=0,tilt=0,lookX=0,lookY=0,drag=null
let first=true,mounting=0,sinceDrag=0,mirrorTime=-5,camYaw=0
const chase=V(),eye=V(),aim=new T.Quaternion(),rot=new T.Euler(0,0,0,'YXZ')
const pointerCam=new T.PerspectiveCamera()
const lock=new PointerLockControls(pointerCam,canvas)
lock.minPolarAngle=.33;lock.maxPolarAngle=PI-.27;lock.pointerSpeed=.96
lock.addEventListener('change',()=>{
  if(driving||chat||paused||transfer||flight.aboard)return
  lastLook=1;prevAxis=""
  rot.setFromQuaternion(pointerCam.quaternion,'YXZ');yaw=rot.y
  pitch=thirdPerson?clamp(rot.x,-.87,.38):rot.x
  if(pitch!==rot.x)pointerCam.rotation.set(pitch,yaw,0,'YXZ')
})
function requestLook(){
  if(!document.pointerLockElement&&canvas.requestPointerLock){
    pointerCam.rotation.set(pitch,yaw,0,'YXZ')
    const p=canvas.requestPointerLock()
    if(p?.catch)p.catch(()=>ui.toast('Drag to look around'))
  }
}
function unlock(){if(document.pointerLockElement)document.exitPointerLock();drag=null}
function nearCar(){
  const dist=v=>carSpace(v,walker.pos.x,walker.pos.z).d
  const candidate=dist(coupe)<dist(convertible)?coupe:convertible
  return dist(candidate)<2.25?candidate:null
}
function nearest(){
  if(transfer||flight.aboard||action.active||chat||events.police.heat||events.police.held||driving&&abs(motor.speed)>1.93)return null
  let n=null,best=3.001
  for(const p of residents){
    if(p.impact||p.rest||p.lounging||p.assignment)continue
    const d=driving?carSpace(car,p.x,p.z).d:Math.hypot(p.x-walker.pos.x,p.z-walker.pos.z)
    if(d<best){n=p;best=d}
  }
  return n
}
function dispatch(key){
  const wasStarted=sound.started
  if(!paused)sound.unlock()
  if(chat){
    if(ui.reply(key,sound)){
      chat=null;keys={};mounting=.4
    }
    return
  }
  if(!$('directory').hidden){
    if(key.startsWith('Digit'))return navigation.pick(Number(key.slice(-1))-1)
    if(!['KeyN','Escape','KeyH'].includes(key))return
    $('directory').hidden=true;paused=false;keys={};sound.ctx?.resume()
    return
  }
  if((transfer||flight.aboard)&&!['KeyH','KeyU','KeyM','Fullscreen','Escape'].includes(key)&&!paused){
    if(flight.aboard&&key==='KeyF'){flight.board();first=true}
    if(flight.aboard&&key==='KeyC'){flight.resetView(!flight.cockpit);first=true}
    return
  }
  if(key==='KeyN'){
    paused=true;keys={};unlock();$('controls').hidden=true;sound.ctx?.suspend()
    navigation.open(driving?cp:walker.pos,driving?car.root.rotation.y:yaw,driving,cp)
    return
  }
  if(key==='KeyH'||paused&&key==='Escape'){
    paused=!paused;keys={};unlock();$('controls').hidden=!paused
    if(paused)sound.ctx?.suspend()
    else sound.ctx?.resume()
    return
  }
  if(paused)return
  if(events.police.held&&!['KeyU','KeyC','KeyM','Fullscreen','Escape'].includes(key))return
  if(!driving&&!flight.aboard&&!transfer){
    if(action.active&&key==='KeyF')return
    if(['KeyL','KeyG','KeyV','KeyX','KeyJ','Space','Escape'].includes(key)&&action.key(key))return
    if(key==='Space'){walker.jump(yaw);return}
    if(key==='KeyF'&&flight.near()){unlock();flight.board();keys={};return}
  }
  switch(key){
    case 'KeyU':hidden=!hidden;break
    case 'KeyM':
      if(wasStarted)sound.silent()
      $('sound').classList.toggle('mute',sound.muted)
      $('sound').setAttribute('aria-label',sound.muted?'Enable sound':'Mute sound')
      break
    case 'KeyC':
      if(driving){
        cockpit=!cockpit;orbit=tilt=lookX=lookY=0;mirrorTime=-5
      }else{
        thirdPerson=!thirdPerson
        if(thirdPerson)pitch=clamp(pitch,-.87,.38)
        pointerCam.rotation.set(pitch,yaw,0,'YXZ')
      }
      first=true;mounting=0
      break
    case 'KeyR':
      if(driving)ui.station(sound.radioNext())
      break
    case 'KeyF':
      if(driving&&abs(motor.speed)>.38){ui.toast('Stop the car to step out');return}
      if(!driving&&!nearCar()){ui.toast('Move closer to the turquoise convertible or red coupe');return}
      {
        if(walker.busy&&!driving)return
        const next=driving?car:nearCar()
        const animation=carDoor(next,walker,fleet,driving,sound)
        if(!animation){ui.toast('Both doors are blocked · move the car');return}
        if(next!==car){
          fleet.park(car)
          car=next;car.root.visible=true;cp=car.root.position;motor=car.motor;mirrorTime=-5
        }
        unlock();$('station').hidden=true
        transfer=animation;keys={};motor.park();lookX=lookY=orbit=tilt=0
        prevAxis='';lastLook=0
      }
      break
    case 'KeyE':{
      if(events.police.heat){ui.toast('Conversation unavailable during a pursuit');return}
      const p=nearest()
      if(p){
        keys={};unlock();motor.park();chat=p
        ui.talk(p,'hello',sound)
      }else ui.toast('Get within 3 m of a resident to talk')
      break
    }
    case 'Fullscreen':{
      if(document.fullscreenElement)document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>ui.toast('Fullscreen is unavailable'))
      break
    }
    case 'Look':if(!driving)requestLook();break
    case 'Escape':orbit=tilt=lookX=lookY=0;flight.resetView(flight.cockpit);unlock();break
  }
}
const gameplay=new Set('KeyW KeyS KeyA KeyD KeyB KeyE KeyF KeyQ KeyV KeyL KeyG KeyJ KeyX KeyH KeyN KeyR KeyC KeyU KeyM ArrowUp ArrowRight ArrowDown ArrowLeft ShiftLeft ShiftRight Space Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Escape Enter'.split(' '))
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!gameplay.has(e.code))return
  if(e.code==='Enter'&&e.target.tagName==='BUTTON')return
  e.preventDefault()
  if(e.repeat)return
  keys[e.code]=true;dispatch(e.code)
})
window.addEventListener('keyup',e=>{delete keys[e.code]})
for(let b of document.querySelectorAll('[data-hold]')){
  b.onpointerdown=e=>{sound.unlock();keys[b.dataset.hold]=true;b.setPointerCapture(e.pointerId)}
  b.onpointercancel=b.onpointerup=b.onlostpointercapture=()=>{delete keys[b.dataset.hold]}
}
window.addEventListener('blur',()=>{keys={};drag=null})
document.addEventListener('visibilitychange',()=>{
  if(!sound.ctx)return
  if(document.hidden)sound.ctx.suspend()
  else if(!paused)sound.ctx.resume()
})
canvas.addEventListener('wheel',e=>{
  if(driving||transfer||flight.aboard||!thirdPerson||chat||paused||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  follow.scroll(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1))
},{passive:false})
canvas.addEventListener('pointerdown',e=>{
  if(chat||paused||transfer||lock.isLocked)return
  sound.unlock()
  drag={x:e.clientX,y:e.clientY,d:0};canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
  if(!drag||paused||chat||lock.isLocked)return
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.d+=abs(dx)+abs(dy)
  sinceDrag=0
  if(flight.aboard){flight.look(dx,dy);return}
  if(!driving){
    lastLook=1.28;prevAxis=''
    yaw-=dx*.004;pitch=clamp(pitch-dy*.004,thirdPerson?-.87:-1.27,thirdPerson?.38:1.23)
  }else if(cockpit){
    lookX=clamp(lookX-dx*.004,-1.53,1.53);lookY=clamp(lookY-dy*.004,-.348,.83)
  }else{
    orbit-=dx*.006;tilt=clamp(tilt+dy*.004,-.091,.62)
  }
})
canvas.addEventListener('pointerup',e=>{
  if(drag&&drag.d<4&&!driving&&!flight.aboard&&e.pointerType==='mouse')requestLook()
  drag=null
})
canvas.addEventListener('pointercancel',()=>drag=null)

let frameCount=0,accum=0
function adapt(dt){
  if(soft||first||document.hidden||paused)return
  frameCount++;accum+=dt
  if(frameCount>=90){
    const fps=frameCount/accum
    if(fps<36&&quality>.69){quality-=.11;resize()}
    else if(fps>57&&quality<.99){quality=Math.min(1,quality+.055);resize()}
    frameCount=0;accum=0
  }
}
let rearAngle=0
function cameras(dt,t,bob){
  const reverseView=keys.KeyB&&!transfer&&!chat&&!flight.aboard
  const sweep=driving||!thirdPerson?PI:PI+.42
  rearAngle=damp(rearAngle,reverseView?sweep:0,13.4,dt)
  const speed=abs(motor.speed),amp=clamp(speed/14,0,1)
  const a=car.root.rotation.y
  let fov=54,rx=0,ry=0,rz=0
  if(!drag&&speed>1&&sinceDrag>1.27){
    orbit=damp(delta(0,orbit),0,3,dt);tilt=damp(tilt,0,3,dt)
    lookX=damp(lookX,0,3,dt);lookY=damp(lookY,0,3,dt)
  }
  sinceDrag+=dt
  if(flight.aboard||transfer){
    const view=(flight.aboard?flight:transfer).view(eye)
    ry=view.yaw;rx=view.pitch;rz=view.roll??0;fov=view.fov??48
  }else if(chat){
    // Take a nearby reverse angle at eye level, just outside the car.
    let o=driving?cp:walker.pos
    let dx=o.x-chat.x,dz=o.z-chat.z
    const d=Math.max(.001,Math.hypot(dx,dz))
    const r=driving?clamp(d-.41,1.07,1.588):clamp(d,1.07,1.59)
    const h=chat.seated?1.417:chat.eyeHeight||1.75
    const angle=conversationBearing(chat,o)-.102
    eye.set(chat.x+sin(angle)*r,h+.043,chat.z+cos(angle)*r)
    ry=Math.atan2(eye.x-chat.x,eye.z-chat.z);rx=-.143;fov=47.1
  }else if(!driving&&thirdPerson){
    const view=follow.update(eye,walker,bob,car,fleet,yaw+rearAngle,pitch,dt,first||mounting>.42)
    rx=view.pitch;ry=view.yaw;fov=view.fov
  }else if(!driving){
    if(walker.avatar.sit)eye.set(walker.avatar.x,0,walker.avatar.z);else eye.copy(walker.pos)
    eye.y=1.651-.423*(walker.avatar.sit||0)+bob.floor+bob.bob+.004*sin(t*2.1)
    const p=walker.avatar
    if(p.swim){
      const shift=.47*p.swim*p.effort
      eye.x-=shift*sin(yaw);eye.z-=shift*cos(yaw)
      const surface=waveHeight(eye.x,eye.z,t)
      eye.y=lerp(eye.y,Math.max(surface+.121,p.buoy+.212+.019*sin(2*p.stroke)*p.effort),p.swim)
    }
    eye.x+=bob.sway*cos(yaw);eye.z-=bob.sway*sin(yaw)
    fov=64;rx=pitch+bob.pitch;ry=yaw+rearAngle;rz=bob.roll+p.effort*.019*sin(p.stroke)
  }else if(cockpit){
    const shake=amp*.0018+motor.kick*.024
    eye.set(-.337,1.438+shake*sin(t*51),.558).applyMatrix4(car.body.matrixWorld)
    rx=-.193+lookY+car.body.rotation.x*.63+shake*sin(34*t)
    ry=a-.058+lookX+rearAngle;rz=car.body.rotation.z*.63+shake*cos(46*t)
    fov=73+amp*3.14
  }else{
    if(first||mounting>.39)camYaw=a
    camYaw+=delta(camYaw,a)*(1-Math.exp(-dt*6.34))
    const offset=lerp(.307*(1-amp*.91),.51,smoothstep(rearAngle,.3,PI))
    const dir=camYaw+offset+orbit+rearAngle
    const len=6.93+amp*.82
    chase.set(sin(dir)*len*cos(tilt),1.545+amp*.8+len*sin(tilt),cos(dir)*len*cos(tilt)).add(cp)
    clearSight(cp,chase)
    const sx=chase.x-cp.x,sz=chase.z-cp.z,dist2=sx*sx+sz*sz
    let lift=0
    for(const other of fleet.cars){
      const dx=other.x-cp.x,dz=wrap(other.z-cp.z)
      const fraction=clamp((dx*sx+dz*sz)/dist2,.25,1)
      const dist=Math.hypot(dx-sx*fraction,dz-sz*fraction)
      if(dist<3.23)lift=Math.max(lift,1.46*(1-smoothstep(dist,.91,3.23)))
    }
    chase.y+=lift;rx-=Math.atan2(lift,len)*.83
    eye.copy(chase)
    const direction=Math.atan2(eye.x-cp.x,eye.z-cp.z)
    ry=direction-offset*.348
    rx+=.067-.149*amp-tilt
    rz=clamp(-motor.yaw*.011,-.02,.02)+motor.kick*.032*sin(44*t)
    eye.y+=motor.kick*.114*sin(37*t)
    fov=54+amp*5.36+speed*.153
  }
  aim.setFromEuler(rot.set(rx,ry,rz,'YXZ'))
  const blend=first?1:1-Math.exp(-dt*(flight.aboard||transfer?6.77:chat?7.55:mounting>0?10.31:driving&&!cockpit?17.42:48))
  // Attach the lens to the chassis. World-space smoothing trails the driver at speed.
  const attached=flight.aboard||((driving?cockpit:thirdPerson)&&!chat&&!transfer&&mounting<=0)
  camera.position.lerp(eye,attached?1:blend)
  camera.quaternion.slerp(aim,attached?1:blend)
  camera.fov=lerp(camera.fov,fov,blend)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  first=false;mounting=Math.max(0,mounting-dt)
}
function rearview(t){
  if(t-mirrorTime<(driving&&cockpit?(soft?.23:.075):.65))return
  mirrorTime=t
  const mirror=car.backwards
  mirror.position.set(-.07,1.52,.16).applyMatrix4(car.body.matrixWorld)
  mirror.rotation.set(.046,car.root.rotation.y+PI-.082,0,'YXZ')
  const shown=car.root.visible;car.root.visible=false
  const shadows=renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate=false
  renderer.setRenderTarget(car.mirror)
  renderer.render(scene,mirror);renderer.setRenderTarget(null)
  renderer.shadowMap.needsUpdate=shadows
  car.root.visible=shown
}
// Hold a travel bearing while the camera catches up. Feeding the changing
// camera heading back into the same held key would cause circles.
function walkHeading(dt){
  const horizontal=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
  const forward=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
  const axis=horizontal+','+forward
  lastLook=Math.max(0,lastLook-dt)
  if(!thirdPerson||lastLook||drag||(!horizontal&&!forward)||action.active||chat){
    prevAxis='';return yaw
  }
  if(axis!==prevAxis){
    inputYaw=yaw;prevAxis=axis
  }else if(walker.avatar.walk>.22){
    const angle=delta(yaw,walker.avatar.yaw-PI)
    yaw+=clamp(angle*(1-Math.exp(-dt*3.17)),-dt*2.95,dt*2.95)
    pitch=damp(pitch,0,1.31,dt)
    pointerCam.rotation.set(pitch,yaw,0,'YXZ')
  }
  return inputYaw
}
let last=performance.now()
function draw(now){
  const dt=clamp((now-last)/1000,.001,.08);last=now
  if(paused)return
  time.value+=dt
  const t=time.value
  if(transfer&&transfer.tick(dt)){
    driving=!transfer.out
    if(!driving){yaw=car.root.rotation.y;pitch=thirdPerson?0:-.046}
    transfer=null;mounting=.68;mirrorTime=-5;prevAxis=''
  }
  const flying=flight.aboard
  flight.step(dt,t,keys,driving?cp:flying?flight.pos:walker.pos)
  if(flying&&!flight.aboard){mounting=.73;yaw=pitch=0;keys={};prevAxis=''}
  const n=Math.ceil(dt/.012)
  for(let j=0;j<n;j++)motor.step(keys,dt/n,driving&&!chat&&!transfer&&!events.police.held,t-dt+j*dt/n)
  const player=flight.aboard?flight.pos:driving||transfer?cp:walker.pos
  if(!driving)cp.z=player.z+wrap(cp.z-player.z)
  const bob=driving||transfer||flight.aboard?null:walker.step(dt,walkHeading(dt),keys,car,fleet,chat||action.active||events.police.held,residents,sound)
  action.step(dt,keys)
  events.step(dt,car,driving&&!transfer,player,t,{walker,flight,transfer,action})
  walker.avatar.stopped=damp(walker.avatar.stopped||0,events.police.held?1:0,7.7,dt)
  street(player.z,player.x);skyline(player.z,player.x)
  fleet.tick(dt,t,player,car,driving)
  if(!driving)car.root.updateMatrixWorld(true)
  lighting.update(player.x,player.z,t)
  const roofOff=driving&&car.red&&cockpit&&!transfer
  coupe.roof.visible=!roofOff
  coupe.interior.visible=roofOff||!!transfer&&car.red
  for(const d of Object.values(coupe.doors))d.glass.visible=!roofOff
  walker.avatar.eyesOnly=!thirdPerson&&!transfer&&walker.avatar.swim>.46
  const onFoot=transfer||!driving&&(thirdPerson||walker.avatar.eyesOnly)&&!chat&&!flight.aboard?walker.avatar:null
  populate(car,driving&&!transfer&&(!car.red||cockpit),cockpit,player,chat,dt,t,sound.articulation(),onFoot,walker.avatar.shirt,flight.aboard?flight:null)
  if(!onFoot){walker.avatar.hand=null;walker.avatar.strokeHands=null}
  surf(!driving&&!transfer&&!flight.aboard?walker.avatar:null,dt,t)
  action.draw(t,!events.police.held&&!driving&&!chat&&!transfer&&!hidden&&!flight.aboard)
  cameras(dt,t,bob)
  rearview(t)
  post.draw(scene,camera,dt)
  person=nearest()
  navigation.tick(player,flight.aboard?flight.yaw:driving?car.root.rotation.y:yaw,driving,t)
  ui.update(driving,motor,!driving&&nearCar(),person,camera,hidden||!!transfer,cockpit,thirdPerson,flight,action,walker.avatar)
  sound.update(camera,car,motor,driving,chat,fleet.moving)
  $('boot')?.remove()
  adapt(dt)
}
people(scene,fleet).then(update=>{
  populate=update
  last=performance.now()
  renderer.setAnimationLoop(draw)
}).catch(error=>{console.error(error);$('boot').textContent='Could not load the character meshes. Open this page in a current browser.'})
