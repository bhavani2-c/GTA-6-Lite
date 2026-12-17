// "Sea Glass" • original 120 BPM cue for the Ocean Drive reel.
// Offline stereo synth. All times use the 30 fps edit in director.js.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
const sr=48000,N=40*sr,TAU=2*Math.PI
const {sin,cos,exp,min,max,tanh,pow}=Math
const stereo=()=>[new Float32Array(N),new Float32Array(N)]
const keys=stereo(),rhythm=stereo(),bed=stereo(),effects=stereo()
let seed=5617
const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
const hz=key=>440*pow(2,(key-69)/12)
const edge=x=>min(1,max(0,x))
const fade=(t,d,a,b)=>edge(t/a)*edge((d-t)/b)
function event(bus,time,d,gain,pan,sample){
  const start=Math.round(time*sr),end=min(N,start+Math.round(sr*d))
  const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan)
  for(let i=start;i<end;i++){
    const t=(i-start)/sr
    const v=sample(t,d)*edge(t*1400)*edge((d-t)*340)
    if(i>=0){bus[0][i]+=l*v;bus[1][i]+=r*v}
  }
}
// Soft tine, a short struck overtone and a longer detuned fundamental.
function mallet(t,n,gain,d=.56,pan=0,bite=1){
  const w=TAU*hz(n)
  event(keys,t,d,gain,pan,(x,d)=>{
    const a=x*w
    const y=sin(a+.77*bite*exp(-16*x)*sin(2*a+.46*sin(3*a)))
      +.38*sin(a*1.004+.25)+.15*exp(-9*x)*sin(4.012*a)
    return y*exp(-2.12*x/d)*fade(x,d,.006,.16)
  })
}
function pad(t,n,d,gain,spread){
  const w=TAU*hz(n)
  for(const k of [-1,1]){
    const phase=noise()*3
    event(bed,t,d,.47*gain,k*spread,(x,d)=>{
      const a=x*w*(1+k*.0027)+phase+.083*sin(19*x+phase)
      return fade(x,d,.18,.52)*(sin(a)+.35*sin(2*a)+.214*sin(3*a)+.11*sin(4*a)+.07*sin(5*a))
    })
  }
}
function bass(t,n,d,level){
  const w=TAU*hz(n)
  event(rhythm,t,d,.156*level,0,(x,d)=>{
    const a=x*w+.22*(1-exp(-46*x))
    return tanh(1.17*(sin(a)+.38*sin(2*a)+(.17+.4*exp(-41*x))*sin(3*a)))*fade(x,d,.012,.075)
  })
}
function kick(t,g=1){
  event(rhythm,t,.395,.429*g,0,x=>sin(TAU*(47*x+2.4*(1-exp(-39*x))))*exp(-12.7*x)+.25*noise()*exp(-430*x))
}
function clap(t,g){
  for(let j=0;j<4;j++){
    let lo=0,hi=0
    event(rhythm,t+j*.009,.224,g*(j===3?.116:.089),noise()*.51,x=>{
      lo+=.61*(noise()-lo);hi+=.18*(lo-hi)
      return (lo-hi)*exp(-(j===3?19:139)*x)
    })
  }
  event(rhythm,t,.21,.091*g,0,x=>sin(TAU*(183*x+.55*(1-exp(-59*x))))*exp(-28*x))
}
function hat(t,d,g,pan){
  let last=0
  event(rhythm,t,d,g*.037,pan,x=>{
    const n=noise(),a=n-last
    last=n
    return a*exp(-5*x/d)*edge(1400*x)
  })
}

