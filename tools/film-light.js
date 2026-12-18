// Additional camera lighting for the reel, installed only by capture.cjs.
function filmLight(){
  const sky={value:0}
  const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
  const rim=scene.children.find(o=>o.isDirectionalLight&&!o.castShadow)
  const fill=scene.children.find(o=>o.isHemisphereLight)
  const lights=Array.from({length:5},()=>{
    const light=new T.PointLight(0xffeee3,0,17,2)
    scene.add(light)
    return light
  })
  // Carry the land out under the distant skyline in the high aerial shots.
  const peninsula=new T.Mesh(new T.PlaneGeometry(295,1400),
    new T.MeshBasicMaterial({color:0xb59779}))
  peninsula.rotation.x=-PI/2
  peninsula.position.set(-114,-.53,0)
  scene.add(peninsula)
  const twilight=[]
  const seen=new Set()
  scene.traverse(obj=>{
    const m=obj.material
    if(!m||seen.has(m))return
    seen.add(m)
    if(m.isShaderMaterial&&m.fragmentShader.includes('vec3 sky(')){
      m.uniforms.dusk=sky
      m.fragmentShader='uniform float dusk;\n'+m.fragmentShader.replace('return base;',`
        vec3 violet=mix(vec3(.45,.128,.209),vec3(.047,.053,.212),smoothstep(0.,.19,up));
        violet=mix(violet,vec3(.003,.013,.066),smoothstep(.1,.57,up));
        violet+=vec3(.48,.091,.07)*exp(-ds*3.6)+min(base,vec3(2.))*.052;
        return mix(base,violet,dusk);`)
      m.needsUpdate=true
    }else if(m.isShaderMaterial&&m.uniforms.wakes){
      m.uniforms.dusk=sky
      m.fragmentShader='uniform float dusk;\n'+m.fragmentShader.replace('gl_FragColor=vec4(mix(water',`
        water*=mix(vec3(1.),vec3(.23,.14,.37),dusk);
        gl_FragColor=vec4(mix(water`)
      m.needsUpdate=true
    }else if(m.isMeshBasicMaterial&&!m.fog&&!m.map){
      twilight.push([m,m.color.clone()])
    }else if(m.isMeshStandardMaterial&&m.customProgramCacheKey()==='street'){
      const prepare=m.onBeforeCompile
      m.onBeforeCompile=(s,r)=>{
        prepare(s,r)
        s.uniforms.dusk=sky
        s.fragmentShader='uniform float dusk;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          float ripple=texture2D(grainMap,wPos.xz*vec2(.39,.13)).g;
          roughnessFactor=mix(roughnessFactor,.22+.22*ripple,dusk);
        `)
      }
      m.customProgramCacheKey=()=>'dusk-street'
      m.needsUpdate=true
    }
  })
  // Diffusion around the practical headlights, with depth testing on the bulbs.
  const falloff=document.createElement('canvas')
  falloff.width=falloff.height=128
  const c=falloff.getContext('2d'),grad=c.createRadialGradient(64,64,0,64,64,64)
  for(const [p,v] of [[0,1],[.1,.44],[.25,.15],[.6,.027],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+v+')')
  c.fillStyle=grad;c.fillRect(0,0,128,128)
  const tex=new T.CanvasTexture(falloff)
  const bulbs=[]
  for(const side of [1,-1]){
    for(const vehicle of [coupe,convertible]){
      const bulb=new T.Sprite(new T.SpriteMaterial({color:0xffd395,map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
      vehicle.root.add(bulb)
      bulb.position.set(side*.756,.78,-2.61)
      bulb.scale.set(1.82,1.41,1)
      bulbs.push(bulb)
    }
  }
  const set=(i,color,x,y,z,cd,max=17)=>{
    const l=lights[i];l.color.setHex(color);l.position.set(x,y,z);l.intensity=sky.value*cd;l.distance=max
  }
  const col=(a,b)=>new T.Color(a).lerp(new T.Color(b),sky.value)
  return function light(shot,u){
    peninsula.visible=['launch','pilot','flying','horizon'].includes(shot)
    const d=sky.value=shot==='colony'?.83:['coupe','marquee','tail','jump','foot','chase','siren'].includes(shot)?1:0
    scene.fog.color.copy(col(0xffbf95,0x584478))
    scene.fog.density=d?.008:.0058
    scene.environmentIntensity=.88-.715*d
    sun.intensity=4.32-3.76*d;sun.color.copy(col(0xffc286,0xff8b96))
    rim.intensity=.51+.19*d;rim.color.copy(col(0xffbb92,0x617aff))
    fill.intensity=.62-.22*d;fill.color.copy(col(0xc5d7ff,0x6c95ff));fill.groundColor.copy(col(0xffb391,0x7b3556))
    for(const [m,base] of twilight)m.color.copy(base).multiply(col(0xffffff,0x5a5798))
    for(const bulb of bulbs)bulb.material.opacity=.14+.69*d
    lights.forEach(l=>{l.intensity=0})
    if(!d)return
    const z=driving?cp.z:walker.pos.z
    const cinema=shot==='marquee'
    const carSign=cos(car.root.rotation.y)
    set(0,0xffdf96,cp.x,.9,z-4.1*carSign,driving?22:0,9)
    set(1,0xff137d,cinema?-145:-8.7,5.25,cinema?-136:shot==='colony'?-12.52:z-2,114)
    set(2,0x28cfff,cinema?-144:shot==='colony'?-9:5.4,4.88,cinema?-146:shot==='colony'?-18:z+3,88)
    set(3,0xffba72,cinema?-146:shot==='colony'?-7:10.5,3.67,cinema?-128:z-4,75)
    set(4,0xff4168,cinema?-152:shot==='colony'?-8.1:1.6,3.15,cinema?-135:z+7,54)
    if(shot==='chase'||shot==='siren'){
      const q=fleet.units.find(k=>k.alert&&Math.abs(wrap(k.z-z))<33&&Math.abs(k.x-cp.x)<8)
      if(q){
        const right=sin(time.value*15.2)<0
        set(3,right?0x2256ff:0xff0726,q.x+(right?.6:-.6),1.96,q.z-1.6,68)
        set(4,right?0x1646ff:0xff0422,q.x,1.12,q.z-3.4,37)
      }
    }
  }
}

// Gulls bank into the breeze off the pier and above the water at sunset.
function seaBirds(){
  const flock=new T.Group()
  scene.add(flock)
  const white=new T.MeshStandardMaterial({color:0xf1dfcd,side:T.DoubleSide})
  const wing=new T.MeshStandardMaterial({color:0xaba5a2,side:T.DoubleSide})
  const black=new T.MeshStandardMaterial({color:0x252236,side:T.DoubleSide})
  function part(parent,geo,m,x,y,z){
    const p=new T.Mesh(geo,m);p.position.set(x,y,z);parent.add(p);return p
  }
  const body=new T.SphereGeometry(1,10,8)
  function panel(r,k){
    const g=new T.BufferGeometry(),pos=[]
    const sections=[[.01,0,-.087,.12],[.235,.058,-.14,.09],[.359,.038,-.111,.086],[.474,.008,-.027,.081],[.58,-.04,.085,.094]]
    for(const index of [k,k+1]){
      const [x,y,z,w]=sections[index]
      pos.push(r*x,y,z,r*x,y,w)
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex([0,1,2,2,1,3]);g.computeVertexNormals()
    return g
  }
  const gulls=Array.from({length:7},(_,i)=>{
    const bird=new T.Group();flock.add(bird)
    part(bird,body,white,0,0,0).scale.set(.066,.06,.21)
    part(bird,body,white,0,.036,-.173).scale.set(.052,.049,.071)
    const wings=[1,-1].map(r=>{
      const a=new T.Group();bird.add(a)
      for(let n=0;n<4;n++)part(a,panel(r,n),n===3?black:wing,0,0,0)
      return a
    })
    bird.scale.setScalar(.84+.12*sin(7*i))
    return {bird,wings}
  })
  return (shot,u)=>{
    flock.visible=['regatta','sunlit','horizon'].includes(shot)
    if(!flock.visible)return
    const t=time.value
    for(const [i,{bird,wings}] of gulls.entries()){
      const h=sin(i*8.44),k=cos(i*4.3)
      if(shot==='regatta')bird.position.set(-250-18*u+i*1.72,5.08+1.4*h+.47*sin(t+i),-65-4.35*k-i*1.94-6*u)
      if(shot==='sunlit')bird.position.set(58-9.1*u+i*1.31,3.18+1.34*h+.45*sin(t+i),-33-i*2.84+6.1*k-5.22*u)
      if(shot==='horizon')bird.position.set(33-16*u+i*2.42,24+i*.88+2.1*h,-94+i*4.11+4.41*k-5.56*u)
      bird.rotation.set(.055*sin(t+i),1.23,.2*sin(t*1.5+i),'YXZ')
      const beat=.125+.49*Math.pow(Math.max(0,sin(t*2+i)),2)*sin(t*20+i)
      wings[0].rotation.z=beat;wings[1].rotation.z=-beat
    }
  }
}
