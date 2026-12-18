// Day planner. Times are local wall-clock minutes, and all distances are from the demo map.
const Schedule = (()=>{
  "use strict";
  const header="id,customer,district,service,minutes,priority,earliest,finish_by".split(",");
  const time=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  const parseTime=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):-1;
  function csvLine(s){
    const cells=[];
    let cell="",quoted=false;
    for(let i=0;i<s.length;i++){
      const c=s[i];
      if(c==='"'){
        if(quoted&&s[i+1]==='"'){cell+='"';i++}
        else quoted=!quoted;
      }else if(c===","&&!quoted){cells.push(cell.trim());cell=""}
      else cell+=c;
    }
    if(quoted)throw Error("Unclosed quote");
    return cells.concat(cell.trim());
  }
  function parse(text,districts,jobs){
    const rows=text.trim().split(/\r?\n/);
    if(rows.shift()?.toLowerCase()!==header.join(","))throw Error("Use the sample CSV headers in the same order.");
    if(rows.length<1||rows.length>50)throw Error("Use between 1 and 50 rows.");
    const existing=new Set(jobs.filter(j=>j.external).map(j=>j.external.toLowerCase()));
    const accepted=[],errors=[];
    rows.forEach((line,i)=>{
      try{
        const cells=csvLine(line);
        const [external,site,area,subject,duration,priority,from,to]=cells;
        if(cells.length!==8)throw Error("Expected eight columns");
        const district=districts.findIndex(d=>d.toLowerCase()===area.toLowerCase());
        if(!/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(external))throw Error("Invalid ID");
        if(existing.has(external.toLowerCase()))throw Error("Duplicate ID "+external);
        if(!site||site.length>64||!subject||subject.length>80)throw Error("Check the customer and service");
        if(district<0)throw Error("Unknown district");
        if(!/^\d+$/.test(duration)||+duration<5||+duration>480)throw Error("Use 5–480 service minutes");
        if(!/^(urgent|standard)$/i.test(priority))throw Error("Use Urgent or Standard");
        const earliest=parseTime(from),deadline=parseTime(to);
        if(earliest<480||deadline>1020||deadline-earliest<+duration)throw Error("Check the 08:00–17:00 visit window");
        existing.add(external.toLowerCase());
        accepted.push({external,site,subject,district,duration:+duration,urgent:Number(priority.toLowerCase()==="urgent"),earliest,deadline,body:subject,crew:0});
      }catch(error){errors.push("Row "+(i+2)+" · "+error.message)}
    });
    return {accepted,errors};
  }
  function plan(jobs,crews,closed){
    const travel=new Map();
    function minutes(a,b){
      if(a===b)return 0;
      const key=a*1000+b;
      if(!travel.has(key))travel.set(key,City.path(a,b,closed).minutes);
      return travel.get(key);
    }
    const routes=crews.map((start,crew)=>({
      start,crew,items:[],drive:0,finish:480
    }));
    const pending=jobs.filter(j=>j.state==="Open").map(j=>({
      duration:60,earliest:480,deadline:j.urgent?720:1020,...j
    })).sort((a,b)=>b.urgent-a.urgent||a.deadline-b.deadline||a.id-b.id);
    const held=[];
    // Evaluate insertion into every slot. A new job cannot displace an existing visit past its deadline.
    function simulate(r,list){
      let prev=r.start,finish=480,drive=0;
      for(const done of jobs)if(done.crew===r.crew && done.state!=="Open")finish=Math.max(finish,done.start+done.duration);
      const items=[];
      for(const j of list){
        const leg=minutes(prev,j.node),start=Math.max(finish+leg,j.earliest);
        finish=start+j.duration;
        if(finish>j.deadline||finish>1020)return null;
        drive+=leg;prev=j.node;
        items.push({...j,start,finish,leg,crew:r.crew});
      }
      return {items,drive,finish};
    }
    for(const j of pending){
      let best;
      for(const r of routes){
        if(j.lock!=null&&r.crew!==j.lock)continue;
        for(let pos=0;pos<=r.items.length;pos++){
          const list=r.items.slice();list.splice(pos,0,j);
          const trial=simulate(r,list);
          if(!trial)continue;
          const cost=trial.drive-r.drive+(trial.finish-480)*.075+(j.urgent?(trial.items[pos].start-480)*.3:0);
          if(!best||cost<best.cost)best={r,trial,cost};
        }
      }
      if(best)Object.assign(best.r,best.trial);
      else held.push(j);
    }
    return {routes,held,count:pending.length-held.length};
  }
  function csv(plan,names,date){
    const rows=[["date","technician","order","customer","service","arrival","finish","travel_minutes","status"]];
    for(const r of plan.routes)for(const j of r.items)
      rows.push([date,names[r.crew],j.external??j.id,j.site,j.subject,time(j.start),time(j.finish),j.leg,"Scheduled"]);
    for(const j of plan.held)rows.push([date,"",j.external??j.id,j.site,j.subject,"","","","Needs review"]);
    return csvRows(rows);
  }
  function csvRows(rows){
    return rows.map(row=>row.map(x=>{
      let s=String(x).replace(/[\r\n\t]/g," ");
      if(/^\s*[=+@-]/.test(s))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    }).join(",")).join("\r\n");
  }
  function ics(plan,names,date){
    const clean=s=>String(s).replaceAll("\\","\\\\").replace(/[;,]/g,m=>"\\"+m).replace(/\r?\n/g,"\\n");
    const stamp=new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
    const clock=n=>date.replaceAll("-","")+"T"+time(n).replace(":","")+"00";
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//InventraWorks//Fieldwork//EN","CALSCALE:GREGORIAN"];
    for(const r of plan.routes)for(const j of r.items){
      lines.push("BEGIN:VEVENT","UID:fieldwork-"+date+"-"+(j.external?"ext-"+j.external:j.id)+"@inventraworks.com","DTSTAMP:"+stamp,
        "DTSTART:"+clock(j.start),"DTEND:"+clock(j.finish),"SUMMARY:"+clean(j.site+" — "+j.subject),
        "DESCRIPTION:"+clean(names[r.crew]+" · Work order "+(j.external??j.id)+" · Fieldwork demo"),"END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    const utf8=new TextEncoder();
    return lines.map(line=>{
      let bytes=0,fold="";
      for(const ch of line){
        const n=utf8.encode(ch).length;
        if(bytes+n>74){fold+="\r\n ";bytes=1}
        bytes+=n;fold+=ch;
      }
      return fold;
    }).join("\r\n")+"\r\n";
  }
  return {parse,plan,csv,csvRows,ics,time,parseTime};
})();
