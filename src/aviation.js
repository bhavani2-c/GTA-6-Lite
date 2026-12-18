import * as T from 'three'
import {group,Batch,unlit,shadow,wrap,delta,damp,clamp,sin,cos,PI,smoothstep,obstacles} from './core.js'
import {matte} from './surfaces.js'
import {airfield} from './layout.js'
import {helicopter} from './helicopter.js'

const white=0xfaf6e9
export function aviation(scene,sound,walker,ui){
  const pad=group(scene,airfield.x,-.242,airfield.z),b=new Batch(pad)
  b.cyl(matte,0x4b585a,0,.03,0,8.61,.093,8.61)
  b.add(new T.RingGeometry(3.43,3.57,64),matte,white,0,.086,0,1,1,1,-PI/2)
  for(const k of [-1,1])b.box(matte,white,k*1.07,.091,0,.51,.014,3.91)
  b.box(matte,white,0,.091,0,2.32,.014,.52)
  for(let i=0;i<12;i++)b.cyl(unlit(0xffad59,3),white,4.09*sin(i*PI/6),.101,4.09*cos(i*PI/6),.133,.064,.133)
  b.flush()
  const contact=group(pad),shade=new Batch(contact)
  shadow(shade,0,.091,0,3.7,6.51);shade.flush()
  const heli=helicopter(scene),air=helicopter(scene,heli),{root}=heli
  const pos=root.position
  pos.set(airfield.x,-.199,airfield.z)
  const collider={x:pos.x,z:pos.z,r:1.71,top:3.2};obstacles.push(collider)
  let aboard=false,auto=false,engine=0,turn=0,v=0,alt=0,cam=0,requested=0
  let cockpit=false,azimuth=0,elevation=0
  function look(dx,dy){
    azimuth-=dx*.005
    if(cockpit)azimuth=clamp(azimuth,-1.63,1.63)
    elevation=clamp(elevation+dy*.004,-.7,.69)
  }
  function resetView(inside=false){cockpit=inside;azimuth=elevation=0}
  const near=()=>Math.hypot(walker.pos.x-pos.x,wrap(walker.pos.z-pos.z))<3.42
  function board(){
    resetView()
    if(aboard){auto=true;ui.toast('Returning to the beach helipad');return}
    aboard=true;alt=0;turn=0;cam=0;requested=15;v=0;auto=false
    sound.door();ui.toast('Hold Space to climb  ·  Q to descend  ·  F to return',3500)
  }
  function updateModel(dt,t,lift){
    heli.controls.update(root.rotation.z,root.rotation.x,lift)
    heli.animate(dt,t,engine)
    contact.visible=alt<1.8
    contact.scale.setScalar(1-smoothstep(alt,.05,1.8))
    if(aboard||t<.1||engine>.001)heli.display(t,engine,alt,v,root.rotation.y,root.rotation.z,root.rotation.x)
  }
  function step(dt,t,keys,player){
    if(!aboard)pos.z=player.z+wrap(airfield.z-player.z)
    pad.position.z=player.z+wrap(airfield.z-player.z)
    air.root.position.set(56+24*sin(t*.11),31+4*sin(t*.4),player.z+wrap(133-t*10-player.z))
    air.root.rotation.set(.071,-.25*cos(t*.11),.067*sin(t*.11),'YXZ')
    air.animate(dt,t,1)
    engine=damp(engine,aboard?1:0,aboard?1.8:1.19,dt)
    if(sound.ctx){
      if(!sound.blades){
        sound.blades=sound.gain(.0001,sound.bus)
        sound.osc('triangle',69,sound.blades)
        sound.osc('sine',103,sound.blades)
      }
      sound.set(sound.blades.gain,engine*.058*(.74+.26*sin(t*87)),.009)
    }
    if(!aboard)return updateModel(dt,t,0)
    const dx=airfield.x-pos.x,dz=wrap(airfield.z-pos.z),dist=Math.hypot(dx,dz)
    const axis=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
    const a=root.rotation.y
    if(auto){
      const heading=dist>.6?Math.atan2(-dx,-dz):0
      turn=clamp(delta(a,heading)*2.4,-1.66,1.66)
      v=damp(v,0,5,dt)
      const u=Math.min(dt*1.47,dt*42/Math.max(.01,dist))
      pos.x+=dx*u;pos.z+=dz*u
      requested=dist>7?Math.max(alt,19):0
    }else{
      requested=clamp(requested+axis('Space','KeyQ')*14*dt,7,82)
      turn=damp(turn,axis('KeyA','KeyD')*1.27,5,dt)
      v=damp(v,alt<6?0:axis('KeyW','KeyS')*28,2.1,dt)
      pos.x=clamp(pos.x-sin(a)*dt*v,-289,87);pos.z-=cos(a)*dt*v
    }
    // Maintain clearance over the roofline, then descend vertically at the pad.
    const minimum=50*(1-smoothstep(pos.x,-12,20))
    const target=Math.max(requested,minimum)
    // Let the pilot build rotor speed and lift progressively off the pad.
    const lift=smoothstep(engine,.705,.979)
    alt=damp(alt,target*lift,auto&&dist<7?1.66:2.72,dt)
    root.rotation.set(-.0053*v,a+turn*dt,turn*.145*smoothstep(alt,0,5),'YXZ')
    pos.y=-.199+alt+sin(t*2.22)*.066*smoothstep(alt,1,6)
    cam+=delta(cam,root.rotation.y)*(1-Math.exp(-dt*4.6))
    updateModel(dt,t,clamp((requested-alt)*.14, -1,1))
    if(auto&&dist<.2&&alt<.19){
      pos.set(airfield.x,-.199,player.z+wrap(airfield.z-player.z))
      root.rotation.set(0,0,0);aboard=auto=false;alt=0;resetView()
      heli.headset(null)
      walker.reset(pos.x-2.13,pos.z,PI);sound.door()
    }
  }
  const lookRotation=new T.Euler(0,0,0,'YXZ'),lookQ=new T.Quaternion()
  function view(eye){
    if(cockpit){
      eye.set(.387,1.85,-.796).applyQuaternion(root.quaternion).add(pos)
      // Rotate in cabin space so looking sideways stays level with the seat.
      lookRotation.set(-.226-elevation,azimuth,0,'YXZ')
      lookQ.setFromEuler(lookRotation).premultiply(root.quaternion)
      lookRotation.setFromQuaternion(lookQ,'YXZ')
      return {yaw:lookRotation.y,pitch:lookRotation.x,roll:lookRotation.z,fov:71}
    }
    const h=smoothstep(alt,6,47),angle=cam+.315+azimuth
    const pitch=clamp(.295+h*.315+elevation,-.072,.995)
    const radius=11.95+1.6*h
    eye.set(sin(angle)*radius*cos(pitch),1.56+radius*sin(pitch),cos(angle)*radius*cos(pitch)).add(pos)
    return {yaw:angle,pitch:-pitch,fov:51}
  }
  return {near,board,step,view,pos,root,controls:heli.controls,headset:heli.headset,look,resetView,get cockpit(){return cockpit},
    get yaw(){return root.rotation.y},get aboard(){return aboard},
    get status(){return (auto?'Returning to beach':'Helicopter')+'  ·  '+Math.round(alt)+' m'}}
}
