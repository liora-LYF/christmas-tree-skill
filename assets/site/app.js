import {cameraWindow} from './camera-window.js'
import {wishControls} from './wishes.js'
import {beautyControls,previewFrame,closeBeauty} from './beauty.js'
import {stages,sound,durations,duration,timeline,finaleStart,finaleConfig} from './config.js'
import {unlock,refreshAudio,play,recordingTrack,stopAudio,finaleMusic} from './audio.js'
import {renderer,settings} from './renderer.js'
import {startTracking,recognizer} from './gestures.js'
import {controls,gestures} from './controls.js'
import {tracking,drawPreview} from './tracking.js'
const recentHands=new Map()
const $=s=>document.querySelector(s),canvas=$('#world'),video=$('video')
const labels=['数字世界初始化','圣诞树扫描生长','星光与彩带','完整圣诞场景','浪漫飘雪','Christmas Finale']
const actions=stages
let starBurstAge=99,ringAge=0,ornamentAge=0,ornamentProgress=0,ornamentPlayed=false,feedbackAt=0,feedbackMs=null
function ringStart(){ringAge=0;play('ring')}
for(const type of ['pointerdown','keydown'])document.addEventListener(type,unlock,{capture:true})
document.querySelectorAll('[data-sound]').forEach(input=>{input.oninput=()=>{sound[input.dataset.sound]=input.type==='checkbox'?input.checked:+input.value;unlock();refreshAudio()}})
function updateVoices(){
 const input=document.querySelector('[data-sound=voice]')
 input.disabled=!window.speechSynthesis?.getVoices().some(v=>/^zh/i.test(v.lang))
 input.parentElement.title=input.disabled?'此浏览器尚未提供中文语音':'使用本机中文语音'
}
updateVoices();window.speechSynthesis?.addEventListener('voiceschanged',updateVoices)


