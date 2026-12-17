import {cos,sin,PI,wrap,clamp,smoothstep,delta,lerp,V,obstacles} from './core.js'
import {walkBounds,level,clearSight} from './layout.js'
import {carSpace} from './motion.js'
import {intersects} from './traffic.js'

// Play the same door, foot and seat tracks backwards to get in.
// The camera stays outside while the driver ducks under the coupe roof.
export function carDoor(car,walker,fleet,out,sound){
  const root=car.root,a=root.rotation.y,scale=root.scale.x,c=cos(a),s=sin(a)
  const point=(x,z)=>V(root.position.x+(c*x+s*z)*scale,0,root.position.z+(c*z-s*x)*scale)
  const near=carSpace(car,walker.pos.x,walker.pos.z)
  let dir=out?-1:Math.sign(near.u)||-1
  function clear(d){
    for(const [u,v] of [[1.74,.47],[1.69,-.08],[2.07,.01]]){
      const q=point(d*u,v),original=q.clone()
      walkBounds(q)
      if(q.distanceTo(original)>.08||intersects(fleet.cars,q.x,q.z,a,.31,.33))return false
      for(const o of obstacles)if(Math.hypot(o.x-q.x,wrap(o.z-q.z))<o.r)return false
    }
    return true
  }
  if(!clear(dir)){
    if(!clear(-dir))return null
    dir*=-1
  }
  const door=car.doors[dir],start=walker.pos.clone(),startYaw=walker.avatar.yaw
  const finish=point(dir*1.839,.854)
  const travel=out?0:Math.min(1.32,start.distanceTo(finish)/2.45)
  let age=0,closed=false
  const p=walker.avatar
  const duration=1.87+travel
  const path=[]
  if(!out&&Math.sign(near.u)!==dir){
    const end=near.v<0?-2.99:2.99
    path.push(point(-dir*1.65,end),point(dir*1.7,end))
  }else if(!out&&Math.abs(near.v)>2.29)path.push(point(dir*1.61,near.v))
  path.unshift(start);path.push(finish)
  const pathPoint=t=>{
      const f=clamp(t,0,.99999)*(path.length-1),i=Math.floor(f)
      return path[i].clone().lerp(path[i+1],f-i)
  }
  function tick(dt){
    age+=dt
    const t=clamp((age-travel)/1.87,0,1),u=out?t:1-t
    const open=smoothstep(u,.03,.31)*(1-smoothstep(u,.725,.959))
    door.pivot.rotation.y=dir*open*1.196
    if(!closed&&t>.925){sound.door();closed=true}
    const shift=smoothstep(u,.24,.705),stand=smoothstep(u,.388,.69)
    const outward=smoothstep(u,.154,.428)*(1-smoothstep(u,.725,.996))
    const reach=smoothstep(u,0,.056)*(1-smoothstep(u,.172,.29))+smoothstep(u,.531,.702)*(1-smoothstep(u,.834,.962))
    const loc=point(lerp(-.392,dir*1.839,shift),lerp(.421,.341,shift)+.513*smoothstep(u,.694,.847))
    let yaw=a+PI-dir*1.52*outward
    if(age<travel){
      const frac=age/travel
      loc.copy(pathPoint(frac))
      const front=pathPoint(frac+.03)
      const bearing=Math.atan2(front.x-loc.x,front.z-loc.z)
      yaw=startYaw+delta(startYaw,bearing)*smoothstep(frac,0,.27)
      yaw+=delta(yaw,a+PI)*smoothstep(frac,.62,1)
      p.stride=frac*start.distanceTo(finish)*4.29
    }
    const floor=lerp(root.position.y,level(finish.x,finish.z),stand)
    // Solve to a point on the actual moving door, expressed in rig space.
    const spot=u<.45?V(dir*.745,.791,-.064):V(dir*.894,.941,.737)
    door.panel.localToWorld(spot)
    spot.sub(loc);spot.y-=floor+.018
    spot.applyAxisAngle(V(0,1,0),-yaw).multiplyScalar(1/p.scale)
    p.doorTarget=spot
    Object.assign(p,{yaw,x:loc.x,z:loc.z,walk:age<travel?sin(PI*age/travel):0,run:0,air:0,turn:0,landing:0,lean:0,
      sit:1-stand,seatHip:.607,ride:1-smoothstep(u,.191,.613),doorHand:reach,doorSide:u<.45?-dir:dir,
      ground:floor,duck:sin(PI*smoothstep(u,.069,.706))*(car.red?1:.69),gaze:-dir*.37*outward})
    if(age>=duration){
      door.pivot.rotation.y=0
      walker.reset(finish.x,finish.z,a+PI)
      Object.assign(p,{ride:0,sit:0,doorHand:0,doorTarget:null,duck:0})
      return true
    }
    return false
  }
  function view(eye){
    eye.copy(point(dir*4.01,3.45));eye.y=root.position.y+1.88
    const aim=point(dir*1.06,.07);aim.y=root.position.y+.91
    clearSight(aim,eye)
    return {yaw:Math.atan2(eye.x-aim.x,eye.z-aim.z),pitch:-Math.atan2(eye.y-aim.y,Math.hypot(eye.x-aim.x,eye.z-aim.z))}
  }
  return {tick,view,out,dir}
}
