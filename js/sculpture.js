// The original 120-rib continuum, with an orthographic camera and studio lighting.
// Draw on demand only. The WebP underneath is the initial and fallback render.
(() => {
  "use strict";
  const canvas = document.getElementById("sculpture");
  const help = document.getElementById("spin-help");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const {cos, sin, PI, hypot, min, max} = Math;
  const tau = 2*PI;
  let frame;
  function fallback() {
    cancelAnimationFrame(frame);
    canvas.hidden = help.hidden = true;
  }
  canvas.addEventListener("webglcontextlost",fallback);
  function setup() {
    const gl = canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"low-power"});
    if(!gl) return;
    const program = gl.createProgram();
    function attach(type,src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`
      attribute vec3 pos, normal, tangent;
      attribute vec2 fluting;
      uniform mat3 camera;
      uniform vec3 framing;
      varying vec3 shade;
      float sat(float a){return clamp(a,0.,1.);}
      void main(){
        vec3 p=camera*pos, n=camera*normal;
        vec2 xy=(p.xy-framing.xy)*framing.z;
        gl_Position=vec4(xy.x,-xy.y,-p.z*.5,1.);
        float wave=fluting.x;
        float rib=pow(.5-.5*wave,1.6);
        float lit=sat(dot(n,vec3(-.48,-.84,.27))*.49+.5);
        float ao=sat(.72+.28*p.z-.08*p.y);
        float spec=pow(sat(dot(n,normalize(vec3(-.53,-.65,.54)))),11.)
                  +pow(sat(dot(n,normalize(vec3(.82,-.38,.43)))),17.);
        float gloss=pow(max(0.,1.-abs(n.z)),3.)*.52;
        float f=sat(.1+.94*lit-.28*rib+.14*fluting.y*(camera*tangent).z);
        vec3 c=mix(vec3(1,5,76),vec3(3,49,255),sat(f*1.6));
        c=mix(c,vec3(40,131,255),pow(f,4.));
        c=mix(c,vec3(195,233,255),sat(.81*spec+gloss*.6+.04*(1.-rib)));
        c*=.44+ao*.72-rib*.35;
        shade=mix(c,vec3(228,247,255),sat(pow(.5+.5*wave,8.)*(.17+spec*.56+gloss*.46)))/255.;
      }`);
    attach(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec3 shade;
      void main(){gl_FragColor=vec4(shade,1.);}
    `);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Shader link failed");
    gl.useProgram(program);
    const camera = gl.getUniformLocation(program,"camera");
    const framing = gl.getUniformLocation(program,"framing");
    const rows=1200, cols=52;
    const vertices=new Float32Array((rows+1)*cols*11);
    const indices=new Uint16Array(rows*cols*6);
    const bounds=[];
    const unit = (x,y,z) => {const len=hypot(x,y,z);return [x/len,y/len,z/len]};
    // A rounded rectangular section twists once along a double-wave closed curve.
    function surface(t,f,e){
      const a=cos(f),b=sin(f),m=(a**8+b**8)**(-.125);
      const u=a*m*(.53-e),v=b*m*(.29-e);
      const r=1+u*cos(t+1)-v*sin(t+1);
      return [r*cos(t),r*sin(t),.29*sin(2*t)+u*sin(t+1)+v*cos(t+1)];
    }
    const delta=(a,b)=>unit(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    let cursor=0;
    for(let i=0;i<=rows;i++){
      const t=tau*i/rows, phase=120*t;
      const e=.056*(.5-.5*cos(phase))**1.6;
      for(let j=0;j<cols;j++){
        const f=tau*j/cols, k=i*cols+j;
        const p=surface(t,f,e);
        const d=delta(surface(t+.001,f,e),surface(t-.001,f,e));
        const s=delta(surface(t,f+.001,e),surface(t,f-.001,e));
        const n=unit(s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]);
        const inner=surface(t,f,.22);
        if(n[0]*(p[0]-inner[0])+n[1]*(p[1]-inner[1])+n[2]*(p[2]-inner[2])<0)
          for(let a=0;a<3;a++)n[a]*=-1;
        vertices.set([...p,...n,...d,cos(phase),sin(phase)],k*11);
        if(i%10===0&&j%2===0) bounds.push(p);
        if(i<rows){
          const next=i*cols+(j+1)%cols;
          indices.set([k,next,next+cols,k,next+cols,k+cols],cursor);
          cursor+=6;
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for(const [attr,size,start] of [["pos",3,0],["normal",3,3],["tangent",3,6],["fluting",2,9]]){
      const id=gl.getAttribLocation(program,attr);
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id,size,gl.FLOAT,false,44,start*4);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(1,1,1,1);
    const tilt=1.09,roll=-.5;
    function draw(turn){
      const y=turn+.05,c=cos(y),s=sin(y),a=cos(tilt),b=sin(tilt),u=cos(roll),v=sin(roll);
      const m=[u*c-v*a*s,v*c+u*a*s,b*s,-u*s-v*a*c,-v*s+u*a*c,b*c,v*b,-u*b,a];
      let l=3,r=-3,top=3,bot=-3;
      for(const [x,y,z] of bounds){
        const X=x*m[0]+y*m[3]+z*m[6], Y=x*m[1]+y*m[4]+z*m[7];
        l=min(l,X);r=max(r,X);top=min(top,Y);bot=max(bot,Y);
      }
      gl.uniformMatrix3fv(camera,false,m);
      gl.uniform3f(framing,(l+r)/2,(top+bot)/2,1.945/max(r-l,bot-top));
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      canvas.setAttribute("aria-valuenow",Math.round(turn*180/PI));
    }
    let position=0,drag=null;
    function change(turn){
      position=max(-PI,min(PI,turn));
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>draw(position));
    }
    function resize(){
      const size=min(1420,Math.round(canvas.parentElement.clientWidth*max(devicePixelRatio,1.65)));
      if(size===canvas.width)return;
      canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
      draw(position);
    }
    resize();
    if(gl.getError()!==gl.NO_ERROR)return;
    canvas.hidden=help.hidden=false;
    new ResizeObserver(resize).observe(canvas.parentElement);
    canvas.onpointerdown=event=>{
      if(!event.isPrimary||event.button!==0)return;
      cancelAnimationFrame(frame);
      drag={id:event.pointerId,x:event.clientX,angle:position};
      canvas.setPointerCapture(event.pointerId);
    };
    canvas.onpointermove=event=>{
      if(drag?.id===event.pointerId)
        change(drag.angle+(event.clientX-drag.x)*tau/canvas.clientWidth);
    };
    canvas.onlostpointercapture=()=>{drag=null};
    canvas.ondblclick=()=>change(0);
    canvas.onkeydown=event=>{
      const next={ArrowLeft:position-.12,ArrowDown:position-.12,ArrowRight:position+.12,ArrowUp:position+.12,Home:-PI,End:PI,Enter:0};
      if(Object.hasOwn(next,event.key)){event.preventDefault();change(next[event.key])}
    };
    if(!reduce.matches && canvas.getBoundingClientRect().top<innerHeight){
      const start=performance.now();
      function animate(now){
        const t=min(1,(now-start)/2300);
        position=reduce.matches?0:.33*sin(t*PI)**2;
        draw(position);
        if(t<1 && !reduce.matches && !document.hidden && canvas.getBoundingClientRect().bottom>0)frame=requestAnimationFrame(animate);
      }
      frame=requestAnimationFrame(animate);
    }
  }
  function init(){try{setup()}catch{fallback()}}
  if ("requestIdleCallback" in window)requestIdleCallback(init,{timeout:1500});
  else setTimeout(init,150);
})();
