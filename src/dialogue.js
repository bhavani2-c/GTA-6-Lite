// Each thread has its own second question. The other topics stay available
// so the player can change direction without leaving a conversation.
export const scripts=[
  {role:'Surfer',voice:'Daniel',rate:167,
   hello:'Hey, you caught the best light of the day. Heading down to the water?',
   topics:[
    ['Where should I go first?', 'Grab a coffee across from the Colony. Then take the long way back through the palms.',
      'What’s your order?', 'A double shot over ice. The trick is getting back to the beach before it melts.'],
    ['How are the waves?', 'Small today. Perfect for a longboard if you don’t mind waiting for a set.',
      'Do you surf here every day?', 'Most mornings. My brother says I spend more time checking the water than I do in it.'],
    ['Do you live around here?', 'Three blocks inland. I can tell when the wind changes from the sound of the palms outside my kitchen.',
      'What does it sound like?', 'Like rain on a tin roof. Fooled me twice this week.']
   ]},
  {role:'Visitor',voice:'Karen',rate:174,
   hello:'Oh, hi! I was trying to fit the whole street into one photo.',
   topics:[
    ['Find a good angle?', 'Stand near the low wall and look back at the hotels. The signs come on just as the windows turn gold.',
      'Which sign do you like?', 'The pink letters on the Colony. I think I’ve got twenty pictures of them already.'],
    ['What brought you here?', 'My sister’s getting married. We were supposed to go shopping, but I slipped away.',
      'Does she know?', 'Oh, she’s out here somewhere too. Look for a sun hat bigger than mine.'],
    ['Any plans tonight?', 'Dinner outside, then a walk with my shoes in my hand.',
      'Mind a little sand?', 'I’ll probably be finding it in my suitcase until next summer.']
   ]},
  {role:'Skater',voice:'Samantha',rate:179,
   hello:'Hey! I’m giving my wheels a minute to cool off.',
   topics:[
    ['Where’s the best run?', 'The pink pavement past those benches. It’s smooth enough to glide the whole block.',
      'How do you turn so fast?', 'Look where you want to go. Your shoulders turn first. Your feet figure out the rest.'],
    ['What are you listening to?', 'Old funk records. My aunt made me a mix for the beach.',
      'What’s your favorite part?', 'The bass break. That’s where I try my spins, when nobody’s watching.'],
    ['How long have you skated?', 'Since I was eight. The first time I stopped on purpose, my dad bought me ice cream.',
      'Still get ice cream?', 'Absolutely. Now I’m the one buying.']
   ]},
  {role:'Hotel host',voice:'Daniel',rate:156,
   hello:'Good evening. Looking for a table on the terrace?',
   topics:[
    ['Where would you sit?', 'Take the end table by the flowers. You’ll get the sea breeze and a clear view down the avenue.',
      'What should I try?', 'The snapper, and save room for a slice of key lime pie.'],
    ['Tell me about the hotels.', 'See the ledges above the windows? They shade the glass. Around here we call them eyebrows.',
      'What else should I look for?', 'The railings. A lot of these buildings borrow their curves and chrome from ocean liners.'],
    ['Is it always this quiet?', 'For a little while, yes. There’s a pause between beach towels and dinner jackets.',
      'Do you get a break?', 'In ten minutes. I’m going straight to my favorite bench.']
   ]},
  {role:'Local artist',voice:'Moira',rate:162,
   hello:'Have a look at that sky. I keep running out of the right shade of pink.',
   topics:[
    ['Do you paint here often?', 'Every Thursday. Same spot, same time, completely different colors.',
      'Which color is hardest?', 'The blue in the shadows. It’s halfway to purple before you’ve mixed it.'],
    ['What’s worth seeing?', 'Look at the reflections in the chrome on those old cars. A whole street in one little mirror.',
      'Do you paint cars too?', 'Just the tail fins. They’re lovely little sculptures.'],
    ['What do you love about Miami?', 'The way everyone slows down for a minute when the light goes soft.',
      'Even on a busy day?', 'Especially then. You can almost hear the ocean over the traffic.']
   ]}
]
const roles=[0,1,2,3,4,1,0,4,1,0,4,1,0,2,4,1]
export function branch(person,node='hello'){
  if(person.officer||person.staff){
    const officer=person.officer
    const text=officer?['Afternoon. Looking for the station?','Washington Avenue, on the east side. Come in and speak to the desk officer.','The rescue lookout is on the beach by the Colony. Follow the ramp through the park.']:
      ['Welcome in. Can I help you find something?','The teal prompt shows what’s available. Use X when you get close.','Head toward Ocean Drive and follow the wooden ramp down to the water.']
    return {name:officer?'Officer '+person.id[0].toUpperCase()+person.id.slice(1):'Lou',role:officer?'Beach patrol':'Staff',
      text:text[node==='hello'?0:Number(node)],choices:[[officer?'Where is the station?':'What can I do here?','1'],['How do I get to the beach?','2'],['Thanks, bye.',null]]}
  }
  const index=roles[person.style],script=scripts[index]
  const topic=node==='hello'?-1:Number(node[0])
  const follow=node.endsWith('b')
  let text=topic<0?script.hello:script.topics[topic][follow?3:1]
  const choices=[]
  if(topic>=0&&!follow)choices.push([script.topics[topic][2],topic+'b'])
  script.topics.forEach(([label],i)=>{if(i!==topic)choices.push([label,i+'a'])})
  choices.push(['See you around.',null])
  return {name:person.id[0].toUpperCase()+person.id.slice(1),role:script.role,text,choices,key:index+'-'+node}
}
