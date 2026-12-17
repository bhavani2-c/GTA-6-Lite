import {canvas,solid,TAU} from './core.js'

// The back of the shop and the furnishings near the glass are drawn separately.
// Their different apparent depths are resolved per pixel as the viewer moves.
let seed=581
const dice=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(dice()*a.length)]
const cols=6,size=640
const fixtures=['#83969c','#b15d46','#d8ae73','#30726b','#eeb85f','#f8edd2','#bc694c','#654c57','#374847']
function scenes(near){
  return canvas(size*cols,size,(c,w,h)=>{
    const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
    const oval=(color,x,y,a,b,rot=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU);c.fill()
    }
    const glow=(x,y,r,col)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
      rect(g,x-r,y-r,r*2,r*2)
    }
    const plant=(x,y,s)=>{
      c.save();c.translate(x,y);c.scale(s,s)
      for(let i=0;i<24;i++){
        c.save();c.rotate((dice()-.5)*2.4)
        const a=47+70*dice()
        rect('#304427',-1,-a,3,a)
        oval(pick(['#365127','#78854b','#425f3e','#688952','#293d30']),0,-a,8+6*dice(),a*.45)
        c.restore()
      }
      rect('#b87649',-29,0,58,69);rect('#eeb87c',-33,-5,66,12);rect('#582d2a99',-29,7,12,62)
      c.restore()
    }
    function lamp(x,y,r){
      rect('#39241f',x-1.5,0,3,y)
      glow(x,y,4*r,'#ffb05892')
      oval('#fff4cb',x,y+3,r*.65,r*.67)
      oval('#482f27',x,y-12,r,.47*r)
      rect('#e7a55d',x-r,y-10,2*r,4)
      glow(x,y,2*r,'#ffbc4575')
    }
    for(let i=0;i<cols;i++){
      c.save();c.translate(size*i,0);c.beginPath();c.rect(0,0,size,size);c.clip()
      if(!near){
        const grad=c.createLinearGradient(0,0,0,h)
        grad.addColorStop(0,'#352127')
        grad.addColorStop(.18,['#e7b683','#ab7455','#bd8b6a','#758e8c','#b4a894','#bb6850'][i])
        grad.addColorStop(.76,'#75442c');grad.addColorStop(1,'#351f24')
        rect(grad,0,0,size,h)
        for(let k=0;k<3;k++)glow(90+k*222,110,213,'#ffce8177')
        if(i%2===0||i===1){
          rect('#352127',12,116,616,366)
          for(let x=24;x<630;x+=151){
            for(let y=124;y<420;y+=86){
              rect('#97673f',x,y,141,79);rect('#ffdda9',x,y,142,4)
              glow(x+70,y,108,'#ffd37ab1')
              for(let a=x+9;a<x+132;a+=i===0?14:24){
                const r=12+dice()*11,b=21+dice()*34
                if(i===0||i===4){
                  rect(pick(['#ac6928','#4f3329','#735b33','#513327','#3f5b4b']),a,y+79-b,r*.68,b)
                  rect('#573725',a+r*.24,y+62-b,r*.21,18)
                  rect(pick(fixtures),a+1,y+83-b*.83,r*.54,b*.39)
                }else{
                  for(let z=0;z<1+dice()*5;z++)rect(pick(fixtures),a,y+70-8*z,r+6,7)
                }
              }
              rect('#5f341d',x,y+79,143,7)
            }
          }
        }else{
          for(let j=0;j<3;j++){
            const x=j*207+31
            rect('#422b27',x,148,167,229);rect('#e7c687',x+4,152,159,221)
            rect('#f7c693',x+10,158,147,209)
            oval(i===3?'#e47152':'#e59457',x+84,227,49,49)
            for(let q=0;q<8;q++)rect(pick(['#367270','#725969','#559e94']),x+10,265+q*13,147,12)
            for(let q=0;q<12;q++)oval('#304749',x+42+35*Math.cos(q),233+35*Math.sin(q),51,6,q)
            rect('#304749',x+36,228,8,131)
          }
          plant(74,469,1.37)
        }
        rect('#352426',0,497,size,143)
        for(let j=0;j<14;j++)rect('#a96543',j*48,474,45,52)
        rect('#4f271c',0,448,size,28);rect('#eca76d',0,445,size,6)
        for(let j=0;j<3;j++)lamp(82+220*j,128+42*(j%2),19)
      }else{
        for(let j=0;j<2;j++)lamp(143+323*j,127+dice()*87,22+12*dice())
        if(i===1||i===4){
          rect('#332724',99,277,440,7)
          for(let a=110;a<525;a+=47){
            const y=302+10*dice(),col=pick(fixtures)
            rect('#493229',a+26,279,3,y-279);rect(col,a,y,49,147+dice()*36)
            rect('#291f214f',a+10,y+29,9,132);rect('#ffefe339',a+21,y+29,5,131)
            oval(col,a+5,y+36,14,43,.19)
          }
          rect('#251c1c',71,525,485,76)
        }else{
          let y=426
          for(let j=0;j<2;j++){
            const x=143+j*315
            rect('#3e2823',x-8,y,16,188);oval('#492722',x,y,129,13)
            oval('#a26941',x,y-6,130,12);oval('#e2d7c5',x-32,y-12,31,4);rect('#fff4d2',x-32,y-37,19,25)
            for(let d of [-1,1]){
              const a=x+103*d
              rect('#412823',a-39,489,85,12);rect('#281a19',a+27*d,375,8,232)
              rect('#372323',a-29*d,491,7,111)
              rect('#654336',a+20*d,376,20,67)
              for(let q=0;q<4;q++)rect('#dfb377',a+20*d,380+q*16,20,8)
            }
          }
        }
        plant(i%3===1?574:65,543,.65+dice()*.38)
      }
      c.restore()
    }
  })
}
const rear=scenes(false),front=scenes(true)
const vary='varying vec3 shopRay; varying vec2 panel; varying float variant;\n'
export const boutique=solid({metalness:.37,roughness:.112,envMapIntensity:2.74})
boutique.onBeforeCompile=s=>{
  s.uniforms.shopBack={value:rear};s.uniforms.shopFront={value:front}
  s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',`
    mat4 world=modelMatrix*instanceMatrix;
    vec3 look=(world*vec4(position,1.)).xyz-cameraPosition;
    shopRay=vec3(dot(look,normalize(world[0].xyz)),dot(look,normalize(world[1].xyz)),dot(-look,normalize(world[2].xyz)));
    variant=mod(floor(world[3].x*.77)+floor(mod(world[3].z,624.)*.68),6.);
    panel=uv;
    #include <project_vertex>`)
  s.fragmentShader=vary+'uniform sampler2D shopBack,shopFront;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 ray=clamp(shopRay.xy/max(.1,shopRay.z),vec2(-6.),vec2(6.));
    vec2 p=panel+ray*.655;
    vec2 q=panel+ray*.192;
    vec2 uvRear=vec2((mod(floor(p.x)+variant,6.)+clamp(fract(p.x),.004,.996))/6.,clamp(p.y,.009,.996));
    vec2 uvFront=vec2((mod(floor(q.x)+variant,6.)+clamp(fract(q.x),.004,.996))/6.,clamp(q.y,.009,.996));
    vec3 room=texture2D(shopBack,uvRear).rgb;
    vec4 shelf=texture2D(shopFront,uvFront);
    shelf.a*=smoothstep(.0,.026,q.y)*(1.-smoothstep(.96,1.,q.y));
    room=mix(room*vec3(.93,.86,.77),shelf.rgb,shelf.a);
    float floorLine=max(0.,-p.y);
    room+=vec3(.093,.047,.025)*min(1.,floorLine*4.);
    float angle=1.-smoothstep(.5,4.5,abs(ray.x));
    room*=.5+.5*angle;
    float edge=abs(panel.x-.5);
    room*=1.-.441*smoothstep(.418,.513,edge);
    room=mix(room,vec3(.16,.22,.21),smoothstep(.77,1.,panel.y)*.26);
    diffuseColor.rgb=room*.23+vec3(.008,.016,.019);
    totalEmissiveRadiance+=room*vec3(1.,.93,.85)*(.449+1.35*smoothstep(.71,.966,room.r));
  `)
}
