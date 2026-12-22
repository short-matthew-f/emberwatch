// Table coordinates use a 120 × 80 drafting grid. A point is [east, south,
// elevation]. The last stop is always the target crystal. No spawn queues.
const lane = (gate, target, ...points) => ({
  gate,
  target,
  points,
  kind: "road",
});
const water = (...a) => ({ ...lane(...a), kind: "water" });
const air = (...a) => ({ ...lane(...a), kind: "air" });
const state = (name, caption, crystals, lanes) => ({
  name,
  caption,
  crystals,
  lanes,
});
const book = [];
function map(id, name, width, depth, pressure, stages, beats) {
  const times = stages.length === 2 ? [0, 20] : [0, 8, 16];
  stages.forEach((s, i) => {
    s.time = times[i];
    s.waves =
      stages.length === 2 ? ["1–4", "5–8"][i] : ["1–3", "4–5", "6–8"][i];
    s.paths = s.lanes.map(({ gate, target, points, kind }) => {
      const path = [...points, s.crystals[target - 1]].map(([x, z, y = 0]) => [
        (x * width) / 120,
        (z * depth) / 80,
        (y * width) / 120,
      ]);
      return { gate, target, kind, path };
    });
  });
  book.push({
    id,
    name,
    width,
    depth,
    pressure,
    stages,
    beats,
    duration: times.at(-1),
  });
}
{
  const c = [[0, 0]],
    streets = [
      lane("N", 1, [11, -38], [10, -29], [1, -22]),
      lane("E", 1, [58, -12], [44, -10], [34, -1]),
      lane("S", 1, [-15, 38], [-12, 29], [-1, 23]),
      lane("W", 1, [-58, 11], [-41, 11], [-30, 1]),
    ];
  const east = lane("X", 1, [57, -34], [26, -15]),
    west = lane("Y", 1, [-57, 34], [-25, 15]);
  map(
    4,
    "Market Cross",
    108,
    72,
    6,
    [
      state(
        "Market day",
        "Four streets meet among the stalls. The flat roofs overlook the square.",
        c,
        streets,
      ),
      state(
        "First breach",
        "The northeast block falls along the line to the gilded tower.",
        c,
        [...streets, east],
      ),
      state(
        "Second breach",
        "A second cut opens from the southwest. Both shortcuts remain.",
        c,
        [...streets, east, west],
      ),
    ],
    [
      [2.5, "crack"],
      [4.4, "break"],
      [10.5, "crack"],
      [12.4, "break"],
    ],
  );
}
{
  const c = [
      [-34, -13],
      [34, -13],
    ],
    banks = [
      lane("W", 1, [-58, 14], [-50, 9], [-48, -9], [-43, -13]),
      lane("E", 2, [58, 9], [50, 6], [48, -8]),
    ];
  const long = [1, 2].map((n, i) => {
    const d = i ? 1 : -1;
    return lane(
      "N",
      n,
      [0, -38],
      [0, 17],
      [d * 4, 25],
      [d * 30, 28],
      [d * 37, 22],
      [d * 26, 1],
    );
  });
  const short = [1, 2].map((n, i) =>
    lane(
      "N",
      n,
      [0, -38],
      [0, -12],
      [(i ? 1 : -1) * 10, 1],
      [(i ? 1 : -1) * 20, 3],
    ),
  );
  map(
    5,
    "Twin Hearths",
    138,
    92,
    5,
    [
      state(
        "Two hamlets",
        "The fork lies at the far end of the ravine. Rope lines link the cliffs.",
        c,
        [...banks, ...long],
      ),
      state(
        "Rockfall",
        "Falling stone raises a ramp halfway along the ravine.",
        c,
        [...banks, ...short],
      ),
      state(
        "Rubble bridge",
        "The stream backs up. Rafts reach a new crossing between the hamlets.",
        c,
        [
          ...banks,
          water("N", 1, [0, -38], [0, -4], [-18, 4]),
          water("N", 2, [0, -38], [0, -4], [18, 4]),
          lane("", 2, [-34, -13], [-19, 4], [19, 4]),
        ],
      ),
    ],
    [
      [1.3, "crack"],
      [3, "break"],
      [4.5, "rock"],
      [10, "surge"],
      [13, "rock"],
    ],
  );
}
{
  const c = [
      [52, -16],
      [52, 16],
    ],
    roads = [
      lane(
        "A",
        1,
        [-58, -23],
        [-43, -23],
        [-25, -31],
        [-12, -28],
        [-3, -18],
        [12, -18],
        [30, -26],
      ),
      lane("B", 1, [-58, 0], [-31, 0], [-22, -7], [-12, 0], [21, 0], [34, -10]),
      lane("B", 2, [-58, 0], [-31, 0], [-22, -7], [-12, 0], [21, 0], [34, 10]),
      lane(
        "C",
        2,
        [-58, 24],
        [-39, 30],
        [-23, 29],
        [-6, 17],
        [15, 17],
        [29, 26],
      ),
    ];
  map(
    6,
    "The Dyeworks",
    126,
    84,
    5,
    [
      state(
        "Drying halls",
        "Cloth screens both yards. The lamps are dangerously close.",
        c,
        roads,
      ),
      state(
        "Open sightlines",
        "The fire clears both yards in twenty seconds. Every road stays put.",
        c,
        roads,
      ),
    ],
    [
      [0.45, "spark"],
      [4, "fire"],
      [8, "fire"],
      [12, "fire"],
      [16, "fire"],
    ],
  );
}
{
  const c = [
      [55, -8],
      [55, 10],
    ],
    road = [1, 2].map((n) =>
      lane(
        "A",
        n,
        [-58, 9],
        [-39, 8],
        [-20, 4],
        [3, 5],
        [35, 2],
        [45, n === 1 ? -7 : 9],
      ),
    );
  map(
    7,
    "Harvest Road",
    210,
    140,
    4,
    [
      state(
        "Golden fields",
        "A single road forks at the homestead. Watch the southern wheat.",
        c,
        road,
      ),
      state(
        "Trampled wheat",
        "A second track splits off and runs straight to the lower crystal.",
        c,
        [...road, lane("A", 2, [-58, 9], [-46, 8], [-22, 15], [26, 14])],
      ),
      state(
        "Open front",
        "The whole valley lies open. Four grassy knolls stand above the field.",
        c,
        [1, 2].map((n) => ({
          ...lane("", n, [-58, n === 1 ? -6 : 10]),
          kind: "front",
        })),
      ),
    ],
    [
      [2, "rustle"],
      [5, "rustle"],
      [10, "pressure"],
      [13, "rock"],
    ],
  );
}
{
  const c = [
      [-39, -1],
      [40, -1],
    ],
    south = [
      lane("B", 1, [-36, 38], [-35, 23], [-31, 14], [-39, 6]),
      lane(
        "C",
        1,
        [58, 19],
        [38, 19],
        [15, 10],
        [-4, 10],
        [-24, 20],
        [-38, 10],
      ),
    ];
  const tunnel = {
    ...lane(
      "A",
      1,
      [-58, -27],
      [-44, -27],
      [-29, -19],
      [-13, -16],
      [-2, -3],
      [0, 10],
      [-24, 20],
      [-38, 10],
    ),
    kind: "tunnel",
  };
  map(
    8,
    "The Glasshouse",
    118,
    79,
    7,
    [
      state(
        "Long gallery",
        "A vine creeps over the gallery. The glass still keeps the sky closed.",
        c,
        [
          ...south,
          lane(
            "A",
            2,
            [-58, -27],
            [-44, -27],
            [-32, -18],
            [-18, -18],
            [-9, -27],
            [4, -27],
            [16, -18],
            [30, -18],
            [40, -24],
            [44, -18],
          ),
        ],
      ),
      state(
        "Root tunnel",
        "Roots choke the gallery and split the floor. All three gates now feed crystal 1.",
        c,
        [...south, tunnel],
      ),
      state(
        "Broken roof",
        "The east wall buckles. Gate D and the open sky put crystal 2 back in danger.",
        c,
        [
          ...south,
          tunnel,
          lane("D", 2, [58, -29], [49, -23], [46, -9]),
          air("", 1, [-25, -38], [-25, -20]),
          air("", 2, [20, -38], [22, -22]),
        ],
      ),
    ],
    [
      [2, "rustle"],
      [4.5, "crack"],
      [10.5, "glass"],
      [12, "break"],
    ],
  );
}
{
  const c = [
    [51, -25],
    [52, 0],
    [50, 27],
  ];
  const north = lane("A", 1, [-58, -8], [-47, -8], [-47, -29], [28, -29]);
  const south = water("B", 3, [-16, 38], [-16, 30], [23, 30]);
  map(
    9,
    "Salt Pans",
    150,
    100,
    6,
    [
      state(
        "Four sluices",
        "Four closed dikes steer the paths between twelve salt pans.",
        c,
        [
          north,
          lane(
            "A",
            2,
            [-58, -8],
            [-47, -8],
            [-47, 10],
            [-9, 10],
            [-9, -29],
            [30, -29],
            [30, -9],
          ),
          lane("B", 3, [-16, 38], [-9, 30], [30, 30]),
          lane("B", 2, [-16, 38], [-9, 30], [11, 30], [11, -9], [30, -9]),
        ],
      ),
      state(
        "High tide",
        "The southern pans flood. Boats pass below the last dry causeway.",
        c,
        [north, south, water("B", 2, [-16, 38], [-16, 23], [20, 21], [32, 14])],
      ),
      state(
        "White crust",
        "The tide leaves a solid crust. Two direct crossings bypass the dikes.",
        c,
        [
          lane("A", 1, [-58, -8], [-31, -17], [24, -20]),
          lane("B", 2, [-16, 38], [-6, 27], [31, 12]),
        ],
      ),
    ],
    [
      [0.6, "toll"],
      [2.4, "surge"],
      [6, "wash"],
      [10, "wash"],
      [13, "crack"],
    ],
  );
}
{
  const c = [
      [-39, -26],
      [0, -29],
      [45, -26],
    ],
    a = lane("A", 1, [-39, 36], [-39, -7], [-34, -15]),
    b = lane("B", 2, [-3, 36], [-3, -6], [-15, -18], [-12, -24]),
    d = lane(
      "D",
      3,
      [-58, 20],
      [-45, 14],
      [-20, 14],
      [-9, 8, 4],
      [12, 8, 4],
      [20, 14],
      [45, 14],
      [54, 6],
      [54, -13],
    );
  const e = lane("E", 2, [58, 35], [24, 31], [16, 20], [16, -10], [9, -20]);
  map(
    10,
    "The Shipyard",
    146,
    97,
    7,
    [
      state(
        "Launch slips",
        "The gantry crosses above three slips. The timber ship waits on C.",
        c,
        [a, b, d, lane("C", 2, [32, 36], [32, -11], [24, -16], [12, -18])],
      ),
      state(
        "Jammed hull",
        "The ship slides off C and jams across the harbor. Its deck connects E to 2.",
        c,
        [a, b, d, e],
      ),
      state(
        "Ironclad",
        "A steel bow punches through the west quay, opening F straight to 1.",
        c,
        [a, b, d, e, lane("F", 1, [-20, 36], [-20, -4], [-27, -15])],
      ),
    ],
    [
      [1, "strain"],
      [3, "surge"],
      [5.8, "ground"],
      [10, "pressure"],
      [13, "breach"],
    ],
  );
}
{
  const c = [
    [-49, 11],
    [-27, -5],
    [0, -11],
    [27, -5],
    [49, 11],
  ];
  const roads = [
    lane("A", 1, [-58, -23], [-49, -20], [-50, -9], [-42, 1]),
    lane("B", 2, [-35, -38], [-35, -30], [-25, -24], [-31, -15]),
    lane("C", 3, [0, -38], [5, -32], [-2, -24]),
    lane("D", 4, [33, -38], [39, -28], [29, -21], [34, -12]),
    lane("E", 5, [58, -23], [49, -14], [46, -4]),
  ];
  map(
    11,
    "Beacon Shore",
    168,
    112,
    9,
    [
      state(
        "Five villages",
        "Five fires guard the coast. The reef lies just beyond the fishing boats.",
        c,
        [...roads, ...[2, 3, 4].map((n) => air("", n, [0, 39]))],
      ),
      state(
        "The sea retreats",
        "Three approaches cross the exposed seabed from S.",
        c,
        [...roads, ...[2, 3, 4].map((n) => lane("S", n, [0, 35]))],
      ),
      state(
        "The sea returns",
        "Beacons 1 and 5 drown. Three fires remain on the inland ridge.",
        [null, c[1], c[2], c[3], null],
        [
          ...roads.slice(1, 4),
          lane("A", 2, [-58, -23], [-50, -16], [-48, -8]),
          lane("E", 4, [58, -23], [50, -16], [48, -8]),
          water("", 2, [-36, 39]),
          water("", 4, [36, 39]),
          air("", 3, [0, 39]),
        ],
      ),
    ],
    [
      [1, "wash"],
      [5, "ground"],
      [9, "pressure"],
      [11.8, "breach"],
      [13.3, "bridge"],
    ],
  );
}
{
  const c = [
      [45, 18, 1],
      [-13, 6, 4],
      [7, -4, 8],
    ],
    stair = lane(
      "",
      2,
      [45, 18, 1],
      [47, -14, 1],
      [32, -26, 3],
      [3, -29, 4],
      [-14, -17, 4],
    );
  const spiral = lane(
    "",
    3,
    [-13, 6, 4],
    [1, 13, 4],
    [22, 10, 5],
    [28, -3, 6],
    [19, -16, 7],
    [10, -14, 8],
  );
  map(
    12,
    "The Dead Lighthouse",
    152,
    101,
    10,
    [
      state(
        "Harbor steps",
        "The lamp sweeps three terraces as the Long Dark approaches.",
        c,
        [
          lane("A", 1, [-58, 28], [-24, 28, 1], [13, 31, 1]),
          lane("B", 1, [58, 34], [56, 20, 1]),
          stair,
          spiral,
        ],
      ),
      state(
        "The harbor sinks",
        "The lower light is carried up. Boats reach the courtyard stairs.",
        [null, c[1], c[2]],
        [
          water("A", 2, [-58, 34], [-37, 31], [-24, 22, 2]),
          water(
            "B",
            2,
            [58, 15],
            [38, 1, 4],
            [25, -23, 4],
            [0, -26, 4],
            [-15, -14, 4],
          ),
          spiral,
        ],
      ),
      state(
        "Last light",
        "Only the lamp remains. Wrecks form two paths through the dark.",
        [null, null, c[2]],
        [
          lane("A", 3, [-58, 11], [-22, 20], [-3, 10, 3]),
          lane("B", 3, [58, -21], [30, -9], [13, -10, 5]),
          air("", 3, [-27, -38]),
          air("", 3, [8, 39]),
        ],
      ),
    ],
    [
      [1, "toll"],
      [2, "surge"],
      [5, "wash"],
      [9, "toll"],
      [10, "surge"],
      [13, "ground"],
    ],
  );
}

