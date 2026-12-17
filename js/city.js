// A fictional road network. Map geometry and travel paths use the same street junctions.
const City = (() => {
  const {sin,cos,hypot,round}=Math;
  const nodes=[], edges=[], adj=[], bridges=[2,5,8];
  const id=(c,r)=>r*16+c;
  const river = y=>448+37*sin(y*.014-.65)+17*cos(y*.022);
  const point = k=>nodes[k].join(",");
  let seed=371;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=n=>Math.floor(random()*n);
  for(let r=0;r<11;r++)for(let c=0;c<16;c++){
    const y=r*47+9+round(11*sin(.5*c+.7*r));
    const x=round((c<8?0:river(y)+45)+ (c<8?c*(river(y)-45)/7:(c-8)*(855-river(y))/7) +7*sin(r*.9+.4*c));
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
      if(a>45&&a<855&&b>74&&b<432&&d<best){best=d;node=i}
    });
    return node;
  }
  const line=(d,color,width,extra='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" '+extra+'/>';
  function base(){
    let art='<rect width="900" height="490" fill="#e9edf2"/>';
    const parks=[18,19,35,55,75,80,98,99,115,118,125,133,145,153,28,45,106];
    for(let k=0;k<160;k++){
      if([7,15].includes(k%16))continue;
      const [a,b,c,d]=[k,k+1,k+17,k+16].map(j=>nodes[j]);
      const pos=(s,t)=>[0,1].map(i=>round((1-t)*(a[i]*(1-s)+b[i]*s)+t*(d[i]*(1-s)+c[i]*s))).join(",");
      const box=(s,t,w,h,fill)=>'<polygon points="'+[pos(s,t),pos(s+w,t),pos(s+w,t+h),pos(s,t+h)].join(" ")+'" fill="'+fill+'"/>';
      if(parks.includes(k)){
        art+=box(0,0,1,1,"#bee1cd");
        for(let i=0;i<10;i++){
          const [x,y]=pos(.14+random()*.72,.14+random()*.72).split(",");
          art+='<circle cx="'+x+'" cy="'+y+'" r="'+(2+pick(4))+'" fill="#9bd1b2" opacity=".62"/>';
        }
        art+=line("M"+pos(.04,.7)+"Q"+pos(.42,.34)+" "+pos(.98,.35),"#e2f1e6",2);
      }else{
        const cols=2+pick(2);
        for(let i=0;i<cols;i++)for(let j=0;j<2;j++)
          if(random()>.1)art+=box(.1+i*.83/cols,.12+.44*j,.7/cols,.19+random()*.15,["#dbe1e9","#dfe4ec","#d9e0e8"][pick(3)]);
        if(random()>.4)art+=line("M"+pos(0,.52)+"L"+pos(1,.52),"#f8faff",2);
      }
    }
    const water="M"+Array.from({length:116},(_,i)=>round(river(i*5-40))+","+(i*5-40)).join("L");
    art+=line(water,"#c1e2d1",78)+line(water,"#9bcff0",58)+line(water,"#b4def7",49);
    const roads=edges.map(([a,b])=>"M"+point(a)+"L"+point(b)).join("");
    art+=line(roads,"#fdfefe",5);
    const main=edges.filter(([a,b])=>(b-a===1&&bridges.includes(Math.floor(a/16)))||(b-a===16&&[3,6,9,13].includes(a%16))).map(([a,b])=>"M"+point(a)+"L"+point(b)).join("");
    art+=line(main,"#d4dae4",12)+line(main,"#fff",10)+line(main,"#f2f4f8",1);
    for(const [x,y,n] of [[162,90,"WEST END"],[664,71,"NORTH HILL"],[270,293,"MIDTOWN"],[673,290,"EAST BANK"],[212,432,"SOUTH PARK"],[670,443,"LAKE DISTRICT"]]){
      art+='<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="13" letter-spacing="2" font-weight="650" fill="#768799" paint-order="stroke" stroke="#f4f6fa" stroke-width="4">'+n+'</text>';
    }
    return art;
  }
  const background=base();
  return {nodes,point,path,nearest,id,background};
})();
