// The street layer uses one uniform transform. Labels and symbols stay at screen size.
const FieldMap = (() => {
  "use strict";
  const {min,max,hypot}=Math;
  const clamp=(n,lo,hi)=>min(hi,max(lo,n));
  const byId=id=>document.getElementById(id);
  const ns="http://www.w3.org/2000/svg";
  const marker=(name,props)=> {
    const el=document.createElementNS(ns,name);
    for(const [key,val] of Object.entries(props))el.setAttribute(key,val);
    return el;
  };
  let root,world,model,watch,pose,pan,skipPlacement;
  let zoom=1,offset=[0,0];
  const screenPoint=([x,y])=>[pose.tx+x*pose.scale,pose.ty+y*pose.scale];
  const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  const at=([x,y])=>"translate("+x+" "+y+")";
  const pinAnchor=node=>screenPoint(City.nodes[node]);
  function translateRide(id,point){
    const van=byId("van-"+id);
    if(van&&pose)van.setAttribute("transform",at(screenPoint(point)));
  }
  function layout(){
    if(!root?.isConnected)return;
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const compact=w<530;
    const xs=model.fit.map(k=>City.nodes[k][0]),ys=model.fit.map(k=>City.nodes[k][1]);
    const x0=min(...xs,96),x1=max(...xs,795),y0=min(...ys,92),y1=max(...ys,396);
    const scale=min((w-55)/(x1-x0),(h-74)/(y1-y0))*zoom;
    const cx=clamp((x0+x1)/2-offset[0],35,865);
    const cy=clamp((y0+y1)/2-offset[1],40,445);
    offset=[(x0+x1)/2-cx,(y0+y1)/2-cy];
    pose={scale,tx:w/2-cx*scale,ty:h/2+6-cy*scale};
    root.setAttribute("viewBox","0 0 "+w+" "+h);
    world.setAttribute("transform",at([pose.tx,pose.ty])+" scale("+scale+")");
    const occupied=[];
    const midpointBridge=midpoint(...City.crossing.map(k=>City.nodes[k]));
    if(model.closed){
      const [x,y]=screenPoint(midpointBridge);
      byId("barrier").setAttribute("transform",at([x,y]));
      occupied.push({x,y,rx:12,ry:12});
    }
    function free(x,y,rx,ry){
      return x>rx+1&&x<w-rx-1&&y>ry+1&&y<h-ry-1&&
        occupied.every(b=>Math.abs(x-b.x)>=b.rx+rx+2||Math.abs(y-b.y)>=b.ry+ry+2);
    }
    const leaders=byId("leaders");leaders.replaceChildren();
    for(const node of root.querySelectorAll(".map-symbol")){
      const [x,y]=pinAnchor(+node.dataset.node);
      const isPin=node.hasAttribute("data-job");
      const factor=compact?.90:1;
      const radius=isPin?17*factor:16*factor;
      const targetY=y-(isPin?20*factor:0);
      let placed;
      if(x>-10&&x<w+10&&y>-10&&y<h+10){
        for(let d=0;d<=112&&!placed;d+=16){
          for(let k=0;k<(d===0?1:12);k++){
            const a=k*Math.PI/6, xx=x+Math.cos(a)*d, yy=targetY+Math.sin(a)*d;
            if(free(xx,yy,radius,radius)){placed=[xx,yy];break}
          }
        }
      }
      node.style.display=placed?"":"none";
      if(!placed)continue;
      const [xx,yy]=placed;
      occupied.push({x:xx,y:yy,rx:radius,ry:radius});
      node.setAttribute("transform",at(placed)+" scale("+factor+")");
      if(hypot(xx-x,yy-targetY)>1){
        leaders.append(marker("path",{d:"M"+x+" "+y+"L"+xx+" "+yy,stroke:"#485b79","stroke-width":1.5}),marker("circle",{cx:x,cy:y,r:3,fill:"#485b79"}));
      }
    }
    const labels=byId("places");labels.replaceChildren();
    for(const [x,y,text] of City.districts){
      const [sx,sy]=screenPoint([x,y]);
      const rx=text.length*(compact?3.5:4.4);
      for(const dy of [0,20,-22,38]){
        if(!free(sx,sy+dy,rx,10))continue;
        const label=marker("text",{x:sx,y:sy+dy+4,"font-size":compact?10:12});
        label.textContent=text;
        labels.append(label);occupied.push({x:sx,y:sy+dy,rx,ry:10});
        break;
      }
    }
    for(const ride of model.trips)translateRide(ride.id,ride.xy);
    byId("closer").disabled=zoom>=3;
    byId("farther").disabled=zoom<=1;
    byId("fit-map").title="Fit all stops · "+Math.round(zoom*100)+"%";
    root.classList.toggle("magnified",zoom>1);
  }
  function reset(){zoom=1;offset=[0,0];layout()}
  function placement(e){
    if(skipPlacement){skipPlacement=false;return}
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(world.getScreenCTM().inverse());
    const key=City.nearest(p.x,p.y);
    const [x,y]=City.nodes[key];
    if(hypot(x-p.x,y-p.y)>65)return false;
    return key;
  }
  function disconnect(){watch?.disconnect();pan=null;root=null}
  function mount(data){
    disconnect();model=data;root=byId("streets");world=byId("street-grid");skipPlacement=false;
    if(!data.keep){zoom=1;offset=[0,0]}
    watch=new ResizeObserver(layout);watch.observe(root);layout();
    function magnify(factor){zoom=clamp(zoom*factor,1,3);if(zoom===1)reset();else layout()}
    byId("closer").onclick=()=>magnify(1.5);
    byId("farther").onclick=()=>magnify(1/1.5);
    byId("fit-map").onclick=reset;
    root.onpointerdown=e=>{
      skipPlacement=false;
      if(!e.isPrimary||zoom<=1||e.target.closest(".map-symbol"))return;
      pan={x:e.clientX,y:e.clientY,offset};
      root.setPointerCapture(e.pointerId);
    };
    root.onpointermove=e=>{
      if(!pan||!root.hasPointerCapture(e.pointerId))return;
      const x=e.clientX-pan.x,y=e.clientY-pan.y;
      if(hypot(x,y)>4)skipPlacement=true;
      offset=[pan.offset[0]+x/pose.scale,pan.offset[1]+y/pose.scale];layout();
    };
    root.onlostpointercapture=()=>{pan=null};
    root.onkeydown=e=>{
      if(e.key==="+"||e.key==="=")magnify(1.5);
      else if(e.key==="-")magnify(1/1.5);
      else if(e.key==="Home")reset();
      else if(zoom>1&&e.key.startsWith("Arrow")){
        const change={ArrowUp:[0,40],ArrowDown:[0,-40],ArrowLeft:[40,0],ArrowRight:[-40,0]}[e.key];
        offset=offset.map((v,i)=>v+change[i]/pose.scale);layout();
      }else return;
      e.preventDefault();
    };
  }
  return {mount,placement,disconnect,translateRide};
})();
