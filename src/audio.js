import {nearestAve} from './layout.js'
import clips from './voices.json'
import {sin,cos,PI,TAU,clamp,wrap} from './core.js'
export const stations=['Radio off','Neon Tide','Palm Funk','Afterglow']
const midi=n=>440*2**((n-69)/12)
const noise=Math.random
export class Soundscape {
  station=0
  muted=false
  started=false
  buffers={}
  speakId=0
  unlock(){
    if(this.ctx){
      if(this.ctx.state==='suspended'&&!document.hidden)this.ctx.resume()
      return
    }
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    const ctx=this.ctx=new Audio()
    ctx.resume();this.started=true
    this.master=this.gain(this.muted?0:.71,ctx.destination)
    const comp=ctx.createDynamicsCompressor()
    comp.threshold.value=-15;comp.ratio.value=4;comp.connect(this.master);this.bus=comp
    const buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=noise()*2-1
    this.grain=buffer
    this.waves=[]
    for(let j=-1;j<=1;j++){
      const p=this.place(7,.8),layer=this.rush(560+220*j,.28,p,'lowpass')
      this.waves.push({p,layer,j})
    }
    this.wind=this.place(7,.83);this.rustle=this.rush(2640,.025,this.wind)
    this.cafe=this.place(4,.83)
    this.rush(550,.052,this.cafe)
    this.murmurs=Array.from({length:6},(_,i)=>{
      const filter=this.filter('bandpass',i%2?630:440,2,this.cafe)
      const a=this.gain(.004,filter),o=this.osc('sawtooth',102+i*22,a)
      return {a,o,phase:i*.72}
    })
    this.motor=this.place(3,.85)
    const lp=this.engineFilter=this.filter('lowpass',360,1.4,this.motor)
    this.hum=this.gain(.069,lp)
    this.layers=[1,2,3.008,4,6.03,7.988].map((n,i)=>{
      const a=this.gain([.6,.62,.17,.37,.09,.13][i],this.hum)
      return [this.osc(i===1?'triangle':i===3?'sawtooth':'sine',60,a),n]
    })
    this.gravel=this.rush(272,0,this.motor)
    this.tires=this.rush(1250,0,this.motor);this.skid=this.rush(2600,0,this.motor)
    // Reserve a few reusable spatial channels for passing vehicles. Distant
    // traffic is silent and never creates extra oscillators.
    this.passing=Array.from({length:4},()=>{
      const pan=this.place(3.6,1.31),power=this.gain(0,pan)
      const lp=this.filter('lowpass',221,.64,power)
      const engine=this.osc('triangle',58,lp),wheels=this.rush(970,0,pan)
      return {pan,power,engine,wheels}
    })
    this.sirenPan=this.place(11,.81)
    this.sirenLevel=this.gain(0,this.sirenPan)
    this.sirenTone=this.osc('triangle',630,this.sirenLevel)
    this.sirenHarmonic=this.osc('sine',1260,this.gain(.173,this.sirenLevel))
    this.voicePan=this.place(3.8,.45)
    this.score=this.gain(0,this.bus)
    this.radioPan=this.place(2.8,.73)
    this.radio=this.gain(0,this.radioPan)
    this.echo=ctx.createDelay();this.echo.delayTime.value=.346
    this.echo.connect(this.gain(.19,this.bus));this.echo.connect(this.gain(.23,this.echo))
    this.beat=ctx.currentTime+.12;this.index=0
    this.timer=setInterval(()=>this.schedule(),56)
  }
  gain(v,to){const n=this.ctx.createGain();n.gain.value=v;n.connect(to);return n}
  filter(type,v,q,to){
    const f=this.ctx.createBiquadFilter();f.type=type;f.frequency.value=v;f.Q.value=q;f.connect(to);return f
  }
  osc(type,f,to,at=this.ctx.currentTime){
    const o=this.ctx.createOscillator();o.type=type;o.frequency.value=f;o.connect(to);o.start(at);return o
  }
  place(ref,roll){
    const p=this.ctx.createPanner();p.panningModel='equalpower';p.refDistance=ref;p.rolloffFactor=roll;p.connect(this.bus);return p
  }
  rush(hz,vol,to,type='bandpass'){
    let g=this.gain(vol,to),f=this.filter(type,hz,.87,g)
    let s=this.ctx.createBufferSource();s.buffer=this.grain;s.loop=true;s.connect(f);s.start(0,noise()*4)
    return {g:g.gain,f:f.frequency}
  }
  set(param,value,s=.054){param.setTargetAtTime(value,this.ctx.currentTime,s)}
  xyz(p,x,y,z){
    this.set(p.positionX,x,.027);this.set(p.positionY,y,.027);this.set(p.positionZ,z,.027)
  }
  burst(hz,n,level,to,at,type='bandpass'){
    const g=this.gain(.0001,to),f=this.filter(type,hz,1.22,g)
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.008)
    g.gain.exponentialRampToValueAtTime(.0001,at+n)
    const s=this.ctx.createBufferSource();s.buffer=this.grain;s.connect(f);s.start(at,noise()*4);s.stop(at+n+.02)
  }
  note(hz,vol,len,at,to,shape='sine',attack=.011,end=0){
    const g=this.gain(.0001,to),a=g.gain
    a.setValueAtTime(.0001,at);a.exponentialRampToValueAtTime(vol,at+attack)
    a.exponentialRampToValueAtTime(.0001,at+len)
    const o=this.osc(shape,hz,g,at)
    if(end)o.frequency.exponentialRampToValueAtTime(end,at+len*.69)
    o.stop(at+len+.04)
  }
  foot(grass){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.burst(grass?1680:710,.21,.148,this.bus,t)
    this.burst(3570,.127,.044,this.bus,t+.058)
    this.note(136,.054,.155,t,this.bus,'sine',.009,67)
  }
  siren(unit,listener,t,level){
    if(!this.ctx)return
    this.set(this.sirenLevel.gain,unit?.226:0,.115)
    if(!unit)return
    this.xyz(this.sirenPan,unit.x,1.53,listener.z+wrap(unit.z-listener.z))
    const freq=827+269*sin(t*(level>1?9.5:4.02))+.62*unit.pace
    this.set(this.sirenTone.frequency,freq,.024)
    this.set(this.sirenHarmonic.frequency,2*freq,.024)
  }
  splash(strength){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.burst(685,.33,.26*strength,this.bus,t,'lowpass')
    this.burst(2080,.39,.22*strength,this.bus,t+.027)
    for(let i=0;i<4;i++)this.note(394+noise()*320,.024*strength,.074,t+.048*i,this.bus,'sine',.009,982+noise()*513)
  }
  impact(amount=1){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.note(119,.55*amount,.49,t,this.bus,'triangle',.004,32)
    this.burst(284,.42,.92*amount,this.bus,t)
    for(let j=0;j<5;j++)this.burst(3400+j*517,.21,.11*amount,this.bus,t+.041*j)
  }
  door(){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.burst(2180,.106,.22,this.motor,t)
    this.burst(427,.264,.66,this.motor,t+.155)
    this.note(118,.46,.308,t+.155,this.motor,'sine',.009,38)
  }
  silent(){this.muted=!this.muted;if(this.master)this.set(this.master.gain,this.muted?0:.71)}
  radioNext(){
    this.station=(this.station+1)%4
    if(this.ctx){
      this.beat=this.ctx.currentTime+.085;this.index=0
      this.burst(1990,.129,.073,this.radioPan,this.ctx.currentTime)
    }
    return stations[this.station]
  }
  // Schedule against the audio clock, including rests, anticipation and alternating
  // syncopation. The walking theme and three radio arrangements are all original.
  schedule(){
    const ctx=this.ctx
    if(ctx.state!=='running')return
    const s=this.aboard?this.station:4
    if(!s){this.beat=ctx.currentTime;return}
    if(this.beat<ctx.currentTime)this.beat=ctx.currentTime+.03
    const unit=60/[1,101,112,75,66][s]/4
    while(this.beat<ctx.currentTime+.21){
      const i=this.index++,k=i%16,bar=Math.floor(i/16)%8
      const t=this.beat+(s===2&&k%2?.019:0),out=s===4?this.score:this.radio
      const base=[45,41,48,43,45,41,48,40][bar]+(s===2?3:s===4?5:0)
      const ints=bar===0||bar===4?[0,3,7,10,14]:[0,4,7,11,14]
      const key=(degree,octave=0)=>midi(base+ints[degree]+octave*12)
      const put=(f,l,d,type='sine',a=.012)=>this.note(f,l,d,t,out,type,a)
      if(s<3){
        if(k%4===0||s===2&&k===11)this.note(138,.24,.275,t,out,'sine',.004,42)
        if(k%8===4)this.burst(1923,.174,.15,out,t)
        if(k%2===0||s===2)this.burst(7420,k%4===2?.142:.058,k%2?.018:.042,out,t)
        if(s===1){
          if(k%2===0)put(key(k===14?2:0,k%4===0?-1:0),.119,.29,'triangle')
          if(k===0||k===8)for(let j of [1,2,3])put(key(j,1),.027,1.66,'triangle',.185)
          if([2,5,8,11,14].includes(k))put(key([2,1,3,2,0][Math.floor((k-2)/3)],bar%2?1:2),.047,.55)
        }else{
          if([0,3,6,7,10,14].includes(k))put(key(k===7?3:k===14?2:0,k===6||k===10?0:-1),.155,.269,'triangle')
          if([2,5,11,15].includes(k))for(let j of [1,2,3])put(key(j,1),.032,.174,'triangle')
          if(k===4||k===13)put(key(bar%3+2,1),.037,.64)
        }
      }else{
        if(k===0||k===8)put(key(0,-1),.084,3.61,'sine',.34)
        if(k===0)for(let j of [1,2,3])put(key(j),.028,4.6,'triangle',.27)
        if([0,3,6,10,12].includes(k)&&(s!==4||k%2===0)){
          const f=key([2,1,3,0,4,3,2,1][(k+bar)%8],1)
          put(f,.062,1.99);put(f*2.003,.014,.6);put(f*3.006,.007,.291)
          this.note(f,.014,2.1,t,this.echo)
        }
      }
      this.beat+=unit
    }
  }
  // Sample the upcoming syllable using the same clock and playback rate as
  // the spatial voice. Short pauses close the mouth between spoken words.
  articulation(){
    if(!this.spoken)return 0
    const offset=(this.ctx.currentTime-this.voiceStart)*this.spoken.playbackRate.value
    const rate=this.spoken.buffer.sampleRate
    const first=Math.max(0,Math.floor((offset-.005)*rate))
    const end=Math.min(this.pcm.length,first+Math.floor(.047*rate))
    if(end<=first)return 0
    let power=0
    for(let j=first;j<end;j+=5)power+=this.pcm[j]**2
    return clamp((Math.sqrt(5*power/(end-first))-.005)*7.6,0,1)
  }
  stopVoice(){
    this.speakId++
    if(this.spoken){this.spoken.stop();this.spoken=null}
  }
  async speak(key,p){
    this.stopVoice()
    if(!this.ctx)return
    const seq=this.speakId
    this.xyz(this.voicePan,p.x,1.63,p.z)
    if(!this.buffers[key]){
      const bytes=Uint8Array.from(atob(clips[key]),ch=>ch.charCodeAt(0))
      this.buffers[key]=await this.ctx.decodeAudioData(bytes.buffer)
    }
    if(this.speakId!==seq)return
    const s=this.spoken=this.ctx.createBufferSource()
    s.buffer=this.buffers[key];s.playbackRate.value=1+(p.style%5-2)*.025
    this.pcm=s.buffer.getChannelData(0).slice()
    this.voiceStart=this.ctx.currentTime
    s.connect(this.gain(1.35,this.voicePan));s.start(this.voiceStart)
    s.onended=()=>{if(this.spoken===s)this.spoken=null}
  }
  update(camera,car,drive,aboard,chat,moving){
    if(!this.ctx||this.ctx.state!=='running')return
    const ctx=this.ctx,t=ctx.currentTime,ear=ctx.listener,pos=camera.position,e=camera.matrixWorld.elements
    this.xyz(ear,pos.x,pos.y,pos.z)
    for(let [a,i] of [['X',0],['Y',1],['Z',2]]){
      this.set(ear['forward'+a],-e[8+i],.028);this.set(ear['up'+a],e[4+i],.028)
    }
    const bay=pos.x< -109
    const inside=pos.x> -140&&pos.x< -116&&Math.abs(wrap(pos.z+136))<12.51
    const road=nearestAve(pos.x)
    for(const {p,layer,j} of this.waves){
      this.xyz(p,bay?-251:Math.max(25,pos.x+2),-.24,pos.z+j*11)
      let v=(1+sin(t*.83+j*1.7+sin(t*.45)))*.5
      this.set(layer.g,(bay?.52:1)*(.085+.29*v),.18);this.set(layer.f,381+v*830,.18)
    }
    this.xyz(this.wind,road+(pos.x>=road?9:-9),6,pos.z-4)
    this.set(this.rustle.g,inside?.001:.025+.012*sin(t*.7))
    this.xyz(this.cafe,road+(road===-230?9:-9),1.51,pos.z+wrap(-12.5-pos.z+168)%24-12)
    const local=moving.filter(q=>Math.hypot(q.x-pos.x,wrap(q.z-pos.z))<39)
    for(const slot of this.passing){
      if(!local.includes(slot.car))slot.car=null
    }
    for(const q of local){
      if(this.passing.some(slot=>slot.car===q))continue
      const free=this.passing.find(slot=>slot.car===null)
      if(free)free.car=q
    }
    for(const slot of this.passing){
      const q=slot.car
      if(!q){this.set(slot.power.gain,0);this.set(slot.wheels.g,0);continue}
      const dz=wrap(q.z-pos.z),dx=q.x-pos.x,r=Math.max(1,Math.hypot(dx,dz))
      const radial=q.pace*(sin(q.a)*dx+cos(q.a)*dz)/r
      const level=(1-Math.min(1,r/39))*(inside?.041:chat?.29:aboard?.56:1)
      this.xyz(slot.pan,q.x,.65,pos.z+dz)
      this.set(slot.engine.frequency,(46+q.pace*4.5+q.style*6)*(1+radial/344),.124)
      this.set(slot.power.gain,level*(.017+.003*q.pace))
      this.set(slot.wheels.g,level*.0091*q.pace)
    }
    for(let {o,a,phase} of this.murmurs){
      this.set(o.frequency,126+phase*27+12*sin(t*12+phase))
      this.set(a.gain,.012*Math.max(0,sin(3*t+phase*5))*(.61+.28*sin(t*23+phase*3)))
    }
    const cp=car.root.position,dir=car.root.rotation.y
    this.xyz(this.motor,cp.x-sin(dir)*1.46,.74,cp.z-cos(dir)*1.46)
    this.xyz(this.radioPan,cp.x,1.01,cp.z)
    if(this.aboard!==aboard){this.index=0;this.beat=t+.16}
    this.aboard=aboard
    for(const [o,n] of this.layers)this.set(o.frequency,n*drive.rpm/(car.red?26:30)*(1+.006*sin(31*t)))
    this.set(this.hum.gain,aboard?(.063+.061*drive.load)*(chat?.37:1):.012)
    this.set(this.engineFilter.frequency,310+drive.rpm*.14+drive.load*211)
    this.set(this.gravel.g,aboard?.097+drive.load*.12:.016)
    this.set(this.tires.g,.0043*Math.abs(drive.speed))
    this.set(this.skid.g,.236*drive.skid)
    this.set(this.radio.gain,aboard&&this.station?(chat?.18:.69):0,.17)
    this.set(this.score.gain,aboard?0:chat?.12:.46,.51)
  }
}
