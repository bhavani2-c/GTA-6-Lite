// Work on the film copy of the shader. Focus blur samples the existing linear
// HDR pyramid, before bloom and the display transform. The game stays unchanged.
const fs = require('node:fs')
module.exports = {
  name:'cinema-lens',
  setup(build) {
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
