// Street centres in metres. The two shorelines close the east and west sides.
// North/south positions are periodic, including physics, pedestrians and traffic.
export const block=104, rows=6, loop=rows*block, aves=[0,-74,-152,-230]
export const names=['Ocean Drive','Collins Avenue','Washington Avenue','Bayside Drive']
export const crosses=['8th Street','9th Street','10th Street','11th Street','12th Street','13th Street']
export const streetZ=i=>20-i*block
export const wrap=z=>z-loop*Math.round(z/loop)
export const nearestStreet=z=>Math.round((20-z)/block)
// The drawing and the stop line test use the same clock. Each phase has
// a short all-red interval to let turning vehicles clear the intersection.
export function signalAt(time,junction,across=false){
  const t=(time+((junction%rows+rows)%rows)*1.93)%23
  if(across)return t<14.2?0:t<20.2?2:t<22.2?1:0
  return t<11.3?2:t<13.4?1:0
}
export const row=z=>((Math.floor((20-z)/block)%rows)+rows)%rows
export const nearestAve=x=>aves.reduce((a,b)=>Math.abs(x-b)<Math.abs(x-a)?b:a)
export const crossDist=z=>Math.abs(z-streetZ(nearestStreet(z)))
export const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
export const plots=[],buildings=[],seats=[],stations=[],ledges=[],awnings=[]
export function seat(x,z,yaw,height=.45){seats.push({x,z,yaw,height,type:'sit',label:'Sit down'})}
export function ledge(x,z,w,d,top){
  ledges.push({x,z,w:w/2,d:d/2,top})
}
export function platform(x,z){
  let top=-Infinity
  for(const p of ledges)if(Math.abs(x-p.x)<p.w&&Math.abs(wrap(z-p.z))<p.d)top=Math.max(top,p.top)
  return top
}
// A buoy line marks the edge of the playable Atlantic.
export const swimLimit=128
export const beachHeight=(x,z)=>-.25-.158*Math.max(0,x-32.1-.37*Math.sin(z*.302)-.19*Math.sin(z*.821))

