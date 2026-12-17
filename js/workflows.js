"use strict";

const examples = [
  {
    intro: "Choose a product and reserve a quantity for shipping. Try ordering more than you have, or open Inventory sync to see how a reservation affects the storefront.",
    prompt: "Manage order handoffs between sales, the warehouse, and shipping in one place.",
    steps: ["Sales", "Warehouse", "Shipping"],
    film: "orders",
    text: "The order desk blocks a request for 30 kits because only 24 are available. Reserving eight leaves 16. Packing sends the order to shipping."
  },
  {
    intro: "Compare an invoice with its purchase order. Try an exact match, change the amount by one cent, or check a whole CSV file and download the results.",
    prompt: "Match incoming invoices to purchase orders and route discrepancies to a buyer.",
    steps: ["Invoice", "Match", "Decision"],
    film: "invoices",
    text: "The buyer sees a $45 overcharge on a $1,250 order. A corrected invoice for $1,250 passes the same check and is ready to post."
  },
  {
    intro: "Enter a warehouse count and sync it to the storefront. Replay the same update to see how duplicate changes are prevented.",
    prompt: "Sync stock levels between the warehouse and storefront when an order comes in.",
    steps: ["Warehouse", "Sync", "Storefront"],
    film: "stock",
    text: "A new stock count of 18 replaces the storefront’s 24 units. Replaying the same update leaves both counts at 18."
  }
];
let selected = 0;

