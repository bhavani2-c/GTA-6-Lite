// Bayside Air light utility helicopter. Local +X is starboard, -Z is forward.
// Shapes, paint, glazing and instruments are built here for the offline game.
import * as T from 'three'
import {flightControls,pilotScale,seat} from './flight-controls.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Batch,group,canvas,patch,mesh,quad,ball,solid,unlit,rgb,PI,TAU,sin,cos,smoothstep,V} from './core.js'

const ivory=0xfff9e9, scarlet=0xe3371b, ochre=0xffb23c, navy=0x10253b,
  charcoal=0x202530, rubber=0x0c1018, steel=0xadb5b9, alloy=0xebedf0
const coat=solid({metalness:.24,roughness:.216,side:T.DoubleSide})
const trim=solid({metalness:.14,roughness:.54,side:T.DoubleSide})
const chrome=solid({metalness:.84,roughness:.25,side:T.DoubleSide})
const lights=unlit(0xffffff,3.4)
const round=new T.CylinderGeometry(.5,.5,1,20)
const sides=[-1,1]

// Fuse the small fittings by finish. Even curved tubes, hinges, seats and
// blade grips share a handful of draw calls. The second aircraft reuses them.
class Parts extends Batch{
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

// Longitudinal stations [z, half-beam, crown, keel]. Hermite interpolation
// keeps the windshield, door pillars and livery on exactly the same surface.
function loft(profile,power=.83){
  const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),power)
  return (z,theta,d=0)=>{
    let i=0
    while(i<profile.length-2&&profile[i+1][0]<z)i++
    const l=profile[Math.max(i-1,0)],a=profile[i],b=profile[i+1],r=profile[Math.min(profile.length-1,i+2)]
    const t=(z-a[0])/(b[0]-a[0])
    function at(j){
      const slope=(p,q)=>(q[j]-p[j])*(b[0]-a[0])/(q[0]-p[0])
      return a[j]+(b[j]-a[j])*t*t*(3-2*t)+t*(1-t)*((1-t)*slope(l,b)-t*slope(a,r))
    }
    const hi=at(2),low=at(3)
    return [curve(sin(theta))*(at(1)+d),(hi+low)/2+curve(cos(theta))*((hi-low)/2+d),z]
  }
}
const cabin=loft([
  [-2.69,0,1.107,1.107],[-2.655,.276,1.271,.946],[-2.477,.588,1.55,.735],
  [-2.13,.827,1.905,.581],[-1.61,.981,2.226,.481],[-1.07,1.042,2.373,.438],
  [-.39,1.079,2.428,.409],[.57,1.065,2.397,.432],[1.17,.959,2.289,.541],
  [1.65,.747,2.193,.777],[2.12,.427,2.029,1.164],[2.52,.293,1.977,1.409]
])
const boom=loft([[2.04,.372,2.027,1.217],[2.47,.308,1.993,1.386],[3.33,.248,2.043,1.545],
  [5.4,.155,2.169,1.84],[5.98,.132,2.215,1.926],[6.22,.001,2.099,2.098]],.98)

