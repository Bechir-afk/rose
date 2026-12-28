// Parametric shapes adapted from Sxnjiq/formflux, episodes/rose.py (MIT).
import * as T from './vendor/three.module.min.js';
const canvas=document.querySelector('canvas'), button=document.querySelector('button');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
const {sin,cos,PI,pow,abs,exp}=Math;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const vertices=[],faces=[],attributes=[],petals=[];
let seed=231;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function grid(w,h,point){
 const start=vertices.length/3;
 for(let i=0;i<w;i++) for(let j=0;j<h;j++){
  const n=start+i*h+j;
  const [x,y,z,birth,tone,green]=point(i/(w-1),j/(h-1),i,j);
  vertices.push(x,y,z); attributes.push(birth,tone,green,random());
  if(i&&j)faces.push(n-h-1,n-h,n,n-h-1,n,n-1);
 }
}
const H=37;
for(let p=0;p<42;p++){
 const k=p/41, turn=p*PI*(3-Math.sqrt(5));
 grid(27+Math.round(20*k),H,(u,v,i,j)=>{
  const s=u*2-1, a=turn+s*(1.75-.95*k**.7);
  if(!j)petals.push({k,s,dx:sin(a),dz:cos(a),step:(.98+.08*k)*(1-.34*abs(s)**2.8)/H});
  return [0,0,0,1.9+3.3*k**.9+.9*v+.15*abs(s),.06+.46*k*v+.72*smooth(.79,1,v)+.22*abs(s)**6,0];
 });
}
grid(19,115,(u,v)=>{
 const y=-1.95+1.98*v,r=.04+.055*smooth(-.22,.03,y);
 return [.16*sin(1.1*y)+r*sin(2*PI*u),y,.05*cos(1.4*y)-.05+r*cos(2*PI*u),1.8*v,.38,1];
});
for(const [y,a,size,lift] of [[-.78,1.3,.8,.5],[-1.1,-1.25,.88,.46],[-1.45,.7,.62,.62]]){
 grid(64,28,(u,v)=>{
  const s=2*v-1,w=.27*sin(PI*u**.75)**.85*(1+.1*abs((u*11)%1-.5));
  const out=u+.05*abs(s)*(1-u),up=lift*sin(1.9*u)-.62*u**2.6+.3*w*abs(s);
  return [size*(out*sin(a)+s*w*cos(a))+.16*sin(1.1*y),y+size*up,size*(out*cos(a)-s*w*sin(a))+.05*cos(1.4*y)-.05,1.9+.45*y+1.2*u,.34+.46*abs(s)**5+.6*exp(-35*abs(s)),1];
 });
}
for(let i=0;i<5;i++)grid(30,11,(u,v)=>{
 const a=i*2*PI/5+.3,r=.06+.5*u,w=(2*v-1)*.15*sin(PI*(.16+.84*u));
 return [r*sin(a)+w*cos(a),-.08-.1*sin(PI*u)-.22*u*u,r*cos(a)-w*sin(a),1.7+.8*u,.4,1];
});
const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(vertices,3);
geo.setAttribute('position',pos);geo.setAttribute('data',new T.Float32BufferAttribute(attributes,4));
const surface=geo.clone();surface.setAttribute('position',pos);surface.setIndex(faces);
// Integrate each rib from the calyx up to the curled rim.
function bloom(t){
 let n=0;
 const b=.16+.84*smooth(5.6,11.4,t)+.012*sin(1.6*t);
 for(const {k,s,dx,dz,step} of petals){
  const open=smooth(0,.55,b-.45*(1-k)),lean=(.02+.96*k**1.5)*(.2+.8*open);
  const scale=15-10.4*k**.8,lip=(.1+1.65*k)*open*(.55+.75*s*s);
  const shut=.62*Math.sqrt(k)*(1-open),wave=sin(5*s+9*k+.9*t)*k;
  let r=0,y=0;
  for(let j=0;j<H;j++){
   const v=j/(H-1),angle=lean+(1-lean/1.6)*1.45*exp(-v*scale)+smooth(.55,1,v)*lip-shut*smooth(.25,1,v);
   r+=sin(angle)*step;y+=cos(angle)*step;
   const fold=wave*v*v*v,rad=r*(1+.07*s)+.022*fold+.2*k*smooth(0,.3,v)*(1-open);
   pos.setXYZ(n++,rad*dx,y+.03*fold-.1*k,rad*dz);
  }
 }
 pos.needsUpdate=true;
}
// Each WebGL point carries a character from the geometry code.
const atlas=document.createElement('canvas');atlas.width=512;atlas.height=512;
const ctx=atlas.getContext('2d'),letters=(bloom.toString()+grid.toString()).replace(/\s/g,'');
ctx.fillStyle='white';ctx.font='bold 28px monospace';ctx.textAlign='center';
for(let i=0;i<256;i++)ctx.fillText(letters[i%letters.length],(i%16)*32+16,Math.floor(i/16)*32+26);
const uniforms={time:{value:0},size:{value:1},atlas:{value:new T.CanvasTexture(atlas)}};
const vertexShader=`
attribute vec4 data;
uniform float time,size;
varying vec4 info;
void main(){
 float age=time-data.x, seed=data.w;
 vec3 p=position;
 #ifdef GLYPH
 float flight=1.-smoothstep(-.8,.15,age-.25*seed);
 float angle=seed*217.+flight*3.;
 p+=.0035*vec3(sin(seed*477.),cos(seed*813.),sin(seed*617.));
 p+=flight*vec3(cos(angle)*1.25,sin(seed*783.)*.95,sin(angle));
 float wind=step(.984,seed)*smoothstep(7.,15.,time)*fract(seed*3741.);
 p+=wind*vec3(sin(seed*700.+time*.38)*.65,.86+.2*sin(seed*777.+time*.65),cos(seed*315.)*.3);
 gl_PointSize=max(1.6,size*(.78+.43*fract(seed*29.)));
 #endif
 info=vec4(age,data.yzw);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 #ifdef GLYPH
 gl_Position.z-=.00085;
 #endif
}`;
const skin=new T.Mesh(surface,new T.ShaderMaterial({uniforms,vertexShader,side:T.DoubleSide,fragmentShader:`
varying vec4 info;
void main(){
 if(info.x<.18)discard;
 vec3 base=mix(vec3(.20,.003,.07),vec3(.004,.12,.072),info.z);
 gl_FragColor=vec4(base*(.15+.85*info.y)*smoothstep(.18,.6,info.x),1.);
}`}));
const glyphs=new T.Points(geo,new T.ShaderMaterial({uniforms,vertexShader,defines:{GLYPH:1},transparent:true,depthWrite:false,blending:T.AdditiveBlending,fragmentShader:`
uniform sampler2D atlas;
varying vec4 info;
void main(){
 if(info.x<-.78)discard;
 vec2 cell;
 float id=floor(info.w*256.);
 cell=vec2(mod(id,16.),floor(id/16.));
 vec2 uv=gl_PointCoord;
 float ink=texture2D(atlas,vec2((cell.x+uv.x)/16.,1.-(cell.y+uv.y)/16.)).a;
 float glow=.12*max(0.,1.-2.*length(uv-.5));
 float power=clamp(info.y,0.,1.);
 vec3 pink=mix(vec3(.68,.005,.21),vec3(1.,.49,.7),power*power);
 vec3 green=mix(vec3(.005,.23,.13),vec3(.14,.95,.59),power);
 float intensity=(.15+.85*power)*(.45+.85*fract(info.w*397.));
 gl_FragColor=vec4(mix(pink,green,info.z),smoothstep(-.78,.2,info.x)*intensity*(ink+glow)*(1.-.42*info.z));
}`}));
skin.frustumCulled=glyphs.frustumCulled=false;scene.add(skin,glyphs);
// Settle the letters on the same clock as the rose, including pause and resume.
const message=document.querySelector('#message');
const sentence=message.textContent;
message.setAttribute('aria-label',sentence);
message.replaceChildren();
const chars=[], symbols='<>+*{}01/[]#@';
let offset=0;
for(const count of [5,5,6,3]){
 const row=document.createElement('div');
 row.setAttribute('aria-hidden','true');
 const line=sentence.slice(offset).split(' ').slice(0,count).join(' ');
 for(const letter of line){
  const node=document.createElement('span');
  if(line.startsWith('getting')||line.startsWith('more')||offset===25||offset===26)node.className='bright';
  row.append(node);
  chars.push({node,letter,start:3+offset*.087,x:(random()-.5)*9,y:(random()-.5)*10,done:false});
  offset++;
 }
 offset++;
 message.append(row);
}
message.hidden=false;
function reveal(time){
 for(const c of chars){
  if(c.done)continue;
  const k=smooth(c.start,c.start+1.15,time);
  if(k===1){
   c.node.textContent=c.letter;c.node.removeAttribute('style');c.done=true;
  }else if(k>0){
   c.node.textContent=c.letter===' '||k>.82?c.letter:symbols[Math.floor(14*time+c.start*31)%symbols.length];
   c.node.style.opacity=k;
   c.node.style.transform='translate('+c.x*(1-k)+'em,'+c.y*(1-k)+'em) scale('+(.45+.55*k)+')';
  }else if(!c.node.textContent){c.node.textContent=' ';c.node.style.opacity=0}
 }
}
let t=matchMedia('(prefers-reduced-motion: reduce)').matches?15:0;
let raf;
let running=t<15,zoom=1,yaw=0,tilt=0,last=performance.now(),previous=-1;
function draw(){
 reveal(t);
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const span=Math.max(2.78,2.18*h/w)/zoom;
 const aim=-.25-.52*(1-smooth(0,3.6,t))+.18*smooth(2,5,t)*(1-smooth(6,11,t));
 const a=yaw-.55+1.05*smooth(-3,16,t)+.1*sin(.4*t)+.25*smooth(12,20,t)*sin(.24*t);
 const e=clamp(tilt+.12+.38*smooth(3,11,t)+.045*smooth(12,20,t)*sin(.58*t),-1.45,1.45);
 camera.top=span/2;camera.bottom=-span/2;camera.right=span*w/h/2;camera.left=-camera.right;
 camera.position.set(9*sin(a)*cos(e),aim+9*sin(e),9*cos(a)*cos(e));
 camera.lookAt(0,aim,0);camera.updateProjectionMatrix();
 uniforms.size.value=.034*canvas.height/span;uniforms.time.value=t;
 if(previous<0||t<15||t-previous>.065){bloom(t);previous=t}
 renderer.render(scene,camera);
}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw();
}
function frame(now){
 if(!running)return;
 raf=requestAnimationFrame(frame);
 if(now-last<(t>15?32:16))return;
 t+=Math.min(.25,(now-last)/1000);last=now;draw();
}
button.onclick=()=>{
 cancelAnimationFrame(raf);running=!running;button.textContent=running?'Pause':'Play';
 if(running){last=performance.now();raf=requestAnimationFrame(frame)}
};
const fingers=new Map();
function distance(){
 const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);
}
function magnify(f){zoom=clamp(zoom*f,.55,4)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)};
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId);
canvas.onpointermove=e=>{
 const prev=fingers.get(e.pointerId);if(!prev)return;
 const d=fingers.size===2?distance():0;fingers.set(e.pointerId,e);
 if(d)magnify(distance()/d);
 else{yaw-=(e.x-prev.x)*.009;tilt=clamp(tilt+(e.y-prev.y)*.007,-1.6,1.25)}
 draw();
};
canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(exp(-e.deltaY*.001));draw()},{passive:false});
canvas.onkeydown=e=>{
 switch(e.key){
 case 'ArrowLeft':yaw+=.15;break;case 'ArrowRight':yaw-=.15;break;
 case 'ArrowUp':tilt+=.1;break;case 'ArrowDown':tilt-=.1;break;
 case '+':case '=':magnify(1.12);break;case '-':magnify(1/1.12);break;
 case 'Home':zoom=1;yaw=tilt=0;break;default:return;
 }
 e.preventDefault();draw();
};
addEventListener('resize',resize);
resize();document.querySelector('p').remove();button.hidden=false;
button.textContent=running?'Pause':'Play';
document.addEventListener('visibilitychange',()=>{last=performance.now()});
if(running){last=performance.now();raf=requestAnimationFrame(frame)}
