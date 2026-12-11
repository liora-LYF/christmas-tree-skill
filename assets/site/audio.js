import {sound,settings,duration,stages,timeline,finaleStart} from './config.js'

const lines=['唤醒圣诞树。','点亮星光。','缠绕彩色灯带。','打开圣诞惊喜。','召唤冬日驯鹿。','撒下浪漫的雪。']
const melody=[76,0,83,79,78,0,74,0,71,78,81,0,79,0,74,0,76,0,79,86,83,0,78,0,74,0,81,78,76,0,71,0]
// Traditional tune in G, arranged here for celesta and a quiet sustained bass.
const carol=[
 [62,1],[67,1],[67,.5],[69,.5],[67,.5],[66,.5],[64,1],[64,1],[64,1],
 [69,1],[69,.5],[71,.5],[69,.5],[67,.5],[66,1],[62,1],[62,1],
 [71,1],[71,.5],[72,.5],[71,.5],[69,.5],[67,1],[64,1],[62,.5],[62,.5],
 [64,1],[69,1],[66,1],[67,2],
 [62,1],[67,1],[67,1],[67,1],[66,2],[66,1],[67,1],[66,1],[64,1],[62,2],
 [69,1],[71,1],[69,1],[67,1],[74,1],[62,1],[62,.5],[62,.5],[64,1],[69,1],[66,1],[67,2]
]
const carolBeat=.39
const hz=n=>440*2**((n-69)/12)
class Score {
 constructor(ctx){
  this.ctx=ctx
  const gain=(v,out)=>{let n=ctx.createGain();n.gain.value=v;n.connect(out);return n}
  this.master=gain(1,ctx.destination)
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-8;limiter.ratio.value=8;limiter.knee.value=4;limiter.attack.value=.003;limiter.release.value=.12
  limiter.connect(this.master)
  const mix=gain(2.8,limiter)
  this.effects=gain(1,mix);this.music=gain(1,mix);this.duck=gain(1,this.music);this.ambient=gain(1,this.duck);this.festive=gain(0,this.music)
  const echo=ctx.createDelay();echo.delayTime.value=.092
  const send=gain(.14,echo);echo.connect(this.effects);this.echo=send
  this.refresh()
 }
 refresh(){
  const t=this.ctx.currentTime
  for(const [node,level] of [[this.master,sound.master?sound.volume:0],[this.effects,sound.effects?sound.effectsVolume:0],[this.music,sound.music?sound.musicVolume:0]]){
   node.gain.setTargetAtTime(level,t,.035)
  }
 }
 note(at,f,len,amp,{end=f,wave='sine',pan=0,sweep=0,music=false,attack=.006}={}){
  const c=this.ctx,osc=c.createOscillator(),env=c.createGain(),sp=c.createStereoPanner()
  osc.type=wave;osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(end,at+len)
  env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(amp,at+Math.min(len*.22,attack));env.gain.exponentialRampToValueAtTime(.0001,at+len)
  sp.pan.setValueAtTime(pan,at)
  if(sweep){for(let i=1;i<=32;i++)sp.pan.linearRampToValueAtTime(.8*Math.sin(i/32*Math.PI*2*sweep),at+len*i/32)}
  osc.connect(env);env.connect(sp);sp.connect(music==='carol'?this.festive:music?this.ambient:this.effects);if(!music)sp.connect(this.echo)
  osc.start(at);osc.stop(at+len+.005);osc.onended=()=>{osc.disconnect();env.disconnect();sp.disconnect()}
 }
 bell(t,f,d,v,pan=0,music=false){
  this.note(t,f,d,v,{pan,music});this.note(t,f*2.71,d*.45,v*.17,{pan,music});this.note(t,f*4.06,d*.22,v*.075,{pan,music})
 }
 event(id,t=this.ctx.currentTime,len=duration(id)/settings.speed){
  if(!sound.effects)return
  const n=(f,end,amp,wave='sine',extra={})=>this.note(t,f,len,amp,{end,wave,...extra})
  const run=(notes,span,decay,volume)=>notes.forEach((v,i)=>this.bell(t+len*span*i/notes.length,hz(v),len*decay,volume,.43*Math.sin(i*2.1)))
  this.duck.gain.cancelScheduledValues(t);this.duck.gain.setTargetAtTime(.52,t,.025);this.duck.gain.setTargetAtTime(1,t+len*.8,.25)
  switch(id){
   case 'ring':n(90,240,.26,'triangle');this.bell(t+.035,660,len*.75,.09);break
   case 'tree':run([55,62,67,71,74,79,83,86],.92,.34,.105);n(100,320,.10,'sine',{attack:.12});break
   case 'star':this.bell(t,990,len*.5,.055);this.bell(t+len,1320,len,.22);this.bell(t+len+.025,1978,len*.88,.095);break
   case 'ornaments':run([86,90,93,95],.88,.36,.075);break
   case 'lights':n(260,1280,.13,'triangle',{sweep:settings.turns,attack:.035});run([74,78,81,85,90],.94,.26,.07);break
   case 'gifts':run([72,79,81,84,88],.85,.40,.13);for(let i=0;i<5;i++)this.note(t+i*len*.16,440,.085,.10,{end:175});break
   case 'deer':[71,78,83].forEach((v,i)=>this.note(t+i*.035,hz(v),len*.89,.105,{attack:.075,pan:(i-1)*.35}));this.bell(t+.09,1568,len*.7,.07);break
   case 'snow':run([95,102,97,106,100,109],.87,.52,.058);break
   case 'reset':n(720,68,.19,'triangle');run([79,74,67,59],.78,.35,.085);break
  }
 }
 switchMusic(on,t){
  for(const [bus,v] of [[this.ambient,on?0:1],[this.festive,on?1:0]]){
   bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(v,t,.045)
  }
 }
 carolNote(i,t){
  let [pitch,beats]=carol[i%carol.length],d=beats*carolBeat
  this.bell(t,hz(pitch+12),d*1.18,.27,-.08,'carol')
  if(beats>=1){this.note(t,hz(pitch),d*.95,.10,{attack:.035,music:'carol',pan:.22})
   if(i%3===0)this.note(t,hz(pitch-12),d*1.45,.065,{attack:.065,music:'carol',pan:-.23})}
  return d
 }
 beat(index,t){
  const note=melody[index%melody.length]
  if(note)this.bell(t,hz(note),.95,.108,Math.sin(index*.7)*.4,true)
  if(index%8===0)this.note(t,hz([48,55,52,50][Math.floor(index/8)%4]),2.15,.07,{music:true,attack:.23})
 }
}
let score,timer,beat=0,next=0,celebrating=false
export function finaleMusic(on){if(on===celebrating)return;celebrating=on;beat=0;if(score){next=score.ctx.currentTime;score.switchMusic(on,next);if(on&&sound.effects)score.bell(next,1760,.32,.09)}}
export function unlock(){
 try{
  if(!score){const C=window.AudioContext||window.webkitAudioContext;if(!C){document.querySelector('#resumeAudio').hidden=false;return}
   score=new Score(new C({latencyHint:'interactive'}));score.capture=score.ctx.createMediaStreamDestination();score.master.connect(score.capture);score.switchMusic(celebrating,score.ctx.currentTime)
   timer=setInterval(()=>{if(score.ctx.state!=='running')return;const now=score.ctx.currentTime;next=Math.max(next,now);while(next<now+.12){if(celebrating){next+=score.carolNote(beat++,next)}else{if(sound.music&&sound.master)score.beat(beat,next);beat++;next+=.37}}},70)
  }
  if(score.ctx.state!=='running'){document.querySelector('#resumeAudio').hidden=false;score.ctx.resume().then(()=>{document.querySelector('#resumeAudio').hidden=score?.ctx.state==='running'}).catch(()=>{document.querySelector('#resumeAudio').hidden=false})}
 }catch{/* Animation remains available on devices without audio output. */}
}
export function refreshAudio(){score?.refresh();if(!sound.voice||!sound.master)window.speechSynthesis?.cancel()}
export function play(id){
 score?.event(id)
 const i=stages.indexOf(id),synth=window.speechSynthesis
 if(id==='reset')synth?.cancel()
 if(i<0||!sound.master||!sound.voice||!synth)return
 const voice=synth.getVoices().find(v=>/^zh/i.test(v.lang))
 if(!voice)return
 synth.cancel();let u=new SpeechSynthesisUtterance(lines[i]);u.voice=voice;u.lang=voice.lang;u.volume=sound.volume*sound.voiceVolume;u.rate=1.08;synth.speak(u)
}
export const recordingTrack=()=>score?.capture.stream.getAudioTracks()[0]?.clone()
export function stopAudio(){clearInterval(timer);window.speechSynthesis?.cancel();score?.ctx.close().catch(()=>{});score=null;beat=0;next=0}
// Offline render uses precisely the same instruments, mix and cue times as the page.
export async function demoAudio(seconds){
 const ctx=new OfflineAudioContext(2,Math.ceil(seconds*48000),48000),mix=new Score(ctx),{starts}=timeline()
 const finaleAt=finaleStart()/settings.speed
 for(let i=0;i*.37<Math.min(seconds,finaleAt);i++)mix.beat(i,i*.37)
 if(finaleAt<seconds){mix.switchMusic(true,finaleAt);mix.bell(finaleAt,1760,.32,.09);let pos=finaleAt,i=0;while(pos<seconds)pos+=mix.carolNote(i++,pos)}
 mix.event('ring',0);stages.forEach((id,i)=>{const t=starts[i]/settings.speed;mix.event(id,t);if(id==='star')mix.event('ornaments',t+.09/settings.speed)})
 mix.master.gain.setTargetAtTime(0,seconds-.17,.04)
 return ctx.startRendering()
}
