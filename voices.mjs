import {scripts} from './src/dialogue.js'
import {execFileSync as exec} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const folder=mkdtempSync(join(tmpdir(),'ocean-voices-'))
const clips={}
for(let [i,script] of scripts.entries()){
 const lines={hello:script.hello}
 script.topics.forEach((row,j)=>{lines[j+'a']=row[1];lines[j+'b']=row[3]})
 for(let [name,line] of Object.entries(lines)){
   const key=i+'-'+name,f=join(folder,key)
   exec('say',['-v',script.voice,'-r',String(script.rate),'-o',f+'.aiff',line])
   exec('ffmpeg',['-v','error','-i',f+'.aiff','-af','highpass=f=84,lowpass=f=8150','-ar','22050','-ac','1','-b:a','48k',f+'.mp3'])
   const data=readFileSync(f+'.mp3')
   if(data.length<4800)throw new Error('Voice rendering failed for '+key)
   clips[key]=data.toString('base64')
 }
}
writeFileSync('src/voices.json',JSON.stringify(clips))
console.log(Object.keys(clips).length+' spoken lines generated')
