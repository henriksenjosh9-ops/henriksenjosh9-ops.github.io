// A fictional road network. Map geometry and travel paths use the same street junctions.
const City = (() => {
  const {sin,cos,hypot,round}=Math;
  const nodes=[], edges=[], adj=[], bridges=[2,5,8];
  const id=(c,r)=>r*16+c;
  const river = y=>439+43*sin(y*.011-.55)+7*cos(y*.019);

  for(let r=0;r<11;r++)for(let c=0;c<16;c++){
    const y=round(r*47+9+(c<8?c*2-8:(12-c)*3)+5*sin(r*.6));
    const x=round(c===7?river(y)-48:c===8?river(y)+48:
      c<7?c*53+12-r*1.4:581+(c-9)*52+r*1.6);
    nodes.push([x,y]);adj.push([]);
  }
  function connect(a,b,bridge=false){
    const dx=nodes[b][0]-nodes[a][0],dy=nodes[b][1]-nodes[a][1];
    const distance=hypot(dx,dy);
    edges.push([a,b,bridge]);
    adj[a].push([b,distance,bridge]);adj[b].push([a,distance,bridge]);
  }
  nodes.forEach((p,k)=>{
    const c=k%16,r=Math.floor(k/16);
    if(c<15&&(c!==7||bridges.includes(r)))connect(k,k+1,c===7&&r===5);
    if(r<10)connect(k,k+16);
  });
  function path(start,end,closed){
    const dist=nodes.map(()=>Infinity),prev=[],seen=new Set();
    dist[start]=0;
    while(!seen.has(end)){
      let a=-1;
      for(let i=0;i<nodes.length;i++)
        if(!seen.has(i)&&(a===-1||dist[i]<dist[a]))a=i;
      seen.add(a);
      for(const [b,cost,bridge] of adj[a]){
        if(bridge&&closed)continue;
        if(dist[b]>dist[a]+cost){dist[b]=dist[a]+cost;prev[b]=a}
      }
    }
    const route=[end];
    while(route[0]!==start)route.unshift(prev[route[0]]);
    return {route,distance:dist[end],minutes:Math.max(1,Math.ceil(dist[end]/32))};
  }
  return {id,path};
})();
