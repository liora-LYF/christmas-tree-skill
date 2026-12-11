import {wishes} from './wishes.js'
import {finaleConfig} from './config.js'

// UV describes a cylindrical arc. Both this pass and the tree share the same yaw and projection.
const vs=`
attribute vec2 coord;attribute float row,seed;uniform float yaw,aspect,zoom,forming,sparks,screenH,treeW,treeH;
varying vec2 uv;varying float facing,noise;
void main(){
 float arc=(coord.x-.5)*1.78,theta=arc+yaw,r=2.93*treeW;
 float x=r*sin(theta),z=r*cos(theta);
 float y=((row<.5?3.66:2.38)+(.5-coord.y)*1.06+.18*r*sin(arc))*treeH;
 if(sparks>.5){float loose=1.-forming;x+=loose*.32*sin(seed*82.);y+=loose*.27*cos(seed*41.);z+=loose*.17;}
 float depth=15.6-z;
 gl_Position=vec4(x*3.87*zoom/aspect,(y-2.74-z*.10)*3.87*zoom,depth*.998-.7,depth);
 gl_PointSize=clamp(screenH/500.,1.,3.);uv=vec2(coord.x,(row+coord.y)*.5);facing=15.6*cos(theta)-r;noise=seed;
}`
const fs=`
precision highp float;uniform sampler2D letters;uniform float forming,sparks,opacity;
varying vec2 uv;varying float facing,noise;
void main(){
 if(facing<0.)discard;
 if(sparks>.5){float a=(1.-smoothstep(.0,.5,length(gl_PointCoord-.5)))*sin(3.14159*forming);
 gl_FragColor=vec4(1.,.76,.31,a*opacity);return;}
 vec4 c=texture2D(letters,uv);
 float grain=fract(sin(dot(floor(uv*vec2(768.,256.)),vec2(17.1,41.7)))*341.3);
 c.a*=opacity*smoothstep(0.,5.,facing)*smoothstep(grain*.55,grain*.55+.45,forming);
 if(c.a<.006)discard;gl_FragColor=c;
}`
export function finaleText(gl,program){
 const p=program(vs,fs),uniform=Object.fromEntries('yaw aspect zoom forming sparks screenH treeW treeH letters opacity'.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]))
 const attrs=['coord','row','seed'].map(n=>gl.getAttribLocation(p,n))
 const mesh=gl.createBuffer(),points=gl.createBuffer(),tex=gl.createTexture(),vertices=[]
 for(let row=0;row<2;row++)for(let j=0;j<72;j++){let a=j/72,b=(j+1)/72
 for(let [u,v] of [[a,0],[a,1],[b,1],[a,0],[b,1],[b,0]])vertices.push(u,v,row,0)}
 gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
 let signature='',pointCount=0
 function refresh(screenHeight){
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=600
  const c=sheet.getContext('2d',{willReadFrequently:true})
  for(const [i,key] of ['name','wish'].entries()){
   const text=wishes[key],size=(i?194:228)*wishes[key+'Size']/100
   const font=s=>(i?'650 ':'700 ')+s+'px Inter,"Helvetica Neue","PingFang SC","Noto Sans SC","Alibaba PuHuiTi",sans-serif'
   c.font=font(size);let m=c.measureText(text),scale=Math.min(1,1420/Math.max(1,m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight),238/Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
   c.font=font(size*scale);c.textAlign='center';c.textBaseline='alphabetic';m=c.measureText(text)
   const y=i*300+150+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
   c.fillStyle='#fff';c.fillText(text,768,y)
   const mask=c.getImageData(0,i*300,1536,300).data
   c.clearRect(0,i*300,1536,300)
   const step=Math.max(4,Math.min(12,Math.round(Math.min(size*scale/15,9600/screenHeight))))
   c.font='bold '+step*1.42+'px monospace';c.textAlign='center';c.textBaseline='middle'
   const symbols='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ+#*%'
   c.shadowColor='#ff9c24';c.shadowBlur=step*.46
   for(let cy=step/2|0;cy<300;cy+=step)for(let cx=step/2|0;cx<1536;cx+=step){
    if(mask[(cy*1536+cx)*4+3]<64)continue
    const n=(cx*23+cy*31)%symbols.length
    c.fillStyle=n%5===0?'#ffcb71':'#fff1bd';c.fillText(symbols[n],cx,i*300+cy)
   }
   c.shadowBlur=0
  }
  const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024;atlas.getContext('2d').drawImage(sheet,0,0,2048,1024)
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.generateMipmap(gl.TEXTURE_2D)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,k===gl.TEXTURE_MIN_FILTER?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  const rgba=c.getImageData(0,0,1536,600).data,samples=[]
  for(let y=3;y<600;y+=8)for(let x=3;x<1536;x+=10){let seed=((x*353+y*283)%997)/997;if(seed<.38&&rgba[(y*1536+x)*4+3]>170)samples.push(x/1536,(y%300)/300,Math.floor(y/300),seed)}
  pointCount=samples.length/4;gl.bindBuffer(gl.ARRAY_BUFFER,points);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(samples),gl.STATIC_DRAW)
 }
 function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);attrs.forEach((a,i)=>{if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===0?2:1,gl.FLOAT,false,16,[0,8,12][i])}})}
 return {draw(age,yaw,aspect,h,settings,opacity){
 const sig=JSON.stringify([wishes.name,wishes.wish,wishes.nameSize,wishes.wishSize,h]);if(sig!==signature){refresh(h);signature=sig}
 gl.useProgram(p);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(uniform.letters,2)
 const forming=Math.min(1,age/finaleConfig.reveal)
 for(const [k,v] of Object.entries({forming,opacity,yaw,aspect,screenH:h,treeW:settings.width,treeH:settings.height,zoom:Math.min(1,aspect*.85)}))gl.uniform1f(uniform[k],v)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 for(let copy=0;copy<3;copy++){gl.uniform1f(uniform.yaw,yaw+copy*Math.PI*2/3);
 bind(mesh);gl.uniform1f(uniform.sparks,0);gl.drawArrays(gl.TRIANGLES,0,vertices.length/4)
 if(forming<1){bind(points);gl.uniform1f(uniform.sparks,1);gl.drawArrays(gl.POINTS,0,pointCount)}}
 gl.depthMask(true);gl.disable(gl.BLEND);attrs.forEach(a=>{if(a>=0)gl.disableVertexAttribArray(a)})
 },dispose(){gl.deleteBuffer(mesh);gl.deleteBuffer(points);gl.deleteTexture(tex)}}
}
