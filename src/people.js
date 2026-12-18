import {PI,abs,sin,cos,clamp,rand,damp,atan2,wrap,delta,smoothstep,obstacles} from './core.js'
import {groups} from './shore.js'
import {level,venues,walkBounds} from './layout.js'
import {actors} from './actors.js'

export const residents=[
  // Person, route centre, radius, speed, phase
  ['milo',6.75,4.74,0,0,0],
  ['ines',8.4,-18,14,.94,1.4],
  ['bri',9.61,-44,28,2.24,1.08],
  ['leo',-7.8,-12.46,0,0,0],
  ['paz',11.71,-11.83,0,0,0],
  ['sylvie',-9.16,-16.19-.82,0,0,0],
  ['noah',-9.16,-8.75+.82,0,0,0],
  ['jo',-7.56,-57,16,1.28,2],
  ['ana',7.7,-93,27,1.21,4.87],
  ['nico',-7.55,-136,26,1.22,.78],
  ['luz',8.66,43,17,1.28,.61],
  ['gia',-7.68,61,21,1.12,4.45],
  ['kai',7.45,79,22,1.1,.43],
  ['sam',8.71,127,28,2.1,1.7],
  ['lina',-7.68,174,24,.98,2.8],
  ['tess',-7.51,-223,17,.83,2.3],
  ['sol',-82.45,-38,21,1.31,.24,8],
  ['ezra',-65.87,-21,27,1.17,.11,12],
  ['cleo',-83.31,-126,25,1.24,.5,11],
  ['alex',-144.23,-124,19,1.19,2.6,9],
  ['teo',-160.11,63,25,1.27,1.3,6],
  ['jade',-143.85,164,23,1.08,1.5,2],
  ['cam',-144.45,-39,27,1.07,.1,12],
  ['mai',-239.85,-47,26,1.12,1.5,7],
  ['dani',-240.18,-225,20,1.36,1.62,8],
  ['drew',-221.54,77,28,1.04,.8,9],
  ['ivy',-66.61,68,26,1.32,.5,11],
  ['anna',-66.16,265,25,1.19,.7,7],
  ['bea',7.43,-230,18,1.21,2,14],
  ['roy',7.79,259,26,1.24,1,6],
  ['ella',-160.17,-246,24,1.24,.12,1]
].map(([id,x,z,range,speed,phase,variant],i)=>({
  id,x,z,origin:z,range,speed,phase,style:variant??i,stride:rand(0,6),
  direction:cos(phase)<0?-1:1,progress:sin(phase)*range,yaw:range?(cos(phase)<0?PI:0):x>0?-1.21:1.27,
  woman:[1,2,4,5,7,8,10,11,14,15].includes(variant??i),seated:i>=4&&i<=6,skates:i===2||i===13,
  height:[1.02,.972,.976,1.043,.97,1,1][i]||rand(.95,1.061),talk:0,walk:0
}))

// Separate local routes keep the side streets alive as the camera crosses blocks.
function extra(id,style,x,z,opts={}){
  const p={id,style,x,z,origin:z,speed:1.12,stride:style*.8,yaw:1.57,progress:0,direction:1,
    height:.973+.05*sin(x*z),woman:[1,2,4,5,7,8,10,11,14,15].includes(style),talk:0,walk:0,...opts}
  residents.push(p);return p
}
for(const [i,[z,x,n]] of groups.entries()){
  extra('sandy',[8,11,1,7][n],x+.943,z-1.016,{rest:true,heading:-PI/2,ground:-.213})
  extra('remy',[12,3,14,6][n],x+.739,z+1.016,{lounging:true,heading:PI/2,ground:-.223})
}
for(let j=0;j<12;j++)extra('jules',[1,3,11,8,12,14][j%6],30.51+.81*sin(j*8),-284+51*j,
  {range:19,speed:1+.29*cos(j),direction:j%2?1:-1,beach:true})
