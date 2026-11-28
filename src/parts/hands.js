// VortexLink Foundation — hands

export function handPose(style,color){return {style:['glove','robot','simple'].includes(style)?style:'glove',color:/^#[0-9a-f]{6}$/i.test(color)?color:'#85b9c6'};}
