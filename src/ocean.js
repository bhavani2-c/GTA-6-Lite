import * as T from 'three'
import {beachHeight} from './layout.js'

const {sin,cos,max,min}=Math
const {smoothstep,clamp,damp}=T.MathUtils
export const seaLevel=-.63
export const surfDepth=(x,z)=>x>32?max(0,seaLevel-beachHeight(x,z)):0

// The contact surface and shader use identical long swells and breaking waves.
// The very short ripples in the fragment shader only affect the reflection.
export function waveHeight(x,z,t){
  const shore=1-smoothstep(x,44,82)
  const crest=sin(1.08*x+t*1.36+.61*sin(.33*z)+.23*cos(.89*z-t*.41))
  return seaLevel+shore*(.105*crest+.063*max(0,crest)**5)
    +.058*sin(x*1.68+z*.43+t*1.45)+.043*sin(x*2.89-t*1.12+sin(z*1.2))
    +.119*(1-shore)*sin(.464*x+.123*z+.93*t)
}
export const waveCode=`
float waveLift(vec2 p,float t){
  float shore=1.-smoothstep(44.,82.,p.x);
  float crest=sin(1.08*p.x+t*1.36+.61*sin(.33*p.y)+.23*cos(.89*p.y-t*.41));
  return shore*(.105*crest+.063*pow(max(0.,crest),5.))
    +.058*sin(p.x*1.68+p.y*.43+t*1.45)+.043*sin(p.x*2.89-t*1.12+sin(p.y*1.2))
    +.119*(1.-shore)*sin(.464*p.x+.123*p.y+.93*t);
}`

// Depth relative to mean sea level governs switching gait. Each small wave
// can lift the body without making the swimmer stand up and lie down again.
export function immersion(p,x,z,dt,t,pace,pressed,airborne){
  const d=surfDepth(x,z)
  const atSea=x>32
  const surface=atSea?waveHeight(x,z,t):seaLevel
  const contact=atSea?max(0,surface-beachHeight(x,z)):0
  const s=airborne?0:smoothstep(d,.92,1.36)
  p.swim=damp(p.swim,s,s<p.swim?11:8.7,dt)
  if(Math.abs(p.swim-s)<.001)p.swim=s
  p.wade=smoothstep(d,.03,.96)*(1-p.swim)
  p.depth=d
  p.surface=surface
  p.wet=atSea&&contact>.04&&!airborne?max(p.wet,min(1,contact/1.38)):max(0,p.wet-dt*.037)
  if(!p.swim){
    p.buoy=surface;p.buoySpeed=0;p.effort=0;p.stroke=0;p.scull=0
    return
  }
  // A damped float moves with the water, filtering the shortest crests.
  const bow=waveHeight(x+.38*sin(p.yaw),z+.38*cos(p.yaw),t)
  const target=surface*.53+bow*.47
  let remaining=dt
  while(remaining>0){
    const h=min(remaining,1/90)
    p.buoySpeed+=((target-p.buoy)*119-15.8*p.buoySpeed)*h
    p.buoy+=p.buoySpeed*h
    remaining-=h
  }
  p.effort=damp(p.effort,smoothstep(pace,.07,1.29)*p.swim,pressed?5.5:3.8,dt)
  p.stroke+=dt*(2.46+min(2.75,pace)*1.43)
  p.scull+=dt*3.62
}

export function resetWater(p,x,z,t){
  const swim=smoothstep(surfDepth(x,z),.92,1.36)
  Object.assign(p,{swim,depth:surfDepth(x,z),wet:swim,effort:0,wade:0,stroke:0,scull:0,
    buoySpeed:0,surface:seaLevel,buoy:waveHeight(x,z,t)})
}

// Height of the rig origin. The hips sit deeper when treading water and
// rise as the body pitches forward and the legs start kicking.
export function floatingBase(p){
  const u=p.effort
  return p.buoy-(1.468-.377*u)*p.scale+.022*sin(p.scull)+.021*u*cos(p.stroke*2)
}

