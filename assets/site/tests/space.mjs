import assert from 'node:assert/strict'
import {winterScene,ribbonPoint} from '../scene.js'
import {settings,durations} from '../config.js'
const scene=winterScene(settings.layers,settings.turns),boxes=Array.from({length:5},()=>[]),turn=[]
for(let i=0;i<scene.length;i+=11){
 const [x,y,z]=scene.subarray(i,i+3),g=scene[i+9],order=scene[i+10]
 if(g!==4&&g!==5)continue
 const s=g===4?settings.width:1,depth=15.6-z*s
 const p=[960+540*3.87*x*s/depth,540-540*3.87*(y-2.74-z*s*.10)/depth]
 if(g===5)boxes[Math.round(order*5)].push(p)
 else if(order<=1/settings.turns)turn.push(p)
}
const bottom=Math.max(...turn.map(p=>p[1]))
let last=-Infinity
for(const box of boxes){
 const xs=box.map(p=>p[0]),ys=box.map(p=>p[1])
 assert(Math.min(...ys)>bottom+50,'bows need room below the lowest turn')
 assert(Math.min(...xs)>last,'gifts should not occlude each other')
 assert(Math.max(...ys)<1080,'all gifts must fit in frame')
 last=Math.max(...xs)
}
assert(ribbonPoint(0,0,6,4.45)[1]>1.5)
assert.equal(durations.lights,1.5)
console.log('Five visible gift silhouettes; clearance below ribbon:',Math.round(Math.min(...boxes.flat().map(p=>p[1]))-bottom),'pixels at 1080p')
