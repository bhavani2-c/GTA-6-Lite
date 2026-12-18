import * as T from 'three'
import {V,PI,sin,cos,clamp,damp,wrap,delta,lerp,mesh,group,Batch,unlit,smoothstep} from './core.js'
import {stations,seats,onPier} from './layout.js'
import {residents,knock} from './people.js'
import {matte,metal,polished} from './surfaces.js'
const distance=(a,b)=>Math.hypot(a.x-b.x,wrap(a.z-b.z))
function fishingKit(scene){
  const root=group(scene),pole=group(root)
  const b=new Batch(pole)
  b.cyl(matte,0xc3955e,0,.014,0,.035,.442,.035)
  b.cyl(metal,0x193141,0,1.176,0,.016,2.056,.016)
  for(let j=0;j<6;j++){
    b.cyl(matte,0xfbb13d,0,.276+j*.38,0,.019,.041,.019)
    b.add(new T.TorusGeometry(.014,.002,5,12),polished,0xf4f6f1,0,.29+j*.38,.024,1,1,1,PI/2)
  }
  b.cyl(polished,0xdcc7ad,0,.118,.064,.109,.065,.109,0,0,PI/2)
  b.flush()
  const cork=mesh(root,new T.SphereGeometry(.071,12,9),unlit(0xff4728,1.67))
  const ring=mesh(root,new T.RingGeometry(.93,1,56),unlit(0xe7ffff,1.43,{transparent:true,opacity:.65,side:T.DoubleSide}))
  ring.rotation.x=-PI/2
  const line=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:24},()=>V())),new T.LineBasicMaterial({color:0xfffeda,transparent:true,opacity:.73}))
  line.frustumCulled=false;root.add(line)
  root.visible=false
  return (p,a,t)=>{
    root.visible=a?.type==='fish'
    if(!root.visible)return
    const u=a.t,cast=smoothstep(u,.25,.89),bite=u>a.bite
    const hand=p.hand||V(p.x,p.ground+1,p.z)
    pole.position.copy(hand)
    pole.rotation.set(-.38+cast*1.46+.04*sin(3*t)+(bite?.105*sin(13*t):0),p.yaw,0,'YXZ')
    const start=V(0,2.21,0).applyQuaternion(pole.quaternion).add(hand)
    cork.position.set(p.x+sin(p.yaw)*10,-.549+.058*sin(4*t)-(bite?.13*Math.abs(sin(9*t)):0),p.z+cos(p.yaw)*10)
    cork.position.lerp(start,1-cast);cork.position.y+=sin(PI*cast)*2.5
    ring.position.copy(cork.position);ring.position.y=-.491
    ring.visible=cast>=1
    ring.scale.setScalar(.21+(t*(bite?1.91:.71)%1)*.77)
    const attr=line.geometry.attributes.position
    for(let i=0;i<24;i++){
      const f=i/23,q=start.clone().lerp(cork.position,f)
      attr.setXYZ(i,q.x,q.y-.236*sin(PI*f),q.z)
    }
    attr.needsUpdate=true
  }
}
export function activities(scene,walker,ui,sound,report){
  const p=walker.avatar,pos=walker.pos,rod=fishingKit(scene)
  let a=null,cash=32,bait=0,catches=0,shirt=0
  function nearby(){
    if(a)return a.type==='fish'?{label:a.t>a.bite?'Reel in!':'Waiting for a bite · Esc to cancel'}:a.type==='sit'?{label:'Stand up'}:null
    if(walker.busy)return null
    let best=1.93,q=null
    for(const s of [...stations,...seats]){
      const r=distance(pos,s)
      if(r>=best||s.type==='sit'&&residents.some(n=>n.seated&&distance(n,s)<.5))continue
      best=r;q=s
    }
    if(pos.x>=32.3||pos.x< -265&&onPier(pos.z)&&best>1.41)return {type:'fish',label:'Cast a line'}
    if(!q&&p.ground<0&&Math.abs(pos.x-26.64)<1.92&&Math.abs(wrap(pos.z+6.71))<1.65)return {type:'climb',label:'Climb the deck'}
    return q
  }
  function stop(){
    if(a?.type==='sit')walker.reset(a.start.x,a.start.z,p.yaw)
    p.sit=0;p.seatHip=undefined;p.act=null;p.speaking=0
    a=null
  }
  function start(type,length,opts={}){
    a=p.act={type,t:0,length,weight:0,...opts}
  }
  function pay(cost){
    if(cash<cost){ui.toast('Catch a fish to earn more cash');return false}
    cash-=cost
    return true
  }
  function key(key){
    if(key==='Escape'&&a){stop();return true}
    if(a){
      if(key==='KeyX'||key==='Space'){
        if(a.type==='fish'){
          if(a.t<a.bite)ui.toast('Too soon · wait for the float to dip')
          else{
            const prize=['Pompano','Blue runner','Snapper','Mullet'][catches%4]
            cash+=6;catches++
            ui.toast(prize+' caught  ·  +$6  ·  '+catches+' landed',2750)
            sound.foot(true)
          }
        }
        stop()
      }
      return true
    }
    if(walker.busy)return true
    if(key==='KeyX'){
      const q=nearby()
      if(!q){ui.toast('Move close to a seat, counter or shoreline');return true}
      if(q.type==='sit'){
        start('sit',Infinity,{q,start:pos.clone(),from:p.yaw})
      }else if(q.type==='fish'){
        p.yaw=pos.x>0?PI/2:-PI/2
        start('fish',12,{bite:(bait?1.61:3.24)+Math.random()*1.95})
        if(bait)bait--
      }else if(q.type==='gym'){
        p.yaw=PI/2;start('gym',4.82);ui.toast('Training  ·  3 squats')
      }else if(q.type==='shop'&&pay(3)){
        p.energy=60;ui.toast('Mango juice  ·  faster sprint for 60 s  ·  $'+cash+' left')
      }else if(q.type==='bait'&&pay(2)){
        bait+=3;ui.toast('Faster bites for '+bait+' casts  ·  $'+cash+' left')
      }else if(q.type==='police'){
        report(0);ui.toast('Checked in at the front desk  ·  all clear')
      }else if(q.type==='home'){
        p.shirt=[6,3,9,12][++shirt%4];ui.toast('Changed shirt')
      }else if(q.type==='rest'||q.type==='hotel'&&pay(8)){
        p.energy=90;start('rest',2.16);ui.toast('Resting  ·  sprint boost for 90 s  ·  $'+cash+' left')
      }else if(q.type==='climb')walker.jump(Math.atan2(pos.x-26.64,wrap(pos.z+6.71)))
      return true
    }
    const type=({KeyL:'laugh',KeyV:'wave',KeyG:'scold',KeyJ:'punch'})[key]
    if(!type)return false
    const radius=type==='punch'?1.63:4.2
    let target=null,best=radius
    for(const n of residents){
      const d=distance(n,pos)
      if(!n.rest&&!n.impact&&!n.lounging&&d<best){target=n;best=d}
    }
    const turn=target&&type!=='laugh'?delta(p.yaw,Math.atan2(target.x-pos.x,wrap(target.z-pos.z))):0
    const pivotTime=Math.max(.17,Math.abs(turn)/7.3)
    start(type,type==='punch'?.65:type==='laugh'?2.07:1.68,{target,turn,pivotTime,from:p.yaw})
    // Finish a large change of facing before the hand reaches its target.
    if(type==='punch')a.t-=Math.max(0,pivotTime-.219)
    if(type==='scold'){
      ui.toast(target?'“Hey, watch it!”   ·   “Take it easy!”':'“Hey, watch it!”')
      if(target){target.act={type:'flinch',weight:.62,t:0,look:p.yaw+turn+PI}}
    }
    if(type==='wave'&&target)target.act={type:'wave',t:0,weight:1}
    return true
  }
  function step(dt,keys){
    if(!a)return
    a.t+=dt
    if(a.turn){
      const lead=a.type==='punch'?Math.max(0,a.pivotTime-.219):0
      const blend=smoothstep(a.t+lead,0,a.pivotTime)
      p.yaw=a.from+blend*a.turn
      a.pivot=clamp(a.turn,-1,1)*sin(PI*blend)
    }
    a.weight=a.length===Infinity?smoothstep(a.t,0,.38)
      :smoothstep(a.t,0,.155)*(1-smoothstep(a.t,a.length-.186,a.length))
    if(a.type==='sit'){
      const v=smoothstep(a.t,0,.58),q=a.q
      p.x=lerp(a.start.x,q.x,v);p.z=a.start.z+wrap(q.z-a.start.z)*v
      p.yaw=a.from+delta(a.from,q.yaw)*v;p.seatHip=(q.height+.079)/p.scale;p.sit=v
      if(a.t>.51&&(keys.KeyW||keys.KeyA||keys.KeyD||keys.KeyS))stop()
      return
    }
    if(a.type==='fish'){
      if(a.t>a.bite&&!a.warned){a.warned=true;sound.foot(true)}
      if(a.t>a.bite+2.16){ui.toast('It got away · X to cast again');stop();return}
    }
    if(a.type==='laugh')p.speaking=.59+.39*sin(18*a.t)
    if(a.type==='punch'&&a.t>.241&&!a.did){
      a.did=true
      if(a.target&&distance(a.target,pos)<1.67){
        knock(a.target,sin(p.yaw),cos(p.yaw),4.56)
        sound.impact(.29);report(a.target.officer?2:1)
      }
    }
    if(a.t>=a.length){
      if(a.type==='gym'){p.energy=75;ui.toast('Set complete · faster sprint for 75 s')}
      stop()
    }
  }
  function draw(t,visible){
    rod(p,a,t)
    const q=visible?nearby():null
    const el=document.getElementById('action')
    el.hidden=!q
    if(q&&el.lastElementChild.textContent!==q.label)el.lastElementChild.textContent=q.label
    el.classList.toggle('bite',!!q&&q.label==='Reel in!')
    document.getElementById('view').classList.toggle('resting',a?.type==='rest')
  }
  return {key,step,draw,get active(){return a},get money(){return cash}}
}
