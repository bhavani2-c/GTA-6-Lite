import {time,abs,sin,cos,clamp,damp,delta,wrap,smoothstep,obstacles} from './core.js'
import {waveHeight} from './ocean.js'
import {buildings,level,ledges,awnings} from './layout.js'

// Trace from the shoulders towards the lens. World z wraps every six blocks,
// so a wall at the far end of the island can be right behind the player.
function clearance(pos,focus,dx,dy,dz,car,fleet){
  const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length
  let free=length
  function box(x,z,w,d,top,angle=0){
    const rx=x-pos.x,rz=wrap(z-pos.z)
    if(abs(rx)>w+d+length+.25||abs(rz)>w+d+length+.25)return
    const c=cos(angle),s=sin(angle)
    const a=rx*c-rz*s,b=rz*c+rx*s
    const vx=ux*c-uz*s||1e-7,vz=uz*c+ux*s||1e-7
    const x0=(a-w-.166)/vx,x1=(a+w+.166)/vx
    const z0=(b-d-.166)/vz,z1=(b+d+.166)/vz
    const start=Math.max(0,Math.min(x0,x1),Math.min(z0,z1))
    const end=Math.min(free,Math.max(x0,x1),Math.max(z0,z1))
    if(start>end)return
    if(focus+dy*(dy<0?end:start)/length>top+.13)return
    free=start
  }
  for(const b of buildings)box(b.x,b.z,b.w,b.d,b.top)
  for(const b of ledges)box(b.x,b.z,b.w,b.d,b.top)
  for(const b of awnings){
    if(Math.hypot(pos.x-b.x,wrap(pos.z-b.z))>1.69)box(b.x,b.z,b.w,b.d,b.top)
  }
  for(const o of obstacles){
    const x=o.x-pos.x,z=wrap(o.z-pos.z)
    if(abs(x)>length+o.r||abs(z)>length+o.r)continue
    if(pos.sit&&o.top<1.24&&Math.hypot(x,z)<1.39)continue
    const r=o.r-.076,side=x*uz-z*ux
    if(abs(side)>=r)continue
    const span=Math.sqrt(r*r-side*side),along=x*ux+z*uz
    const start=Math.max(0,along-span),end=Math.min(free,along+span)
    if(start<=end&&focus+dy*(dy<0?end:start)/length<=o.top+.13)free=start
  }
  // Sighting over a parked car is fine. Only pull in if the lens or sight
  // line would actually hit the car body or the top of a closed cabin.
  const root=car.root
  box(root.position.x,root.position.z,.98,2.5,1.01,root.rotation.y)
  if(car.red)box(root.position.x,root.position.z,.83,1.04,1.52,root.rotation.y)
  for(const q of fleet.cars){
    box(q.x,q.z,q.w,q.d,q.style===1?1.14:1.0,q.a)
    if(q.style===-1&&car.red)continue
    box(q.x,q.z,q.w*.85,q.style===1?1.78:1.24,q.style===1?1.79:q.style===2?1.31:1.53,q.a)
  }
  return free/length
}

export function followCamera(){
  let heading=0,elevation=0,zoom=3.24,distance=zoom,extension=1
  let lagX=0,lagZ=0,yawSpeed=0
  function scroll(pixels){zoom=clamp(zoom+pixels*.0031,1.59,5.25)}
  function update(eye,walker,bob,car,fleet,yaw,pitch,dt,snap){
    const {avatar}=walker,pos=avatar.sit?avatar:walker.pos,swim=avatar.swim||0
    const ease=snap?1:1-Math.exp(-10*dt)
    // Critically damped rotation preserves angular velocity through direction changes.
    const error=delta(yaw,heading),rate=18,decay=Math.exp(-rate*dt)
    const impulse=yawSpeed+rate*error
    heading=snap?yaw:yaw+(error+impulse*dt)*decay
    yawSpeed=snap?0:(yawSpeed-impulse*rate*dt)*decay
    lagX=snap?pos.x:damp(lagX,pos.x,11.6,dt)
    lagZ=snap?pos.z:pos.z+damp(wrap(lagZ-pos.z),0,11.6,dt)
    elevation+=(clamp(.208+.128*swim-pitch,-.176,1.093)-elevation)*ease
    const target=zoom+.377*avatar.run-.42*swim
    distance=snap?target:damp(distance,target,7,dt)
    const nearer=1-smoothstep(distance,1.59,3.24)
    const shoulder=(.41-.104*nearer)*(1-.64*swim)
    const land=bob.floor+1.213-.27*(avatar.sit||0)+.175*nearer+.136*bob.bob
    const focus=land+swim*((avatar.buoy+.238)-land)
    const horiz=distance*cos(elevation),dy=distance*sin(elevation)
    const dx=sin(heading)*horiz+cos(heading)*shoulder+clamp(lagX-pos.x,-.42,.42)
    const dz=cos(heading)*horiz-sin(heading)*shoulder+clamp(lagZ-pos.z,-.42,.42)
    const limit=clearance(pos,focus,dx,dy,dz,car,fleet)
    // Retract immediately at an obstruction, then ease back out as it clears.
    extension=snap?limit:Math.min(limit,damp(extension,limit,6.6,dt))
    const reach=Math.hypot(dx,dz)*extension
    const close=1-smoothstep(reach,.18,1.46)
    const lift=close*(1.22+Math.max(0,-dy*extension))
    eye.set(pos.x+dx*extension,focus+dy*extension+lift,pos.z+dz*extension)
    eye.y=Math.max(eye.y,level(eye.x,eye.z)+.32)
    if(eye.x>32)eye.y=Math.max(eye.y,waveHeight(eye.x,eye.z,time.value)+.38)
    // In tight spaces frame the shoulders, leaving room above the head.
    const targetY=focus+.246*(1-smoothstep(reach,.45,1.98))
    return {yaw:heading,pitch:-Math.atan2(eye.y-targetY,Math.max(.001,reach)),fov:54+avatar.run*4+close*10}
  }
  return {update,scroll}
}
