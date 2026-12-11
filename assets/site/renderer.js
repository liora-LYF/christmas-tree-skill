import {wishes} from './wishes.js'
import {finaleText} from './finale-text.js'
import {winterScene,ribbonPoint,ribbonBase,ribbonRise} from './scene.js'
import {settings} from './config.js'
export {settings}
const meshVS=`
attribute vec3 pos,normal,ink;attribute float group,order;
uniform float deerAge,treeYaw,ornaments;uniform vec3 tip;uniform float motes; uniform float aspect,zoom,time,mirror,progress[6],treeW,treeH,ribbon,resetting;
varying vec3 N,C,P;varying float G,O;
void main(){
 vec3 p=pos;float g=group;G=g;O=order;C=ink;P=pos;float f=1.;
 if(g==1.)f=progress[0];if(g==2.)f=progress[1];if(g==3.)f=ornaments;if(g==4.)f=progress[2];if(g==5.)f=progress[3];if(g==6.)f=progress[4];
 if(g==9.&&(progress[0]<.003||progress[0]>.996))f=0.;
 if(g==10.){float q=progress[2];if(q<=0.||q>=1.||resetting>.5)f=0.;p=tip+pos*(1.-smoothstep(.975,1.,q));}
 if(f<=.0001||(mirror>0.&&(g>6.))){gl_Position=vec4(2,2,2,1);return;}
 if(g==4.)p.y=(p.y-(${ribbonBase}+order*${ribbonRise}))*ribbon+${ribbonBase}+order*${ribbonRise};
 if(g==8.){float a=.13*time;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz*(2.83+.085*sin(time*1.25));}
 if(g==9.){p.y=5.54*progress[0]+pos.y;p.xz*=max(.16,2.72*(1.-progress[0])+.06);}
 if(g<=4.||g==9.||g==10.){p.xz*=treeW;p.y*=treeH;}
 if(g>=3.&&g<=6.&&g!=4.){float build=smoothstep(0.,1.,f);float loose=1.-build;
 p.xz+=loose*vec2(sin(pos.y*7.+order*21.),cos(pos.x*5.+order*19.))*(g==4.?.28:.86);
 p.y+=loose*(g==6.?-.32:.24);}
 if(g==6.){
  float walk=smoothstep(0.,2.45,deerAge), phase=walk*12.56637;
  float stride=smoothstep(0.,.09,walk)*(1.-smoothstep(.89,1.,walk));
  float idle=smoothstep(2.9,3.5,deerAge), breath=.018*idle*sin(deerAge*1.7);
  float bodyShift=.018*stride*cos(phase*2.)+breath;
  if(order>=1.&&order<=4.){
   float leg=clamp(1.-pos.y/1.33,0.,1.), a=phase+((order==2.||order==3.)?3.14159:0.);
   p.x+=leg*.18/3.14159*asin(clamp(sin(a),-1.,1.));
   p.y+=leg*(.14*max(0.,-cos(a))*stride);
   p.x+=sin(3.14159*leg)*(.075*max(0.,-cos(a))*stride);
   bodyShift*=1.-leg;
  }
  if(order>=5.&&order<=6.){
   float neck=smoothstep(1.45,2.38,pos.y),nod=.045*stride*sin(phase)+idle*.04*sin(deerAge*1.3);
   p.y+=neck*nod;p.z+=neck*idle*.065*sin(deerAge*.85);
   if(order==6.)p.z+=.028*idle*sin(9.*deerAge)*pow(max(0.,sin(deerAge)),8.);
  }
  if(order==7.)p.z+=.07*sin(deerAge*4.)*smoothstep(1.45,1.8,pos.y);
  p.x+=.72*(1.-walk);p.y+=bodyShift;
 }
 if(resetting>.5&&g<=6.){float loose=1.-f;p.xz*=1.-loose*.54;p.y-=loose*max(.0,p.y)*.64;}
 if(motes>.5){
 float seed=fract(sin(dot(pos,vec3(53.1,91.7,17.4)))*413.79);
 bool scanning=g==1.&&progress[0]>.001&&progress[0]<.999&&pos.y>5.54*f&&pos.y<5.54*f+.48;
 bool assembly=g>=3.&&g<=6.&&f>.002&&f<.998;
 bool falling=resetting>.5&&g<=6.&&f>.01&&f<.995;
 if((!scanning&&!assembly&&!falling)||seed>.16){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;return;}
 float loose=1.-f,phase=seed*45.+time;
 p.xz+=vec2(cos(phase),sin(phase))*loose*(.45+seed);
 if(falling){p.y=max(.06,p.y-loose*(1.3+seed));}else if(scanning){p.y+=seed*.3;}else{p.y+=loose*seed*.8;}
 }
 gl_PointSize=1.;

 if(mirror>.5){p.y=-p.y*.52;p.x+=.02*sin(time+p.y*19.);}
 N=normal;
 if((g>=1.&&g<=4.)||g==10.){mat2 turn=mat2(cos(treeYaw),-sin(treeYaw),sin(treeYaw),cos(treeYaw));p.xz=turn*p.xz;N.xz=turn*N.xz;}
 float z=15.6-p.z,scale=3.87*zoom;
 gl_Position=vec4(p.x*scale/aspect,(p.y-2.74-p.z*.10)*scale,z*.998-.7,z);
}`
const meshFS=`
precision highp float;varying vec3 N,C,P;varying float G,O;
uniform float motes;uniform float time,mirror,progress[6],light,power,forest,contrast,resetting,giftLight,deerLight,ornaments,ring,green,high,starPower,stripGlow;uniform vec3 tint;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 if(motes>.5){gl_FragColor=vec4(C*.42,.55);return;}float g=G,f=1.;vec3 n=normalize(N);if(dot(n,vec3(0.,.15,1.))<0.)n=-n;
 float diffuse=max(0.,dot(n,normalize(vec3(light,.98,.72))));
 float l=clamp((.29+power*.87*diffuse-.5)*contrast+.5,.14,1.45);
 vec3 c=C*l;float glowTag=.52;
 if(g==1.){
 if(P.y>5.55*progress[0])discard;
 if(C.g>C.r){float grain=.07*sin(P.y*21.+atan(P.z,P.x)*5.);
 c=mix(vec3(.018,.17,.075),tint,clamp((l-.38)*1.67+grain,0.,1.));
 float h=smoothstep(.96-high,.99,l+grain*.65);
 c=mix(c,vec3(.13,1.,.23),h*.72);c*=(.58+.8*C.g);
 float spark=hash(floor(gl_FragCoord.xy));float lit=h*smoothstep(1.-high-.09,1.-high+.09,spark);
 c+=lit*green*vec3(.69,.63,.015)*(.87+.13*sin(time*1.1+spark*63.));glowTag+=lit*.25;}
 f=progress[0];}
 if(g==2.){f=progress[1];
 float path=length(P.xy-vec2(0.,5.79));
 bool stem=abs(P.x)<.081&&P.y<5.79;
 float arrival=stem?clamp((P.y-5.48)/.31,0.,1.)*.19:.17+.80*path/.57;
 if(f+.035<arrival)discard;
 c=mix(vec3(1.,.65,.11),vec3(1.,.96,.78),.17+.78*diffuse)*starPower;glowTag=.99;}
 if(g==3.){f=clamp((ornaments-O*.62)/.38,0.,1.);c+=vec3(.73,.47,.35)*pow(diffuse,16.);}
 if(g==4.){if(O>progress[2])discard;float gap=progress[2]-O;
 float head=exp(-gap*95.)*(1.-smoothstep(.97,1.,progress[2]));
 float flow=pow(.5+.5*cos(O*52.-time*2.7),5.);
 c=mix(C*(.60+.37*diffuse+.23*stripGlow+.29*flow),vec3(1.,.98,.78),head*.92);glowTag=.89+head*.07;}
 if(g==5.)f=clamp((progress[3]-O*.45)/.55,0.,1.);
 if(g==6.)f=progress[4];
 if(g>=3.&&g<=6.&&g!=4.&&hash(floor(gl_FragCoord.xy))>smoothstep(0.,.9,f))discard;
 if(resetting>.5&&g==1.&&hash(floor(gl_FragCoord.xy))>sqrt(f))discard;
 if(g==5.){c=C*(.46+.82*diffuse)*giftLight;glowTag=.71+.05*diffuse;}
 if(g==6.){c=mix(vec3(.46,.58,.73),vec3(1.),.19+.81*diffuse)*deerLight;glowTag=.73;}
 if(g==3.){c+=vec3(.24,.008,.036);glowTag=.74;}
 if(g==10.){c=mix(vec3(1.,.98,.76),.58+.42*cos(vec3(0.,2.,4.)+progress[2]*45.),.32);glowTag=.96;}
 if(g==7.)c=C*(.55+.35*diffuse)*forest;
 if(g==8.)c=C*(.72+.16*sin(time*1.6+O*24.))*(1.-.83*progress[0])*ring;
 if(g==9.)c=mix(C,vec3(.85,1.,.82),.22);
 if(mirror>.5)c*=.31*exp(-max(P.y,0.)*.78);
 gl_FragColor=vec4(c*.45,mirror>.5?.16:(g==9.?.89:glowTag));
}`
const screenVS='attribute vec2 corner;varying vec2 uv;void main(){uv=corner*.5+.5;gl_Position=vec4(corner,0,1);}'
const screenFS=`
precision highp float;
varying vec2 uv;uniform sampler2D scene,atlas;
uniform vec2 grid,screen;uniform float time,glyph,spacing,brightness,bloom,night,stars,floorD,flake,snow,fall,snowSpeed,starBloom,starOn,starY,stripGlow,green,bloomRadius,flash;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float field(vec2 p,float pitch,float r,float density){
 vec2 a=p/pitch,id=floor(a),v=fract(a);float seed=hash(id);
 vec2 center=.12+.76*vec2(hash(id+7.),hash(id+41.));return step(seed,density)*(1.-smoothstep(r*.35,r,length(v-center)*pitch))*(.4+.6*hash(id+11.));}
float snowLayer(vec2 px,float pitch,float depth){
 float band=floor(px.x/pitch);
 vec2 p=px+vec2(sin(time*.65+band*2.+depth)*pitch*.085,time*snowSpeed*(26.+depth*26.)*(.7+hash(vec2(band,depth))*.7));
 return field(p+depth*137.,pitch,(.72+depth*.48)*flake,snow*fall*.86);}
void main(){
 vec2 cell=floor(uv*grid),cellUV=(cell+.5)/grid,px=uv*screen;
 vec4 s=texture2D(scene,cellUV);float seed=hash(cell);
 vec3 bg=mix(vec3(.014,.033,.082),vec3(.054,.10,.172),exp(-length((uv-vec2(.5,.32))*vec2(1.4,2.))*2.))*night;
 float star=field(px,22.,1.32,stars)*(.72+.28*sin(time*.8+hash(floor(px/22.))*41.));
 bg+=vec3(.57,.73,.96)*star*smoothstep(.15,.45,uv.y);
 vec2 local=(fract(uv*grid)-.5)*vec2(1.,-1.)/(glyph/spacing)+.5;
 float ground=step(uv.y,.31)*step(seed,floorD*.4)*(1.-smoothstep(.02,.32,uv.y));
 vec3 ink=s.rgb/.45;float lum=dot(ink,vec3(.26,.56,.18));float ch;
 if(s.a<.01){ink=mix(vec3(.12,.23,.27),vec3(.42,.34,.19),seed)*ground;ch=floor(seed*4.);}
 else {ch=clamp(floor(3.+lum*12.+seed*5.),2.,19.);}
 float mask=texture2D(atlas,(vec2(mod(ch,10.),floor(ch/10.))+clamp(local,0.,1.))/vec2(10.,2.)).a;
 if(any(lessThan(local,vec2(0)))||any(greaterThan(local,vec2(1))))mask=0.;
 vec3 color=bg+ink*(.12+mask*brightness);
 // Decode emissive headroom separately from the sharp glyph core.
 vec3 glow=vec3(0.);float weight=0.;
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
  vec2 tap=vec2(float(i),float(j));float w=exp(-dot(tap,tap)*.47);
  vec4 nb=texture2D(scene,uv+tap*bloomRadius/grid);
  float energy=smoothstep(.55,.79,nb.a)*mix(.66,1.45,smoothstep(.81,.96,nb.a));
  glow+=w*energy*nb.rgb/.45;weight+=w;
 }
 color+=glow/weight*bloom*.57;
 vec2 d=(uv-vec2(.5,starY))*vec2(screen.x/screen.y,1.);
 float r=length(d),halo=exp(-r*r/.00155);
 float rays=exp(-abs(d.x)*1080.-abs(d.y)*68.)+exp(-abs(d.y)*1250.-abs(d.x)*78.);
 float dust=field(px+vec2(2.*sin(time*.42),-time*2.),15.,1.4,.24)*exp(-pow((r-.038)/.019,2.));
 float burstAngle=atan(d.y,d.x);
 float sparks=pow(max(0.,cos(13.*burstAngle+.5*sin(5.*burstAngle))),22.)*exp(-pow((r-(.035+.046*(1.-flash)))/.0024,2.))*flash;
 color+=vec3(1.,.82,.39)*sparks;
 color+=vec3(1.,.65,.16)*starBloom*starOn*((.32+.46*flash)*halo+(.54+.7*flash)*rays+.95*dust);
 float k=screen.y/1080.;vec2 base=px/max(.68,k);
 float snowDot=0.;if(fall>.001)snowDot=snowLayer(base,25.,.45)*(1.-step(.25,s.a))+snowLayer(base,30.,1.15)*(1.-.62*step(.25,s.a))+snowLayer(base,37.,2.);
 color=mix(color,vec3(.96,.98,1.),min(.95,snowDot*min(1.,fall*4.)));
 gl_FragColor=vec4(color,1.);
}`
export function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false})
 if(!gl)throw Error('请开启浏览器硬件加速以使用 WebGL。')
 const resources=[]
 function program(v,f){const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));resources.push(()=>gl.deleteProgram(p));return p}
 const mesh=program(meshVS,meshFS),screenProg=program(screenVS,screenFS)
 function locations(p,keys){return Object.fromEntries(keys.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]))}
 let m=locations(mesh,'deerAge treeYaw ornaments ring giftLight deerLight tip green high starPower stripGlow motes aspect zoom time mirror progress treeW treeH ribbon resetting light power forest contrast tint'),s=locations(screenProg,'bloomRadius flash grid screen time glyph spacing brightness bloom night stars floorD flake snow fall snowSpeed starBloom starOn starY stripGlow green scene atlas')
 function buffer(){let b=gl.createBuffer();resources.push(()=>gl.deleteBuffer(b));return b}
 const geo=buffer(),full=buffer();gl.bindBuffer(gl.ARRAY_BUFFER,full);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 function texture(filter){let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter);for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);resources.push(()=>gl.deleteTexture(t));return t}
 const target=texture(gl.LINEAR),atlas=texture(gl.LINEAR),sheet=document.createElement('canvas');sheet.width=320;sheet.height=96
 let ctx=sheet.getContext('2d');ctx.font='bold 42px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white'
 Array.from('.:-=+*0123456789#%@8').forEach((ch,i)=>ctx.fillText(ch,(i%10+.5)*32,(Math.floor(i/10)+.53)*48))
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet)
 const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();resources.push(()=>{gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth)})
 const attrs=['pos','normal','ink','group','order'].map(k=>gl.getAttribLocation(mesh,k)),corner=gl.getAttribLocation(screenProg,'corner')
 const greeting=finaleText(gl,program);resources.push(()=>greeting.dispose())
 let rows=0,cols=0,layers=0,count=0
 let deerAge=0, textOpacity=0, textAge=0
 return {draw(time,dt,parts,resetting=false,snowLevel=1,ornaments=parts[1],ring=1,flash=0,age=-1,yaw=0){let v=settings,aspect=innerWidth/innerHeight,ratio=Math.min(devicePixelRatio,1.6),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 let cx=Math.round(v.columns*Math.min(1,aspect/1.45)),cy=Math.max(12,Math.round(cx/aspect*.69))
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,target);gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 if(cx!==cols||cy!==rows){cols=cx;rows=cy;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,cols,rows);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0)}
 gl.bindBuffer(gl.ARRAY_BUFFER,geo);if(layers!==v.layers+v.turns*100){layers=v.layers+v.turns*100;let a=winterScene(v.layers,v.turns);count=a.length/11;gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW)}
 gl.viewport(0,0,cols,rows);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(mesh)
 let off=0;attrs.forEach((a,i)=>{let n=i<3?3:1;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,44,off);off+=n*4})
 deerAge=parts[4]>=1?deerAge+dt:0
 for(let [k,val] of Object.entries({deerAge,treeYaw:yaw,ornaments,ring,giftLight:v.giftLight,deerLight:v.deerLight,green:v.green,high:v.high,starPower:v.starPower,stripGlow:v.stripGlow,aspect,zoom:Math.min(1,aspect*.85),time,treeW:v.width,treeH:v.height,ribbon:v.ribbon,resetting:+resetting,light:v.light,power:v.power,forest:v.forest,contrast:v.contrast}))gl.uniform1f(m[k],val)
 gl.uniform3fv(m.tip,ribbonPoint(parts[2],0,v.layers,v.turns));gl.uniform3fv(m.tint,[1,3,5].map(i=>parseInt(v.tint.slice(i,i+2),16)/255));gl.uniform1fv(m.progress,parts)
 gl.uniform1f(m.motes,0);for(let reflected of [1,0]){gl.uniform1f(m.mirror,reflected);gl.drawArrays(gl.TRIANGLES,0,count)}
 if(resetting||parts.some(v=>v>.001&&v<.999)){gl.uniform1f(m.motes,1);gl.drawArrays(gl.POINTS,0,count)}
 attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.useProgram(screenProg)
 gl.bindBuffer(gl.ARRAY_BUFFER,full);gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(s.scene,0);gl.uniform1i(s.atlas,1);gl.uniform2f(s.grid,cols,rows);gl.uniform2f(s.screen,w,h)
 for(let [k,val] of Object.entries({bloomRadius:v.bloomRadius,flash,time,snowSpeed:v.snowSpeed,starBloom:v.starBloom,starOn:parts[1]**2,starY:.5+(5.79*v.height-2.74)*3.87*Math.min(1,aspect*.85)/31.2,stripGlow:v.stripGlow,green:v.green,glyph:v.glyph,spacing:v.spacing,brightness:v.brightness,bloom:v.bloom,night:v.night,stars:v.stars,floorD:v.floor,flake:v.flake,snow:v.snow*snowLevel,fall:parts[5]}))gl.uniform1f(s[k],val)
 gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(corner)
 if(age<0){textOpacity=0;textAge=0}
 else if(wishes.visible){textOpacity=Math.min(1,textOpacity+dt/.20);textAge+=dt}
 else{textOpacity=Math.max(0,textOpacity-dt/.18);if(!textOpacity)textAge=0}
 if(age>=0&&textOpacity>0){
  // Rebuild the opaque depth at display resolution so sharp text can pass behind the tree.
  gl.useProgram(mesh);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.colorMask(false,false,false,false)
  gl.bindBuffer(gl.ARRAY_BUFFER,geo);let offset=0
  attrs.forEach((a,i)=>{let n=i<3?3:1;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,44,offset);offset+=n*4})
  gl.uniform1f(m.motes,0);gl.uniform1f(m.mirror,0);gl.drawArrays(gl.TRIANGLES,0,count)
  attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.colorMask(true,true,true,true)
  greeting.draw(textAge,yaw,aspect,h,v,textOpacity);gl.disable(gl.DEPTH_TEST)
 }
 },dispose(){resources.forEach(f=>f())}}
}
