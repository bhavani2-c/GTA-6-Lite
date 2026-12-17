import * as T from 'three'
export const {sin,cos,PI,abs,sqrt,pow,min,max,exp,floor,atan2}=Math, TAU=PI*2
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), rgb=c=>new T.Color(c)
export const {clamp,lerp,damp,smoothstep}=T.MathUtils
let seed=6724
export function rand(a=0,b=1){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return a+(b-a)*(seed/4294967296)
}
export const pick=a=>a[floor(rand(0,a.length))], time={value:0}
export const solid=(opt={})=>new T.MeshStandardMaterial(opt)
export const unlit=(color,x=1,opt={})=>new T.MeshBasicMaterial({color:rgb(color).multiplyScalar(x),...opt})
export const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(.5,.5,1,10), quad=new T.PlaneGeometry(), ball=new T.SphereGeometry(.5,14,9)
export function canvas(w,h,draw,wrap=false){
  const c=document.createElement('canvas'); c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}
export function mesh(parent,g,m,x=0,y=0,z=0,cast=true,receive=true){
  let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=receive; parent.add(o);return o
}
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
// Parametric patch. +u cross +v faces out.
export function patch(U,W,fn){
  const p=[],uv=[],i=[]
  for(let v=0;v<=W;v++)for(let u=0;u<=U;u++){
    const point=fn(u/U,v/W);p.push(...point);uv.push(u/U,v/W)
    if(u<U&&v<W){let k=v*(U+1)+u;i.push(k,k+1,k+U+1,k+1,k+U+2,k+U+1)}
  }
  const g=new T.BufferGeometry()
  g.setIndex(i);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  return g
}
const dummy=new T.Object3D(),up=V(0,1,0)
export function orient(o,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  o.position.set(x,y,z);o.scale.set(w,h,d)
  if(rx?.isQuaternion)o.quaternion.copy(rx);else o.rotation.set(rx,ry,rz,'YXZ')
  o.updateMatrix();return o
}
// Group static geometry by primitive and material, retaining a cullable batch per block.
export class Batch {
  constructor(parent){this.parent=parent;this.sets=new Map()}
  add(g,m,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const key=g.id+'-'+m.id
    let s=this.sets.get(key)
    if(!s){s={g,m,a:[],colors:[]};this.sets.set(key,s)}
    s.a.push(orient(dummy,x,y,z,w,h,d,rx,ry,rz).matrix.clone());s.colors.push(c)
  }
  box(...args){this.add(cube,...args)}
  cyl(...args){this.add(tube,...args)}
  ball(...args){this.add(ball,...args)}
  rod(m,c,p,q,r,g=tube){
    const a=V(...p),b=V(...q),mid=a.clone().lerp(b,.5)
    this.add(g,m,c,...mid.toArray(),r,a.distanceTo(b),r,new T.Quaternion().setFromUnitVectors(up,b.sub(a).normalize()))
  }
  flush(){
    for(const {g,m,a,colors} of this.sets.values()){
      const inst=new T.InstancedMesh(g,m,a.length)
      for(let i=0;i<a.length;i++){inst.setMatrixAt(i,a[i]);inst.setColorAt(i,rgb(colors[i]))}
      inst.castShadow=!(m.transparent||m.isMeshBasicMaterial||m.userData.noCast)
      inst.receiveShadow=!m.isMeshBasicMaterial
      if(m.userData.depth)inst.customDepthMaterial=m.userData.depth
      if(m.transparent)inst.renderOrder=m.userData.layer||0
      this.parent.add(inst)
    }
    this.sets.clear()
  }
}
const shadeMap=canvas(128,128,(c)=>{
  const a=c.createRadialGradient(64,64,0,64,64,64)
  for(let [i,v] of [[0,1],[.32,.83],[.6,.38],[.88,.04],[1,0]])a.addColorStop(i,'rgba(255,255,255,'+v+')')
  c.fillStyle=a;c.fillRect(0,0,128,128)
})
export const shade=new T.MeshBasicMaterial({map:shadeMap,color:0x281827,transparent:true,opacity:.63,depthWrite:false})
shade.userData.layer=-1
export function shadow(b,x,y,z,w,l){b.add(quad,shade,0xffffff,x,y+.009,z,w,l,1,-PI/2)}
export {block,loop,wrap} from './layout.js'
export const obstacles=[]
export function blocker(b,x,z,r,top=Infinity){
  obstacles.push({x,z:b.parent.userData.offset+z,r:r+.245,top})
}
export const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
