import type {Vital} from '../../api/types'
import { useEffect, useRef, useImperativeHandle, type RefObject } from 'react'

// An original, fixed atlas mesh; the replay never changes this geometry.
type Ring = [y:number, x:number, rx:number, rz:number, z?:number]
type Point = [number, number, number]
// All dimensions are illustrative atlas coordinates. Lighting never depends on a vital value.
const vertices: number[] = []
const segments = 36
let material = 0
function shell(rings:Ring[], side=1) {
  const levels=rings.map(([y,x,rx,rz,z=0])=>Array.from({length:segments},(_,i):Point=>{
    const a=i*2*Math.PI/segments
    return [side*x+rx*Math.cos(a),y,z+rz*Math.sin(a)]
  }))
  const emit=(j:number,i:number)=>{
    const p=levels[j][i], above=levels[Math.max(0,j-1)][i], below=levels[Math.min(levels.length-1,j+1)][i]
    const prev=levels[j][(i+segments-1)%segments], next=levels[j][(i+1)%segments]
    const u=below.map((v,k)=>v-above[k]), v=next.map((n,k)=>n-prev[k])
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const length=Math.hypot(...normal)||1
    vertices.push(...p,...normal.map(n=>n/length),material)
  }
  for(let j=1;j<levels.length;j++) for(let i=0;i<segments;i++){
    const k=(i+1)%segments
    emit(j-1,i);emit(j,i);emit(j,k)
    emit(j-1,i);emit(j,k);emit(j-1,k)
  }
}
shell([[7,0,1,1],[10,0,8,9],[16,0,13,13],[25,0,14,15],[32,0,12,13,1],[39,0,8,10,2],[41,0,4,5,2]])
shell([[34,0,7,7],[43,0,8,8],[48,0,13,9]])
shell([[44,0,9,8],[49,0,23,11],[55,0,28,13],[65,0,26,16],[77,0,24,16],[90,0,21,14],[101,0,18,12],[115,0,20,13],[127,0,23,14],[136,0,20,13],[143,0,13,9]])
for(const s of [-1,1]){
  shell([[51,24,5,6],[57,27,8,9],[67,31,7,8],[81,36,6,7],[93,40,5,6],[100,43,6,6],[111,46,5,5],[124,50,3.6,4],[131,51,4.5,3],[139,52,4,3],[144,52,2,2]],s)
  shell([[126,12,9,11],[136,13,12,12],[150,14,11,12],[166,15,9,10],[182,16,7,8],[191,16,7.4,8,1],[199,16,6,7],[211,16,8,8,-1],[225,16,6.8,7,-2],[242,16,4.2,4.6],[249,16,4.7,5.5],[254,16,5.6,10,3],[258,16,5.7,11,4],[259,16,4.7,9,4]],s)
}
// Facial profile, ears and individual fingertips extend the external shell.
shell([[21,0,1,1,12],[28,0,3.2,4,13],[30,0,2.5,2,14]])
for(const side of [-1,1]){
  shell([[21,13,1,1],[24,13,2.4,3],[30,13,1.8,2],[32,13,.5,1]],side)
  for(let finger=0;finger<4;finger++){
    const x=49+finger*2
    shell([[135,x,1.15,1.7],[142,x+.6,1,1.4],[146+Math.sin(finger)*2,x+1,.6,.8]],side)
  }
}
const skinCount=vertices.length/7
// Paired asymmetric lung profiles, myocardium, airway and major vessel branches.
material=1
for(const side of [-1,1]){
  shell([[51,11,1,2,0],[55,12,4,5,1],[61,13,7.2,8,1],[70,14,8.6,9,1],
    [80,14,8.5,8,0],[85,15,7,7,-1],[88,16,3.8,3,-2]],side)
}
material=2
shell([[64,2,2,2,6],[67,3,5,4.5,7],[71,4,6.2,5.2,8],[77,6,5.7,5,8],[82,8,3.5,3,7],[85,9,.45,.6,6]])
material=3
for(const side of [-1,1]){
  shell([[37,2,.6,.8,2],[47,3,1.4,1.4,2],[55,5,1.6,1.6,2],[59,4,2,2,4],[68,2,2.3,2.1,6]],side)
  shell([[55,4,1.4,1.4,4],[55.8,17,1.2,1.3,3],[59,26,1.1,1.2,2],[78,34,.85,1,1],[101,43,.7,.8,1],[128,50,.4,.5,2]],side)
  shell([[116,1,1.5,1.5,3],[133,10,1.3,1.4,4],[161,14,1,1,3],[187,16,.8,.8,3],[212,17,.6,.7,2],[244,16,.4,.45,2]],side)
}
shell([[58,1,1,1,6],[60,-1,2,2,6],[67,-3,2,2,5],[82,-3,1.8,1.8,1],[103,-2,1.5,1.4,2],[118,0,1.5,1.5,3]])
material=4
shell([[39,0,1.7,1.5,4],[51,0,2,2,4],[61,0,1.6,1.7,4]])
for(const side of [-1,1]){
  for(const spread of [0,1]){
    shell([[59,0,1.35,1.5,4],[64,6,1.25,1.25,4],[69,9+spread*4,1,1,5],[76+spread*2,11+spread*6,.45,.6,5]],side)
  }
}
// Ivory spine, clavicles, paired ribs and long bones. Ribs wrap around the lungs.
material=5
for(let y=38;y<131;y+=3.2)
  shell([[y,0,2,2,-8],[y+.65,0,3.2,2.6,-8],[y+2,0,2.8,2.3,-8]])
