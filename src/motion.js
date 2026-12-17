import * as T from 'three'
import {time,PI,sin,cos,abs,max,min,clamp,damp,wrap,delta,lerp,smoothstep,V,mesh,obstacles} from './core.js'
const toMPH=2.236936
const axle=2.938
const approach=(v,t,d)=>v<t?min(v+d,t):max(v-d,t)
import {roadContact,walkBounds,level,platform,onBeachRamp} from './layout.js'
import {repel,overlap} from './traffic.js'
import {immersion,resetWater,surfDepth,floatingBase} from './ocean.js'
function tracks(scene){
  const size=420
  const pos=new T.BufferAttribute(new Float32Array(size*18),3).setUsage(T.DynamicDrawUsage)
  const buffer=new T.BufferGeometry();buffer.setAttribute('position',pos)
  const m=new T.MeshBasicMaterial({color:0x241b20,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.48})
  const strips=mesh(scene,buffer,m,0,.027,0,false,false);strips.frustumCulled=false
  let slot=0,prev=null
  return (car,on)=>{
    if(!on){prev=null;return}
    let {x,z}=car.root.position,a=car.root.rotation.y
    const corners=[-.968,-.777,.777,.968].map(x0=>[x+x0*cos(a)+1.469*sin(a),z-x0*sin(a)+1.469*cos(a)])
    if(prev){
      const d=Math.hypot(corners[0][0]-prev[0][0],corners[0][1]-prev[0][1])
      if(d<.09)return
      if(d<3)for(let k of [0,2]){
        let idx=slot*6
        for(const [u,v] of [prev[k],prev[k+1],corners[k],corners[k],prev[k+1],corners[k+1]])pos.setXYZ(idx++,u,0,v)
        slot=(slot+1)%size
      }
      pos.needsUpdate=true
    }
    prev=corners
  }
}

