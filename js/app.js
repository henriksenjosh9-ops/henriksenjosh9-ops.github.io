"use strict";

const byId = id => document.getElementById(id);
const menu = byId("menu");

function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  byId("links").classList.toggle("open", open);
}
menu.addEventListener("click", () => toggleMenu(menu.getAttribute("aria-expanded") === "false"));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && byId("links").classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});

// Illustrative, local state only. No account connections or external writes.
const examples = [
  {
    intro: "A sales rep has approved an order. Move it to the warehouse and see what changes for the fulfillment team.",
    record: "Order #1042",
    fields: ["Items", "Assigned to", "Order status"],
    states: [
      ["16 mounting kits", "Sales", "Approved", "Stock is available. Release the order to create a pick list.", "Release order"],
      ["16 mounting kits", "Warehouse", "Ready to pick", "Pick list #1042 is ready. Confirm the quantity once the order is packed.", "Confirm 16 packed"],
      ["16 mounting kits", "Shipping", "Packed", "The order is in the shipping queue. Sales can see the new status without asking for an update."]
    ],
    prompt: "Manage order handoffs between sales, the warehouse, and shipping in one place."
  },
  {
    intro: "An invoice arrives by email. Check it against the purchase order and see how a price difference stops automatic approval.",
    record: "Invoice #3028",
    fields: ["Purchase order", "Invoice total", "Review status"],
    states: [
      ["$1,250.00", "$1,295.00", "Pending", "The invoice amount was extracted from the PDF. Match it against the approved order.", "Check invoice"],
      ["$1,250.00", "$1,295.00", "On hold", "The invoice is $45 over the approved amount. Route it to the buyer before posting.", "Request review"],
      ["$1,250.00", "$1,295.00", "With buyer", "The buyer receives both documents and the $45 discrepancy. Payment stays on hold."]
    ],
    prompt: "Match incoming invoices to purchase orders and route discrepancies to a buyer."
  },
  {
    intro: "A customer buys three units online. Follow the order from the storefront to the warehouse and back.",
    record: "Stock item MK-410",
    fields: ["Warehouse stock", "Storefront stock", "Order #882"],
    states: [
      ["24 units", "24 units", "New", "Apply the three-unit sale to the warehouse record.", "Process sale"],
      ["21 units", "24 units", "Allocated", "The warehouse has reserved three units. Send the available quantity to the storefront.", "Sync inventory"],
      ["21 units", "21 units", "Synced", "Both systems show the same quantity. Order #882 is marked as processed to prevent a second deduction."]
    ],
    prompt: "Sync stock levels between the warehouse and storefront when an order comes in."
  }
];
const choices = [...byId("choices").querySelectorAll("button")];
let selected = 0;
let step = 0;

function render() {
  const demo = examples[selected];
  const state = demo.states[step];
  choices.forEach((btn, index) => btn.setAttribute("aria-pressed", String(index === selected)));
  byId("demo-name").textContent = choices[selected].textContent;
  byId("intro").textContent = demo.intro;
  byId("record").textContent = demo.record;
  byId("fields").replaceChildren(...demo.fields.map((name, i) => {
    const row = document.createElement("div");
    const key = document.createElement("dt");
    const value = document.createElement("dd");
    key.textContent = name;
    value.textContent = state[i];
    row.append(key, value);
    return row;
  }));
  byId("outcome").textContent = state[3];
  byId("run").textContent = state[4] || "Run again";
  byId("reset").hidden = !state[4];
}

function selectDemo(index) {
  selected = index;
  step = 0;
  render();
}
choices.forEach((button, index) => button.addEventListener("click", () => selectDemo(index)));
document.querySelectorAll("[data-example]").forEach(link => {
  link.addEventListener("click", () => selectDemo(Number(link.dataset.example)));
});
byId("run").addEventListener("click", () => {
  step = (step + 1) % examples[selected].states.length;
  render();
});
byId("reset").addEventListener("click", () => selectDemo(selected));
render();

const planner = byId("planner");
const form = byId("brief");
const task = byId("task");
const preview = byId("preview");
let downloadUrl;

function editBrief() {
  form.hidden = false;
  byId("result").hidden = true;
  byId("message").textContent = "";
  task.focus();
}
document.querySelectorAll("[data-plan]").forEach(button => {
  button.addEventListener("click", () => {
    if (button.id === "similar" && (!task.value.trim() || examples.some(demo => demo.prompt === task.value))) {
      byId("service").selectedIndex = selected;
      task.value = examples[selected].prompt;
      task.setCustomValidity("");
      editBrief();
    }
    planner.showModal();
    (form.hidden ? preview : byId("service")).focus();
  });
});
byId("close").addEventListener("click", () => planner.close());
byId("edit").addEventListener("click", editBrief);
task.addEventListener("input", () => task.setCustomValidity(""));
const checks = [
  "Choose the first user role and sketch the actions that person needs on one screen.",
  "List the approval rules and choose who handles an exception.",
  "Pick the system that owns each record and agree how to handle duplicate updates.",
  "Walk through one real example and identify the step that takes the most time."
];
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!task.value.trim()) {
    task.setCustomValidity("Describe one task or bottleneck.");
    task.reportValidity();
    return;
  }
  const service = byId("service");
  const brief = [
    "InventraWorks project brief", service.value,
    "", "Current process", task.value.trim(),
    "", "Systems involved", byId("stack").value.trim() || "To identify",
    "", "Desired outcome", byId("goal").value.trim() || "To define with the team",
    "", "First step", checks[service.selectedIndex],
    "", "Pilot checklist", "• Choose one typical record and one exception.",
    "• Test both with the people who do the work.",
    "• Compare the results with the current process before rollout."
  ].join("\n");
  preview.textContent = brief;
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = URL.createObjectURL(new Blob([brief], {type:"text/plain;charset=utf-8"}));
  byId("save").href = downloadUrl;
  form.hidden = true;
  byId("result").hidden = false;
  preview.focus();
  preview.scrollTop = 0;
});
byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(preview.textContent);
    byId("message").textContent = "Brief copied.";
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(preview);
    byId("message").textContent = "Text selected. Use your device’s Copy command or download the file.";
  }
});
