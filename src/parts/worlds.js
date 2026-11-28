// VortexLink Foundation — worlds

export const WORLDS={
 space:{name:'Observatorio orbital',sky:'#101b35',floor:'#29384a',objects:[{x:-2,y:0.9,z:9,r:1.35,color:'#d7a56d',kind:'planet'},{x:1.8,y:1.5,z:13,r:1.9,color:'#9cb8dc',kind:'ring'},{x:0,y:-.3,z:4,r:.36,color:'#e1b783',kind:'ball'}]},
 nature:{name:'Valle tranquilo',sky:'#779ba6',floor:'#526e58',objects:[{x:-2,y:.5,z:7,r:1.1,color:'#51745b',kind:'tree'},{x:2,y:.7,z:10,r:1.5,color:'#406751',kind:'tree'},{x:0,y:-.3,z:4,r:.36,color:'#d4ad75',kind:'ball'}]},
 lab:{name:'Laboratorio de profundidad',sky:'#1f3047',floor:'#33465a',objects:[{x:-1.7,y:.4,z:7,r:.85,color:'#82aacf',kind:'cube'},{x:1.6,y:.6,z:10,r:1.25,color:'#baa0d5',kind:'ball'},{x:0,y:-.3,z:4,r:.36,color:'#e1b783',kind:'ball'}]}
};
// Original demonstration worlds, not scientific reconstructions.
WORLDS.cinema={name:'Cine de demostración',sky:'#151e35',floor:'#41384b',objects:[{x:-2,y:.8,z:8,r:1,color:'#7896c7',kind:'cube'},{x:2,y:.8,z:8,r:1,color:'#c09a77',kind:'cube'},{x:0,y:-.3,z:4,r:.36,color:'#e1b783',kind:'ball'}]};
WORLDS.ocean={name:'Acuario de demostración',sky:'#214d65',floor:'#234d54',objects:[{x:-2,y:.7,z:7,r:.9,color:'#56b0b2',kind:'ball'},{x:2,y:1.4,z:10,r:1.2,color:'#86b6cc',kind:'ring'},{x:0,y:-.3,z:4,r:.36,color:'#e1b783',kind:'ball'}]};
for(const w of Object.values(WORLDS)){w.objects.forEach(Object.freeze);Object.freeze(w.objects);Object.freeze(w);}Object.freeze(WORLDS);
