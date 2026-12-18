import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {Pose} from '../src/rig.js'
import {flightControls,pilotScale,seat} from '../src/flight-controls.js'

function pose(id,lod=''){
  const mesh=gunzipSync(readFileSync(new URL(`../assets/person${id}${lod}.bin.gz`,import.meta.url)))
  const {joints}=JSON.parse(mesh.toString('utf8',4,4+mesh.readUInt32LE(0)))
  return new Pose(joints)
}
const sides=['Left','Right']
function connected(rig){
  for(const bone of rig.list)assert(bone.m.elements.every(Number.isFinite),bone.name)
  for(const s of sides){
    for(const [top,bottom] of [['Arm','ForeArm'],['ForeArm','Hand'],['UpLeg','Leg'],['Leg','Foot']]){
      const a=rig.j[s+top],b=rig.j[s+bottom]
      const gap=a.end.distanceTo(b.p)
      assert(gap<.002,`${s} ${top} to ${bottom} gap = ${gap}m`)
    }
  }
}

for(const id of [0,1,2,3]){
  const body=pose(id)
  assert.deepEqual(body.list.map(b=>b.from),pose(id,'far').list.map(b=>b.from))
  // When treading, the head counters the torso instead of tracking its bob.
  for(let frame=0;frame<72;frame++){
    const t=frame/30
    body.stand({swim:1,turn:0,effort:0,gaze:0,scull:3.62*t,stroke:2.46*t},t)
    const forward=new T.Vector3(0,0,1).applyQuaternion(body.j.Head.q)
    assert(forward.y>-.015&&forward.y<.11,'Treading gaze left the horizon')
    connected(body)
  }
  // The street moves at the same rate as the planted foot in model space.
  for(const [k,side] of sides.entries()){
    const cycleLength=id%2?1.075:1.236
    let contact
    for(let i=0;i<=58;i++){
      const u=i/100,stride=(u+k*.5)*2*Math.PI
      body.stand({style:id,talk:0,stride,walk:1,cycleLength},u)
      const ankle=body.j[side+'Foot'].p
      const z=ankle.z+u*cycleLength
      contact??=z
      assert(Math.abs(z-contact)<.001,side+' foot moved during stance')
      connected(body)
    }
  }
  for(let i=0;i<90;i++){
    const t=i*.041
    for(const variant of [{walk:1},{walk:1,skates:true},{walk:0,talk:.74,seated:true}]){
      body.stand({style:id,talk:0,gaze:.1,stride:4.9*t,...variant},t)
      connected(body)
      if(variant.seated)for(let side of sides){
        const ankle=body.j[side+'Foot']
        assert(Math.abs(ankle.p.y-ankle.from.y)<.001,'Seated foot below or above floor')
      }
    }
  }
}
const body=pose(0),model=new T.Object3D(),column=new T.Object3D(),wheel=new T.Object3D()
// Exercise the actual on-foot driver through walk, jog, sprint and a curb.
for(const run of [0,.25,.5,.75,1]){
  const cycleLength=(1.447+1.126*run)/1.035
  const stance=.588+(.326-.588)*run
  let planted=null,lastHip
  for(let i=0;i<=150;i++){
    const phase=i/150
    const groundAt=(x,z)=>x>0?.14:0
    body.stand({controlled:true,scale:1.035,style:6,walk:1,talk:0,run,cycleLength,
      stride:2*Math.PI*phase,ground:.07,groundAt},phase)
    connected(body)
    const foot=body.j.LeftFoot
    if(phase<=stance){
      const z=foot.p.z+phase*cycleLength
      planted??=z
      assert(Math.abs(planted-z)<.001,'Player sliding at run blend '+run)
    }
    if(i===0)assert(foot.p.y-foot.from.y>.066,'Foot missed the high side of the curb')
    if(lastHip)assert(Math.abs(lastHip-body.j.Hips.p.y)<.024,'Abrupt change in leg pose')
    lastHip=body.j.Hips.p.y
  }
}
// Sample the same skeleton used for hand contact, jumping and activities.
for(let i=0;i<=52;i++){
  const u=i/52,t=1.83*u,w=Math.sin(u*Math.PI)
  const neutral={style:6,controlled:true,scale:1.035,stride:2*Math.PI*u,walk:0,talk:0}
  const poses=[
    {air:w,walk:w,run:w,turn:w,landing:1-w},
    ...[0,.5,1].flatMap(effort=>[.1,.5,1].map(swim=>({
      swim,effort,stroke:2*Math.PI*u,scull:2*Math.PI*u,turn:.21,gaze:.1
    }))),
    {fall:w,recline:w,brace:w*(1-u),stagger:.4*w},{stopped:w},
    {act:{type:'punch',t:.65*u,weight:w,pivot:-w}},
    {climbing:w},{sit:w,seatHip:.542},
    ...[-1,1].map(k=>({doorHand:w,doorSide:k,doorTarget:new T.Vector3(.34*k,1.08,.36),
      sit:1-u,seatHip:.607,ride:1-u,duck:w})),
    ...['fish','laugh','wave','scold','punch','flinch','gym'].map(type=>({act:{type,t,weight:w}}))
  ]
  for(const p of poses){
    body.stand({...neutral,...p},t)
    connected(body)
  }
}
model.position.set(-.392,.639-body.j.Hips.from.y*1.035,.421)
model.rotation.y=Math.PI
model.scale.setScalar(1.035)
model.updateMatrix()
column.position.set(-.392,.975,-.046)
column.rotation.x=-.419
column.add(wheel)
const previous={}
let peak=0,motion=0
for(let i=-160;i<=160;i++){
  wheel.rotation.z=i/160*.59*1.76
  column.updateMatrixWorld()
  body.drive({wheel},model.matrix,i*.016)
  connected(body)
  const space=wheel.matrixWorld.clone().invert().multiply(model.matrix)
  for(const side of sides){
    const wrist=body.j[side+'Hand'].p
    const arm=wrist.clone().sub(body.j[side+'ForeArm'].p)
    const palm=body.j[side+'HandMiddle1'].p.clone().sub(wrist)
    peak=Math.max(peak,T.MathUtils.radToDeg(arm.angleTo(palm)))
    if(previous[side])motion=Math.max(motion,wrist.distanceTo(previous[side]))
    previous[side]=wrist.clone()
    for(const digit of ['Thumb','Index','Middle','Ring','Pinky']){
      const p=body.j[side+'Hand'+digit+'3'].end.clone().applyMatrix4(space)
      const deviation=Math.hypot(Math.hypot(p.x,p.y)-.202,p.z)
      assert(deviation<.05,`${side} ${digit} missed the rim by ${deviation}m`)
    }
  }
}
assert(peak<39,'Sharp wrist bend')
assert(motion<.006,'Abrupt wrist movement')
console.log('Four rigs passed. Peak wrist bend',peak.toFixed(1),'degrees. Largest wrist movement per sample',(motion*1000).toFixed(1),'mm.')

// Bank both ways, pitch through forward and reverse, and vary collective.
const controls=flightControls()
model.position.set(...seat);model.position.y-=body.j.Hips.from.y*pilotScale
model.scale.setScalar(pilotScale)
model.updateMatrix()
for(let i=0;i<=120;i++){
  const t=i/19,bank=.245*Math.sin(t)
  controls.update(bank,.15*Math.cos(2*t),Math.sin(3*t))
  body.pilot(t,bank,controls)
  connected(body)
  for(const [side,grip] of [['Left',controls.collective],['Right',controls.cyclic]]){
    const knuckle=body.j[side+'HandMiddle1'].p.clone().applyMatrix4(model.matrix)
    assert(knuckle.distanceTo(grip)<.047,side+' palm lost its control')
    for(const digit of ['Thumb','Index','Middle','Ring','Pinky']){
      const pt=body.j[side+'Hand'+digit+'3'].end.clone().applyMatrix4(model.matrix)
      const radius=Math.hypot(pt.x-grip.x,pt.z-grip.z)
      assert(radius<.056&&Math.abs(pt.y-grip.y)<.084,side+' '+digit+' missed grip '+radius)
    }
  }
}
console.log('Pilot contact passed through 121 control positions.')
