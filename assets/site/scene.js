function radius(y,layers){let max=.04;for(let k=0;k<layers;k++){let t=k/layers,b=.76+4.56*t,h=Math.min(5.48-b,1.72-.5*t)
 if(y>=b-.06&&y<=b+h)max=Math.max(max,2.56*(1-t)**.91*(1-Math.max(0,(y-b)/h))**1.43)}
 return max}
 // Sample neighbouring levels to bridge each projecting hem with a smooth outer path.
export const ribbonBase=1.57,ribbonRise=3.79
export function ribbonPoint(t,edge,layers,turns,depth=0){
 const a=t*Math.PI*2*turns+.70,y=ribbonBase+t*ribbonRise
 // Sweep a conservative envelope over the scalloped hems, including their vertical lift.
 let r=.10
 for(let j=-14;j<=6;j++){const offset=j*.035;r=Math.max(r,radius(y+offset,layers)*1.15-.64*Math.max(0,Math.abs(offset)-.28)+.16)}
 r+=depth+edge*.38
 return [r*Math.cos(a),y+edge,r*Math.sin(a)]
}

// Packed triangles: position, face normal, material colour, animation group/order.
export function winterScene(layers=6,turns=4.45) {
 const data=[],TAU=2*Math.PI
 const forest=[.13,.58,.34],gold=[1,.68,.19],silver=[.8,.88,.96],wood=[.56,.31,.12]
 const colors=[[1,.045,.21],[1,.80,.035],[.10,.32,1],[.01,.85,1],[.13,1,.25],[1,.065,.81]]
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const norm=a=>a.map(v=>v/(Math.hypot(...a)||1)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 function tri(a,b,c,color,g,o=0){let n=norm(cross(sub(b,a),sub(c,a)));for(let p of [a,b,c])data.push(...p,...n,...color,g,o)}
 function quad(a,b,c,d,col,g,o){tri(a,b,c,col,g,o);tri(a,c,d,col,g,o)}
 function surface(fn,rows,cols,c,g,o){for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  let u=i/rows,v=j/cols,U=(i+1)/rows,V=(j+1)/cols
  quad(fn(u,v),fn(U,v),fn(U,V),fn(u,V),typeof c==='function'?c(u,v):c,g,o)
 }}
 function ell(p,r,c,g,o,tilt=0){surface((u,v)=>{let a=(u-.5)*Math.PI,b=v*TAU,x=r[0]*Math.cos(a)*Math.cos(b),y=r[1]*Math.sin(a)
 return[p[0]+x*Math.cos(tilt)-y*Math.sin(tilt),p[1]+x*Math.sin(tilt)+y*Math.cos(tilt),p[2]+r[2]*Math.cos(a)*Math.sin(b)]},10,18,c,g,o)}
 function limb(a,b,r,s,c,g,o){let axis=norm(sub(b,a)),side=norm(cross(axis,Math.abs(axis[1])>.92?[1,0,0]:[0,1,0])),up=cross(axis,side)
 surface((u,v)=>mix(a,b,u).map((x,i)=>x+(r+(s-r)*u)*(side[i]*Math.cos(v*TAU)+up[i]*Math.sin(v*TAU))),1,10,c,g,o)}
 function box(x,y,z,w,h,d,angle,c,o){
 let pts=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(([X,Y,Z])=>[x+X*w*.5*Math.cos(angle)-Z*d*.5*Math.sin(angle),y+Y*h,z+X*w*.5*Math.sin(angle)+Z*d*.5*Math.cos(angle)])
 for(let f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])quad(...f.map(i=>pts[i]),c,5,o)
 }
 // Each overlapping skirt has a concave profile, lobed hem and a closed underside.
 for(let k=0;k<layers;k++){
 let t=k/layers,base=.76+4.56*t,r=2.56*(1-t)**.91,h=Math.min(5.48-base,1.72-.5*t),phase=k*1.83
 function crown(u,v){let a=v*TAU,lobe=Math.cos(a*11+phase),scallop=(.5+.5*lobe)**2
 let radius=r*(1-u)**1.43*(.95+.058*lobe*(1-u)+.025*Math.sin(a*5+phase))
 return[radius*Math.cos(a),base+h*u+(1-u)**3*(.23*scallop+.07*Math.sin(a*4+phase)),radius*Math.sin(a)]}
 surface(crown,9,88,(u,v)=>forest.map(x=>x*(.57+.28*Math.cos(v*TAU*11+phase)+.30*(1-u)+.23*Math.sin(Math.PI*u))),1,k/layers)
 for(let j=0;j<88;j++)tri(crown(0,j/88),[0,base+.15,0],crown(0,(j+1)/88),[.075,.29,.19],1,t)
 }
 limb([0,0,0],[0,1.9,0],.255,.17,wood,1,0)
 // Faceted star, with front ridge and a solid back.
 limb([0,5.46,0],[0,5.80,.04],.052,.07,gold,2,0)
 ell([0,5.48,0],[.078,.078,.078],gold,2,0)
 let sy=5.79
 for(let i=0;i<10;i++){let edge=j=>{let a=Math.PI/2+j*Math.PI/5,r=j%2?.255:.57;return[r*Math.cos(a),sy+r*Math.sin(a),.03]}
 let a=edge(i),b=edge(i+1);tri([0,sy,.21],a,b,i%2?[1,.84,.41]:[1,.61,.14],2,0);tri([0,sy,-.15],b,a,gold,2,0)}
 // Ribbon follows the envelope of all overlapping crowns.
 const ribbon=(t,edge,depth)=>ribbonPoint(t,edge,layers,turns,depth)
 ell([0,0,0],[.17,.15,.16],[1,.94,.66],10,0)
 for(let i=0;i<640;i++){let u=i/640,v=(i+1)/640,c=colors[Math.floor(u*34)%6]
  const section=[[-.09,-.024],[-.09,.024],[.09,.024],[.09,-.024]]
  for(let j=0;j<4;j++){let [e,d]=section[j],[E,D]=section[(j+1)%4]
   let shade=[.64,1,1.30,.70][j]
   quad(ribbon(u,e,d),ribbon(v,e,d),ribbon(v,E,D),ribbon(u,E,D),c.map(k=>k*shade),4,u)}
 }
 for(let i=0;i<30;i++){let t=.03+.87*i/30,y=.77+4.7*t,a=.61+i*2.39996,r=radius(y,layers)+.09,s=.196-.064*t
 ell([r*Math.cos(a),y,r*Math.sin(a)],[s,s*1.08,s],[.96,.078,.14],3,i/30)}
 let gifts=[[-2.57,2.05,.75,-.47,1],[-1.56,2.83,.48,.39,2],[-.57,2.64,.80,-.45,0],[.53,2.91,.54,.48,5],[1.52,2.39,.71,-.42,3]]
 gifts.forEach(([x,z,w,a,idx],i)=>{let o=i/5,c=colors[idx],h=w*.86,ribbonColor=mix(c,[1,1,.91],.84)
 box(x,.01,z,w,h,w*.8,a,c,o);box(x,h*.86,z,w*1.06,h*.17,w*.85,a,c,o)
 box(x,.015,z,w*.24,h*1.04,w*.86,a,ribbonColor,o);box(x,.015,z,w*1.064,h*1.035,w*.14,a,ribbonColor,o)
 for(let sign of [-1,1]){let last=[x,h*1.05,z];for(let j=1;j<=16;j++){let t=j/16*TAU,q=[x+sign*w*.23*(1-Math.cos(t)),h*1.06+w*.17*(1-Math.cos(t))+w*.13*Math.sin(t),z+.045*Math.sin(t)];limb(last,q,w*.061,w*.061,ribbonColor,5,o);last=q}}
 })
 const deer=p=>[3.57+p[0]*1.13,p[1]*1.13,.34+p[2]*1.13]
 let joint=0
 function body(p,r,tilt=0){ell(deer(p),r.map(v=>v*1.13),silver,6,joint,tilt)}
 function bone(p,q,r,s){limb(deer(p),deer(q),r*1.2,s*1.2,silver,6,joint)}
 body([0,1.23,0],[.72,.34,.28],-.055);joint=5;body([-.49,1.65,0],[.23,.58,.21],.35);body([-.69,2.12,0],[.255,.186,.18],.06);body([-.91,2.06,0],[.22,.115,.14],.12);joint=7;body([.65,1.42,0],[.11,.23,.09],-.72)
 for(let side of [-1,1]){joint=6;body([-.56,2.29,side*.12],[.105,.205,.065],-.69)
 for(let rear of [false,true]){let x=rear?.47:-.45,z=side*.175,k=x+(rear?.18:-.045),foot=k+(rear?-.17:.035)+side*.075
 joint=1+Number(rear)*2+Number(side>0);bone([x,1.18,z],[k,.64,z],.13,.071);bone([k,.65,z],[foot,.09,z+.025*side],.075,.047);body([foot-.032,.065,z+.025*side],[.085,.064,.063])}
 joint=5;let last=[-.65,2.23,side*.09]
 for(let j=1;j<=5;j++){let p=[-.69+j*.125,2.26+j*.139,side*(.09+j*.089)]
 bone(last,p,.066-j*.006,.059-j*.007);if(j>1)bone(last,[last[0]-.085,last[1]+.16+j*.022,last[2]+side*.055],.043,.012);last=p}
 }
 // Silhouette forest stays in world space, with its own low-intensity material.
 for(let side of [-1,1])for(let i=0;i<14;i++){let x=side*(3.9+i*.91),z=-4-(i%4)*1.8,h=2.05+(Math.sin(i*65+side)*.5+.5)*2.5
 for(let j=0;j<4;j++){let r=h*.25*(1-j*.21);surface((u,v)=>[x+r*(1-u)*Math.cos(TAU*v),h*(j*.18+u*(.46-j*.028)),z+r*(1-u)*Math.sin(TAU*v)],1,9,[.12,.38,.36],7,0)}}
 // Horizontal rings, projected as ellipses. Group 9 follows the growth front.
 for(let g of [8,9])for(let i=0;i<180;i++){let a=i*TAU/180,b=(i+1)*TAU/180
 let pt=(t,r)=>[r*Math.cos(t),.045,r*Math.sin(t)]
 let c=colors[Math.floor(i/18)%6]
 quad(pt(a,.956),pt(b,.956),pt(b,1.044),pt(a,1.044),c,g,i/180)
 if(g===9)quad(pt(a,1),pt(b,1),[Math.cos(b),.14,Math.sin(b)],[Math.cos(a),.14,Math.sin(a)],c,g,i/180)}
 return new Float32Array(data)
}
