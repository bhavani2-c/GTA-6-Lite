import * as T from 'three'
import {rand,pick,PI,sin,cos,TAU,pow,abs,lerp,clamp,quad,canvas,solid,patch,shadow,time,blocker} from './core.js'
import {bark,matte} from './surfaces.js'

// Each feather is drawn as a tapered pair of blades, including ribs, splits and dry tips.
const feather=canvas(512,1024,(c,w,h)=>{
  const mid=w*.5
  c.lineCap='round'
  for(let side of [-1,1]){
    for(let i=0;i<76;i++){
      const t=(i+rand(0,.85))/76,y=h*(.98-t*.933)
      const a=side*mid*rand(.81,1)*pow(sin(PI*(t*.94+.012)),.6)*(1.-t*.23)
      let reach=(.045+.12*t)*h*rand(.67,1.35)*(1-t*.74)
      let wid=rand(6,13.5)*(1-.5*t),hue=rand(66,91),shade=rand(61,81)
      let bend=rand(.35,1.35)
      c.beginPath();c.moveTo(mid-side*2,y+wid*.53)
      c.bezierCurveTo(mid+a*.42,y+wid*.4-reach*.23,mid+a*.84,y-reach*.76,mid+a,y-reach)
      c.bezierCurveTo(mid+a*.7,y-reach*bend-wid*.1,mid+a*.47,y-reach*.4-wid,mid,y-wid*.65)
      const g=c.createLinearGradient(mid,y,mid+a,y)
      g.addColorStop(0,'hsl('+hue+',12%,'+(shade-24)+'%)')
      g.addColorStop(.48,'hsl('+hue+',14%,'+shade+'%)')
      g.addColorStop(1,'hsl('+(hue-20)+',42%,'+(shade+12)+'%)')
      c.fillStyle=g;c.fill()
      c.beginPath();c.moveTo(mid,y);c.quadraticCurveTo(mid+a*.6,y-reach*.36,mid+a,y-reach)
      c.strokeStyle='rgba(255,246,170,.58)';c.lineWidth=rand(.55,2.3);c.stroke()
    }
  }
  c.fillStyle='#dfca7b';c.beginPath();c.moveTo(mid-7,h);c.lineTo(mid,38);c.lineTo(mid+8,h);c.fill()
})
const twig=canvas(256,256,(c,w,h)=>{
  for(let i=0;i<49;i++){
    const a=rand(0,TAU),r=rand(0,105),x=128+cos(a)*r,y=128+sin(a)*r
    c.save();c.translate(x,y);c.rotate(a+rand(-1.1,1.1))
    c.fillStyle='hsl(74,15%,'+rand(51,99)+'%)'
    c.beginPath();c.ellipse(0,0,rand(12,26),rand(5,14),0,0,TAU);c.fill();c.restore()
  }
})
const tuft=canvas(256,192,c=>{
  for(let i=0;i<76;i++){
    let x=rand(43,213),dx=rand(-47,47),y=rand(0,135)
    c.fillStyle='hsl(65,19%,'+rand(40,98)+'%)'
    c.beginPath();c.moveTo(x,192);c.quadraticCurveTo(x+dx*.18,y+35,x+dx,y)
    c.quadraticCurveTo(x+dx*.3,y+43,x+rand(2,7),192);c.fill()
  }
})
function plant(map,motion){
  const settings={map,alphaTest:.4,side:T.DoubleSide}
  const m=solid({...settings,roughness:.72})
  m.alphaToCoverage=true
  const depth=new T.MeshDepthMaterial({...settings,depthPacking:T.RGBADepthPacking})
  m.userData.depth=depth
  for(let mat of [m,depth]){
    mat.customProgramCacheKey=()=> 'breeze'+motion
    mat.onBeforeCompile=s=>{
      s.uniforms.breeze=time
      s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 org=instanceMatrix[3].xyz;
        float phase=dot(org,vec3(.38,.58,.93));
        float wind=sin(breeze*1.7+phase)+.45*sin(breeze*3.42+phase*6.+uv.y*5.);
        transformed.y+=wind*uv.y*uv.y*${motion};
        transformed.x+=cos(breeze*1.38+phase+uv.y*4.)*uv.y*${motion};
      `)
      if(mat===m)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        float glint=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),3.);
        outgoingLight+=diffuseColor.rgb*vec3(1.24,.91,.42)*(.19+glint*.92);
        #include <opaque_fragment>
      `)
    }
  }
  return m
}
const leaf=plant(feather,'.029'),small=plant(twig,'.024'),sedge=plant(tuft,'.064')
small.userData.noCast=sedge.userData.noCast=true
const stems=[0,1,2].map(i=>patch(12,22,(a,t)=>{
  let r=(.63-.25*t+.36*pow(1.-t,15)+.16*pow(t,9))*(1+.045*sin(t*27))
  return [sin(a*TAU)*r+t*t*(i-1)*2.12,t,cos(a*TAU)*r+.07*sin(t*8)]
}))
// Fronds curve first up then down. Creased sections catch amber backlight.
const plumes=[-.48,-.12,.21,.59,1.05].map((lift,i)=>patch(6,14,(u,t)=>{
  const k=u*2-1,s=sin(t*PI)
  return [k*.5+.103*t*t*sin(i*3.)+.04*s*k,
    t*lift+(i==4?.18:.32)*sin(PI*t*.97)-.14*pow(t,3)-.185*abs(k)*(.4+.6*s)+.08*k*t*sin(5.*t+i),
    t*(1.-i*.065)+.088*abs(k)*s]
}))
const colors=['#54682b','#647335','#61722a','#74833a','#3d6231','#7c842f']
const husk=new T.DodecahedronGeometry(.5)
export function palm(b,x,z,H,ground=.14,royal=false){
  const a=rand(0,TAU),i=royal?1:pick([0,0,1,2,2]),w=royal?.52:rand(.33,.48)
  const y=ground+H,dx=w*(i-1)*2.12,X=x+dx*cos(a)+.069*w*sin(a),Z=z-dx*sin(a)+.069*w*cos(a)
  blocker(b,x,z,.66*w)
  b.add(stems[i],bark,royal?0xc1ae92:pick([0x896852,0x866855,0x796559]),x,ground-.07,z,w,H,w,0,a)
  shadow(b,x,ground,z,w*4,w*3.7)
  for(let j=0;j<10;j++){
    const q=j*2.4
    b.add(husk,matte,pick([0x6b4b28,0x483524,0x83672f,0x657235]),X+cos(q)*.2,y-rand(.08,.53),Z+sin(q)*.2,.29,.39,.29,rand(-1,1),q)
  }
  const scale=clamp(H/10,.73,1.17)*rand(.91,1.14)
  for(let j=0;j<22;j++){
    const ring=j<6?0:j<12?1:j<17?2:j<20?3:4
    const az=a+j*2.4+rand(-.21,.21)
    const len=rand(3.93,5.56)*scale*(ring==4?.69:1)
    const color=ring===0&&j%3===1?pick([0x907232,0x71612d]):pick(colors)
    b.add(plumes[ring],leaf,color,X,y-.24+.022*j,Z,rand(1.62,2.48)*scale,len*.87,len,rand(-.21,.21),az,rand(-.34,.34))
  }
}
export function shrub(b,x,z,r,y=.15,flowers=false){
  blocker(b,x,z,r*.77,y+r)
  b.ball(matte,0x263719,x,y+.439*r,z,1.24*r,.936*r,1.21*r)
  shadow(b,x,.14,z,r*2.96,r*2.1)
  for(let j=0;j<(flowers?41:22);j++){
    let az=j*2.4,t=rand(.02,1.48),d=.76*r*cos(t)
    const a=j*2.399+.18,radius=(.643+.135*cos(3.11*j))*r
    if(j<22){
      const outer=radius+.043*r
      b.add(quad,small,j%2?0x3e5620:0x53651f,x+outer*sin(a),y+.305*r,z+outer*cos(a),r*.78,r*.69,1,-.18,a,.51*cos(a*2.17))
      b.add(quad,small,j%3?0x617d2a:0x314619,x+radius*sin(a+.7),y+.636*r,z+radius*cos(a+.7),r*.87,r*.81,1,-.58,a+.7,sin(a*1.71))
    }
    let tint=flowers&&j%3!==0?pick([0xfb2074,0xc1084b,0xff6295,0xba164b]):pick([0x55781c,0x698420,0x304a1d,0x35532d])
    let w=rand(.39,.92)*r
    b.add(quad,small,tint,x+d*sin(az),y+r*(.31+sin(t)*.88),z+d*cos(az),w,w,1,-t*.85,az,rand(-1,1))
  }
}
export function duneGrass(b,x,z,w,y){
  for(let j=0;j<2;j++)b.add(quad,sedge,pick([0xada343,0xd5b45f,0xb0a953,0x739443]),x,y+w*.26,z,w,w*.55,1,0,j*PI*.5+rand(-.4,.4))
}
