import * as T from 'three'
import {canvas,solid,unlit,rgb,sin,cos,PI,TAU,time,rand,floor,lerp,clamp} from './core.js'

// Seamless, filtered noise. Channels store cloud-scale fractal noise, aggregate and flecks.
function makeNoise(N=512){
  const data=new Uint8Array(4*N*N), sum=new Float32Array(N*N)
  let gain=.56
  for(let s=8;s<=N;s*=2){
    const grid=Float32Array.from({length:s*s},()=>rand(-1,1))
    for(let i=0;i<sum.length;i++){
      let x=i%N*s/N,y=floor(i/N)*s/N, u=floor(x),v=floor(y),b=(u+1)%s,r=(v+1)%s
      x-=u;y-=v;x=x*x*(3-2*x);y=y*y*(3-2*y)
      sum[i]+=gain*lerp(lerp(grid[u+v*s],grid[b+v*s],x),lerp(grid[u+r*s],grid[b+r*s],x),y)
    }
    gain*=.57
  }
  for(let i=0;i<sum.length;i++){
    const f=rand()
    data[i*4]=clamp(127+sum[i]*130,0,255);data[i*4+1]=f*255
    data[i*4+2]=f>.91?235:rand(20,180);data[i*4+3]=255
  }
  const map=new T.DataTexture(data,N,N);map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  return map
}
export const noise=makeNoise()
const common=`
varying vec3 wPos;
varying vec3 wNormal;
varying vec2 tex;
uniform sampler2D grainMap;
uniform float clock;
`
const calc=`
  vec3 axes = abs(normalize(wNormal));
  vec2 p=axes.y>.64?wPos.xz:vec2(axes.x>axes.z?wPos.z:wPos.x,wPos.y);
  vec3 fleck=texture2D(grainMap,p*.23).rgb;
  vec3 n=texture2D(grainMap,p*.052).rgb;
`
const materialText={
  stucco:`
    float runoff=texture2D(grainMap,p*vec2(.55,.046)).r;
    diffuseColor.rgb*=.84+.16*n.r+.13*(fleck.g-.4)+.07*fleck.r-.13*smoothstep(.55,.9,runoff);
    diffuseColor.rgb*=mix(.7,1.,smoothstep(.12,.85,wPos.y));
  `,
  street:`
    vec3 grain=texture2D(grainMap,p*.55).rgb;
    float wheel=abs(abs(p.x)-2.37);
    float rut=1.-smoothstep(.04,.45,abs(wheel-.76));
    float v=texture2D(grainMap,p*vec2(.29,.021)).r;
    diffuseColor.rgb*= .58+.48*n.r+.32*fleck.r+.22*(v-.5)-rut*.13;
    diffuseColor.rgb*=.63+.49*fleck.g+.49*(grain.g-.5)+.27*grain.b;
    diffuseColor.rgb*=1.-.39*smoothstep(5.72,6.17,abs(p.x));
    diffuseColor.rgb*=1.-.38*smoothstep(.68,.87,n.r)*smoothstep(.35,.67,fleck.r);
  `,
  paint:`
    float scuff=n.r*.64+fleck.r*.36+.3*(fleck.g-.5);
    if(scuff<.295) discard;
    diffuseColor.rgb*=.2+scuff*1.05;
  `,
  paving:`
    vec2 uv=p/1.57+vec2(.06,0.);
    vec2 join=abs(fract(uv+.5+fleck.r*.002)-.5)/max(fwidth(uv),vec2(.001));
    float tile=fract(sin(dot(floor(uv),vec2(55.,216.)))*3151.);
    diffuseColor.rgb*=(.73+.2*tile+.23*n.r+.28*(fleck.g-.5)+.09*fleck.r);
    diffuseColor.rgb*=mix(.44,1.,smoothstep(.03,1.1,min(join.x,join.y)));
    diffuseColor.rgb*=1.-.23*smoothstep(.64,.78,n.r);
  `,
  limestone:`
    vec2 st=vec2(p.x*2.+floor(p.y*5.5)*.5,p.y*5.5)+.1*fleck.r;
    vec2 f=abs(fract(st)-.5);
    float stone=fract(sin(dot(floor(st),vec2(12.72,7.11)))*3151.);
    diffuseColor.rgb*=.56+.33*stone+.45*fleck.r+.5*(fleck.b-.35);
    diffuseColor.rgb*=1.-.29*smoothstep(.4,.5,max(f.x,f.y))-.32*step(.78,fleck.g);
  `,
  grass:`
    vec2 blade=p*vec2(.122,.21);
    float tuft=texture2D(grainMap,blade+.049*fleck.xz).g;
    diffuseColor.rgb*=.23+.81*fleck.r+.58*n.r+.67*(fleck.g-.5)+.73*(n.g-.5)+.84*(tuft-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.28,.094),.68*smoothstep(.56,.82,n.r));
  `,
  wood:`
    float stripes=texture2D(grainMap,p.yx*vec2(2.5,.09)).r;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.36,.31),smoothstep(.49,.89,n.r));
    diffuseColor.rgb*=.48+.8*stripes+.18*fleck.g;
  `,
  patina:`
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.098,.052),smoothstep(.61,.795,fleck.r+.13*(fleck.g-.5)));
    diffuseColor.rgb*=.72+.37*n.r+.22*fleck.g;
  `,
  trunk:`
    float ring=fract(wPos.y*7.3+fleck.r*.42+.071*sin(tex.x*18.84956+wPos.y));
    float groove=1.-smoothstep(.01,.18,abs(ring-.3));
    float fiber=texture2D(grainMap,vec2(tex.x*4.,wPos.y*.28)).r;
    diffuseColor.rgb*=(.62+.74*(fiber-.4)+.67*fleck.g-.36*groove+.12*ring)*(.53+.76*n.r);
    diffuseColor.rgb*=mix(.46,1.,smoothstep(0.,.8,wPos.y));
  `,
  glass:`
    vec3 v=normalize(cameraPosition-wPos);
    vec3 cN=normalize(wNormal);
    float slant=dot(v,cross(cN,vec3(0.,1.,0.)))/max(.16,abs(dot(cN,v)));
    vec2 q=tex+vec2(slant*.071,-v.y*.119);
    float id=fract(sin(dot(floor(vec2(p.x*.281,p.y*.33)),vec2(18.19,72.5)))*15471.);
    float falloff=.55+.45*smoothstep(.03,.31,min(q.x,1.-q.x));
    float fold=.5+.5*cos(79.*q.x+sin(27.*q.x)+.91*q.y);
    float curtains=smoothstep(.146,.235,abs(q.x-.5)+id*.189);
    float blinds=step(.59,id)*step(1.-.51*id,q.y)*(.52+.48*sin(q.y*115.));
    vec3 amber=vec3(.61,.287,.104),grey=vec3(.112,.131,.142);
    vec3 lamp=mix(grey,amber,smoothstep(.75,.86,id));
    float gleam=exp(-19.*length(q-vec2(.27+id*.36,.529)));
    float frame=smoothstep(.025,.041,min(tex.x,1.-tex.x))*smoothstep(.011,.041,min(tex.y,1.-tex.y));
    diffuseColor.rgb*=.61+.25*fold*curtains;
    totalEmissiveRadiance+=lamp*(.18+curtains*(.25+.41*fold)+.31*blinds+gleam*1.3)*falloff*frame;
    totalEmissiveRadiance+=vec3(.06,.087,.108)*smoothstep(.05,.57,v.y)*frame;
  `
}
export function surface(name,props={}){
  const m=solid({roughness:.88,...props})
  m.customProgramCacheKey=()=>name
  m.onBeforeCompile=s=>{
    s.uniforms.grainMap={value:noise};s.uniforms.clock=time
    s.vertexShader=common+s.vertexShader.replace('#include <project_vertex>',`
      vec4 pt=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        pt=instanceMatrix*pt;
      #endif
      wPos=(modelMatrix*pt).xyz;
      wNormal=vec3(vec4(transformedNormal,0.)*viewMatrix);
      tex=uv;
      #include <project_vertex>`)
    s.fragmentShader=common+s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+calc+materialText[name])
    if(['street','trunk','paving','limestone','grass'].includes(name)){
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(normal+vec3(fleck.g-.5,n.g-.5,fleck.b-.4)*${name==='street'?'.19':'.32'});
      `)
    }
  }
  return m
}
export const wall=surface('stucco'),road=surface('street',{roughness:.77}),paint=surface('paint'),
  paving=surface('paving'),stone=surface('limestone'),grass=surface('grass'),wood=surface('wood'),
  metal=surface('patina',{metalness:.36,roughness:.49}),bark=surface('trunk'),
  windows=surface('glass',{metalness:.56,roughness:.125}),matte=solid({roughness:.78}),
  polished=solid({metalness:.8,roughness:.21})
for(const m of [road,paint,paving,grass])m.userData.noCast=true
export const light=unlit(0xffffff,3.3)