export function drivetrain(scene,car,fleet){
  let v=0,side=0,yawRate=0,steer=0,rpm=860,gear=0,shift=0,roll=0,pitch=0,heave=0
  const {root,body,wheels,brake,wheel,needles}=car
  const pos=root.position
  const skid=tracks(scene)
  const state={damage:0,kick:0,crash:null,mph:0,gear:'P',rpm,skid:0,load:0,shift:0,speed:0,yaw:0,park,step,hitPerson(){state.kick=.51;v*=.61;side*=.4}}
  function park(){
    v=side=yawRate=0;gear=0
    state.speed=state.mph=0;state.gear='P'
  }
  function step(keys,dt,enabled,t){
    const prevV=v
    const up=enabled&&!!(keys.KeyW||keys.ArrowUp),down=enabled&&!!(keys.KeyS||keys.ArrowDown)
    const hand=enabled&&!!keys.Space
    const desired=Number(up)-Number(down)
    const braking=up&&down||desired*v<-.015
    const gas=desired!==0&&!braking&&!hand
    const turn=enabled?(Number(!!(keys.KeyA||keys.ArrowLeft))-Number(!!(keys.KeyD||keys.ArrowRight))):0
    const speed=abs(v)
    const divisor=1+.0088*v*v
    const target=turn*.59/(hand?Math.sqrt(divisor):divisor)
    steer=damp(steer,target,turn?7:10,dt)
    if(braking||hand)v=approach(v,0,(hand?8.74:10.81)*dt)
    else if(gas){
      v+=desired*(desired>0?(car.red?7.65:6.28)-abs(v)*.076:4.2)*dt
    }else v=approach(v,0,dt*(1.55+.045*speed))
    const offRoad=level(pos.x,pos.z)>.08
    if(offRoad)v*=Math.exp(-.39*dt)
    v=clamp(v*(1-.0029*speed*dt),-8.8,(car.red?36.4:33.6)*(1-state.damage*.29))
    state.kick*=Math.exp(-dt*6.8)
    // Body-frame bicycle model. With the rear axle unloaded, slip decays
    // much more slowly and the weight transfer pushes the tail outwards.
    const desiredYaw=v*Math.tan(steer)/axle
    yawRate=damp(yawRate,clamp(desiredYaw*(hand?1.44:1),-1.91,1.91),hand?4.9:9.3,dt)
    const grip=hand&&speed>1.7?1.82:13.6
    side=clamp((side+v*yawRate*dt)*Math.exp(-grip*dt),-8.5,8.5)
    const oldA=root.rotation.y,oldX=pos.x,oldZ=pos.z
    let a=oldA+yawRate*dt
    const c=cos(a),s=sin(a)
    root.rotation.y=a
    pos.x+=(-v*s+side*c)*dt;pos.z+=(-v*c-side*s)*dt
    // Sweep both axles and the chassis centre against solid street furniture.
    let impulse=0
    const q={x:0,z:0}
    for(const offset of [-1.52,1.52,0]){
      const x=pos.x+s*offset,z=pos.z+c*offset
      q.x=x;q.z=z
      if(roadContact(q,.991,obstacles)){
        const dx=q.x-x,dz=q.z-z
        pos.x+=dx;pos.z+=dz
        impulse=max(impulse,Math.sign(v)*(s*dx+c*dz)/dt)
      }
    }
    const other=fleet.cars.find(q=>overlap(q,pos.x,pos.z,a,1,2.595))
    if(other||impulse>.03){
      const impact=other?Math.abs(v):Math.min(impulse,Math.abs(v))
      if(impact>1.12&&state.kick<.12){
        const strength=clamp(impact/14,.13,1)
        state.damage=clamp(state.damage+strength*.245,0,1)
        state.kick=strength
        state.crash?.(impact,other)
        if(other&&other.style>=0){
          other.jolt={x:-Math.sign(v)*s*strength,z:-Math.sign(v)*c*strength,t:0}
          if(other.route)other.pace=0
        }
      }
      if(other){pos.x=oldX;pos.z=oldZ;root.rotation.y=oldA}
      side*=.27
      if(other||impulse>Math.abs(v)*.56){
        v=impact>.94?-Math.sign(v)*impact*.226:0
        yawRate*=-.54
      }else v=approach(v,0,impulse*.974+dt*.81)
    }
    // Independent wheel travel and a sprung chassis over ramps and sidewalk edges.
    let sum=0,bank=0,slope=0
    for(const w of wheels){
      const x=w.hub.position.x,z=w.z
      const h=level(pos.x+c*x+s*z,pos.z-s*x+c*z)
      sum+=h;bank+=h*Math.sign(x);slope-=h*Math.sign(z)
      w.hub.position.y=.356+h/root.scale.x
    }
    const lift=sum*.25
    pos.y=damp(pos.y,lift,18,dt)
    for(const w of wheels)w.hub.position.y-=pos.y/root.scale.x
    const accel=clamp((v-prevV)/max(.001,dt),-11,11)
    roll=damp(roll,clamp(-yawRate*v*.005+bank/3.48,-.132,.132),7.4,dt)
    pitch=damp(pitch,accel*.0039+slope/5.876,6.1,dt)
    heave=damp(heave,(.0038*sin(t*18)+.0019*sin(t*31))*min(speed*.135,1),19,dt)
    body.rotation.set(pitch,0,roll,'YXZ');body.position.y=heave+state.kick*.038*sin(44*t)
    for(const w of wheels){
      w.hub.rotation.y=w.z<0?steer/(1.-steer*w.hub.position.x/axle):0
      if(!hand||w.z<0)w.spin.rotation.x-=v*dt/.356
    }
    const g=v<-.05?-1:abs(v)<.05&&!gas?0:1+Number(v>7.1)+Number(v>13.8)+Number(v>21)+Number(v>28)
    if(g!==gear){if(gear>0&&g>0)shift=.24;gear=g}
    shift=max(0,shift-dt)
    rpm=damp(rpm,(830+(speed*[0,478,266,191,148,121][abs(g)]||0)+(gas?365:0))*(1.-.21*shift/.24),9,dt)
    const slip=clamp((hand?speed*.13:0)+max(0,abs(side)-1)*.51,0,1)
    skid(car,slip>.12&&!offRoad)
    wheel.rotation.z=steer*1.76
    needles[0].rotation.z=2.27-speed*toMPH/120*4.54
    needles[1].rotation.z=-1.07;needles[2].rotation.z=2.27-rpm/8000*4.54
    brake.color.setRGB(braking||hand?2.83:.845,.006,.014)
    Object.assign(state,{speed:v,mph:Math.round(abs(v)*toMPH),gear:g<0?'R':g||'P',rpm,load:gas?1:0,skid:slip,shift,yaw:yawRate})
  }
  return state
}

