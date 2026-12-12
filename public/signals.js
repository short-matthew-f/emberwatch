// Only a small integer is sent. Names, colors and symbols are shared by the
// HUD, tactical map and minimap. Zero is the original untyped F ping.
export const calls = [
  {
    label: "Look here",
    color: "#ffe08e",
    path: "M12 2 21 12 12 22 3 12ZM12 9v6M9 12h6",
  },
  {
    label: "Defend",
    color: "#78e4ff",
    path: "M12 2 21 6v5q0 6-9 11-9-5-9-11V6ZM12 6v11",
  },
  {
    label: "Build",
    color: "#ffcd76",
    path: "M4 20V5h4v4h3V5h3v4h3V5h4v15h-6v-6h-5v6Z",
  },
  { label: "Help", color: "#ff9286", path: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z" },
  {
    label: "On my way",
    color: "#81f3bb",
    path: "m3 12 18-9-8 18-2-7-8-2ZM11 14 21 3",
  },
];
export function validCall(value) {
  return Number.isInteger(value) && value >= 0 && value < calls.length;
}
export function callSymbol(index) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    calls[index].path +
    '"/></svg>'
  );
}