(() => {
  const el = id => document.getElementById(id);
  const tabs = [...el("choices").children];
  const names = tabs.map(t => t.textContent);
  const productList = [
    ["MK-410", "Mounting kit", 24],
    ["BS-230", "Bracket set", 12],
    ["CB-105", "Cable pack", 60]
  ];
  const cash = cents => (cents/100).toLocaleString("en-US", {style:"currency",currency:"USD"});
  const stock = () => productList.map(([sku,name,qty]) => ({sku,name,qty,store:qty,version:0}));
  let items = stock(), sku = 0, order = 1042, reserved = 0, packed = false;
  let quantity = "8", invoice = ["1250.00","1295.00"], count = null, lastSync = null;
  let entries = [];
  const currency = value => {
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value)) throw Error("Enter a nonnegative amount with at most two decimal places.");
    const [whole, fraction=""] = value.split(".");
    return Number(whole)*100 + Number(fraction.padEnd(2,"0"));
  };
  const csv = (link, rows) => {
    if (link.href) URL.revokeObjectURL(link.href);
    // Every exported field is controlled text, a number, or a validated ID.
    const output = rows.map(row => row.map(field => '"' + String(field).replaceAll('"','""') + '"').join(",")).join("\r\n");
    link.href = URL.createObjectURL(new Blob([output],{type:"text/csv;charset=utf-8"}));
    link.hidden = false;
  };
  function log(record, action, result) {
    entries.push([entries.length + 1, names[selected], record, action, result]);
    el("changes").textContent = entries.length + (entries.length === 1 ? " event" : " events");
    el("export").hidden = false;
  }
  el("export").onclick = () => csv(el("export"), [["Event","Workflow","Reference","Action","Result"], ...entries]);

  const glyphs = [
    "M3 5h3l2 11h10l3-8H7 M10 20h.1M18 20h.1",
    "M3 21V8l9-5 9 5v13H3zm5 0v-9h8v9M8 16h8",
    "M2 17V5h12v12H9m5-9h4l4 5v4h-2m-6 0h2M5 17H2 M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    "M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 5h4",
    "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0zm-2 5 7 6",
    "m4 12 5 5L20 6",
    "M4 9a8 8 0 0 1 14-3l2 2m0-5v5h-5m5 7a8 8 0 0 1-14 3l-2-2m0 5v-5h5",
    "M3 10l2-6h14l2 6q-2 4-6 1-3 3-6 0-4 3-6-1zM5 12v8h14v-8M10 20v-5h4v5"
  ];
  const flow = document.querySelector(".flow");
  function status(stage, badge, message, tone="") {
    el("badge").textContent = badge;
    el("outcome").textContent = message;
    el("operate").closest(".example").dataset.tone = tone;
    [...flow.children].forEach((node,i) => {
      node.className = i<=stage ? "active" : "";
    });
    if (stage && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      flow.children[stage].firstElementChild.animate([{transform:"scale(.76)"},{transform:"scale(1.09)"},{transform:"scale(1)"}],{duration:380});
    }
  }
  function summary(pairs) {
    el("summary").replaceChildren(...pairs.map(([title,value])=>{
      const tile=document.createElement("div"), key=document.createElement("small"), number=document.createElement("b");
      key.textContent=title;
      number.textContent=value;
      tile.append(key,number);
      return tile;
    }));
  }
  function actions(main, other="") {
    el("run").textContent = main;
    el("secondary").textContent = other;
    el("secondary").hidden = !other;
  }
  const product = () => '<label>Product<select id="item">' + items.map((item,i) =>
    '<option value="'+i+'" '+(i===sku?"selected":"")+'>'+item.name+'</option>').join("") + '</select></label>';
  const input = (id,label,step="1",min="0",max="99999") =>
    '<label>'+label+'<input required type="number" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" inputmode="'+(step==="1"?"numeric":"decimal")+'"></label>';
  function display() {
    const item = items[sku];
    if (selected === 0) {
      el("record").textContent="Order #"+order;
      summary([["Available", item.qty+" units"],["Reserved", reserved+" units"],["Assigned to",packed?"Shipping":reserved?"Warehouse":"Sales"]]);
      el("item").disabled = el("units").disabled = Boolean(reserved||packed);
      if(packed){
        status(2,"Packed",quantity+" units packed. Order #"+order+" is ready for shipping.","good");
        actions("New order");
      } else if (reserved){
        status(1,"Reserved",reserved+" reserved. The warehouse can now pack this order.");
        actions("Confirm packed","Cancel reservation");
      } else {
        status(0,"Draft","Reserve available stock before sending the order to the warehouse.");
        actions("Reserve stock");
      }
    } else if(selected === 1){
      el("record").textContent="Invoice #3028";
      summary([["Rule","Exact match"],["Difference","—"],["Route","Pending"]]);
      status(0,"Pending","Only matching amounts pass automatically. Differences go to the buyer.");
      actions("Check invoice");
    } else {
      el("record").textContent=item.sku;
      const syncable = lastSync && lastSync.sku===sku && lastSync.version===item.version && count===null;
      summary([["Warehouse",item.qty+" units"],["Storefront",item.store+" units"],["Difference",Math.abs(item.qty-item.store)+" units"]]);
      if(syncable){
        status(2,"Synced","Both systems show "+item.qty+" available. Replay the update to test duplicate handling.","good");
        actions("Replay update","New count");
      } else {
        status(0,item.qty===item.store?"Ready":"Out of sync","Use a new available count or sync the current warehouse quantity.");
        actions("Sync inventory");
      }
    }
  }
  function open(index) {
    selected=index;
    const model=examples[index];
    tabs.forEach((tab,i)=>tab.setAttribute("aria-pressed",String(index===i)));
    el("demo-name").textContent=names[index];
    el("intro").textContent=model.intro;
    el("batch").hidden=index!==1;
    document.querySelector(".clip span").textContent="Watch "+names[index].toLowerCase();
    const icons=[[0,1,2],[3,4,5],[1,6,7]][index];
    flow.innerHTML=model.steps.map((name,i)=>'<div><i><svg viewBox="0 0 24 24"><path d="'+glyphs[icons[i]]+'"/></svg></i>'+name+'</div>').join("");
    const fields=el("fields");
    if(index===1){
      fields.innerHTML=input("approved","Purchase order ($)","0.01","0","99999999.99")+input("billed","Invoice total ($)","0.01","0","99999999.99");
      ["approved","billed"].forEach((id,i)=>{
        el(id).value=invoice[i];
        el(id).oninput=()=>{invoice[i]=el(id).value;display()};
      });
    } else {
      fields.innerHTML=product()+input("units",index?"Available count":"Quantity","1",index?"0":"1");
      el("units").value=index ? count??items[sku].qty : quantity;
      el("item").disabled=Boolean(reserved||packed);
      el("item").onchange=()=>{sku=Number(el("item").value);count=null;open(index);el("item").focus()};
      el("units").oninput=()=>{
        if(index)count=el("units").value;
        else quantity=el("units").value;
        display();
      };
    }
    display();
  }
  function reserve(item){
    if(packed){
      packed=false;
      order++;
      quantity="1";
      function followLink(){
    const index=routes.indexOf(location.hash);
    if(index>=0 && index!==selected)open(index);
  }
  open(Math.max(0,routes.indexOf(location.hash)));
  window.addEventListener("hashchange",followLink);
      return;
    }
    if(reserved){
      log(order,"Pack",reserved+" × "+item.sku);
      packed=true;
      reserved=0;
    }else{
      const units=Number(quantity);
      if(!/^\d+$/.test(quantity))return status(0,"Check quantity","Use whole units only.","warn");
      if(units>item.qty){
        log(order,"Blocked",item.sku+" short by "+(units-item.qty));
        return status(0,"Short stock","Short by "+(units-item.qty)+" units. Reduce the quantity or update availability in Inventory sync.","warn");
      }
      reserved=units;
      item.qty-=units;
      item.version++;
      count=null;
      log(order,"Reserve",units+" × "+item.sku+" / "+item.qty+" available");
    }
    display();
  }
  function review(){
    let diff;
    try {diff=currency(invoice[1])-currency(invoice[0])}
    catch(e){status(0,"Check amounts",e.message,"warn");return}
    const delta=cash(Math.abs(diff));
    summary([["Rule","Exact match"],["Difference",delta],["Route",diff?"Buyer":"Accounts"]]);
    status(2,diff?"On hold":"Matched",diff ? delta+" "+(diff>0?"over":"under")+" the approved amount. Buyer review required." : "Exact match. The invoice is ready to post.",diff?"warn":"good");
    log("INV-3028",invoice.join(" vs "),diff?"Hold for review":"Matched");
    actions("Check again",diff?"Use approved amount":"");
  }
  function sync(item){
    if(!/^\d+$/.test(el("units").value))return status(0,"Check count","Use whole units only.","warn");
    const units=Number(el("units").value);
    if(lastSync?.sku===sku && lastSync.version===item.version && lastSync.units===units){
      count=null;
      display();
      log(item.sku,"Replay","Duplicate ignored");
      status(2,"No change","Duplicate ignored. Both counts remain at "+units+" units.","good");
      return;
    }
    log(item.sku,"Sync","Warehouse "+item.qty+" / storefront "+item.store+" → "+units);
    item.store=item.qty=units;
    lastSync={sku,units,version:++item.version};
    count=null;
    display();
  }
  el("operate").onsubmit=event=>{
    event.preventDefault();
    [reserve,review,sync][selected](items[sku]);
  };
  el("secondary").onclick=()=>{
    if(selected===0){
      items[sku].qty+=reserved;
      items[sku].version++;
      log(order,"Release reservation",reserved+" restored");
      reserved=0;
      count=null;
    }else if(selected===1){
      invoice[1]=invoice[0];
    }else count=String(items[sku].qty);
    open(selected);
    const field=el("units")||el("billed");
    field.focus();
    field.select();
  };
  // Send a prospect straight to the relevant demo without putting their data in the URL.
  const routes = [...document.querySelectorAll("[data-example]")].map(link=>link.hash);
  function selectDemo(i){
    open(i);
    if(location.protocol!=="file:") history.replaceState(null,"",routes[i]);
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>selectDemo(i));
  document.querySelectorAll("[data-example]").forEach(link=>link.onclick=()=>open(Number(link.dataset.example)));
  el("reset").onclick=()=>{
    items=stock();sku=0;reserved=0;order=1042;packed=false;quantity="8";invoice=["1250.00","1295.00"];count=lastSync=null;
    entries=[];
    el("changes").textContent="No activity";
    el("upload").value="";
    el("batch-result").textContent="";
    el("batch").querySelector("details").open=false;
    for(const id of ["export","batch-save"]){
      const link=el(id);
      if(link.href)URL.revokeObjectURL(link.href);
      link.removeAttribute("href");
      link.hidden=true;
    }
    open(selected);
  };
  el("upload").onchange=async()=>{
    const file=el("upload").files[0], result=el("batch-result"), link=el("batch-save");
    link.hidden=true;result.textContent="";
    if(!file)return;
    try{
      if(file.size>100000)throw Error("Choose a file smaller than 100 KB.");
      const lines=(await file.text()).trim().split(/\r?\n/);
      if(file!==el("upload").files[0])return;
      if(lines.shift().trim().toLowerCase()!=="invoice,approved,billed"||!lines.length||lines.length>500)
        throw Error("Use the sample header and 1–500 rows.");
      const seen=new Set();
      let matched=0,duplicates=0;
      const rows=lines.map((line,i)=>{
        const cells=line.split(",").map(value=>value.trim().replace(/^"([^"]*)"$/,"$1"));
        const [id,a,b]=cells;
        if(cells.length!==3||!/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(id))throw Error("Check the ID and columns on line "+(i+2)+".");
        const diff=currency(b)-currency(a);
        const duplicate=seen.has(id.toLowerCase());
        seen.add(id.toLowerCase());
        if(duplicate)duplicates++;
        else if(!diff)matched++;
        return [id,a,b,(diff/100).toFixed(2),duplicate?"Duplicate":diff?"Review":"Matched"];
      });
      result.textContent=matched+" matched · "+(rows.length-matched-duplicates)+" for review · "+duplicates+" duplicates";
      csv(link,[["invoice","approved","billed","difference","decision"],...rows]);
    }catch(error){result.textContent=error.message}
  };
  function followLink(){
    const index=routes.indexOf(location.hash);
    if(index>=0 && index!==selected)open(index);
  }
  open(Math.max(0,routes.indexOf(location.hash)));
  window.addEventListener("hashchange",followLink);

  const cinema=el("cinema"), video=cinema.querySelector("video"), clips=[...cinema.querySelectorAll(".chapters button")];
  let movie=0;
  function play(index){
    movie=index;
    clips.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===movie)));
    el("transcript").textContent=examples[movie].text;
    video.src="assets/tours/"+examples[movie].film+".mp4";
    video.play().catch(()=>{/* Native controls remain available if autoplay is blocked. */});
  }
  document.querySelectorAll(".watch").forEach(btn=>btn.onclick=()=>{cinema.showModal();play(selected)});
  clips.forEach((btn,i)=>btn.onclick=()=>play(i));
  el("exit-film").onclick=()=>cinema.close();
  cinema.addEventListener("close",()=>{video.pause();video.removeAttribute("src");video.load()});
  el("try-demo").onclick=()=>{
    cinema.close();selectDemo(movie);
    document.querySelector(".demo").scrollIntoView({block:"center"});
    tabs[movie].focus({preventScroll:true});
  };
})();