// The atlas uses metres longitudinally and radians around a cross section.
// Starboard lettering faces the other way, including the registration number.
function atlas(w,h,start,end,draw){
  return canvas(w,2*h,c=>{
    for(const k of sides){
      c.save()
      c.translate(0,k>0?h:0)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      c.scale(w/(end-start),h/PI);c.translate(-start,0)
      function text(str,x,y,width,height,color){
        c.save();c.translate(x,y);c.fillStyle=color;c.textAlign='center'
        c.font='italic 900 100px Arial'
        c.scale(-k*width/c.measureText(str).width,height/72)
        c.fillText(str,0,0);c.restore()
      }
      const line=(path,color,width)=>{
        c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path))
      }
      const fill=(path,color)=>{c.fillStyle=color;c.fill(new Path2D(path))}
      draw(c,text,line,fill)
      c.restore()
    }
  })
}
function shell(root,point,start,end,n,map,windows=false){
  const paint=solid({map,metalness:.23,roughness:.238,alphaTest:windows?.5:0,side:T.DoubleSide})
  if(windows)paint.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(!gl_FrontFacing)diffuseColor.rgb=vec3(.019,.024,.033);`)
  }
  const panes=solid({color:0x335a6f,roughness:.085,metalness:.28,transparent:true,
    opacity:.4,depthWrite:false,envMapIntensity:1.55,side:T.DoubleSide})
  panes.forceSinglePass=true
  panes.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1.0-abs(dot(normalize(vViewPosition),normal)), 3.0);
      diffuseColor.a = gl_FrontFacing ? mix(.43, .87, edge) : .065;
      #include <opaque_fragment>`)
  }
  function halves(inset){
    return mergeGeometries(sides.map(k=>{
      const g=patch(n,36,(u,v)=>point(start+(k>0?1-u:u)*(end-start),k*PI*(1-v),inset))
      const uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,k>0?1-uv.getX(i):uv.getX(i),(uv.getY(i)+(k<0?1:0))/2)
      return g
    }))
  }
  mesh(root,halves(0),paint)
  if(windows){
    // Inset transparent liner. The opaque shell occludes it everywhere
    // except the actual window openings, including from the pilot's seat.
    const glass=mesh(root,halves(-.007),panes,0,0,0,false,false)
    glass.renderOrder=2
  }
}
function fuselagePaint(c,text,line,fill){
  c.fillStyle='#fff9ed';c.fillRect(-3,0,6,PI)
  // Sunset cheatline sweeps upward as it joins the tail boom.
  fill('M-3 1.86 Q-2.3 2.18 -1.26 2.13 C.5 2.09 1.14 2.35 2.6 1.04 V3.2 H-3Z','#e8391b')
  fill('M-3 2 Q-2.3 2.37 -1.3 2.32 C.35 2.29 1.08 2.5 2.6 1.41 V3.2 H-3Z','#ff902a')
  fill('M-3 2.12 Q-2.3 2.44 -1.3 2.39 C.35 2.36 1.08 2.57 2.6 1.59 V3.2 H-3Z','#ffc85a')
  fill('M-3 2.18 Q-2.3 2.49 -1.3 2.44 C.35 2.41 1.08 2.62 2.6 1.71 V3.2 H-3Z','#102539')
  fill('M-3 0 H1.09 Q1.45 .25 1.58 1.17 L1.45 1.61 Q1.42 1.75 1.2 1.75 H-.2 Q-1.1 1.73 -1.81 1.98 Q-2.18 2.07 -2.48 1.81 L-2.68 .87Z','#142334')
  fill('M-1.52 0 H1.8 V.68 L1.53 .85 Q1.33 .58 .86 .58 H-.92 Q-1.25 .6 -1.52 0Z','#fdf6e5')
  c.lineCap='round';c.lineJoin='round'
  // Inspection covers, door shuts, fasteners and a narrow polished edge.
  for(const path of [
    'M-1.65 1.83 L-1.35 .61 Q-1.31 .5 -1.2 .5 H-.31 Q-.21 .5 -.21 .65 V2.36 Q-.21 2.45 -.32 2.45 H-1.36 Q-1.52 2.45 -1.55 2.29Z',
    'M-.14 .63 Q-.14 .5 .01 .5 H.84 Q1 .5 1 .67 L1.05 2.28 Q1.05 2.4 .95 2.4 H-.04 Q-.14 2.4 -.14 2.27Z',
    'M1.09 1.87 Q1.08 1.8 1.19 1.8 H1.5 L1.88 2.07 V2.55 H1.16 Q1.09 2.55 1.09 2.43Z',
    'M-2.68 1.46 Q-2.12 2.5 -1.52 2.62 L.91 2.62 Q1.95 2.6 2.52 2.9',
    'M1.59 .1 L1.75 1.35 L2.33 2.42 V3.2'
  ]){
    line(path,'#141e2c93',.014);line(path,'#fffdf882',.004)
  }
  for(const x of [-1.39,-.168,1.017,1.67,2.34]){
    for(let j=0;j<43;j++){
      const y=.09+j*.071
      c.fillStyle='#17243790';c.fillRect(x,y,.011,.012)
      c.fillStyle='#fff6dba6';c.fillRect(x,y,.01,.004)
    }
  }
  for(const path of [
    'M-2.655 .27 Q-2.64 .12 -2.51 .076 L-1.677 .031 Q-1.31 .032 -1.356 .39 L-1.689 1.712 Q-1.752 1.903 -1.967 1.902 Q-2.43 1.88 -2.595 1.163 Q-2.657 .78 -2.655 .27Z',
    'M-1.304 .745 Q-1.26 .665 -1.16 .665 H-.42 Q-.313 .665 -.313 .8 V1.525 Q-.316 1.645 -.438 1.65 L-1.437 1.764 Q-1.619 1.777 -1.586 1.63Z',
    'M-.069 .79 Q-.069 .67 .044 .67 H.75 Q.892 .67 .902 .814 L.935 1.502 Q.941 1.631 .818 1.631 H.042 Q-.069 1.631 -.069 1.509Z',
    'M1.084 .804 Q1.396 .842 1.432 1.046 L1.482 1.494 Q1.487 1.61 1.334 1.61 H1.184 Q1.085 1.61 1.085 1.525Z'
  ]){
    line(path,'#777e80',.048);line(path,'#080f17',.039)
    c.globalCompositeOperation='destination-out';fill(path,'black');c.globalCompositeOperation='source-over'
  }
  // Nose cap covers the pole where the two halves of the wrap meet.
  fill('M-2.7 0 H-2.664 Q-2.66 1.571 -2.664 3.15 H-2.7Z','#17273a')
  text('BAYSIDE',.43,1.939,.85,.151,'#112e46')
  text('A  I  R',.43,2.047,.279,.069,'#cc3318')
  line('M.026 2.012 H.238 M.62 2.012 H.827','#db441d',.014)
  text('S O U T H   B E A C H',-.907,2.049,.625,.052,'#162535')
  text('JET A-1',1.368,2.457,.202,.062,'#ffefd4')
  // Round port and quarter-turn latches.
  for(const [z,a,r] of [[1.361,2.182,.137],[1.169,1.912,.03],[1.75,2.26,.03]]){
    c.beginPath();c.ellipse(z,a,r*.69,r,0,0,TAU);c.fillStyle='#777a7a';c.fill()
    c.strokeStyle='#172533';c.lineWidth=.013;c.stroke()
    c.fillStyle='#26282c';c.fillRect(z-r*.5,a-.012,r,.024)
  }
}
function tailPaint(c,text,line,fill){
  c.fillStyle='#fff7e3';c.fillRect(2,0,5,PI)
  fill('M2 1.05 L3 .623 L5.43 .216 L6.3 0 V3.2 H2Z','#e43519')
  fill('M2 1.48 L3.6 1.08 L5.52 .7 L6.3 .45 V3.2 H2Z','#ffab32')
  fill('M2 1.87 L3.6 1.27 L5.52 .9 L6.3 .6 V3.2 H2Z','#102539')
  text('N58BA',3.468,2.217,1.235,.776,'#fff8dd')
  for(const x of [2.57,2.64,4.23,4.31,5.36,5.41,5.91]){
    line('M'+x+' 0 V3.15','#1a3346ae',.019)
    for(let j=0;j<19;j++){
      c.fillStyle='#c2bcb0';c.fillRect(x,j*.175,.011,.042)
    }
  }
  c.fillStyle='#ffbd39'
  for(const x of [5.49,5.66])c.fillRect(x,0,.09,PI)
  c.fillStyle='#e83c25';c.fillRect(4.879,1.58,.38,.75)
  text('DANGER',5.07,2.099,.316,.29,'#fff8df')
}

