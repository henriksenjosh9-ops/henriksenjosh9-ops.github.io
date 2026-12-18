// Preserve public demo links shared before Fieldwork moved to its own page.
function openDemoLink() {
  const view = location.hash.slice(1);
  if (["orders", "demos", "dispatch", "map", "inbox", "rules", "routes"].includes(view)) {
    location.replace("demo.html#" + (["demos","map"].includes(view) ? "orders" : view));
  } else if (["order-desk", "invoice-review", "inventory-sync"].includes(view)) {
    location.replace("tools.html#" + view);
  }
}
openDemoLink();
window.addEventListener("hashchange", openDemoLink);
