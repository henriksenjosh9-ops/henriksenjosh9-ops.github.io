"use strict";
const examples=[
  {name:"Dispatch",key:"dispatch",icon:"map",prompt:"Assign service calls to crews, update routes and collect signed visit reports.",guide:"Send a crew, close the central bridge to test a detour, then sign off on the visit.",text:"A dispatcher closes the central bridge, sends a crew along the new route, then records the visit and signs a service report."},
  {name:"Service inbox",key:"inbox",icon:"mail",prompt:"Convert service emails into dispatch tickets and editable customer replies.",guide:"Open a request or paste a sample message. Review the extracted details, edit the reply and create a dispatch ticket.",text:"A service email becomes a work order. The dispatcher reviews the customer reply and sends the job to the map."},
  {name:"Automations",key:"rules",icon:"branch",prompt:"Connect our inbox to dispatch using editable routing rules, duplicate checks and a review queue.",guide:"Choose what should trigger a dispatch. Preview both branches, then run your rules against the inbox.",text:"An operator changes the routing rules, previews the affected requests and creates jobs in one batch. A second run skips duplicates."}
];
let selected=0;
(()=>{
  const $=id=>document.getElementById(id), screen=$("screen"), panel=$("edit-panel"), workspace=$("workspace");
  const old=["#order-desk","#invoice-review","#inventory-sync"];
  if(old.includes(location.hash)){location.replace("tools.html"+location.hash);return}
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const icons={
    map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
    mail:'M3 5h18v14H3zM3 6l9 7 9-7',
    branch:'M7 8v8m0-4h7q4 0 4 4M4 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0m0 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0m11 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    undo:'M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6',
    expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    close:'M5 5l14 14M5 19 19 5',plus:'M12 4v16M4 12h16',
    truck:'M3 17V6h11v11H9m5-8h4l4 5v3h-2m-6 0h2M5 17H3m6 1a2 2 0 1 1-4 0 2 2 0 1 1 4 0m11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    pin:'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0m-4 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    arrow:'M3 12h17m-6-6 6 6-6 6',check:'M4 12l5 5L20 6',down:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
    history:'M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6m2-2v5l3 2',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
    bolt:'m14 2-11 12h8l-1 8 11-13h-8z',book:'M4 3h12l4 4v14H4zM8 10h8M8 15h6',
    detour:'M2 17h20M4 20v-9m16 0v9M4 12q8-12 16 0M9 9v8m6-8v8'
  };
  const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
  const button=(action,text,style="",symbol="")=>'<button type="button" class="fw-btn '+style+'" data-do="'+action+'">'+(symbol?icon(symbol):"")+text+'</button>';
  const options=(array,sel)=>array.map((x,i)=>'<option value="'+i+'" '+(i===sel?'selected':'')+'>'+esc(x)+'</option>').join("");
  const crewNames=["Maya Chen","Eli Brooks","Noah Patel"], colors=["#214eff","#008974","#864bc5"];
  const districts=["West End","North Hill","Midtown","East Bank","South Park","Lake District"];
  const locations=[City.id(2,3),City.id(12,2),City.id(5,6),City.id(10,5),City.id(3,8),City.id(13,8)];
  const types=["Cooling","Electrical","Plumbing","Maintenance"];
  const priority=["Standard","Urgent"];
  const samples=[
    ["Wren Coffee","Freezer has stopped","From: Lena Ortiz <lena@wren.example>\nSite: Wren Coffee, East Bank\n\nOur walk-in freezer has stopped cooling. This is urgent. Please use the loading dock entrance."],
    ["Union Books","Lighting repair","From: Chris Bell <chris@union.example>\nSite: Union Books, West End\n\nPlease replace the flickering lights in the reading room. Our desk team will let you in."],
    ["Forma Studio","Leaking pipe","From: Jo Ellis <jo@forma.example>\nSite: Forma Studio, North Hill\n\nEmergency repair needed. A pipe is leaking under the sink. Check in at reception."],
    ["Pine House","Seasonal inspection","From: Sam Lee <sam@pine.example>\nSite: Pine House, South Park\n\nCan we schedule our annual inspection? The supervisor has a key."],
    ["Drift Market","Refrigerator service","From: Akira Hall <akira@drift.example>\nSite: Drift Market, Lake District\n\nPlease service our display refrigerator before the weekend."],
  ];
  function parse(body,subject=""){
    const email=body.match(/[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)?.[0]||"";
    const site=body.match(/^(?:site|company|business|location):\s*([^,\n]+)/im)?.[1]?.trim()||"";
    const district=districts.findIndex(d=>body.toLowerCase().includes(d.toLowerCase()));
    const type=/freezer|cooling|hvac|air condition|refrigerat/i.test(body)?0:/light|electric|outlet|power/i.test(body)?1:/plumb|leak|pipe|sink|drain/i.test(body)?2:3;
    const urgent=Number(/\b(urgent|asap|emergency|immediately|outage)\b/i.test(body.replace(/not urgent|non[- ]urgent/ig,"")));
    const contact=body.match(/^from:\s*([^<\n]+)/im)?.[1]?.trim()||"";
    return {body,site,email,district,type,urgent,contact,subject:subject||types[type]+" request",job:null,draft:""};
  }
  function reply(m){
    return "Hello "+(m.contact?.split(" ")[0]||"there")+",\n\nWe received your "+types[m.type].toLowerCase()+" request for "+(m.site||"your site")+". "+(m.urgent?"We’ve flagged it for urgent review. ":"")+"We’ll confirm the arrival window with you before the visit.\n\nFieldwork Service";
  }
  let jobs,crews,mail,jobId,mailId,closed,filter,activity,rules,preview,ride,noticeTimer,pointMode;
  const job=()=>jobs.find(j=>j.id===jobId);
  const fresh=()=>{
    jobs=[
      ["Aster Hotel","Cooling failure",12,4,0,1,"Roof unit has stopped cooling. Ask the front desk for roof access."],
      ["Juniper Market","Panel inspection",4,2,1,0,"Check the breaker panel in the stockroom."],
      ["Northline Lab","Water leak",10,3,2,1,"Investigate the leak in the wash bay."],
      ["Orchard Hall","Filter replacement",5,7,0,0,"Replace filters on both units."],
      ["River House","Lighting repair",12,8,1,0,"Replace lobby lights."],
    ].map(([site,subject,x,y,crew,urgent,body],i)=>({site,subject,node:City.id(x,y),crew,urgent,body,id:1042+i,state:"Open"}));
    crews=[City.id(3,5),City.id(2,7),City.id(9,7)];
    mail=samples.map(([,title,body],i)=>({...parse(body,title),number:201+i}));
    jobId=1042;mailId=0;closed=false;filter="All";activity=[];pointMode=false;
    rules={field:0,value:"Urgent",yes:0,no:3,keyword:""};
    preview=null;ride=null;
  };
  fresh();
  function note(text){
    clearTimeout(noticeTimer);$("notice").textContent="";void $("notice").offsetWidth;$("notice").textContent=text;
    noticeTimer=setTimeout(()=>$("notice").textContent="",4300);
  }
  function log(text){activity.unshift(text);note(text)}
  function save(filename,content,type="text/plain"){
    const a=document.createElement("a");
    a.download=filename;a.href=URL.createObjectURL(new Blob([content],{type:type+";charset=utf-8"}));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  function panelFor(title,content){
    panel.innerHTML='<div class="panel-head"><h2 id="panel-title">'+esc(title)+'</h2><button aria-label="Close" data-do="dismiss">'+icon("close")+'</button></div>'+content;
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  function controls(){
    $("sections").innerHTML=examples.map((x,i)=>'<button data-tab="'+i+'" aria-pressed="'+(selected===i)+'">'+icon(x.icon)+x.name+'</button>').join("");
    $("utility").innerHTML=[["history","Activity log"],["undo","Reset demo"],["expand",workspace.classList.contains("large")?"Exit expanded view":"Expand workspace"]].map(([key,label])=>'<button data-do="'+key+'" aria-label="'+label+'" title="'+label+'">'+icon(key)+'</button>').join("");
  }
  function show(index,update=true){
    selected=index;pointMode=false;
    if(update && workspace.getBoundingClientRect().top < -60) workspace.scrollIntoView({block:"start"});
    if(workspace.classList.contains("large"))workspace.scrollTop=0;
    if(update&&location.protocol!=="file:")history.replaceState(null,"","#"+examples[index].key);
    $("guide").textContent=examples[index].guide;
    controls();render();
  }
  function render(){
    [dispatch,inbox,builder][selected]();
  }
  function status(j){return j.state==="Open"?(j.urgent?"Urgent":"Scheduled"):j.state}
  const tag=(text,tone="")=>'<span class="tag '+tone+'">'+esc(text)+'</span>';
  const jobTag=j=>tag(status(j),j.state==="Closed"?"green":j.state==="Open"&&j.urgent?"red":"");
  const initials=i=>crewNames[i].split(" ").map(w=>w[0]).join("");
  function routeFor(j,i=j.crew){return City.path(crews[i],j.node,closed)}
  function routeLine(points){return "M"+points.map(City.point).join("L")}
  function drawMap(j){
    const journey=routeFor(j), points=routeLine(journey.route);
    const color=colors[j.crew];
    const onTrip=ride?.id===j.id;
    const drawing=onTrip?ride.path:points;
    const overlay=jobs.filter(k=>k.id!==j.id&&k.state!=="Closed").concat(j);
    const pins=overlay.map(k=>{
      const [x,y]=City.nodes[k.node], active=k===j;
      return '<g class="stop" data-job="'+k.id+'" transform="translate('+x+' '+y+')">'+
        (active?'<circle r="28" fill="'+color+'" opacity=".16"/>':"")+
        '<path d="M0 2Q-18-13-18-24a18 18 0 0 1 36 0Q18-13 0 2Z" fill="'+(active?color:"#1c273c")+'" stroke="white" stroke-width="2.5"/>'+
        '<text y="-19" font-size="14" fill="white" font-weight="700" text-anchor="middle">'+(k.id-1041)+'</text></g>';
    }).join("");
    const vans=crews.map((k,i)=>{
      if(ride?.crew===i||k===j.node)return "";
      return '<g transform="translate('+City.point(k)+')"><circle r="19" fill="'+colors[i]+'" stroke="white" stroke-width="3"/><text fill="white" text-anchor="middle" y="5" font-size="13" font-weight="680">'+initials(i)+'</text></g>';
    }).join("");
    return '<div class="map-area"><svg id="streets" viewBox="0 0 900 490" preserveAspectRatio="none" aria-label="Fictional city map with work orders and selected route">'+City.background+
      (closed?'<path d="M'+City.point(87)+'L'+City.point(88)+'" stroke="#d75235" stroke-width="8" stroke-dasharray="8 4"/><circle cx="475" cy="252" r="12" fill="#d75235"/><path d="M469 252h12" stroke="white" stroke-width="4"/>':"")+
      (j.state==="Open"||onTrip?'<path d="'+drawing+'" fill="none" stroke="#fff" stroke-width="12" stroke-linejoin="round"/><path id="road" d="'+drawing+'" fill="none" stroke="'+color+'" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>':"")+
      pins+vans+'<g id="van" visibility="'+(onTrip?"visible":"hidden")+'"><circle r="22" fill="#132245" stroke="white" stroke-width="3"/><path transform="translate(-13,-14) scale(1.1)" d="'+icons.truck+'" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/></g></svg>'+
      '<div class="map-tools">'+button("bridge",closed?"Reopen bridge":"Close central bridge",closed?"caution":"", "detour")+button("pin",pointMode?"Cancel placement":"Place job",pointMode?"primary":"","pin")+'</div>'+
      (pointMode?'<span class="pin-help">Choose a street on the map</span>':'')+'</div>';
  }
  function dispatch(){
    const j=job(), moving=j.state==="En route";
    const list=jobs.filter(k=>filter==="All"||(filter==="Open"?k.state!=="Closed":k.state==="Closed"));
    const eta=routeFor(j).minutes;
    screen.innerHTML='<div class="desk"><aside><div class="aside-head"><strong>Work orders</strong>'+button("new","Add","small","plus")+'</div>'+
      '<div class="filters">'+["All","Open","Closed"].map(f=>'<button data-filter="'+f+'" aria-pressed="'+(filter===f)+'">'+f+'</button>').join("")+'</div>'+
      '<div class="queue">'+(list.map(k=>'<button class="ticket" data-job="'+k.id+'" aria-pressed="'+(k.id===j.id)+'"><span><small>#'+k.id+'</small>'+jobTag(k)+'</span><b>'+esc(k.site)+'</b><small>'+esc(k.subject)+'</small></button>').join("")||'<p>No work orders here yet.</p>')+'</div></aside>'+
      '<div class="dispatch-body">'+drawMap(j)+'<div class="dispatch-bottom"><div class="work-title"><div><small>WORK ORDER #'+j.id+'</small><h3>'+esc(j.site)+'</h3></div>'+jobTag(j)+'</div>'+
      '<p>'+esc(j.subject)+' · '+esc(crewNames[j.crew])+(j.state==="Open"?" · "+eta+" min drive":moving?" · Traveling to site":"")+'</p>'+
      '<div class="buttons">'+(j.state==="Open"?button("send","Dispatch crew","primary","truck")+button("assign","Change crew")+button("detail","Details"):
      moving?button("arrive","Skip to arrival","primary")+button("detail","Details"):
      j.state==="On site"?button("finish","Complete visit","primary","check")+button("detail","Details"):button("report","Download report","primary","down")+button("detail","Details"))+'</div></div></div></div>';
    const chosen=screen.querySelector('.ticket[aria-pressed="true"]');
    if(chosen){
      const q=chosen.parentElement;
      q.scrollTop=chosen.offsetTop-q.offsetTop-28;
      q.scrollLeft=chosen.offsetLeft-q.offsetLeft-6;
    }
    if(onTripVisible())moveVan();
  }
  function onTripVisible(){return ride&&selected===0&&ride.id===jobId}
  function moveVan(){
    const road=$("road");
    if(!road)return;
    const pt=road.getPointAtLength(road.getTotalLength()*Math.min(1,(performance.now()-ride.start)/ride.duration));
    $("van").setAttribute("transform","translate("+pt.x+" "+pt.y+")");
  }
  function drive(){
    if(!ride)return;
    if(performance.now()-ride.start>=ride.duration){arrive();return}
    if(onTripVisible())moveVan();
    ride.frame=requestAnimationFrame(drive);
  }
  function arrive(){
    if(!ride)return;
    cancelAnimationFrame(ride.frame);
    const j=jobs.find(k=>k.id===ride.id);
    j.state="On site";preview=null;crews[j.crew]=j.node;
    ride=null;log(crewNames[j.crew]+" arrived at "+j.site+".");
    if(selected===0)dispatch();else if(selected===2)decisions();
  }
  function send(){
    const j=job();
    if(ride){jobId=ride.id;filter="All";dispatch();note("Finish the active drive before starting another.");return}
    const busy=jobs.find(k=>k.crew===j.crew&&k.state==="On site");
    if(busy){note(crewNames[j.crew]+" is on site at "+busy.site+". Choose a different crew.");return}
    const plan=routeFor(j);
    j.state="En route";j.minutes=plan.minutes;preview=null;
    ride={id:j.id,crew:j.crew,path:routeLine(plan.route),start:performance.now(),duration:matchMedia("(prefers-reduced-motion: reduce)").matches?1:Math.min(7500,3000+plan.minutes*140)};
    log("Dispatched "+crewNames[j.crew]+" to "+j.site+".");dispatch();drive();
  }
  function addJob(record){
    const created={...record,id:1042+jobs.length,state:"Open"};
    jobs.push(created);
    return created;
  }
  function jobForm(node){
    panelFor("New work order",'<form id="create"><label>Customer<input required maxlength="48" name="site" placeholder="Site or company"></label><label>Service needed<input required maxlength="80" name="subject" placeholder="e.g. Inspect cooling unit"></label>'+
      (node===undefined?'<label>District<select name="district">'+options(districts,0)+'</select></label>':'<p>Location set from your map pin.</p>')+
      '<label>Assign crew<select name="crew">'+options(crewNames,0)+'</select></label><label>Priority<select name="urgent">'+options(priority,0)+'</select></label><button class="fw-btn primary">Create work order</button></form>');
    $("create").onsubmit=e=>{
      e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
      if(!v.site.trim()||!v.subject.trim()){e.target.elements[!v.site.trim()?"site":"subject"].value="";e.target.reportValidity();return}
      jobId=addJob({...v,crew:+v.crew,urgent:+v.urgent,node:node??locations[+v.district],body:v.subject}).id;
      panel.close();pointMode=false;filter="All";dispatch();log("Created work order #"+jobId+".");
    };
  }
  function assign(){
    const j=job();
    panelFor("Assign a crew",'<p>Travel times use the current road closures.</p>'+crewNames.map((name,i)=>{
      const busy=jobs.some(k=>k.crew===i&&["En route","On site"].includes(k.state));
      return '<button class="crew" data-crew="'+i+'" '+(busy?'disabled':'')+'><b style="background:'+colors[i]+'">'+initials(i)+'</b>'+name+'<span>'+(busy?"Busy":routeFor(j,i).minutes+" min")+'</span></button>';
    }).join(""));
  }
  function complete(){
    panelFor("Complete visit",'<p>'+esc(job().site)+' · #'+jobId+'</p><form id="sign"><label>Work performed<textarea name="notes" required maxlength="800" rows="3" placeholder="Record what changed on site"></textarea></label>'+
      '<label>Sign-off name<input name="name" required maxlength="50" placeholder="Use a sample name"></label><div class="sign-label">Draw initials (optional) '+button("clear","Clear","small")+'</div>'+
      '<canvas id="ink" width="760" height="172" aria-label="Optional initials pad"></canvas><button class="fw-btn primary">Sign and close job</button></form>');
    const ink=$("ink"),ctx=ink.getContext("2d");
    ctx.lineWidth=4;ctx.lineCap="round";ctx.strokeStyle="#142f88";
    function coords(e){const r=ink.getBoundingClientRect();return [(e.clientX-r.left)*ink.width/r.width,(e.clientY-r.top)*ink.height/r.height]}
    ink.onpointerdown=e=>{ink.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...coords(e))};
    ink.onpointermove=e=>{if(ink.hasPointerCapture(e.pointerId)){ctx.lineTo(...coords(e));ctx.stroke()}};
    $("sign").onsubmit=e=>{
      e.preventDefault();
      const j=job(),v=new FormData(e.target);
      if(!v.get("notes").trim()||!v.get("name").trim()){e.target.elements[!v.get("notes").trim()?"notes":"name"].value="";e.target.reportValidity();return}
      j.notes=v.get("notes");j.signed=v.get("name");j.signature=ink.toDataURL();j.state="Closed";preview=null;
      filter="All";panel.close();dispatch();log("Closed #"+j.id+". Your signed report is ready.");
    };
  }
  function report(){
    const j=job();
    const body='<!doctype html><html lang="en"><meta charset="utf-8"><title>Fieldwork #'+j.id+'</title><style>body{font:17px/1.65 system-ui;max-width:700px;padding:50px;margin:auto;color:#142039}h1{font-size:40px;letter-spacing:-.05em;border-bottom:3px solid #214eff}b{color:#214eff}p{white-space:pre-wrap;overflow-wrap:anywhere}img{max-width:100%}</style><b>INVENTRAWORKS &nbsp; / &nbsp; FIELDWORK DEMO</b><h1>Service report #'+j.id+'</h1><h2>'+esc(j.site)+'</h2><p>'+esc(j.subject)+'<br>Technician &nbsp; '+crewNames[j.crew]+'<br>Travel estimate &nbsp; '+j.minutes+' minutes</p><b>Work performed</b><p>'+esc(j.notes)+'</p><b>Signed off by '+esc(j.signed)+'</b><br><img width="380" alt="Initials" src="'+j.signature+'"><hr><small>Demonstration only · Simulated visit</small></html>';
    save("Service-"+j.id+".html",body,"text/html");
  }
  function inbox(){
    const m=mail[mailId];
    const field=(label,key)=>'<label>'+label+'<input data-key="'+key+'" maxlength="64" value="'+esc(m[key])+'"></label>';
    const select=(label,key,list)=>'<label>'+label+'<select data-key="'+key+'">'+(key==="district"?'<option value="-1">Choose district</option>':'')+options(list,m[key])+'</select></label>';
    screen.innerHTML='<div class="maildesk"><aside><div class="aside-head"><strong>Requests</strong>'+button("compose","New","small","plus")+'</div><div class="queue">'+
      mail.map((r,i)=>'<button class="ticket" data-mail="'+i+'" aria-pressed="'+(i===mailId)+'"><span><small>REQ-'+r.number+'</small>'+tag(r.job?"Booked":r.urgent?"Urgent":"New",r.job?"green":r.urgent?"red":"")+'</span><b>'+esc(r.site||"New request")+'</b><small>'+esc(r.subject)+'</small></button>').join("")+
      '</div></aside><div class="message"><small>INCOMING EMAIL</small><h3>'+esc(m.subject)+'</h3><p class="letter">'+esc(m.body)+'</p><div class="divider"></div>'+
      '<label>Customer reply · draft<textarea rows="6" id="reply" maxlength="1500">'+esc(m.draft||reply(m))+'</textarea></label><div class="buttons">'+button("draft","Save email draft","outline","down")+button("regen","Regenerate","small")+'</div></div>'+
      '<div class="extract"><small>RULE-BASED EXTRACTION</small><h3>Work order</h3><div class="formgrid">'+
      field("Customer","site")+field("Email","email")+select("District","district",districts)+select("Service","type",types)+select("Priority","urgent",priority)+
      '<label>Assign crew<select id="owner">'+options(crewNames,m.crew??m.type%3)+'</select></label></div>'+
      '<p id="mailnote">'+(m.job?"Created work order #"+m.job+".":"Check the details before dispatch. No email is sent.")+'</p>'+
      button("book",m.job?"Open job #"+m.job:"Create work order","primary","arrow")+'</div></div>';
    if(m.job)screen.querySelectorAll(".formgrid input,.formgrid select").forEach(n=>n.disabled=true);
    $("reply").oninput=e=>{m.draft=e.target.value};
    $("owner").onchange=e=>{m.crew=+e.target.value};
    screen.querySelectorAll("[data-key]").forEach(control=>control.oninput=()=>{
      m[control.dataset.key]=control.tagName==="SELECT"?+control.value:control.value;
      preview=null;
      if(!m.draft)$("reply").value=reply(m);
      screen.querySelector('[data-mail][aria-pressed="true"] b').textContent=m.site||"New request";
      screen.querySelector('[data-mail][aria-pressed="true"] .tag').outerHTML=tag(m.urgent?"Urgent":"New",m.urgent?"red":"");
    });
    const t=screen.querySelector('[data-mail][aria-pressed="true"]');
    t.parentElement.scrollTop=t.offsetTop-t.parentElement.offsetTop;
    t.parentElement.scrollLeft=t.offsetLeft-t.parentElement.offsetLeft;
  }
  function compose(){
    panelFor("Process a new email",'<p>Paste a sample message. Use “Site” for the business name and include a district such as Midtown or West End. Use fictional details.</p><form id="receive"><label>Message<textarea id="raw" required maxlength="2000" rows="8" placeholder="From: Robin &lt;robin@example.com&gt;&#10;Site: Maple Cafe, Midtown&#10;Our sink has a leak. Please come ASAP."></textarea></label><div class="buttons">'+button("example","Use sample","outline")+'<button class="fw-btn primary">Extract details</button></div></form>');
    $("receive").onsubmit=e=>{
      e.preventDefault();
      if(!$("raw").value.trim()){$("raw").value="";$("raw").reportValidity();return}
      mail.unshift({...parse($("raw").value),number:201+mail.length});mailId=0;preview=null;panel.close();inbox();
      log("Extracted a request from the new email. Review the fields.");
    };
  }
  function book(m,crew){
    if(m.job||!m.site.trim()||m.district<0)return;
    m.crew=crew;
    m.job=addJob({site:m.site,subject:m.subject===types[m.type]+" request"?m.subject:types[m.type]+" · "+m.subject,node:locations[m.district],crew,urgent:m.urgent,body:m.body}).id;
    m.draft=m.draft||reply(m);
    preview=null;
  }
  function saveDraft(){
    const m=mail[mailId];
    const address=/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(m.email)?m.email:"";
    const msg=["X-Unsent: 1","To: "+address,"Subject: Re: "+m.subject.replace(/[\r\n]/g," "),"MIME-Version: 1.0","Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: 8bit","",$("reply").value.replace(/\r?\n/g,"\r\n")].join("\r\n");
    save("Service-reply.eml",msg,"message/rfc822");
  }
  const conditions=["Priority is","Service is","District is","Message contains"];
  const values=[priority,types,districts];
  const actions=[...crewNames,"Hold for review","Nearest free crew"];
  function evaluate(m){
    if(m.job)return {outcome:"Already booked",crew:-1};
    if(!m.site.trim()||m.district<0)return {outcome:"Missing details",crew:-1};
    const match=rules.field===3?m.body.toLowerCase().includes(rules.value.trim().toLowerCase()):[priority[m.urgent],types[m.type],districts[m.district]][rules.field]===rules.value;
    let crew=match?rules.yes:rules.no;
    if(crew===4){
      const free=crews.map((_,i)=>i).filter(i=>!jobs.some(j=>j.crew===i&&["En route","On site"].includes(j.state)));
      free.sort((a,b)=>City.path(crews[a],locations[m.district],closed).distance-City.path(crews[b],locations[m.district],closed).distance);
      crew=free[0]??3;
    }
    return {match,crew:crew===3?-1:crew,outcome:actions[crew]};
  }
  function builder(){
    const branch=(key,title)=>'<div class="rule-card '+key+'"><small>'+title+'</small><strong>'+icon(key==="yes"?"check":"branch")+'Route request</strong><select aria-label="'+title+' action" id="'+key+'">'+options(actions,rules[key])+'</select></div>';
    screen.innerHTML='<div class="builder"><div class="canvas"><div class="blueprint"><div class="trigger">'+icon("mail")+'Incoming email <span>'+mail.length+' records</span></div><i class="wire"></i>'+
      '<div class="rule-card condition"><strong>'+icon("branch")+'Branch condition</strong><div><select aria-label="Condition" id="condition">'+options(conditions,rules.field)+'</select>'+
      (rules.field===3?'<input aria-label="Search phrase" id="match" maxlength="50" value="'+esc(rules.value)+'" placeholder="Keyword">':'<select aria-label="Match value" id="match">'+options(values[rules.field],values[rules.field].indexOf(rules.value))+'</select>')+'</div></div>'+
      '<div class="fork"></div><div class="branches">'+branch("yes","MATCH")+branch("no","OTHERWISE")+'</div></div>'+
      '<div class="buttons">'+button("test","Preview rules","primary","bolt")+button("preset","Load preset","outline")+'</div></div>'+
      '<div class="results"><small>DISPATCH RULES</small><h3>Run on the inbox</h3><p>Preview assignments first. Each booked request creates one map job and a reply draft.</p>'+
      '<div id="decisions"></div><div class="buttons">'+button("apply","Create jobs","primary")+button("downloadRules","Export rules","outline","down")+'</div></div></div>';
    $("condition").onchange=e=>{rules.field=+e.target.value;rules.value=values[rules.field]?.[0]||"leak";preview=null;builder();$("match").focus()};
    $("match").oninput=e=>{rules.value=rules.field===3?e.target.value:values[rules.field][+e.target.value];preview=null;decisions()};
    for(const key of ["yes","no"])$(key).onchange=e=>{rules[key]=+e.target.value;preview=null;decisions()};
    decisions();
  }
  function decisions(){
    $("decisions").innerHTML=mail.map((m,i)=>{
      const r=preview?.[i];
      return '<button data-openmail="'+i+'"><span>'+esc(m.site||"Missing customer")+'<small>'+types[m.type]+' · '+priority[m.urgent]+'</small></span>'+
        (r?tag(r.outcome,r.crew>=0?"green":""):tag(m.job?"Booked":"Waiting"))+'</button>';
    }).join("");
    const n=preview?.filter(r=>r.crew>=0).length;
    const apply=screen.querySelector('[data-do="apply"]');
    apply.disabled=!n;apply.textContent=n?"Create "+n+(n===1?" job":" jobs"):"Create jobs";
  }
  function testRules(){
    if(!rules.value.trim()){note("Enter a phrase to match.");return}
    preview=mail.map(evaluate);decisions();
    const blueprint=screen.querySelector(".blueprint");
    blueprint.classList.remove("running");void blueprint.offsetWidth;blueprint.classList.add("running");
    if(!preview.some(x=>x.crew>=0))note("No new assignments. Booked requests are skipped.");
    if(innerWidth<=760)$("decisions").scrollIntoView({block:"center"});
  }
  function applyRules(){
    if(!preview)return;
    const batch=preview;
    let first,count=0;
    batch.forEach((r,i)=>{
      if(r.crew<0||mail[i].job)return;
      book(mail[i],r.crew);first??=mail[i].job;count++;
    });
    if(!count)return;
    filter="All";jobId=first;show(0);log("Created "+count+" work order"+(count===1?"":"s")+" and saved the reply drafts.");
  }
  const commands={
    dismiss:()=>panel.close(),
    history:()=>panelFor("Activity log",'<div class="events">'+(activity.map(x=>'<p>'+esc(x)+'</p>').join("")||"<p>Activity will appear here as you work.</p>")+'</div>'+button("saveLog","Download log","outline","down")),
    saveLog:()=>save("Fieldwork-log.txt",activity.slice().reverse().join("\n")),
    undo:()=>panelFor("Reset the workspace?",'<p>Clear your local jobs, drafts, reports and rules and restore the sample records.</p><div class="buttons">'+button("dismiss","Cancel","outline")+button("resetAll","Reset all","primary")+'</div>'),
    resetAll:()=>{if(ride)cancelAnimationFrame(ride.frame);panel.close();fresh();render();note("Sample workspace restored.")},
    expand:()=>{workspace.classList.toggle("large");controls();$("utility").lastElementChild.focus({preventScroll:true})},
    new:()=>jobForm(),pin:()=>{pointMode=!pointMode;dispatch()},
    bridge:()=>{
      if(ride){note("The van is already moving. Change roads before dispatching.");return}
      closed=!closed;dispatch();preview=null;log("Central bridge "+(closed?"closed. Routes recalculated.":"reopened."));
    },
    send,arrive,assign,finish:complete,report,
    clear:()=>{$("ink").getContext("2d").clearRect(0,0,760,172)},
    detail:()=>panelFor("Work order #"+jobId,'<h3>'+esc(job().site)+'</h3><p class="letter">'+esc(job().body)+'</p><p>Assigned to '+crewNames[job().crew]+'</p>'+button("dismiss","Back to dispatch","primary")),
    compose,example:()=>{$("raw").value="From: Morgan Rae <morgan@example.com>\nSite: Maple Cafe, Midtown\n\nOur kitchen sink has a leak. Please send someone ASAP."},
    regen:()=>{mail[mailId].draft="";$("reply").value=reply(mail[mailId])},
    draft:saveDraft,
    book:()=>{
      const m=mail[mailId];
      if(!m.job)book(m,+$("owner").value);
      if(!m.job){$("mailnote").textContent="Enter a customer and select a district to continue.";return}
      jobId=m.job;filter="All";show(0);log("Opened #"+jobId+" from the service inbox.");
    },
    preset:()=>{rules={field:1,value:"Cooling",yes:4,no:1};preview=null;builder()},
    test:testRules,apply:applyRules,
    downloadRules:()=>save("Fieldwork-rules.json",JSON.stringify({trigger:"Incoming service email",when:conditions[rules.field],value:rules.value,match:actions[rules.yes],otherwise:actions[rules.no],skipBooked:true},null,2),"application/json")
  };
  function handle(e){
    const btn=e.target.closest("button,[data-job]"), d=btn?.dataset;
    if(pointMode&&e.target.closest("#streets")){
      const rect=$("streets").getBoundingClientRect();
      jobForm(City.nearest((e.clientX-rect.left)*900/rect.width,(e.clientY-rect.top)*490/rect.height));return;
    }
    if(!d)return;
    if(d.do)commands[d.do]?.();
    if(d.tab!==undefined)show(+d.tab);
    if(d.job){jobId=+d.job;filter=filter==="Closed"&&job().state!=="Closed"?"All":filter;pointMode=false;dispatch()}
    if(d.filter){
      filter=d.filter;
      const found=jobs.find(k=>filter==="All"||(filter==="Closed"?k.state==="Closed":k.state!=="Closed"));
      if(!found){filter="All";note("There are no jobs in this view yet.")}
      else jobId=found.id;
      dispatch();
    }
    if(d.crew!==undefined){job().crew=+d.crew;mail.filter(m=>m.job===jobId).forEach(m=>m.crew=job().crew);panel.close();dispatch();log("Assigned #"+jobId+" to "+crewNames[job().crew]+".")}
    if(d.mail!==undefined){mailId=+d.mail;inbox()}
    if(d.openmail!==undefined){mailId=+d.openmail;show(1)}
  }
  workspace.addEventListener("click",handle);
  panel.addEventListener("click",handle);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!document.querySelector("dialog[open]")){
      if(pointMode){pointMode=false;render()}
      else if(workspace.classList.contains("large"))commands.expand();
    }
  });
  const route=()=>examples.findIndex(x=>"#"+x.key===location.hash);
  show(Math.max(0,route()),false);
  window.addEventListener("hashchange",()=>{
    if(old.includes(location.hash))location.replace("tools.html"+location.hash);
    else if(route()>=0)show(route(),false);
  });
  document.querySelectorAll("[data-example]").forEach(a=>a.onclick=()=>show(+a.dataset.example,false));

  const cinema=$("cinema"),video=cinema.querySelector("video"),clips=[...cinema.querySelectorAll(".chapters button")];
  let movie=0;
  function play(i){
    movie=i;
    clips.forEach((c,j)=>c.setAttribute("aria-pressed",String(i===j)));
    $("transcript").textContent=examples[i].text;
    video.src="assets/tours/"+examples[i].key+".mp4";
    video.play().catch(()=>{});
  }
  document.querySelectorAll(".watch").forEach(b=>b.onclick=()=>{cinema.showModal();play(selected)});
  clips.forEach((b,i)=>b.onclick=()=>play(i));
  $("exit-film").onclick=()=>cinema.close();
  cinema.addEventListener("close",()=>{if(!cinema.open){video.pause();video.removeAttribute("src");video.load()}});
  $("try-demo").onclick=()=>{cinema.close();show(movie);workspace.scrollIntoView({block:"start"})};
})();