// Signed distance to the car in its own frame, independent of heading.
export function carSpace(car,x,z){
  const a=car.root.rotation.y,dx=x-car.root.position.x,dz=z-car.root.position.z
  const u=dx*cos(a)-dz*sin(a),v=dx*sin(a)+dz*cos(a)
  return {u,v,d:Math.hypot(max(abs(u)-1,0),max(abs(v)-2.54,0))}
}
export function walking(){
  const pos=V(),velocity=V()
  const avatar={
    controlled:true,style:6,scale:1.035,talk:0,speaking:0,gaze:0,yaw:0,
    stride:0,walk:0,run:0,cycleLength:1.35,x:0,z:0,ground:0,
    // The ankle targets are local to the driver. Sample each sole separately
    // so one foot can stay on the road while the other steps up onto the curb.
    groundAt(x,z){
      const c=cos(this.yaw),s=sin(this.yaw)
      const X=pos.x+(c*x+s*z)*this.scale,Z=pos.z+(c*z-s*x)*this.scale
      const y=terrain(X,Z)
      return this.swim>.01||this.air>.01||Math.abs(y-this.ground)>.225?this.ground:y
    }
  }
  resetWater(avatar,0,0,0)
  let floor=0,height=0,vy=0,airborne=false,charge=0,lastGround=0,land=0,climb=null
  const terrain=(x,z)=>Math.max(level(x,z),platform(x,z),(x>=19.95&&x<=20.91&&!onBeachRamp(z))?.687:-Infinity)
  function reset(x,z,a){
    pos.set(x,0,z)
    resetWater(avatar,x,z,time.value)
    floor=height=terrain(x,z)
    if(avatar.swim)floor=height=lerp(height,floatingBase(avatar),avatar.swim)
    velocity.setScalar(0)
    airborne=false;vy=charge=land=0;climb=null
    Object.assign(avatar,{x,z,ground:height,yaw:a,stride:0,walk:0,run:0,gaze:0,lean:0,turn:0,air:0,landing:0,climbing:0})
  }
  function jump(yaw){
    if(airborne||charge||climb||avatar.depth>.78)return
    // Use a hand-assisted step for a low platform directly in front.
    for(let i=1;i<=8;i++){
      const x=pos.x-sin(yaw)*i*.155,z=pos.z-cos(yaw)*i*.155
      const top=platform(x,z)
      if(top-height>.24&&top-height<1.38){
        climb={x:x-.36*sin(yaw),z:z-.36*cos(yaw),start:pos.clone(),y:height,top,time:0}
        avatar.yaw=yaw+PI;return
      }
    }
    charge=.104
  }
  function step(dt,yaw,keys,car,fleet,active,people,sound){
    const x=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
    const f=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
    const p=avatar
    const boost=(p.energy||0)>0
    p.energy=Math.max(0,(p.energy||0)-dt)
    const deep=surfDepth(pos.x,pos.z),water=smoothstep(deep,0,1.12)
    const pressed=x!==0||f!==0,fast=keys.ShiftLeft||keys.ShiftRight
    const landPace=(fast?(boost?5.26:4.31):1.52)*(1-water*(fast?.605:.381))
    // Alternating catches add propulsion. Horizontal drag is quadratic at
    // speed and a glide remains after the player releases the controls.
    const waterPace=(fast?2.52:1.59)*(1+.096*sin(2*p.stroke-.62))
    const speed=active||climb?0:lerp(landPace,waterPace,p.swim)
    const want=V(x*cos(yaw)-f*sin(yaw),0,-f*cos(yaw)-x*sin(yaw)).normalize().multiplyScalar(speed)
    const before=velocity.length()
    const change=want.clone().sub(velocity)
    const resistance=(pressed?3.8:1.65)+.66*before
    const traction=airborne?3.4:pressed?(before>speed?10.2:8.6):12.3
    const drag=change.length()*(1-Math.exp(-resistance*dt))
    change.clampLength(0,lerp(traction*dt,drag,p.swim))
    velocity.add(change)
    if(charge>0&&(charge-=dt)<=0){vy=4.66;airborne=true;charge=0}
    land*=Math.exp(-dt*9.1)
    if(active)velocity.setScalar(0)
    const old=pos.clone()
    const was=height
    if(climb){
      const u=clamp((climb.time+=dt)/.75,0,1)
      height=lerp(climb.y,climb.top,smoothstep(u,.04,.79))+.084*sin(PI*u)
      pos.lerpVectors(climb.start,climb,smoothstep(u,.26,1));pos.y=0
      p.climbing=sin(PI*u);velocity.setScalar(0)
      if(u>=1){climb=null;p.climbing=0;land=.54}
    }else{
      pos.addScaledVector(velocity,dt)
      if(airborne){height+=vy*dt-5.71*dt*dt;vy-=11.42*dt}
      walkBounds(pos,height)
      repel(fleet.cars,pos)
      for(const vehicle of [car]){
        const approxZ=vehicle.root.position.z+wrap(pos.z-vehicle.root.position.z)
        const {u,v,d}=carSpace(vehicle,pos.x,approxZ)
        if(d>=.32)continue
        const a=vehicle.root.rotation.y
        let du=u-clamp(u,-1,1),dv=v-clamp(v,-2.54,2.54)
        if(d<.001){pos.copy(old);continue}
        const scale=(.324-d)/d
        pos.x+=(du*cos(a)+dv*sin(a))*scale;pos.z+=(-du*sin(a)+dv*cos(a))*scale
      }
      for(const person of people){
        if(height>(person.ground??0)+.4&&(person.fall>.53||person.rest))continue
        const dx=pos.x-person.x,dz=wrap(pos.z-person.z),d=Math.hypot(dx,dz)
        const width=.677+.162*(person.fall||0)
        if(d<width&&d>.001){pos.x+=dx*(width/d-1);pos.z+=dz*(width/d-1)}
      }
      for(const o of obstacles){
        if(height>o.top)continue
        const dx=pos.x-o.x,dz=wrap(pos.z-o.z),d=Math.hypot(dx,dz)
        if(d<o.r&&d>.001){pos.x+=dx*(o.r/d-1);pos.z+=dz*(o.r/d-1)}
      }
      walkBounds(pos,height)
      const ground=terrain(pos.x,pos.z)
      if(!airborne&&p.swim<.001&&ground<height-.22){airborne=true;vy=0}
      if(!airborne||height<=ground&&vy<=0){
        if(airborne){land=clamp(-vy/4.3,0,1);if(deep>.02)sound.splash(.88);else sound.foot(pos.x>11)}
        height=ground;vy=0;airborne=false
      }
    }
    p.air=damp(p.air||0,airborne?1:0,14,dt)
    p.landing=land+.77*sin(PI*charge/.148)
    p.lift=vy
    const distance=active||climb?0:Math.hypot(pos.x-old.x,pos.z-old.z)
    const pace=min(distance/dt,speed+.8)
    immersion(p,pos.x,pos.z,dt,time.value,pace,pressed,airborne)
    if(p.swim)height=lerp(height,floatingBase(p),p.swim)
    p.base=level(pos.x,pos.z)
    p.airHeight=airborne?Math.max(0,height-terrain(pos.x,pos.z)):0
    if(airborne&&height>was&&p.airHeight>.1)lastGround=height-p.airHeight
    floor=damp(floor,airborne?lerp(lastGround,height,.47):height,airborne?9:16,dt)
    p.x=pos.x;p.z=pos.z;p.ground=height
    let turn=0
    if(pace>.055){
      const heading=Math.atan2(pos.x-old.x,pos.z-old.z)
      const diff=delta(p.yaw,heading)
      const arc=lerp(8.2,3.91,p.swim)*dt
      turn=clamp(diff*(1-Math.exp(-dt*(11.3-5.4*p.swim))),-arc,arc)
      p.yaw+=turn
    }
    p.turn=damp(p.turn||0,clamp(turn/dt*.19,-1,1),9,dt)
    p.lean=damp(p.lean||0,clamp((pace-before)/dt/10,-1,1),6.7,dt)
    const gaze=delta(p.yaw,yaw+PI)
    p.gaze=damp(p.gaze,clamp(gaze,-.56,.56)*(1-smoothstep(abs(gaze),1.05,2.49)),7,dt)
    p.walk=damp(p.walk,min(1,pace/.895),13.5,dt)
    p.run=damp(p.run,smoothstep(pace,1.72,3.96)*(1-water),8.2,dt)
    p.cycleLength=lerp(1.447,boost?2.85:2.573,p.run)*(1-.224*p.wade)/p.scale
    const oldPhase=p.stride
    p.stride+=Math.min(distance,pace*dt)*(2*PI)/(p.cycleLength*p.scale)*(1-p.air*.92)
    if(!airborne&&!climb&&p.depth<.016&&Math.floor(p.stride/PI)>Math.floor(oldPhase/PI)){
      sound.foot((pos.x>11&&pos.x<18)||pos.x>21)
    }
    const cycle=p.stride,stride=p.walk*(1-p.swim),run=1+.44*p.run
    return {floor,sway:.019*sin(cycle-.4)*stride,bob:(-.018*cos(cycle*2-.37)+.002*sin(cycle*4))*stride*run,
      roll:.005*sin(cycle-.3)*stride,pitch:.0023*sin(cycle*2-.83)*stride*run}
  }
  return {pos,step,reset,jump,avatar,get busy(){return !!(charge||airborne||climb||avatar.depth>.78||avatar.swim>.02)}}
}
