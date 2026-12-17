import * as T from 'three'
import {V,mesh,solid,rgb,TAU,PI,sin,cos,lerp,clamp,smoothstep} from './core.js'

// Fit the roots to the skull in bind space. The fringe, temples, ear cutouts
// and neckline have different limits, measured on the driver's head.
const origin=V(0,1.609,.055),axes=V(.073,.092,.102)
const theta=[0,.24,.49,.69,.86,.98,1.10,1.19,1.27,1.38,1.5,1.7,1.88,2,2.32,2.7,PI]
const edge=[.439,.49,.475,.414,.323,.304,.128,-.054,-.186,-.21,-.005,.035,-.022,-.281,-.646,-.833,-.91]
function hairline(angle){
  const a=Math.abs(angle)
  let i=1
  while(a>theta[i]&&i<theta.length-1)i++
  return lerp(edge[i-1],edge[i],smoothstep(a,theta[i-1],theta[i]))+.011*sin(22*angle)+.008*sin(43*angle)+.014*sin(83*angle)+.023*sin(3*angle)
}
const polar=(a,b)=>V(sin(a)*cos(b),sin(b),cos(a)*cos(b))
function scalp(skin){
  // Only trace the upper part of the mesh, once at load time.
  const triangles=[],index=skin.index.array,vertices=skin.attributes.position
  for(let i=0;i<index.length;i+=3){
    if(vertices.getY(index[i])>1.487)triangles.push(index[i],index[i+1],index[i+2])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',vertices)
  g.setIndex(triangles)
  const head=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
  const ray=new T.Raycaster(),cols=64,rows=32,table=[]
  for(let j=0;j<=rows;j++){
    for(let i=0;i<cols;i++){
      const d=polar(i*TAU/cols,PI*.5-(rows-j)*2.59/rows).multiply(axes)
      const norm=d.length()
      ray.set(origin,d.normalize())
      const hit=ray.intersectObject(head,false).find(h=>h.distance>norm*.63)
      table.push(hit?clamp(hit.distance/norm,.82,1.16):1)
    }
  }
  g.dispose();head.material.dispose()
  return n=>{
    const x=(Math.atan2(n.x,n.z)/TAU+1)*cols,y=clamp(rows*(1-Math.acos(clamp(n.y,-1,1))/2.59),0,rows)
    const u=Math.floor(x),v=Math.floor(y)
    const line=j=>lerp(table[j*cols+u%cols],table[j*cols+(u+1)%cols],x-u)
    const r=lerp(line(v),line(Math.min(rows,v+1)),y-v)
    return n.clone().multiply(axes).multiplyScalar(r).add(origin)
  }
}
export function wisps(scene,skin){
  const surface=scalp(skin)
  const points=[],wet=[],normals=[],colors=[],indices=[]
  let seed=227
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function add(point,normal,tone,lift){
    points.push(point.x,point.y,point.z)
    wet.push(point.x-normal.x*lift,point.y-normal.y*lift,point.z-normal.z*lift)
    colors.push(tone.r,tone.g,tone.b)
    normals.push(normal.x,normal.y,normal.z)
  }
  // A continuous dark undercoat prevents skin showing between locks at
  // distance. Its thickness tapers to zero at the edge of the hairline.
  const base=rgb(0x251814)
  for(let j=0;j<=28;j++)for(let i=0;i<=128;i++){
    const a=(i/128-.5)*TAU,n=polar(a,lerp(hairline(a),PI/2,j/28))
    const h=lerp(-.0018,.0028,smoothstep(j,0,1.6))
    add(surface(n).addScaledVector(n,h),n,base,0)
    const k=j*129+i
    if(i&&j)indices.push(k-130,k-129,k,k-130,k,k-1)
  }
  // Sweep locks along the curve of the skull. Short hair by the ears lies
  // flat. The front lifts and sweeps back, compressing when saturated.
  for(let i=0;i<6000;i++){
    const a=TAU*(random()-.5),b=lerp(hairline(a)-.044*random(),1.57,random()**1.42)
    const n=polar(a,b)
    const crest=smoothstep(n.y,.12,.89)*smoothstep(n.z,-.62,.19)
    const fringe=smoothstep(n.z,.51,.86)*smoothstep(n.y,.16,.54)
    const lift=Math.max(crest,fringe)
    const fine=i>=2100
    const h=(.004+.016*lift)*(.68+.54*random())
    const width=fine?.00026+.00051*random():.0013+.0019*random()
    const length=(.173+.536*lift)*(.74+.5*random())
    const flow=-.77+.24*sin(a*5)+.13*random()
    const tone=rgb(random()<.86?0x37231f:0x563527).multiplyScalar(.56+.65*random())
    const start=points.length/3
    for(let j=0;j<=6;j++){
      const u=j/6
      const tangent=V(flow*lift,-.92+lift*(1.15+.91*n.z),-.31-.79*lift)
      tangent.addScaledVector(n,-tangent.dot(n)).normalize()
      const side=V().crossVectors(n,tangent).normalize()
      const raise=h*sin(u*2.83)+.002*u
      const center=surface(n).addScaledVector(n,raise+.001).addScaledVector(side,.0009*sin(6*u+a*23))
      for(const sign of [-1,1]){
        const pt=center.clone().addScaledVector(side,sign*width*(1-u*u*.98))
        const normal=n.clone().addScaledVector(side,sign*.26).addScaledVector(tangent,-.21*cos(u*PI)).normalize()
        add(pt,normal,tone,raise*.39)
      }
      if(j){const k=start+2*j;indices.push(k-2,k+1,k-1,k-2,k,k+1)}
      n.addScaledVector(tangent,length/6).normalize()
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,array] of Object.entries({position:points,color:colors,normal:normals}))g.setAttribute(key,new T.Float32BufferAttribute(array,3))
  g.morphAttributes.position=[new T.Float32BufferAttribute(wet,3)]
  g.setIndex(indices)
  const material=solid({vertexColors:true,roughness:.62,side:T.DoubleSide})
  const o=mesh(scene,g,material,0,0,0,false)
  o.matrixAutoUpdate=false
  o.fit=(pose,matrix,water=0)=>{
    const soaked=smoothstep(water,.58,1)
    material.roughness=.66-.18*soaked
    material.color.setScalar(1-.48*soaked)
    o.morphTargetInfluences[0]=soaked
    o.visible=true
    o.matrix.multiplyMatrices(matrix,pose.j.Head.m)
    o.matrixWorldNeedsUpdate=true
  }
  return o
}
