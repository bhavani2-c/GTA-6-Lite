import * as T from 'three'
import {V,patch,group,Batch,solid,unlit,mesh,canvas,quad,shadow,wrap,delta,damp,clamp,sin,cos,PI,smoothstep,obstacles} from './core.js'
import {matte,metal,polished} from './surfaces.js'
import {airfield} from './layout.js'

const ink=0x192532,white=0xfaf6e9,red=0xc53a23
function helicopter(scene){
  const root=group(scene),b=new Batch(root)
  const skin=solid({metalness:.36,roughness:.23})
  const glass=solid({metalness:.66,roughness:.11,envMapIntensity:1.43})
  const hull=new T.SphereGeometry(.5,38,24)
  // Smooth elliptical stations around the cabin and glazed nose.
  const profile=[
    [-2.58,.037,1.16,1.09],[-2.52,.41,1.37,.86],[-2.27,.762,1.72,.661],
    [-1.66,.948,2.121,.523],[-1.09,1.021,2.344,.466],[-.46,1.052,2.417,.427],
    [.66,1.046,2.442,.439],[1.32,.879,2.32,.548],[1.88,.557,2.155,.823],[2.42,.254,1.935,1.26]
  ]
  function section(z,j){
    let i=0
    while(i<profile.length-2&&profile[i+1][0]<z)i++
    const l=profile[Math.max(0,i-1)],a=profile[i],b=profile[i+1],r=profile[Math.min(profile.length-1,i+2)]
    const t=(z-a[0])/(b[0]-a[0]),slope=(p,q)=>(q[j]-p[j])*(b[0]-a[0])/(q[0]-p[0])
    return a[j]+(b[j]-a[j])*t*t*(3-2*t)+t*(1-t)*((1-t)*slope(l,b)-t*slope(a,r))
  }
  const curve=a=>Math.sign(a)*Math.pow(Math.abs(a),.78)
  const station=(z,theta,d=0)=>{
    const h=section(z,2),low=section(z,3),w=section(z,1)
    return [curve(sin(theta))*(w+d),(h+low)*.5+curve(cos(theta))*((h-low)*.5+d),z]
  }
  function wrapPanel(m,c,start,end,left,right,d=0){
    const g=patch(32,48,(u,v)=>station(start+v*(end-start),right+u*(left-right),d))
    b.add(g,m,c,0,0,0)
  }
  wrapPanel(skin,white,-2.58,2.42,-PI,PI)
  wrapPanel(skin,red,-2.58,2.24,2.141,2*PI-2.141,.008)
  wrapPanel(skin,ink,-2.58,2.05,2.026,2*PI-2.026,.012)
  for(const k of [-1,1]){
    for(const [z0,z1,lo,hi] of [[-2.52,-1.31,.05,1.87],[-1.238,-.26,.514,1.59],[-.16,.585,.557,1.59],[.659,1.21,.66,1.55]]){
      const left=k>0?lo:-hi,right=k>0?hi:-lo
      wrapPanel(matte,ink,z0-.02,z1+.022,left-.027,right+.027,.016)
      wrapPanel(glass,0x405265,z0,z1,left,right,.023)
    }
    for(const z of [-1.275,-.217,.628]){
      for(let j=0;j<14;j++){
        const at=n=>station(z,k*(.485+n*.157),.013)
        b.rod(metal,0x4a5053,at(j),at(j+1),.014)
      }
    }
    for(let j=0;j<6;j++){
      const z=1.284+j*.066
      b.rod(metal,ink,station(z,k*1.14,.015),station(z,k*1.5,.015),.036)
    }
  }
  const markings=solid({side:T.DoubleSide,map:canvas(768,144,(ctx,w,h)=>{
    ctx.fillStyle='#f7e9cc';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#a9311e';ctx.textAlign='center';ctx.font='900 94px Arial'
    ctx.fillText('BAYSIDE   AIR',w/2,109,724)
  })})
  for(const side of [-1,1]){
    const logo=patch(28,5,(u,v)=>station((.5-u)*1.37*side-.023,side*(1.917-.254*v),.021))
    b.add(logo,markings,white,0,0,0)
    b.rod(polished,white,[side*.899,.54,-.879],[side*1.115,.51,-.737],.058)
    b.rod(polished,white,[side*1.115,.51,-.737],[side*1.115,.51,.24],.058)
  }
  b.add(hull,skin,red,0,2.319,.46,1.55,.775,2.37)
  for(const k of [-1,1]){
    b.rod(metal,ink,station(-.672,k*1.97,.022),station(-.49,k*1.97,.022),.031)
    b.rod(metal,ink,[k*.943,.11,1.452],[k*.943,.11,-1.652],.113)
    b.rod(metal,ink,[k*.943,.11,-1.644],[k*.943,.313,-1.976],.111)
    for(const z of [-.829,.871])b.rod(metal,ink,[k*.54,.833,z],[k*.943,.127,z],.091)
    b.ball(unlit(k>0?0x16ff95:0xff3312,4),white,k*1.018,1.355,.28,.108,.097,.101)
  }
  b.add(new T.CylinderGeometry(.124,.336,4.36,24),skin,white,0,1.807,3.945,1,1,1,1.449)
  b.box(skin,red,0,2.46,5.83,.107,1.79,.64,.298)
  b.box(skin,red,0,2.01,4.725,2.27,.086,.49)
  b.cyl(metal,ink,0,2.774,.139,.144,.886,.144)
  b.cyl(polished,white,0,3.091,.139,.477,.196,.477)
  b.flush()
  const rotor=group(root,0,3.138,.139),tail=group(root,.199,2.38,5.976)
  const r=new Batch(rotor),e=new Batch(tail)
  for(let k of [-1,1]){
    for(const turn of [0,PI/2]){
      r.box(metal,ink,k*2.42*cos(turn),0,-k*2.42*sin(turn),4.635,.047,.185,0,turn)
      r.box(matte,0xf7be52,k*4.59*cos(turn),.003,-k*4.59*sin(turn),.21,.056,.189,0,turn)
    }
    e.box(matte,ink,0,k*.415,0,.066,.83,.149)
    e.box(matte,white,0,k*.769,0,.071,.133,.161)
  }
  r.flush();e.flush()
  return {root,rotor,tail}
}
export function aviation(scene,sound,walker,ui){
  const pad=group(scene,airfield.x,-.242,airfield.z),b=new Batch(pad)
  b.cyl(matte,0x4b585a,0,.03,0,8.61,.093,8.61)
  b.add(new T.RingGeometry(3.43,3.57,64),matte,white,0,.086,0,1,1,1,-PI/2)
  for(const k of [-1,1])b.box(matte,white,k*1.07,.091,0,.51,.014,3.91)
  b.box(matte,white,0,.091,0,2.32,.014,.52)
  for(let i=0;i<12;i++)b.cyl(unlit(0xffad59,3),white,4.09*sin(i*PI/6),.101,4.09*cos(i*PI/6),.133,.064,.133)
  shadow(b,0,.091,0,3.7,6.51);b.flush()
  const heli=helicopter(scene),air=helicopter(scene),{root}=heli
  const pos=root.position
  pos.set(airfield.x,-.199,airfield.z)
  const collider={x:pos.x,z:pos.z,r:1.71,top:3.2};obstacles.push(collider)
  let aboard=false,auto=false,engine=0,turn=0,v=0,alt=0,cam=0,requested=0
  const near=()=>Math.hypot(walker.pos.x-pos.x,wrap(walker.pos.z-pos.z))<3.42
  function board(){
    if(aboard){auto=true;ui.toast('Returning to the beach helipad');return}
    aboard=true;alt=0;turn=0;cam=0;requested=15;v=0;auto=false
    sound.door();ui.toast('Hold Space to climb  ·  Q to descend  ·  F to return',3500)
  }
  function step(dt,t,keys,player){
    if(!aboard)pos.z=player.z+wrap(airfield.z-player.z)
    pad.position.z=player.z+wrap(airfield.z-player.z)
    air.root.position.set(56+24*sin(t*.11),31+4*sin(t*.4),player.z+wrap(133-t*10-player.z))
    air.root.rotation.set(.071,-.25*cos(t*.11),.067*sin(t*.11),'YXZ')
    air.rotor.rotation.y+=dt*34;air.tail.rotation.x+=dt*52
    engine=damp(engine,aboard?1:0,aboard?1.8:1.19,dt)
    heli.rotor.rotation.y+=dt*engine*33;heli.tail.rotation.x+=dt*engine*46
    if(sound.ctx){
      if(!sound.blades){
        sound.blades=sound.gain(.0001,sound.bus)
        sound.osc('triangle',69,sound.blades)
        sound.osc('sine',103,sound.blades)
      }
      sound.set(sound.blades.gain,engine*.058*(.74+.26*sin(t*87)),.009)
    }
    if(!aboard)return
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
    root.rotation.set(.006*v,a+turn*dt,-turn*.145,'YXZ')
    pos.y=-.199+alt+sin(t*2.22)*.066*smoothstep(alt,1,6)
    cam+=delta(cam,root.rotation.y)*(1-Math.exp(-dt*4.6))
    if(auto&&dist<.2&&alt<.19){
      pos.set(airfield.x,-.199,player.z+wrap(airfield.z-player.z))
      root.rotation.set(0,0,0);aboard=auto=false
      walker.reset(pos.x-2.13,pos.z,PI);sound.door()
    }
  }
  function view(eye){
    const h=smoothstep(alt,6,40)
    eye.set(sin(cam)*13.6,5.91+h*4.9,cos(cam)*13.6).add(pos)
    return {yaw:cam,pitch:-.306-h*.396}
  }
  return {near,board,step,view,pos,get yaw(){return root.rotation.y},get aboard(){return aboard},
    get status(){return (auto?'Returning to beach':'Helicopter')+'  ·  '+Math.round(alt)+' m'}}
}
