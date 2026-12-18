// Injected by capture.cjs, never included in the playable HTML.
function director(){
  const p=walker.avatar,light=filmLight(),birds=seaBirds()
  // Short crossings and strolling pairs behind the shot's subject.
  for(const [x,z,dir,style,speed] of [
    [8.24,-28,1,3,1.16],[7.35,-28,1,7,1.16],[9.62,-58,1,11,1.05],
    [7.2,-32,-1,14,1.31],[-7.62,-18,-1,9,1.06],[-7.53,-55,1,10,1.16],
    [19.04,-39,1,5,1.19],[18.46,-39,1,6,1.19],[19.52,15,-1,8,1.17],
    [-145.28,-121,-1,7,1.14],[-145.99,-121,-1,9,1.14],
    [31.46,-38,1,10,1.18],[30.38,-39,1,6,1.19],[31.31,28,-1,8,1.01]
  ]){
    residents.push({id:'extra',x,z,style,origin:z,progress:0,direction:dir,yaw:dir>0?0:PI,
      stride:style*.48,range:32,speed,height:.97+.015*(style%4),woman:[5,7,8,10,11,14].includes(style),walk:0,talk:0})
  }
  // Use open intervals on the far carriageway for passing traffic.
  const taxi={x:-2.28,z:-58,a:PI,w:.98,d:2.43,style:3,color:0xffbb12,odometer:0,pace:8,speed:8}
  taxi.route=s=>({x:-2.28,z:wrap(s-58),a:PI})
  fleet.cars.push(taxi);fleet.moving.push(taxi)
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
  // Frame boundaries double as musical cues. The two pursuit cameras
  // share one continuous car simulation, as do the four helicopter shots.
  const shots=[
    ['coast',75],['cockpit',75],['door',60],['cafe',45],['friends',33],['skate',57],
    ['colony',60],['coupe',60],['marquee',60],['tail',45],
    ['jump',45],['foot',45],['chase',45],['siren',30],
    ['regatta',78],['strand',72],['swim',75],['sunlit',45],
    ['launch',60],['pilot',60],['flying',30],['horizon',45]
  ]
  const cuts=Object.fromEntries(shots.map(([k,n],i)=>[String(i+1).padStart(2,'0')+'-'+k,n]))
  const run=(fast=false)=>keys={KeyW:true,ShiftLeft:fast}
  const prep=n=>{for(let j=0;j<n;j++)tick()}
  function setup(shot){
    if(action.active)action.key('Escape')
    switch(shot){
      case 'coast':place(2.26,16,0,true);run();prep(36);break
      case 'cockpit':place(2.16,17,0,true);cockpit=true;run();prep(26);break
      case 'door':taxi.z=191;taxi.odometer=249;place(2.83,6.2,0,true);prep(9);transfer=carDoor(car,walker,fleet,true,sound);break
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
      case 'colony':taxi.odometer=0;taxi.z=-58;taxi.pace=8;place(2.15,2,0,true);run();prep(45);break
      case 'coupe':
        taxi.z=244;taxi.odometer=302
        cp.set(4.79,0,-24.2);fleet.park(car);car=coupe;cp=car.root.position;motor=car.motor
        place(-2.32,-61,PI,true);run();prep(38);break
      case 'marquee':place(-149.95,-115,0,true);run();prep(42);break
      case 'tail':place(2.16,4,0,true);run();prep(53);break
      case 'jump':place(14.46,-27,-PI/2);run(true);prep(20);break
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
      case 'siren':break
      case 'regatta':events.report(0);place(-255,-48,PI/2);run();prep(10);break
      case 'strand':place(30.34,1.2,0);run(true);prep(16);break
      case 'swim':place(42,2,-.13);run(true);prep(26);break
      case 'sunlit':keys={KeyW:true};break
      case 'launch':place(25.43,55,-PI/2);flight.board();prep(14);break
      case 'pilot':flight.resetView(true);first=true;run();break
      case 'flying':flight.resetView();run();break
      case 'horizon':keys={KeyW:true};break
    }
  }
  function shoot(name,u){
    light(name,u)
    birds(name,u)
    const focus={coast:[6,.97],cockpit:[3,.35],door:[4.88,.96],cafe:[3.54,1.15],friends:[2.88,1.35],
      skate:[3.38,.98],coupe:[5.32,1.25],tail:[5.5,.71],jump:[3.67,.91],foot:[3.61,.82],chase:[6.68,.85],
      siren:[6.14,1.29],swim:[2.53,.82],sunlit:[2.31,.56],launch:[9.4,.43],flying:[10.1,.38]}
    camera.userData.focus=focus[name]
    const {x,y,z}=flight.pos
    const actor=(dx,h,dz,aim,fov)=>lens(p.x+dx,h,p.z+dz,p.x,aim,p.z,fov)
    const vehicle=(dx,h,dz,aim,fov)=>lens(cp.x+dx,h,cp.z+dz,cp.x,aim,cp.z,fov)
    switch(name){
      case 'coast':vehicle(3.4-2.1*u,.53+.68*u,-5.2-1.36*u,1.03,37+2*u);break
      case 'cockpit':
        camera.rotateY(.11*sin(u*PI-.2))
        camera.rotateX(.049)
        break
      case 'door':vehicle(-5.11+.57*u,1.46+.23*u,2.48-.85*u,.89,40);break
      case 'cafe':actor(2.71+u*.44,1.29,-2.58+1.8*u,1.23,38);break
      case 'friends':lens(10.09+u*.13,1.63,4.66+u*.49,7.19,1.55,5.39,36);break
      case 'skate':{
        const skater=residents.find(n=>n.id==='bri')
        lens(skater.x+2.49-1.63*u,.41+.46*u,skater.z+skater.direction*(2.74+.25*u),skater.x,1.09,skater.z,42,-.032+.032*u);break
      }
      case 'colony':lens(-6.36+6*u,8.89+4*u,-2.96-5.8*u,-7.5+6.68*u,6.61-2.23*u,-16-16*u,48,-.033);break
      case 'coupe':vehicle(-4.53+1.77*u,.39+.51*u,4.7+.45*u,.88,34);break
      case 'marquee':lens(-158.63+u*1.37,1.55+1.43*u,-146.25+u*16.3,-142.56,3.68,-135.8-.62*u,51,.017);break
      case 'tail':vehicle(2.94-2.47*u,1.12+u*1.81,5.76+.95*u,1.04,45);break
      case 'jump':actor(2.79-u*.88,1.05+.27*u,-3.94+.11*u,1.14+.62*p.air,42);break
      case 'foot':actor(3.4,1.23,.86+u*1.1,1.12,46);break
      case 'chase':vehicle(3.45-2*u,.8+.6*u,-7.4+.76*u,.88,36);break
      case 'siren':{
        const q=fleet.units.find(k=>k.alert&&Math.abs(wrap(k.z-cp.z))<34&&Math.abs(k.x-cp.x)<9)
        if(q)lens(q.x+5.76,.61+.53*u,q.z-4.92+u*2.68,q.x,.94,q.z-.29,33,.031)
        else vehicle(3.88,.75,4.9,1.15,45)
        break
      }
      case 'regatta':lens(-262.63+3.32*u,2.51+1.8*u,-41.54-.81*u,-256.73-1.27*u,1.33+.07*u,-50.024-1.39*u,44,-.009);break
      case 'strand':lens(36.3+.77*u,2.02+2.3*u,-7.14-4.44*u,27.89,.76,-2.05-6.26*u,42,.012);break
      case 'swim':actor(1.29+.89*u,-.079+.29*u,-2.28+1.2*u,p.buoy+.11,37);break
      case 'sunlit':actor(-1.04-.38*u,.01-.063*u,1.87+.58*u,p.buoy+.22,35);break
      case 'launch':
        lens(x-7.4-1.41*u,y+1.69+1.46*u,z-7.71+4.28*u,x,y+1.76,z+.84,27.8+4.12*u,.016*u)
        break
      case 'pilot':{
        // Start on the flight controls and tilt up into the sun. The base
        // camera is the game's pilot view, attached to the banking cabin.
        const rise=smoothstep(u,-.13,.84)
        camera.rotateX(-.368+.45*rise)
        camera.rotateY(.139-.166*rise)
        camera.fov=79.5-9*rise
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        break
      }
      case 'flying':
        lens(x+10.7*cos(u*.69-.51),y+2.44+1.02*u,z+10.7*sin(u*.69-.51),x,y+1.901,z+1.11,32.6+2*u,-.034+.05*u)
        break
      case 'horizon':
        lens(x-4.9-3.32*u,y+3.68+u*2.32,z+14.3+12.65*u,x-2.37,y+.99,z-3.69,39)
        break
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
      if(shot==='launch'&&next===30)run()
      if(shot==='pilot'){
        keys.KeyA=(next>=14&&next<18)||(next>=29&&next<33)
        keys.KeyD=next>=19&&next<27
      }
      if(shot==='jump'&&next===6)walker.jump(yaw)
      if(shot==='chase'&&next===27)keys={}
      tick(next===end&&capture?()=>shoot(shot,next/(n-1)):null)
    }
    if(capture)return encode()
  }
  return {cuts,frame,state:()=>[...[p.x,p.z,cp.z,motor.mph].map(v=>Math.round(v*10)/10),action.active?.type,events.police.heat]}
}
