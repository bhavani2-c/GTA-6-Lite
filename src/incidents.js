import * as T from 'three'
import {PI,cos,sin,wrap,clamp,mesh,solid,cube} from './core.js'
import {knock,residents} from './people.js'
import {carSpace} from './motion.js'
import {level} from './layout.js'
import {pursuit} from './pursuit.js'

export function incidents(scene,fleet,cars,ui,sound){
  const chips=Array.from({length:22},(_,k)=>{
    const obj=mesh(scene,cube,solid({color:[0x292831,0xaeb8bf,0xffc388,0xf0ede0][k%4],metalness:.55,roughness:.31}))
    obj.visible=false;obj.scale.set(.031+.007*(k%7),.017,.057)
    return {obj,v:new T.Vector3(),life:0}
  })
  const police=pursuit(fleet,ui,sound),report=police.report
  for(const car of cars)car.motor.crash=(speed,other)=>{
    const a=car.root.rotation.y,cp=car.root.position
    const dir=car.motor.speed>=0?-1:1
    const k=clamp(speed/12,.17,1)
    sound.impact(k)
    if(other?.unit)report(1)
    if(speed>3.1)ui.toast('Impact  ·  '+Math.round(100*car.motor.damage)+'% damage',1390)
    for(const [j,p] of chips.entries()){
      p.obj.visible=true;p.life=.75+.047*j
      p.obj.position.set(cp.x+dir*2.34*sin(a)+.63*cos(j)*cos(a),cp.y+.56,cp.z+dir*2.34*cos(a)-.63*cos(j)*sin(a))
      p.v.set(4*cos(j*8)*k,1+3.71*k*Math.abs(sin(j)),4*sin(j*11)*k)
    }
  }
  function step(dt,car,driving,player,t,mode){
    const cp=car.root.position,speed=car.motor.speed
    if(driving&&Math.abs(speed)>.52)for(const p of residents){
      if(p.impact||p.rest||Math.abs(p.x-cp.x)>4||Math.abs(wrap(p.z-cp.z))>4)continue
      const {u,v,d}=carSpace(car,p.x,cp.z+wrap(p.z-cp.z))
      if(d>.235||v*speed>.4)continue
      const a=car.root.rotation.y,dir=-Math.sign(speed)
      knock(p,dir*sin(a)+Math.sign(u)*.68*cos(a),dir*cos(a)-Math.sign(u)*.68*sin(a),Math.abs(speed)+.94)
      sound.impact(.41);car.motor.hitPerson()
      report(p.officer?2:1)
    }
    for(const p of chips)if(p.life>0){
      const o=p.obj
      o.position.addScaledVector(p.v,dt)
      p.v.y-=10*dt;o.rotation.x+=dt*9;o.rotation.z+=dt*14
      const h=level(o.position.x,o.position.z)+.043
      if(o.position.y<h){o.position.y=h;p.v.y*=-.38;p.v.x*=.71;p.v.z*=.71}
      p.life-=dt;o.visible=p.life>0
    }
    police.update(dt,car,driving,player,t,mode)
  }
  return {report,step,police}
}