{
  const c = [
      [47, -8],
      [40, 26],
    ],
    north = lane(
      "B",
      1,
      [-39, -37],
      [-28, -27],
      [-12, -26],
      [16, -24],
      [30, -14],
    ),
    south = lane("C", 2, [-10, 38], [-6, 27], [9, 21]);
  const switchback = lane("B", 2, [-39, -37], [-5, -3], [7, 6], [26, 21]);
  map(
    13,
    "The Roundhouse",
    140,
    93,
    6,
    [
      state(
        "Passenger line",
        "The table points east. Two gates converge on the station.",
        c,
        [north, south, lane("A", 1, [-58, -1], [-4, -1], [13, -2])],
      ),
      state(
        "Points reversed",
        "The table locks diagonally. Gate B switches to crystal 2.",
        c,
        [switchback, south, lane("A", 1, [-58, -1], [-6, -1], [16, -4])],
      ),
      state(
        "Runaway train",
        "A locomotive bursts out of the northeast shed. D reaches 1 while A feeds 2.",
        c,
        [
          north,
          lane("A", 2, [-58, -1], [-24, 1], [12, 10]),
          lane("D", 1, [58, -37], [29, -14], [40, -7]),
        ],
      ),
    ],
    [
      [1, "strain"],
      [3, "gear"],
      [5.6, "ground"],
      [9, "whistle"],
      [11, "break"],
      [13, "ground"],
    ],
  );
}
{
  const c = [[2, -1, 5]],
    a = lane("A", 1, [44, -38], [39, -17], [31, -4, 1], [17, -1, 4]),
    b = lane("B", 1, [-39, 38], [-18, 21], [-10, 4, 3]),
    n = lane("C", 1, [7, -38], [7, -26], [1, -12, 3]);
  map(
    14,
    "Old Man Hill",
    150,
    100,
    8,
    [
      state(
        "Sleeping village",
        "The hillside breathes. The northern arm shelters the village.",
        c,
        [a, b],
      ),
      state(
        "He rolls over",
        "His arm lifts away from the north pass. Gate C opens.",
        c,
        [a, b, n],
      ),
      state(
        "Wide awake",
        "He sits up. A and B close as the eastern and southern paths open.",
        c,
        [
          n,
          lane("D", 1, [15, 38], [15, 23], [4, 10, 4]),
          lane("E", 1, [58, 0], [23, 0, 1]),
        ],
      ),
    ],
    [
      [0.8, "groan"],
      [4.1, "rock"],
      [9, "groan"],
      [12, "rock"],
      [14, "toll"],
    ],
  );
}
{
  const c = [
      [24, -15],
      [-20, 14],
    ],
    a = lane("A", 2, [-58, -12], [-31, -12], [-20, -4]),
    b = lane("B", 1, [15, 38], [19, 9], [21, -6]);
  map(
    15,
    "The Thaw",
    146,
    97,
    8,
    [
      state(
        "Winter market",
        "The lake is holding. Two fractures run beneath the stalls.",
        c,
        [
          lane("A", 1, [-58, -12]),
          lane("B", 2, [15, 38], [14, 27], [1, 19]),
          lane("C", 1, [58, 10], [38, 9], [27, -2]),
        ],
      ),
      state(
        "Four floes",
        "The ice splits. A and B trade targets and the stalls move with the ice.",
        c,
        [a, b, lane("C", 2, [58, 10], [32, 11], [17, 16])],
      ),
      state(
        "Adrift",
        "The floes collide and spin apart. D and E reach the drifting crystals.",
        [
          [33, -10],
          [-28, 15],
        ],
        [
          lane("D", 1, [58, -26], [48, -21], [42, -12]),
          lane("E", 2, [-58, 10], [-43, 10]),
          lane("B", 2, [15, 38], [6, 23], [-15, 16]),
        ],
      ),
    ],
    [
      [1, "crack"],
      [2, "glass"],
      [3, "break"],
      [9, "groan"],
      [11, "ground"],
      [13, "glass"],
    ],
  );
}
{
  const c = [
      [0, 0, 6],
      [47, 14],
    ],
    east = lane(
      "B",
      1,
      [40, -38],
      [39, -23],
      [45, -7, 1],
      [39, 0, 4],
      [26, 0, 6],
    ),
    bank = lane("C", 2, [39, 38], [40, 26]);
  const climb = water(
    "A",
    1,
    [-58, 0],
    [-38, 2],
    [-27, 19],
    [-14, 21],
    [-5, 11, 2],
    [0, 7, 5],
  );
  map(
    16,
    "The Long Bridge",
    150,
    100,
    5,
    [
      state(
        "Shopkeepers’ row",
        "A and B meet above the river. Dust falls from the western arches.",
        c,
        [lane("A", 1, [-58, 0], [-40, 0, 2], [-26, 0, 6]), east, bank],
      ),
      state(
        "Fallen span",
        "The west span drops. A switches to boats and climbs the scaffold.",
        c,
        [climb, east, bank],
      ),
      state(
        "Logjam",
        "Timber piles against the piers. D crosses upstream to reach crystal 2.",
        c,
        [
          climb,
          east,
          bank,
          lane("D", 2, [-58, -27], [-18, -20], [24, -20], [39, -14], [46, 0]),
        ],
      ),
    ],
    [
      [1, "crack"],
      [3, "break"],
      [4, "bridge"],
      [9, "surge"],
      [12, "ground"],
    ],
  );
}
{
  const c = [[28, 4]],
    b = lane("B", 1, [-15, 38], [-12, 22], [-2, 7]),
    n = lane("C", 1, [39, -38], [30, -22]),
    a = lane("A", 1, [-58, -11], [-34, -5], [-17, -9], [1, -4], [17, -5]);
  map(
    17,
    "The Buried Palace",
    164,
    109,
    6,
    [
      state(
        "The great dune",
        "Stone capitals peek out above the caravan town.",
        c,
        [lane("A", 1, [-58, -11], [-37, -6], [-19, 3], [6, 4]), b, n],
      ),
      state(
        "Uncovered courts",
        "The storm buries the western road and uncovers a palace around a blue pool.",
        c,
        [a, b, n],
      ),
      state(
        "The stairs open",
        "A staircase opens inside the palace. D replaces the northern gate.",
        c,
        [
          a,
          b,
          lane("D", 1, [-4, -6], [-4, 4], [7, 10], [20, 2]),
          lane("D", 1, [4, -6], [10, -5], [17, -9], [22, -4]),
        ],
      ),
    ],
    [
      [1, "rustle"],
      [2.8, "pressure"],
      [5.7, "wash"],
      [10, "gear"],
      [12.5, "rock"],
    ],
  );
}
{
  const c = [
      [2, 0],
      [43, 9],
    ],
    a = lane("A", 1, [-58, -19], [-38, -18], [-24, -24], [-10, -20], [-4, -3]),
    b = lane("B", 1, [-1, -38], [0, -29], [18, -20], [18, -7]),
    d = lane("D", 2, [58, -22], [47, -17], [42, -6]);
  map(
    18,
    "The Lantern Fair",
    132,
    88,
    7,
    [
      state(
        "Festival night",
        "The carousel turns and the lanterns flicker twice. Watch the tents.",
        c,
        [
          lane("A", 1, [-58, -19], [-38, -16], [-26, -4], [-10, 0]),
          lane("B", 1, [-1, -38], [4, -20]),
          lane("C", 2, [-25, 38], [-20, 25], [-3, 19], [20, 20]),
          d,
        ],
      ),
      state(
        "Lights out",
        "Five seconds in darkness. The new winding paths thread between displaced tents.",
        c,
        [
          a,
          b,
          lane("C", 1, [-25, 38], [-23, 13], [-13, 0]),
          lane("D", 2, [58, -22], [47, -17], [42, -6]),
          lane("", 2, [-4, -3], [5, 16], [16, 21]),
        ],
      ),
      state(
        "Loose wheel",
        "The wheel tears through the southwest wall. A straight lane links E to the center.",
        c,
        [
          a,
          b,
          lane("D", 1, [58, -22], [40, -17]),
          lane("E", 1, [-58, 19]),
          lane("", 2, [-4, -3], [5, 16], [16, 21]),
        ],
      ),
    ],
    [
      [0.4, "spark"],
      [1.2, "spark"],
      [1.8, "snap"],
      [6.8, "toll"],
      [9, "strain"],
      [10, "crack"],
      [12, "gear"],
      [14.2, "break"],
    ],
  );
}
export const atlas = book;
