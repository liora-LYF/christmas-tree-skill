export const settings={columns:266,glyph:.96,spacing:1.0,brightness:1.27,contrast:1.05,bloom:.78,bloomRadius:1.55,giftLight:1.4,deerLight:1.36,width:1.065,height:1,layers:6,light:-.82,power:1,tint:'#19d96b',night:1,forest:.36,floor:.3,ribbon:1,stars:.65,flake:1,snow:.85,speed:1,green:1,high:.25,starPower:1.12,starBloom:1.24,stripGlow:1.35,turns:4.45,riseSpeed:1,snowSpeed:1}
export const tracking={palmHold:45,fps:30,smoothing:.12,salt:.34,cooldown:290,confirm:105,overlap:.72,saltHold:60,saltWindow:780}
export const durations={ring:.3,tree:1.5,star:.5,ornaments:.6,lights:1.5,gifts:.8,deer:.8,snow:.3,reset:.8}
export const sound={master:true,effects:true,music:true,voice:false,volume:.76,effectsVolume:.76,musicVolume:.27,voiceVolume:.62}
export const stages=['tree','star','lights','gifts','deer','snow']
export function duration(name){return durations[name]/(name==='lights'?settings.riseSpeed:1)}
export function timeline(){
 const starts=[durations.ring+.18]
 const spans=[duration('tree'),Math.max(duration('star'),duration('ornaments')),duration('lights'),duration('gifts'),duration('deer')]
 for(const span of spans)starts.push(starts.at(-1)+span+.12)
 return {starts,end:Math.max(10.8,starts.at(-1)+duration('snow')+1.2)}
}

export const finaleConfig={period:9,reveal:.72,acceleration:.72,nameLimit:20,wishLimit:32,defaults:{name:'送给你',wish:'Merry Christmas',nameSize:100,wishSize:100}}

export function finaleStart(){return timeline().starts.at(-1)+durations.snow+.62}
