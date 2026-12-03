import { useEffect, useRef } from 'react'

// An original, fixed atlas mesh; the replay never changes this geometry.
type Ring = [y:number, x:number, rx:number, rz:number, z?:number]
type Point = [number, number, number]
const faces:number[] = [], wires:number[] = []
function shell(rings:Ring[], side=1) {
  const levels=rings.map(([y,x,rx,rz,z=0])=>Array.from({length:18},(_,i):Point=>{
    const a=i*Math.PI/9
    return [side*x+rx*Math.cos(a),y,z+rz*Math.sin(a)]
  }))
  function triangle(a:Point,b:Point,c:Point) {
    const u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i])
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const norm=n.map((t)=>t/(Math.hypot(...n)||1))
    for(const p of [a,b,c]) faces.push(...p,...norm)
  }
  for(let j=1;j<levels.length;j++) for(let i=0;i<18;i++){
    const k=(i+1)%18,a=levels[j-1][i],b=levels[j][i],c=levels[j][k],d=levels[j-1][k]
    triangle(a,b,c);triangle(a,c,d)
    for(const p of [a,b,a,d]) wires.push(...p,0,0,1)
  }
}
shell([[7,0,1,1],[10,0,8,9],[16,0,13,13],[25,0,14,15],[32,0,12,13,1],[39,0,8,10,2],[41,0,4,5,2]])
shell([[34,0,7,7],[43,0,8,8],[48,0,13,9]])
shell([[44,0,9,8],[49,0,23,11],[55,0,28,13],[65,0,26,16],[77,0,24,16],[90,0,21,14],[101,0,18,12],[115,0,20,13],[127,0,23,14],[136,0,20,13],[143,0,13,9]])
for(const s of [-1,1]){
  shell([[51,24,5,6],[57,27,8,9],[67,31,7,8],[81,36,6,7],[93,40,5,6],[100,43,6,6],[111,46,5,5],[124,50,3.6,4],[131,51,4.5,3],[139,52,4,3],[144,52,2,2]],s)
  shell([[126,12,9,11],[136,13,12,12],[150,14,11,12],[166,15,9,10],[182,16,7,8],[191,16,7.4,8,1],[199,16,6,7],[211,16,8,8,-1],[225,16,6.8,7,-2],[242,16,4.2,4.6],[249,16,4.7,5.5],[254,16,5.6,10,3],[258,16,5.7,11,4],[259,16,4.7,9,4]],s)
}
const data=new Float32Array([...faces,...wires])
const vertex=`attribute vec3 p; attribute vec3 n; uniform float a,zoom; varying float light;
void main(){float s=sin(a),c=cos(a); vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
vec3 norm=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
light=clamp(.38+.55*dot(norm,normalize(vec3(-.55,-.55,.75))),.08,1.);
gl_Position=vec4(q.x*zoom/175.,-(q.y-133.)*zoom/149.,-q.z/120.,1.);}`
const fragment=`precision mediump float; varying float light; uniform float wire;
void main(){vec3 base=mix(vec3(.20,.13,.29),vec3(.83,.80,.76),light);base+=vec3(.04,.15,.11)*sin(light*3.14159);gl_FragColor=vec4(mix(base,vec3(.43,.32,.52),wire*.30),1.);}`

export default function AnatomyMesh({angle,zoom,onUnavailable}:{angle:number;zoom:number;onUnavailable:()=>void}){
  const ref=useRef<HTMLCanvasElement>(null)
  const draw=useRef<((a:number,z:number)=>void)|null>(null)
  const camera=useRef({angle,zoom})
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
    for(const [key,offset] of [['p',0],['n',12]] as const){
      const loc=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset)
    }
    const orbit=gl.getUniformLocation(program,'a'),scale=gl.getUniformLocation(program,'zoom'),wire=gl.getUniformLocation(program,'wire')
    gl.enable(gl.DEPTH_TEST)
    draw.current=(a,z)=>{
      gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(orbit,a*Math.PI/180);gl.uniform1f(scale,z);gl.uniform1f(wire,0)
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.drawArrays(gl.TRIANGLES,0,faces.length/6)
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.uniform1f(wire,1);gl.drawArrays(gl.LINES,faces.length/6,wires.length/6)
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
      draw.current=null
      release()
      // StrictMode replays this effect with the same connected canvas. Only relinquish
      // the context once React has actually removed that canvas from the document.
      queueMicrotask(()=>{if(!canvas.isConnected)gl.getExtension('WEBGL_lose_context')?.loseContext()})
    }
  },[onUnavailable])
  useEffect(()=>{camera.current={angle,zoom};draw.current?.(angle,zoom)},[angle,zoom])
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true"/>
}