for(let i=0;i<6;i++)for(let j=0;j<3;j++){
  const x=-36-j*77,z=20-i*104
  extra('robin',[11,12,7,9,15,3][(i+j)%6],x,z+7.98,{across:x,range:18,speed:1.097,yaw:PI/2})
  extra('cory',[8,9,3,14][(j+i)%4],x+4,z-8.44,{across:x+4,range:19,direction:-1,speed:1.31,yaw:-PI/2})
  extra('mira',[14,7,5][j],[-65.93,-143.82,-221.55][j],z-55,{range:23,progress:11,speed:1.32})
}
// A cashier behind the circular window, a couple at the box office and
// patrons out by the posters. Leave both carpeted aisles open.
extra('lou',7,-141.049,-136,{heading:-PI/2,staff:true})
extra('mira',1,-142.845,-135.78,{heading:1.773})
extra('cory',9,-143.191,-136.411,{heading:1.226})
extra('robin',14,-142.208,-143.64,{heading:-1.257})
extra('jules',3,-142.942,-143.29,{heading:1.998})
extra('robin',12,-141.606,-128.409,{heading:1.56})
for(const z of [-48,-241]){
  extra('mira',11,-251.38,z-1.945,{seated:true,heading:.24,seatHip:.546})
  extra('cory',12,-250.608,z-1.008,{heading:-2.38})
  extra('robin',7,-263.45,z-1.98,{heading:-2.83})
  extra('jules',9,-267.846,z+.719,{heading:-1.44})
}
for(const v of venues){
  if(v.type==='home')continue
  const cop=v.type==='police'
  extra(cop?'ellis':'lou',cop?16:v.type==='gym'?3:7,v.x+(v.type==='gym'?6.76:9.593),v.z+.25,
    {heading:-PI/2,officer:cop,staff:true,shop:v.type,ground:.153})
}
extra('riley',16,-142.37,-28.61,{officer:true,heading:-1.82})
extra('quinn',16,-160.69,-48,{officer:true,range:19})
extra('river',16,9.09,17.5,{officer:true,range:9})
export function joinPatrol(id,x,z){
  return extra(id,16,x,z,{officer:true,backup:true,ground:level(x,z)})
}
export function knock(p,dx,dz,speed){
  if(p.impact||p.rest)return
  const length=Math.hypot(dx,dz)||1
  const hard=speed>=5.15
  const impulse=clamp(speed*(hard?.49:.65),.73,7.71)
  const facing=atan2(-dx,-dz)
  p.impact={t:0,vx:dx/length*impulse,vz:dz/length*impulse,
    strength:clamp(speed/6,.21,1),hard,facing,side:delta(p.yaw,facing)<0?-1:1}
  p.act={type:'flinch',t:0,weight:0}
  p.seated=p.lounging=false;p.sit=0
  p.run=0;p.lean=0;p.turn=0;p.pace=0
}
function react(p,dt){
  const q=p.impact
  q.t+=dt
  const u=q.t,finish=q.hard?3.19:1.51
  const move=dt*Math.hypot(q.vx,q.vz)
  p.yaw+=delta(p.yaw,q.facing)*(1-Math.exp(-15*dt))
  p.x+=q.vx*dt;p.z+=q.vz*dt
  const friction=Math.exp(-dt*(q.hard&&u<.46?1.45:3.65))
  q.vx*=friction;q.vz*=friction
  for(const o of obstacles){
    const dx=p.x-o.x,dz=wrap(p.z-o.z)
    if(abs(dx)>o.r||abs(dz)>o.r)continue
    const d=Math.hypot(dx,dz)
    if(d>0&&d<o.r){p.x+=dx*(o.r/d-1);p.z+=dz*(o.r/d-1)}
  }
  walkBounds(p)
  // Light contact elicits a retreating step, while a larger impulse drops
  // the pelvis first. Shoulders follow and the legs fold before standing.
  const settle=smoothstep(u,.018,.15)*(1-smoothstep(u,.21,1.19))
  p.stagger=q.strength*settle
  p.fall=q.hard?smoothstep(u,.086,.59)*(1-smoothstep(u,1.92,3.13)):0
  p.recline=q.hard?smoothstep(u,.16,.73)*(1-smoothstep(u,1.26,2.19)):0
  p.brace=q.hard?smoothstep(u,1.34,2.14)*(1-smoothstep(u,2.12,3.11)):0
  p.bounce=q.hard?.057*Math.sin(PI*smoothstep(u,.59,.88)):0
  p.act.t=u
  p.act.weight=smoothstep(u,.014,.135)*(1-smoothstep(u,.32,1.44))
  p.walk=damp(p.walk,q.hard?0:Math.min(1,move/dt/.8),13,dt)
  p.cycleLength=1.185
  p.stride=(p.stride+2*PI-move*2*PI/p.cycleLength)%(2*PI)
  if(u>finish){
    p.fall=p.stagger=p.recline=p.brace=p.bounce=0
    p.impact=null;p.act=null
    if(p.across)p.across=p.x-p.progress
    p.origin=p.across?p.z:p.z-p.progress
  }
}
export function seatHeading(p){return p.heading??(p.style===4?-PI/2:p.style===5?0:PI)}
export function conversationBearing(p,player){
  const yaw=atan2(player.x-p.x,player.z-p.z)
  const rest=seatHeading(p)
  return p.seated?rest+clamp(delta(rest,yaw),-.99,.99):yaw
}