const harmony=[
  [38,50,57,61,64,66],[40,52,56,59,61,64],
  [37,49,56,59,64,68],[30,54,57,61,64,68]
]
const hook=[
  [[0,76],[.375,73],[.75,69],[1.25,71],[1.5,73]],
  [[0,71],[.75,68],[1,64],[1.75,68]],
  [[0,73],[.25,76],[.75,80],[1.375,76],[1.75,73]],
  [[0,69],[.625,68],[.875,66],[1.5,64]]
]
for(let bar=0;bar<20;bar++){
  const t=bar*2,part=bar%4,space=bar===12||bar===16,end=bar===19
  const [root,...chord]=harmony[part]
  for(let j=0;j<5;j++)pad(t-.07,chord[j],2.46,.047-j*.002,.68)
  for(const off of space||end?[0]:[0,.756,1.51]){
    chord.slice(1).forEach((n,j)=>mallet(t+off+j*.012,n,.033,space||end?1.63:.41,.26*(j-1.5),.67))
  }
  if(bar<4||bar>=8&&bar<12||bar>=14){
    for(const [j,[offset,n]] of hook[part].entries()){
      if(end&&offset>.65)continue
      const key=end?73:n
      mallet(t+offset,key,.078,end?1.5:j===0?.76:.506,.15*sin(j),1.12)
      mallet(t+offset+.009,key-12,.027,.61,-.28,.44)
    }
  }else{
    for(const [j,off] of [.25,.507,.875,1.254,1.76].entries()){
      mallet(t+off,chord[[1,3,2,4,3][j]]+(j%2?12:0),.049,.51,.49*cos(j*3))
    }
  }
  if(space||end){
    kick(t,.8);bass(t,root,1.25,.69);continue
  }
  for(const [offset,pitch,d,g] of [[0,0,.34,1],[.376,12,.165,.43],[.75,0,.202,.88],[1,0,.21,.91],[1.251,7,.182,.76],[1.625,12,.238,.57]]){
    bass(t+offset,root+pitch,d,g)
  }
  for(let j=0;j<4;j++){
    const at=t+j*.5
    if(!(bar===11&&j===3))kick(at,j?.88:1)
    if(j%2)clap(at,j===1?.92:1.05)
    hat(at+.25,.131,.87,.36)
    hat(at+.387,.062,.43,-.33)
    if(bar>3)hat(at+.136,.065,.39,-.52)
  }
}
// Stereo cross-delay and early reflections on the keys.
for(let i=0;i<N;i++)for(let c=0;c<2;c++){
  const q=keys[1-c],a=keys[c]
  if(i>=18000)a[i]+=.257*q[i-18000]
  if(i>=3661)a[i]+=.108*q[i-3661]+.063*a[i-2019]
}
function wash(t,d,g,pan,cut,high,pulse=()=>1){
  let f=0,s=0
  const a=1-exp(-TAU*cut/sr),b=1-exp(-TAU*high/sr)
  event(effects,t,d,g,pan,(x,d)=>{
    f+=a*(noise()-f);s+=b*(f-s)
    return (f-s)*pulse(x,d)
  })
}
function pass(t,d,volume,pan,octave=1){
  let phase=0
  event(effects,t,d,volume,pan,(x,d)=>{
    const u=x/d
    phase+=TAU/sr*(38+46*u+20*((u*2.5)%1))*octave
    const tone=sin(phase)+.68*sin(2*phase+.18*sin(x*16))+.42*sin(4*phase)+.36*sin(6*phase+.28*sin(x*27))
    return tone*fade(x,d,.075,.22)*(.77+.23*sin(11*x))
  })
  wash(t,d,.068,pan,1150,160,(x,d)=>fade(x,d,.21,.37))
}
pass(-.15,5.25,.066,-.14)
pass(11.37,1.73,.089,.19,1.11)
pass(21.88,2.67,.088,-.15,1.28)
for(const at of [5.11,6.731]){
  wash(at,.235,.27,.22,1780,90,x=>exp(-25*x))
  event(effects,at,.2,.163,.23,x=>sin(TAU*101*x+.44*sin(92*x))*exp(-27*x))
  wash(at+.049,.09,.17,.21,5200,355,x=>exp(-53*x))
}
for(const at of [7.08,7.53,7.98,8.43,13.32,13.83,14.34,19.19,20.17,20.67,20.98,21.29,21.59,21.9,24.68,25.15,25.62]){
  wash(at,.155,.12,-.17,968,45,x=>exp(-26*x))
}
wash(9.38,1.21,.067,.37,2700,360,(x,d)=>fade(x,d,.2,.27)*(.67+.33*cos(52*x)))
for(const t of [13.12,13.279])mallet(t,t===13.12?85:81,.037,.63,.39)
for(const at of [4.8,11.29,18.84,21.72,27.85,33.37,38.28]){
  wash(at-.17,.59,.094,.17,2050,158,(x,d)=>sin(Math.PI*x/d)**4)
}
for(const k of [-1,1]){
  for(const [t,d,amp] of [[0,11,.073],[24.18,11.9,.175],[35.4,4.6,.061]]){
    wash(t,d,amp,k*.77,1606,132,(x,d)=>fade(x,d,.43,.76)*(.52+.15*sin(2.51*x+k*.33)+.23*sin(5.03*x)))
  }
  let phi=0
  event(effects,20.56,4.07,.032,k*.56,(x,d)=>{
    phi+=TAU/sr*(782+244*sin(4.87*x+k*.04)+17*k)
    return (sin(phi)+.19*sin(2*phi))*fade(x,d,1.12,.43)
  })
  wash(33.38,6.62,.24,k*.56,476,22,(x,d)=>fade(x,d,.72,.47)*(.16+.84*(.5+.5*sin(99*x+.69*sin(2*x)))**4))
}
for(const at of [28.73,29.5,30.08,30.6,31.14,31.61,32.16,32.76]){
  wash(at,.418,.166,noise()*.56,3910,852,x=>fade(x,.418,.018,.3)*exp(-6.3*x))
  for(let j=0;j<8;j++){
    const f=455+1254*(noise()+1)
    event(effects,at+.071+.062*noise(),.066,.016,noise()*.6,x=>sin(TAU*f*x*(1+x*3))*exp(-67*x))
  }
}
event(effects,33.44,6.56,.071,-.11,(x,d)=>fade(x,d,.64,.47)*(sin(420*x)+.58*sin(839*x))*(.63+.37*sin(99*x)))
const wav=Buffer.alloc(44+N*4)
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22)
wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34)
wav.write('data',36);wav.writeUInt32LE(N*4,40)
for(let i=0;i<N;i++){
  const t=i/sr,pump=.73+.27*edge((t%.5)/.116)
  for(let c=0;c<2;c++){
    const v=(keys[c][i]+bed[c][i])*pump+rhythm[c][i]+effects[c][i]
    wav.writeInt16LE(Math.round(31500*fade(t,40,.006,.399)*tanh(v*1.36)),44+i*4+c*2)
  }
}
writeFileSync(join(process.argv[2]||'.capture','score.wav'),wav)
