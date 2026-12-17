import {venues,airfield,aves,places,wrap,streetZ,nearestAve,pathTo,names,crosses,loop,address} from './layout.js'

const get=id=>document.getElementById(id)
const distance=(p,q)=>Math.hypot(q.x-p.x,wrap(q.z-p.z))
const teal='#71f6db',white='#fff6df',amber='#ffac83'
const mapLeft=112,scale=1.56,top=-292
const px=x=>mapLeft+(Math.min(x,35)+248)*scale+Math.max(0,x-35)*.59
const pz=z=>((z-top)%loop+loop)%loop*(700/loop)
const length=path=>path.slice(1).reduce((m,p,i)=>m+distance(path[i],p),0)
function chart(pos,yaw,drive,goal,spots,car){
  const canvas=get('chart'),c=canvas.getContext('2d')
  c.setTransform(2,0,0,2,0,0)
  const fill=(color,x,z,w,h)=>{c.fillStyle=color;c.fillRect(x,z,w,h)}
  const label=(text,x,y,color,size=12,bold=500)=>{
    c.fillStyle=color;c.font=bold+' '+size+'px "Helvetica Neue", Arial'
    c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y)
  }
  const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  fill('#16444e',0,0,620,700)
  for(let j=0;j<162;j++){
    const x=(j*173)%600,y=(j*71)%700
    fill('#275863',x,y,8+j%26,1.24)
  }
  fill('#bea07b',px(-244),0,scale*274,700)
  fill('#25483e',px(-244),0,scale*264,700)
  fill('#347354',px(5),0,24,700)
  fill('#232f3a',px(-236),0,scale*241,700)
  for(let i=0;i<6;i++){
    const y=pz(streetZ(i))||700
    fill('#546271',px(-230),y-5,scale*230,10)
    fill('#a7b2b8',px(-230),y-.56,scale*230,1.12)
    for(let j=0;j<3;j++){
      const x=px(aves[j+1])+14,w=px(aves[j])-x-14
      const park=j===2&&i===5||j===1&&i===4
      for(let q=0;q<3;q++)for(let k=0;k<2;k++){
        const v=park?'#336149':(q+k+j)%3===1?'#364351':'#313d49'
        fill(v,x+k*(w/2+2),y-37-q*35,w/2-1,29)
      }
    }
  }
  for(let i=0;i<6;i++)label(crosses[i],px(-191),(pz(streetZ(i))||700)-19,'#d7e5e2',13,550)
  for(let [i,a] of aves.entries()){
    const x=px(a)
    fill('#637380',x-9.2,0,18.4,700)
    fill('#a4b3be',x-.76,0,1.52,700)
    c.save();c.translate(x-19,439);c.rotate(-Math.PI/2)
    label(names[i],0,0,'#d6e2dc',12,600);c.restore()
  }
  for(let z of [-48,-241])fill('#bdaf8c',px(-269),pz(z)-3,42,6)
  for(let [x,text] of [[61,'B I S C A Y N E    B A Y'],[586,'A T L A N T I C']]){
    c.save();c.translate(x,358);c.rotate(-Math.PI/2)
    label(text,0,0,'#95c6cd',13);c.restore()
  }
  if(goal){
    const route=pathTo(pos,goal,yaw,drive)
    c.lineWidth=6;c.lineCap='round';c.lineJoin='round';c.strokeStyle=teal
    for(let off of [-1,0,1]){
      c.beginPath()
      for(let [i,q] of route.entries()){
        const y=pz(pos.z)+(q.z-pos.z+off*loop)*(700/loop)
        if(i===0)c.moveTo(px(q.x),y)
        else c.lineTo(px(q.x),y)
      }
      c.stroke()
    }
  }
  for(let [i,p] of spots.entries()){
    const x=px(p.x),y=pz(p.z),selected=p===goal
    dot(x,y,16,'#122428')
    dot(x,y,13,selected?teal:amber)
    label(String(i+1),x,y+.5,'#192c32',14,750)
  }
  const x=px(pos.x),y=pz(pos.z)
  c.save();c.translate(x,y);c.rotate(-yaw)
  dot(0,0,19,'#51ffcf34')
  c.beginPath();c.moveTo(0,-14);c.lineTo(10,10);c.lineTo(0,5);c.lineTo(-10,10);c.closePath()
  c.strokeStyle='#063436';c.lineWidth=5;c.stroke();c.fillStyle=teal;c.fill();c.restore()
  dot(53,49,23,'#122d39');label('N',53,50,white,17,700)
  c.beginPath();c.moveTo(53,14);c.lineTo(45,28);c.lineTo(61,28);c.fillStyle=white;c.fill()
}
export function guide(close){
  const fishing={name:'Fishing beach',x:33.52,z:6}
  const panel=get('directory'),items=get('destinations'),chartEl=get('chart'),directions=get('directions'),vehicle={name:'Parked car'}
  let selected=null,points=[],last=0
  function pick(n){
    if(!points[n])return
    selected=points[n]===selected?null:points[n]
    last=0;close()
  }
  function open(pos,yaw,driving,car){
    panel.hidden=false;items.replaceChildren();items.scrollTop=0
    vehicle.x=car.x;vehicle.z=car.z
    points=[...places,driving?airfield:vehicle,...venues,...(driving?[]:[airfield]),fishing]
    for(const [i,p] of points.entries()){
      const button=document.createElement('button')
      const n=document.createElement('b'),m=document.createElement('span')
      n.textContent=i+1;m.textContent=Math.round(length(pathTo(pos,p,yaw,driving)))+' m'
      button.append(n,p.name,m)
      button.classList.toggle('current',p===selected)
      button.onclick=()=>pick(i)
      items.append(button)
    }
    get('resetRoute').hidden=!selected
    get('mapSub').textContent=selected?'Following '+selected.name:'Scroll for shops, homes and activities'
    chart(pos,yaw,driving,selected,points,car)
  }
  chartEl.onclick=e=>{
    const b=chartEl.getBoundingClientRect(),x=(e.clientX-b.left)*620/b.width,y=(e.clientY-b.top)*700/b.height
    let best=22,index=-1
    points.forEach((p,i)=>{
      const d=Math.hypot(px(p.x)-x,pz(p.z)-y)
      if(d<best){index=i;best=d}
    })
    pick(index)
  }
  get('resetRoute').onclick=()=>{selected=null;close()}
  get('mapClose').onclick=close
  panel.onclick=e=>{if(e.target===panel)close()}
  function tick(pos,yaw,drive,t){
    if(drive&&selected===vehicle)selected=null
    directions.hidden=!selected
    if(t-last<.095)return
    last=t
    const label=address(pos.x,pos.z),title=get('location')
    if(title.textContent!==label)title.textContent=label
    if(!selected)return
    const path=pathTo(pos,selected,yaw,drive)
    const total=length(path)
    const d=distance(pos,selected)
    const turn=path.slice(1).find(p=>distance(pos,p)>(drive?9:2))||selected
    const bearing=Math.atan2(turn.x-pos.x,-wrap(turn.z-pos.z))+yaw
    const arrived=d<(drive?Math.abs(selected.x-nearestAve(selected.x))+6:3.1)
    get('nextArrow').style.transform='rotate('+(arrived?0:bearing)+'rad)'
    get('nextArrow').textContent=arrived?'✓':'↑'
    get('destName').textContent=selected.name
    get('meters').textContent=arrived?(drive?'Park nearby':'Arrived'):Math.round(total)+' m'
  }
  return {open,tick,pick}
}
