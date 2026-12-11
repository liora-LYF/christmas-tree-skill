import {tracking} from './tracking.js'
// Edit this table to remap recognised motions independently of the renderer.
export const mapping={rise:'tree',pinch:'star',circle:'lights',spread:'gifts',heart:'deer',salt:'snow',spreadPalm:'finale'}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// A broad palm silhouette with all fingers extended, independent of mirror direction.
function spreadPalm(h,s){
 const reach=[8,12,16,20].map(k=>distance(h[k],h[0])/Math.max(.001,distance(h[k-2],h[0])))
 return reach.every(r=>r>1.04)&&reach.filter(r=>r>1.13).length>=3
  &&distance(h[4],h[8])>.54*s&&distance(h[4],h[17])>.85*s
  &&distance(h[5],h[17])>.32*s&&distance(h[8],h[20])>.54*s
}
export function recognizer(action,readyForSnow=()=>false,observe=()=>{},readyForFinale=()=>false){
 let history=[],previous=new Map(),lastSeen=0,lastAction=-2000,held='',since=0,latch='',pinchStart=null,owner=''
 let palmArmed=false,neutralSince=null,saltEnded=-Infinity
 return (result,now)=>{
  const finaleReady=readyForFinale()
  const settlingSnow=Number.isFinite(saltEnded)&&readyForSnow()
  if(!finaleReady&&!settlingSnow){neutralSince=null;palmArmed=false;saltEnded=-Infinity}

  const hands=result.landmarks.map((points,i)=>{
   let tag=result.handedness[i]?.[0];if(!tag||tag.score<.55)return null
   let old=now-lastSeen<200?previous.get(tag.categoryName):null
   let h=points.map((p,k)=>old?{x:p.x*.62+old[k].x*.38,y:p.y*.62+old[k].y*.38}:p)
   previous.set(tag.categoryName,h);return h
  }).filter(Boolean)
  // Salt release can itself end in an open hand. Require a separate neutral interval.
  const hand=hands[0]
  const relaxed=hands.length===1&&!spreadPalm(hand,Math.max(.045,distance(hand[0],hand[9])))
  if((finaleReady||settlingSnow)&&now-saltEnded>=180&&(relaxed||!hands.length)){
   neutralSince??=now
   if(now-neutralSince>=55)palmArmed=true
  }else neutralSince=null
  if(!hands.length){pinchStart=null;previous.clear();history=[];held='';latch='';observe('');return}
  const id=result.handedness[0]?.[0]?.categoryName
  if(now-lastSeen>220||id!==owner||hands.length!==1){pinchStart=null;if(hands.length===1)history=[]}
  owner=id;lastSeen=now
  let h=hands[0],s=Math.max(.045,distance(h[0],h[9])), extended=[8,12,16,20].filter(k=>distance(h[k],h[0])>1.16*distance(h[k-2],h[0])).length
  let span=hands[1]?distance(h[9],hands[1][9]):0
  let sample={x:(h[9].x+h[0].x)/2,y:(h[9].y+h[0].y)/2,tip:h[8],span,t:now}
  history=history.filter(v=>now-v.t<1000&&Boolean(v.span)===Boolean(span));history.push(sample)
  let old=history.find(v=>now-v.t<480),dy=sample.y-old.y,dx=sample.x-old.x,gesture=''
  if(hands[1]){
   let b=hands[1],scale=(s+distance(b[0],b[9]))/2
   if(distance(h[8],b[8])<scale*.65&&distance(h[4],b[4])<scale*.65&&Math.abs(h[8].y-h[4].y)>scale*.23)gesture='heart'
   else if(span-old.span>Math.max(.045,s*.85))gesture='spread'
  }else if(finaleReady&&palmArmed&&spreadPalm(h,s)){
   gesture='spreadPalm';pinchStart=null
  }else if(readyForSnow()){
   const gap=Math.max(distance(h[4],h[8]),distance(h[4],h[12]))/s
   const center={x:(h[4].x+h[8].x+h[12].x)/3,y:(h[4].y+h[8].y+h[12].y)/3}
   const directed=center.y>=h[9].y-.48*s
   const bent=[8,12].some(k=>distance(h[k],h[0])<1.38*distance(h[k-2],h[0]))
   if(!directed||pinchStart&&now-pinchStart.time>tracking.saltWindow)pinchStart=null
   if(directed&&bent&&gap<tracking.salt){
    if(!pinchStart)pinchStart={time:now,minimum:gap}
    pinchStart.minimum=Math.min(gap,pinchStart.minimum)
   }else if(pinchStart&&directed&&now-pinchStart.time>=tracking.saltHold&&gap>pinchStart.minimum+tracking.salt*.65){
    gesture='salt';pinchStart=null
   }
  }
   else if(distance(h[4],h[8])<s*.32)gesture='pinch'
  else{
   if(history.length>=7){
    let xs=history.map(p=>p.tip.x),ys=history.map(p=>p.tip.y),w=Math.max(...xs)-Math.min(...xs),ht=Math.max(...ys)-Math.min(...ys)
    let cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,turn=0,prev=null
    for(let p of history){let a=Math.atan2(p.tip.y-cy,p.tip.x-cx);if(prev!==null)turn+=Math.atan2(Math.sin(a-prev),Math.cos(a-prev));prev=a}
    if(w>s*.68&&ht>s*.68&&Math.abs(turn)>5.05)gesture='circle'
   }
   if(!gesture&&extended>=3&&Math.abs(dy)>Math.abs(dx)*1.3&&Math.abs(dy)>Math.max(.035,s*.54))gesture=dy>0?'rise':''
  }
  observe(mapping[gesture]||'')
  if(held!==gesture){held=gesture;since=now}
  if(!gesture)latch=''
  let delay=gesture==='spreadPalm'?tracking.palmHold:['pinch','heart'].includes(gesture)?tracking.confirm:0
  if(gesture&&gesture!==latch&&now-since>=delay&&(gesture==='spreadPalm'||now-lastAction>tracking.cooldown)){
   if(action(mapping[gesture],Math.min(1,Math.abs(dy)*4))!==false){lastAction=now;latch=gesture;if(gesture==='salt'){saltEnded=now;palmArmed=false;neutralSince=null}}
  }
 }
}
export async function startTracking(video,receive,failed){
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera access requires localhost or HTTPS.')
 const stream=await navigator.mediaDevices.getUserMedia({video:{width:480,height:360,facingMode:'user'},audio:false})
 let task,id,worker,stopped=false
 const useVideo=typeof video.requestVideoFrameCallback==='function'
 function stop(){stopped=true;if(useVideo)video.cancelVideoFrameCallback(id);else cancelAnimationFrame(id);stream.getTracks().forEach(t=>t.stop());video.srcObject=null;task?.close();worker?.terminate()}
 try{
 video.srcObject=stream;await video.play()
 async function initLocal(){
 const {FilesetResolver,HandLandmarker}=await import('./vendor/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks('./vendor/wasm')
 task=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./vendor/hand_landmarker.task'},numHands:2,runningMode:'VIDEO',minHandDetectionConfidence:.6,minTrackingConfidence:.55})
 }
 let reply
 if(typeof Worker==='function'&&typeof createImageBitmap==='function'&&typeof OffscreenCanvas==='function'){
  try{
   worker=new Worker(new URL('./hand-worker.js',import.meta.url))
   await new Promise((resolve,reject)=>{worker.onmessage=e=>e.data.ready?resolve():reject(Error(e.data.error));worker.onerror=reject;worker.postMessage({type:'init'})})
   worker.onmessage=e=>{if(e.data.error)reply.reject(Error(e.data.error));else reply.resolve(e.data)}
   worker.onerror=e=>reply?.reject(Error(e.message))
  }catch{worker?.terminate();worker=null}
 }
 if(!worker)await initLocal()
 const frame=document.createElement('canvas'),ctx=frame.getContext('2d',{alpha:false})
 let lastMedia=-1,lastRun=-Infinity,lastTimestamp=-1,runs=0,windowStart=performance.now(),fps=0,busy=false
 function schedule(){id=useVideo?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick)}
 async function tick(now,meta){if(stopped)return
 schedule();if(busy)return
 try{
  const media=meta?.mediaTime??video.currentTime
  if(video.readyState>=2&&media!==lastMedia&&now-lastRun>=1000/tracking.fps-4){
   busy=true;lastRun=now;lastMedia=media
   if(frame.width!==video.videoWidth||frame.height!==video.videoHeight){frame.width=video.videoWidth;frame.height=video.videoHeight}
   ctx.drawImage(video,0,0);const start=performance.now(),stamp=Math.max(start,lastTimestamp+.001);lastTimestamp=stamp
   let result,ms
   if(worker){
    const bitmap=await createImageBitmap(frame)
    if(stopped){bitmap.close();return}
    try{({result,ms}=await new Promise((resolve,reject)=>{reply={resolve,reject};worker.postMessage({frame:bitmap,stamp},[bitmap])}))}
    catch{worker.terminate();worker=null;await initLocal()}
   }
   if(stopped)return
   if(!result){const begin=performance.now();result=task.detectForVideo(frame,stamp);ms=performance.now()-begin}
   if(++runs&&now-windowStart>=1000){fps=runs*1000/(now-windowStart);runs=0;windowStart=now}
   receive(result,stamp,frame,{fps,ms,media,lag:performance.now()-start,backend:worker?'Worker':'主线程'})
  }
 }catch(e){stop();failed(e)}finally{busy=false}}
 schedule();return stop
 }catch(e){stop();throw e}
}
