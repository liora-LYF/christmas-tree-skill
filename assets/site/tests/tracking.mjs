import assert from 'node:assert/strict'
import {videoTransform} from '../tracking.js'
import {recognizer} from '../gestures.js'
function hand(x=.5,y=.6,shape='open'){
 let pts=Array.from({length:21},()=>({x,y}))
 for(let finger=0;finger<5;finger++)for(let j=0;j<4;j++)pts[finger*4+j+1]={x:x+(finger-2)*.032,y:y-.04-j*.032}
 if(shape==='fist')for(let k of [8,12,16,20])pts[k]={x:pts[k-2].x,y:y-.035}
 if(shape==='pinch')pts[4]={...pts[8]}
 return pts
}
let sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
run(null,sequence(12,i=>[hand(.5,.7-i*.017)]))
run('tree',sequence(12,i=>[hand(.5,.3+i*.017)]))
run('star',sequence(10,()=>[hand(.5,.6,'pinch')]))
run(null,sequence(22,()=>[hand(.5,.6,'fist')]))
run(null,sequence(12,i=>[hand(.5+i*.016,.6)]))
run('gifts',sequence(12,i=>[hand(.45-i*.012),hand(.55+i*.012)]))
run('deer',sequence(10,()=>{let a=hand(.43),b=hand(.57);a[8]=b[8]={x:.5,y:.34};a[4]=b[4]={x:.5,y:.44};return[a,b]}))
run('lights',sequence(17,i=>{let a=hand();a[8]={x:.5+.095*Math.cos(i*Math.PI/7),y:.4+.095*Math.sin(i*Math.PI/7)};return[a]}))

function run(expected,samples,snow=false){const events=[],detect=recognizer(a=>events.push(a),()=>snow)
 samples.forEach((hands,i)=>detect({landmarks:hands,handedness:hands.map((_,k)=>[{score:1,categoryName:k?'Right':'Left'}])},i*60+100))
 assert.deepEqual(events,expected===null?[]:Array.isArray(expected)?expected:[expected])}
function salty(i,scale=1){
 const h=hand(),gap=i%19<6?.009:.062
 h[4]={x:.52,y:.565};h[8]={x:.52+gap,y:.562};h[12]={x:.52-gap*.85,y:.56}
 return h.map(p=>({x:.5+(p.x-.5)*scale,y:.5+(p.y-.5)*scale}))
}
for(const size of [.65,1,1.8]){
 run(['snow','snow'],sequence(32,i=>[salty(i,size)]),true)
 run(null,sequence(12,()=>[salty(0,size)]),true)
}
run(null,sequence(22,()=>[hand(.5,.6,'fist')]),true)
run('star',sequence(11,()=>[salty(0)]))
run(null,sequence(10,i=>i<3?[salty(0)]:i===3?[]:[salty(8)]),true)
for(const [vw,vh] of [[640,480],[1280,720],[480,640]])
 for(const [w,h] of [[160,120],[111,83],[325,180]])
 for(const dpr of [1,1.5,2,3])for(const fit of ['cover','contain'])for(const mirror of [true,false]){
 const m=videoTransform(vw,vh,w,h,mirror,fit)
 for(const [cx,cy] of [[.5,.5],[.15,.5],[.85,.5],[.5,.14],[.5,.86]])
 for(const radius of [.015,.06])for(let k=0;k<21;k++){
 const x=cx+radius*Math.cos(k),y=cy+radius*Math.sin(k),p=m.project({x,y})
 const sc=(fit==='cover'?Math.max:Math.min)(w/vw,h/vh)
 const X=w/2+(mirror?-1:1)*(x-.5)*vw*sc,Y=h/2+(y-.5)*vh*sc
 assert.ok(Math.hypot(p.x*dpr-X*dpr,p.y*dpr-Y*dpr)<1e-8)
 }}
console.log('Passed gesture sequences and 21-landmark projection checks.')
