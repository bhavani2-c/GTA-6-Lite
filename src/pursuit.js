import {PI,abs,sin,cos,clamp,damp,delta,lerp,wrap,obstacles,smoothstep} from './core.js'
import {level,nearestAve,streetZ,nearestStreet,walkBounds} from './layout.js'
import {residents,joinPatrol} from './people.js'
import {intersects,overlap,repel} from './traffic.js'
import {carSpace} from './motion.js'
import {patrolMap,roadPoint,distance} from './patrol-map.js'

const {min,max,atan2,hypot,sqrt}=Math
const towards=(a,b)=>atan2(b.x-a.x,wrap(b.z-a.z))
const moveTowards=(value,target,amount)=>value+clamp(target-value,-amount,amount)

// Follow a short section of the path rather than steering at every grid point.
// Replanning includes vehicles that have moved since the previous route.
function aimAlong(agent,goal,map,traffic,car,reach,dt){
  agent.reroute-=dt
  if(!agent.routePlan||agent.reroute<=0){
    agent.routePlan=map.path(agent,goal,traffic,car)
    agent.reroute=car?.265:.319
  }
  const plan=agent.routePlan
  while(plan.length>1&&distance(agent,plan[1])<distance(agent,plan[0]))plan.shift()
  if(!plan.length)return null
  let aim=plan[0]
  for(let j=1;j<plan.length&&distance(aim,agent)<reach;j++){
    if(j>1&&!map.clear(agent,plan[j],true))break
    aim=plan[j]
  }
  return aim
}

function spawnPoint(goal,heading,ordinal,fleet,car){
  const road=roadPoint(goal),avenue=nearestAve(road.x),street=streetZ(nearestStreet(road.z))
  // Approach along the road behind the target. If the block ends, send the
  // car from the far side of the junction, in an open gap in traffic.
  const forward=road.across?sin(heading):cos(heading)
  const dir=(forward<0?-1:1)*(ordinal?-1:1)
  for(const sign of [dir,-dir]){
    for(let gap=34+ordinal*9;gap<91;gap+=5){
      const x=road.across?road.x+gap*sign:avenue+sign*2
      const z=road.across?street-sign*2:road.z+gap*sign
      const a=road.across?sign*PI/2:sign===1?0:PI
      if(x< -233||x>3||distance({x,z},car.root.position)<9)continue
      if(!intersects(fleet.cars,x,z,a,1.06,3.2))return {x,z,a}
    }
  }
}

function driveUnit(q,goal,car,player,fleet,roads,priority,driving,dt){
  const r=distance(q,goal),gap=distance(q,player)
  const traffic=fleet.cars,root=car.root
  const targetSpeed=driving&&priority?abs(car.motor.speed):0
  const offset=priority?(driving?6.5:4.1):1.5
  const approach=max(0,priority?min(r-(driving?1.15:4.1),gap-offset):r-1.15)
  const aim=aimAlong(q,goal,roads,traffic,driving&&priority?null:root,3.42+.218*q.pace,dt)
  const turn=aim?delta(q.a,towards(aim,q)):0
  const bend=abs(turn)
  const clear=approach>.26&&aim&&distance(q,aim)>.31
  let speed=clear?min(priority?18.8+priority*2.6:8.6,
    sqrt(targetSpeed*targetSpeed+13.8*approach),4.25+18.5*Math.exp(-3.46*bend)):0
  // Read the next bend early enough to brake before the corner.
  const plan=q.routePlan
  if(plan.length>7&&abs(delta(q.a,towards(plan[min(plan.length-1,16)],q)))>.36)
    speed=min(speed,8.45)
  if(q.jolt&&q.jolt.t<.45)speed=0
  if(q.reverse>0){
    q.reverse-=dt;speed=-2.65
  }
  const pace=q.pace
  q.pace=moveTowards(pace,speed,dt*(speed>pace?6.75:10.75))
  // Limit curvature by wheelbase and steer more gently at high speed.
  const limit=min(1.65,.37*abs(q.pace),10.2/max(1,abs(q.pace)))
  q.steer=damp(q.steer,clamp(turn*2.53,-limit,limit),8.6,dt)
  let blocked=false
  const steps=Math.ceil(abs(q.pace)*dt/.28)+1
  for(let i=0;i<steps;i++){
    const ds=q.pace*dt/steps,a=q.a+q.steer*dt/steps
    const x=q.x-ds*sin(a),z=q.z-ds*cos(a),v={x,z,a,w:q.w,d:q.d}
    if(!roads.clear(q,v)||intersects(traffic,x,z,a,q.w,q.d,q)
      ||overlap(v,root.position.x,root.position.z,root.rotation.y,1.04,2.63)
      ||!driving&&overlap(v,player.x,player.z,0,.68,.68)){
      blocked=true;break
    }
    q.x=x;q.z=z;q.a=a;q.odometer+=ds
  }
  q.waiting=blocked||clear&&abs(q.pace)<.24?q.waiting+dt:0
  if(blocked){
    q.pace=0
    if(q.waiting>.52){q.reverse=.97;q.reroute=0;q.waiting=0}
  }
  q.pitch=damp(q.pitch||0,.0038*clamp((q.pace-pace)/dt,-9,8),6.1,dt)
  q.bank=damp(q.bank||0,-.008*q.steer*q.pace,7.3,dt)
}

