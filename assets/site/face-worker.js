let faceTask,filter,analysis,context
self.onmessage=async({data})=>{
 if(data.type==='init'){
  try{
   const {FilesetResolver,FaceLandmarker}=await import('./vendor/vision_bundle.mjs')
   const files=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm',location.href).href)
   faceTask=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./vendor/face_landmarker.task',location.href).href},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.65,minFacePresenceConfidence:.7,minTrackingConfidence:.65})
   filter=(await import('./beauty-filter.js')).beautyFilter()
   self.postMessage({ready:true})
  }catch(e){self.postMessage({error:String(e.message||e)})}
  return
 }
 const {frame,stamp,hands,settings,limit}=data
 try{
  const start=performance.now(),ratio=Math.min(1,limit/Math.max(frame.width,frame.height))
  const w=Math.round(frame.width*ratio),h=Math.round(frame.height*ratio)
  if(!analysis){analysis=new OffscreenCanvas(w,h);context=analysis.getContext('2d',{alpha:false})}
  if(analysis.width!==w||analysis.height!==h){analysis.width=w;analysis.height=h}
  context.drawImage(frame,0,0,w,h)
  const result=faceTask.detectForVideo(analysis,stamp),face=result.faceLandmarks[0]
  const out=face||hands.length?filter(frame,face,hands,settings,limit):frame
  self.postMessage({out,face:!!face,ms:performance.now()-start},[out])
 }catch(e){self.postMessage({error:String(e.message||e)})}finally{frame.close()}
}