function empennage(root,b){
  shell(root,boom,2.04,6.22,46,atlas(1536,288,2.04,6.22,tailPaint))
  // A swept fin with a rounded leading edge and a thin trailing edge.
  const fin=patch(28,24,(u,v)=>{
    const h=1.16+v*2.51, span=.78-.31*v-.41*Math.max(0,.38-v)
    const t=TAU*u, tip=1-.97*(smoothstep(v,.944,1)+1-smoothstep(v,0,.056))
    const x=(.099-.038*v)*sin(t)*(1-.29*cos(t))*tip
    return [x,h,5.911+.69*Math.abs(v-.37)+.5*span*cos(t)*tip]
  })
  const rudder=canvas(512,768,(c,w,h)=>{
    c.fillStyle='#e23b1c';c.fillRect(0,0,w,h)
    c.fillStyle='#10253b';c.fillRect(0,0,w,74);c.fillRect(0,528,w,240)
    c.fillStyle='#ffba43';c.fillRect(0,74,w,13);c.fillRect(0,490,w,21)
    c.fillStyle='#fff8dd';c.fillRect(0,87,w,14);c.fillRect(0,511,w,17)
    for(const x of [128,384]){
      // Striped sun badge with a swept wing cut out of the disc.
      c.save();c.translate(x,247);c.scale(x>200?-1:1,1)
      c.beginPath();c.ellipse(0,0,62,85,0,0,TAU);c.clip()
      c.fillStyle='#ffe7a7';c.fillRect(-66,-90,132,180)
      c.fillStyle='#e23b1c'
      for(let j=0;j<5;j++)c.fillRect(-65,2+19*j,130,4+j)
      c.beginPath();c.moveTo(-58,-17);c.lineTo(-7,-3);c.lineTo(57,-49);c.lineTo(0,16);c.fill()
      c.restore()
    }
    for(const x of [52,460]){c.fillStyle='#0b16264d';c.fillRect(x,10,3,h-20)}
  })
  mesh(root,fin,solid({map:rudder,side:T.DoubleSide,roughness:.25,metalness:.22}))
  b.ball(coat,navy,0,2.059,6.016,.318,.32,.461)
  for(const k of sides){
    // Two swept tailplanes with narrow tip fences and a position lamp.
    const wing=(lo,hi,color)=>b.add(patch(20,6,(u,v)=>{
      const a=TAU*u,s=lo+(hi-lo)*v
      return [k*1.319*s,2.004+.097*s*s+.053*sin(a)*(1-.37*s),4.574+.215*s+.328*cos(a)*(1-.37*s)]
    }),coat,color,0,0,0)
    wing(0,.66,ivory);wing(.66,.715,ochre);wing(.715,.958,scarlet);wing(.958,1,navy)
    b.ball(coat,navy,k*1.319,2.101,4.78,.081,.097,.459)
    b.soft(coat,scarlet,k*1.311,2.165,4.83,.042,.23,.272,.02,.3)
    b.ball(lights,k<0?0xff180b:0x00ff97,k*1.347,2.113,4.693,.06,.064,.12)
    b.rod(chrome,steel,[k*.128,1.772,4.117],[k*.056,1.69,4.393],.022)
  }
  b.rod(chrome,steel,[0,1.872,5.207],[0,1.15,6.124],.039)
  b.line(trim,charcoal,[[0,1.184,6.115],[0,1.065,6.325],[0,1.108,6.519]],.04)
  b.line(chrome,steel,[[0,2.025,2.01],[0,2.143,3.608],[0,2.31,5.671]],.066)
  for(let j=0;j<6;j++){
    const z=2.6+j*.57
    b.cyl(coat,ivory,0,2.01+.073*(z-2),z,.091,.139,.084)
  }
  b.cyl(chrome,steel,0,3.636,6.346,.124,.084,.124)
  b.ball(lights,0xfa2d15,0,3.707,6.346,.102,.107,.102)
  b.ball(lights,0xffedcc,0,2.067,6.221,.087,.071,.12)
}
function undercarriage(b){
  for(const k of sides){
    const x=k*1.037
    b.line(coat,navy,[[x*.888,.363,-2.047],[x*.966,.214,-1.827],[x,.113,-1.517],
      [x,.103,-1.228],[x,.103,1.412],[x,.134,1.756]],.115,24)
    b.ball(trim,charcoal,x*.888,.363,-2.047,.117,.116,.116)
    b.rod(chrome,steel,[x,.124,1.661],[x,.134,1.762],.118)
    for(const z of [-.943,.95]){
      b.line(coat,ivory,[[k*.44,.688,z],[k*.798,.462,z],[x,.11,z]],.098)
      b.rod(trim,navy,[x,.124,z-.114],[x,.124,z+.114],.146)
      b.rod(chrome,steel,[x,.124,z-.071],[x,.124,z+.071],.15)
      b.rod(chrome,steel,[k*.875,.37,z],[k*1.188,.37,z],.062)
      b.rod(trim,navy,[k*.872,.389,z],[x,.108,z],.109)
      for(const s of sides)b.ball(chrome,alloy,x+k*.071,.14,z+s*.042,.016,.022,.022)
    }
    b.soft(coat,navy,k*1.137,.413,0,.236,.069,2.14,.032)
    for(let j=0;j<28;j++)b.box(trim,charcoal,k*1.161,.451,-.976+.072*j,.172,.012,.045)
    b.rod(chrome,steel,[k*1.25,.422,-1.012],[k*1.25,.422,1.012],.032)
  }
}

