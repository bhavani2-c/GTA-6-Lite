import * as T from 'three'
import {PI,TAU,cos,sin,mesh,solid,canvas,quad,patch,shadow,blocker,wrap} from './core.js'
import {wood,matte,metal,noise,windows} from './surfaces.js'
import {awnings,beachHeight,seat,ledge,building} from './layout.js'
const sand=solid({roughness:.93})
sand.onBeforeCompile=s=>{
  s.uniforms.granules={value:noise}
  s.vertexShader='varying vec3 bank;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbank=position;')
  s.fragmentShader='uniform sampler2D granules; varying vec3 bank;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float wet=1.-smoothstep(-.61,-.265,bank.y);
    vec3 gr=texture2D(granules,bank.xz*.37).rgb;
    float comb=cos(bank.x*43.+4.*gr.r+sin(bank.z*4.1));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.51,.55),wet)*(1.+(gr.g-.5)*.26+comb*.035);
  `).replace('#include <opaque_fragment>',`
    // The sand shelf fades into the deep bed beneath the translucent surf.
    outgoingLight=mix(outgoingLight,vec3(.0021,.314,.296),smoothstep(36.,41.6,bank.x));
    #include <opaque_fragment>
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.93,.24,wet);')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(gr.g-.5,comb,gr.b-.5)*.086);')
}
const canvasCloth=solid({side:T.DoubleSide}),canopy=patch(5,5,(u,v)=>{
  const a=u*PI/5,r=v*(1.31+.076*sin(u*PI))
  return [sin(a)*r,-v*.26-v*v*.156-.107*sin(u*PI)*v,cos(a)*r]
})
export const groups=[[-12,26,0],[-25,28,1],[-41,25.86,2],[10,25.5,3],[24,28.5,0],[-68,27,3],
  [-105,25.6,1],[-142,26,2],[-229,26,0],[-255,27,1],[91,27,3],[148,26,0],[186,28,1],[254,26,2]]
