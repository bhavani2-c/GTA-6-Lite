// South Beach patrol package. The decals share the sedan's curved body
// sections, including the crease beneath the windows and the rear door cut.
import * as T from 'three'
import {Parts} from './parts.js'
import {canvas,patch,solid,unlit,quad,PI,TAU,lerp,cos,sin} from './core.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const midnight=0x121e2d,black=0x10151d,chrome=0xc6ccd0,gold=0xe6b857
const chromePaint={roughness:.272,metalness:.25,envMapIntensity:1.37}
export const patrolGlass=solid({color:0x425769,transparent:true,opacity:.51,depthWrite:false,
  metalness:.32,roughness:.11,envMapIntensity:1.75,side:T.DoubleSide})

function crest(c,x,y){
  c.save();c.translate(x,y)
  const disc=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.fill()}
  c.beginPath()
  for(let k=0;k<14;k++){
    const a=PI*k/7-PI/2,r=k%2?106:166
    c.lineTo(r*cos(a),r*sin(a))
  }
  c.closePath();c.strokeStyle='#1a283b';c.lineWidth=14;c.stroke();c.fillStyle='#eab65f';c.fill()
  for(let j=0;j<7;j++){
    c.save();c.rotate(TAU*j/7)
    c.translate(0,-162);disc(12,'#1c2c42');disc(8,'#ffc963');c.restore()
  }
  disc(106,'#172a42');disc(97,'#f6d394');disc(90,'#152b43');disc(71,'#e3ac47');disc(64,'#62b8c0')
  c.save();c.clip();c.translate(8,6);disc(48,'#ffda89')
  c.fillStyle='#155773';c.fillRect(-80,5,160,66)
  c.fillStyle='#e6f0e5'
  for(let k=0;k<3;k++)c.fillRect(-74,13+13*k,153,4)
  c.restore()
  c.fillStyle='#12253d';c.beginPath();c.moveTo(-36,49);c.quadraticCurveTo(-16,7,-25,-15);c.lineTo(-18,-16);c.quadraticCurveTo(-9,8,-22,50);c.fill()
  c.translate(-22,-18)
  for(let k=-3;k<=3;k++){
    c.save();c.rotate(k*.74);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(3,-27,32,-26);c.quadraticCurveTo(19,-22,0,0);c.fill();c.restore()
  }
  c.restore()
}
function door(s){
  const map=canvas(1536,576,(c,w,h)=>{
    c.fillStyle='#f4f3e7';c.fillRect(0,0,w,h)
    for(const [y,d,color] of [[29,9,'#c39641'],[47,9,'#162c4c'],[421,11,'#d8aa53'],[439,80,'#102842'],[527,10,'#ce9840']]){
      c.fillStyle=color;c.fillRect(0,y,w,d)
    }
    // Badge beside the front hinge on both sides. Type always reads left to right.
    crest(c,s>0?1316:212,246)
    const mid=s>0?564:977
    c.save();c.translate(mid,0);c.transform(1,0,-.19,1,62,0)
    c.textAlign='center';c.font='1000 289px Arial'
    c.lineWidth=17;c.strokeStyle='#d4a553';c.strokeText('POLICE',0,367,1023)
    c.strokeStyle='#fffcec';c.lineWidth=7;c.strokeText('POLICE',0,367,1023)
    c.fillStyle='#0c1c31';c.fillText('POLICE',0,367,1023);c.restore()
    c.fillStyle='#ffdf99';c.textAlign='center';c.font='bold 57px Arial';c.fillText('S O U T H    B E A C H',768,501)
  })
  return solid({...chromePaint,map})
}
function lettering(first,second){
  return solid({...chromePaint,alphaTest:.27,map:canvas(512,208,(c,w,h)=>{
    c.fillStyle='#faf7de';c.textAlign='center';c.font='italic 900 127px Arial';c.fillText(first,256,111,495)
    c.fillStyle='#ffcc68';c.font='bold 56px Arial';c.fillText(second,256,186,461)
  })})
}
export function patrolBody({add,box,round,oval,line,cap,flank,deck,canopy,dark,nickel,lamps}){
  const aid=lettering('9-1-1','EMERGENCY'),code=lettering('427','P A T R O L')
  for(const s of [-1,1]){
    add(door(s),patch(46,18,(u,v)=>{
      const z=lerp(-.909,Math.min(1.027,1.138-.228*(1-v)**.75),s>0?1-u:u)
      const p=flank(s,z,.114+v*.863)
      p[0]+=s*.0049;return p
    }))
    for(const [m,z,y,w,h] of [[aid,1.93,.788,.432,.165],[code,-1.329,.824,.31,.108]]){
      add(m,patch(16,5,(u,v)=>{
        const t=z+s*(.5-u)*w
        const [,lo]=flank(s,t,0),hi=flank(s,t,1)[1]
        const p=flank(s,t,(y+h*(v-.5)-lo)/(hi-lo))
        return [p[0]+s*.009,p[1],t]
      }))
    }
    // A-pillar searchlights, stainless swivels, rear quarter aerials.
    line(nickel,chrome,[[s*.786,1.009,-.68],[s*.848,1.108,-.671],[s*.864,1.164,-.688]],.019)
    oval(dark,black,s*.881,1.159,-.705,.176,.169,.159)
    cap(nickel,chrome,s*.889,1.171,-.769,.15,.045,.15,PI/2,-.16*s)
    cap(nickel,0xfff8dd,s*.892,1.171,-.795,.123,.017,.123,PI/2,-.16*s)
    cap(dark,black,s*.619,1.029,1.937,.089,.075,.089)
    line(dark,midnight,[[s*.619,1.038,1.937],[s*.625,1.334,1.978],[s*.631,1.758+s*.16,2.058]],.006)
    // Wrap-around push bumper. Its frame stands clear of the front grille.
    const x=s*.394
    round(dark,black,x,.523,-2.49,.082,.629,.117,.032,-.082)
    round(dark,0x323842,x,.532,-2.555,.057,.523,.044,.018,-.082)
    for(const y of [.318,.643]){
      box(nickel,0x32363c,x,y,-2.396,.079,.062,.192)
      cap(nickel,chrome,x+s*.042,y,-2.487,.026,.009,.026,0,0,PI/2)
    }
    line(dark,black,[[x,.455,-2.488],[s*.761,.453,-2.41],[s*.844,.409,-2.361],[s*.827,.272,-2.305],[s*.536,.269,-2.343]],.025)
    round(dark,black,s*.457,1.463,.052,.183,.074,.247,.023)
    for(const f of [-1,1])for(let j=0;j<5;j++){
      round(nickel,0x585d66,s*(.126+j*.119),1.548,.052+f*.084,.116,.064,.05,.012)
    }
    round(dark,black,s*.216,.569,-2.468,.234,.078,.049,.018)
    round(dark,black,s*.491,1.064,1.347,.226,.071,.069,.019)
    // Bucket seats, inset head restraints and headliner.
    round(dark,0x273341,s*.379,.825,.269,.511,.618,.164,.078,.112)
    round(dark,0x1a2532,s*.379,1.211,.301,.291,.225,.152,.051,.082)
    round(dark,midnight,s*.358,1.139,1.041,.296,.173,.171,.057)
    line(dark,black,[[s*.649,.926,.451],[s*.621,1.306,.435],[s*.515,1.378,.431]],.023)
  }
  // Console, safety screen, wheel and a radio laptop visible through the glass.
  round(dark,black,0,.858,-.791,1.572,.244,.525,.09)
  round(dark,midnight,0,.921,-.373,.312,.237,.057,.026,-.22)
  box(lamps,0x426384,0,.929,-.342,.265,.191,.009,-.22)
  for(let j=-9;j<=9;j++)box(dark,0x172330,.057*j,1.153,.447,.007,.414,.008)
  for(let j=0;j<6;j++)box(dark,0x172330,0,.987+.059*j,.444,1.14,.008,.008)
  for(const y of [.298,.729])line(dark,black,[[-.412,y,-2.484],[0,y,-2.506],[.412,y,-2.484]],.028)
  round(dark,black,0,1.505,.052,1.353,.043,.269,.021)
  round(nickel,0x636e78,0,1.596,.052,1.333,.027,.257,.013)
  round(dark,midnight,0,1.548,.052,1.301,.07,.17,.034)
  for(const f of [-1,1]){
    box(nickel,chrome,0,1.548,.052+f*.102,.133,.051,.033)
    box(lamps,0xe8f7ff,0,1.548,.052+f*.125,.083,.031,.014)
  }
  // Large fleet numerals on the roof and unit lettering across the hood.
  const hood=lettering('POLICE','S O U T H   B E A C H')
  add(hood,patch(16,11,(u,v)=>{
    const p=deck(lerp(-2.082,-1.575,v),(.5-u)*1.46);p[1]+=.008;return p
  }))
  add(lettering('427','S B P D'),patch(16,9,(u,v)=>{
    const p=canopy(lerp(.809,.247,v),1.39*(u-.5));p[1]+=.009;return p
  }))
  add(hood,quad,0,0,.889,2.418,.573,.154)
  for(const s of [-1,1])box(nickel,gold,s*.673,.544,2.349,.162,.021,.032,0,.21*s)
}

