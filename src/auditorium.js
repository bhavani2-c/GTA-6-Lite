import * as T from 'three'
import {PI,quad,time,shadow} from './core.js'
import {wall,matte,metal,light} from './surfaces.js'
import {building} from './layout.js'

// A short, continuously shifting seascape, projected onto the auditorium screen.
const projection=new T.ShaderMaterial({
  uniforms:{clock:time},
  vertexShader:`
    varying vec2 st;
    void main(){
      st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform float clock;
    varying vec2 st;
    float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005838))));}
    void main(){
      float t=floor(clock*24.)/24.;
      vec2 p=st-vec2(.5,.39);
      p.x*=2.22;
      float x=p.x-.22*sin(t*.227);
      float y=p.y-.242-.053*sin(t*.35);
      float r=length(vec2(x,y));
      vec3 sky=mix(vec3(1.27,.283,.131),vec3(.066,.022,.281),smoothstep(.0,.55,p.y));
      sky+=vec3(1.25,.414,.153)*exp(-r*6.);
      sky+=vec3(2.61,1.85,.53)*(1.-smoothstep(.132,.137,r));
      vec2 star=st*vec2(155.,72.);
      sky+=step(.98,grain(floor(star)))*(1.-smoothstep(.0,.14,length(fract(star)-.5)))*smoothstep(.254,.47,p.y);
      for(int i=1;i<=3;i++){
        float a=float(i);
        float horizon=.024*a+.033*sin(p.x*a*7.+a+t*.15)+.012*sin(39.*p.x+t*.2*a)+.12*p.x*p.x;
        sky=mix(sky,vec3(.058,.017,.097)*a,1.-smoothstep(horizon-.006,horizon,p.y));
      }
      if(p.y<0.){
        float d=1./(.05-p.y);
        float crest=sin(d*7.+1.5*sin(d*1.91+5.*p.x-t)+2.*sin(p.x*16.+t)+t*2.2);
        vec3 sea=mix(vec3(.048,.009,.091),vec3(.095,.269,.395),.5+crest*.5);
        float path=exp(-abs(x+.032*sin(t*1.33+d*34.))*8.);
        sky=sea+path*vec3(2.,.69,.233)*(.38+smoothstep(-.15,.61,crest));
      }
      sky*=smoothstep(.0,.097,st.y)*(1.-.36*dot(st-.5,st-.5));
      gl_FragColor=vec4(sky*(.955+.082*grain(gl_FragCoord.xy+t)),1.);
    }`
})
export function auditorium(b,x,z,sign){
  const claret=0x501327,velvet=0x9e1932,frame=0x271820,gold=0xd19767
  const solid=(c,tx,tz,w,d,h)=>{
    b.box(wall,c,x+tx,.14+h/2,z+tz,w,h,d)
    building(x+tx,b.parent.userData.offset+z+tz,w,d,h+.14)
  }
  b.box(wall,0xffc9b1,x,10.572,z,24,2.742,26)
  b.box(matte,frame,x,9.17,z,23.7,.16,25.76)
  b.box(matte,0x58172a,x,.134,z,24,.046,26)
  solid(claret,11.57,0,.86,26,9.3)
  solid(0xffc9b1,-11.729,0,.544,7.16,9.3)
  b.box(wall,0xffc9b1,x-11.72,6.489,z,.553,6.059,25.82)
  for(let s of [-1,1]){
    solid(0xffc9b1,0,s*12.575,24,.85,9.27)
    solid(0xffc9b1,-11.721,s*9.863,.597,6.27,9.27)
    for(let k of [-1,1]){
      const dz=z+s*5.155+k*1.46
      b.box(metal,gold,x-12.081,1.892,dz,.239,3.48,.139)
      b.box(light,0xffb672,x-12.194,2.583,dz,.108,1.123,.086)
    }
    b.box(light,0xffbc72,x-12.12,3.505,z+s*5.154,.094,.066,3.038)
    sign(b,'NOW SHOWING',x-12.219,3.196,z+s*5.154,2.71,.497,-PI/2,'#761d27','#ffe398',true)
    sign(b,'EXIT',x-11.337,3.687,z+s*5.154,1.482,.438,PI/2,'#195137','#fffbef',true)
    for(let k=0;k<32;k++){
      b.cyl(matte,k%2?claret:velvet,x+10.641,4.49,z+s*(8.1+k*.126),.233,8.6,.213)
      b.cyl(matte,k%2?claret:0x471c2c,x-11.1+.71*k,4.61,z+s*12.047,.836,8.98,.512)
    }
    for(let k=-2;k<=2;k++){
      b.box(metal,gold,x+k*4.42,3.928,z+s*11.623,.44,2.281,.224)
      b.box(light,0xffb165,x+k*4.42,3.928,z+s*11.452,.257,1.883,.148)
      b.box(metal,frame,x+k*4.42,8.838,z,2.3,.293,23.51)
      b.box(light,0xf69657,x+k*4.42,8.67,z,.033,.082,23.51)
    }
    for(let a of [-1,1])b.box(metal,gold,x-.512,.169,z+s*5.195+a*1.037,22.497,.021,.058)
  }
  b.box(matte,frame,x+10.81,4.754,z,.49,7.397,16.532)
  b.add(quad,projection,0xffffff,x+10.53,4.748,z,15.763,6.97,1,0,-PI/2)
  solid(frame,10.57,0,1.76,23.56,.69)
  for(let k=0;k<9;k++){
    const xx=x-7.05+k*1.529
    for(let [p,n] of [[0,10],[-8.209,5],[8.209,5]]){
      building(xx,b.parent.userData.offset+z+p,.715,n*.764,1.48)
      shadow(b,xx,.166,z+p,1.961,n*1.131)
      for(let j=0;j<n;j++){
        const zz=z+p+(j-(n-1)/2)*.764
        b.box(matte,frame,xx,.366,zz,.591,.435,.583)
        b.box(matte,velvet,xx,.616,zz,.646,.151,.669)
        b.box(matte,velvet,xx-.273,.967,zz,.181,.821,.683,0,0,.111)
        b.ball(matte,velvet,xx-.317,1.369,zz,.181,.221,.685)
        b.box(matte,frame,xx-.361,.946,zz,.054,.628,.611,0,0,.111)
        b.box(matte,frame,xx,.873,zz+.349,.658,.108,.092)
        if(!j||j===n-1)b.box(light,0xff781e,xx,.373,zz+(j?.351:-.351),.198,.045,.048)
      }
    }
  }
}
