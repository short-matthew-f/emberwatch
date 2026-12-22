const actions = {
  w: "Move up",
  a: "Move left",
  s: "Move down",
  d: "Move right",
  q: "Hero skill",
  b: "Hero art",
  " ": "Dash",
  shift: "Auto-attack",
  g: "Ready",
  n: "Scout",
  e: "Map action",
  f: "Ping",
  x: "Follow hero",
  v: "Zoom",
  p: "Solo speed",
  t: "Tower target",
};
const names = Object.keys(actions);
const allowed = (k) =>
  typeof k === "string" && (names.includes(k) || /^[hklou67890]$/.test(k));
const pretty = (k) =>
  k === " " ? "Space" : k === "shift" ? "Shift" : k.toUpperCase();
let bindings = Object.fromEntries(names.map((k) => [k, k]));
try {
  const saved = JSON.parse(localStorage.emberKeys);
  const map = names.map((k) => saved[k]);
  if (map.every(allowed) && new Set(map).size === names.length)
    bindings = Object.fromEntries(names.map((k) => [k, saved[k]]));
} catch {}
export function keyOf(event) {
  const k = event.key.toLowerCase();
  return (
    names.find((name) => bindings[name] === k) ?? (names.includes(k) ? "" : k)
  );
}
export const label = (k) => pretty(bindings[k] ?? k);
export const hint = (text) =>
  text.replace(
    /\[(Shift|Space|[A-Z])\]/g,
    (_, name) => "[" + label(name === "Space" ? " " : name.toLowerCase()) + "]",
  );
let dialog;
export function editKeys() {
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "bindings";
    dialog.tabIndex = -1;
    document.body.append(dialog);
  }
  let waiting = "";
  const render = (
    note = "Select a command and press a key. Assigned keys swap places.",
  ) => {
    dialog.innerHTML = `<h2>Keyboard</h2><p>${note}</p><section>${names.map((k) => `<button data-bind="${k}" aria-pressed="${k === waiting}">${actions[k]}<kbd>${k === waiting ? "…" : label(k)}</kbd></button>`).join("")}</section><p>1–5 select defenses · Esc cancels or opens the menu</p><button id="defaults">Reset keys</button> <button id="keysDone">Done</button>`;
  };
  const save = () => {
    try {
      localStorage.emberKeys = JSON.stringify(bindings);
    } catch {}
    waiting = "";
    render();
    dialog.focus();
    window.dispatchEvent(new Event("emberbindings"));
  };
  dialog.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "keysDone") return dialog.close();
    if (b.id === "defaults") {
      for (const k of names) bindings[k] = k;
      return save();
    }
    waiting = b.dataset.bind;
    render("Press a letter, Space, Shift or 6–0. Escape cancels.");
    dialog.focus();
  };
  dialog.onkeydown = (e) => {
    e.stopPropagation();
    if (!waiting) return;
    e.preventDefault();
    if (e.repeat) return;
    const value = e.key.toLowerCase();
    if (value === "escape") {
      waiting = "";
      render();
      return dialog.focus();
    }
    if (e.ctrlKey || e.altKey || e.metaKey || !allowed(value))
      return render("Reserved key. Try a listed key, H, K, L, O, U or 6–0.");
    const old = names.find((k) => bindings[k] === value);
    if (old) bindings[old] = bindings[waiting];
    bindings[waiting] = value;
    save();
  };
  render();
  dialog.showModal();
}
