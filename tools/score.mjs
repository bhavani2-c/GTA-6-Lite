// Both stems were printed through the same stereo gain envelope. Summing at
// unity reconstructs the master. Keep their relative levels when re-exporting.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'

const folder=process.argv[2]||'.capture'
const file=name=>fileURLToPath(new URL('./music/'+name+'.flac',import.meta.url))
const music=file('Southbound')
const effects=file('Ocean-Drive-FX')

for(const path of [music,effects]){
  const {streams:[s]}=JSON.parse(execFileSync('ffprobe',[
    '-v','error','-select_streams','a:0','-show_streams','-of','json',path
  ]))
  if(s.channels!==2||+s.sample_rate!==48000||s.time_base!=='1/48000'||+s.duration_ts!==40*48000){
    throw Error('Expected exactly 40 seconds of stereo audio at 48 kHz in '+path)
  }
}

mkdirSync(folder,{recursive:true})
execFileSync('ffmpeg',[
  '-v','error','-xerror','-y','-i',music,'-i',effects,
  '-filter_complex','[0:a][1:a]amix=inputs=2:normalize=0:duration=shortest[out]',
  '-map','[out]','-c:a','pcm_s24le',join(folder,'score.wav')
],{stdio:'inherit'})
