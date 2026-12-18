import * as T from 'three'
import {V,rgb,mesh,time,sin,cos,PI,quad,clamp,damp} from './core.js'
import {noise} from './surfaces.js'
import {swimmer,ripples,waveCode,sprayCode,seaLevel,waveHeight} from './ocean.js'
import {swimLimit,wrap} from './layout.js'

export const solar=V(.428,.097,-1).normalize()
const atmos=`
  uniform sampler2D grainMap;
  uniform vec3 sun;
  uniform float clock;
  float clouds(vec2 p){
    vec2 q=p+vec2(clock*.00042,0.);
    float a=texture2D(grainMap,q).r;
    q=mat2(1.89,2.36,-2.36,1.89)*q;
    float b=texture2D(grainMap,q+vec2(.3,.2)).r;
    return a*.71+b*.22+texture2D(grainMap,q*3.6).r*.07;
  }
  vec3 sky(vec3 D){
    float up=max(.0,D.y), ds=length(D-sun);
    vec3 zenith=vec3(.049,.184,.47);
    vec3 amber=vec3(1.53,.65,.295);
    vec3 base=mix(vec3(1.,.57,.37),vec3(.387,.335,.55),smoothstep(.0,.41,up));
    base=mix(base,zenith,smoothstep(.13,.69,up));
    base+=vec3(.55,.254,.078)*exp(-ds*2.9);
    base+=vec3(.88,.41,.105)*exp(-ds*6.);
    float haze=exp(-15.*up);
    base=mix(base,vec3(1.42,.771,.374),.58*haze);
    vec2 st=D.xz/(up+.095);
    vec2 cirrus=st*vec2(.043,.19)+.351;
    base+=smoothstep(.49,.77,clouds(cirrus))*.31*vec3(1.,.75,.61)*smoothstep(.13,.5,up);
    float cloudCover=0.;
    // Low, sunlit broken bank along the horizon.
    vec2 p=vec2(D.x-D.z*.34,up*2.44)*.55;
    float cover=clouds(p+vec2(.367,.226))+.064*clouds(2.1*p);
    float rim=clouds(p+vec2(.369,.217));
    float h=smoothstep(.08,.22,up)*(1.-smoothstep(.29,.48,up));
    vec3 cloudBase=mix(vec3(.65,.33,.279),vec3(2.28,1.03,.416),smoothstep(-.057,.17,cover-rim));
    base=mix(base,cloudBase,smoothstep(.517,.716,cover)*h*.67);
    for(int i=0;i<2;i++){
      vec2 uv=st*(i==0?.109:.056)+vec2(.768,.28)+float(i)*.33;
      float v=clouds(uv);
      float thickness=smoothstep(.486,.654,v);
      float opacity=thickness*smoothstep(.024,.145,up)*(i==0?.82:.94);
      opacity*=smoothstep(.018,.23,ds);
      float occluder=clouds(uv+sun.xz*.014);
      float edge=clamp((v-occluder)*3.6+.52-.55*thickness,0.,1.);
      vec3 cloud=mix(vec3(.39,.275,.37),vec3(.93,.52,.318),exp(-ds*2.));
      cloud+=mix(vec3(.92,.48,.25),vec3(2.8,1.47,.47),exp(-ds*2.5))*edge;
      cloud+=vec3(.31,.13,.06)*(1.-thickness);
      base=mix(base,cloud,opacity);
      cloudCover+=opacity;
    }
    base+=vec3(1.99,.91,.14)*exp(-ds*14.);
    base+=vec3(4.8,2.65,1.28)*exp(-ds*45.);
    base+=vec3(13.,10.,6.)*(1.-smoothstep(.018,.021,ds));
    return base;
  }
`
function backgrounds(scene){
  const uniforms={clock:time,sun:{value:solar},grainMap:{value:noise}}
  const dome=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}
    `,
    fragmentShader:atmos+`
      varying vec3 direction;
      void main(){gl_FragColor=vec4(sky(normalize(direction)),1.);}
    `})
  const sphere=mesh(scene,new T.SphereGeometry(60,32,18),dome,0,0,0,false,false)
  sphere.frustumCulled=false;sphere.renderOrder=10
  const ocean=new T.ShaderMaterial({uniforms:{...uniforms,swimmer,wakes:ripples},transparent:true,depthWrite:true,
    vertexShader:waveCode+`
    varying vec3 pos;
    uniform float clock;
    void main(){
      pos=(modelMatrix*vec4(position,1.)).xyz;
      if(pos.x>0.)pos.y+=waveLift(pos.xz,clock);
      else pos.y+=.038*sin(pos.x*1.68+pos.z*.43+clock*1.45)+.023*sin(pos.x*2.89-clock*1.12+sin(pos.z*1.2));
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:sprayCode+`
    varying vec3 pos;
    uniform float clock;
    uniform vec3 sun;
    uniform sampler2D grainMap;
    vec2 swell(vec2 p){return texture2D(grainMap,p).rr+vec2(0.,texture2D(grainMap,p+.52).r-.5)-.5;}
    void main(){
      vec3 dir=normalize(pos-cameraPosition);
      float d=length(pos-cameraPosition);
      vec2 uv=pos.xz;
      vec2 flow=vec2(.018*clock,.003*clock);
      // Warp the offshore swells at two scales so there is no visible
      // rectangular texture grid when looking down from the helicopter.
      float offshore=smoothstep(12.,83.,d);
      mat2 turn=mat2(.823,.568,-.568,.823);
      vec2 tide=swell(turn*uv*.0067+.2*flow)+.57*swell(uv*.0174-.38*flow);
      vec2 seaUV=uv+2.36*tide*offshore;
      vec2 w=swell(seaUV*vec2(.21,.084)+flow)*.61
           +swell(turn*seaUV*vec2(.071,.031)-flow)*.57
           +swell(.4*(seaUV*turn)+2.7*flow)*.39;
      w=mix(w,.53*w+.32*tide,offshore);
      vec2 streak=vec2(uv.x+sin(uv.y*.93+clock*.56)*.24,uv.y);
      float ripples=sin(streak.x*10.7+1.48*clock+sin(uv.y*2.+clock*.61))*.53+sin(streak.x*5.3+uv.y*.44-1.52*clock)*.47;
      w+=vec2(ripples,.41*sin(uv.y*3.4+streak.x*7.65+clock))*.154*(1.-smoothstep(23.,113.,d));
      vec2 wind=swell(uv*1.07-flow*3.)+.44*swell(uv*2.7+flow*4.);
      float nearWave=1.-smoothstep(3.,14.,d);
      w+=wind*(.122*nearWave);
      vec3 n=normalize(vec3(w.x*.41,1.,w.y*.38));
      vec3 r=reflect(dir,n);
      float fres=pow(1.-max(.0,dot(n,-dir)),4.);
      float b=dot(r,sun);
      vec3 water=mix(vec3(.005,.515,.493),vec3(.012,.244,.356),smoothstep(19.,84.,d));
      water+=vec3(.13,.33,.35)*(w.x+w.y)*(1.-offshore*.58);
      water+=vec3(.01,.098,.063)*offshore*tide.y;
      water=mix(water,vec3(.35,.71,.86),.45*fres);
      float sparkle=pow(max(0.,b),885.);
      float flakes=smoothstep(.31,.56,w.x+.2*w.y)*(.36+.62*fres);
      water+=vec3(.91,.93,.86)*flakes;
      float path=exp(-pow(abs(dir.x-sun.x)*14.,2.));
      water+=vec3(4.3,2.35,.9)*path*pow(max(0.,b),238.)*smoothstep(.09,.32,abs(w.y)+w.x);
      float crest=sin(seaUV.x*2.51+clock*1.2+1.12*sin(seaUV.y*.41)+.4*ripples);
      water+=vec3(.13,.21,.23)*smoothstep(.83,1.,crest)*(1.-smoothstep(27.,68.,d));
      water+=vec3(1.,.57,.21)*(16.*sparkle+pow(max(b,0.),110.)*.85);
      if(pos.x>0.){
        float u=pos.x-32.1-.37*sin(pos.z*.302)-.19*sin(pos.z*.821);
        float depth=max(.0,pos.y+.25+.158*u);
        float surge=sin(1.08*pos.x+clock*1.36+.61*sin(.33*pos.z)+.23*cos(.89*pos.z-clock*.41));
        vec2 spume=swell(uv*vec2(.112,.087)+w*.141-flow*.51);
        float lace=texture2D(grainMap,uv*.39+flow+spume*.052).g;
        float shallows=1.-smoothstep(.04,1.22,depth);
        water=mix(water,mix(vec3(.43,.52,.39),vec3(.07,.61,.54),smoothstep(.0,.66,depth)),shallows*(1.-.69*fres)*.88);
        water+=vec3(.72,.50,.26)*pow(max(b,0.),36.)*fres;
        float rim=1.-smoothstep(.016,.212,depth+.109*spume.x+.11*w.y);
        float curl=smoothstep(.77,1.,surge+spume.y*.39)*smoothstep(.12,.42,depth)*(1.-smoothstep(1.,2.21,depth));
        float suds=clamp(rim+curl+.27*shallows+spume.x*.21,0.,1.);
        water=mix(water,vec3(1.4,1.22,.98)*(.76+lace*.42),smoothstep(.76,1.14,suds+lace*.66)*.91);
      }
      if(pos.x<0.){
        float glint=smoothstep(.16,.52,w.y+.24*ripples);
        water=mix(water*.56,vec3(.006,.124,.174),.51);
        water+=vec3(.61,.333,.173)*fres*(.74+1.38*glint);
        water+=vec3(.56,.33,.17)*smoothstep(.27,.36,wind.x)*glint;
        water*=.62+.38*smoothstep(.05,3.,-245.-pos.x);
      }
      float alpha=1.;
      float swimmerRange=length(uv-swimmer.xy);
      if(swimmer.z>.0&&swimmerRange<8.){
        float contact=1.-smoothstep(.41,1.77,swimmerRange);
        float wake=wash(uv,clock,w.y+.68*ripples+wind.x*.59);
        float froth=texture2D(grainMap,uv*vec2(.91,.87)-flow*5.+w*.044).g;
        float foam=smoothstep(.15,.98,wake*(.41+.54*wind.x+.61*w.x+froth+.18*ripples));
        water*=1.-.16*contact;
        water+=vec3(.08,.22,.22)*wake*(.32+wind.y);
        water=mix(water,vec3(1.18,1.37,1.39),foam*(.41+.53*froth));
        // Grazing rays should reflect the sky rather than show the distant
        // edge of the seabed through the wave.
        float transmission=smoothstep(.055,.38,-dir.y);
        alpha=mix(1.,.525+.185*fres+.062*foam,contact*transmission);
      }
      gl_FragColor=vec4(mix(water,vec3(1.21,.84,.57),smoothstep(135.,770.,d)*.65),alpha);
    }`})
  // A regular grid under the swimmer keeps the contact point stable. Stretch
  // the outer cells towards the horizon, where parallax is much smaller.
  const grid=new T.PlaneGeometry(1700,2600,392,284)
  const positions=grid.attributes.position
  for(let i=0;i<positions.count;i++){
    const u=i%393,v=Math.floor(i/393)-142
    const x=u<=350?.33*u:115.5+13*(u-350)/42+1571.5*((u-350)/42)**3
    positions.setXY(i,-850+x,-.4*v-1243.2*(v/142)**9)
  }
  // Absorption at depth hides the sky underneath translucent surface cells.
  const bed=mesh(scene,new T.PlaneGeometry(580,2600),new T.MeshBasicMaterial({color:0x079894,fog:false}),299,-4.6,0,false,false)
  bed.rotation.x=-PI/2
  const sea=mesh(scene,grid,ocean,870,seaLevel,0,false,false)
  sea.rotation.x=-PI/2
  sea.renderOrder=-3
  const bay=mesh(scene,new T.PlaneGeometry(1700,2600,135,120),ocean,-1094,-.633,0,false,false)
  bay.rotation.x=-PI/2;bay.renderOrder=-3
  return [sea,bay,bed]
}

