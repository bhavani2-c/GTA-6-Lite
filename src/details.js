import * as T from 'three'
import {V,PI,TAU,sin,cos,group,Batch,mesh,solid,canvas,patch,quad} from './core.js'

// A repeating, hand-built hibiscus print used for the boardwalk shirts.
export const print=canvas(768,768,(c,w,h)=>{
  c.fillStyle='#fff3dc';c.fillRect(0,0,w,h)
  for(let i=-1;i<=4;i++)for(let j=-1;j<=4;j++){
    const k=(i+4)%4*4+(j+4)%4
    c.save();c.translate((i+.5*(j%2!==0))*192+32*sin(k*8.81),j*192+45*cos(k*3.2))
    c.rotate(1.36*k);c.scale(.7+.19*cos(k),.76+.2*sin(k))
    for(let a=0;a<4;a++){
      c.save();c.rotate(a*1.76)
      c.strokeStyle=a%2?'#247b70':'#264f57'
      c.lineWidth=5;c.beginPath();c.moveTo(9,0);c.quadraticCurveTo(104,-30,147,53);c.stroke()
      for(let n=1;n<9;n++){
        for(let s of [-1,1]){
          c.fillStyle=a%2?'#308679':'#396063'
          c.beginPath()
          const x=26+12*n,y=-5-n*3+n*n*.87
          c.moveTo(x,y);c.quadraticCurveTo(x+18,y+s*29,x+42,y+s*(38-n*3)+n*3)
          c.quadraticCurveTo(x+13,y+s*13,x,y);c.fill()
        }
      }
      c.restore()
    }
    for(let a=0;a<5;a++){
      c.rotate(TAU/5)
      c.fillStyle=a%2?'#df674f':'#fb896c';c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(-58,-34,-30,-80,8,-64);c.bezierCurveTo(42,-70,42,-22,0,0);c.fill()
      c.strokeStyle='#faad83';c.lineWidth=2
      for(let n=-2;n<=2;n++){c.beginPath();c.moveTo(0,0);c.lineTo(10*n,-49);c.stroke()}
    }
    c.fillStyle='#f8c55d';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.restore()
  }
},true)
export function wristwatch(scene){
  const pivot=group(scene),b=new Batch(pivot)
  const metal=solid({metalness:.93,roughness:.206}),leather=solid({roughness:.64})
  const face=canvas(384,384,(c,w,h)=>{
    c.translate(192,192);c.fillStyle='#12353a';c.beginPath();c.arc(0,0,191,0,TAU);c.fill()
    for(let j=0;j<60;j++){
      c.rotate(TAU/60);c.fillStyle='#ffe6b3'
      c.fillRect(-3,146+(j%5?21:0),j%5?4:10,j%5?10:31)
    }
    c.fillStyle='#ffebc4';c.textAlign='center';c.font='23px Georgia';c.fillText('OCEAN',0,-81)
    c.rotate(-1.16);c.fillRect(-6,-106,12,116);c.rotate(2.29);c.fillRect(-4,-148,8,162)
    c.rotate(1.4);c.fillStyle='#e8704e';c.fillRect(-2,-156,4,174)
  })
  const silver=0xf5f2ef
  b.add(new T.CylinderGeometry(.036,.036,.025,48),leather,0x4a2417,0,0,0,1.095,1,1)
  for(let d of [-1,1])b.add(new T.TorusGeometry(.036,.0011,6,48),leather,0x9c5c2f,0,d*.0097,0,1.095,1,1,PI/2)
  b.add(new T.CylinderGeometry(.023,.022,.008,48),metal,silver,0,0,.037,1,1,1,PI/2)
  b.add(new T.TorusGeometry(.0206,.0025,10,64),metal,silver,0,0,.041)
  b.add(quad,solid({map:face,alphaTest:.4,roughness:.29}),0xffffff,0,0,.0414,.038,.038,1,0,0,-PI/2)
  b.cyl(metal,silver,0,-.024,.037,.005,.004,.005)
  b.flush()
  return (drive,body,model)=>{
    pivot.visible=drive
    if(!drive)return
    const arm=body.j.LeftForeArm
    let y=arm.end.clone().sub(arm.p).normalize()
    let z=V(.261,.89,-.49)
    let x=y.clone().cross(z).normalize()
    z=x.clone().cross(y).normalize()
    const m=new T.Matrix4().makeBasis(x,y,z).setPosition(arm.end.clone().addScaledVector(y,-.056))
    m.premultiply(model).decompose(pivot.position,pivot.quaternion,pivot.scale)
  }
}
export function aviators(scene){
  const o=group(scene),b=new Batch(o)
  const frame=solid({metalness:.82,roughness:.22}),glass=solid({metalness:.58,roughness:.112,side:T.DoubleSide,envMapIntensity:1.57})
  const gold=0xc2884f
  const tube=(a,r)=>mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(a),42,r,6),brass)
  const brass=solid({color:gold,metalness:.79,roughness:.258})
  for(let s of [1,-1]){
    const point=(u,v)=>{
      const a=u*TAU,tx=cos(a)*v,ty=sin(a)*v
      return [s*(.034+.0289*tx),.0245*ty*(1.+.117*tx)-.0026*tx,.1614-.0079*tx-.0028*v*v]
    }
    b.add(patch(48,6,point),glass,0x26292c,0,0,0)
    tube(Array.from({length:49},(_,i)=>V(...point(i/48,1))),.00162)
    tube([V(s*.061,.008,.151),V(s*.072,.008,.123),V(s*.079,.008,.061),V(s*.078,-.01,.039)],.00176)
    b.ball(frame,gold,s*.062,.008,.15,.006,.006,.006)
  }
  for(let y of [.002,.013])tube([V(-.013,y,.162),V(0,y+.003,.168),V(.013,y,.162)],.00132)
  b.flush()
  return (pose,transform,eye)=>{
    o.visible=!!pose
    if(pose){
      const world=transform.clone().multiply(pose.j.Head.m).multiply(new T.Matrix4().makeTranslation(0,eye,0))
      world.decompose(o.position,o.quaternion,o.scale)
    }
  }
}