const target=new Float32Array(6),parts=new Float32Array(6),visual=new Float32Array(6)
let snowLevel=1,auto=false,elapsed=0,stopCamera=null,toastTimer,engine,frame,disposed=false,resetting=false,source='手动操作'
let gestureRotation=false,finaleAge=-1,yaw=0,snowTriggered=false
wishControls()
$('#resumeAudio').onclick=unlock
function finaleReady(){return !resetting&&snowTriggered&&parts.every(v=>v===1)&&ornamentProgress===1}
function enterFinale(fromGesture=false){
 if(finaleAge>=0||!finaleReady())return false
 gestureRotation=fromGesture;finaleAge=0;yaw=0;snowLevel=1;finaleMusic(true);status();return true
}
function leaveFinale(){finaleAge=-1;yaw=0;finaleMusic(false)}
function notice(message){$('output').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('output').textContent='',2500)}
function status(){
 let stage=finaleAge>=0?5:target[5]?4:target[4]||target[3]?3:target[1]||target[2]?2:target[0]?1:0
 $('#stage').textContent=resetting?'字符正在回落':labels[stage];$('#counter').textContent='0'+(stage+1)+' / 06';$('#mode').textContent=auto?'自动演示':source
 let next=target.findIndex(v=>v<1),busy=target.findIndex((v,i)=>v===1&&parts[i]<.96)
 $('#hint').textContent=resetting?'正在回归地面能量环…':finaleAge>=0?'圣诞祝福已开启。':finaleReady()?'撒雪后稍微放松手指，再摊开五指。请让手腕和指尖都入镜。':busy>=0?(auto?'自动演示 · ':'进行中 · ')+gestures[busy][1]:next<0?'正在下雪 · 再次撒动可加密降雪。':(auto?'演示下一步 · ':'下一步 · ')+gestures[next].join('，')
 $('#demo').textContent=auto?'■ 停止演示':'▷ 自动演示'
 Array.from($('#steps').children).forEach((row,i)=>{let state=i===6?(finaleAge>=0?'done':finaleReady()?'next':'wait'):i<6&&target[i]===1&&parts[i]>=.96?'done':(!resetting&&(i===busy||busy<0&&i===next||i>=6))?'next':'wait';row.className=state;row.lastElementChild.textContent=state==='done'?'✓':state==='next'?'·':''})
}
function activate(a,manual=true,amount=1,from='manual'){
 if(a==='finale'){return enterFinale(from==='camera')}
 if(finaleAge>=0&&a!=='reset')return false
 let i=actions.indexOf(a)
 if(from==='camera'&&i<0)return false
 if(from==='camera'&&!(a==='snow'&&parts[4]>=tracking.overlap&&!resetting)&&(resetting||(i!==target.findIndex(v=>v<1)||i>0&&parts[i-1]<tracking.overlap)))return false
 if(manual){auto=false;source=from==='camera'?'手势控制':'手动操作'}
 if(a==='reset'){leaveFinale();snowTriggered=false;if(parts.some(v=>v>.001))play('reset');ornamentPlayed=false;ornamentAge=0;resetting=parts.some(v=>v>.001);target.fill(0);snowLevel=1}
 else if(i>=0){if(resetting)return false;if(a==='snow'){snowTriggered=true}if(a==='snow')snowLevel=from==='camera'?(target[5]?Math.min(1,snowLevel+1/3):1/3):1
 if(!target[i]||a==='snow'){if(i===0&&manual)ringStart();play(a)}
 for(let j=0;j<=i;j++)target[j]=1
 if(from==='camera')feedbackAt=performance.now()}
 status();return true
}
function advance(){let i=target.findIndex(v=>v<1);activate(i<0?'finale':actions[i])}
function previewStage(i){leaveFinale();snowTriggered=i===4;auto=false;resetting=false;source='关键帧预览';let values=[[0,0,0,0,0,0],[.54,0,0,0,0,0],[1,1,1,0,0,0],[1,1,1,1,1,0],[1,1,1,1,1,1]][i];snowLevel=1;ornamentProgress=values[1];ornamentAge=values[1]?99:0;ornamentPlayed=!!values[1];target.set(values);parts.set(values);status()}
controls(previewStage)
$('#peek').onclick=()=>{previewStage(4);enterFinale();$('#playback').hidePopover()}
function startDemo(){activate('reset');auto=true;elapsed=0;if(!resetting)ringStart();status()}
$('#replay').onclick=()=>{startDemo();$('#playback').hidePopover()}
$('#demo').onclick=()=>{if(auto){auto=false;source='手动操作';status();return}startDemo()}
$('#manual').onclick=advance;$('#reset').onclick=()=>activate('reset')
function clean(value){if(value)document.querySelectorAll('[popover]:popover-open').forEach(p=>p.hidePopover());document.body.classList.toggle('clean',value);$('#restore').hidden=!value}
$('#hide').onclick=()=>{notice('按 Esc 或轻点画面恢复');clean(true)};$('#restore').onclick=()=>clean(false)
$('#full').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{notice('当前浏览器不支持全屏。')}}
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'退出全屏':'全屏展示'
let origin,drag=false
canvas.onpointerdown=e=>{origin=[e.clientX,e.clientY];drag=false;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!origin)return;if(Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>5)drag=true;}
canvas.onpointerup=()=>{if(origin&&!drag){if(document.body.classList.contains('clean'))clean(false);else advance()}origin=null}
canvas.onpointercancel=()=>origin=null
document.onkeydown=e=>{if($('dialog').open||e.repeat||e.isComposing||e.target.closest('input,textarea,#wishes'))return
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();advance()}if(/^[1-6]$/.test(e.key))activate(actions[+e.key-1])
 if(e.key==='Escape')clean(false);if(e.key.toLowerCase()==='d')$('dialog').showModal();if(e.key.toLowerCase()==='h')clean(!document.body.classList.contains('clean'))
}
let camGesture='等待手势',candidate='',feedbackUntil=0
let previewMetrics
const detached=cameraWindow(notice)
beautyControls()
function cameraOff(){detached.setActive(false);closeBeauty();previewMetrics=null;$('#beautyBtn').hidden=true;stopCamera?.();stopCamera=null;$('#feed').hidden=true;$('#preview').hidden=true;$('#camera').innerHTML='<i></i> 开启摄像头';$('aside').classList.remove('live');$('#tracking').textContent='摄像头已关闭';recentHands.clear();$('#metrics').textContent='摄像头未开启';camGesture='等待手势';candidate=''}
$('#camera').onclick=async()=>{
 if(stopCamera){cameraOff();return}
 let btn=$('#camera');btn.disabled=true;btn.textContent='正在加载…'
 try{
 const detect=recognizer((a,n)=>{if(auto||finaleAge>=0)return false;let ok=activate(a,true,n,'camera');if(ok){let i=actions.indexOf(a);camGesture=a==='finale'?'单手张开五指':gestures[i]?.[0];feedbackUntil=performance.now()+1600;notice(a==='finale'?'圣诞祝福已开启。':a==='snow'?'已识别：撒雪手势 · '+['轻雪','中雪','密雪'][Math.round(snowLevel*3)-1]:('识别成功 · '+(gestures[i]?.[1])))}return ok},()=>(!auto||finaleAge>=0)&&!resetting&&parts[4]>=tracking.overlap,a=>{candidate=a==='finale'?'单手张开五指':gestures[actions.indexOf(a)]?.[0]||''},()=>finaleAge<0&&finaleReady())
 stopCamera=await startTracking(video,(r,t,frame,stats)=>{detect(r,t);const vw=frame.width,vh=frame.height;previewFrame(frame,r,t,stats,(image,hands)=>{previewMetrics=drawPreview(detached.target(),image,hands,recentHands,vw,vh,detached.options())});const m=previewMetrics;if(m)$('#metrics').textContent='输入 '+frame.width+'×'+frame.height+' · 显示 '+m.w.toFixed(1)+'×'+m.h.toFixed(1)+' · Canvas '+m.W+'×'+m.H+' · DPR '+m.dpr+'\n镜像一次 · 居中 cover · 偏移 '+m.x.toFixed(1)+', '+m.y.toFixed(1)+' CSS px\n推理 '+stats.fps.toFixed(1)+' FPS · 本帧耗时 '+stats.ms.toFixed(1)+' ms · '+stats.backend+' · 取帧至结果 '+stats.lag.toFixed(1)+' ms'+(feedbackMs===null?'':'\n识别接受至首帧提交 '+feedbackMs.toFixed(1)+' ms');$('#tracking').textContent='已开启 · '+r.landmarks.length+' 只手 · '+(auto?'自动演示中':t<feedbackUntil?camGesture:candidate||(finaleReady()?(r.landmarks.length?'稍微放松，再摊开五指':'未看到手，请让整只手入镜'):'等待手势'))},()=>{cameraOff();notice('追踪已停止，可手动推进或自动演示。')})
 if(disposed){cameraOff();return}detached.setActive(true);$('#feed').hidden=false;$('#beautyBtn').hidden=false;$('#preview').hidden=false;$('#preview').textContent='隐藏预览';btn.innerHTML='<i></i> 关闭摄像头';$('aside').classList.add('live')
 }catch(e){cameraOff();notice(e.name==='NotAllowedError'?'摄像头权限未开启，可使用手动操作或自动演示。':'摄像头暂不可用，可使用手动操作或自动演示。')}finally{btn.disabled=false}
}
$('#preview').onclick=()=>{let feed=$('#feed');feed.hidden=!feed.hidden;$('#preview').textContent=feed.hidden?'显示预览':'隐藏预览'}

