// Both windows display the output of the same capture and inference pipeline.
export function cameraWindow(notice){
 const by=id=>document.getElementById(id)
 const open=by('detach'),pin=by('pin'),preview=by('preview'),feed=by('feed')
 let win=null,output=null,active=false,previouslyHidden=false,generation=0
 function restore(){
  win=null;output=null;feed.hidden=!active||previouslyHidden
  preview.hidden=!active;open.hidden=!active;pin.hidden=!active||!window.documentPictureInPicture
 }
 function mount(child){
  if(!child){notice('请允许本站打开弹窗，再点击独立摄像头窗口。');return}
  win=child;previouslyHidden=feed.hidden;feed.hidden=true;preview.hidden=true;pin.hidden=true
  const d=child.document;d.title='独立摄像头窗口'
  d.body.innerHTML='<main><canvas></canvas></main><section><select aria-label="画幅"><option value="16/9">16:9 横版</option><option value="3/4">3:4 竖版</option><option value="1/1">1:1 方形</option></select><label><input name="mirror" type="checkbox" checked>镜像</label><label><input name="bones" type="checkbox" checked>骨骼</label><button id="size">默认尺寸</button><button id="clean">纯净画面 · H 恢复</button><details><summary>美颜</summary></details></section>'
  const style=d.createElement('style');style.textContent='*{box-sizing:border-box}body{margin:0;background:#000;color:white;font:14px system-ui}main{position:absolute;inset:0;display:grid;place-items:center}canvas{width:min(100vw,calc(100vh * var(--ratio,1.77778)));aspect-ratio:var(--ratio,1.77778);display:block}section{position:absolute;bottom:8px;left:8px;right:8px;padding:8px;background:#12201de6;border-radius:8px}button,select,label,summary{margin:3px}details label{display:inline-block}';d.head.append(style)
  output=d.querySelector('canvas')
  const select=d.querySelector('select')
  select.onchange=()=>{const [w,h]=select.value.split('/').map(Number);d.body.style.setProperty('--ratio',w/h)}
  d.querySelector('#size').onclick=()=>{select.selectedIndex=0;select.onchange();child.resizeTo(720,405+child.outerHeight-child.innerHeight)}
  for(const el of document.querySelectorAll('[data-beauty]')){
   const label=el.parentElement.cloneNode(true),input=label.querySelector('input')
   input.value=el.value;input.checked=el.checked;d.querySelector('details').append(label)
   input.oninput=()=>{el.value=input.value;el.checked=input.checked;el.dispatchEvent(new Event('input'));if(input.nextElementSibling)input.nextElementSibling.textContent=el.value+'%'}
   el.addEventListener('input',()=>{input.value=el.value;input.checked=el.checked;if(input.nextElementSibling)input.nextElementSibling.textContent=el.value+'%'},{signal:controller.signal})
  }
  const bar=d.querySelector('section');d.querySelector('#clean').onclick=()=>bar.hidden=true
  child.onkeydown=e=>{if(e.key.toLowerCase()==='h'||e.key==='Escape')bar.hidden=e.key==='Escape'?false:!bar.hidden}
  child.addEventListener('pagehide',()=>{if(win===child){controller.abort();restore()}},{once:true})
 }
 let controller
 async function launch(pip){
  if(win&&!win.closed){win.focus();return}
  const token=++generation
  try{
   let child=pip?await window.documentPictureInPicture.requestWindow({width:720,height:405}):window.open('','christmasCamera','popup,width=720,height=405')
   if(token!==generation||!active){child?.close();return}
   controller=new AbortController();mount(child)
  }catch{notice('请使用「独立摄像头窗口」打开普通浏览器窗口。')}
 }
 open.onclick=()=>launch(false);pin.onclick=()=>launch(true)
 return {setActive(value){active=value;if(!value){generation++;controller?.abort();win?.close();previouslyHidden=false}restore()},target(){return output||by('bones')},options(){return output?{mirror:win.document.querySelector('[name=mirror]').checked,bones:win.document.querySelector('[name=bones]').checked}:{}}}
}