export function lightScene(renderer,scene,soft){
  scene.fog=new T.FogExp2(0xffbf95,.00638)
  const sea=backgrounds(scene)
  const floatBody=new T.CylinderGeometry(.136,.22,.34,14)
  const floatBand=new T.CylinderGeometry(.17,.209,.129,14)
  const safety=new T.MeshStandardMaterial({color:0xff5425,roughness:.36})
  const band=new T.MeshStandardMaterial({color:0xfff4d5,roughness:.47})
  const markers=Array.from({length:24},()=>{
    const o=mesh(scene,floatBody,safety,swimLimit+1,0,0,false,false)
    mesh(o,floatBand,band,0,-.034,0,false,false)
    return o
  })
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const fill=new T.HemisphereLight(0xc5d7ff,0xffb391,1.18);scene.add(fill)
  const rim=new T.DirectionalLight(0xffbb92,.51)
  rim.position.set(-1,.44,.66);scene.add(rim)
  const sun=new T.DirectionalLight(0xffc286,4.32)
  sun.castShadow=true;scene.add(sun,sun.target)
  sun.shadow.mapSize.setScalar(soft?1536:3072)
  Object.assign(sun.shadow.camera,{left:-35,right:35,top:24,bottom:-24,near:.2,far:165})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.radius=1.65;sun.shadow.bias=-.00023;sun.shadow.normalBias=.022
  const direction=V(.61,.36,-1).normalize()
  let last=-99
  function update(x,z,t,force=false){
    if(t-last>(soft?.11:.035)||force){
      sun.target.position.set(Math.round(x*2)*.5,4,Math.round((z-9)*2)*.5)
      sun.position.copy(sun.target.position).addScaledVector(direction,84)
      renderer.shadowMap.needsUpdate=true;last=t
    }
    for(const water of sea)water.position.z=Math.round(z/2)*2
    markers.forEach((o,i)=>{
      o.visible=x>45
      if(!o.visible)return
      const Z=z+wrap(i*26-z)
      o.position.set(swimLimit+1,waveHeight(swimLimit+1,Z,t)+.105,Z)
      o.rotation.set(.21*sin(i+t*1.21),0,.13*cos(i+t*1.55))
    })
  }
  // Integrate the lit boulevard, including light bounced off its actual walls and paving,
  // into a radiance probe. PMREM's roughest mip supplies diffuse sky and ground irradiance.
  function bake(){
    update(0,0,0,true)
    const probe=new T.WebGLCubeRenderTarget(soft?128:256,{type:T.HalfFloatType})
    const camera=new T.CubeCamera(.15,245,probe)
    camera.position.set(1.2,1.9,-6);camera.update(renderer,scene)
    const pmrem=new T.PMREMGenerator(renderer)
    scene.environment=pmrem.fromCubemap(probe.texture).texture
    scene.environmentIntensity=.88
    fill.intensity=.62
    pmrem.dispose();probe.dispose()
  }
  return {update,bake}
}

