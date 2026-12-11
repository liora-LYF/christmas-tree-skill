const defaults={enabled:true,white:20,smooth:30,eye:10,fill:10}
const key='digital-christmas.beauty.v5'
export const beauty={...defaults}
try{
 const saved=JSON.parse(localStorage.getItem(key)||'{}')
 for(const k of Object.keys(defaults)){
  if(k==='enabled'){if(typeof saved[k]==='boolean')beauty[k]=saved[k]}
  else if(Number.isFinite(saved[k]))beauty[k]=Math.max(0,Math.min(100,saved[k]))
 }
}catch{}
let worker,ready=false,pending=null,raw=false,last=-Infinity,cost=30,failed=false,version=0
const status=t=>document.querySelector('#beautyState').textContent=t
function save(){version++;try{localStorage.setItem(key,JSON.stringify(beauty))}catch{}}
export function beautyControls(){
 const panel=document.querySelector('#beautyPanel')
 const inputs=Array.from(panel.querySelectorAll('[data-beauty]'))
 const sync=()=>inputs.forEach(el=>{const k=el.dataset.beauty;if(k==='enabled')el.checked=beauty.enabled;else{el.value=beauty[k];el.nextElementSibling.textContent=beauty[k]+'%'}})
 for(const el of inputs)el.oninput=()=>{const k=el.dataset.beauty;beauty[k]=k==='enabled'?el.checked:+el.value;save();sync()}
 document.querySelector('#beautyReset').onclick=()=>{Object.assign(beauty,defaults);raw=false;compare();save();sync()}
 const button=document.querySelector('#compare')
 function compare(){button.textContent=raw?'返回美颜预览':'查看原始画面';button.setAttribute('aria-pressed',String(raw))}
 button.onclick=()=>{raw=!raw;version++;compare()}
 panel.addEventListener('toggle',()=>{if(!panel.matches(':popover-open')){raw=false;compare()}})
 sync()
}
function fail(){worker?.terminate();worker=null;pending=null;failed=true;status('美颜暂不可用 · 原始预览')}
function init(){
 try{
 worker=new Worker(new URL('./face-worker.js',import.meta.url));worker.onerror=fail
 worker.onmessage=({data})=>{
  if(data.error){fail();return}if(data.ready){ready=true;return}
  const request=pending;pending=null;cost=.8*cost+.2*data.ms
  try{if(request&&request.version===version&&beauty.enabled&&!raw){
   request.paint(data.out,request.hands)
   status(data.face?'自然美颜 · 面部已定位':'原始预览 · 等待面部')
  }}finally{data.out?.close()}
 };worker.postMessage({type:'init'});status('正在加载本地美颜')
 }catch{fail()}
}
export function closeBeauty(){worker?.terminate();worker=null;pending=null;ready=false;failed=false;last=-Infinity;raw=false;version++;status('摄像头已关闭')}
export function previewFrame(frame,result,stamp,stats,paint){
 if(!beauty.enabled||raw||failed){paint(frame,result);if(!failed)status(raw?'原始画面对比':'美颜已关闭');return}
 if(!worker)init()
 if(!ready||failed){paint(frame,result);return}
 const constrained=(stats.fps>0&&stats.fps<22)||cost>65
 if(pending||stamp-last<(constrained?95:42))return
 last=stamp
 const request={version,hands:result,paint},owner=worker;pending=request
 createImageBitmap(frame).then(bitmap=>{
  if(owner!==worker||request!==pending){bitmap.close();return}
  owner.postMessage({frame:bitmap,hands:result.landmarks,stamp,settings:{...beauty},limit:constrained?320:480},[bitmap])
 }).catch(()=>{if(owner===worker)fail()})
}