function engineDeck(b){
  const cowl=loft([[-.97,.026,2.391,2.351],[-.63,.597,2.589,2.222],
    [-.22,.706,2.683,2.256],[.65,.728,2.676,2.16],[1.269,.635,2.597,2.047],
    [1.65,.481,2.465,2.102],[1.919,.051,2.131,2.108]],.68)
  b.add(patch(44,36,(u,v)=>cowl(-.97+2.889*v,-TAU*u)),coat,scarlet,0,0,0)
  for(const k of sides){
    const bank=(a,z,d=.009)=>cowl(z,k*a,d)
    for(const z of [-.473,.298,1.017]){
      b.line(trim,charcoal,Array.from({length:11},(_,i)=>bank(i*.183,z,.003)),.011)
    }
    b.line(coat,ivory,Array.from({length:14},(_,i)=>bank(1.4,-.55+i*.16)),.039)
    for(const [z0,z1] of [[-.414,.221],[.375,.944]]){
      b.add(patch(9,7,(u,v)=>bank(.651+u*.57,z0+v*(z1-z0))),trim,rubber,0,0,0)
      for(let i=0;i<9;i++){
        const z=z0+(z1-z0)*(i+.5)/9
        b.rod(chrome,0x606773,bank(.648,z-.021,.018),bank(1.221,z+.026,.018),.023)
      }
    }
    // Short turbine outlets with a heat-darkened inner cone and rolled lip.
    const port=d=>[k*(.337+d*.192),2.394+d*.107,1.292+d]
    b.rod(trim,navy,port(-.091),port(.262),.483,round)
    b.rod(chrome,0x948071,port(.142),port(.699),.376,round)
    b.rod(chrome,0x51483f,port(.399),port(.683),.382,round)
    b.rod(chrome,alloy,port(.681),port(.728),.395,round)
    b.rod(trim,0x07090a,port(.726),port(.732),.343,round)
    b.rod(chrome,0x443c37,port(.732),port(.748),.14,round)
    b.rod(trim,rubber,port(.741),port(.749),.113,round)
    for(let j=0;j<7;j++){
      const z=1.602+j*.068
      b.rod(trim,navy,cabin(z,k*1.073,.008),cabin(z+.051,k*1.522,.009),.044)
    }
    // Door latches, hinges, rain rails and windshield wipers.
    for(const [z,theta] of [[-.449,1.79],[.887,1.782]]){
      const latch=(dx,d)=>cabin(z+dx,k*theta,d)
      b.rod(trim,charcoal,latch(-.079,.013),latch(.079,.013),.046)
      b.line(chrome,alloy,[latch(-.093,.017),latch(-.067,.049),latch(.068,.049),latch(.089,.017)],.029)
    }
    for(const [z,a] of [[-1.408,.951],[-1.509,2.017],[-.13,.96],[-.13,2.044]]){
      b.rod(chrome,steel,cabin(z,k*(a-.061),.019),cabin(z,k*(a+.061),.019),.033)
    }
    // A lined door jamb and bolts remain visible from the pilot's seat.
    const pillar=a=>cabin(-1.324-.249*(a-.5),k*a,-.018)
    b.line(trim,0x353845,[.6,.86,1.1,1.34,1.65,1.82].map(pillar),.038)
    for(const theta of [.773,1.113,1.474,1.718]){
      const [x,y,z]=pillar(theta)
      b.ball(chrome,steel,x-k*.016,y,z,.015,.018,.018)
    }
    b.line(chrome,steel,[-1.326,-.597,.297,.959,1.19].map(z=>cabin(z,k*.539,.008)),.028)
    const arm=(z,a)=>cabin(z,k*a,.032)
    b.ball(trim,charcoal,...arm(-2.621,1.396),.083,.077,.064)
    b.line(trim,charcoal,[arm(-2.621,1.396),arm(-2.562,1.504),arm(-2.432,1.512),arm(-2.281,1.52)],.025)
    b.line(trim,rubber,[arm(-2.507,1.072),arm(-2.398,1.332),arm(-2.226,1.596),arm(-1.947,1.772)],.022)
    b.rod(chrome,alloy,[k*.572,.861,-2.34],[k*.598,.834,-2.606],.022)
  }
  // Retractable landing lamp and inspection ring below the chin.
  b.ball(coat,navy,0,.635,-2.091,.453,.375,.524)
  b.rod(chrome,alloy,[0,.625,-2.223],[0,.58,-2.333],.256,round)
  b.rod(lights,0xffedcd,[0,.585,-2.329],[0,.58,-2.34],.203,round)
  b.cyl(coat,navy,0,2.632,.139,.61,.179,.61)
  b.cyl(chrome,steel,0,2.846,.139,.14,.555,.14)
  for(const [y,w,h,c] of [[2.751,.336,.079,steel],[2.825,.487,.066,charcoal],[2.87,.471,.029,alloy],[2.968,.174,.146,steel]]){
    b.add(round,chrome,c,0,y,.139,w,h,w)
  }
  for(const k of sides){
    b.rod(chrome,steel,[k*.238,2.621,.4],[k*.163,2.843,.217],.043)
    b.rod(chrome,alloy,[k*.254,2.62,-.023],[k*.166,2.837,.067],.037)
  }
  b.soft(coat,ivory,0,2.567,1.041,.087,.26,.155,.033,.37)
  b.rod(trim,navy,[0,2.135,1.935],[0,2.78,2.289],.021)
}

