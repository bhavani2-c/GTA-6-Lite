import * as T from 'three'
import {PI,TAU,V,abs,sin,cos,rand,solid,clamp,quad,shade,rgb,canvas} from './core.js'
import {wristwatch,aviators,print} from './details.js'
import {wisps} from './wisps.js'
import {Pose} from './rig.js'
import {seat,pilotScale} from './flight-controls.js'
import {swimmer} from './ocean.js'

// Textures and zipped mesh data live in the distributable HTML. No remote
// fetches, so switching views and starting conversation never block on I/O.
async function unpack(base64){
  const a=Uint8Array.from(atob(base64),v=>v.charCodeAt(0))
  const stream=new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data=await new Response(stream).arrayBuffer(),view=new DataView(data)
  const length=view.getUint32(0,true)
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,length)))
  let at=4+length
  const parts=info.parts.map(([name,n,num,map])=>{
    let g=new T.BufferGeometry()
    const positions=new Float32Array(n*3),normals=new Float32Array(n*3)
    const occlusion=new Uint8Array(n)
    const uv=new Float32Array(n*2),joints=new Uint8Array(n*4),weights=new Uint8Array(n*4)
    for(let i=0;i<n;i++,at+=22){
      for(let j=0;j<3;j++){
        positions[3*i+j]=view.getInt16(at+2*j,true)/14000
        normals[3*i+j]=view.getInt8(at+6+j)/126
      }
      occlusion[i]=view.getUint8(at+9)||255
      uv[2*i]=view.getInt16(at+10,true)/14000;uv[2*i+1]=view.getInt16(at+12,true)/14000
      for(let j=0;j<4;j++){
        joints[4*i+j]=view.getUint8(at+14+j);weights[4*i+j]=view.getUint8(at+18+j)
      }
    }
    const idx=new Uint16Array(data.slice(at,at+num*2));at+=num*2
    // The high-poly eye has a separate clear cornea unwrapped to the
    // transparent corner of its atlas. Keep only the iris/sclera surface.
    const visible=[]
    if(name==='eyes')for(let j=0;j<idx.length;j+=3){
      const k=idx[j]*2
      if(uv[k]>.845&&uv[k+1]<.16)continue
      visible.push(idx[j],idx[j+1],idx[j+2])
    }
    g.setIndex(new T.BufferAttribute(name==='eyes'?new Uint16Array(visible):idx,1))
    g.setAttribute('position',new T.BufferAttribute(positions,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setAttribute('occlusion',new T.BufferAttribute(occlusion,1,true))
    g.setAttribute('bones',new T.BufferAttribute(joints,4))
    g.setAttribute('weights',new T.BufferAttribute(weights,4,true))
    g.computeBoundingBox()
    return {name,g,map}
  })
  return {parts,joints:info.joints,bottom:info.bottom}
}

const vertexRig=`
  attribute float occlusion;
  varying float vAO;
  attribute vec4 bones;
  attribute vec4 weights;
  uniform highp sampler2D palette;
  uniform float eyeLevel;
  varying vec3 vGarment;
  varying float floral;
  varying float vCull;
  varying vec3 rigPosition;
  varying float dampness;
  mat4 joint(float id){
    int x=4*int(id);
    int y=gl_InstanceID;
    return mat4(texelFetch(palette,ivec2(x,y),0),texelFetch(palette,ivec2(x+1,y),0),
                texelFetch(palette,ivec2(x+2,y),0),texelFetch(palette,ivec2(x+3,y),0));
  }
  mat4 weighted(){
    mat4 M=weights.x*joint(bones.x);
    if(weights.y>.0)M+=weights.y*joint(bones.y);
    if(weights.z>.0)M+=weights.z*joint(bones.z);
    if(weights.w>.0)M+=weights.w*joint(bones.w);
    return M;
  }
`
const vertexMove=`
  vec3 pt=position;
  vec4 state=texelFetch(palette,ivec2(textureSize(palette,0).x-1,gl_InstanceID),0);
  dampness=texelFetch(palette,ivec2(textureSize(palette,0).x-2,gl_InstanceID),0).x;
  vAO=occlusion;
  vGarment=position;
  floral=state.w;
  // First person draws only the two hands and forearms from the rest mesh.
  // The face, clothing and legs still contribute to the external shadow.
  #ifdef FOREARMS
    vCull=state.z*((state.z>1.5?.237:.32)-abs(position.x));
  #else
    vCull=state.z;
  #endif
  #ifdef EXPRESS
    float mask=smoothstep(.068,.122,position.z);
    float lip=position.y-eyeLevel+mix(.059,.070,step(1.55,eyeLevel));
    float jaw=(1.-smoothstep(-.001,.0006,lip))*(1.-smoothstep(.019,.055,abs(position.x)));
    pt.y-=mask*jaw*state.x*.0084;
    float smile=(1.-smoothstep(.0,.021,abs(lip)))*smoothstep(.004,.025,abs(position.x))*(1.-smoothstep(.025,.052,abs(position.x)));
    pt.y+=mask*smile*(.0056+.002*state.x);
    float nearEye=1.-smoothstep(.009,.021,abs(position.y-eyeLevel));
    nearEye*=1.-smoothstep(.012,.023,abs(abs(position.x)-.032));
    pt.y+=mask*nearEye*state.y*clamp(eyeLevel-position.y,-.009,.004);
  #endif
  vec3 transformed=(poseMatrix*vec4(pt,1.)).xyz;
  rigPosition=(instanceMatrix*vec4(transformed,1.)).xyz;
  #ifdef FOREARMS
    transformed.yz-=(state.z>1.5?0.:state.z)*vec2(.22,.32)*(1.-smoothstep(.32,.398,abs(position.x)));
  #endif
`
function material(map,kind,bank){
  const alpha=['hair','brow','lash'].includes(kind)
  const mat=solid({map,alphaTest:alpha?.26:0,side:alpha||kind==='outfit'?T.DoubleSide:T.FrontSide,
    roughness:kind==='eyes'?.184:kind==='skin'?.576:kind==='hair'?.59:.86})
  if(alpha)mat.alphaToCoverage=true
  if(kind==='eyes'){mat.emissiveMap=map;mat.emissive.setRGB(.22,.22,.22)}
  const depth=new T.MeshDepthMaterial({map,alphaTest:alpha?.29:0,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  for(const m of [mat,depth]){
    m.customProgramCacheKey=()=>kind+'-figure'
    m.onBeforeCompile=s=>{
      s.uniforms.palette={value:bank.texture}
      s.uniforms.eyeLevel={value:bank.eye}
      s.uniforms.islandPrint={value:print}
      s.uniforms.swimmer=swimmer
      const face=kind==='skin'||kind==='lash'
      s.vertexShader=(kind==='skin'&&m!==depth?'\n#define FOREARMS\n':'')+vertexRig+(face?'\n#define EXPRESS\n':'')+s.vertexShader.replace('void main() {','void main() {\n mat4 poseMatrix=weighted();')
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mat3(poseMatrix)*objectNormal;')
        .replace('#include <begin_vertex>',vertexMove)
      if(m!==depth&&kind!=='skin')s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nif(state.z>.5)gl_Position=vec4(2.,2.,2.,1.);')
      s.fragmentShader='varying float dampness; varying vec3 rigPosition; uniform vec4 swimmer; varying float vAO;\nuniform sampler2D islandPrint;\nvarying float floral;\nuniform float eyeLevel;\nvarying vec3 vGarment;\nvarying float vCull;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vCull>0.) discard;')
      if(m===depth){
        s.fragmentShader=s.fragmentShader.replace('if(vCull>0.) discard;','')
        return
      }
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float salt=1.-smoothstep(.7,1.92,distance(swimmer.xy,rigPosition.xz));
        float immersed=salt*swimmer.z*(1.-smoothstep(-.78,-.48+swimmer.w*.54,rigPosition.y));
        float soaked=max(immersed,.7*smoothstep(0.,.38,dampness)*(1.-smoothstep(dampness*.84,dampness*1.04+.04,vGarment.y/eyeLevel)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.62,.66),soaked);
        roughnessFactor=mix(roughnessFactor,.256,soaked);
      `)
      s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse *= vAO * (.66+.34*vAO);
        reflectedLight.indirectSpecular *= vAO;
        reflectedLight.directDiffuse *= mix(.60,1.,vAO);
      `)
      if(kind==='eyes')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        // A small sky reflection on the cornea moves with the viewpoint.
        vec3 glint=reflect(-normalize(vViewPosition),normal);
        float highlight=pow(max(0.,dot(glint,normalize(vec3(-.51,.46,1.)))),64.);
        outgoingLight+=vec3(.66,.76,.82)*highlight;
        #include <opaque_fragment>
      `)
      if(kind==='skin')s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float grain=fract(sin(dot(floor(vGarment.xy*1597.+vGarment.z*1000.),vec2(35.4,12.88)))*4152.);
        diffuseColor.rgb*=1.+(grain-.5)*.093;
        vec3 hand=vec3(abs(vGarment.x),vGarment.yz)-vec3(.477,1.045,.201);
        float fingerRegion=smoothstep(.416,.493,abs(vGarment.x));
        float along=dot(hand,vec3(.439,-.484,.756));
        float across=dot(hand,vec3(-.437,.592,.677));
        float knuckle=exp(-pow(abs(along-.106)*58.,2.));
        float ridge=.5+.5*cos(292.*across+6.*along);
        float tendon=exp(-pow(abs(along-.049)*19.,2.))*ridge*ridge;
        diffuseColor.rgb*=1.+fingerRegion*(vec3(.102,-.042,-.038)*knuckle+.102*tendon+.063*(grain-.5));
        float beard=smoothstep(.068,.107,eyeLevel-vGarment.y+.28*abs(vGarment.x))*(1.-smoothstep(.103,.132,eyeLevel-vGarment.y));
        float lowerFace=smoothstep(.066,.109,vGarment.z);
        diffuseColor.rgb*=1.-beard*lowerFace*(.055+.21*grain)*step(1.55,eyeLevel);
      `).replace('#include <opaque_fragment>',`
        float wrapLight=clamp(.5+.5*dot(normal,directionalLights[0].direction),0.,1.);
        outgoingLight+=diffuseColor.rgb*(vec3(.057,.065,.069)+vec3(.089,.05,.038)*wrapLight);
        #include <opaque_fragment>
      `)
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        float absorption=smoothstep(.0,.69,-rigPosition.y-.61);
        outgoingLight=mix(outgoingLight,vec3(.006,.28,.29),absorption*salt*swimmer.z);
        #include <opaque_fragment>
      `)
      if(kind==='outfit')s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        vec3 cloth=diffuseColor.rgb;
        bool patrol=floral<-.5;
        #include <color_fragment>
        float shirt=smoothstep(.493,.546,vGarment.y/eyeLevel);
        float sports=1.-step(1.55,eyeLevel);
        float fabric=mix(clamp(.58+.69*cloth.g,.56,1.),clamp(.54+1.94*cloth.b,.46,1.02),sports);
        // A knitted collar and soft gathered folds at the side seams.
        float vertical=eyeLevel-vGarment.y;
        float rib=vertical+1.82*vGarment.x*vGarment.x;
        float clean=(1.-smoothstep(.047,.076,abs(vGarment.x)))*(1.-smoothstep(.084,.132,abs(vertical-.29)));
        fabric=mix(fabric,mix(.973,.902,sports),clean);
        float band=(1.-smoothstep(.175,.179,rib))*smoothstep(.02,.068,vGarment.z);
        float tuck=smoothstep(.104,.157,abs(vGarment.x))*(1.-smoothstep(.17,.24,abs(vGarment.x)));
        float fold=sin(110.*vertical+21.*vGarment.x+3.*sin(42.*vGarment.z+22.*vertical));
        fabric*=(1.-band*.33)*(1.+tuck*.091*fold);
        float piping=sports*smoothstep(.34,.56,cloth.r)*smoothstep(.174,.208,abs(vGarment.x));
        vec3 tint=mix(vColor.rgb,vec3(1.,.85,.61),piping);
        vec2 printUV=vec2(vGarment.x+.33*vGarment.z,vGarment.y)*2.11;
        vec3 tex=texture2D(islandPrint,printUV).rgb;
        // Small embroidered sunset with wave stripes on the chest.
        vec2 badge=(vGarment.xy-vec2(.081,eyeLevel-.275))/.031;
        float emblem=(1.-smoothstep(.92,1.,length(badge)))*step(.04,vGarment.z);
        float stripe=step(0.,badge.y)+step(badge.y,-.10)*smoothstep(-.19,.16,cos(badge.y*20.+badge.x*.46));
        tint=mix(tint,vec3(1.,.89,.69),.89*emblem*stripe*(1.-floral));
        float thread=.98+.026*cos(vGarment.y*1700.)*cos(vGarment.x*1615.);
        diffuseColor.rgb=mix(cloth*.86,tint*fabric*mix(vec3(1.),tex,max(0.,floral))*thread,shirt);
        if(patrol){
          vec2 q=vGarment.xy-vec2(-.079,eyeLevel-.285);
          vec2 stripe=abs(vGarment.xy-vec2(0.,eyeLevel-.321));
          float mark=step(.024,vGarment.z)*step(length(q*vec2(1.13,.86)),.023);
          float trim=step(.17,abs(vGarment.x))*step(stripe.y,.012);
          diffuseColor.rgb=mix(mix(cloth*.44,vec3(.012,.026,.063)*fabric,shirt),vec3(.94,.68,.19),max(mark,trim));
          if(vGarment.z<-.06&&stripe.x<.127&&stripe.y<.047)diffuseColor.rgb=vec3(.06,.13,.25);
        }
      `)
    }
  }
  return [mat,depth]
}
const identity=new T.Matrix4()
const colors=[0xfff6eb,0xe56a59,0x219fab,0xfeebca,0x72c5b7,0xb39a90,0x9bc2ce,0xe69950,0xffc77d,0x69d9de,0xe87453,0xfde9d1,0x87bfb6,0xcb7a39,0xdbe5e2,0xe2a3af,0x203154]
export const variants=[0,1,3,0,1,1,2,1,3,0,1,3,2,1,3,1,0]
const hiddenHair=new T.Matrix4().makeScale(0,0,0)
class SkinBank{
  constructor(scene,data,maps){
    this.bones=data.joints;this.bottom=data.bottom
    this.eye=data.parts.find(p=>p.name==='eyes').g.boundingBox.getCenter(V()).y
    this.stride=(data.joints.length*4+2)*4
    this.values=new Float32Array(48*this.stride)
    const tex=this.texture=new T.DataTexture(this.values,this.stride/4,48,T.RGBAFormat,T.FloatType)
    tex.needsUpdate=true
    this.items=data.parts.map(({name,g,map})=>{
      const [m,depth]=material(maps[map],name,this)
      const o=new T.InstancedMesh(g,m,48)
      o.frustumCulled=false;o.customDepthMaterial=depth;o.castShadow=true;o.receiveShadow=true
      o.name=name;o.count=0;scene.add(o)
      return o
    })
  }
  reset(){for(const o of this.items)o.count=0}
  push(pose,transform,style,t,speaking,first,wet=0,styled=false){
    const slot=this.items[0].count,offset=slot*this.stride
    for(let b of pose.list)b.m.toArray(this.values,offset+b.id*16)
    const end=offset+this.stride
    this.values[end-8]=wet
    this.values[end-4]=speaking*(.89+.11*cos(t*36.6))
    this.values[end-3]=Math.pow(Math.max(0,cos(t*1.79+style*3)),189)
    this.values[end-2]=Number(first)||0
    this.values[end-1]=style===16?-1:[0,6,10,15].includes(style)?1:0
    for(let o of this.items){
      const tint=o.name==='outfit'?colors[style]||0x89b6aa:
        o.name==='skin'?[0xffede4,0xfff5ed,0xfff7ed,0xffdac7,0xf5cda7,0xfff3e8][style%6]:
        o.name==='hair'&&style%3===1?0xffd1a7:0xffffff
      o.setMatrixAt(slot,styled&&o.name==='hair'?hiddenHair:transform)
      o.setColorAt(slot,rgb(tint));o.count++
    }
  }
  upload(){
    for(let o of this.items){
      o.visible=!!o.count
      if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
    }
    if(this.items[0].count)this.texture.needsUpdate=true
  }
}
export async function actors(scene){
  const element=document.getElementById('castAssets'),assets=JSON.parse(element.textContent)
  element.remove()
  const maps={},loader=new T.TextureLoader()
  const textures=Object.keys(assets).filter(k=>k.endsWith('webp')).map(async k=>{
    const map=await loader.loadAsync('data:image/webp;base64,'+assets[k])
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping
    maps[k]=map
  })
  const data=await Promise.all(Array.from({length:8},(_,k)=>unpack(assets['person'+k%4+(k>=4?'far':'')+'.bin.gz'])))
  await Promise.all(textures)
  const banks=data.map(d=>new SkinBank(scene,d,maps))
  const hair=wisps(scene,data[0].parts.find(p=>p.name==='skin').g)
  const body=new Pose(data[0].joints),watch=wristwatch(scene),glasses=aviators(scene)
  const contact=new T.InstancedMesh(quad,shade,384);contact.frustumCulled=false;scene.add(contact)
  const obj=new T.Object3D(),rot=new T.Quaternion().setFromAxisAngle(V(1,0,0),-PI/2)
  const shoes=new T.InstancedMesh(new T.CylinderGeometry(.046,.046,.045,14),solid({color:0x30232d}),16)
  shoes.frustumCulled=false;scene.add(shoes)
  const roller=new T.Quaternion().setFromAxisAngle(V(0,0,1),PI/2)
  const place=(mat,x,y,z,w,d)=>{
    const m=identity.compose(V(x,y,z),rot,V(w,d,1))
    contact.setMatrixAt(contact.count++,m.premultiply(mat))
  }
  return {
    start(car,driving,first,t,shirt,flight){
      hair.visible=false
      for(let b of banks)b.reset()
      contact.count=shoes.count=0;glasses(null);watch(false)
      if(flight){
        flight.root.updateMatrixWorld(true)
        obj.rotation.set(0,PI,0);obj.scale.setScalar(pilotScale)
        obj.position.set(...seat);obj.position.y-=body.j.Hips.from.y*pilotScale
        obj.updateMatrix();obj.matrix.premultiply(flight.root.matrixWorld)
        body.pilot(t,flight.root.rotation.z,flight.controls)
        flight.headset(flight.cockpit?null:body)
        if(!flight.cockpit)hair.fit(body,obj.matrix)
        watch(true,body,obj.matrix)
        banks[0].push(body,obj.matrix,shirt??6,t,0,flight.cockpit,0,!flight.cockpit)
        return
      }
      if(!driving)return
      car.root.updateMatrixWorld(true)
      obj.rotation.set(0,PI,0);obj.scale.setScalar(1.035)
      obj.position.set(-.392,.639-body.j.Hips.from.y*1.035,.421)
      obj.updateMatrix();obj.matrix.premultiply(car.body.matrixWorld)
      body.drive(car,obj.matrix,t);watch(true,body,obj.matrix)
      if(!first)hair.fit(body,obj.matrix)
      banks[0].push(body,obj.matrix,shirt??6,t,0,first,0,!first)
    },
    patrol(q,t){
      const bank=banks[variants[16]],officer=q.driverPose??=new Pose(bank.bones)
      q.unit.updateMatrixWorld(true)
      obj.rotation.set(0,PI,0);obj.scale.setScalar(.925)
      obj.position.set(-.396,.488-officer.j.Hips.from.y*.925,.053)
      obj.updateMatrix();obj.matrix.premultiply(q.unit.matrixWorld)
      officer.drive(q,obj.matrix,t)
      bank.push(officer,obj.matrix,16,t,0,false)
    },
    person(p,t,distance){
      const bank=p.controlled?banks[0]:banks[variants[p.style]+(distance>14?4:0)]
      const pose=p.controlled?body:(p.pose??=new Pose(bank.bones))
      if(p.lounging)p.sit=1,p.seatHip=.138
      let ground=pose.stand(p,t)
      const scale=p.scale??p.height*(p.woman?1.088:1.015),floor=p.ground??.14
      obj.scale.setScalar(scale);obj.rotation.set(0,p.yaw,0);obj.position.set(p.x,floor+.013,p.z);obj.updateMatrix()
      const reclining=p.rest?1:0
      if(!p.ride&&!p.swim&&!(p.airHeight>.06))place(obj.matrix,0,0,.034,1.02,.94+(reclining+(p.fall||0))*1.17)
      let rise=ground-bank.bottom+(p.skates?.087:0)
      if(!p.seated&&!reclining&&!p.fall&&!p.sit&&!p.swim&&!(p.airHeight>.06))for(const s of ['Left','Right']){
        const foot=pose.j[s+'Foot'],pt=foot.p
        const lift=p.groundAt?(p.groundAt(pt.x,pt.z+.046)-floor)/scale:0
        place(obj.matrix,pt.x,lift,pt.z+.066,.195,.414)
        if(p.skates)for(let j=0;j<3;j++){
          const offset=V(0,0,-.039+j*.098).applyQuaternion(foot.q)
          const centre=V(pt.x,pt.y-foot.from.y+ground+.043,pt.z).add(offset)
          const m=identity.compose(centre,foot.q.clone().multiply(roller),V(1,1,1))
          shoes.setMatrixAt(shoes.count++,m.premultiply(obj.matrix))
        }
      }
      obj.position.y=floor+.001+rise*scale+(p.bounce||0)
      if(reclining){
        obj.rotateX(-PI*.494*reclining)
        obj.translateY(-.92*scale*reclining)
        obj.position.y+=.132*scale*reclining+.92*scale*reclining*cos(PI*.494*reclining)
      }
      obj.updateMatrix()
      if(p.controlled){
        if(!p.eyesOnly)hair.fit(pose,obj.matrix,p.wet)
        p.hand=pose.j.RightHand.end.clone().applyMatrix4(obj.matrix)
        p.strokeHands=p.swim?[pose.j.LeftHand.end.clone().applyMatrix4(obj.matrix),p.hand]:null
      }
      p.eyeHeight=obj.position.y+bank.eye*scale
      bank.push(pose,obj.matrix,p.shirt??p.style,t,p.speaking,p.eyesOnly?2:0,p.wet,p.controlled&&!p.eyesOnly)
      if(p.controlled)watch(true,pose,obj.matrix)
      if(p.style===0)glasses(pose,obj.matrix,bank.eye)
    },
    finish(){
      for(let b of banks)b.upload()
      shoes.instanceMatrix.needsUpdate=true;contact.instanceMatrix.needsUpdate=true
    }
  }
}
