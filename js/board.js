"use strict";

// All records belong to this browser session. Times are local minutes from midnight.
const Board = (() => {
  const names = ["Maya Chen", "Eli Brooks", "Noah Patel", "Tessa Grant", "Luis Reyes"];
  const specialties = ["HVAC", "Electrical", "Plumbing", "Roofing", "Maintenance"];
  const shiftStart = 480;
  const shiftEnd = 1020;
  const span = shiftEnd - shiftStart;
  const percent = minutes => minutes * 100 / span + "%";
  const today = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const dayLabel = day => new Date(day + "T12:00").toLocaleDateString("en-US", {
    weekday:"short", month:"short", day:"numeric", year:"numeric"
  });
  function clock(minutes) {
    const h = Math.floor(minutes / 60);
    return (h % 12 || 12) + ":" + String(minutes % 60).padStart(2,"0") + (h < 12 ? " AM" : " PM");
  }
  const hours = job => clock(job.start) + " – " + clock(job.start + job.duration);
  const photo = index => `<i class="photo" aria-hidden="true" style="background-position:${index%3*50}% ${Math.floor(index/3)*100}%"></i>`;
  function seed() {
    const rows = [
      ["Aster Hotel","Rooftop AC repair",0,630,120,12,4,"Ask the front desk for roof access. Check airflow and the condenser fan.",1],
      ["Juniper Market","Panel inspection",1,480,105,4,2,"Meet the manager at receiving. Inspect the stockroom breaker panel."],
      ["Northline Lab","Water line leak",2,525,120,10,3,"Isolate the leak in the wash bay. Call the facilities desk on arrival.",1],
      ["Orchard Hall","Filter replacement",0,495,105,5,7,"Replace both return filters and record pressure readings."],
      ["River House","Lobby lighting",1,750,120,12,8,"Bring four matching LED drivers for the lobby fixtures."],
      ["Pine Ridge Villas","Roof inspection",3,480,135,1,4,"Inspect wind damage on building C. Attach repair notes for the estimator."],
      ["Avery Dental","Door adjustment",4,555,105,7,2,"Check the closer on the east entry after morning appointments."],
      ["Harbor Lofts","Furnace tune-up",0,810,135,11,6,"Use the south mechanical room. Enter through the garage."],
      ["Hillcrest School","Outlet replacement",1,615,105,6,4,"Check the outlets in room 112 before the afternoon class."],
      ["Brookside Cafe","Drain clearing",2,690,120,3,6,"Clear the line behind the prep sink before lunch service."],
      ["Miller Residence","Water heater",2,855,105,14,7,"Inspect the heater and check the expansion tank."],
      ["Birch Apartments","Flashing repair",3,660,150,9,1,"Seal the chimney flashing above unit 4 and inspect the attic."],
      ["Walnut Commons","Gutter estimate",3,885,120,2,8,"Measure the north elevation and prepare a replacement estimate."],
      ["Parkview Center","Unit turnover",4,720,165,13,3,"Complete the move-out checklist in unit 212 and return keys."],
      ["Canyon Dental","No heat in lobby",0,null,90,10,8,"Check thermostat and furnace. Reception opens at 8 AM.",1],
      ["Sawyer Residence","Storm damage survey",3,null,105,5,1,"Document missing shingles and check the garage roof."],
      ["Summit Printing","Breaker trips",1,null,90,1,7,"Press circuit is tripping. Contact the shift lead.",1],
      ["Aspen Court","Kitchen faucet leak",2,null,60,11,2,"Tenant will provide access to unit 3B."]
    ];
    const jobs = rows.map(([site,subject,crew,start,duration,x,y,body,urgent=0],i) => ({
      id:1042+i, site,subject,crew,start,duration,node:City.id(x,y),body,urgent,
      day:start==null ? null : today(),state:"Open", trade:specialties[crew]
    }));
    const completed = [
      [1,"Replaced a worn breaker and tested the panel under load.","J. Wolfe",185,48],
      [3,"Replaced two return filters and verified airflow.","T. Smith",120,36],
      [5,"Inspected both slopes and documented wind damage for the estimator.","E. Lane",195,0]
    ];
    for(const [index,notes,signed,labor,materials] of completed){
      Object.assign(jobs[index],{state:"Closed",notes,signed,labor,materials,minutes:14});
    }
    jobs[8].state="On site";
    jobs[8].minutes=12;
    // Mix open, active and completed examples in the register.
    const order = [0,15,8,3,2,16,5,6,7,1,10,11,12,13,14,9,4,17];
    order.forEach((index,i)=>{jobs[index].id=1059-i});
    return jobs;
  }
  function area(node){
    if(node==null)return 0;
    const x=node%16, y=Math.floor(node/16);
    if(x>7)return y<4 ? 1 : y>6 ? 5 : 3;
    return y>6 ? 4 : x<4 ? 0 : 2;
  }
  function classify(subject){
    if(/roof|gutter|flashing/i.test(subject))return specialties[3];
    if(/drain|water|sink|faucet/i.test(subject))return specialties[2];
    if(/light|outlet|electrical/i.test(subject))return specialties[1];
    if(/compressor|thermostat|filter|hvac/i.test(subject))return specialties[0];
    return specialties[4];
  }
  function conflict(jobs, candidate) {
    const {crew,day,start,duration} = candidate;
    if (start < shiftStart || start + duration > shiftEnd) return "Choose a time within the 8 AM to 5 PM shift.";
    if (start < (candidate.earliest ?? shiftStart) || start+duration > (candidate.deadline ?? shiftEnd)) {
      return "Outside the service window. Adjust it in Day planner.";
    }
    const overlap = jobs.find(j => j.id !== candidate.id && j.crew === crew && j.day === day &&
      j.start != null && j.start < start + duration && j.start + j.duration > start);
    if (overlap) return `${names[crew]} already has work order #${overlap.id} at that time.`;
    return "";
  }
  function firstSlot(jobs, job, day) {
    for (let start = job.earliest ?? shiftStart; start + job.duration <= shiftEnd; start += 15) {
      if (!conflict(jobs,{...job,day,start})) return start;
    }
    return null;
  }
  function card(job, esc, icon) {
    const title = `${job.site} · ${job.subject} · ${hours(job)}`;
    const color = Math.max(0, specialties.indexOf(job.trade));
    const symbol = job.state === "Closed" ? "check" : job.state === "En route" ? "truck" :
      job.state === "On site" ? "pin" : job.urgent ? "bolt" : "";
    return `<button class="booking hue-${color}" data-order="${job.id}" draggable="${job.state==="Open"}"
      style="left:${percent(job.start-shiftStart)};width:${percent(job.duration)}"
      title="${esc(title)}" aria-label="${esc(title)} · ${job.state}${job.urgent ? ' · Urgent':''}">
      <strong>${symbol ? icon(symbol) : ""}${esc(job.site)}</strong>
      <span>${esc(job.subject)}</span><time>${hours(job)}</time></button>`;
  }
  function grid(jobs, esc, icon) {
    const ticks = Array.from({length:9}, (_,i) => `<span>${(i+8)%12||12} ${i<4?"AM":"PM"}</span>`).join("");
    const lanes = names.map((name,i) => {
      const assigned = jobs.filter(j => j.crew === i).sort((a,b) => a.start - b.start);
      return `<div class="tech-row"><div class="tech">${photo(i)}<div><b>${name}</b><small>${specialties[i]}</small></div></div>
        <div class="line" data-lane="${i}">${assigned.map(j => card(j,esc,icon)).join("")}</div></div>`;
    }).join("");
    return `<div class="calendar-grid"><div class="hour-row"><b>Technicians <span>${names.length}</span></b><div>${ticks}</div></div>${lanes}</div>`;
  }
  function bindDrag(screen,jobs,day,onMove) {
    let id, offset;
    screen.ondragstart = e => {
      const target = e.target.closest('[draggable="true"]');
      if (!target) return;
      id = Number(target.dataset.order);
      offset = target.classList.contains("booking") ? e.clientX - target.getBoundingClientRect().left : 0;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(id));
      screen.classList.add("dragging");
    };
    const clear = () => screen.querySelector(".slot")?.remove();
    function end() {
      clear();
      id = null;
      screen.classList.remove("dragging");
    }
    screen.ondragend = end;
    function position(e) {
      const lane = e.target.closest("[data-lane]");
      if (!lane || !id) return;
      e.preventDefault();
      const box = lane.getBoundingClientRect();
      const job = jobs.find(j=>j.id===id);
      const minutes = (e.clientX - box.left - offset) / box.width * span;
      const start = Math.max(shiftStart,Math.min(shiftEnd-job.duration,shiftStart + Math.round(minutes/15)*15));
      return {lane, next:{...job,day,start,crew:Number(lane.dataset.lane)}};
    }
    screen.ondragover = e => {
      clear();
      const drop = position(e);
      if (!drop) return;
      const {lane,next} = drop;
      const issue = conflict(jobs,next);
      lane.insertAdjacentHTML("beforeend",`<div class="slot ${issue?"blocked":""}" style="left:${percent(next.start-shiftStart)};width:${percent(next.duration)}">${clock(next.start)}</div>`);
    };
    screen.ondrop = e => {
      const drop = position(e);
      end();
      if (drop) onMove(drop.next);
    };
  }
  return {names,photo,specialties,area,today,dayLabel,hours,seed,classify,conflict,firstSlot,grid,bindDrag};
})();
