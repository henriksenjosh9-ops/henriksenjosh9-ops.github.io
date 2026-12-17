// A fictional road network. Map geometry and travel paths use the same street junctions.
const City = (() => {
  const {sin,cos,hypot,round}=Math;
  const nodes=[], edges=[], adj=[], bridges=[2,5,8];
  const id=(c,r)=>r*16+c;
  const river = y=>439+43*sin(y*.011-.55)+7*cos(y*.019);
  const point = k=>nodes[k].join(",");
  let seed=371;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=n=>Math.floor(random()*n);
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
  function nearest(x,y){
    let best=Infinity,node;
    nodes.forEach(([a,b],i)=>{
      const d=hypot(a-x,b-y);
      if(a>45&&a<855&&b>65&&b<433&&d<best){best=d;node=i}
    });
    return node;
  }
  const line=(d,color,width,extra='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" '+extra+'/>';
  function base(){
    // Extend the city past the routable area so wide and tall cameras have no empty edges.
    let art=`<defs>
      <pattern id="neighborhood" width="165" height="140" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
        <rect width="165" height="140" fill="#e8edf1"/>
        <path d="M0 0H165M0 46H165M0 93H165M0 0V140M55 0V140M110 0V140" stroke="#fff" stroke-width="5"/>
        <path d="M12 14h30m-30 16h30m21-16h18m5 0h13M65 30h37m17 0h33M12 61h30m-30 17h30m21-16h18m5 0h13M65 79h37m17 0h33M13 119h30m22 0h37m17 0h33" stroke="#dde4eb" stroke-width="9"/>
      </pattern>
    </defs>
    <rect x="-4000" y="-4000" width="8900" height="8500" fill="url(#neighborhood)"/>`;
    const parks=[18,19,35,45,49,55,75,80,92,98,99,115,118,125,133,145,153,28,106];
    for(let k=0;k<160;k++){
      if([7,15].includes(k%16))continue;
      const [a,b,c,d]=[k,k+1,k+17,k+16].map(j=>nodes[j]);
      const pos=(s,t)=>[0,1].map(i=>round((1-t)*(a[i]*(1-s)+b[i]*s)+t*(d[i]*(1-s)+c[i]*s))).join(",");
      const box=(s,t,w,h,fill)=>'<polygon points="'+[pos(s,t),pos(s+w,t),pos(s+w,t+h),pos(s,t+h)].join(" ")+'" fill="'+fill+'"/>';
      art+=box(0,0,1,1,"#e9edf2");
      if(parks.includes(k)){
        art+=box(0,0,1,1,"#bde2cb");
        for(let i=0;i<13;i++){
          const [x,y]=pos(.12+random()*.76,.14+random()*.72).split(",");
          art+='<circle cx="'+x+'" cy="'+y+'" r="'+(2+pick(3))+'" fill="#88caa4" opacity=".50"/>';
        }
        art+=line("M"+pos(.04,.7)+"Q"+pos(.42,.34)+" "+pos(.98,.35),"#e2f1e6",2);
      }else{
        const cols=2+pick(2);
        for(let i=0;i<cols;i++)for(let j=0;j<2;j++)
          if(random()>.1)art+=box(.1+i*.83/cols,.12+.44*j,.7/cols,.19+random()*.15,["#dbe1e9","#dfe4ec","#d9e0e8"][pick(3)]);
        if(random()>.4)art+=line("M"+pos(0,.52)+"L"+pos(1,.52),"#f8faff",2);
      }
    }
    const water="M"+Array.from({length:421},(_,i)=>round(river(i*10-1800))+","+(i*10-1800)).join("L");
    art+=line(water,"#c1e2d1",83)+line(water,"#93c7ec",64)+line(water,"#aad8fa",59);
    const roads=edges.map(([a,b])=>"M"+point(a)+"L"+point(b)).join("");
    art+=line(roads,"#fff",5);
    const main=edges.filter(([a,b])=>(b-a===1&&bridges.includes(Math.floor(a/16)))||(b-a===16&&[3,6,9,13].includes(a%16))).map(([a,b])=>"M"+point(a)+"L"+point(b)).join("");
    art+=line(main,"#cbd5df",12)+line(main,"#fff",10)+line(main,"#f0f3f7",1);
    return art;
  }
  const background=base();
  const districts=[[130,135,"West End"],[671,85,"North Hill"],[286,300,"Midtown"],[678,294,"East Bank"],[232,411,"South Park"],[676,427,"Lake District"]];
  const crossing=[id(7,5),id(8,5)];
  return {nodes,point,path,nearest,id,background,districts,crossing};
})();
