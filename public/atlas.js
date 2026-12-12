// Draw the actual lanes and objectives on a small relief map.
export function atlasScale(map) {
  return Math.min(91 / map.halfX, 60 / map.halfZ);
}
export function atlas(map) {
  const scale = atlasScale(map);
  const at = (x, z) => [
    Math.round(112 + x * scale),
    Math.round(77 + z * scale),
  ];
  const roads = map.paths
    .map((road) => "M" + road.map((pt) => at(...pt)).join("L"))
    .join("");
  const gates = new Set(map.paths.map((road) => at(...road[0]).join(" ")));
  const jewels = [map.core, map.ward]
    .filter(Boolean)
    .map(
      ({ x, z }, i) =>
        `<g transform="translate(${at(x, z)})"><circle r="11" fill="#0a253b" stroke="#e5c27b"/><path d="M0 -9L6 0L0 9L-6 0Z" fill="${i ? "#c197ff" : "#58faff"}"/><path d="M0 -9L0 2L-6 0Z" fill="white"/></g>`,
    )
    .join("");
  return `<svg class="atlas" role="img" aria-label="${gates.size} gates, ${map.paths.length} lanes and ${map.ward ? "two crystals" : "one crystal"}" viewBox="0 0 224 146">
   <defs>
    <pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 16V0H16" fill="none" stroke="#fff8bb" opacity=".18"/></pattern>
    <g id="pines" fill="#061f22" opacity=".8"><path d="M0 0L5 -14L10 0ZM8 3L14 -17L20 3ZM20 0L24 -10L28 0Z"/></g>
    <g id="peaks"><path d="M0 0L13 -22L21 -9L27 -17L39 0Z" fill="#111932" opacity=".64"/><path d="M6 -10L13 -22L20 -10L13 -15L12 -12L10 -14ZM23 -11L27 -17L32 -10L27 -13Z" fill="#ffeece" opacity=".6"/></g>
   </defs>
   <g fill="var(--terrain)" stroke="#fffad6" stroke-opacity=".17">
   <path d="M-10 23L16 28L44 7L73 9L104 -8L155 12L184 4L239 36V128L203 134L188 151L133 133L105 153L63 134L22 152L-10 128Z"/>
   <path d="M-10 44L34 32L47 15L77 22L103 4L127 19L157 17L194 33L241 24V101L171 142L146 125L88 135L69 120L32 130L-10 108Z"/>
   <path d="M-4 56L48 36L88 43L119 24L165 51L220 39L225 96L163 116L122 123L45 106L-4 116Z"/>
   </g>
   <rect width="224" height="146" fill="url(#grid)"/>
   <use href="#peaks" x="40" y="33"/><use href="#peaks" x="135" y="40"/><use href="#peaks" x="150" y="33"/>
   <use href="#pines" x="28" y="96"/><use href="#pines" x="167" y="103"/><use href="#pines" x="44" y="115"/><use href="#pines" x="152" y="115"/>
   <g fill="none" stroke-linejoin="round"><path d="${roads}" stroke="#231e29" stroke-width="7"/><path d="${roads}" stroke="#f7cc85" stroke-width="4"/><path d="${roads}" stroke="#b17448" stroke-width="1" stroke-dasharray="2 3"/></g>
   ${[...gates].map((pt) => `<g transform="translate(${pt})"><circle r="8" fill="#301933" stroke="#ff9985"/><path d="M-4 4V0a4 4 0 0 1 8 0V4Z" fill="#ff8678"/></g>`).join("")}
   ${jewels}
   </svg>`;
}
