import {Vector3} from 'three'

// Aircraft space. The right hand moves the cyclic, the left raises the collective.
// Use the same grip points for the levers, the pilot's wrists and the rig test.
export const seat=[.419,1.101,-.758]
export const pilotScale=1.035
export function flightControls(){
  const cyclic=new Vector3(),collective=new Vector3()
  function update(bank,pitch,lift){
    cyclic.set(.536-.196*bank,1.24,-1.164+.243*pitch)
    collective.set(.17,1.202+.052*lift,-1.152)
  }
  update(0,0,0)
  return {cyclic,collective,update}
}
