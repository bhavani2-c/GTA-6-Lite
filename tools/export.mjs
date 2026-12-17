// node tools/export.mjs [folder of camera takes] [destination MP4]
// Two passes allocate more of the delivery bitrate to spray and moving foliage.
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {mkdirSync} from 'node:fs'
const folder=process.argv[2]||'.capture'
const invoke=(exe,args)=>execFileSync(exe,args,{stdio:'inherit'})
const output=process.argv[3]||'previews/Ocean-Drive-1080p.mp4'
mkdirSync('previews',{recursive:true})
invoke(process.execPath,['tools/score.mjs',folder])
for(const pass of [1,2]){
  console.log('Encoding pass',pass)
  const cmd=['-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',join(folder,'list.txt')]
  if(pass===2)cmd.push('-i',join(folder,'score.wav'))
  cmd.push('-map','0:v','-vf','fps=30,setsar=1,format=yuv420p','-c:v','libx264',
    '-preset','medium','-profile:v','high','-level:v','4.1','-b:v','14400k','-maxrate','20400k','-bufsize','28800k',
    '-pass',String(pass),'-passlogfile',join(folder,'rate'),'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-g','60','-threads','6','-t','40')
  if(pass===1)cmd.push('-an','-f','null','-')
  else cmd.push('-map','1:a','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',
    '-metadata','title=Ocean Drive | South Beach','-metadata','artist=Bhavy',output)
  invoke('ffmpeg',cmd)
}
const {streams,format}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',output]))
const [v,a]=streams
if(v.width!==1920||v.height!==1080||v.r_frame_rate!=='30/1'||v.codec_name!=='h264'||a.codec_name!=='aac'||
   +v.nb_frames!==1200||Math.abs(+format.duration-40)>.01)throw Error('Unexpected movie format or length')
console.log(output,format.duration+' seconds',v.nb_frames+' frames',(+format.size/1e6).toFixed(1)+' MB')