export const swimmer={value:new T.Vector4(0,0,0,0)}
export const ripples={value:Array.from({length:12},()=>new T.Vector4(0,0,-50,0))}
export const sprayCode=`
uniform vec4 swimmer;
uniform vec4 wakes[12];
float wash(vec2 uv,float clock,float drift){
  float f=0.;
  for(int i=0;i<12;i++){
    vec4 q=wakes[i];
    float age=clock-q.z;
    if(age<0.||age>2.15)continue;
    float r=length(uv-q.xy)+.065*drift;
    float rad=.068+age*(.69+.17*q.w);
    float edge=abs(r-rad)/(.034+age*.087);
    float foam=.54*exp(-edge*edge)+.59*exp(-r*r/(.04+.31*age));
    f+=foam*q.w*pow(max(0.,1.-age/2.15),2.);
  }
  return f;
}
`

export function waterEffects(scene,sound){
  const count=126,particles=Array.from({length:count},()=>({life:0}))
  // Project each ballistic drop as a soft glint. Cap its angular size and
  // fade across the near plane so spray cannot block the waterline camera.
  const drops=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 local;
      varying float strength;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix[3];
        local=position.xy;
        strength=smoothstep(.16,.78,-p.z);
        vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        p.xy+=local*min(size,max(.0,-p.z)*vec2(.0044,.0062));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 local;
      varying float strength;
      void main(){
        float rr=dot(local,local);
        float edge=1.-smoothstep(.37,1.,rr);
        vec2 light=local-vec2(.21,.32);
        float glint=exp(-6.6*dot(light,light));
        vec3 sky=vec3(.48,.99,1.03)+vec3(1.78,1.45,1.24)*glint;
        gl_FragColor=vec4(sky,edge*strength*(.36+.46*glint));
      }`
  }),count)
  drops.frustumCulled=false;drops.visible=false
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(drops)
  const dummy=new T.Object3D()
  let cursor=0,ring=0,previous=0,lastWake=-1,lastStride=0,wasWet=false
  function disturb(x,z,t,power,n){
    ripples.value[ring++%ripples.value.length].set(x,z,t,power)
    const y=waveHeight(x,z,t)
    for(let i=0;i<n;i++){
      const d=particles[cursor++%count],a=i*2.4+Math.random(),v=(.23+Math.random())*power
      Object.assign(d,{x:x+.08*cos(a),y,z:z+.08*sin(a),vx:cos(a)*v,vz:sin(a)*v,
        vy:(1.17+2.14*Math.random())*power,life:.63,size:.006+.013*Math.random()})
    }
  }
  return (p,dt,t)=>{
    const wet=p&&p.x>32&&p.surface>p.ground+.016&&!p.airHeight
    swimmer.value.set(p?.x||0,p?.z||0,wet?1:0,p?.swim||0)
    if(wet){
      const {x,z,yaw,swim,effort,stroke}=p
      const moving=p.walk>.23,phase=Math.floor((stroke+.16)/Math.PI),step=Math.floor(p.stride/Math.PI)
      if(!wasWet){
        disturb(x,z,t,.69,15)
        if(moving)sound.splash(.55)
      }
      if(swim>.38){
        if(phase!==previous&&effort>.31){
          const k=phase%2?-1:1,r=.36*k
          const hand=p.strokeHands?.[k===1?0:1]
          disturb(hand?.x??(x+sin(yaw)*.83+r*cos(yaw)),hand?.z??(z+cos(yaw)*.83-r*sin(yaw)),t,.77+.29*effort,21)
          sound.splash(.42+effort*.39)
        }
        if(t-lastWake>(effort>.32?.19:.68)){
          const back=effort*.76
          disturb(x-back*sin(yaw),z-back*cos(yaw),t,.3+effort*.32,effort>.35?6:0)
          lastWake=t
        }
      }else if(moving&&step!==lastStride){
        const k=step%2?-.126:.126
        disturb(x+cos(yaw)*k,z-sin(yaw)*k,t,.47+.41*p.walk,9)
        sound.splash(.44)
      }
      previous=phase;lastStride=step
    }
    wasWet=!!wet
    drops.count=0
    for(const d of particles){
      if(d.life<=0)continue
      d.life-=dt;d.vy-=9.81*dt
      d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt
      if(d.y<waveHeight(d.x,d.z,t)-.02){d.life=0;continue}
      dummy.position.set(d.x,d.y,d.z)
      dummy.scale.setScalar(d.size*clamp(d.life*6,0,1))
      dummy.scale.y*=1+.36*Math.abs(d.vy)
      dummy.updateMatrix()
      drops.setMatrixAt(drops.count++,dummy.matrix)
    }
    drops.visible=drops.count>0
    if(drops.visible)drops.instanceMatrix.needsUpdate=true
  }
}
