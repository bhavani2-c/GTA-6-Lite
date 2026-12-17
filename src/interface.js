import {V,cos,sin,PI,clamp} from './core.js'
import {branch} from './dialogue.js'
export const $=id=>document.getElementById(id)
export function interfaceLayer(dispatch){
  const point=(d,r)=>[80+sin((d-135)*PI/180)*r,80-cos((d-135)*PI/180)*r]
  const arc=(r,d)=>'M'+point(0,r)+' A'+r+' '+r+' 0 '+(d>180?1:0)+' 1 '+point(d,r)
  let svg='<path d="'+arc(68,270)+'" fill="none" stroke="#ffffffb5" stroke-width="2.4"/>'
  for(let i=0;i<=54;i++){
    const a=i*5
    svg+='<path d="M'+point(a,62)+' L'+point(a,i%6?58.8:54)+'" stroke="'+(i>=50?'#ff9579':'#ffffffdf')+'" stroke-width="'+(i%6?1.04:2)+'"/>'
  }
  svg+='<path id="needle" stroke="#74ffea" stroke-linecap="round" stroke-width="4" fill="none"/>'
  $('dial').innerHTML=svg
  let chat=null,choice=0,tree,toastTimer,stationTimer
  const toast=(msg,duration=1920)=>{
    clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false
    $('station').hidden=true;toastTimer=setTimeout(()=>$('toast').hidden=true,duration)
  }
  function choose(i){
    choice=(i+tree.choices.length)%tree.choices.length
    Array.from($('choices').children).forEach((c,j)=>c.classList.toggle('selected',j===choice))
  }
  function talk(person,node,sound){
    chat=person;tree=branch(person,node)
    $('name').textContent=tree.name;$('role').textContent=tree.role;$('line').textContent=tree.text
    $('choices').replaceChildren()
    tree.choices.forEach(([label],i)=>{
      const b=document.createElement('button'),k=document.createElement('kbd');k.textContent=i+1
      b.append(k,label);b.addEventListener('click',()=>dispatch('Digit'+(i+1)))
      b.addEventListener('pointermove',()=>choose(i))
      $('choices').append(b)
    })
    choose(0);$('dialogue').hidden=false;$('overlay').hidden=true;$('prompt').hidden=true;$('toast').hidden=true
    if(tree.key)sound.speak(tree.key,person).catch(()=>toast('Voice unavailable'))
  }
  function reply(key,sound){
    if(!chat)return
    if(['ArrowLeft','ArrowUp','KeyW','KeyA'].includes(key))return choose(choice-1)
    if(['ArrowRight','ArrowDown','KeyS','KeyD'].includes(key))return choose(choice+1)
    const n=Number(key.slice(-1))
    if(key.startsWith('Digit')&&tree.choices[n-1])choose(n-1)
    else if(!['Escape','Enter','KeyE'].includes(key))return
    const node=tree.choices[choice][1]
    if(node===null||key==='Escape'){
      chat=null;sound.stopVoice();$('dialogue').hidden=true
      return true
    }
    talk(chat,node,sound)
  }
  function update(driving,motor,near,person,camera,hidden,cockpit,thirdPerson,flight,action,avatar){
    $('overlay').classList.toggle('inside',driving&&cockpit)
    $('overlay').hidden=hidden||!!chat
    if(!hidden&&!chat){
      $('hint').hidden=flight.aboard
      $('flight').hidden=!flight.aboard
      if(flight.aboard)$('flight').firstElementChild.textContent=flight.status
      const swimming=!driving&&avatar.swim>.28
      $('jump').hidden=driving||!!action.active||avatar.depth>.78
      $('swim').hidden=!swimming
      $('gauge').hidden=!driving;$('look').hidden=driving
      const label=driving?'Camera':thirdPerson?'First person':'Third person'
      const switchView=$('changeCamera')
      if(switchView.lastElementChild.textContent!==label){
        switchView.lastElementChild.textContent=label
        switchView.title=driving?'Switch driving camera (C)':'Switch to '+label.toLowerCase()+' (C)'
        $('look').lastElementChild.textContent=thirdPerson?'Orbit':'Look around'
      }
      $('move').querySelector('span').textContent=driving?'Drive':swimming?'Swim':avatar.depth>.17?'Wade':'Walk'
      for(let o of document.querySelectorAll('.auto'))o.hidden=!driving
      const heli=!driving&&flight.near()
      $('exit').hidden=!driving&&(!near&&!heli||!!action.active)
      $('exit').querySelector('span').textContent=driving?'Exit':heli?'Board helicopter':near?.red?'Drive coupe':'Drive convertible'
      if(driving){
        $('speed').textContent=motor.mph;$('gear').textContent=motor.gear
        $('needle').setAttribute('d',arc(68,clamp(270*motor.rpm/5600,9,270)))
      }
    }
    $('prompt').hidden=!person||!!chat||hidden
    if(!$('prompt').hidden){
      const v=V(person.x,person.seated?1.57:1.993,person.z).project(camera)
      $('prompt').style.left=(v.z>1?50:clamp((v.x+1)*50,10,90))+'%'
      $('prompt').style.top=(v.z>1?68:clamp((1-v.y)*50-8,13,71))+'%'
    }
  }
  function station(title){
    clearTimeout(stationTimer)
    $('station').querySelector('span').textContent=title
    $('station').hidden=false;$('toast').hidden=true
    stationTimer=setTimeout(()=>{$('station').hidden=true},2750)
  }
  for(const [id,key] of [['help','KeyH'],['close','KeyH'],['resume','KeyH'],['sound','KeyM'],['move','KeyH'],['full','Fullscreen'],['look','Look']]){
    $(id).addEventListener('click',e=>{e.currentTarget.blur();dispatch(key)})
  }
  document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>{b.blur();dispatch(b.dataset.key)}))
  return {toast,update,talk,reply,station}
}