// One animation channel per side, shared by the roof, grille and rear LEDs.
const arrays=[-1,1].map(s=>{
  const parts=[]
  function led(x,y,z,w,h,d){parts.push(new T.BoxGeometry(w,h,d).translate(x,y,z))}
  for(const f of [-1,1])for(let j=0;j<5;j++){
    const x=s*(.126+j*.119)
    for(const i of [-1,0,1])led(x+i*.034,1.548,.052+f*.116,.027,.045,.022)
  }
  for(let i=-2;i<=2;i++){
    led(s*.657,1.548,.052+i*.037,.023,.046,.029)
    led(s*.216+i*.039,.568,-2.502,.031,.042,.022)
    led(s*.491+i*.039,1.064,1.39,.032,.044,.031)
  }
  return mergeGeometries(parts)
})
export function strobes(parent,s){
  const led=new T.Mesh(arrays[s>0?1:0],unlit(s===1?0x167aff:0xfe1638))
  parent.add(led)
  return led
}

// The radial slots, lugs and hub rotate with distance travelled.
let rim
const steering=new T.TorusGeometry(.158,.019,6,24),rubber=solid({color:black,roughness:.6})
export function patrolWheels(q){
  if(!rim){
    rim=new T.Group()
    const b=new Parts(rim),dark=solid({roughness:.51}),bright=solid({roughness:.219,metalness:.81})
    b.cyl(dark,0x20242b,0,0,0,.414,.028,.414,0,0,PI/2)
    b.add(new T.TorusGeometry(.188,.006,5,36),bright,0x757e88,.014,0,0,1,1,1,0,PI/2)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      b.ball(dark,0x06080a,.015,.153*cos(a),.153*sin(a),.009,.039,.054,a)
      if(j%2===0)b.cyl(bright,chrome,.026,.097*cos(a),.097*sin(a),.021,.024,.021,0,0,PI/2)
    }
    b.cyl(bright,chrome,.023,0,0,.155,.046,.155,0,0,PI/2)
    b.ball(bright,0x919aa8,.05,0,0,.046,.123,.123)
    b.flush()
  }
  q.rims=[]
  for(const x of [-.932,.932])for(const z of [-1.428,1.428]){
    const r=rim.clone();r.scale.x=Math.sign(x)
    r.position.set(x,.341,z);q.unit.add(r);q.rims.push(r)
  }
  q.wheel=new T.Mesh(steering,rubber)
  q.wheel.position.set(-.396,.898,-.461);q.wheel.rotation.x=.448
  q.unit.add(q.wheel)
}
