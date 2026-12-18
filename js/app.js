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
      byId("service").selectedIndex = selected === 3 ? 0 : selected;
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
    "InventraWorks workflow brief", service.value,
    "", "Current process", task.value.trim(),
    "", "Systems involved", byId("stack").value.trim() || "To identify",
    "", "Desired outcome", byId("goal").value.trim() || "To define with the team",
    "", "First step", checks[service.selectedIndex],
    "", "Pilot checklist", "• Choose one typical record and one exception.",
    "• Test both with the people who do the work.",
    "• Compare the results with the current process before rollout."
  ].join("\n");
  preview.textContent = brief;
  const subject = encodeURIComponent("InventraWorks workflow pilot inquiry");
  const body = encodeURIComponent(brief.replace(/\n/g, "\r\n"));
  byId("email-draft").href = `mailto:hello@inventraworks.com?subject=${subject}&body=${body}`;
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