export const places=[
  {name:'Colony Hotel',x:-6.9,z:-12.5},
  {name:'Lummus Beach',x:18.8,z:-34},
  {name:'Collins Market',x:-85,z:-28.86},
  {name:'Mirage Cinema',x:-140,z:-130.845},
  {name:'Sunset Marina',x:-239,z:-48},
  {name:'Palm Courts',x:-162,z:74},
  {name:'Coral Gardens',x:-141,z:169},
  {name:'Bayside Pier',x:-241,z:-241}
]
// The doors face west. Map pins sit in the opening, not in a back room.
export const venues=[
  ['Kirana Market','shop',-62.5,-5.32,0x207369,'GROCERIES'],
  ['Tide Athletic','gym',-62.5,-32,0x135066,'TRAINING CLUB'],
  ['Sol Hotel','hotel',-62.5,-58.68,0xc16258,'GUEST LOUNGE'],
  ['Beach Police','police',-140.5,-32,0x214974,'FRONT DESK'],
  ['Bay House','home',-218.5,-32,0x528177,'BAYSIDE  /  12'],
  ['Reef Supply','bait',-218.5,-5.32,0x166b81,'BAIT & TACKLE'],
  ['Palm House','home',-140.5,72,0xba8053,'PALM  /  08']
].map(([name,type,x,z,color,subtitle])=>({name,type,x,z,color,subtitle}))
export const airfield={name:'Beach Helipad',x:27.5,z:55}
export function address(x,z){
  for(const v of venues)if(x>=v.x-.85&&x<v.x+12.7&&Math.abs(wrap(z-v.z))<8.2)return v.name
  if(Math.hypot(x-airfield.x,wrap(z-airfield.z))<5)return airfield.name
  if(x>40.5)return 'Atlantic Ocean'
  if(x>20.5)return 'Lummus Beach'
  if(x>11)return 'Lummus Park'
  if(x< -237)return Math.abs(wrap(z+241))<52?'Bayside Pier':'Sunset Marina'
  if(x> -145&&x< -115&&Math.abs(wrap(z+136))<13)return 'Mirage Cinema'
  if(x> -141&&x< -85&&Math.abs(wrap(z-176))<41)return 'Coral Gardens'
  if(crossDist(z)<10&&x< -6&&x> -224)return crosses[(nearestStreet(z)%rows+rows)%rows]
  let closest=aves.indexOf(nearestAve(x))
  if(closest===1&&row(z)===0&&x< -80)return 'Collins Market'
  if(closest===2&&row(z)===5&&x< -159)return 'Palm Courts'
  return names[closest]
}
export function building(x,z,w,d,top=Infinity){buildings.push({x,z,w:w*.5,d:d*.5,top})}
for(let j=0;j<rows;j++){
  const z=streetZ(j)-block/2
  for(let c=0;c<3;c++){
    const a=aves[c+1]+6,b=aves[c]-6
    // Clip at each corner to match the curb return.
    plots.push({x:(a+b)/2,z,w:(b-a)/2,d:block/2-6,c,j})
  }
}
// The nearest point on a rounded island of sidewalk or on a building.
export function pushBox(p,box,r,round=0){
  const dx=p.x-box.x,dz=wrap(p.z-box.z)
  if(Math.abs(dx)>=box.w+r||Math.abs(dz)>=box.d+r)return false
  const hx=box.w-round,hz=box.d-round
  const u=dx-clamp(dx,-hx,hx),v=dz-clamp(dz,-hz,hz)
  const l=Math.hypot(u,v)
  if(l>r+round)return false
  if(l>1e-7){
    const m=(r+round-l)/l
    p.x+=u*m;p.z+=v*m
  }else if(hx-Math.abs(dx)<hz-Math.abs(dz))p.x+=(dx>=0?1:-1)*(hx+round+r)-dx
  else p.z+=(dz>=0?1:-1)*(hz+round+r)-dz
  return true
}
// A curb is a step in the road surface. Only solid objects stop a car.
export function roadContact(p,r,objects){
  const oldX=p.x,oldZ=p.z
  p.x=clamp(p.x,-244.3+r,20.22-r)
  for(const box of buildings)pushBox(p,box,r)
  for(const o of objects){
    const x=p.x-o.x,z=wrap(p.z-o.z),reach=o.r-.245+r
    if(Math.abs(x)>reach||Math.abs(z)>reach)continue
    const dist=Math.hypot(x,z)
    if(dist>0&&dist<reach){const k=reach/dist-1;p.x+=x*k;p.z+=z*k}
  }
  return oldX!==p.x||oldZ!==p.z
}
export function level(x,z){
  // These raised walking surfaces sit just above their surrounding pavement.
  if(Math.abs(x+97.4)<13&&Math.abs(wrap(z+32))<16)return .181
  if(Math.abs(x+128)<12&&Math.abs(wrap(z+136))<13)return .157
  if(x< -244.55&&onPier(z))return .148
  if((x-27.5)**2+wrap(z-55)**2<18.5)return -.161
  if(x>23.2)return beachHeight(x,z)
  if(x>20.8)return onBeachRamp(z)?.14-.39*clamp((x-20.8)/2.4,0,1):-.25
  const into=Math.min(Math.abs(x-nearestAve(x)),x>0||x< -230?100:crossDist(z))
  const t=clamp((into-5.9)*2.6,0,1)
  return .14*t*t*(3-2*t)
}
export function onBeachRamp(z){
  return Math.abs(wrap(z-55))<2.36||Math.abs(wrap(z-6))<2.36||Math.abs(wrap(z+34))<2.27||Math.abs(wrap(z+242))<2.27||Math.abs(wrap(z-174))<2.27
}
export function onPier(z){return Math.abs(wrap(z+48))<2.32||Math.abs(wrap(z+241))<2.32}
export function walkBounds(p,feet=-Infinity){
  for(const box of ledges)if(feet<box.top-.215)pushBox(p,box,.22)
  p.x=clamp(p.x,onPier(p.z)?-268.5:-244.2,swimLimit)
  if(p.x< -244.2){
    const center=Math.abs(wrap(p.z+48))<8?-48:-241
    p.z+=clamp(wrap(p.z-center),-2.29,2.29)-wrap(p.z-center)
  }
  if(feet<.675&&p.x>19.92&&p.x<20.95&&!onBeachRamp(p.z))p.x=p.x>20.43?20.95:19.92
  for(const box of buildings)if(feet<box.top)pushBox(p,box,.31)
}
export function clearSight(from,to){
  // Keep the trailing camera outside solid buildings near narrow lanes.
  const dx=to.x-from.x,dz=to.z-from.z
  let fraction=1
  for(const b of buildings){
    let x=b.x-from.x,z=wrap(b.z-from.z)
    if(Math.abs(x)>b.w+10||Math.abs(z)>b.d+10)continue
    let a=(x-b.w-.35)/(dx||.00001),c=(x+b.w+.35)/(dx||.00001)
    let d=(z-b.d-.35)/(dz||.00001),e=(z+b.d+.35)/(dz||.00001)
    let t=Math.max(Math.min(a,c),Math.min(d,e),0)
    if(t<=Math.min(Math.max(a,c),Math.max(d,e),fraction))fraction=t
  }
  to.x=from.x+dx*fraction;to.z=from.z+dz*fraction
  to.y+=Math.max(0,1-fraction)*1.48
}

// Select a crossing on the shortest street path, preferring the next one in
// front of the driver when approaching a junction. Retain it through a turn.
export function pathTo(start,goal,heading,driving){
  const {x,z}=start
  const target={x:goal.x,z:z+wrap(goal.z-z)}
  const out=[{x,z}]
  const avenue=nearestAve(x),end=nearestAve(goal.x)
  if(!driving&&x<20.5&&goal.x>21){
    const ramp=[6,55,-34,-242,174].sort((a,b)=>Math.abs(wrap(a-goal.z))-Math.abs(wrap(b-goal.z)))[0]
    if(x>5&&Math.abs(wrap(ramp-z))>2.23)return [...out,{x:18.5,z:z+wrap(ramp-z)},target]
  }
  if(!driving&&Math.abs(x-goal.x)<28&&Math.abs(z-target.z)<44)return [...out,target]
  const near=nearestStreet(z)
  if(avenue!==end||Math.abs(avenue-x)>7&&crossDist(z)<6){
    let best=Infinity,cross=streetZ(near)
    for(let i=near-1;i<=near+1;i++){
      const a=streetZ(i)
      const turn=driving&&Math.cos(heading)*(a-z)>6?95:0
      const cost=Math.abs(a-z)+Math.abs(a-target.z)+turn+Math.abs(z-a)*.002
      if(cost<best){best=cost;cross=a}
    }
    if(crossDist(z)<7.5)cross=streetZ(near)
    if(Math.abs(x-avenue)<10&&Math.abs(z-cross)>6)out.push({x:avenue,z:cross})
    out.push({x:end,z:cross})
  }
  out.push({x:end,z:target.z},target)
  return out
}
