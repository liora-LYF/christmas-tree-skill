// Classic worker keeps Emscripten's importScripts loader available.
let landmarker
self.onmessage=async({data})=>{
 try{
  if(data.type==='init'){
   const {FilesetResolver,HandLandmarker}=await import('./vendor/vision_bundle.mjs')
   const files=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm',location.href).href)
   landmarker=await HandLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:new URL('./vendor/hand_landmarker.task',location.href).href},
    runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minTrackingConfidence:.55})
   self.postMessage({ready:true});return
  }
  const start=performance.now()
  try{const result=landmarker.detectForVideo(data.frame,data.stamp)
   self.postMessage({result,ms:performance.now()-start})}finally{data.frame.close()}
 }catch(e){self.postMessage({error:String(e.message||e)})}
}
