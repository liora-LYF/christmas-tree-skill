import assert from 'node:assert/strict'
import {recognizer} from '../gestures.js'
import {fitInput} from '../wishes.js'
import {finaleStart,timeline} from '../config.js'
function pose(shape,mirror=false){
 const h=Array.from({length:21},()=>({x:.5,y:.6}))
 for(let j=0;j<5;j++)for(let k=0;k<4;k++)h[1+4*j+k]={x:.43+j*.034,y:.54-k*.034}
 h[3]={x:.43,y:.495};h[4]={x:.477,y:.415};h[8]={x:.482,y:.409}
 if(shape==='heart'||shape==='salt')for(const i of [12,16,20])h[i]={x:h[i].x,y:.553}
 if(shape==='salt')h[12]={...h[8]}
 if(shape==='open'){h[4]={x:.34,y:.49};h[8]={x:.44,y:.40};h[20]={x:.60,y:.42}}
 return h.map(p=>({x:mirror?1-p.x:p.x,y:p.y}))
}
function events(shape,ready,frames=12,mirror=false,neutral=true){
 const found=[],r=recognizer(a=>found.push(a),()=>true,()=>{},()=>ready)
 if(neutral)for(let i=0;i<8;i++)r({landmarks:[],handedness:[]},i*33-300)
 for(let i=0;i<frames;i++)r({landmarks:[pose(shape,mirror)],handedness:[[{score:1,categoryName:mirror?'Left':'Right'}]]},i*33)
 return found
}
assert.deepEqual(events('open',true),['finale'])
assert.deepEqual(events('open',true,3),['finale'])
assert.deepEqual(events('open',true,12,true),['finale'])
for(const e of [events('open',false),events('heart',true),events('pinch',true),events('salt',true),events('open',true,2)])assert(!e.includes('finale'))
assert.deepEqual(events('open',true,90,false,false),[])
const actions=[]
let ready=false,time=0
const detect=recognizer(a=>{actions.push(a);if(a==='snow')ready=true},()=>true,()=>{},()=>ready)
function send(h,n){for(let i=0;i<n;i++)detect({landmarks:[h],handedness:[[{score:1,categoryName:'Left'}]]},time+=33)}
const salt=pose('salt')
for(const k of [4,8,12])salt[k]={x:.5,y:.55}
send(salt,10)
const release=structuredClone(salt);release[8].x+=.09
send(release,3);send(pose('open'),65)
assert.deepEqual(actions,['snow'])
// The user can simply relax the thumb while the other fingers stay extended.
send(pose('pinch'),10);send(pose('open'),20)
assert.deepEqual(actions,['snow','finale'])
assert.equal(fitInput('长'.repeat(18),20).text,'长'.repeat(10))
assert.equal(fitInput('X'.repeat(36),32).text.length,32)
assert.equal(fitInput('送给你 A',20).count,8)
assert(finaleStart()>timeline().starts.at(-1))
console.log('Finale gate, left/right open palms, holds, pinch/salt exclusions and text limits passed.')
