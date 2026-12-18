"use strict";
const examples=[
  {name:"Work orders",key:"orders",guide:"",text:"Find an urgent request, start the visit, record labor and materials, and download a signed service report."},
  {name:"Service inbox",key:"inbox",icon:"mail",prompt:"Convert service emails into dispatch tickets and editable customer replies.",guide:"Open a request or paste a sample message. Review the extracted details, edit the reply and create a dispatch ticket.",text:"A service email becomes a work order. The dispatcher reviews the customer reply and schedules the job."},
  {name:"Automations",key:"rules",icon:"branch",prompt:"Connect our inbox to dispatch using editable routing rules, duplicate checks and a review queue.",guide:"Choose what should trigger a dispatch. Preview both branches, then run your rules against the inbox.",text:"An operator changes the routing rules, previews the affected requests and creates jobs in one batch. A second run skips duplicates."},
  {name:"Day planner",key:"routes",icon:"book",prompt:"Plan field visits around time windows and export a dispatch calendar.",guide:"Import a sample file or use your own CSV. Adjust time windows and save a calendar for the team.",text:"Import six service requests, review the assignments, then download a calendar and apply the schedule to the dispatch board."},
  {name:"Technician schedule",key:"dispatch",icon:"grid",guide:"",text:"Review a technician’s day, open a scheduled visit, and adjust its time on the board."}
];
let selected=0;
(()=>{
  const $=id=>document.getElementById(id), screen=$("screen"), panel=$("edit-panel"), workspace=$("workspace");
  const old=["#order-desk","#invoice-review","#inventory-sync"];
  if(old.includes(location.hash)){location.replace("tools.html"+location.hash);return}
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const icons={
    grid:"M3 4h18v16H3zM3 9h18M3 14h18M9 4v16M16 9v5",
    calendar:"M4 5h16v16H4zM4 10h16M8 3v4m8-4v4",
    list:"M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5",
    left:"m15 6-6 6 6 6",right:"m9 6 6 6-6 6",
    grip:"M9 6h.1M9 12h.1M9 18h.1M15 6h.1M15 12h.1M15 18h.1",
    search:"M17 17l4 4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0",
    play:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8l6 4-6 4z",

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
  const crewNames=Board.names, colors=["#214eff","#008974","#864bc5","#b44361","#976118"];
  const districts=["West End","North Hill","Midtown","East Bank","South Park","Lake District"];
  const locations=[City.id(2,3),City.id(12,2),City.id(5,6),City.id(10,5),City.id(3,8),City.id(13,8)];
  const types=["Cooling","Electrical","Plumbing","Roofing","Maintenance"];
  const priority=["Standard","Urgent"];
  const samples=[
    ["Wren Coffee","Freezer has stopped","From: Lena Ortiz <lena@wren.example>\nSite: Wren Coffee, East Bank\n\nOur walk-in freezer has stopped cooling. This is urgent. Please use the loading dock entrance."],
    ["Union Books","Lighting repair","From: Chris Bell <chris@union.example>\nSite: Union Books, West End\n\nPlease replace the flickering lights in the reading room. Our desk team will let you in."],
    ["Forma Studio","Leaking pipe","From: Jo Ellis <jo@forma.example>\nSite: Forma Studio, North Hill\n\nEmergency repair needed. A pipe is leaking under the sink. Check in at reception."],
    ["Pine House","Roof inspection","From: Sam Lee <sam@pine.example>\nSite: Pine House, South Park\n\nCould you inspect the roof after last night’s hailstorm? Please send an estimate for any damaged shingles. The supervisor has a key."],
    ["Drift Market","Refrigerator service","From: Akira Hall <akira@drift.example>\nSite: Drift Market, Lake District\n\nPlease service our display refrigerator before the weekend."],
  ];
  function parse(body,subject=""){
    const email=body.match(/[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)?.[0]||"";
    const site=body.match(/^(?:site|company|business|location):\s*([^,\n]+)/im)?.[1]?.trim()||"";
    const district=districts.findIndex(d=>body.toLowerCase().includes(d.toLowerCase()));
    const type=/roof|gutter|shingle/i.test(body)?3:/freezer|cooling|hvac|air condition|refrigerat/i.test(body)?0:/light|electric|outlet|power/i.test(body)?1:/plumb|leak|pipe|sink|drain/i.test(body)?2:4;
    const urgent=Number(/\b(urgent|asap|emergency|immediately|outage)\b/i.test(body.replace(/not urgent|non[- ]urgent/ig,"")));
    const contact=body.match(/^from:\s*([^<\n]+)/im)?.[1]?.trim()||"";
    return {body,site,email,district,type,urgent,contact,subject:subject||types[type]+" request",job:null,draft:null};
  }
  function reply(m){
    return "Hello "+(m.contact?.split(" ")[0]||"there")+",\n\nWe received your "+types[m.type].toLowerCase()+" request for "+(m.site||"your site")+". "+(m.urgent?"We’ve flagged it for urgent review. ":"")+"We’ll confirm the arrival window with you before the visit.\n\nFieldwork Service";
  }
  let jobs,crews,mail,jobId,mailId,activity,rules,preview,noticeTimer;
  const job=()=>jobs.find(j=>j.id===jobId);
  const fresh=()=>{
    jobs=Board.seed();
    crews=[City.id(3,5),City.id(2,7),City.id(9,7),City.id(6,2),City.id(12,7)];
    mail=samples.map(([,title,body],i)=>({...parse(body,title),number:201+i}));
    jobId=1042;mailId=0;activity=[];
    rules={field:0,value:"Urgent",yes:0,no:crewNames.length,keyword:""};
    preview=null;
  };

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
    panel.classList.toggle("sheet-panel",!!panel.querySelector(".order-detail, #sign"));
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  let day = Board.today();

  let query = "";
  let queueFilter = "waiting";
  const waiting = j => j.start == null && j.state === "Open";
  const scheduled = j => j.day === day && j.start != null;
  const forPlanner = j => scheduled(j) || waiting(j);
  const iconButton = (key,label,symbol) => `<button data-do="${key}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`;
  function controls(){
    const nav = [["Work orders","list",0],["Schedule","grid",4],["Service inbox","mail",1],["Automations","branch",2],["Day planner","calendar",3]];
    $("sections").innerHTML = nav.map(([label,symbol,index]) =>
      `<button data-tab="${index}" aria-pressed="${selected===index}">${icon(symbol)}<span class="wide-label">${label}</span><span class="short-label">${["Orders","Inbox","Rules","Plan","Schedule"][index]}</span></button>`).join("");
    $("utility").innerHTML = iconButton("tour","Watch walkthroughs","play")+
      iconButton("history","Activity log","history")+iconButton("undo","Reset demo","undo");
    $("title").textContent = examples[selected].name;
    $("view-description").textContent = examples[selected].guide;
    $("page-actions").innerHTML = "";
    if (selected===4 || selected===0) {
      $("page-actions").innerHTML = button("createVisit","New work order","primary","plus");
    }
  }
  function show(index,update=true){
    selected=index;
    document.title=examples[index].name+" | Fieldwork demo";
    screen.ondragstart=screen.ondragover=screen.ondrop=screen.ondragend=null;
    if(update) history.replaceState(null,"",location.pathname+"#"+examples[index].key);
    controls();
    render();
    window.scrollTo({top:0,behavior:"instant"});
  }
  function render(){
    [register,inbox,builder,planner,board][selected]();
  }
  function board(){
    const visits = jobs.filter(scheduled);
    const pending = jobs.filter(waiting);
    const days = `<div class="dates">
      ${button("today","Today")}
      <div class="step-day">${iconButton("previous","Previous day","left")}${iconButton("next","Next day","right")}</div>
      <label class="pick-day">${icon("calendar")}${Board.dayLabel(day)}
        <input type="date" id="shift" aria-label="View schedule date" value="${day}" min="2000-01-01" max="2099-12-31">
      </label></div>`;
    screen.innerHTML = `<section class="calendar">
      <div class="cal-head">${days}<div class="totals"><b>${visits.length}</b> scheduled <span></span><b>${pending.length}</b> unscheduled</div></div>
      ${Board.grid(visits,esc,icon)}
      </section>
      <section class="tray">
        <div class="tray-head"><div class="queues">
          ${[["waiting","Unscheduled",pending.length],["day","Day jobs",visits.length],["all","All jobs",jobs.length]].map(([key,name,count]) =>
            `<button data-queue="${key}" aria-pressed="${queueFilter===key}">${name} <span>${count}</span></button>`).join("")}
        </div>
        <div class="find">${icon("search")}<input type="search" id="search" placeholder="Search jobs" aria-label="Search jobs" value="${esc(query)}"></div></div>
        <div id="job-table"></div>
      </section>`;
    $("shift").onchange=e=>{if(e.target.value && e.target.validity.valid) changeDay(e.target.value)};
    $("shift").onclick=e=>{if(e.target.showPicker) e.target.showPicker()};
    $("search").oninput=e=>{query=e.target.value;jobTable()};
    jobTable();
    Board.bindDrag(screen,jobs,day,next=>{
      const issue = Board.conflict(jobs,next);
      if(issue) return note(issue);
      updateJob(next);
      board();
      log(`Scheduled #${next.id} with ${crewNames[next.crew]} · ${Board.hours(next)}`);
    });
  }
  function changeDay(value){
    day=value;

    board();
  }
  function stepDay(amount){
    const next=new Date(day+"T12:00:00Z");
    next.setUTCDate(next.getUTCDate()+amount);
    if(next.getUTCFullYear()>=2000 && next.getUTCFullYear()<=2099) changeDay(next.toISOString().slice(0,10));
  }
  function jobTable(){
    const records=jobs.filter(j=>queueFilter==="waiting"?waiting(j):queueFilter==="day"?scheduled(j):true)
      .filter(j=>[j.site,j.subject,j.trade,"#"+j.id,crewNames[j.crew],j.state].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a,b)=>queueFilter==="day"?a.start-b.start:b.urgent-a.urgent);
    const rows=records.map(j=>{
      const assigned=j.start!=null;
      const time=assigned ? Board.hours(j) : (j.state==="Open"?"Unscheduled":j.state);
      return `<button class="job-row" data-order="${j.id}" draggable="${j.state==="Open"}">
        <span class="reference">${icon("grip")}#${j.id}</span>
        <span class="customer">${esc(j.site)}<small>${esc(j.subject)}</small></span>
        <span class="trade">${esc(j.trade || "Service")}</span>
        <span>${j.urgent?'<b class="urgent">Urgent</b>':"Standard"}</span>
        <span class="timing">${esc(time)}<small>${assigned?Board.dayLabel(j.day):j.duration+" min"}</small></span>
        <span class="row-action">${waiting(j)?"Schedule":esc(j.state==="Open"?crewNames[j.crew]:j.state)}</span>
      </button>`;
    }).join("");
    $("job-table").innerHTML=rows?`<div class="job-row col-head"><span>Job</span><span>Customer / Service</span><span>Trade</span><span>Priority</span><span>Appointment</span><span>${queueFilter==="waiting"?"":"Assignment / Status"}</span></div>${rows}`:
      `<div class="empty">${query?"No matching jobs in this view.":queueFilter==="waiting"?"All open jobs are scheduled.":"No jobs for this date."}</div>`;
  }
  function updateJob(next){
    Object.assign(jobs.find(j=>j.id===next.id),next);
    for(const m of mail) if(m.job===next.id) m.crew=next.crew;
    preview=null;
  }
  function orderPanel(id){
    const current=jobs.find(j=>j.id===id);
    const j=current || {site:"",subject:"",body:"",crew:0,duration:60,urgent:0,trade:Board.specialties[0],state:"Open"};
    if(current) jobId=id;
    const editable=j.state==="Open";
    const district=j.district ?? Board.area(j.node);
    const tradeIndex=Math.max(0,Board.specialties.indexOf(j.trade));
    let appointment=j.day || day;
    let start=j.start ?? Board.firstSlot(jobs,j,appointment);
    if(start==null && appointment<"2099-12-31"){
      const next=new Date(appointment+"T12:00:00Z");
      next.setUTCDate(next.getUTCDate()+1);
      appointment=next.toISOString().slice(0,10);
      start=Board.firstSlot(jobs,j,appointment);
    }
    start ??= j.earliest ?? 480;
    const field=(label,name,value,max)=>`<label>${label}<input name="${name}" maxlength="${max}" value="${esc(value)}" required></label>`;
    const select=(label,name,values,index)=>`<label>${label}<select name="${name}">${options(values,index)}</select></label>`;
    const visitAction = !current ? "" : j.state==="Closed" ? button("report","Download signed report","primary","down") :
      j.state==="On site" ? button("finish","Complete visit","primary","check") :
      j.start!=null ? button("startVisit","Start visit","primary","check") : "";
    panelFor(current?"Work order #"+j.id:"New work order",`<div class="order-detail">
      ${current?`<h3>${esc(j.site)}</h3><p>${esc(j.subject)} · ${status(j)} · ${esc(j.trade)}</p>`:""}
      ${editable?`<form id="order">
        ${current?"":field("Customer","site","",64)+field("Service","subject","",80)}
        <div class="pair">${select("District","district",districts,district)}${select("Trade","trade",Board.specialties,tradeIndex)}</div>
        <label>Job notes<textarea name="body" maxlength="2000" rows="3">${esc(j.body)}</textarea></label>
        <div class="pair">${select("Technician","crew",crewNames,j.crew)}${select("Priority","urgent",priority,j.urgent)}</div>
        <label>Date<input name="day" type="date" min="2000-01-01" max="2099-12-31" required value="${appointment}"></label>
        <div class="pair"><label>Start time<input type="time" name="start" value="${Schedule.time(start)}" required></label>
        <label>Duration (min)<input type="number" name="duration" min="5" max="480" required value="${j.duration}"></label></div>
        <p role="alert" id="order-error"></p>
        <div class="buttons"><button class="fw-btn primary" type="submit">${j.start!=null?"Save changes":"Schedule job"}</button>
        <button type="submit" class="fw-btn" value="unscheduled" formnovalidate>${j.start!=null?"Unschedule":"Save unscheduled"}</button></div>
      </form>`:`<p>${crewNames[j.crew]} · ${j.start!=null ? Board.dayLabel(j.day)+" · "+Board.hours(j) : j.state}</p><p>${esc(j.notes || j.body)}</p>
        ${j.state==="Closed"?`<div class="charges"><span>Labor<b>${money(j.labor)}</b></span><span>Materials<b>${money(j.materials)}</b></span><strong>Service total<b>${money(j.labor+j.materials)}</b></strong></div><p>Signed by ${esc(j.signed)}</p>`:""}`}
      <div class="buttons">${visitAction}</div></div>`);
    if(!editable)return;
    const form=$("order");
    const suggest=()=>{
      const slot=Board.firstSlot(jobs,{...j,crew:+form.elements.crew.value,duration:+form.elements.duration.value},form.elements.day.value);
      if(slot!=null)form.elements.start.value=Schedule.time(slot);
    };
    form.elements.trade.onchange=()=>{
      form.elements.crew.value=form.elements.trade.value;
      suggest();
    };
    form.elements.crew.onchange=suggest;
    form.elements.day.onchange=suggest;
    const startButton=panel.querySelector('[data-do="startVisit"]');
    if(startButton) $("order").oninput=()=>{
      startButton.disabled=true;
      startButton.title="Save your changes before starting the visit.";
    };
    $("order").onsubmit=e=>{
      e.preventDefault();
      const data=Object.fromEntries(new FormData(e.target));
      const unplanned=e.submitter?.value==="unscheduled";
      const error=$("order-error");
      const duration=Number(data.duration);
      if(!current && (!data.site.trim() || !data.subject.trim())){error.textContent="Enter a customer and service.";return}
      if(!Number.isInteger(duration) || duration<5 || duration>480){error.textContent="Enter a duration of 5 to 480 minutes.";return}
      const next={...j,body:data.body.trim(),crew:+data.crew,urgent:+data.urgent,duration,
        day:unplanned?null:data.day,start:unplanned?null:Schedule.parseTime(data.start)};
      if(!current)Object.assign(next,{site:data.site.trim(),subject:data.subject.trim()});
      next.trade=Board.specialties[data.trade];
      next.district=+data.district;
      if(!current || next.district!==district)next.node=locations[next.district];
      if(!unplanned){
        const issue=Board.conflict(jobs,next);
        if(issue){error.textContent=issue;return}
        day=next.day;
      }
      if(current) updateJob(next);
      const saved=current ? next : addJob(next);
      jobId=saved.id;

      queueFilter=unplanned?"waiting":"day";
      query="";
      panel.close();
      if(selected===0)filters={...baseFilters};
      render();
      orderPanel(saved.id);
      log(`${unplanned?"Saved unscheduled":"Scheduled"} · #${saved.id} ${saved.site}`);
    };
  }
  const money = value => value.toLocaleString("en-US",{style:"currency",currency:"USD"});
  const status = j => j.state==="Closed" ? "Completed" : j.state==="On site" ? "In progress" : waiting(j) ? "Unscheduled" : "Scheduled";
  const statuses = ["All orders","Unscheduled","Scheduled","In progress","Completed"];
  const baseFilters = {search:"",trade:"",crew:"",priority:"",state:0,sort:"id",ascending:false};
  let filters = {...baseFilters};
  function filteredOrders(){
    const key=filters.sort;
    return jobs.filter(j=>{
      if(filters.state && status(j)!==statuses[filters.state])return false;
      if(filters.trade && j.trade!==filters.trade)return false;
      if(filters.crew && crewNames[j.crew]!==filters.crew)return false;
      if(filters.priority && priority[j.urgent]!==filters.priority)return false;
      return [j.site,j.subject,"#"+j.id,crewNames[j.crew],j.trade].join(" ").toLowerCase().includes(filters.search.toLowerCase().trim());
    }).sort((a,b)=>{
      function value(j){
        if(key==="day")return (j.day || "9999")+Schedule.time(j.start??0);
        if(key==="crew")return crewNames[j.crew];
        if(key==="state")return status(j);
        return j[key];
      }
      return String(value(a)).localeCompare(String(value(b)),"en",{numeric:true})*(filters.ascending?1:-1);
    });
  }
  function register(){
    const select=(name,label,values)=>`<label>${label}<select data-field="${name}"><option value="">All</option>${values.map(value=>`<option ${value===filters[name]?"selected":""}>${esc(value)}</option>`).join("")}</select></label>`;
    screen.innerHTML=`<div class="register">
      <div class="criteria">
        <label>Search<div class="find">${icon("search")}<input id="lookup" type="search" value="${esc(filters.search)}" placeholder="Order, customer or service"></div></label>
        ${select("trade","Trade",Board.specialties)}${select("crew","Technician",crewNames)}${select("priority","Priority",priority)}
        ${button("clearFilters","Clear filters","small")}
      </div>
      <div class="states">${statuses.map((label,i)=>`<button data-state="${i}" aria-pressed="${i===filters.state}">${label} <b>${jobs.filter(j=>!i||status(j)===label).length}</b></button>`).join("")}</div>
      <div class="results-bar"><strong id="match-count"></strong>${button("exportOrders","Export CSV","outline","down")}</div>
      <div id="order-results"></div></div>`;
    $("lookup").oninput=e=>{filters.search=e.target.value;orderTable()};
    screen.querySelectorAll("[data-field]").forEach(select=>select.onchange=e=>{
      filters[select.dataset.field]=e.target.value;
      orderTable();
    });
    orderTable();
  }
  function orderTable(){
    const found=filteredOrders();
    $("match-count").textContent=found.length+" work order"+(found.length===1?"":"s");
    const columns=[["id","Order"],["site","Customer / Service"],["trade","Trade"],["urgent","Priority"],["day","Appointment"],["crew","Technician"],["state","Status"]];
    $("order-results").innerHTML=`<div class="register-row labels">${columns.map(([key,title])=>
      `<button data-sort="${key}">${title}${filters.sort===key?(filters.ascending?" ↑":" ↓"):""}</button>`).join("")}</div>`+
      (found.map(j=>`<button class="register-row order-record" data-order="${j.id}">
      <span class="ref">#${j.id}</span><span class="customer">${esc(j.site)}<small>${esc(j.subject)}</small></span>
      <span class="trade">${esc(j.trade)}</span><span class="priority">${j.urgent?'<b class="urgent">Urgent</b>':"Standard"}</span>
      <span class="timing">${j.day?Board.dayLabel(j.day).slice(5)+`<small>${Board.hours(j)}</small>`:"—"}</span>
      <span class="worker">${Board.photo(j.crew)}${crewNames[j.crew]}</span>
      <span class="status s${statuses.indexOf(status(j))}">${status(j)}</span>${icon("right")}</button>`).join("")||'<div class="empty">No work orders match your filters.</div>');
    screen.querySelector('[data-do="exportOrders"]').disabled=!found.length;
  }
  function exportOrders(){
    const rows=[["Order","Customer","Service","Trade","Priority","Date","Start","Minutes","Technician","Status","Labor","Materials","Total"]];
    for(const j of filteredOrders())rows.push([j.id,j.site,j.subject,j.trade,priority[j.urgent],j.day??"",j.day?Schedule.time(j.start):"",j.duration,crewNames[j.crew],status(j),j.labor??"",j.materials??"",j.state==="Closed"?(j.labor+j.materials).toFixed(2):""]);
    save("Fieldwork-orders.csv",Schedule.csvRows(rows),"text/csv");
    log("Exported "+(rows.length-1)+" work orders.");
  }

  const tag=(text,tone="")=>'<span class="tag '+tone+'">'+esc(text)+'</span>';

  function picker(records,key,index,label){
    return '<select class="record-picker" aria-label="'+label+'" data-picker="'+key+'">'+records.map((r,i)=>
      '<option value="'+(key==="job"?r.id:i)+'" '+((key==="job"?r.id:i)===index?'selected':'')+'>'+esc((key==="job"?"#"+r.id:"REQ-"+r.number)+" · "+(r.site||"New request")+" · "+(key==="job"?status(r):r.job?"Booked":r.urgent?"Urgent":"New"))+'</option>').join("")+'</select>';
  }
  screen.addEventListener("change",e=>{
    if(e.target.dataset.picker==="mail"){mailId=+e.target.value;inbox()}
  });
  function addJob(record){
    const created={duration:60,day:null,start:null,trade:Board.specialties[record.crew],...record,id:1042+jobs.length,state:"Open"};
    jobs.push(created);
    return created;
  }
  function complete(){
    panelFor("Complete visit",'<p>'+esc(job().site)+' · #'+jobId+'</p><form id="sign"><label>Work performed<textarea name="notes" required maxlength="800" rows="3" placeholder="Record what changed on site"></textarea></label>'+
      '<div class="pair"><label>Labor ($)<input type="number" name="labor" min="0" step=".01" max="100000" required value="0"></label><label>Materials ($)<input type="number" name="materials" min="0" step=".01" max="100000" required value="0"></label></div><label>Sign-off name<input name="name" required maxlength="50" placeholder="Use a sample name"></label><div class="sign-label">Draw initials (optional) '+button("clear","Clear","small")+'</div>'+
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
      j.labor=Number(v.get("labor"));j.materials=Number(v.get("materials"));j.notes=v.get("notes");j.signed=v.get("name");j.signature=ink.toDataURL();j.state="Closed";preview=null;
      panel.close();render();
      log("Closed #"+j.id+". Your signed report is ready.");
      orderPanel(j.id);
    };
  }
  function report(){
    const j=job();
    const body='<!doctype html><html lang="en"><meta charset="utf-8"><title>Fieldwork #'+j.id+'</title><style>body{font:17px/1.65 system-ui;max-width:700px;padding:50px;margin:auto;color:#142039}h1{font-size:40px;letter-spacing:-.05em;border-bottom:3px solid #214eff}b{color:#214eff}p{white-space:pre-wrap;overflow-wrap:anywhere}img{max-width:100%}</style><b>INVENTRAWORKS &nbsp; / &nbsp; FIELDWORK DEMO</b><h1>Service report #'+j.id+'</h1><h2>'+esc(j.site)+'</h2><p>'+esc(j.subject)+'<br>'+Board.dayLabel(j.day)+' · '+Board.hours(j)+'<br>Technician &nbsp; '+crewNames[j.crew]+'<br>Travel estimate &nbsp; '+j.minutes+' minutes</p><b>Work performed</b><p>'+esc(j.notes)+'</p><p>Labor '+money(j.labor)+' · Materials '+money(j.materials)+'<br><strong>Service total '+money(j.labor+j.materials)+'</strong></p><b>Signed off by '+esc(j.signed)+'</b>'+(j.signature?'<br><img width="380" alt="Initials" src="'+j.signature+'">':'')+'<hr><small>Demonstration only · Simulated visit</small></html>';
    save("Service-"+j.id+".html",body,"text/html");
  }
  function inbox(){
    const m=mail[mailId];
    const field=(label,key)=>'<label>'+label+'<input data-key="'+key+'" maxlength="64" value="'+esc(m[key])+'"></label>';
    const select=(label,key,list)=>'<label>'+label+'<select data-key="'+key+'">'+(key==="district"?'<option value="-1">Choose district</option>':'')+options(list,m[key])+'</select></label>';
    screen.innerHTML='<div class="maildesk"><aside><div class="aside-head"><strong>Requests</strong>'+button("compose","New","small","plus")+'</div>'+picker(mail,"mail",mailId,"Select request")+'<div class="queue">'+
      mail.map((r,i)=>'<button class="ticket" data-mail="'+i+'" aria-pressed="'+(i===mailId)+'"><span><small>REQ-'+r.number+'</small>'+tag(r.job?"Booked":r.urgent?"Urgent":"New",r.job?"green":r.urgent?"red":"")+'</span><b>'+esc(r.site||"New request")+'</b><small>'+esc(r.subject)+'</small></button>').join("")+
      '</div></aside><div class="message"><small>INCOMING EMAIL</small><h3>'+esc(m.subject)+'</h3><p class="letter">'+esc(m.body)+'</p><div class="divider"></div>'+
      '<label>Customer reply · draft<textarea rows="6" id="reply" maxlength="1500">'+esc(m.draft??reply(m))+'</textarea></label><div class="buttons">'+button("draft","Save email draft","outline","down")+button("regen","Regenerate","small")+'</div></div>'+
      '<div class="extract"><small>RULE-BASED EXTRACTION</small><h3>Work order</h3><div class="formgrid">'+
      field("Customer","site")+field("Email","email")+select("District","district",districts)+select("Service","type",types)+select("Priority","urgent",priority)+
      '<label>Assign crew<select id="owner">'+options(crewNames,m.crew??m.type)+'</select></label></div>'+
      '<p id="mailnote">'+(m.job?"Created work order #"+m.job+".":"Check the details before dispatch. No email is sent.")+'</p>'+
      button("book",m.job?"Open job #"+m.job:"Create work order","primary","arrow")+'</div></div>';
    if(m.job)screen.querySelectorAll(".formgrid input,.formgrid select").forEach(n=>n.disabled=true);
    $("reply").oninput=e=>{m.draft=e.target.value};
    $("owner").onchange=e=>{m.crew=+e.target.value};
    screen.querySelectorAll("[data-key]").forEach(control=>control.oninput=()=>{
      m[control.dataset.key]=control.tagName==="SELECT"?+control.value:control.value;
      preview=null;
      if(m.draft===null)$("reply").value=reply(m);
      screen.querySelector('[data-mail][aria-pressed="true"] b').textContent=m.site||"New request";
      screen.querySelector('.record-picker').options[mailId].textContent="REQ-"+m.number+" · "+(m.site||"New request")+" · "+(m.urgent?"Urgent":"New");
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
    m.job=addJob({site:m.site,subject:m.subject===types[m.type]+" request"?m.subject:types[m.type]+" · "+m.subject,district:m.district,trade:Board.specialties[m.type],node:locations[m.district],crew,urgent:m.urgent,body:m.body}).id;
    m.draft=m.draft??reply(m);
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
  function evaluate(m,claimed){
    if(m.job)return {outcome:"Already booked",crew:-1};
    if(!m.site.trim()||m.district<0)return {outcome:"Missing details",crew:-1};
    const match=rules.field===3?m.body.toLowerCase().includes(rules.value.trim().toLowerCase()):[priority[m.urgent],types[m.type],districts[m.district]][rules.field]===rules.value;
    let crew=match?rules.yes:rules.no;
    if(crew===crewNames.length+1){
      const free=crews.map((_,i)=>i).filter(i=>!claimed.has(i)&&!jobs.some(j=>j.crew===i&&j.state==="On site"));
      free.sort((a,b)=>City.path(crews[a],locations[m.district]).distance-City.path(crews[b],locations[m.district]).distance);
      crew=free[0]??crewNames.length;
      if(crew!==crewNames.length)claimed.add(crew);
    }
    return {match,crew:crew===crewNames.length?-1:crew,outcome:actions[crew]};
  }
  function builder(){
    const branch=(key,title)=>'<div class="rule-card '+key+'"><small>'+title+'</small><strong>'+icon(key==="yes"?"check":"branch")+'Route request</strong><select aria-label="'+title+' action" id="'+key+'">'+options(actions,rules[key])+'</select></div>';
    screen.innerHTML='<div class="builder"><div class="canvas"><div class="blueprint"><div class="trigger">'+icon("mail")+'Incoming email <span>'+mail.length+' records</span></div><i class="wire"></i>'+
      '<div class="rule-card condition"><strong>'+icon("branch")+'Branch condition</strong><div><select aria-label="Condition" id="condition">'+options(conditions,rules.field)+'</select>'+
      (rules.field===3?'<input aria-label="Search phrase" id="match" maxlength="50" value="'+esc(rules.value)+'" placeholder="Keyword">':'<select aria-label="Match value" id="match">'+options(values[rules.field],values[rules.field].indexOf(rules.value))+'</select>')+'</div></div>'+
      '<div class="fork"></div><div class="branches">'+branch("yes","MATCH")+branch("no","OTHERWISE")+'</div></div>'+
      '<div class="buttons">'+button("test","Preview rules","primary","bolt")+button("preset","Load preset","outline")+'</div></div>'+
      '<div class="results"><small>DISPATCH RULES</small><h3>Run on the inbox</h3><p id="prediction" role="status"></p>'+
      '<div id="decisions"></div><div class="buttons">'+button("apply","Create jobs","primary")+button("downloadRules","Export rules","outline","down")+'</div></div></div>';
    $("condition").onchange=e=>{rules.field=+e.target.value;rules.value=values[rules.field]?.[0]||"leak";preview=null;builder();$("match").focus()};
    $("match").oninput=e=>{rules.value=rules.field===3?e.target.value:values[rules.field][+e.target.value];preview=null;decisions()};
    for(const key of ["yes","no"])$(key).onchange=e=>{rules[key]=+e.target.value;preview=null;decisions()};
    decisions();
  }
  function decisions(){
    $("decisions").innerHTML=mail.map((m,i)=>{
      const r=preview?.[i];
      const reason=r?.match===true?"Matched":r?.match===false?"Otherwise":types[m.type];
      return '<button data-openmail="'+i+'"><span>'+esc(m.site||"Missing customer")+'<small>'+reason+' · '+priority[m.urgent]+'</small></span>'+
        (r?tag(r.outcome,r.crew>=0?"green":""):tag(m.job?"Booked":"Waiting"))+'</button>';
    }).join("");
    const n=preview?.filter(r=>r.crew>=0).length;
    for (const [key,match] of [["yes",true],["no",false]]){
      const branch=screen.querySelector("."+key+" small");
      const label=match?"MATCH":"OTHERWISE";
      const count=preview?.filter(r=>r.match===match).length;
      branch.textContent=preview?label+" · "+count:label;
    }
    $("prediction").textContent=preview?
      (n+" ready · "+preview.filter(r=>r.crew<0&&r.outcome!=="Already booked").length+" for review · "+preview.filter(r=>r.outcome==="Already booked").length+" already booked"):
      "Preview assignments first. Each booked request creates one work order and a reply draft.";
    const apply=screen.querySelector('[data-do="apply"]');
    apply.disabled=!n;apply.textContent=n?"Create "+n+(n===1?" job":" jobs"):"Create jobs";
  }
  function testRules(){
    if(!rules.value.trim()){note("Enter a phrase to match.");return}
    // Nearest-free assignments consume a crew once per batch. Named crews can queue work.
    const claimed=new Set();
    preview=mail.map(m=>evaluate(m,claimed));decisions();
    const blueprint=screen.querySelector(".blueprint");
    blueprint.classList.remove("running");void blueprint.offsetWidth;blueprint.classList.add("running");
    if(!preview.some(x=>x.crew>=0))note("No new assignments. Booked requests are skipped.");
    if(innerWidth<=800)$("decisions").scrollIntoView({block:"center"});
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
    jobId=first;queueFilter="waiting";query="";filters={...baseFilters};show(0);log("Created "+count+" work order"+(count===1?"":"s")+" and saved the reply drafts.");
  }
  const sampleCalls=`id,customer,district,service,minutes,priority,earliest,finish_by
S-771,Harbor Dental,East Bank,Check compressor,45,Urgent,09:00,10:30
S-772,Cedar Books,Midtown,Repair entry lights,60,Standard,10:00,14:00
S-773,Cloud Bakery,West End,Service oven,75,Urgent,08:00,10:30
S-774,Elm Gallery,South Park,Inspect water line,30,Standard,13:00,16:30
S-775,Fox Studios,North Hill,Install thermostat,45,Standard,11:00,14:30
S-776,"Oak, Ink & Paper",Lake District,Replace filter,45,Standard,09:00,12:00`;
  let schedule,records;
  function planner(){
    const candidates=jobs.filter(forPlanner).map(j=>({
      ...j, lock: j.lock===undefined ? Board.specialties.indexOf(j.trade) : j.lock
    }));
    schedule=Schedule.plan(candidates,crews);
    const time=Schedule.time;
    const cols=schedule.routes.map(r=>
      '<section class="itinerary" style="--crew:'+colors[r.crew]+'">'+
        '<div class="person">'+Board.photo(r.crew)+'<div><b>'+crewNames[r.crew]+'</b><small>'+(r.items.length+(r.items.length===1?" visit · ":" visits · ")+r.drive+" min driving")+'</small></div></div>'+
        '<div class="visits">'+(r.items.map(j=>
          '<button class="visit" data-visit="'+j.id+'"><span><b>'+time(j.start)+' – '+time(j.finish)+'</b>'+tag(j.urgent?"Urgent":j.leg+" min drive",j.urgent?"red":"")+'</span><strong>'+esc(j.site)+'</strong><small>'+esc(j.subject)+'</small></button>'
        ).join("")||'<p>'+("No visits assigned.")+'</p>')+'</div></section>').join("");
    const held=schedule.held.map(j=>'<button data-visit="'+j.id+'">'+esc(j.site)+' ↗</button>').join("");
    screen.innerHTML='<div class="plan-view"><div class="plan-head"><div><small>SHIFT · 08:00 – 17:00</small><h3>Day planner</h3></div>'+
      '<div class="buttons"><input type="date" min="2000-01-01" max="2099-12-31" aria-label="Schedule date" id="day" value="'+day+'">'+button("import","Import CSV","outline","plus")+'</div></div>'+
      '<p>Review assignments by trade and time window. Applying this plan returns any visits that don’t fit to the unscheduled queue.</p>'+
      '<div class="itineraries">'+cols+'</div>'+
      (held?'<div class="conflicts"><b>Needs review</b> '+held+'</div>':'')+
      '<div class="plan-actions"><div><strong>'+schedule.count+' scheduled</strong><small> · '+schedule.held.length+' need review</small></div><div class="buttons">'+button("csvPlan","CSV","outline","down")+button("calendar","Calendar","outline","down")+button("publishPlan","Apply to dispatch","primary","arrow")+'</div></div></div>';
    $("day").onchange=()=>{
      if(!$("day").checkValidity()||!$("day").value){$("day").value=day;return}
      day=$("day").value;planner();
    };
    for(const key of ["calendar","publishPlan"])screen.querySelector('[data-do="'+key+'"]').disabled=!schedule.count;
  }
  function visit(id){
    const j=jobs.find(k=>k.id===id);
    const proposed=schedule.routes.flatMap(r=>r.items).find(k=>k.id===id);
    panelFor("Visit preferences",'<h3>'+esc(j.site)+'</h3><p>'+esc(j.subject)+'</p><p>'+(proposed?crewNames[proposed.crew]+' · '+proposed.leg+' min drive':"No slot fits. Widen the window or choose another crew.")+'</p>'+
      '<form id="prefs"><label>Technician<select name="lock">'+options(["Best available",...crewNames],j.lock===undefined ? Board.specialties.indexOf(j.trade)+1 : j.lock==null?0:j.lock+1)+'</select></label>'+
      '<label>Service duration in minutes<input required type="number" name="duration" min="5" max="480" value="'+(j.duration??60)+'"></label>'+
      '<div class="hours"><label>Earliest arrival<input name="earliest" type="time" required min="08:00" max="17:00" value="'+Schedule.time(j.earliest??480)+'"></label>'+
      '<label>Finish by<input name="deadline" type="time" required min="08:00" max="17:00" value="'+Schedule.time(j.deadline??(j.urgent?720:1020))+'"></label></div>'+
      '<p id="pref-error" role="status"></p><button class="fw-btn primary">Replan visits</button></form>');
    $("prefs").onsubmit=e=>{
      e.preventDefault();
      const v=Object.fromEntries(new FormData(e.target));
      const earliest=Schedule.parseTime(v.earliest),deadline=Schedule.parseTime(v.deadline),duration=+v.duration;
      if(earliest+duration>deadline){$("pref-error").textContent="The window is shorter than the visit. Choose a later finish.";return}
      Object.assign(j,{earliest,deadline,duration,lock:+v.lock?+v.lock-1:null});
      panel.close();planner();log("Replanned visits for "+j.site+".");
    };
  }
  function importPanel(){
    records=null;
    panelFor("Import service calls",'<p>Use the <a href="assets/service-requests.csv" download>CSV template</a> with up to 50 requests. Use fictional customer details and the six demo districts.</p>'+
      '<div class="buttons">'+button("trySample","Try sample file","outline","book")+'</div>'+
      '<label class="import-box">Choose a CSV<input type="file" accept=".csv,text/csv" id="csvFile"></label>'+
      '<p id="review-status" role="status"></p><div id="verify-file"></div>'+
      '<div class="buttons">'+button("dismiss","Cancel","outline")+button("accept","Add requests","primary")+'</div>');
    panel.querySelector('[data-do="accept"]').disabled=true;
    $("csvFile").onchange=()=>loadRecords($("csvFile").files[0]);
  }
  let readId=0;
  async function loadRecords(file){
    const token=++readId;
    const accept=panel.querySelector('[data-do="accept"]');
    accept.disabled=true;records=null;$("verify-file").replaceChildren();
    $("review-status").textContent="Reading file…";
    try{
      if(!file||file.size>150000)throw Error("Choose a CSV smaller than 150 KB.");
      const text=await file.text();
      if(token!==readId||!accept.isConnected)return;
      records=Schedule.parse(text,districts,jobs);
      const {accepted,errors}=records;
      $("review-status").textContent=accepted.length+" ready · "+errors.length+" skipped";
      $("verify-file").innerHTML=errors.map(msg=>'<p class="warning">'+esc(msg)+'</p>').join("")+accepted.map(r=>'<p><b>'+esc(r.site)+'</b> · '+districts[r.district]+' · '+r.duration+' min</p>').join("");
      accept.disabled=!accepted.length;
      accept.textContent="Add "+accepted.length+(accepted.length===1?" request":" requests");
    }catch(e){
      if(token===readId&&accept.isConnected)$("review-status").textContent=e.message;
    }
  }
  function applyPlan(){
    const stops=schedule.routes.flatMap(r=>r.items).sort((a,b)=>a.start-b.start);
    if(!stops.length)return;
    for(const j of jobs){
      if(j.state!=="Open" || !forPlanner(j))continue;
      const s=stops.find(k=>k.id===j.id);
      if(s){
        j.crew=s.crew;
        j.day=day;j.start=s.start;
        mail.filter(m=>m.job===j.id).forEach(m=>m.crew=s.crew);
      }else { j.day=null; j.start=null; }
    }
    jobId=stops[0].id;queueFilter="day";query="";show(4);log("Applied "+stops.length+" visits to dispatch. "+schedule.held.length+" left for review.");
  }

  const commands={
    previous:()=>stepDay(-1),next:()=>stepDay(1),today:()=>changeDay(Board.today()),
    createVisit:()=>orderPanel(),
    exportOrders,
    clearFilters:()=>{filters={...baseFilters};register()},
    startVisit:()=>{
      const j=job();
      const busy=jobs.find(other=>other.crew===j.crew && other.state==="On site");
      if(busy){$("order-error").textContent="Finish #"+busy.id+" before starting a new visit.";return}
      j.minutes=City.path(crews[j.crew],j.node).minutes;
      crews[j.crew]=j.node;
      j.state="On site";
      preview=null;
      log("Started visit #"+j.id+".");
      render();
      orderPanel(j.id);
    },
    tour:()=>{cinema.showModal();play(selected)},
    import:importPanel,
    trySample:()=>{
      $("csvFile").value="";
      loadRecords(new Blob([sampleCalls],{type:"text/csv"}));
    },
    accept:()=>{
      if(!records?.accepted.length)return;
      for(const r of records.accepted)addJob({...r,trade:Board.classify(r.subject),node:locations[r.district]});
      const n=records.accepted.length;
      records=null;panel.close();planner();log("Added "+n+" service requests to the workspace.");
    },
    csvPlan:()=>save("Fieldwork-"+day+".csv",Schedule.csv(schedule,crewNames,day),"text/csv"),
    calendar:()=>save("Fieldwork-"+day+".ics",Schedule.ics(schedule,crewNames,day),"text/calendar"),
    publishPlan:applyPlan,
    dismiss:()=>panel.close(),
    history:()=>panelFor("Activity log",'<div class="events">'+(activity.map(x=>'<p>'+esc(x)+'</p>').join("")||"<p>Activity will appear here as you work.</p>")+'</div>'+button("saveLog","Download log","outline","down")),
    saveLog:()=>save("Fieldwork-log.txt",activity.slice().reverse().join("\n")),
    undo:()=>panelFor("Reset the workspace?",'<p>Clear your local jobs, drafts, reports and rules and restore the sample records.</p><div class="buttons">'+button("dismiss","Cancel","outline")+button("resetAll","Reset all","primary")+'</div>'),
    resetAll:()=>{filters={...baseFilters};panel.close();day=Board.today();queueFilter="waiting";query="";fresh();render();note("Sample workspace restored.")},
    finish:complete,report,
    clear:()=>{$("ink").getContext("2d").clearRect(0,0,760,172)},
    compose,example:()=>{$("raw").value="From: Morgan Rae <morgan@example.com>\nSite: Maple Cafe, Midtown\n\nOur kitchen sink has a leak. Please send someone ASAP."},
    regen:()=>{mail[mailId].draft=null;$("reply").value=reply(mail[mailId])},
    draft:saveDraft,
    book:()=>{
      const m=mail[mailId];
      if(!m.job)book(m,+$("owner").value);
      if(!m.job){$("mailnote").textContent="Enter a customer and select a district to continue.";return}
      jobId=m.job;queueFilter="waiting";query="";filters={...baseFilters};show(0);orderPanel(jobId);log("Opened #"+jobId+" from the service inbox.");
    },
    preset:()=>{rules={field:1,value:"Cooling",yes:crewNames.length+1,no:1};preview=null;builder()},
    test:testRules,apply:applyRules,
    downloadRules:()=>save("Fieldwork-rules.json",JSON.stringify({trigger:"Incoming service email",when:conditions[rules.field],value:rules.value,match:actions[rules.yes],otherwise:actions[rules.no],skipBooked:true},null,2),"application/json")
  };
  function handle(e){
    const btn=e.target.closest("button,[data-job]"), d=btn?.dataset;
    if(!d)return;
    if(d.state!==undefined){
      filters.state=Number(d.state);
      register();
      screen.querySelector('[data-state="'+d.state+'"]').scrollIntoView({block:"nearest",inline:"nearest"});
    }
    if(d.sort){
      filters.ascending=filters.sort===d.sort?!filters.ascending:true;
      filters.sort=d.sort;
      orderTable();
      $("order-results").querySelector('[data-sort="'+d.sort+'"]').focus({preventScroll:true});
    }
    if(d.queue){queueFilter=d.queue;board()}
    if(d.order)orderPanel(Number(d.order));
    if(d.do)commands[d.do]?.();
    if(d.visit)visit(+d.visit);
    if(d.tab!==undefined){
      show(+d.tab);
      $("sections").querySelector('[data-tab="'+d.tab+'"]').focus({preventScroll:true});
    }
    if(d.mail!==undefined){mailId=+d.mail;inbox()}
    if(d.openmail!==undefined){mailId=+d.openmail;show(1)}
  }
  workspace.addEventListener("click",handle);
  panel.addEventListener("click",handle);
  fresh();
  const route=()=>location.hash==="#map"?0:examples.findIndex(x=>"#"+x.key===location.hash);
  const example = new URLSearchParams(location.search).get("example");
  if(example==="roofing") mailId=3;
  if(example==="plumbing") rules={field:1,value:"Plumbing",yes:2,no:crewNames.length};
  show(route()<0?0:route(),false);
  if(example==="electrical")orderPanel(1057);
  if(example==="hvac")orderPanel(1059);
  window.addEventListener("hashchange",()=>{
    if(old.includes(location.hash))location.replace("tools.html"+location.hash);
    else if(route()>=0)show(route(),false);
  });


  const cinema=$("cinema"),video=cinema.querySelector("video"),clips=[...cinema.querySelectorAll(".chapters button")];
  let movie=0;
  function play(i){
    movie=i;
    clips.forEach((c,j)=>c.setAttribute("aria-pressed",String(i===j)));
    $("transcript").textContent=examples[i].text;
    video.src="assets/tours/"+(i===0?"work-orders":examples[i].key)+".mp4?v=3";
    video.play().catch(()=>{});
  }

  clips.forEach((b,i)=>b.onclick=()=>play(i));
  $("exit-film").onclick=()=>cinema.close();
  cinema.addEventListener("close",()=>{if(!cinema.open){video.pause();video.removeAttribute("src");video.load()}});
  $("try-demo").onclick=()=>{cinema.close();show(movie);workspace.scrollIntoView({block:"start"})};
})();
