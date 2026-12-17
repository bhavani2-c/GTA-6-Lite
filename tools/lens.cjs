// Work on the film copy of the shader. Focus blur samples the existing linear
// HDR pyramid, before bloom and the display transform. The game stays unchanged.
const fs = require('node:fs')
module.exports = {
  name:'cinema-lens',
  setup(build) {
    // The pier fly-by sees the stern straight on. Close the transom, add
    // a teak step, a rub rail and an orange lifering below the cabin.
    build.onLoad({filter:/\/city\.js$/},({path})=>({
      contents:fs.readFileSync(path,'utf8')
        .replace('function marina(b,i){', `
          const transom=patch(22,2,(u,v)=>[cos(u*PI)*(.78+.22*sin(u*PI)),.74-.88*v*sin(u*PI),3.6])
          const buoy=new T.TorusGeometry(.186,.049,8,24)
          function marina(b,i){`)
        .replace('b.add(hull,boat,milk,x,-.426,z,s,s,s)',`
          b.add(hull,boat,milk,x,-.426,z,s,s,s)
          b.add(transom,boat,milk,x,-.426,z,s,s,s)
          b.box(wood,0xb37e48,x,-.426+.29*s,z+3.76*s,1.42*s,.08,.43*s)
          b.box(metal,0x16385a,x,-.426+.65*s,z+3.609*s,1.59*s,.067,.027)
          b.add(buoy,matte,0xff541b,x+.346*s,.492,z+1.821,s,s,s)
          b.box(wood,0xe4c49e,x,-.426+.661*s,z+3.22*s,1.59*s,.122,.75*s)
        `)
    }))
    // Average a short slice of the rotor's angular travel within the shutter.
    build.onLoad({filter:/\/aviation\.js$/},({path})=>({
      contents:fs.readFileSync(path,'utf8').replace('r.flush();e.flush()',`
        r.flush();e.flush()
        for(const part of [...rotor.children]){
          part.material=part.material.clone()
          Object.assign(part.material,{transparent:true,depthWrite:false,opacity:.23})
          for(let i=-4;i<=4;i++){
            if(!i)continue
            const exposure=part.clone()
            exposure.rotation.y=i*.038
            exposure.material=part.material.clone()
            exposure.material.opacity=.14-.014*Math.abs(i)
            exposure.castShadow=false
            rotor.add(exposure)
          }
        }
      `)
    }))

    build.onLoad({filter:/\/lighting\.js$/},({path})=>{
      const contents=fs.readFileSync(path,'utf8')
        .replace('const uniforms={frame:', 'const uniforms={lens:{value:new T.Vector2()},frame:')
        .replace('uniform vec4 frustum;', 'uniform vec4 frustum; uniform vec2 lens;')
        .replace('vec2 fringe=p*r*.0028;', 'vec2 fringe=p*r*.0013;')
        .replace('vec3 glow=vec3(0.);',`
          float metres=-viewPoint(uv).z;
          float blur=clamp((abs(1.-lens.x/metres)-.14)*lens.y,0.,1.);
          float lod=log2(1.+blur*float(textureSize(frame,0).x)*.0018);
          vec3 focus=textureLod(frame,uv,lod).rgb;
          c=mix(c,focus,smoothstep(.02,.96,blur)*.94);
          vec3 glow=vec3(0.);`)
        .replace('uniforms.frustum.value.set(', 'uniforms.lens.value.set(...(camera.userData.focus || [0,0])); uniforms.frustum.value.set(')
        .replace('c+=.016*(grain-.5);','c+=.008*(grain-.5);')
        .replace('c=curve(c);', 'c=curve(max(vec3(0.),1.075*c-.012));')
      return {contents}
    })
  }
}