// Both rotor assemblies spin around their own local Y. The angular map
// integrates blade exposure over a short arc. One pass per disk, no copies.
function rotorAssembly(parent,small){
  const frame=group(parent),hub=new Parts(frame),blades=group(frame),b=new Parts(blades)
  const count=small?2:4, radius=small?.878:4.857, start=small?.132:.581
  if(small){
    frame.position.set(.264,2.123,5.998)
    frame.rotation.z=-PI/2
    hub.add(round,chrome,steel,0,-.104,0,.141,.289,.141)
    hub.ball(coat,ivory,0,.016,0,.183,.144,.183)
  }else{
    frame.position.set(0,3.176,.139)
    hub.add(round,chrome,steel,0,-.074,0,.335,.15,.335)
    hub.add(round,trim,charcoal,0,.002,0,.46,.056,.46)
    hub.ball(coat,scarlet,0,.046,0,.375,.136,.375)
  }
  for(let j=0;j<count;j++){
    const a=j*TAU/count
    const p=(r,y=0,z=0)=>[r*cos(a)+z*sin(a),y,z*cos(a)-r*sin(a)]
    if(!small){
      hub.rod(chrome,alloy,p(.093),p(.441),.094)
      hub.rod(trim,charcoal,p(.246),p(.375),.136)
      hub.rod(chrome,steel,p(.357),p(.602),.104)
      hub.rod(chrome,alloy,p(.186,-.298,.081),p(.343,.002,.11),.028)
      hub.rod(chrome,steel,p(.336,0,0),p(.34,0,.121),.03)
      hub.cyl(chrome,alloy,...p(.184,.041),.058,.058,.058)
    }else hub.rod(chrome,alloy,p(.05),p(.181),.064)
    // Cambered airfoils with taper, slight coning and swept tips.
    const blade=(u,v)=>{
      const r=start+(radius-start)*v,t=-TAU*u,tip=smoothstep(v,.84,1)
      const chord=(small?.072:.129)*(1-.13*v-.19*tip)
      const z=chord*cos(t)+(small?.024:.147)*tip
      const y=(small?.012:.02)*sin(t)*(1-.43*cos(t))-.08*chord*cos(t)+(small?0:.081*v*v)
      return p(r,y,z)
    }
    const intervals=small?[[0,.624,navy],[.624,.774,ivory],[.774,.906,scarlet],[.906,1,ivory]]:
      [[0,.018,steel],[.018,.87,charcoal],[.87,.894,ivory],[.894,.948,navy],[.948,.992,ochre],[.992,1,scarlet]]
    for(const [lo,hi,c] of intervals){
      b.add(patch(10,Math.max(2,Math.round((hi-lo)*15)),(u,v)=>blade(u,lo+v*(hi-lo))),coat,c,0,0,0)
    }
    b.rod(trim,charcoal,p(start-.055),p(start+.035),small?.072:.11)
  }
  hub.flush();b.flush()
  const sweep=bladeSweep(count,small)
  const film=mesh(frame,patch(120,6,(u,v)=>{
    const r=start+(radius-start)*v
    return [r*cos(TAU*u),small?0:.081*v*v,-r*sin(TAU*u)]
  }),sweep,0,0,0,false,false)
  film.renderOrder=4
  for(const child of blades.children){
    child.material.transparent=true
    child.material.side=T.FrontSide
    child.renderOrder=3
  }
  function spin(dt,speed){
    const blur=smoothstep(speed,.07,small?.68:.93)
    frame.rotation.y=(frame.rotation.y+dt*speed*(small?155:34))%TAU
    film.visible=blur>.001
    sweep.opacity=blur
    for(const part of blades.children){
      part.castShadow=blur<.48
      part.material.opacity=1-blur*(small?.802:.775)
      part.material.depthWrite=blur<.48
    }
  }
  return spin
}
const sweeps=new Map()
function bladeSweep(count,small){
  if(!sweeps.has(count))sweeps.set(count,canvas(1024,128,(c,w,h)=>{
    for(let x=0;x<w;x++){
      const u=x*count/w,arc=Math.abs(u-Math.round(u))
      const trail=Math.exp(-arc*arc*(small?16:32))
      for(let y=0;y<h;y++){
        const v=1-y/h
        c.globalAlpha=(.058+.237*trail)*(1.6-.83*v)*smoothstep(v,0,.1)
        c.fillStyle=small?(v>.65?'#ffb39a':'#252b31'):v>.946?'#ffc25e':v>.87&&v<.895?'#fff4dc':'#192533'
        c.fillRect(x,y,1,1)
      }
    }
  }))
  const m=unlit(0xffffff,1,{map:sweeps.get(count),transparent:true,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  return m
}

// One small backlit display for the instrument binnacle. Values come from
// the aircraft itself. Only refresh the texture at cockpit viewing distances.
function instruments(root){
  const map=canvas(1024,264,()=>{})
  const c=map.image.getContext('2d')
  const screen=mesh(root,quad,unlit(0xffffff,1.03,{map}),.006,1.267,-1.616,false,false)
  screen.scale.set(1.276,.329,1)
  screen.rotation.x=-.118
  let next=0
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const label=(s,x,y,size,color='#ebeacf')=>{
    c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(s,x,y)
  }
  const circle=(x,y,r,color)=>{
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
  }
  function dial(x,y,r,title,value,range){
    c.save();c.translate(x,y)
    circle(0,0,r+3,'#06080c');circle(0,0,r,'#56646b');circle(0,0,r-3,'#12181f')
    for(let i=0;i<=30;i++){
      c.save();c.rotate(-2.56+i*5.12/30)
      rect(-1,-r+7,2,i%5?5:10,i>26?'#e95133':'#ffebcd')
      if(!(i%5)){
        c.translate(0,20-r);c.rotate(2.56-i*5.12/30)
        label(''+(i/5),0,4,11)
      }
      c.restore()
    }
    label(title,0,r*.54,12)
    c.rotate(-2.56+5.12*value/range)
    rect(-2,5-r,4,r+4,'#ff9b45');circle(0,0,6,'#8ba0b0');c.restore()
  }
  return (t,speed,alt,velocity,yaw,bank,pitch)=>{
    if(t<next)return
    next=t+.095
    rect(0,0,1024,264,'#191e27')
    for(const x of [9,316,1014])for(const y of [9,255]){
      circle(x,y,4,'#879499');rect(x-3,y,6,1,'#2b2f31')
    }
    const knots=Math.round(Math.abs(velocity)*1.944)
    dial(78,69,56,'FUEL',.72,1);dial(240,69,56,'RPM',speed,1.18)
    dial(78,196,56,'OIL',speed*.68,1);dial(240,196,56,'VOLT',speed*.61,1)
    rect(340,8,254,247,'#090e15');rect(617,8,377,247,'#070d16')
    label('B A Y S I D E   /   N58BA',465,35,14,'#ffdfab')
    map.needsUpdate=true
    if(speed<.15)return
    for(const [i,tag,v] of [[0,'TRQ',speed*(.51+knots/180)],[1,'TGT',speed*.71],[2,'N1',speed*.94]]){
      const x=397+i*70
      label(tag,x,63,16,'#aebdca')
      for(let j=0;j<19;j++)rect(x-15,194-j*6,30,4,j>17?'#db5033':j/19<v?'#4defb2':'#304152')
      label(Math.round(v*100),x,224,19,'#6af1b4')
    }
    c.save();c.beginPath();c.rect(630,42,351,176);c.clip()
    c.translate(805,132);c.rotate(bank);c.translate(0,pitch*284)
    rect(-220,-280,440,280,'#1770a5');rect(-220,0,440,256,'#804832')
    rect(-210,-1,420,2,'#faf4df')
    for(let i=-6;i<=6;i++)if(i)rect(i%2?-15:-29,24*i,i%2?30:58,2,'#e0f4ef')
    c.restore()
    rect(742,132,43,4,'#ffcd37');rect(826,132,43,4,'#ffcd37')
    circle(806,132,4,'#ffcd37')
    for(const [x,tag,num] of [[674,'KTS',knots],[937,'ALT  M',Math.round(alt)]]){
      rect(x-36,51,72,156,'#071627b8');rect(x-34,112,68,38,'#051119')
      label(tag,x,78,15,'#bef9ff');label(num,x,140,24,'#75ffca')
    }
    label('HDG   '+String(T.MathUtils.euclideanModulo(Math.round(-yaw*180/PI),360)).padStart(3,'0')+'°',806,32,18)
    label('COM  122.800       NAV  113.90',806,242,15,'#95ebed')
  }
}
function interior(root,b){
  b.soft(trim,charcoal,0,.691,-.181,1.532,.091,2.96,.043)
  b.soft(trim,navy,0,1.416,1.207,1.364,1.422,.116,.055)
  for(const side of sides){
    for(const rear of [false,true]){
      const x=side*.419,z=rear?.626:-.753
      const leather=rear?0x444254:0x3c3030
      b.soft(trim,rubber,x,.838,z,.448,.27,.421,.054)
      b.soft(trim,leather,x,.954,z-.066,.542,.119,.541,.052)
      b.soft(trim,leather,x,1.332,z+.177,.569,.81,.142,.064,.092)
      for(const k of sides){
        b.soft(trim,0xa46138,x+k*.242,1.33,z+.116,.084,.717,.136,.042,.092)
        b.rod(chrome,steel,[x+.089*k,1.665,z+.22],[x+.089*k,1.844,z+.22],.023)
        b.line(trim,0x201e21,[[x+k*.134,1.639,z+.253],[x+k*.127,1.727,z+.179],
          [x+k*.151,1.659,z+.123],[x+k*.169,1.074,z+.042]],.043)
        b.soft(chrome,steel,x+k*.159,1.238,z+.065,.064,.07,.042,.009)
      }
      b.soft(trim,leather,x,1.853,z+.199,.347,.218,.171,.068)
      for(let i=0;i<5;i++)b.soft(trim,0x644334,x,1.111+.113*i,z+.065+i*.009,.361,.109,.084,.024,.091)
    }
    for(const k of sides){
      b.rod(chrome,steel,[side*.384+k*.12,.739,-1.433],[side*.384+k*.12,.825,-1.548],.031)
      b.box(trim,rubber,side*.384+k*.12,.83,-1.55,.148,.032,.068,.61)
    }
  }
  b.soft(trim,charcoal,0,1.242,-1.785,1.431,.481,.283,.074,-.118)
  b.soft(trim,rubber,0,1.486,-1.751,1.489,.054,.436,.027,-.09)
  b.soft(trim,0x242832,0,.919,-1.241,.193,.348,1.192,.042)
  for(let i=0;i<8;i++){
    b.cyl(chrome,steel,.048,1.108,-1.536+i*.094,.048,.042,.048)
    b.box(trim,i===4?scarlet:rubber,-.045,1.096,-1.536+i*.094,.074,.035,.039)
  }
  b.soft(trim,charcoal,0,2.316,-.602,.427,.116,1.282,.048)
  for(const k of sides){
    b.soft(trim,0x343743,k*.411,2.136,-1.155,.414,.033,.202,.02,-.21)
    for(let j=0;j<5;j++)b.box(trim,j===1?scarlet:steel,.068*k,2.252,-.601-.1*j,.057,.041,.025,.16)
  }
  // Recessed screw heads, a raised coaming and an extinguisher pull switch.
  for(const side of sides){
    for(const y of [1.116,1.424])b.rod(chrome,steel,[side*.678,y,-1.687],[side*.678,y,-1.604],.017)
    b.rod(trim,rubber,[side*.671,1.27,-1.683],[side*.671,1.27,-1.592],.048,round)
    b.rod(chrome,steel,[side*.671,1.27,-1.597],[side*.671,1.27,-1.586],.034,round)
  }
  for(const k of sides){
    for(let j=0;j<6;j++){
      const x=k*(.228+.05*j)
      b.soft(trim,rubber,x,1.492,-1.735,.019,.018,.192,.006,-.09)
    }
  }
  b.rod(trim,0x372e30,[-.702,1.505,-1.542],[.702,1.505,-1.542],.028)
  b.rod(coat,scarlet,[.544,1.035,-1.728],[.544,1.035,-1.612],.065)
  return instruments(root)
}

const halo=canvas(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  for(const [r,a] of [[0,1],[.12,.79],[.28,.28],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,64,64)
})
function lamp(parent,x,y,z,color,size){
  const flare=new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false,blending:T.AdditiveBlending}))
  flare.position.set(x,y,z);flare.scale.setScalar(size)
  flare.renderOrder=5;parent.add(flare)
  return flare
}