let last=0,t=0,lastState=''
function draw(ms){let dt=Math.min(.12,(ms-last)/1000||.016);last=ms;t+=dt*settings.speed
 dt*=settings.speed;ringAge+=dt;
 if(resetting&&parts.every(v=>v<.001)){resetting=false;if(auto)ringStart();status()}
 if(auto&&!resetting){elapsed+=dt;const {starts,end}=timeline();starts.forEach((at,i)=>{if(elapsed>=at&&!target[i])activate(actions[i],false)});if(elapsed>=finaleStart()&&finaleAge<0)enterFinale();if(elapsed>=Math.max(end,finaleStart()+finaleConfig.period+1)){if($('#loop').checked)startDemo();else{auto=false;source='演示完成';status()}}}
 starBurstAge+=dt;const starBefore=parts[1];
 for(let i=0;i<6;i++){let diff=target[i]-parts[i];parts[i]+=Math.sign(diff)*Math.min(Math.abs(diff),dt/(diff<0?durations.reset:duration(actions[i])))}
 if(starBefore<1&&parts[1]===1)starBurstAge=0;
 let state=parts.map(v=>v>=.96?1:0).join('')+finaleReady();if(state!==lastState){lastState=state;status()}
 if(target[1]){ornamentAge+=dt;if(ornamentAge>=.09){if(!ornamentPlayed){play('ornaments');ornamentPlayed=true}ornamentProgress=Math.min(1,ornamentProgress+dt/durations.ornaments)}}
 else ornamentProgress=Math.max(0,ornamentProgress-dt/durations.reset)
 for(let i=0;i<6;i++){const u=parts[i];visual[i]=resetting?u:u*(1.32-.32*u)}
 if(finaleAge>=0){
  finaleAge+=dt/settings.speed
  const rotating=Math.max(0,finaleAge-.48),ramp=finaleConfig.acceleration
  const rotationTime=gestureRotation?finaleAge:rotating-ramp*(1-Math.exp(-rotating/ramp))
  yaw=(2*Math.PI/finaleConfig.period)*rotationTime
 }
 engine.draw(t,dt,visual,resetting,snowLevel,ornamentProgress,Math.min(1,ringAge/durations.ring),resetting?0:Math.exp(-starBurstAge*12),finaleAge,yaw)
 if(feedbackAt){feedbackMs=performance.now()-feedbackAt;feedbackAt=0}

 if(recordContext){recordContext.fillStyle='#030c1e';recordContext.fillRect(0,0,recordCanvas.width,recordCanvas.height);recordContext.drawImage(canvas,0,0,recordCanvas.width,recordCanvas.height)}
 frame=requestAnimationFrame(draw)}
