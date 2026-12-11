// The mask and image use the original, unmirrored video coordinate system.
const oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
const features=[
 [33,160,158,133,153,144],[362,385,387,263,373,380],
 [70,63,105,66,107,55,65,52,53,46],[336,296,334,293,300,276,283,282,295,285],
 [61,40,37,0,267,270,291,321,314,17,84,91],[98,97,2,326,327,294,278,344,440,275,45,220,115,48,64]
]
function hull(points){
 const p=[...points].sort((a,b)=>a.x-b.x||a.y-b.y)
 const half=arr=>{const out=[];for(const c of arr){while(out.length>=2){const a=out.at(-2),b=out.at(-1);if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>0)break;out.pop()}out.push(c)}return out.slice(0,-1)}
 return [...half(p),...half(p.reverse())]
}
const vertex='attribute vec2 position;varying vec2 uv;void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position,0.,1.);}'
const fragment=`
precision highp float;
varying vec2 uv;uniform sampler2D image,mask;uniform vec2 dims;uniform vec3 leftEye,rightEye;
uniform vec4 amounts;uniform float radius,feather;
vec2 eye(vec2 p,vec3 region){vec2 delta=(p-region.xy)*dims;float d=length(delta)/max(1.,region.z);
 return region.xy+(p-region.xy)*(1.-.12*amounts.z*(1.-smoothstep(0.,1.,d))*step(.1,region.z));}
float luminance(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec4 m=texture2D(mask,uv);vec2 p=m.g>.025?uv:eye(eye(uv,leftEye),rightEye);
 vec3 c=texture2D(image,p).rgb,avg=c;float weights=1.;
 float y=luminance(c);
 // Two broad chroma bands reject neutral fabric, blue shadows and saturated red lips.
 float cb=(c.b-y)*.564,cr=(c.r-y)*.713;
 float chroma=smoothstep(-.025,.035,cr)*(1.-smoothstep(.16,.26,cr))
             *(1.-smoothstep(.005,.065,cb))*smoothstep(-.22,-.14,cb);
 float region=m.b*2.,textureMask=m.r;
 for(int i=0;i<8;i++){
  float a=float(i)*.785398;vec2 dir=vec2(cos(a),sin(a));
  region+=texture2D(mask,uv+dir*feather/dims).b;
  vec2 q=p+dir*radius/dims;
  vec3 tap=texture2D(image,q).rgb,delta=tap-c;
  float w=exp(-dot(delta,delta)*245.)*texture2D(mask,q).r;
  avg+=tap*w;weights+=w;
 }
 float skin=chroma*smoothstep(.05,.65,region*.1);
 // Smooth only the luminance residual, preserving chroma and most fine texture.
 float detail=luminance(avg/weights)-y;
 c*=1.+clamp(detail,-.035,.035)*textureMask*skin*amounts.y*.53/max(.07,y);
 // A shared midtone gain preserves RGB ratios and protects both shadow and highlight detail.
 float mid=smoothstep(.045,.28,y)*(1.-smoothstep(.62,.94,y));
 float gain=skin*mid*(amounts.x*.115+amounts.w*.085*(1.-smoothstep(.24,.72,y)));
 c*=1.+gain;
 gl_FragColor=vec4(c,1.);
}`
export function beautyFilter(){
 const surface=new OffscreenCanvas(2,2),gl=surface.getContext('webgl',{alpha:false,antialias:false})
 if(!gl)throw Error('预览美颜需要 WebGL')
 const program=gl.createProgram()
 for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
 const u=Object.fromEntries('image mask dims leftEye rightEye amounts radius feather'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]))
 const textures=[0,1].map(i=>{let t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t})
 const mask=new OffscreenCanvas(2,2),ctx=mask.getContext('2d',{alpha:false})
 return (frame,face,hands,settings,limit)=>{
  const scale=Math.min(1,limit/Math.max(frame.width,frame.height)),w=Math.round(frame.width*scale),h=Math.round(frame.height*scale)
  if(surface.width!==w||surface.height!==h){surface.width=mask.width=w;surface.height=mask.height=h}
  const pt=i=>face[i],span=face?Math.hypot((pt(454).x-pt(234).x)*w,(pt(454).y-pt(234).y)*h):w*.25
  function shape(points,color,stroke=0){
   ctx.beginPath();points.forEach((v,i)=>ctx[i?'lineTo':'moveTo'](v.x*w,v.y*h));ctx.closePath()
   ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineWidth=stroke;ctx.stroke()}
  }
  ctx.fillStyle='black';ctx.fillRect(0,0,w,h)
  if(face){
   // Soft anatomical support for both ears and the neck, followed by a chroma test per pixel.
   const chin=pt(152),brow=pt(10),jaw=[pt(132),pt(172),pt(397),pt(361)]
   const lower=p=>({x:p.x+(chin.x-brow.x)*.52,y:p.y+(chin.y-brow.y)*.52})
   shape([jaw[0],jaw[3],lower(jaw[2]),lower(jaw[1])],'blue')
   shape(oval.map(pt),'blue',span*.22)
   shape(oval.map(pt),'magenta')
   for(const f of features)shape(f.map(pt),'blue',Math.max(2,span*.035))
  }
  const handShapes=hands.map(hull)
  for(const polygon of handShapes)shape(polygon,'lime',Math.max(3,span*.055))
  for(const hand of hands){
   shape([0,1,5,9,13,17].map(i=>hand[i]),'cyan')
   const palm=Math.hypot((hand[0].x-hand[9].x)*w,(hand[0].y-hand[9].y)*h)
   ctx.strokeStyle='cyan';ctx.lineJoin=ctx.lineCap='round';ctx.lineWidth=Math.max(2,palm*.18)
   for(const base of [1,5,9,13,17]){ctx.beginPath();hand.slice(base,base+4).forEach((v,i)=>ctx[i?'lineTo':'moveTo'](v.x*w,v.y*h));ctx.stroke()}
  }
  function eye(a,b,upper,lower){
   if(!face)return [0,0,0]
   const cx=(pt(a).x+pt(b).x)/2,cy=(pt(a).y+pt(b).y)/2
   const width=Math.hypot((pt(a).x-pt(b).x)*w,(pt(a).y-pt(b).y)*h)
   const open=Math.hypot((pt(upper).x-pt(lower).x)*w,(pt(upper).y-pt(lower).y)*h)/Math.max(1,width)
   const blocked=handShapes.some(poly=>{const x=poly.map(v=>v.x*w),y=poly.map(v=>v.y*h),pad=width*.8
    return cx*w>=Math.min(...x)-pad&&cx*w<=Math.max(...x)+pad&&cy*h>=Math.min(...y)-pad&&cy*h<=Math.max(...y)+pad})
   return [cx,cy,blocked||open<.11||width<span*.095?0:width*.85]
  }
  gl.viewport(0,0,w,h)
  ;[frame,mask].forEach((src,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)})
  gl.uniform1i(u.image,0);gl.uniform1i(u.mask,1);gl.uniform2f(u.dims,w,h);gl.uniform3fv(u.leftEye,eye(33,133,159,145));gl.uniform3fv(u.rightEye,eye(362,263,386,374))
  gl.uniform4fv(u.amounts,[settings.white,settings.smooth,settings.eye,settings.fill].map(v=>v/100));gl.uniform1f(u.feather,Math.max(2.,span*.055));gl.uniform1f(u.radius,Math.max(1.2,Math.min(4,span*.018)))
  gl.drawArrays(gl.TRIANGLES,0,3);return surface.transferToImageBitmap()
 }
}