function assign(p){
  p.assignment={x:p.x,z:p.z,origin:p.origin,progress:p.progress}
  p.pace=p.pace||0
  p.routePlan=null;p.reroute=0;p.run=0;p.turn=0;p.lean=0
  return p
}
function standDown(p){
  const post=p.assignment
  p.assignment=null
  if(p.backup){
    residents.splice(residents.indexOf(p),1)
    return
  }
  p.progress=post.progress;p.origin=post.origin
  p.pace=p.walk=p.run=p.turn=p.lean=0
  p.x=post.x;p.z=post.z;p.ground=level(p.x,p.z)
  p.routePlan=null
}

function runOfficer(p,target,car,fleet,paths,driving,pursuing,dt){
  const root=car.root,cp=root.position
  const gap=distance(p,target)
  const carGap=carSpace(car,p.x,cp.z+wrap(p.z-cp.z)).d
  // Brake at the edge of the surf while still facing the swimmer.
  const offshore=!driving&&target.x>34
  const radius=driving?carGap:offshore?distance(p,{x:34,z:target.z}):gap
  const stop=offshore?.32:pursuing?1.03:.23
  const maxSpeed=pursuing?(driving&&abs(car.motor.speed)>5?3.85:4.64):1.62
  // Aim for the driver's window and leave space for the open door.
  const a=root.rotation.y
  const destination=driving?{x:cp.x-1.96*cos(a)+.17*sin(a),z:cp.z+1.96*sin(a)+.17*cos(a)}:target
  const node=aimAlong(p,destination,paths,fleet.cars,root,.85+p.pace*.146,dt)
  const nearby=!driving&&gap<1.69&&paths.clear(p,target)
  const aim=nearby?target:node
  const bearing=towards(p,radius<1.45||!aim?target:aim)
  const turn=clamp(delta(p.yaw,bearing)*(1-Math.exp(-12*dt)),-7.4*dt,7.4*dt)
  p.yaw+=turn
  const before=p.pace
  const targetPace=aim&&distance(aim,p)>.09?min(maxSpeed,sqrt(12*max(0,radius-stop)))*max(0,cos(delta(p.yaw,bearing))):0
  p.pace=moveTowards(before,targetPace,dt*8.6)
  const ds=min(dt*p.pace,max(0,radius-stop))
  const prev={x:p.x,z:p.z}
  p.x+=sin(p.yaw)*ds;p.z+=cos(p.yaw)*ds
  repel(fleet.cars,p)
  for(const other of residents){
    if(other===p||other.fall>.2||other.rest)continue
    const dx=p.x-other.x,dz=wrap(p.z-other.z)
    if(abs(dx)>.56||abs(dz)>.56)continue
    const d=hypot(dx,dz)
    if(d>0&&d<.56){p.x+=dx*(.56/d-1);p.z+=dz*(.56/d-1)}
  }
  walkBounds(p)
  const point=carSpace(car,p.x,cp.z+wrap(p.z-cp.z))
  if(point.d<.34&&point.d<carGap||p.x>34.6||!paths.clear(prev,p)&&paths.passable(prev)){
    p.x=prev.x;p.z=prev.z
  }
  const travel=distance(p,prev),v=min(5,travel/dt)
  p.ground=level(p.x,p.z)
  p.turn=damp(p.turn,clamp(turn/dt*.165,-1,1),7,dt)
  p.lean=damp(p.lean,clamp((p.pace-before)/dt*.087,-1,1),7,dt)
  p.walk=damp(p.walk,min(1,v/.88),13,dt)
  p.run=damp(p.run,smoothstep(v,1.7,4.12),8.6,dt)
  p.cycleLength=lerp(1.4,2.58,p.run)/(p.height*1.015)
  p.stride+=travel*2*PI/(p.cycleLength*p.height*1.015)
  const contact=pursuing&&!offshore&&radius<1.49&&paths.clear(p,target)
  if(contact&&!p.act)p.act={type:'scold',t:0,weight:.78}
  return contact
}