// The headset follows the existing character's head bone in bind space.
function crewHeadset(root){
  const pilot=group(root,...seat),phones=group(pilot),b=new Parts(phones)
  pilot.rotation.y=PI;pilot.scale.setScalar(pilotScale)
  pilot.visible=false
  phones.matrixAutoUpdate=false
  for(const k of sides){
    b.ball(trim,rubber,.077*k,1.581,.041,.068,.107,.093)
    b.ball(coat,0x818b74,.093*k,1.581,.041,.055,.089,.077)
    b.ball(chrome,steel,.119*k,1.581,.041,.009,.026,.026)
    b.line(trim,charcoal,[[.106*k,1.607,.041],[.088*k,1.664,.049],[.061*k,1.701,.057],[0,1.724,.06]],.025)
  }
  b.line(trim,rubber,[[-.114,1.575,.056],[-.09,1.524,.119],[-.028,1.528,.157]],.007)
  b.ball(trim,charcoal,-.018,1.528,.157,.047,.019,.022)
  b.flush()
  return pose=>{
    pilot.visible=!!pose
    if(!pose)return
    pilot.position.y=seat[1]-pose.j.Hips.from.y*pilotScale
    phones.matrix.copy(pose.j.Head.m)
  }
}

export function helicopter(scene,shared){
  const root=group(scene)
  let frame,display
  if(shared){
    frame=shared.frame.clone()
    root.add(frame)
  }else{
    frame=group(root)
    const body=new Parts(frame)
    shell(frame,cabin,-2.69,2.52,104,atlas(2048,1024,-2.69,2.52,fuselagePaint),true)
    empennage(frame,body)
    undercarriage(body)
    engineDeck(body)
    display=interior(root,body)
    body.flush()
  }
  const pulse=lamp(root,0,3.722,6.346,0xff260c,.81)
  lamp(root,-1.365,2.116,4.693,0xff2108,.39)
  lamp(root,1.365,2.116,4.693,0x29ffa4,.39)
  const controls=flightControls(),headset=shared?null:crewHeadset(root)
  const handles=[],direction=V()
  if(!shared){
    for(const [grip,x,z] of [[controls.cyclic,.419,-1.239],[controls.collective,.158,-.84]]){
      const base=V(x,.754,z)
      const stick=mesh(root,round,trim.clone())
      stick.material.color.setHex(charcoal)
      const handle=group(root),parts=new Parts(handle)
      parts.add(round,trim,rubber,0,0,0,.053,.158,.053)
      parts.soft(trim,charcoal,0,.071,0,.071,.053,.076,.019)
      parts.cyl(coat,scarlet,0,.099,0,.034,.015,.034)
      parts.flush()
      handles.push({grip,base,stick,handle})
    }
  }
  const main=rotorAssembly(root,false),tail=rotorAssembly(root,true)
  function animate(dt,t,speed){
    main(dt,speed);tail(dt,speed)
    for(const {grip,base,stick,handle} of handles){
      handle.position.copy(grip)
      stick.position.lerpVectors(base,grip,.5)
      stick.scale.set(.036,base.distanceTo(grip),.036)
      stick.quaternion.setFromUnitVectors(stick.up,direction.subVectors(grip,base).normalize())
    }
    const phase=(t+(shared?.45:0))%1.38
    pulse.material.opacity=.09+.91*Math.exp(-340*(phase-.25)**2)
  }
  return {root,frame,animate,display,controls,headset}
}
