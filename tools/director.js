// Injected by capture.cjs, never included in the playable HTML.
function director(){
  const p=walker.avatar
  function place(x,z,bearing,ride=false){
    keys={};motor.park();driving=ride;cockpit=false;thirdPerson=true
    if(ride){cp.set(x,0,z);car.root.rotation.y=bearing}
    else{walker.reset(x,z,bearing+PI);yaw=bearing;pitch=0;prevAxis='';lastLook=0}
    first=true;mounting=0
  }
  function lens(x,y,z,X,Y,Z,angle,bank=0){
    camera.position.set(x,y,z)
    camera.lookAt(X,Y,Z)
    camera.rotateZ(bank)
    camera.fov=angle
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  const tick=(view=null)=>{
    window.filmFrame=view
    draw(last+1000/30)
  }
  const encode=()=>canvas.toDataURL('image/jpeg',.973)
  // Twenty four cuts at 30 fps. A 120 BPM bar lasts 60 frames.
  const shots=[
    ['coast',75],['cockpit',75],['door',60],['cafe',45],['friends',30],
    ['skate',30],['bench',30],['coupe',45],['market',45],['gym',45],
    ['hotel',30],['house',30],['cinema',30],['jump',45],['foot',45],['chase',75],
    ['marina',45],['beach',45],['fishing',60],['swim',75],['breathe',45],
    ['launch',60],['flying',90],['horizon',45]
  ]
  const cuts=Object.fromEntries(shots.map(([k,n],i)=>[String(i+1).padStart(2,'0')+'-'+k,n]))
  const run=(fast=false)=>keys={KeyW:true,ShiftLeft:fast}
  const prep=n=>{for(let j=0;j<n;j++)tick()}
  function setup(shot){
    if(action.active)action.key('Escape')
    switch(shot){
      case 'coast':place(2.26,16,0,true);run();prep(36);break
      case 'cockpit':place(2.16,17,0,true);cockpit=true;run();prep(26);break
      case 'door':place(2.83,6.2,0,true);prep(9);transfer=carDoor(car,walker,fleet,true,sound);break
      case 'cafe':place(-7.26,-5.91,0);run();prep(11);break
      case 'friends':
        place(7.54,6.08,.52)
        action.key('KeyV')
        residents[0].act.look=.53;residents[0].act.t=-.36
        prep(14);break
      case 'skate':{
        const q=residents.find(n=>n.id==='bri')
        q.progress=6;q.z=q.origin+q.progress;q.direction=1;q.yaw=0
        place(16,-42,0);break
      }
      case 'bench':place(10.89,-45.83,-PI/2);action.key('KeyX');prep(19);break
      case 'coupe':
        fleet.park(car)
        car=coupe;cp=car.root.position;motor=car.motor
        place(-2.32,-62,PI,true);run();prep(45);break
      case 'market':place(-62.91,-5.32,-PI/2);run();prep(8);break
      case 'gym':place(-58.2,-32,-PI/2);action.key('KeyX');prep(8);break
      case 'hotel':place(-60.65,-58.68,-PI/2);run();prep(9);break
      case 'house':place(-215.42,-28.9,-PI/2);action.key('KeyX');prep(22);break
      case 'cinema':place(-132.26,-130.845,-PI/2);run();break
      case 'jump':place(11.7,6,-PI/2);run(true);prep(20);break
      case 'foot':{
        place(7.34,5.92,-PI/2)
        const guard=residents.find(q=>q.id==='river')
        guard.progress=-4;guard.z=guard.origin+guard.progress
        action.key('KeyJ');prep(21)
        run(true);prep(56)
        break
      }
      case 'chase':
        events.report(0);place(2,-156,0,true);prep(5);events.report(1);prep(14)
        run();prep(63);break
      case 'marina':events.report(0);place(-250,-48,PI/2);run();prep(10);break
      case 'beach':place(29.38,16,0);run();prep(12);break
      case 'fishing':place(33.15,-1.45,-PI/2);action.key('KeyX');break
      case 'swim':place(44.3,4,-1.09);run(true);prep(29);break
      case 'breathe':keys={};break
      case 'launch':place(25.43,55,-PI/2);flight.board();prep(14);break
      case 'flying':run();break
      case 'horizon':keys={KeyW:true,Space:true};break
    }
  }
  function shoot(name,u){
    const {x,y,z}=flight.pos
    const actor=(dx,h,dz,aim,fov)=>lens(p.x+dx,h,p.z+dz,p.x,aim,p.z,fov)
    const vehicle=(dx,h,dz,aim,fov)=>lens(cp.x+dx,h,cp.z+dz,cp.x,aim,cp.z,fov)
    switch(name){
      case 'coast':vehicle(4.76-3.43*u,.48+.75*u,-5.63-.91*u,1.02,35+4*u);break
      case 'cockpit':
        camera.rotateY(.11*sin(u*PI-.2))
        camera.rotateX(.049)
        break
      case 'door':vehicle(-5.11+.57*u,1.46+.23*u,2.48-.85*u,.89,40);break
      case 'cafe':actor(2.42+u*.34,1.48,-2.66+.95*u,1.23,42);break
      case 'friends':lens(10.09+u*.13,1.63,4.66+u*.49,7.19,1.55,5.39,36);break
      case 'skate':{
        const skater=residents.find(n=>n.id==='bri')
        lens(skater.x+1.68,1.29-.53*u,skater.z+skater.direction*(3.7-.55*u),skater.x,1.09,skater.z,41);break
      }
      case 'bench':lens(8.98,1.31,-48.4+u*.9,11.6,.91,-45.83,35);break
      case 'coupe':vehicle(-4.8+u*2,.61,5.36+u,1,32);break
      case 'market':actor(-2.67+u*.66,1.7,.41,1.26,52);break
      case 'gym':actor(2.26,.87,2.62-.73*u,1.12,46);break
      case 'hotel':actor(-2.84,1.56,1.05+u*.57,1.13,48);break
      case 'house':lens(-217.41+u*.38,1.29,-31.14,-215.21,1.06,-28.91,43);break
      case 'cinema':lens(-139.24+u*1.49,2.84,-131.66,-118.51,3.76,-135.83,35);break
      case 'jump':actor(-2.72+u*.58,1.19,-3.15+.4*u,1.18+.53*p.air,44);break
      case 'foot':actor(3.4,1.23,.86+u*1.1,1.12,46);break
      case 'chase':vehicle(3.08-1.39*u,1.08+.83*u,-7.33+.96*u,.88,36);break
      case 'marina':actor(3.2,1.65,1.36-.78*u,1.21,45);break
      case 'beach':lens(31.1+u*1.42,1.57-.51*u,15.34-u*3.76,26.2,.61,8.55,49);break
      case 'fishing':lens(30.83-u,1.29,1.76-u*.41,33.92,.65,-2.04,43);break
      case 'swim':actor(-1.21-.94*u,.62-.29*u,-1.86+3.41*u,p.buoy+.08,39);break
      case 'breathe':actor(1.97-.32*u,-.303,-.92+u*.59,-.549,26);break
      case 'launch':lens(x-6.78+u*1.91,y+1.82+u,z-8.8,x,y+1.49,z,44);break
      case 'flying':lens(x+14.7*cos(1.47*u),y+4.51+1.09*u,z+14.7*sin(1.47*u),x,y+.71,z-.87,48);break
      case 'horizon':lens(x-4-u*4,y+3.4+u*2,z+18+u*16,x-1,y+.31,z-3,40);break
    }
  }
  let current='',next=0
  function frame(name,i,n,capture){
    if(name==='heads'){
      const sea=i<3
      place(sea?47:15,6,-PI/2)
      for(let j=0;j<23;j++)tick()
      tick(()=>{
        const y=sea?p.buoy+.15:1.778,a=[-.21,1.33,2.9][i%3]
        lens(p.x+cos(a)*.92,y+.082,p.z+sin(a)*.92,p.x,y,p.z,26)
      })
      return encode()
    }
    const shot=name.slice(3)
    if(current!==name){setup(shot);current=name;next=0}
    const end=i<0?n-1:i
    for(;next<=end;next++){
      if(shot==='jump'&&next===6)walker.jump(yaw)
      if(shot==='chase'&&next===27)keys={}
      tick(next===end&&capture?()=>shoot(shot,next/(n-1)):null)
    }
    if(capture)return encode()
  }
  return {cuts,frame,state:()=>[...[p.x,p.z,cp.z,motor.mph].map(v=>Math.round(v*10)/10),action.active?.type,events.police.heat]}
}