for(const side of [-1,1]){
  for(let level=0;level<8;level++){
    const y=55+level*3.65, radius=14+Math.sin(level/7*Math.PI)*5
    shell([[y,2,.6,.7,-6],[y+.6,radius*.68,.8,1,-5],[y+1.8,radius,.9,1,0],
      [y+3.5,radius*.78,.75,1,7],[y+5,3,.55,.7,10]],side)
  }
  shell([[49,2,.9,1,6],[49.8,12,1.1,1.2,6],[52,22,.9,1.3,4]],side)
  shell([[59,28,2.4,2.8],[63,29,1.7,1.8],[90,39,1.3,1.3],[95,40,2.1,2.3]],side)
  shell([[99,42,1.5,1.4],[121,49,.9,1],[128,50,1.3,1.2]],side)
  shell([[136,12,3.4,3.3],[145,13,2.5,2.6],[179,16,1.8,2],[187,16,3.2,3.1]],side)
  shell([[194,16,2.7,2.7],[205,16,1.8,2],[243,16,1.1,1.2],[249,16,1.8,1.8]],side)
}
// Pelvic crests, jaw and hemispheres give the lateral and rear views anatomical landmarks.
for(const side of [-1,1]){
  shell([[116,16,1,2,-2],[119,17,3,6,-2],[125,16,4,8,-2],[131,13,4,7,-1],[137,9,2.7,5,1],[141,5,1.3,2,2]],side)
  shell([[26,9,1.7,4,2],[31,8,1.6,4,5],[36,5,2.4,3,8],[38,2,1.5,2.2,8]],side)
}
material=6
for(const side of [-1,1]){
  shell([[11,3,.6,.8,0],[13,4,3.4,6,0],[17,5,5.8,10,-1],[21,5,5.8,10,-1],[24,5,4.7,8,-2],[26,4,3,5,-3]],side)
}
const data=new Float32Array(vertices)
const vertex=`attribute vec3 p,n; attribute float m; uniform float a,zoom; varying vec3 normal,position; varying float part;
void main(){float s=sin(a),c=cos(a); vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
normal=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);part=m;position=p;
gl_Position=vec4(q.x*zoom/175.,-(q.y-133.)*zoom/149.,-q.z/120.,1.);}`
const fragment=`precision mediump float; uniform bool picking; varying vec3 normal,position; varying float part;
void main(){
if(picking){
 float id=0.;
 if(part==2.)id=1.;else if(part==1. || part==4.)id=2.;
 else if(position.y<37.)id=3.;
 else if(abs(position.x)>45. && position.y>126.)id=4.;
 else if(abs(position.x)>25. && position.y<105.)id=position.x<0.?5.:6.;
 if(id==0.)discard;
 gl_FragColor=vec4(id*32./255.,0.,0.,1.);return;
}
vec3 n=normalize(normal);float diffuse=max(0.,dot(n,normalize(vec3(-.6,-.45,.8))));
float rim=pow(1.-abs(n.z),1.6);float shine=pow(max(dot(n,normalize(vec3(-.3,-.24,1.))),0.),18.);
vec3 color;float alpha=1.;
if(part<.5){color=mix(vec3(.53,.46,.72),vec3(.80,.91,.90),diffuse);alpha=.27+.54*rim;}
else if(part<1.5)color=vec3(.24,.71,.64);
else if(part<2.5)color=vec3(.89,.23,.34);
else if(part<3.5)color=vec3(.83,.38,.33);
else if(part<4.5)color=vec3(.19,.48,.46);
else if(part<5.5)color=vec3(.95,.80,.65);else color=vec3(.69,.52,.73);
gl_FragColor=vec4(color*(.66+.36*diffuse)+.10*shine+.07*rim,alpha);}`

