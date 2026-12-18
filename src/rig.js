import * as T from 'three'
import {seat,pilotScale} from './flight-controls.js'
const {clamp,lerp,smoothstep}=T.MathUtils
const {sin,cos,max,min}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)

// Cyclic Hermite interpolation through heel strike, loading, passing and lift.
function gait(a,cycle){
  const k=(cycle/(2*Math.PI)%1+1)%1*a.length
  const i=Math.floor(k),f=k-i,get=j=>a[(i+j+a.length)%a.length]
  return lerp(get(0),get(1),f*f*(3-2*f))+.5*f*(1-f)*((1-f)*(get(1)-get(-1))-f*(get(2)-get(0)))
}
const reachArm=[-.91,-1,-.45,.30,.87,.93,.48,-.18]
const foreSwing=[-.72,-1,-.71,.07,.79,1,.78,.11]
const weightShift=[-.19,.58,.99,.81,.19,-.58,-.99,-.81]
const crawlArm={
  x:[.04,.14,.51,.4,.22,.87,.81,.33],
  y:[.13,-.14,-.48,-.28,.27,.86,.87,.35],
  z:[1,.97,.22,-.86,-1,-.41,.64,.98]
}
const crawlFore={
  x:[-.08,-.11,-.28,-.43,-.15,-.36,-.22,-.18],
  y:[-.15,-.52,-1,-.83,-.27,-.81,-.62,-.27],
  z:[1,.83,.35,-.54,-.97,-.49,.89,1]
}
const identity=new T.Quaternion(),front=V(0,0,1)
const tmpMat=new T.Matrix4()
const rotation=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const vector=(a,b)=>b.clone().sub(a)
function basis(direction,across){
  const z=direction.clone().normalize()
  const y=z.clone().cross(across).normalize()
  const x=y.clone().cross(z).normalize()
  return new T.Quaternion().setFromRotationMatrix(tmpMat.makeBasis(x,y,z))
}

