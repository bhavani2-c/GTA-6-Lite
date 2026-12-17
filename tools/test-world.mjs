import assert from 'node:assert/strict'
import {onBeachRamp,swimLimit,walkBounds,loop} from '../src/layout.js'
import {distance,patrolMap} from '../src/patrol-map.js'
import {immersion,resetWater,floatingBase,waveHeight} from '../src/ocean.js'

const roads=patrolMap(true,[])
const from={x:2,z:-43,a:0},to={x:-72,z:-98}
const route=roads.path(from,to)
assert(route.length>0&&distance(route.at(-1),to)<1,'Cruiser must reach the next avenue')
assert(route.every(p=>roads.passable(p)),'Patrol cut through a building')
assert(!roads.clear(from,to),'Test must require a turn')
const wrapRoute=roads.path({x:2,z:2-loop/2,a:0},{x:2,z:loop/2-2})
assert.equal(wrapRoute.length,5,'The closest avenue crosses the world seam')

const ahead={x:2,z:-69},second={x:2,z:-44,a:0}
const queue=roads.path(from,ahead,[{x:2,z:-55,w:1,d:2,a:0}])
assert(queue.some(p=>p.x<0),'Pass around a parked car')
assert(roads.clear(from,ahead))
roads.path(second,ahead)
assert(!roads.clear(from,ahead,true),'Responder lost its own traffic mask')
assert(roads.clear(second,ahead,true))

const paths=patrolMap(false,[])
const foot=paths.path({x:16,z:12},{x:55,z:12})
const crossing=foot.filter(p=>p.x>=20&&p.x<=21)
assert(crossing.length&&crossing.every(p=>onBeachRamp(p.z)),'Officer must use the ramp')
assert(foot.at(-1).x===34,'Officer must stop on the beach')
const swimmer={scale:1.035,yaw:Math.PI/2,x:31,z:6}
resetWater(swimmer,31,6,0)
let clock=0
function step(x,pace,dt){
  clock+=dt
  const prior=swimmer.swim
  immersion(swimmer,x,6,dt,clock,pace,pace>0,false)
  assert(Number.isFinite(floatingBase(swimmer)))
  assert(Math.abs(prior-swimmer.swim)<.22,'Abrupt change in swim pose')
}
for(let j=0;j<400;j++)step(31+.05*j,2.1,1/60)
assert.equal(swimmer.swim,1)
assert(swimmer.effort>.98)
for(let j=0;j<200;j++){
  step(51,0,1/30)
  assert(Math.abs(swimmer.buoy-waveHeight(51,6,clock))<.14,'Buoyancy diverged')
}
assert(swimmer.effort<.01,'Swimmer should tread water at rest')
for(let j=400;j>=0;j--)step(31+.05*j,1.8,1/60)
assert.equal(swimmer.swim,0)
assert.equal(swimmer.wade,0)
assert(swimmer.wet>0)
for(let j=0;j<960;j++)step(31,0,1/30)
assert.equal(swimmer.wet,0,'Wet clothing should dry')
swimmer.x=swimLimit+12
walkBounds(swimmer)
assert.equal(swimmer.x,swimLimit)
console.log('Patrol routes, traffic avoidance, seawall, buoyancy and shore transitions passed.')