export default function AnatomyMesh({angle,zoom,layer,picker,onUnavailable}:{angle:number;zoom:number;layer:string;picker:RefObject<((x:number,y:number)=>Vital|null)|null>;onUnavailable:()=>void}){
  const ref=useRef<HTMLCanvasElement>(null)
  const hit=useRef<((x:number,y:number)=>Vital|null)|null>(null)
  useImperativeHandle(picker,()=>(x:number,y:number)=>hit.current?.(x,y)??null,[])
  const draw=useRef<((a:number,z:number)=>void)|null>(null)
  const camera=useRef({angle,zoom,layer})
  useEffect(()=>{
    const canvas=ref.current
    if(!canvas)return
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})
    if(!gl){onUnavailable();return}
    const program=gl.createProgram(),buf=gl.createBuffer(),shaders:WebGLShader[]=[]
    const release=()=>{gl.deleteBuffer(buf);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s))}
    if(!program||!buf){release();onUnavailable();return}
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
      const shader=gl.createShader(kind)
      if(!shader){release();onUnavailable();return}
      shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){release();onUnavailable();return}
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    for(const [key,offset] of [['p',0],['n',12],['m',24]] as const){
      const loc=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,key==='m'?1:3,gl.FLOAT,false,28,offset)
    }
    const orbit=gl.getUniformLocation(program,'a'),scale=gl.getUniformLocation(program,'zoom')
    const pickUniform=gl.getUniformLocation(program,'picking')
    gl.enable(gl.DEPTH_TEST)
    draw.current=(a,z)=>{
      gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(orbit,a*Math.PI/180);gl.uniform1f(scale,z);gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW)
      gl.disable(gl.BLEND);gl.depthMask(true)
      if(camera.current.layer!=='Shell')gl.drawArrays(gl.TRIANGLES,skinCount,data.length/7-skinCount)
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false);if(camera.current.layer!=='Internal')gl.drawArrays(gl.TRIANGLES,0,skinCount);gl.depthMask(true)
    }
    // One color-ID pass per click, using the displayed geometry and camera. Restore before paint.
    hit.current=(x,y)=>{
      const rect=canvas.getBoundingClientRect()
      if(!rect.width||!rect.height||gl.isContextLost())return null
      const pixel=new Uint8Array(4)
      gl.uniform1i(pickUniform,1)
      draw.current?.(camera.current.angle,camera.current.zoom)
      gl.readPixels(Math.min(canvas.width-1,Math.max(0,Math.floor((x-rect.left)/rect.width*canvas.width))),
        Math.min(canvas.height-1,Math.max(0,Math.floor((rect.bottom-y)/rect.height*canvas.height))),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      gl.uniform1i(pickUniform,0)
      draw.current?.(camera.current.angle,camera.current.zoom)
      const channels:Vital[]=['HR','Resp','Temp','O2Sat','SBP','MAP']
      return pixel[3]===255 && pixel[0]%32===0?channels[pixel[0]/32-1]??null:null
    }
    const resize=()=>{
      const dpr=Math.min(window.devicePixelRatio||1,1.5)
      canvas.width=Math.max(1,Math.round(canvas.clientWidth*dpr));canvas.height=Math.max(1,Math.round(canvas.clientHeight*dpr))
      draw.current?.(camera.current.angle,camera.current.zoom)
    }
    resize()
    const observer=new ResizeObserver(resize);observer.observe(canvas)
    const lost=(e:Event)=>{e.preventDefault();onUnavailable()}
    canvas.addEventListener('webglcontextlost',lost)
    return ()=>{
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',lost)
      hit.current=null
      draw.current=null
      release()
      // StrictMode replays this effect with the same connected canvas. Only relinquish
      // the context once React has actually removed that canvas from the document.
      queueMicrotask(()=>{if(!canvas.isConnected)gl.getExtension('WEBGL_lose_context')?.loseContext()})
    }
  },[onUnavailable])
  useEffect(()=>{camera.current={angle,zoom,layer};draw.current?.(angle,zoom)},[angle,zoom,layer])
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true"/>
}
