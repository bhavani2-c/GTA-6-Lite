import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Batch,V,rgb,mesh} from './core.js'

// Merge a model's small fittings by finish. Clones share the result.
export class Parts extends Batch{
  soft(m,c,x,y,z,w,h,d,r,rx=0,ry=0,rz=0){
    this.add(new RoundedBoxGeometry(w,h,d,1,r),m,c,x,y,z,1,1,1,rx,ry,rz)
  }
  line(m,c,points,width,n=points.length*3){
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    this.add(new T.TubeGeometry(path,n,width/2,8,false),m,c,0,0,0)
  }
  flush(){
    const bins=new Map()
    for(const {g,m,a,colors} of this.sets.values()){
      if(!bins.has(m))bins.set(m,[])
      for(let i=0;i<a.length;i++){
        const part=g.clone().applyMatrix4(a[i])
        const n=part.attributes.position.count,attr=new Float32Array(n*3),color=rgb(colors[i])
        for(let j=0;j<n;j++)color.toArray(attr,3*j)
        part.setAttribute('color',new T.BufferAttribute(attr,3))
        if(!part.index)part.setIndex(Array.from({length:n},(_,k)=>k))
        // No per-primitive group information is needed on the finished part.
        bins.get(m).push(part)
      }
    }
    for(const [m,parts] of bins){
      const mat=m.clone()
      mat.vertexColors=true
      mesh(this.parent,mergeGeometries(parts),mat,0,0,0,!m.isMeshBasicMaterial,!m.isMeshBasicMaterial)
    }
    this.sets.clear()
  }
}
