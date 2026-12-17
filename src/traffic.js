import * as T from 'three'
import {makeCar,paint,axles,radii,tracks} from './traffic-models.js'
import {PI,V,cos,sin,abs,clamp,lerp,wrap,cube,shade,quad,solid,mesh,canvas,unlit,group} from './core.js'
import {aves,streetZ,signalAt,nearestStreet,nearestAve} from './layout.js'

const palette=[0xe2e6e3,0x365784,0x172334,0x933f3b,0xe9b580,0x526865,0xaba8a0,0x496896,0x591833,0xfdcb34]
const temp=new T.Object3D(),wMat=new T.Matrix4()
function batch(scene,geometry,material,count=64){
  const obj=new T.InstancedMesh(geometry,material,count)
  obj.frustumCulled=false
  obj.castShadow=material!==shade&&!material.isMeshBasicMaterial
  obj.receiveShadow=material!==shade
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.count=0;scene.add(obj)
  return obj
}
// Test the two local axes of both rectangles, including on diagonal approaches.
export function overlap(a,x,z,angle,w,d){
  const dx=x-a.x,dz=wrap(z-a.z)
  if(abs(dx)>6.3||abs(dz)>6.3)return false
  const c=abs(cos(angle-a.a)),s=abs(sin(angle-a.a))
  return abs(dx*cos(a.a)-dz*sin(a.a))<a.w+c*w+s*d&&abs(dx*sin(a.a)+dz*cos(a.a))<a.d+c*d+s*w&&
    abs(dx*cos(angle)-dz*sin(angle))<w+c*a.w+s*a.d&&abs(dx*sin(angle)+dz*cos(angle))<d+c*a.d+s*a.w
}
export function intersects(cars,x,z,a,w,d,ignore){
  for(const q of cars)if(q!==ignore&&overlap(q,x,z,a,w,d))return true
  return false
}
export function repel(cars,pos){
  for(const q of cars){
    const x=pos.x-q.x,z=wrap(pos.z-q.z)
    if(abs(x)>3.75||abs(z)>3.75)continue
    const c=cos(q.a),s=sin(q.a),u=x*c-z*s,v=x*s+z*c
    const du=u-clamp(u,-q.w,q.w),dv=v-clamp(v,-q.d,q.d),r=Math.hypot(du,dv)
    if(r>.0001&&r<.372){
      pos.x+=(du*c+dv*s)*(.373/r-1)
      pos.z+=(dv*c-du*s)*(.373/r-1)
    }
  }
}
function circuit(j,i){
  const r=8.22,x1=aves[j]+2.06,x0=aves[j+1]-2.06,z1=streetZ(i)+2.06,z0=streetZ(i+1)-2.06
  const width=x1-x0-2*r,depth=z1-z0-2*r,arc=r*PI/2,total=2*(width+depth+2*arc)
  return t=>{
    let d=(t%total+total)%total
    let x=x1,z=z1-r,a=0
    for(const len of [depth,width,depth,width]){
      const q=Math.min(d,len)
      x-=sin(a)*q;z-=cos(a)*q;d-=q
      if(d<=0)break
      const turn=Math.min(d,arc)
      x+=r*(cos(a+turn/r)-cos(a));z-=r*(sin(a+turn/r)-sin(a))
      a+=turn/r;d-=turn
      if(d<=0)break
    }
    return {x,z,a}
  }
}
// Look ahead only on straight segments. A car that has already committed
// to a turn must keep moving when the signal changes.
function approachLight(q,t){
  const j=nearestStreet(q.z),c=cos(q.a),s=sin(q.a)
  const across=abs(s)>.997
  if(!across&&abs(c)<.997)return Infinity
  const meters=across?(q.x-nearestAve(q.x))*s:(q.z-streetZ(j))*c
  if(meters<11.32||meters>32)return Infinity
  const signal=signalAt(t,j,across)
  if(signal===2||signal===1&&meters<14&&q.pace>4.5)return Infinity
  return Math.max(0,meters-13.1)
}
export function traffic(scene,coupe){
  const models=Array.from({length:4},(_,k)=>makeCar(k).map(([g,m])=>batch(scene,g,m)))
  const shadows=batch(scene,quad,shade,64*5)
  const spokes=batch(scene,cube,solid({color:0xc5c5c6,roughness:.26,metalness:.86}),64*4*8)
  const groups=[...models.flat(),shadows,spokes],cars=[]
  const parked=(x,z,a,style,color)=>cars.push({x,z,a,style,color,w:.977,d:2.434,odometer:0})
  const cruise=(route,start,speed,style,color)=>{
    const q={...route(start),style,color:style===3?0xffb917:color,w:.979,d:2.437,route,odometer:start,speed,pace:speed}
    if(!intersects(cars,q.x,q.z,q.a,q.w,q.d))cars.push(q)
  }
  parked(-4.91,-28.15,PI,-1,0)
  let parkedVehicle=coupe
  function park(v){
    parkedVehicle=v
    const {x,z}=v.root.position
    Object.assign(cars[0],{x,z,a:v.root.rotation.y,w:1,d:2.59})
  }
  for(let j=0;j<4;j++)for(let i=0;i<6;i++){
    const side=(i+j)%2?1:-1
    const z=streetZ(i)-52
    if(j||i>0)parked(aves[j]+side*4.918,z+(j*13+i*7)%42-21,side>0?0:PI,(i+j*3)%3,palette[(j*8+i*3)%9])
    if(j===1||j===2)parked(aves[j]-side*4.91,z-20.02,side<0?0:PI,(i+j)%3,palette[(j*6+i+1)%9])
  }
  for(let j=0;j<4;j++)for(let s of [-1,1]){
    const line=t=>({x:aves[j]+2.06*s,z:wrap(-s*t),a:s>0?0:PI})
    cruise(line,74+22*j+(s===1?11:0),8.56+j*.42,(j+(s>0?1:2))%4,s===1?0xd0c5b4:0x9c2732)
    cruise(line,416+j*29,8.77+j*.39,(j+2)%4,palette[(j*3+2+s)%9])
  }
  cruise(circuit(0,0),63,7.71,3,0xf9af1b)
  cruise(circuit(1,1),134,7.31,0,0xd3e4e7)
  cruise(circuit(2,0),186,7.24,2,0xe4a054)
  cruise(circuit(1,4),81,7.66,3,0xf3ae2e)
  cruise(circuit(0,3),255,6.94,1,0x2e4a52)
  cruise(circuit(2,2),24,8.21,0,0x87a698)
  // Reuse the sedan geometry, with independent reflective door markings and strobes.
  const moving=cars.filter(q=>q.route)
  parked(-147.19,-30.9,0,0,0xf9fbfd)
  const units=[cars.at(-1),...moving.filter(q=>q.style===0).slice(0,3)]
  const stripe=solid({map:canvas(768,176,(c,w,h)=>{
    c.fillStyle='#162938';c.fillRect(0,0,w,h)
    c.fillStyle='#dbb986';c.fillRect(0,8,w,7);c.fillRect(0,h-15,w,7)
    c.fillStyle='white';c.textAlign='center';c.font='italic 900 105px Arial';c.fillText('POLICE',384,108)
    c.font='bold 34px Arial';c.fillText('S O U T H    B E A C H',384,148)
  })})
  const flare=canvas(128,128,c=>{
    const halo=c.createRadialGradient(64,64,0,64,64,64)
    for(const [u,a] of [[0,1],[.075,.67],[.2,.23],[.46,.062],[1,0]])halo.addColorStop(u,'rgba(255,255,255,'+a+')')
    c.fillStyle=halo;c.fillRect(0,0,128,128)
  })
  function livery(q){
    q.color=0xe8ece9
    const o=q.unit=group(scene)
    mesh(o,cube,solid({color:0x19212c}),0,1.527,.06).scale.set(1.14,.068,.218)
    q.lights=[]
    for(const k of [-1,1]){
      const tag=mesh(o,quad,stripe,k*.971,.758,.02,false)
      tag.rotation.y=k*PI/2;tag.scale.set(1.825,.399,1)
      const bar=mesh(o,cube,unlit(k===1?0x167aff:0xfe1638),k*.313,1.59,.061)
      bar.scale.set(.52,.082,.196)
      const glow=new T.Sprite(new T.SpriteMaterial({map:flare,color:k>0?0x1259ff:0xff143d,
        transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
      glow.position.copy(bar.position);glow.position.y+=.048
      glow.scale.set(2.47,1.49,1);o.add(glow)
      const reflection=mesh(o,quad,unlit(k>0?0x164aff:0xf61a3a,1,{map:flare,
        transparent:true,depthWrite:false,blending:T.AdditiveBlending}),k*1.53,.052,.13,false,false)
      reflection.rotation.x=-PI/2;reflection.scale.set(5.4,9.3,1)
      const lamp=mesh(o,cube,bar.material,.426*k,.724,-2.367,false,false)
      lamp.scale.set(.167,.052,.071)
      q.lights.push({bar,glow,reflection})
    }
  }
  for(const q of units)livery(q)
  const garage=[]
  function dispatch(x,z,a){
    let q=garage.pop()
    if(!q){
      q={style:0,w:.979,d:2.437,response:true}
      livery(q)
    }
    Object.assign(q,{x,z,a,odometer:0,pace:7,steer:0,alert:true,jolt:null,
      routePlan:null,reroute:0,waiting:0,depart:0,reverse:0,bank:0,pitch:0,officer:null,home:null})
    cars.push(q);units.push(q)
    return q
  }
  function recall(q){
    q.unit.visible=false
    cars.splice(cars.indexOf(q),1)
    units.splice(units.indexOf(q),1)
    garage.push(q)
  }
  function tick(dt,t,player,car,driving){
    const cp=car.root.position
    for(const q of moving){
      const clear=p=>!(overlap(p,cp.x,cp.z,car.root.rotation.y,1.057,2.61)||
        !driving&&overlap(p,player.x,player.z,0,.53,.53)||
        intersects(cars,p.x,p.z,p.a,q.w,q.d,q))
      let free=1
      for(let k=1;k<=6;k++){
        const p=q.route(q.odometer+1.41*k)
        if(!clear({...p,w:1.08,d:2.59})){free=(k-1)/6;break}
      }
      const stop=approachLight(q,t),limit=Math.sqrt(7.42*stop)
      q.pace=lerp(q.pace,Math.min(q.speed*free,limit),1-Math.exp(-dt*(free<1||limit<q.pace?5:1.1)))
      const advance=Math.min(q.pace*dt,stop),next=q.route(q.odometer+advance)
      if(advance<=.00001)q.pace=0
      if(clear({...next,w:q.w,d:q.d})){
        Object.assign(q,next);q.odometer+=advance
      }else q.pace=0
    }
    const spot=parkedVehicle.root
    spot.position.z=player.z+wrap(cars[0].z-player.z)
    spot.visible=abs(player.x-cars[0].x)<115&&abs(player.z-spot.position.z)<119
    car.root.visible=driving||Math.hypot(cp.x-player.x,cp.z-player.z)<150
    for(const q of units){
      q.unit.visible=Math.hypot(q.x-player.x,wrap(q.z-player.z))<133
      q.unit.position.set(q.x,0,player.z+wrap(q.z-player.z))
      q.unit.rotation.set(q.pitch||0,q.a,q.bank||0,'YXZ')
      q.lights.forEach(({bar,glow,reflection},k)=>{
        const flashing=q.alert&&sin(t*15.2+k*PI)>.037
        bar.material.color.setHex(k?0x247aff:0xff1241).multiplyScalar(flashing?9:.63)
        glow.visible=reflection.visible=flashing
        reflection.material.opacity=.64
      })
    }
    for(const o of groups)o.count=0
    for(const q of cars){
      const dz=wrap(q.z-player.z)
      if(q.style<0||Math.hypot(q.x-player.x,dz)>133)continue
      const j=q.jolt
      const impulse=j?Math.sin(j.t*6.1)*Math.exp(-j.t*2.4):0
      if(j&&(j.t+=dt)>1.46)q.jolt=null
      temp.position.set(q.x+impulse*(j?.x||0),0,player.z+dz+impulse*(j?.z||0))
      temp.rotation.set(.056*impulse+(q.pitch||0),q.a+.079*impulse,.047*impulse+(q.bank||0),'YXZ')
      temp.scale.setScalar(1);temp.updateMatrix()
      for(const o of models[q.style]){
        if(o.material===paint)o.setColorAt(o.count,new T.Color(q.color))
        o.setMatrixAt(o.count++,temp.matrix)
      }
      wMat.makeRotationX(-PI/2).scale(V(3.26,7.64,1)).setPosition(0,.029,0)
      shadows.setMatrixAt(shadows.count++,wMat.premultiply(temp.matrix))
      if(Math.hypot(q.x-player.x,dz)>47)continue
      for(let s of [-1,1])for(let end of [-1,1]){
        wMat.makeRotationX(-PI/2).scale(V(.806,1.056,1)).setPosition(s*tracks[q.style],.032,end*axles[q.style])
        shadows.setMatrixAt(shadows.count++,wMat.premultiply(temp.matrix))
      }
      for(let s of [-1,1])for(let end of [-1,1])for(let k=0;k<(q.style===2?5:7);k++){
        const r=radii[q.style],angle=-q.odometer/r+k*2*PI/(q.style===2?5:7)
        wMat.makeRotationX(angle+.097).scale(V(.022,.17,q.style===2?.047:.028))
        wMat.setPosition(s*(tracks[q.style]+(q.style===1?.136:.124)),r+.122*cos(angle),end*axles[q.style]+.122*sin(angle))
        spokes.setMatrixAt(spokes.count++,wMat.premultiply(temp.matrix))
      }
    }
    for(const o of groups){
      o.visible=o.count!==0;o.instanceMatrix.needsUpdate=true
      if(o.instanceColor)o.instanceColor.needsUpdate=true
    }
  }
  return {tick,cars,moving,park,units,dispatch,recall}
}