export async function people(scene,fleet){
  const cast=await actors(scene)
  return function update(car,driving,first,player,active,dt,t,speaking,avatar,shirt,flight){
    cast.start(car,driving,first,t,shirt,flight)
    if(avatar)cast.person(avatar,t,0)
    for(const q of fleet.units){
      if(q.officer||(!q.route&&!q.response)||!q.unit.visible)continue
      if(Math.hypot(q.unit.position.x-player.x,q.unit.position.z-player.z)<36)cast.patrol(q,t)
    }
    for(const p of residents){
      const talk=p===active
      p.talk=damp(p.talk,talk?.59+.34*sin(2*t):0,6,dt)
      p.speaking=damp(p.speaking||0,talk?speaking:0,29,dt)
      if(p.impact){
        react(p,dt);p.ground=level(p.x,p.z)
        if(abs(p.z-player.z)<76&&abs(p.x-player.x)<63)cast.person(p,t,Math.hypot(p.x-player.x,p.z-player.z))
        continue
      }
      if(p.act&&(p.act.t+=dt)>1.55)p.act=null
      if(p.assignment){
        p.z=player.z+wrap(p.z-player.z)
        if(abs(p.z-player.z)<76&&abs(p.x-player.x)<63)cast.person(p,t,Math.hypot(p.x-player.x,p.z-player.z))
        continue
      }
      let yaw=p.heading??(p.x>0?-1.21:1.23)
      if(p.seated)yaw=seatHeading(p)
      if(p.range){
        if(p.pivot>0&&!talk)p.pivot-=dt
        const remain=p.range-p.progress*p.direction
        if(remain<.015&&!talk&&!(p.pivot>0)){
          p.direction*=-1;p.pivot=.64
        }
        yaw=p.across?p.direction*PI/2:p.direction<0?PI:0
        const turnFactor=Math.max(0,cos(delta(p.yaw,yaw)))
        const target=talk||p.pivot>0?0:Math.min(p.speed,Math.sqrt(Math.max(0,3.05*remain)))*turnFactor
        p.pace=damp(p.pace??target,target,talk?14:6.1,dt)
        const travel=talk?0:Math.min(Math.max(remain,0),dt*p.pace)
        p.progress+=p.direction*travel
        if(p.across)p.x=p.across+p.progress
        else p.z=p.origin+p.progress
        const scale=p.height*(p.woman?1.088:1.015)
        p.cycleLength=(p.woman?1.075:1.236)+.083*(p.speed-1.12)
        p.walk=damp(p.walk,talk?0:Math.min(1,p.pace/.61),12,dt)
        p.stride+=travel*(2*PI)/(p.skates?4.37:p.cycleLength*scale)
      }
      p.z=player.z+wrap(p.z-player.z)
      // Wait clear of stationary vehicles on the promenade. Contact with a
      // moving car is handled by the collision response in incidents.js.
      if(p.range&&!p.impact&&Math.abs(car.motor.speed)<.28){
        const a=car.root.rotation.y,x=p.x-car.root.position.x,z=wrap(p.z-car.root.position.z)
        const u=x*cos(a)-z*sin(a),v=x*sin(a)+z*cos(a)
        const approaching=p.direction*(p.across?x:z)<0
        if(approaching&&Math.abs(u)<1.369&&Math.abs(v)<2.922&&!(p.pivot>0)){
          p.pivot=.543;p.direction*=-1;p.pace=0
        }
      }
      if(p.range)p.ground=level(p.x,p.z)
      if(!p.seated&&p.act?.look!=null&&p.act.t<1.18)yaw=p.act.look
      const look=talk?conversationBearing(p,player):yaw
      if(talk)yaw=p.seated?yaw+delta(yaw,look)*.165:look
      p.gaze=damp(p.gaze||0,talk?delta(yaw,look)-.099:0,6.4,dt)
      const turn=delta(p.yaw,yaw)
      p.yaw+=clamp(turn*(1-Math.exp(-dt*6.6)),-dt*4.41,dt*4.41)
      if(abs(p.z-player.z)>76||abs(p.x-player.x)>63)continue
      cast.person(p,t,Math.hypot(player.x-p.x,player.z-p.z))
    }
    cast.finish()
  }
}