const aqua=0x129999,white=0xfff1cd,coral=0xe35333,blue=0x21649b
function parasol(b,x,z,n){
  const tint=[coral,aqua,0xf4af32,blue][n]
  blocker(b,x,z,.067,2.1)
  // Clip the follow camera before the fabric without blocking walkers.
  awnings.push({x,z:z+b.parent.userData.offset,w:1.36,d:1.36,top:2.18})
  b.cyl(wood,0xcc9c71,x,.86,z,.052,2.28,.052)
  b.ball(metal,white,x,2.055,z,.116,.153,.116)
  for(let j=0;j<10;j++){
    const a=j*PI/5
    b.add(canopy,canvasCloth,j%2?tint:white,x,2,z,1,1,1,0,a)
    b.rod(wood,white,[x,1.98,z],[x+1.31*sin(a),1.568,z+1.31*cos(a)],.027)
  }
  shadow(b,x,-.25,z,3.5,3.5)
  for(let k of [-1,1]){
    const X=x+.953,Z=z+1.016*k
    b.box(matte,k>0?tint:white,X,-.236,Z,2.19,.026,.91)
    for(let j of [-.92,-.84,.84,.92])b.box(matte,k>0?white:tint,X+j,-.22,Z,.044,.01,.91)
    for(let j=0;j<17;j++)b.box(matte,white,X+1.13,-.229,Z-.41+j*.05,.098,.015,.019)
  }
  // Canvas bag, cooler with a moulded lid, sandals and a cold drink.
  b.box(matte,tint,x-.317,-.059,z+.32,.46,.39,.315)
  b.box(matte,white,x-.317,.129,z+.32,.479,.06,.344)
  b.box(metal,0x31414a,x-.317,.082,z+.5,.17,.041,.022)
  b.cyl(matte,coral,x-.255,.244,z+.34,.088,.169,.088)
  b.cyl(matte,white,x-.255,.336,z+.34,.098,.017,.098)
  for(let i=0;i<2;i++)b.ball(matte,0x364451,x+1.67+i*.099,-.225,z-.29+i*.22,.293,.062,.129,0,i*.48)
}
const marker=solid({map:canvas(768,208,(c,w,h)=>{
  c.fillStyle='#FFF2D7';c.fillRect(0,0,w,h)
  c.textAlign='center';c.fillStyle='#bf4231';c.font='900 118px Arial';c.fillText('BEACH   08',w/2,121)
  c.fillStyle='#175470';c.font='bold 48px Arial';c.fillText('O C E A N    R E S C U E',w/2,181)
})})
function lookout(b,z){
  const x=26.64
  for(let s of [-1,1])for(let k of [-1,1]){
    b.box(wood,0x98694d,x+1.48*s,.459,z+1.42*k,.21,1.51,.21)
    b.rod(wood,0xb58158,[x+1.49*s,-.23,z+1.42*k],[x+1.49*s,1.16,z-1.42*k],.127)
  }
  for(let j=-13;j<=13;j++)b.box(wood,0xd6ad77,x+j*.17,1.17,z,.166,.15,4.51)
  ledge(x,b.parent.userData.offset+z,4.58,4.51,1.25)
  for(let j=0;j<9;j++){
    const Z=z+4.78-.299*j,Y=-.09+j*.164
    b.box(wood,0xf4bc77,x+1.13,Y-.061,Z,1.49,.122,.306)
    ledge(x+1.13,b.parent.userData.offset+Z,1.49,.306,Y)
  }
  for(let k of [-1,1]){
    b.rod(wood,white,[x+1.13+k*.74,.78,z+4.92],[x+1.13+k*.74,2.09,z+2.18],.074)
    for(let j=0;j<3;j++)b.cyl(wood,white,x+1.13+k*.74,1.32-j*.49,z+2.35+j*.94,.075,1.36,.075)
  }
  b.box(matte,0xffba46,x-.752,2.39,z,2.43,2.31,3.36)
  building(x-.752,b.parent.userData.offset+z,2.43,3.36,3.91)
  for(let s of [-1,1]){
    for(let j=-1;j<=1;j++){
      b.box(windows,0x296579,x-.752+j*.737,2.786,z+s*1.688,.663,.984,.041)
      b.box(windows,0x247587,x-.752+s*1.218,2.786,z+j*1.054,.048,.984,.982)
    }
    b.box(matte,coral,x-.75,2.193,z+s*1.696,2.61,.139,.12)
    b.add(quad,marker,0xffffff,x-.75,1.73,z+s*1.712,2.28,.615,1,0,s<0?PI:0)
  }
  b.box(matte,aqua,x-.721,3.52,z,3.47,.235,4.37,0,0,-.067)
  b.box(matte,white,x-.721,3.686,z,3.56,.126,4.45,0,0,-.067)
  b.cyl(metal,white,x-.97,4.62,z,.058,2.17,.058)
  b.box(matte,coral,x-.49,5.28,z,.984,.569,.026)
  for(let j=-2;j<=2;j++)b.cyl(wood,white,x+2.22,1.7,z+j*1.085,.076,.96,.076)
  for(let j=0;j<3;j++)b.box(wood,white,x+2.22,1.59+.28*j,z,.105,.063,4.52)
  b.add(quad,marker,0xffffff,x+2.28,1.836,z,2.92,.79,1,0,PI/2)
  shadow(b,x,-.246,z,6.86,6.58)
}
export function shoreline(b,i){
  const offset=b.parent.userData.offset
  const geo=patch(208,18,(u,v)=>{
    const x=20.215+v*22,z=-42+104*u
    return [x,beachHeight(x,z+offset),z]
  })
  mesh(b.parent,geo,sand,0,0,0,false,true).material.color.setHex(0xeed29f)
  for(const [z,x,n] of groups){
    const local=wrap(z-offset)
    if(local>=-42&&local<62)parasol(b,x,local,n)
  }
  if(i===0||i===2)lookout(b,39)
  if(i===0){
    // A low timber deck beside the rental hut, reached with a single climb.
    for(let i=0;i<12;i++)b.box(wood,0xc3936c,25.5+i*.205,.568,35.29,.198,.147,1.72)
    ledge(26.64,offset+35.29,2.46,1.72,.642)
    for(let i of [25.61,27.69])for(let z of [34.64,35.94])b.box(wood,0x916642,i,.158,z,.15,.86,.15)
  }
  for(let i=0;i<84;i++){
    const x=29.5+sin(i*79)*2.34,z=i*1.226-41
    b.ball(matte,i%2?0xc89969:white,x,-.24,z,.071,.026,.04,0,i)
  }
}
