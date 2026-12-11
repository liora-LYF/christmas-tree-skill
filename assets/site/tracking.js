// Coordinates are expressed in display CSS pixels. DPR applies only to backing storage.
import {tracking} from './config.js'
export {tracking}
export function videoTransform(vw,vh,w,h,mirror=true,fit='cover',ax=.5,ay=.5){
 const scale=(fit==='contain'?Math.min:Math.max)(w/vw,h/vh)
 const width=vw*scale,height=vh*scale,x=(w-width)*ax,y=(h-height)*ay
 return {x,y,width,height,project(p){let px=x+p.x*vw*scale;return{x:mirror?w-px:px,y:y+p.y*vh*scale}}}
}
const edges=[[0,1,2,3,4],[0,5,6,7,8],[5,9,13,17,0],[9,10,11,12],[13,14,15,16],[17,18,19,20]]
export function drawPreview(canvas,frame,result,previous,sourceWidth=frame.width,sourceHeight=frame.height,{mirror=true,bones=true}={}){
 const {width:w,height:h}=canvas.getBoundingClientRect()
 if(!w||!h)return
 const dpr=canvas.ownerDocument.defaultView.devicePixelRatio||1,W=Math.round(w*dpr),H=Math.round(h*dpr)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const ctx=canvas.getContext('2d'),transform=videoTransform(sourceWidth,sourceHeight,w,h,mirror)
 ctx.setTransform(W/w,0,0,H/h,0,0);ctx.save();if(mirror){ctx.translate(w,0);ctx.scale(-1,1)}
 ctx.drawImage(frame,transform.x,transform.y,transform.width,transform.height);ctx.restore()
 const next=new Map()
 if(bones)result.landmarks.forEach((hand,i)=>{
  const key=result.handedness[i]?.[0]?.categoryName||i,old=previous.get(key)
  const pts=hand.map((p,j)=>{if(!old)return p
   const d=Math.hypot(old[j].x-p.x,old[j].y-p.y)
   const weight=tracking.smoothing*Math.exp(-d*120)
   return{x:p.x+(old[j].x-p.x)*weight,y:p.y+(old[j].y-p.y)*weight}})
  next.set(key,pts);const points=pts.map(transform.project)
  ctx.strokeStyle='#b4f2c6';ctx.lineWidth=.95
  for(const path of edges){ctx.beginPath();path.forEach((k,n)=>ctx[n?'lineTo':'moveTo'](points[k].x,points[k].y));ctx.stroke()}
  ctx.fillStyle='#fff';for(const p of points){ctx.beginPath();ctx.arc(p.x,p.y,1.35,0,Math.PI*2);ctx.fill()}
 })
 previous.clear();for(const [k,v] of next)previous.set(k,v)
 return {w,h,W,H,dpr,...transform}
}