// A single incident follows the player across car changes and the shoreline.
// Responders are ordinary traffic and pedestrians as far as collisions go.
export function pursuit(fleet,ui,sound){
  const roads=patrolMap(true,obstacles),paths=patrolMap(false,obstacles)
  const units=[],runners=[]
  const badge=document.getElementById('patrol'),title=badge.querySelector('strong')
  const detail=badge.querySelector('small'),meter=badge.querySelector('i')
  const stars=badge.querySelector('b')
  let heat=0,age=0,unseen=0,contact=0,stopped=0,last=null
  function release(){
    heat=age=unseen=contact=0
    for(const q of units){
      q.alert=false;q.depart=0;q.reroute=0
      const sign=cos(q.a)<0?-1:1
      q.home={x:nearestAve(q.x)+sign*2,z:q.z-sign*127}
    }
    for(const p of runners)p.reroute=0
  }
  function report(n){
    if(!n){release();return}
    if(stopped>0)return
    if(!heat){age=0;last=null}
    heat=min(3,heat+n)
    unseen=contact=0
    for(const q of units){q.alert=true;q.reroute=0;q.home=null}
    ui.toast(heat>1?'Backup requested':'Incident reported  ·  Police responding',1570)
  }
  function backup(q,player,car){
    // Step off the side of the closest cruiser facing the sidewalk.
    const side=Math.sign((player.x-q.x)*cos(q.a)-wrap(player.z-q.z)*sin(q.a))||1
    for(const k of [side,-side]){
      const x=q.x+k*1.61*cos(q.a),z=q.z-k*1.61*sin(q.a)
      if(!paths.passable({x,z})||carSpace(car,x,car.root.position.z+wrap(z-car.root.position.z)).d<.56)continue
      if(intersects(fleet.cars,x,z,0,.38,.38))continue
      const p=joinPatrol(runners.length?'vera':'cruz',x,z)
      p.yaw=towards(p,player)
      runners.push(assign(p))
      p.cruiser=q
      q.officer=p
      return
    }
  }
  function update(dt,car,driving,player,t,mode){
    const {flight,transfer,walker,action}=mode
    const flying=flight.aboard
    if(stopped>0)stopped=max(0,stopped-dt)
    if(!heat&&!units.length&&!runners.length&&!stopped){
      badge.hidden=true
      return
    }
    const moving=abs(car.motor.speed)
    const target=heat&&unseen>1.2&&last?last:player
    const road=roadPoint(target)
    if(heat){
      if(!last)last={x:player.x,z:player.z}
      age+=dt
      const required=heat>1?2:1
      if(units.length<required&&age>.12+.68*units.length){
        const heading=driving?car.root.rotation.y:walker.avatar.yaw-PI
        const next=spawnPoint(player,heading,units.length,fleet,car)
        if(next)units.push(fleet.dispatch(next.x,next.z,next.a))
      }
      if(!flying&&!transfer&&!driving&&runners.length<required){
        const candidate=residents.filter(p=>p.officer&&!p.staff&&!p.assignment&&!p.impact&&distance(p,player)<29)
          .sort((p,q)=>distance(p,player)-distance(q,player))[0]
        if(candidate)runners.push(assign(candidate))
      }
    }
    let closest=null,nearestCar=null,visible=false,held=false,best=Infinity
    // Officers stop on dry sand, but can still see a wading player.
    const shore=player.x>34?{x:34,z:player.z}:player
    const observe=(o,d)=>{
      if(d<best){closest=o;best=d}
      if(!flying&&player.x<40&&d<(driving?66:39)&&paths.clear(o,shore))visible=true
    }
    for(let i=units.length-1;i>=0;i--){
      const q=units[i]
      q.z=player.z+wrap(q.z-player.z)
      const d=distance(q,player)
      if(!heat){
        q.depart+=dt
        if(!q.officer&&(d>95||q.depart>21&&d>47)){
          fleet.recall(q);units.splice(i,1);continue
        }
      }
      const curb=distance(q,road)
      q.parked=!!heat&&!driving&&abs(q.pace)<1.2&&curb<(q.parked?8.5:5.3)
      const onScene=q.parked||q.officer&&!driving&&d<35||!heat&&(stopped||q.officer)
      if(onScene)q.pace=moveTowards(q.pace,0,dt*11.5)
      else driveUnit(q,heat?road:q.home,car,player,fleet,roads,heat,driving,dt)
      if(!heat)continue
      observe(q,d)
      if(!nearestCar||d<distance(nearestCar,player))nearestCar=q
      // The deputy approaches the stopped vehicle or continues on foot.
      if(!q.officer&&runners.length<(heat>1?2:1)&&!flying&&!transfer&&(!driving||moving<1.2)&&
        (curb<13&&abs(q.pace)<2.24||q.waiting>.38&&d<39||age>5&&d<25&&abs(q.pace)<.8))backup(q,player,car)
      if(driving&&moving<.74&&d<8.5&&abs(q.pace)<1&&paths.clear(q,player))held=true
    }
    for(let i=runners.length-1;i>=0;i--){
      const p=runners[i],d=distance(p,player)
      if(p.impact)continue
      if(!stopped&&(!heat&&distance(p,p.assignment)<.49||d>77&&distance(p.assignment,player)>77)){
        if(p.cruiser)p.cruiser.officer=null
        standDown(p);runners.splice(i,1);continue
      }
      if(heat)observe(p,d)
      const active=heat>0||stopped>0
      const touch=runOfficer(p,active?target:p.assignment,car,fleet,paths,active&&driving,active,dt)
      if(touch&&target===player&&(!driving||moving<1.44)&&!walker.busy)held=true
      if(stopped&&!driving&&d<2.6){
        const avatar=walker.avatar
        avatar.yaw+=delta(avatar.yaw,towards(player,p))*(1-Math.exp(-dt*5.9))
      }
    }
    if(heat){
      if(visible||age<2.55)last={x:player.x,z:player.z}
      unseen=visible||age<2.55?0:unseen+dt
      if(transfer||flying||stopped)held=false
      contact=clamp(contact+(held?1:-2.6)*dt/(driving?2.45:.96),0,1)
      if(contact>=1){
        stopped=2.08
        car.motor.park()
        if(action.active)action.key('Escape')
        release()
        ui.toast('Stopped by beach patrol  ·  Warning issued',2080)
      }else if(unseen>8+heat*1.6){
        release();ui.toast('Pursuit ended  ·  All clear')
      }
    }
    sound.siren(heat?nearestCar:null,player,t,heat)
    badge.hidden=!heat&&!stopped
    if(badge.hidden)return
    const search=unseen>1.2,detain=contact>.013
    const label=stopped?'Stopped':detain?'Police stop':search?'Searching':'In pursuit'
    const link=closest?.assignment?'Officer':'Patrol car'
    const line=stopped?'Warning issued':search?'Out of sight':closest?link+'  ·  '+Math.round(best)+' m':'Responding'
    if(title.textContent!==label)title.textContent=label
    if(detail.textContent!==line)detail.textContent=line
    const level='★'.repeat(heat)+'☆'.repeat(3-heat)
    if(stars.textContent!==level)stars.textContent=level
    badge.classList.toggle('search',search)
    meter.style.transform='scaleX('+(stopped?stopped/2.08:detain?contact:search?1-unseen/(8+heat*1.6):1)+')'
  }
  return {report,update,get heat(){return heat},get held(){return stopped>0},get searching(){return unseen>1.2}}
}