// Bone pivots and vectors are in the same right-handed metre space as the
// street. In the rest pose all palette matrices are identity matrices.
export class Pose {
  constructor(joints){
    this.list=joints.map(([name,parent,start,end],id)=>{
      const from=V(...start),axis=V(...end).sub(from)
      return {name,id,parent,from,dir:axis.clone().normalize(),length:axis.length(),q:new T.Quaternion(),m:new T.Matrix4(),p:V(),end:V()}
    })
    this.j=Object.fromEntries(this.list.map(b=>[b.name,b]))
    for(const b of this.list)b.parent=this.list[b.parent]
  }
  transform(b,q,point){
    b.q.copy(q)
    b.p.copy(point)
    b.end.copy(b.dir).applyQuaternion(q).multiplyScalar(b.length).add(point)
    b.m.makeRotationFromQuaternion(q)
    b.m.setPosition(point.clone().sub(b.from.clone().applyQuaternion(q)))
  }
  inherit(b,delta){
    const p=b.from.clone().applyMatrix4(b.parent.m)
    const q=delta?b.parent.q.clone().multiply(delta):b.parent.q
    this.transform(b,q,p)
  }
  aim(b,target,at=null){
    const start=at||b.from.clone().applyMatrix4(b.parent.m)
    const q=b.parent.q
    const swing=new T.Quaternion().setFromUnitVectors(b.dir.clone().applyQuaternion(q),target.clone().normalize())
    this.transform(b,swing.multiply(q),start)
  }
  orientHand(side,direction,across,wrist){
    const prefix=side+'Hand',h=this.j[prefix]
    const middle=this.j[prefix+'Middle1'],pink=this.j[prefix+'Pinky1'],index=this.j[prefix+'Index1']
    let original=basis(vector(h.from,middle.from),vector(pink.from,index.from))
    const q=basis(direction,across).multiply(original.invert())
    // Distribute pronation between the wrist and the forearm. Leaving the
    // entire twist on the carpal joint would pinch the wrist at full lock.
    const fore=h.parent,axis=vector(fore.p,fore.end).normalize()
    const relative=q.clone().multiply(fore.q.clone().invert())
    const v=relative.x*axis.x+relative.y*axis.y+relative.z*axis.z
    const twist=new T.Quaternion(axis.x*v,axis.y*v,axis.z*v,relative.w).normalize()
    const corrected=identity.clone().slerp(twist,.77).multiply(fore.q)
    this.transform(fore,corrected,fore.p)
    this.transform(h,q,wrist)
  }
  finger(prefix,dir1,dir2,dir3){
    this.aim(this.j[prefix+'1'],dir1)
    this.aim(this.j[prefix+'2'],dir2)
    this.aim(this.j[prefix+'3'],dir3)
  }
  torso(sway,lean,nod,turn,t,origin=V(),roll=0,bank=0,hipPitch=0){
    const {Hips,Spine,Spine1,Spine2,LeftShoulder,RightShoulder,Neck,Head}=this.j
    this.transform(Hips,rotation(.017+hipPitch,-sway*.55,roll),Hips.from.clone().add(origin))
    this.inherit(Spine,rotation(lean*.55,sway*.69,-roll*.69-bank*.64))
    this.inherit(Spine1,rotation(lean*.32,sway*.62,-roll*.57-sway*.13-bank*.36))
    this.inherit(Spine2,rotation(.009*sin(t*2.3)+lean*.13,sway*.14,0))
    this.inherit(LeftShoulder);this.inherit(RightShoulder)
    this.inherit(Neck,rotation(nod*.41,turn*.44,0))
    this.inherit(Head,rotation(nod*.59-lean*.4,turn*.56-sway*.63,.019*sin(t*1.2)+.57*bank))
  }
  seatedLeg(side,k,driver=false){
    const thigh=this.j[side+'UpLeg'],shin=this.j[side+'Leg'],foot=this.j[side+'Foot']
    if(!driver){
      // Different thigh and shin lengths need a common floor reference.
      const hip=thigh.from.clone().applyMatrix4(this.j.Hips.m)
      const pt=V(hip.x+k*.039,foot.from.y,hip.z+thigh.length+.069+.048*k)
      return this.plant({side,k,thigh,shin,foot,pt,pitch:0,spread:.082})
    }
    this.aim(thigh,V(k*.079,-cos(1.47),sin(1.47)))
    const angle=.71
    this.aim(shin,V(k*.046,-cos(angle),sin(angle)))
    this.transform(foot,rotation(.019,.083*k,0),shin.end)
    this.inherit(this.j[side+'ToeBase'])
  }
  // The stance foot travels backwards in body space at the exact street
  // speed. During recovery the heel peels away before the toe rolls through.
  contact(side,k,p){
    const thigh=this.j[side+'UpLeg'],shin=this.j[side+'Leg'],foot=this.j[side+'Foot']
    const phase=(p.stride/(Math.PI*2)+(k===1?0:.5))%1
    const w=p.walk,skate=p.skates,run=p.run||0
    // Running has a shorter contact phase and a flight phase between steps.
    const off=lerp(.588,.326,run),recovery=smoothstep(phase,off,1)
    const swing=clamp((phase-off)/(1-off),0,1)
    const pitch=skate?0:w*(lerp(.51,1.07,run)*smoothstep(phase,off-.183,off+.057)
      *(1-smoothstep(swing,.151,.75))-.153*(1-smoothstep(phase,0,.124)+smoothstep(phase,.896,.994)))
    const stepLength=p.cycleLength||1.21
    const sole=foot.from.y
    let up=max(0,.157*sin(pitch),-.059*sin(pitch))-.077*(1-cos(pitch))
    up+=w*(.041+.049*run)*sin(Math.PI*swing)**2
    up+=(p.wade||0)*.109*w*sin(Math.PI*swing)**2
    up+=.173*run*sin(Math.PI*clamp(swing/.64,0,1))**2
    // Bring the recovering knee through before the next heel strike.
    // This keeps the extended shin from pulling the hips down in mid-air.
    if(p.controlled||p.assignment)up+=w*(.023+.059*run)*sin(Math.PI*clamp((phase-.761)/.239,0,1))**2
    // Lead the thigh through immediately after toe-off. The recovering shoe
    // passes under the hips instead of remaining at full extension behind.
    const recover=recovery+run*.071*sin(Math.PI*swing)**2
    const stride=stepLength*(lerp(p.controlled?.265:.281,.149,run)-phase+recover)
    const push=.5-.5*cos(phase*Math.PI*2)
    const width=skate?.086+.148*push*w:.105-.033*w
    const reach=skate?.138*cos(phase*Math.PI*2):stride
    const pt=V(k*width,sole+(skate?.034*w*push:up),.019+w*reach+.018*(1-w)*k)
    // Let one shoe turn before the other during a change of facing.
    const pivot=p.act?.pivot||0
    if(pivot){
      pt.y+=max(0,pivot*k)*.084
      pt.z+=pivot*k*.089
    }
    if(p.act?.type==='punch'){
      const u=p.act.t,v=p.act.weight
      pt.x+=k*.043*v
      pt.z+=(k>0?.17:-.096)*v
      pt.y+=.046*sin(Math.PI*smoothstep(u,k>0?0:.066,k>0?.178:.249))
          +.042*sin(Math.PI*smoothstep(u,.454,.65))
    }
    if(p.groundAt&&!p.sit)pt.y+=(p.groundAt(pt.x,pt.z+.046)-p.ground)/p.scale
    const tuck=(p.air||0)*(k>0?.84:.45)+(p.climbing||0)*(k>0?1.14:.56)
    pt.y+=tuck*.33;pt.z=lerp(pt.z,k>0?.232:-.175,clamp(tuck*1.4,0,1))
    const fall=p.fall||0,brace=p.brace||0
    if(fall){
      pt.x+=k*.059*fall
      pt.z=lerp(pt.z,.677+.099*k-brace*(.334-.104*k),fall)
      pt.y=lerp(pt.y,sole+.047+.078*Math.max(0,fall-(p.recline||0)-brace),fall)
    }
    const seated=p.sit||0
    if(seated){
      pt.z=lerp(pt.z,thigh.length+.18+.035*k,seated)
      pt.x+=k*.049*seated
      if(p.ride){
        pt.y+=p.ride*(k===1?.22:.36)
        pt.z+=p.ride*.117
      }
    }
    const start=thigh.from.clone().applyMatrix4(this.j.Hips.m)
    const span=(thigh.length+shin.length)*.998
    const maxY=pt.y+Math.sqrt(max(.001,span*span-(pt.x-start.x)**2-(pt.z-start.z)**2))
    return {side,k,thigh,shin,foot,pt,pitch:pitch*(1-seated)+tuck*.41-fall*1.084,kneeLift:fall*.83,maxDrop:maxY-start.y,spread:skate?.085+.31*w*push:.091}
  }
  plant({side,k,thigh,shin,foot,pt,pitch,spread,kneeLift=0}){
    const hip=thigh.from.clone().applyMatrix4(this.j.Hips.m)
    const line=vector(hip,pt),length=line.length()
    line.normalize()
    const projection=(thigh.length**2-shin.length**2+length*length)/(2*length)
    const bend=Math.sqrt(max(0,thigh.length**2-projection**2))
    const axis=V(k*.093,kneeLift,1)
    axis.addScaledVector(line,-axis.dot(line)).normalize()
    const knee=hip.clone().addScaledVector(line,projection).addScaledVector(axis,bend)
    this.aim(thigh,vector(hip,knee),hip)
    this.aim(shin,vector(knee,pt),thigh.end)
    this.transform(foot,rotation(pitch,k*spread,0),shin.end)
    this.inherit(this.j[side+'ToeBase'],rotation(-pitch*.65,0,0))
  }
  arm(side,k,t,walk,phase,talk,seated,skates,run,p){
    const upper=this.j[side+'Arm'],fore=this.j[side+'ForeArm']
    const f=phase+(k<0?Math.PI:0)+.034*sin(phase*.5)
    const swing=gait(reachArm,f)*walk
    const elbow=gait(foreSwing,f)*walk
    const gesture=clamp(talk*(k===1?1.33:.54),0,1)
    const turn=p.turn||0
    let a=.039*sin(t*1.76+k*.65)-.117+.376*swing+.079*turn*k
    let e=.181+.423*elbow+.042*sin(t*2+.45+k*.6)+.098*walk
    let outward=.121+.029*sin(t*1.1+k)-.018*walk+(skates?.325:0)
    a=lerp(a,-.344+.723*swing,run)
    e=lerp(e,1.044+.802*elbow+.061*k,run)
    let cross=lerp(.015,-.166-.206*Math.max(swing,0),run)
    const action=p.act||{},v=action.weight||0,u=action.t||0
    const pose=(A,E,O,C,amount=v)=>{
      a=lerp(a,A,amount);e=lerp(e,E,amount)
      outward=lerp(outward,O,amount);cross=lerp(cross,C,amount)
    }
    if(seated||p.sit)pose(.202,1.142,.25,-.18,seated?1:p.sit)
    if(p.ride)pose(.56,1.76,.22,-.15,p.ride)
    if(p.doorHand&&k===p.doorSide)pose(.17,1.34,.86,.61,p.doorHand)
    if(p.stopped)pose(.55,2.68,.68,.31,p.stopped)
    if(p.wade)pose(.11+.24*swing,1.14+.44*elbow,.67,.19,p.wade)
    if(p.air)pose(k>0?-.52:.431,k>0?.19:1.98,.63,-.11,p.air)
    if(p.climbing)pose(.74,1.56,.17,-.23,p.climbing)
    if(p.landing)pose(-.61,.05,.42,.08,p.landing)
    if(p.rest)pose(.066,.28,.28,-.22,.93)
    if(action.type==='wave'&&k===-1)pose(1.93,2.99,.76,.66*sin(u*10))
    if(action.type==='laugh')pose(k===1?.01:.33,1.26,.21,-1.16)
    if(action.type==='scold'&&k===-1)pose(.92,2.25+.48*sin(11*u),.27,-.23)
    if(action.type==='punch'){
      const hit=Math.exp(-((u-.264)**2)/.012)
      pose(k<0?-1.08+hit*2.64:.47,k<0?1.55+.12*hit:2.43,.13,-.42+.33*hit)
    }
    if(action.type==='fish')pose(.43,1.83+.78*(1-smoothstep(u,.18,.6))+.11*sin(t*2),.126,-.58)
    if(action.type==='gym')pose(1.26,1.63,.16,-.17)
    if(action.type==='flinch')pose(.321+.16*k,2.36+.26*k,.32+.19*v,-.42)
    if(p.fall)pose(.95,.45+k*.28,1.51,.59,p.fall)
    if(p.brace)pose(k>0?1.27:-.08,k>0?1.64:.11,.4,.056,p.brace)
    a=lerp(a,.43+.206*sin(t*2.75),gesture)
    e=lerp(e,1.88+.39*sin(t*3.3),gesture)
    this.aim(upper,V(k*(outward+gesture*.185),-cos(a),sin(a)))
    this.aim(fore,V(k*(cross+gesture*.29*sin(t*2.51)), -cos(e),sin(e)))
    const dir=V(k*(-.082+gesture*.42*sin(t*2.24)),-cos(e-.087),sin(e-.087)).normalize()
    if(p.doorHand&&k===p.doorSide&&p.doorTarget){
      const start=upper.p.clone(),to=vector(start,p.doorTarget)
      const reach=clamp(to.length()-.068,.124,upper.length+fore.length-.001)
      to.normalize()
      const bend=V(.71*k,-1,-.35)
      bend.addScaledVector(to,-bend.dot(to)).normalize()
      const along=(upper.length**2-fore.length**2+reach**2)/(2*reach)
      const elbow=to.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(max(0,upper.length**2-along**2)))
      const first=vector(upper.p,upper.end).lerp(elbow,p.doorHand)
      const second=vector(fore.p,fore.end).lerp(to.clone().multiplyScalar(reach).sub(elbow),p.doorHand)
      this.aim(upper,first,start)
      this.aim(fore,second,upper.end)
      dir.lerp(vector(fore.end,p.doorTarget).normalize(),p.doorHand).normalize()
    }
    const index=V(-k*(.38+.42*gesture),sin(e),cos(e)).normalize()
    this.orientHand(side,dir,index,fore.end)
    const inward=V(-k,.19*gesture,.11),splay=['Index','Middle','Ring','Pinky']
    for(let i=0;i<4;i++){
      const prefix=side+'Hand'+splay[i],bend=.33+.093*i-.21*gesture+.39*run+(action.type==='punch'?1.67*v:0)
      const d=dir.clone().addScaledVector(index,(1.38-i)*(.05+gesture*.096))
      this.finger(prefix,d.clone().addScaledVector(inward,.12),d.clone().addScaledVector(inward,bend),d.clone().addScaledVector(inward,bend*2))
    }
    for(let i=1;i<=3;i++)this.inherit(this.j[side+'HandThumb'+i])
  }
  // Swimming uses a horizontal body axis, with the shoulders rolling around
  // the spine. The head counter-rotates as the recovering arm comes forward.
  swimPose(p,t){
    const {Hips,Spine,Spine1,Spine2,LeftShoulder,RightShoulder,Neck,Head}=this.j
    const w=p.effort,f=p.stroke,g=p.scull
    const roll=w*.42*sin(f+.27),breathe=w*max(0,sin(f+.38))**3
    const pitch=lerp(.123+.047*sin(g),1.338+.036*sin(2*f),w)
    this.transform(Hips,rotation(pitch,roll*.46,-.046*p.turn),Hips.from.clone().add(V(.021*sin(g)*(1-w),0,0)))
    this.inherit(Spine,rotation(-.044*w,roll*.28,0))
    this.inherit(Spine1,rotation(-.087*w,roll*.21,0))
    this.inherit(Spine2,rotation(-.081*w,roll*.11,0))
    for(const [k,j] of [[1,LeftShoulder],[-1,RightShoulder]]){
      this.inherit(j,rotation(0,-k*.169*cos(f+(k<0?Math.PI:0))*w,.041*sin(g)))
    }
    // Keep the eyes level while treading, then rotate the neck with the
    // catch. The swimmer lifts the chin for a breath on the recovery.
    this.inherit(Neck,rotation(-.39*w-(1-w)*(.071+.042*sin(g)),-roll*.57,.018*sin(g)))
    this.inherit(Head,rotation(-.111-.233*w-.061*breathe,-.43*roll-.73*breathe+.22*p.gaze,.017*sin(t*2)))
    for(const k of [1,-1]){
      const side=k===1?'Left':'Right',u=f+(k===1?0:Math.PI)
      const phase=g+(k===1?0:Math.PI)
      const thigh=this.j[side+'UpLeg'],shin=this.j[side+'Leg'],foot=this.j[side+'Foot']
      const a=lerp(-.44-.31*sin(phase),1.316+.179*sin(u*3),w)
      const b=lerp(.43-.31*sin(phase-.84),1.486+.223*sin(u*3-.93),w)
      this.aim(thigh,V(k*(.4-.365*w),-cos(a),-sin(a)))
      this.aim(shin,V(k*(.24-.219*w),-cos(b),-sin(b)))
      this.transform(foot,rotation(b+1.24,-k*.083,0),shin.end)
      this.inherit(this.j[side+'ToeBase'])

      // Catch, pull under the chest, press past the hip, exit elbow first,
      // then swing the forearm low and relaxed to the next entry.
      const sweep=sin(g+.33*k)
      const up=V(k*.82,-.41,.27+.43*sweep).normalize()
      const low=V(k*(.39+.46*sweep),.23,.96).normalize()
      up.lerp(V(k*gait(crawlArm.x,u),gait(crawlArm.y,u),gait(crawlArm.z,u)).normalize(),w).normalize()
      low.lerp(V(k*gait(crawlFore.x,u),gait(crawlFore.y,u),gait(crawlFore.z,u)).normalize(),w).normalize()
      const upper=this.j[side+'Arm'],fore=this.j[side+'ForeArm']
      this.aim(upper,up)
      this.aim(fore,low,upper.end)
      const hand=low.clone().lerp(V(-k*.24,-.11,.91),.24*(1-w))
      hand.y-=.145*w
      hand.normalize()
      const across=V(-k*.87,.28,.11)
      this.orientHand(side,hand,across,fore.end)
      for(const [i,digit] of ['Index','Middle','Ring','Pinky'].entries()){
        const prefix=side+'Hand'+digit
        const line=hand.clone().addScaledVector(across,(1.51-i)*.059)
        this.finger(prefix,line,line.clone().add(V(0,-.075,0)),line.clone().add(V(0,-.19,.062)))
      }
      for(let i=1;i<=3;i++)this.inherit(this.j[side+'HandThumb'+i])
    }
  }
  blendSwim(p,t){
    // Blend rotations only. Reconstructing the positions with forward
    // kinematics keeps elbows, knees and wrists connected in the surf.
    const cache=this.onLand??=this.list.map(()=>new T.Quaternion())
    for(const b of this.list)cache[b.id].copy(b.q)
    const origin=this.j.Hips.p.clone()
    this.swimPose(p,t)
    for(const b of this.list){
      const pos=b.parent?b.from.clone().applyMatrix4(b.parent.m):origin.lerp(b.p,p.swim)
      this.transform(b,cache[b.id].slerp(b.q,p.swim),pos)
    }
  }
  stand(p,t){
    if(p.swim===1){this.swimPose(p,t);return 0}
    const w=p.walk,f=p.stride,talk=p.talk,gaze=p.gaze||0,run=p.run||0
    const transfer=gait(weightShift,f),twist=gait(reachArm,f+.21)
    const action=p.act||{},v=action.weight||0,u=action.t||0
    const squat=action.type==='gym'?v*(.5-.5*cos(u*3.91)):0
    const laugh=action.type==='laugh'?v*(.53+.47*sin(u*18)):0
    const hit=action.type==='punch'?v*(.82*Math.exp(-((u-.264)**2)/.012)-.28):0
    const stagger=p.stagger||0,drop=p.fall||0,brace=p.brace||0
    const sway=.21*(action.pivot||0)+stagger*(p.impact?.side||1)*.44-(.157+.091*run)*w*twist+.026*sin(t*1.36)+.092*sin(t*2.)*talk+hit*.89
    const nod=-.26*stagger+.22*brace+.014+.085*talk*sin(t*4.05)+.015*sin(t*1.46)-.019*w*cos(f*2-.6)-laugh*.21+(p.duck||0)*.25
    const walkDrop=.032+.021*cos(2*f-.83)+.005*sin(f+.23)
    const land=p.landing||0,turn=p.turn||0,lean=p.lean||0
    let h=-.014-.008*(1-w)*sin(t*1.27)**2-(p.skates?.071:lerp(walkDrop,.061+.038*cos(2*f-1.68),run))*w
    h-=.122*stagger+.135*land+.235*squat+.125*(p.climbing||0)+.021*Math.abs(turn)
    if(drop)h=lerp(h,.104-this.j.Hips.from.y,drop)
    if(p.seated||p.sit)h=lerp(h,(p.seatHip??(p.style===4?.543:.525))-this.j.Hips.from.y,p.seated?1:p.sit)
    const pelvis=V((p.skates?.066:.033-.016*run)*w*transfer+.016*(1-w)*sin(t*1.26),h,-squat*.155-.033*land)
    pelvis.z+=.157*hit
    const tilt=-.196*stagger+brace*.63+(p.seated?.075:p.skates?.21:(.055+.16*run)*w)+lean*.134+.266*land+.46*squat+.14*laugh+.192*(p.climbing||0)+.52*(p.duck||0)+.145*hit
    const torso=()=>this.torso(sway+gaze*.34+turn*.18,tilt,nod,gaze*.89+.045*sin(t*.85+p.style)+turn*.37,t,pelvis,
      w*.061*gait(weightShift,f+.51),turn*(.074+.181*run)-.033*w*transfer,-1.495*(p.recline||0))
    torso()
    if(!p.seated){
      const left=this.contact('Left',1,p),right=this.contact('Right',-1,p)
      const drop=min(0,left.maxDrop,right.maxDrop)
      if(drop<0){pelvis.y+=drop;torso()}
      this.plant(left);this.plant(right)
    }
    for(const k of [-1,1]){
      const side=k===1?'Left':'Right'
      if(p.seated)this.seatedLeg(side,k)
      this.arm(side,k,t,w,f,talk,p.seated,p.skates,run,p)
    }
    if(p.swim>0)this.blendSwim(p,t)
    return 0
  }
  pilot(t,bank,controls){
    this.torso(0,.064,.034,bank*.51,t,V(0,0,0),0,-bank*.21)
    for(const k of [-1,1]){
      const side=k>0?'Left':'Right',grip=k>0?controls.collective:controls.cyclic
      this.seatedLeg(side,k,true)
      // The pilot faces -Z in the cabin. Solve each arm from the grip back
      // to the shoulder so leaning through a bank cannot pull a hand free.
      const C=V(seat[0]-grip.x,grip.y-seat[1],seat[2]-grip.z).divideScalar(pilotScale)
      C.y+=this.j.Hips.from.y
      const arm=this.j[side+'Arm'],fore=this.j[side+'ForeArm']
      const hand=this.j[side+'Hand'],middle=this.j[side+'HandMiddle1']
      const shoulder=arm.from.clone().applyMatrix4(arm.parent.m)
      const knuckle=C.clone().add(V(k*.034,0,.013))
      const palm=V(-k*.187,.067,1).normalize()
      const wrist=knuckle.addScaledVector(palm,-hand.from.distanceTo(middle.from))
      const axis=vector(shoulder,wrist),length=axis.length()
      axis.normalize()
      const bend=V(k*.294,-1,-.18)
      bend.addScaledVector(axis,-bend.dot(axis)).normalize()
      const along=(arm.length**2-fore.length**2+length**2)/(2*length)
      const elbow=shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(max(0,arm.length**2-along**2)))
      this.aim(arm,vector(shoulder,elbow))
      this.aim(fore,vector(elbow,wrist),elbow)
      this.orientHand(side,palm,V(0,1,0),wrist)
      const wrap=(digit,y,points)=>{
        for(let j=0;j<3;j++){
          const joint=this.j[side+'Hand'+digit+(j+1)]
          const at=joint.from.clone().applyMatrix4(joint.parent.m)
          const [x,z]=points[j]
          this.aim(joint,C.clone().add(V(k*x,y,z)).sub(at),at)
        }
      }
      for(const [i,name] of ['Index','Middle','Ring','Pinky'].entries()){
        wrap(name,.032-i*.022,[[.022,.031],[-.01,.031],[-.027,.006]])
      }
      wrap('Thumb',.042,[[-.018,-.042],[-.03,-.019],[-.022,.012]])
    }
  }
  drive(car,transform,t){
    this.torso(0,.039,.061,-car.wheel.rotation.z*.105,t)
    const wheelToBody=transform.clone().invert().multiply(car.wheel.matrixWorld)

    for(const k of [-1,1]){
      const side=k>0?'Left':'Right'
      this.seatedLeg(side,k,true)
      const rad=V(-k*.929,.37,0),asc=V(k*.37,.929,0)
      const C=rad.clone().multiplyScalar(.202).applyMatrix4(wheelToBody)
      const R=rad.transformDirection(wheelToBody),U=asc.transformDirection(wheelToBody)
      const Z=front.clone().transformDirection(wheelToBody)
      // Roll the palm around the cross-section, so that the proximal phalanges
      // lie over the driver-facing side and the fingertips return behind the rim.
      const gripRoll=.883+clamp(-k*car.wheel.rotation.z,-1,1)*.248,cr=cos(gripRoll),sr=sin(gripRoll)
      const off=(r,u,z)=>V().addScaledVector(R,r*cr-z*sr).addScaledVector(U,u).addScaledVector(Z,z*cr+r*sr)
      const low=clamp(k*car.wheel.rotation.z,-1,1)
      const arm=this.j[side+'Arm'],fore=this.j[side+'ForeArm']
      const hand=this.j[side+'Hand'],middle=this.j[side+'HandMiddle1']
      const palmLength=hand.from.distanceTo(middle.from)
      const shoulder=arm.from.clone().applyMatrix4(arm.parent.m)
      // Put the knuckles just above the rim, then solve the elbow, wrist and
      // palm as a chain. Wrist flexion is limited even at the stops.
      const knuckle=C.clone().add(off(.031,.003,.012))
      const d=vector(shoulder,knuckle),length=d.length()
      d.normalize()
      const flex=(.497+.126*low)*smoothstep(low,-.98,-.39)
      const radius=Math.sqrt(fore.length**2+palmLength**2+2*fore.length*palmLength*cos(flex))
      const along=(arm.length**2-radius**2+length**2)/(2*length)
      const drop=Math.sqrt(max(.0004,arm.length**2-along**2))
      const bend=V(k*(.192-.31*low),-1,.13)
      bend.addScaledVector(d,-bend.dot(d)).normalize()
      const elbow=shoulder.clone().addScaledVector(d,along).addScaledVector(bend,drop)
      const line=vector(elbow,knuckle).normalize()
      const curl=off(.004,-.065,.089).normalize()
      curl.addScaledVector(line,-curl.dot(line)).normalize()
      const longitudinal=(fore.length**2-palmLength**2+radius**2)/(2*radius)
      const vertical=Math.sqrt(max(0,fore.length**2-longitudinal**2))
      const wrist=elbow.clone().addScaledVector(line,longitudinal).addScaledVector(curl,vertical)
      this.aim(arm,vector(shoulder,elbow))
      this.aim(fore,vector(elbow,wrist),elbow)
      this.orientHand(side,vector(wrist,knuckle),R.clone().multiplyScalar(-.182-.11*low).addScaledVector(U,1).addScaledVector(Z,.154),wrist)
      const target=(r,u,z)=>C.clone().addScaledVector(R,r-u*u/.404).addScaledVector(U,u).addScaledVector(Z,z)
      const wrapDigit=(name,points)=>{
        for(let i=0;i<3;i++){
          const phalanx=this.j[side+'Hand'+name+(i+1)]
          const at=phalanx.from.clone().applyMatrix4(phalanx.parent.m)
          this.aim(phalanx,vector(at,points[i]),at)
        }
      }
      for(let [i,name] of ['Index','Middle','Ring','Pinky'].entries()){
        const u=.028-.023*i
        wrapDigit(name,[target(.028,u,i===0?.017:.004),target(.018,u,-.020),target(-.014,u,-.022)])
      }
      wrapDigit('Thumb',[target(-.042,.001,.054),target(-.031,.030,.029),target(-.017,.061,.017)])
    }
  }
}