// Linear half-float color through bloom, sun shafts and lens effects. Compress highlights last.
export function film(renderer,soft){
  const hdr=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:soft?0:4,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  hdr.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  let source=V(),forward=V()
  const uniforms={frame:{value:hdr.texture},depthMap:{value:hdr.depthTexture},frustum:{value:new T.Vector4()},clock:time,sunUV:{value:source},exposure:{value:1.0}}
  const m=new T.ShaderMaterial({uniforms,defines:soft?{}:{LOCAL_BOUNCE:1},depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D frame, depthMap;
    uniform vec4 frustum;
    vec3 viewPoint(vec2 uv){
      float d=textureLod(depthMap,uv,0.).r;
      float z=frustum.z/(1.-d*frustum.w);
      return z*vec3((uv*2.-1.)*frustum.xy,-1.);
    }
    // Estimate the visible part of the incident hemisphere from a spiral of
    // depth samples. Occluded directions receive the nearby surface radiance.
    vec3 indirect(vec2 uv,vec3 color,float angle){
      // Sample full depth texels. Lens distortion can send adjacent screen
      // pixels to the same texel, making dFdx/dFdy draw dotted bands on water.
      vec2 pixel=1./vec2(textureSize(depthMap,0));
      vec2 tc=(floor(uv/pixel)+.5)*pixel;
      vec3 p=viewPoint(tc);
      if(p.z< -49.)return color;
      vec3 dx=viewPoint(tc+vec2(pixel.x,0.))-p;
      vec3 dy=viewPoint(tc+vec2(0.,pixel.y))-p;
      // At silhouettes use the neighbour on the same surface.
      vec3 dl=p-viewPoint(tc-vec2(pixel.x,0.));
      vec3 db=p-viewPoint(tc-vec2(0.,pixel.y));
      vec3 n=normalize(cross(abs(dx.z)<abs(dl.z)?dx:dl,abs(dy.z)<abs(db.z)?dy:db));
      if(n.z< -.05)return color;
      float occlusion=0.;
      vec3 bounce=vec3(0.);
      float radius=clamp(-p.z*.118,.069,1.56);
      vec2 reach=radius/(-p.z*2.)/frustum.xy;
      vec2 a=vec2(cos(angle),sin(angle));
      mat2 golden=mat2(-.737369,.67549,-.67549,-.737369);
      for(int i=0;i<12;i++){
        float t=(float(i)+1.)/12.;
        vec2 q=tc+reach*a*(t*t*.93+.07);
        a=golden*a;
        vec3 delta=viewPoint(q)-p;
        float dist=length(delta);
        float arc=max(0.,dot(n,delta)/max(.0001,dist)-.098);
        float weight=arc*(1.-smoothstep(0.,radius*1.54,dist));
        occlusion+=weight;
        bounce+=min(vec3(1.72),textureLod(frame,q,1.5).rgb)*weight;
      }
      float amount=1.-smoothstep(23.,49.,-p.z);
      return color*(1.-min(.48,occlusion*.142)*amount)
          +.033*amount*bounce*sqrt(max(color,vec3(.001)));
    }
    uniform vec3 sunUV;
    uniform float clock,exposure;
    float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    vec3 curve(vec3 c){
      c=max(vec3(0.),c-.006);
      float peak=max(c.r,max(c.g,c.b));
      float k=.71;
      float q=max(.0,peak-k);
      float compressed=k+q/(1.+q/(1.-k));
      if(peak>k)c*=compressed/peak;
      return mix(c,vec3(compressed),.8*q/(q+2.7));
    }
    void main(){
      vec2 p=v-.5;
      float r=dot(p,p);
      vec2 uv=.5+p*(.989+.022*r);
      vec2 fringe=p*r*.0028;
      vec3 c=texture2D(frame,uv).rgb;
      c.r=texture2D(frame,uv+fringe).r;
      c.b=texture2D(frame,uv-fringe).b;
      #ifdef LOCAL_BOUNCE
        c=indirect(uv,c,hash(floor(gl_FragCoord.xy))*6.283185);
      #endif
      vec3 glow=vec3(0.);
      for(int i=1;i<=6;i++){
        vec3 s=textureLod(frame,uv,float(i)).rgb;
        glow+=max(vec3(0.),s-.84)*.029;
      }
      float grain=hash(gl_FragCoord.xy+fract(clock)*31.);
      vec2 ray=sunUV.xy-uv;
      float light=0.;
      if(sunUV.z>0. && dot(ray,ray)<.32){
        for(int i=0;i<12;i++){
          vec3 col=textureLod(frame,uv+ray*(float(i)+grain)/15.,2.).rgb;
          light+=smoothstep(1.4,3.8,col.r)*.012;
        }
        light*=max(0.,1.-length(ray)*2.);
      }
      float avg=dot(textureLod(frame,vec2(.5),11.).rgb,vec3(.27,.58,.15));
      c+=glow+vec3(1.,.56,.24)*light;
      c*=exposure*clamp(pow(.47/max(avg,.05),.17),.88,1.15);
      c*=1.061-.55*r;
      c=curve(c);
      c=pow(c,vec3(.4545));
      c=mix(vec3(dot(c,vec3(.26,.62,.12))),c,1.095);
      c=c*vec3(1.018,1.,.995)+vec3(.014,.012,.035)*(1.-smoothstep(vec3(.02),vec3(.38),c));
      c+=.016*(grain-.5);
      gl_FragColor=vec4(c,1.);
    }`})
  mesh(screen,quad,m,0,0,0,false,false).frustumCulled=false
  return {
    resize(w,h){hdr.setSize(w,h);renderer.setSize(w,h,false)},
    draw(scene,camera,dt){
      camera.updateMatrixWorld()
      uniforms.frustum.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5],camera.near,1-camera.near/camera.far)
      source.copy(camera.position).addScaledVector(solar,100).project(camera)
      source.x=.5+.5*source.x;source.y=.5+.5*source.y;source.z=camera.getWorldDirection(forward).dot(solar)
      uniforms.exposure.value=damp(uniforms.exposure.value,1.08-.14*Math.max(0,source.z),2,dt)
      renderer.setRenderTarget(hdr);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(screen,ortho)
    }
  }
}
