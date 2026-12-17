import {buildings,ledges,onBeachRamp,onPier,nearestAve,crossDist,streetZ,nearestStreet,wrap,clamp,loop} from './layout.js'

const {round,ceil,abs,sin,cos,min,max}=Math
export const distance=(p,q)=>Math.hypot(p.x-q.x,wrap(p.z-q.z))
export function roadPoint(p){
  const x=nearestAve(p.x),z=streetZ(nearestStreet(p.z))
  const across=p.x>=-233&&p.x<=3&&abs(p.x-x)>abs(p.z-z)
  if(across)return {x:p.x,z:z+clamp(p.z-z,-2,2),across}
  return {x:x+clamp(p.x-x,-2,2),z:p.z,across}
}

// World-space pathfinding for patrols. A cruiser stays inside the roads.
// A runner can navigate furniture, parked cars, the seawall and open doors.
// Each grid wraps at the same north/south seam as the game.
export function patrolMap(driving,obstacles){
  const spacing=driving?1:.5
  const startX=driving?-235:-269
  const width=1+((driving?5:36)-startX)/spacing,height=loop/spacing
  const cell=(i,j)=>i<0||i>=width?-1:i+((j%height+height)%height)*width
  const point=id=>({x:startX+(id%width)*spacing,z:Math.floor(id/width)*spacing})
  const index=(x,z)=>cell(round((x-startX)/spacing),round(z/spacing))
  const walls=new Uint8Array(width*height)
  function rectangle(mask,x,z,w,d,a=0){
    const s=sin(a),c=cos(a)
    const rw=abs(w*c)+abs(d*s),rd=abs(d*c)+abs(w*s)
    const left=max(0,ceil((x-rw-startX)/spacing)),right=min(width-1,(x+rw-startX)/spacing)
    for(let j=ceil((z-rd)/spacing);j<=(z+rd)/spacing;j++)for(let i=left;i<=right;i++){
      const dx=startX+spacing*i-x,dz=spacing*j-z
      if(abs(dx*c-dz*s)<=w&&abs(dx*s+dz*c)<=d)mask[cell(i,j)]=1
    }
  }
  for(let j=0;j<height;j++){
    const z=j*spacing
    const crossing=crossDist(z)<=3.4,ramp=onBeachRamp(z),pier=onPier(z)
    for(let i=0;i<width;i++){
      const x=startX+i*spacing
      const blocked=driving?abs(x-nearestAve(x))>3.4&&!crossing||x< -233||x>3:
        x>34.5||x< -268.5||x< -244&&!pier||x>=20&&x<=21&&!ramp
      if(blocked)walls[j*width+i]=1
    }
  }
  if(!driving){
    for(const b of [...buildings,...ledges])rectangle(walls,b.x,b.z,b.w+.37,b.d+.37)
    for(const o of obstacles)rectangle(walls,o.x,o.z,o.r+.074,o.r+.074)
  }
  // Steering still uses the last route between searches. Each responder
  // needs its own traffic snapshot so a second cruiser cannot overwrite it.
  const masks=new WeakMap()
  const seen=new Uint32Array(walls.length),previous=new Int32Array(walls.length)
  const costs=new Float32Array(walls.length),closed=new Uint32Array(walls.length)
  let run=0
  function open(p,blocked){
    const i=round((clamp(p.x,startX,startX+(width-1)*spacing)-startX)/spacing),j=round(p.z/spacing)
    let best=-1,score=Infinity
    for(let r=0;r<16;r++){
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
        if(abs(x)!==r&&abs(y)!==r)continue
        const h=cell(i+x,j+y)
        if(h<0||blocked[h])continue
        const d=distance(p,point(h))
        if(d<score){score=d;best=h}
      }
      if(best>=0)return best
    }
    return best
  }
  const moves=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
  const heap=[]
  function push(id,value){
    let n=heap.length
    while(n>0){
      const parent=(n-1)>>1
      if(heap[parent].value<=value)break
      heap[n]=heap[parent];n=parent
    }
    heap[n]={id,value}
  }
  function pop(){
    const head=heap[0],last=heap.pop()
    if(heap.length){
      let i=0
      while(2*i+1<heap.length){
        let child=2*i+1
        if(child+1<heap.length&&heap[child+1].value<heap[child].value)child++
        if(heap[child].value>=last.value)break
        heap[i]=heap[child];i=child
      }
      heap[i]=last
    }
    return head.id
  }
  function path(from,target,cars=[],playerCar=null){
    let blocked=masks.get(from)
    if(!blocked){blocked=walls.slice();masks.set(from,blocked)}
    else blocked.set(walls)
    for(const q of cars){
      if(q===from||!driving&&distance(q,from)>94)continue
      const r=driving?1.13:.433
      rectangle(blocked,q.x,q.z,q.w+r,q.d+(driving?2.04:r),q.a)
    }
    if(playerCar){
      const p=playerCar.position
      rectangle(blocked,p.x,p.z,driving?2.18:1.37,driving?4.78:2.98,playerCar.rotation.y)
    }
    const start=open(from,blocked),end=open(driving?roadPoint(target):{x:min(34,target.x),z:target.z},blocked)
    if(start<0||end<0)return []
    const tx=end%width,tz=Math.floor(end/width)
    function heuristic(id){
      const x=abs(id%width-tx),diff=abs(Math.floor(id/width)-tz),z=min(diff,height-diff)
      return max(x,z)+.414214*min(x,z)
    }
    let nearest=start,best=heuristic(start),budget=driving?4200:6800
    run++;heap.length=0
    seen[start]=run;previous[start]=-1;costs[start]=0;push(start,best)
    while(heap.length&&budget-->0){
      const id=pop()
      if(closed[id]===run)continue
      closed[id]=run
      const left=heuristic(id)
      if(left<best){best=left;nearest=id}
      if(id===end)break
      const i=id%width,j=Math.floor(id/width)
      for(const [dx,dz] of moves){
        const q=cell(i+dx,j+dz)
        if(q<0||closed[q]===run||blocked[q])continue
        if(dx&&dz&&(blocked[cell(i+dx,j)]||blocked[cell(i,j+dz)]))continue
        let g=costs[id]+(dx&&dz?Math.SQRT2:1)
        if(driving){
          const x=startX+i+dx,z=j+dz,side=dz?(x-nearestAve(x))*(-dz):(z-streetZ(nearestStreet(z)))*dx
          // Prefer the correct lane, but allow overtaking when it is blocked.
          g+=min(.29,.076*abs(side-2))
          if(id===start)g+=max(0,dx*sin(from.a)+dz*cos(from.a))*3
        }
        if(seen[q]===run&&g>=costs[q]-.0001)continue
        costs[q]=g;previous[q]=id;seen[q]=run
        push(q,g+1.083*heuristic(q))
      }
    }
    const route=[]
    for(let h=nearest;h!==-1;h=previous[h]){
      const p=point(h)
      p.z=from.z+wrap(p.z-from.z)
      route.push(p)
    }
    return route.reverse()
  }
  function clear(a,b,traffic=false){
    const blocked=traffic&&masks.get(a)
    const n=ceil(distance(a,b)*2/spacing)
    for(let i=1;i<=n;i++){
      const h=index(a.x+(b.x-a.x)*i/n,a.z+wrap(b.z-a.z)*i/n)
      if(h<0||walls[h]||blocked&&blocked[h])return false
    }
    return true
  }
  return {path,clear,passable:p=>walls[index(p.x,p.z)]===0}
}