function init(){try{engine=renderer(canvas);frame=requestAnimationFrame(draw)}catch(e){$('output').textContent=e.message}}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);notice('Restoring graphics…')});canvas.addEventListener('webglcontextrestored',init)
window.addEventListener('pagehide',()=>{disposed=true;cancelAnimationFrame(frame);cameraOff();stopAudio();engine?.dispose()});window.addEventListener('pageshow',e=>{if(e.persisted){disposed=false;init()}})
init();status()

// Composite the transparent WebGL frame onto a dark field for a UI-free recording.
let recorder,recordCanvas,recordContext
function finishRecording(){if(recorder?.state==='recording')recorder.stop()}
$('#record').onclick=()=>{
 if(recorder?.state==='recording'){finishRecording();return}
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){notice('Recording is unavailable in this browser.');$('dialog').close();return}
 try{
 recordCanvas=document.createElement('canvas');recordCanvas.width=canvas.width;recordCanvas.height=canvas.height
 recordContext=recordCanvas.getContext('2d');let stream=recordCanvas.captureStream(30)
 const audioTrack=recordingTrack();if(audioTrack)stream.addTrack(audioTrack);recorder=new MediaRecorder(stream);let chunks=[]
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());let type=recorder.mimeType,url=URL.createObjectURL(new Blob(chunks,{type}))
 let a=document.createElement('a');a.href=url;a.download='digital-christmas.'+(type.includes('mp4')?'mp4':'webm');a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 recordContext=null;$('#record').textContent='录制纯净画面';notice('Scene recording saved.')}
 recorder.start();$('#record').textContent='保存录制';$('dialog').close();notice('Recording the scene. Press V to save.')
 }catch(e){recordContext=null;notice('Recording unavailable. '+e.message);$('dialog').close()}
}
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='v')finishRecording()})
