// Dale's Daily: the designs engine.js's designHole() lays holes out from (library.js designs). Each is a concept of a
// hole in one place: legs whose lengths are shares of how far a club goes there (reach: [club, lo‰, hi‰], club 0 the
// driver, 1 the iron, 2 the wedge; or len: [lo, hi] m), turns in 1/4096 of a turn to the right (mirror: the key may
// turn the hole left), fairway and rough widths in m (one width, or [‰ along, m] stations, 0 a gap) and features
// placed from a node (at: [node, along m, across m]) or along a leg (on: [leg, ‰, across m]); the key draws every
// range, so one design plays at many lengths, widths and placings. A design a day has used never changes: retire it
// with `until` and add a successor with a new id and a later `from`. Batch 1 (from 20803, Wed 16 Dec 2026) is eight
// concepts a place: two par 3s, four par 4s, two par 5s.
const B1 = 20803;
// from Thu 17 Dec 2026: the fens' water with a shape of its own (engine.js course: `lobes` on a mere, a "moat" round an
// island, a "burn" that winds and runs out to a point in the reeds). They take the place of fens.dyke, fens.ditches,
// fens.island, fens.causeway and fens.lakeside, whose holes are retired in pool.js.
const WET = 20804;

export const DESIGNS = [
  // ---------------------------------------------------------------- the woods
  // over a pond to a green ringed by oaks, one gap on the line
  { id: "woods.pond", from: B1, pars: [3], envs: ["woods"], hard: 2, mirror: true,
    legs: [{ reach: [1, 820, 980], fw: [[0, 0], [400, 0], [430, 22], [1000, 26]], rough: [[0, 26], [400, 26], [430, 44], [1000, 44]] }],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 400, 0], size: [70, 44] },
      { kind: "ring", radius: 23, count: 12, r: [4, 5], ht: [18, 24], gaps: [[0, 700]] },
    ] },
  // down a chute of pines to a narrow green with a bunker in front
  { id: "woods.chute", from: B1, pars: [3], envs: ["woods"], hard: 2, mirror: true,
    legs: [{ reach: [1, 700, 900], fw: [[0, 18], [1000, 16]], rough: 30 }],
    green: { size: [22, 18] },
    features: [
      { kind: "trees", on: [0, 500, 25], size: [150, 20], count: 22, r: [3, 5], ht: [16, 22] },
      { kind: "trees", on: [0, 500, -25], size: [150, 20], count: 22, r: [3, 5], ht: [16, 22] },
      { kind: "sand", at: [1, -15, 0], size: [8, 14] },
    ] },
  // a dogleg round a wood: carry the corner, shape it, or lay back with an iron
  { id: "woods.bend", from: B1, pars: [4], envs: ["woods"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 780, 900], fw: 34 },
      { turn: [700, 900], reach: [1, 650, 850], fw: 30 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", at: [1, -70, 45], size: [100, 50], count: 24, r: [4, 5], ht: [18, 24] },
      { kind: "trees", at: [1, 10, 45], size: [50, 40], count: 10, r: [4, 5], ht: [16, 22] },
      { kind: "sand", at: [2, -14, -10], size: [10, 7] },
    ] },
  // a double dogleg, S-shaped: two shaped shots, or two irons down the middle
  { id: "woods.ess", from: B1, pars: [4], envs: ["woods"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 470, 560], fw: 32 },
      { turn: [550, 750], reach: [0, 360, 430], fw: 30 },
      { turn: [-950, -750], reach: [1, 650, 790], fw: 30 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "trees", at: [1, 10, -42], size: [70, 40], count: 16, r: [4, 5], ht: [18, 24] },
      { kind: "trees", at: [2, 10, 42], size: [70, 40], count: 16, r: [4, 5], ht: [18, 24] },
      { kind: "sand", at: [3, -16, 8], size: [9, 7] },
    ] },
  // a lone oak in the fairway at driver length: go either side of it
  { id: "woods.oak", from: B1, pars: [4], envs: ["woods"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 890, 980], fw: [[0, 32], [780, 36], [850, 0], [950, 0], [1000, 36]] },
      { turn: [-150, 150], reach: [1, 610, 800], fw: 30 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "fairway", on: [0, 900, 15], size: [60, 14], box: true },
      { kind: "fairway", on: [0, 900, -15], size: [60, 14], box: true },
      { kind: "trees", on: [0, 900, 0], count: 1, r: [6, 7], ht: [24, 28] },
    ] },
  // a stream that crosses the hole twice, the second time at wedge range
  { id: "woods.stream", from: B1, pars: [4], envs: ["woods"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 850, 950], fw: 34 },
      { turn: [-200, 200], reach: [1, 660, 850], fw: 32 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 560, 0], size: [6, 100], box: true, angle: 300 },
      { kind: "water", on: [1, 560, 0], size: [5, 90], box: true, angle: -250 },
      { kind: "trees", on: [0, 300, 36], size: [80, 20], count: 8, r: [4, 5], ht: [16, 22] },
    ] },
  // a par 5 that narrows to a 20 m neck for the second shot, then opens again
  { id: "woods.neck", from: B1, pars: [5], envs: ["woods"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 760, 840], fw: 34 },
      { turn: [-250, 250], reach: [0, 700, 780], fw: [[0, 32], [350, 20], [650, 20], [1000, 34]], rough: [[0, 60], [350, 34], [650, 34], [1000, 60]] },
      { turn: [-300, 300], reach: [1, 500, 660], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", on: [1, 500, 24], size: [70, 16], count: 10, r: [4, 5], ht: [18, 24] },
      { kind: "trees", on: [1, 500, -24], size: [70, 16], count: 10, r: [4, 5], ht: [18, 24] },
      { kind: "sand", at: [3, -16, -9], size: [9, 7] },
    ] },
  // the green in a clearing behind a wall of birches: lay up short of it, or go over
  { id: "woods.wall", from: B1, pars: [5], envs: ["woods"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 800, 890], fw: 36 },
      { turn: [-200, 200], reach: [0, 710, 800], fw: 34 },
      { turn: [-120, 120], len: [75, 95], fw: [[0, 30], [380, 30], [400, 0], [580, 0], [600, 28], [1000, 30]] },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "trees", on: [2, 490, 0], size: [14, 60], count: 14, r: [2, 3], ht: [14, 18] },
      { kind: "sand", at: [3, -14, 10], size: [8, 7] },
    ] },

  // ---------------------------------------------------------------- the cliffs (the sea runs along one side by itself)
  // across a cove: all carry over the sea, a bail-out lane on the land side
  { id: "cliffs.cove", from: B1, pars: [3], envs: ["cliffs"], hard: 3, mirror: true, sea: 1,
    legs: [{ reach: [1, 780, 960], fw: [[0, 0], [560, 0], [600, 24], [1000, 26]], rough: [[0, 36], [360, 36], [400, 0], [560, 0], [600, 40], [1000, 40]] }],
    green: { size: [26, 22] },
    features: [
      { kind: "sea", on: [0, 380, 20], size: [90, 90] },
      { kind: "fairway", on: [0, 350, -30], size: [120, 20], box: true },
    ] },
  // along the clifftop, the green hard by the edge
  { id: "cliffs.edge", from: B1, pars: [3], envs: ["cliffs"], hard: 2, mirror: true, sea: 1, coast: 1,
    legs: [{ reach: [1, 850, 1000], fw: 26, rough: 36 }],
    green: { size: [28, 20], rough: 7 },
    features: [
      { kind: "sand", at: [1, -6, -11], size: [10, 7] },
      { kind: "trees", on: [0, 500, -28], size: [120, 16], count: 10, r: [2, 3], ht: [2, 3] },
    ] },
  // a cape, the sea inside the dogleg: bite off as much of it as you dare
  { id: "cliffs.cape", from: B1, pars: [4], envs: ["cliffs"], hard: 2, mirror: true, sea: 1,
    legs: [
      { reach: [0, 700, 800], fw: 36 },
      { turn: [500, 700], reach: [0, 580, 720], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "sea", at: [0, 70, 56], size: [120, 70] },
      { kind: "sand", at: [2, -14, -11], size: [10, 8] },
    ] },
  // an inland dogleg away from the sea, out of bounds tight on the far side
  { id: "cliffs.inland", from: B1, pars: [4], envs: ["cliffs"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 840, 930], fw: 30, rough: 44 },
      { turn: [400, 600], reach: [1, 650, 840], fw: 28, rough: 40 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "trees", at: [1, 20, 40], size: [80, 30], count: 10, r: [2, 3], ht: [2, 3] },
      { kind: "sand", at: [2, -12, 10], size: [9, 7] },
    ] },
  // blind over a ridge, the fairway falling to a green below
  { id: "cliffs.blind", from: B1, pars: [4], envs: ["cliffs"], hard: 2, mirror: true, coast: 40,
    legs: [
      { reach: [0, 850, 950], fw: 34 },
      { turn: [-200, 200], reach: [1, 630, 820], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", at: [0, 120, 0], r: 60, flat: 16, z: 5 },
      { kind: "hill", at: [2, 0, 0], r: 40, flat: 22, z: -2.5 },
    ] },
  // stakes down both sides: 24 m of fairway the whole way
  { id: "cliffs.stakes", from: B1, pars: [4], envs: ["cliffs"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 850, 950], fw: 24, rough: 40 },
      { turn: [-150, 150], reach: [1, 600, 800], fw: 24, rough: 40 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "sand", at: [2, -14, 0], size: [8, 10] },
    ] },
  // a par 5 along the coast with the sea on the second shot's line
  { id: "cliffs.shore", from: B1, pars: [5], envs: ["cliffs"], hard: 3, mirror: true, sea: -1,
    legs: [
      { reach: [0, 760, 840], fw: 34 },
      { turn: [-300, -200], reach: [0, 670, 760], fw: 30 },
      { turn: [250, 350], reach: [1, 500, 670], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "sea", at: [1, 40, -70], size: [100, 50] },
      { kind: "sand", at: [3, -16, 9], size: [9, 7] },
    ] },
  // a par 5 back towards the sea, the green on a point with three bunkers short of it
  { id: "cliffs.point", from: B1, pars: [5], envs: ["cliffs"], hard: 3, mirror: true, sea: -1, coast: 1,
    legs: [
      { reach: [0, 770, 850], fw: 34 },
      { turn: [-200, -100], reach: [0, 680, 770], fw: 32 },
      { turn: [-500, -350], reach: [1, 470, 640], fw: 28 },
    ],
    green: { size: [28, 22], rough: 8 },
    features: [
      { kind: "sea", at: [3, 30, 36], size: [40, 40] },
      { kind: "sand", at: [3, -22, -8], size: [8, 7] },
      { kind: "sand", at: [3, -24, 4], size: [9, 7] },
      { kind: "sand", at: [3, -20, 14], size: [7, 6] },
    ] },

  // ---------------------------------------------------------------- the desert (the off ground is hardpan: a ball runs on it)
  // an island of grass in the hardpan, nothing else green
  { id: "desert.island", from: B1, pars: [3], envs: ["desert"], hard: 1, mirror: true,
    legs: [{ reach: [1, 780, 940], fw: 0, rough: 0 }],
    green: { size: [26, 24], rough: 12 },
    features: [
      { kind: "sand", at: [1, 0, 27], size: [22, 10] },
      { kind: "sand", at: [1, -4, -26], size: [18, 9] },
      { kind: "trees", at: [1, -60, 0], size: [60, 80], count: 8, r: [1, 2], ht: [3, 6] },
    ] },
  // over a dry wash to a wide, shallow green
  { id: "desert.wash", from: B1, pars: [3], envs: ["desert"], hard: 1, mirror: true,
    legs: [{ reach: [1, 820, 1000], fw: [[0, 0], [500, 0], [520, 30], [1000, 34]] }],
    green: { size: [18, 36], pins: [[0, -10], [0, 0], [0, 10], [3, -5]] },
    features: [
      { kind: "sand", on: [0, 340, 0], size: [30, 100], box: true, angle: 200 },
      { kind: "trees", on: [0, 150, 30], size: [60, 30], count: 6, r: [1, 2], ht: [3, 6] },
    ] },
  // a carry over hardpan: the fairway starts at three quarters of a drive
  { id: "desert.carry", from: B1, pars: [4], envs: ["desert"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 950], fw: [[0, 0], [720, 0], [740, 34], [1000, 36]], rough: [[0, 0], [720, 0], [740, 56], [1000, 60]] },
      { turn: [-200, 200], reach: [1, 620, 780], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", on: [0, 400, 24], size: [140, 30], count: 10, r: [1, 2], ht: [3, 6] },
      { kind: "trees", on: [0, 400, -24], size: [140, 30], count: 10, r: [1, 2], ht: [3, 6] },
    ] },
  // split by an outcrop: two fairways round it
  { id: "desert.rocks", from: B1, pars: [4], envs: ["desert"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 850, 940], fw: [[0, 34], [550, 34], [600, 0], [850, 0], [900, 34], [1000, 34]] },
      { turn: [-150, 150], reach: [1, 600, 790], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "fairway", on: [0, 725, 22], size: [90, 22], box: true },
      { kind: "fairway", on: [0, 725, -22], size: [90, 22], box: true },
      { kind: "hill", on: [0, 725, 0], r: 14, flat: 4, z: 3 },
      { kind: "trees", on: [0, 725, 0], size: [60, 10], count: 6, r: [1, 2], ht: [3, 6] },
    ] },
  // a dogleg where the run on the hardpan carries a straight drive into the cactus
  { id: "desert.run", from: B1, pars: [4], envs: ["desert"], hard: 1, mirror: true,
    legs: [
      { reach: [0, 800, 880], fw: 36 },
      { turn: [550, 750], reach: [1, 680, 880], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", at: [1, 35, -8], size: [50, 60], count: 18, r: [1, 2], ht: [3, 7] },
      { kind: "sand", at: [2, -14, 10], size: [9, 7] },
    ] },
  // a green on a low mesa, a step up at the front
  { id: "desert.mesa", from: B1, pars: [4], envs: ["desert"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 840, 940], fw: 34 },
      { turn: [-200, 200], reach: [1, 610, 800], fw: 32 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "hill", at: [2, 4, 0], r: 34, flat: 20, z: 3.5 },
      { kind: "sand", at: [2, -24, -8], size: [9, 7] },
    ] },
  // long and wide, the green reachable in two behind one deep bunker
  { id: "desert.long", from: B1, pars: [5], envs: ["desert"], hard: 1, mirror: true,
    legs: [
      { reach: [0, 860, 940], fw: 44 },
      { turn: [-150, 150], reach: [0, 760, 860], fw: 42 },
      { turn: [-100, 100], len: [40, 55], fw: 40 },
    ],
    green: { size: [30, 26] },
    features: [
      { kind: "sand", at: [3, -21, 0], size: [10, 26] },
    ] },
  // a zigzag between three sand carries, each one a choice
  { id: "desert.zigzag", from: B1, pars: [5], envs: ["desert"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 750, 820], fw: [[0, 32], [300, 32], [320, 0], [480, 0], [500, 32], [1000, 34]] },
      { turn: [500, 650], reach: [0, 660, 750], fw: [[0, 32], [380, 32], [400, 0], [560, 0], [580, 32], [1000, 32]] },
      { turn: [-650, -500], reach: [1, 510, 660], fw: [[0, 30], [300, 30], [320, 0], [500, 0], [520, 30], [1000, 30]] },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "sand", on: [0, 400, 0], size: [40, 80], box: true },
      { kind: "sand", on: [1, 480, 0], size: [40, 80], box: true },
      { kind: "sand", on: [2, 410, 0], size: [34, 70], box: true },
    ] },

  // ---------------------------------------------------------------- the links
  // a green in a dell of dunes, blind from the tee
  { id: "links.dell", from: B1, pars: [3], envs: ["links"], hard: 1, mirror: true,
    legs: [{ reach: [1, 760, 900], fw: 26 }],
    green: { size: [24, 22] },
    features: [
      { kind: "hill", at: [0, 90, 0], r: 30, flat: 10, z: 4 },
      { kind: "hill", at: [1, 0, 0], r: 40, flat: 18, z: -3 },
      { kind: "sand", at: [1, -14, 9], size: [6, 5] },
    ] },
  // seven pot bunkers round a tiny green
  { id: "links.pots", from: B1, pars: [3], envs: ["links"], hard: 2, mirror: true,
    legs: [{ reach: [1, 700, 850], fw: 30 }],
    green: { size: [18, 16] },
    features: [
      { kind: "sand", at: [1, -14, -6], size: [5, 5] },
      { kind: "sand", at: [1, -15, 7], size: [5, 4] },
      { kind: "sand", at: [1, -2, -15], size: [5, 5] },
      { kind: "sand", at: [1, 0, 14], size: [4, 5] },
      { kind: "sand", at: [1, 10, -12], size: [5, 5] },
      { kind: "sand", at: [1, 13, 4], size: [5, 5] },
      { kind: "sand", at: [1, 6, 13], size: [4, 4] },
    ] },
  // along a dune ridge, the fairway tilted towards the beach side
  { id: "links.ridge", from: B1, pars: [4], envs: ["links"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 820, 910], fw: 34 },
      { turn: [-150, 150], reach: [1, 590, 770], fw: 32 },
    ],
    green: { size: [28, 22] },
    features: [
      { kind: "hill", at: [0, 60, -42], r: 45, flat: 12, z: 5 },
      { kind: "hill", at: [0, 150, -46], r: 45, flat: 12, z: 5 },
      { kind: "hill", at: [0, 240, -42], r: 45, flat: 12, z: 5 },
      { kind: "sand", at: [2, -16, 10], size: [7, 6] },
    ] },
  // a burn across the fairway a drive's length out: lay up, or carry it with the run
  { id: "links.burn", from: B1, pars: [4], envs: ["links"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 900, 940], fw: 36 },
      { turn: [-100, 100], reach: [1, 540, 720], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 930, 0], size: [5, 100], box: true, angle: 100 },
      { kind: "sand", at: [2, -15, -10], size: [6, 6] },
    ] },
  // a dogleg round a sand hill: the run brings a straight drive to the bunkers beyond the corner
  { id: "links.sandhill", from: B1, pars: [4], envs: ["links"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 780, 880], fw: 36 },
      { turn: [450, 600], reach: [1, 620, 810], fw: 32 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "hill", at: [1, -30, 48], r: 40, flat: 10, z: 6 },
      { kind: "sand", at: [1, 22, -8], size: [12, 9] },
      { kind: "sand", at: [1, 30, 6], size: [10, 8] },
      { kind: "sand", at: [2, -14, 8], size: [6, 6] },
    ] },
  // into the wind to a green raised on a plateau that falls off all sides
  { id: "links.plateau", from: B1, pars: [4], envs: ["links"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 800, 890], fw: 34 },
      { turn: [-200, 200], reach: [1, 620, 800], fw: 32 },
    ],
    green: { size: [26, 22], rough: 6 },
    features: [
      { kind: "hill", at: [2, 0, 0], r: 36, flat: 17, z: 4 },
    ] },
  // a par 5 down the shore, a humped fairway with gorse in the humps
  { id: "links.shore", from: B1, pars: [5], envs: ["links"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 720, 800], fw: 40 },
      { turn: [-150, 150], reach: [0, 680, 760], fw: 38 },
      { turn: [-150, 150], reach: [1, 440, 600], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", on: [0, 500, 0], r: 25, flat: 5, z: 2.5 },
      { kind: "hill", on: [1, 300, 10], r: 22, flat: 5, z: 2 },
      { kind: "hill", on: [1, 750, -10], r: 24, flat: 5, z: 2.5 },
      { kind: "trees", on: [0, 500, 30], size: [30, 14], count: 6, r: [1, 2], ht: [1, 2] },
      { kind: "trees", on: [1, 750, -30], size: [30, 14], count: 6, r: [1, 2], ht: [1, 2] },
      { kind: "sand", at: [3, -15, 9], size: [6, 6] },
    ] },
  // a par 5 that turns twice, pot bunkers at every landing spot
  { id: "links.twice", from: B1, pars: [5], envs: ["links"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 710, 790], fw: 36 },
      { turn: [350, 500], reach: [0, 650, 730], fw: 34 },
      { turn: [-500, -350], reach: [1, 480, 650], fw: 32 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "sand", at: [1, -10, 10], size: [8, 7] },
      { kind: "sand", at: [1, 10, -12], size: [7, 7] },
      { kind: "sand", at: [2, -8, -10], size: [8, 7] },
      { kind: "sand", at: [2, 12, 10], size: [7, 6] },
      { kind: "sand", at: [3, -16, 8], size: [7, 6] },
      { kind: "sand", at: [3, -14, -10], size: [6, 6] },
    ] },

  // ---------------------------------------------------------------- the frost (the off ground is snow: a ball stops dead)
  // the only soft spot is the green, snow all round
  { id: "frost.soft", from: B1, pars: [3], envs: ["frost"], hard: 3, mirror: true,
    legs: [{ reach: [1, 720, 880], fw: 0, rough: 0 }],
    green: { size: [28, 26], rough: 14 },
    features: [
      { kind: "trees", at: [1, -50, 30], size: [60, 30], count: 6, r: [2, 4], ht: [10, 16] },
    ] },
  // across a frozen pond that plays as water
  { id: "frost.pond", from: B1, pars: [3], envs: ["frost"], hard: 3, mirror: true,
    legs: [{ reach: [1, 800, 960], fw: [[0, 0], [600, 0], [620, 28], [1000, 30]], rough: [[0, 24], [300, 0], [600, 0], [620, 50], [1000, 50]] }],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 380, 0], size: [100, 80] },
      { kind: "sand", at: [1, -14, 10], size: [8, 7] },
    ] },
  // the frozen fairway runs a drive on into the snow past it
  { id: "frost.bank", from: B1, pars: [4], envs: ["frost"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 820, 880], fw: [[0, 34], [800, 34], [830, 0], [1000, 0]], rough: [[0, 66], [800, 66], [830, 0], [1000, 0]] },
      { turn: [-150, 150], reach: [1, 530, 700], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", on: [0, 920, 0], size: [40, 40], count: 6, r: [2, 3], ht: [10, 14] },
    ] },
  // a dogleg with the snow tight on the inside: the run is the enemy
  { id: "frost.inside", from: B1, pars: [4], envs: ["frost"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 760, 850], fw: 32, rough: 40 },
      { turn: [600, 800], reach: [1, 570, 750], fw: 30, rough: 40 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", at: [1, -50, 32], size: [80, 30], count: 14, r: [2, 4], ht: [10, 16] },
      { kind: "sand", at: [2, -14, -10], size: [9, 7] },
    ] },
  // a narrow cleared lane with the spruces close in
  { id: "frost.lane", from: B1, pars: [4], envs: ["frost"], hard: 3, mirror: true, woods: { keep: 650, spacing: 7 },
    legs: [
      { reach: [0, 780, 870], fw: 22, rough: 34 },
      { turn: [-120, 120], reach: [1, 530, 710], fw: 22, rough: 34 },
    ],
    green: { size: [26, 22] },
    features: [] },
  // a green that falls away behind: hold it, or chip back from the snow
  { id: "frost.fallaway", from: B1, pars: [4], envs: ["frost"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 760, 840], fw: 34 },
      { turn: [-200, 200], reach: [1, 590, 760], fw: 32 },
    ],
    green: { size: [26, 22], pins: [[0, 0], [-5, -4], [-4, 5], [3, -5]] },
    features: [
      { kind: "hill", at: [2, -8, 0], r: 56, flat: 16, z: 1 },
    ] },
  // a par 5 that rewards the bounce: two downhill steps to a green you can reach
  { id: "frost.steps", from: B1, pars: [5], envs: ["frost"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 760, 830], fw: 38 },
      { turn: [-200, 200], reach: [0, 680, 760], fw: 36 },
      { turn: [-150, 150], len: [50, 75], fw: 36 },
    ],
    green: { size: [30, 26] },
    features: [
      { kind: "hill", at: [0, 0, 0], r: 60, flat: 30, z: 5 },
      { kind: "hill", at: [1, 0, 0], r: 60, flat: 30, z: 2.5 },
      { kind: "sand", at: [3, -18, 0], size: [8, 12] },
    ] },
  // the green across a frozen lake: over it in two, or round it in three
  { id: "frost.lake", from: B1, pars: [5], envs: ["frost"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 740, 820], fw: 36 },
      { turn: [-500, -350], reach: [0, 530, 620], fw: 34 },
      { turn: [700, 900], reach: [1, 490, 620], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", at: [1, 90, 10], size: [120, 90] },
      { kind: "trees", at: [1, -40, -45], size: [60, 30], count: 8, r: [2, 4], ht: [10, 16] },
    ] },

  // ---------------------------------------------------------------- the palms (the off ground is jungle, a penalty)
  // across the jungle, a trail through it under the line, to an island of grass
  { id: "palms.island", from: B1, pars: [3], envs: ["palms"], hard: 3, mirror: true,
    legs: [{ reach: [1, 700, 860], fw: [[0, 0], [700, 0], [720, 20], [1000, 22]], rough: [[0, 20], [700, 20], [720, 34], [1000, 34]] }],
    green: { size: [28, 24], rough: 16 },
    features: [
      { kind: "sand", at: [1, -20, 0], size: [8, 20] },
    ] },
  // a bunker that wraps the whole front of the green
  { id: "palms.wrap", from: B1, pars: [3], envs: ["palms"], hard: 2, mirror: true,
    legs: [{ reach: [1, 760, 900], fw: 26 }],
    green: { size: [24, 22], rough: 8 },
    features: [
      { kind: "sand", at: [1, -17, 0], size: [8, 34] },
      { kind: "sand", at: [1, -12, -16], size: [10, 8] },
      { kind: "sand", at: [1, -12, 16], size: [10, 8] },
    ] },
  // a carry over jungle (a trail through it under the line) to a bouncy fairway that runs out into more jungle
  { id: "palms.carry", from: B1, pars: [4], envs: ["palms"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 830, 900], fw: [[0, 0], [400, 0], [420, 36], [880, 36], [900, 0], [1000, 0]], rough: [[0, 24], [400, 24], [420, 54], [880, 54], [900, 24], [1000, 24]] },
      { turn: [-150, 150], reach: [1, 550, 720], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "sand", at: [2, -14, 10], size: [9, 7] },
    ] },
  // a dogleg where the shortcut is all jungle
  { id: "palms.shortcut", from: B1, pars: [4], envs: ["palms"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 760, 860], fw: 34, rough: 42 },
      { turn: [700, 900], reach: [1, 600, 790], fw: 32, rough: 40 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "sand", at: [2, -14, -10], size: [9, 7] },
    ] },
  // a lagoon down the right the whole way
  { id: "palms.lagoon", from: B1, pars: [4], envs: ["palms"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 800, 880], fw: 32, rough: 44 },
      { turn: [-100, 100], reach: [1, 570, 750], fw: 30, rough: 42 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 500, 42], size: [240, 50], box: true },
      { kind: "water", on: [1, 450, 40], size: [160, 46], box: true },
      { kind: "sand", at: [2, -14, -10], size: [9, 7] },
    ] },
  // a green among the palms: spin stops the bounce, or the ball is gone
  { id: "palms.grove", from: B1, pars: [4], envs: ["palms"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 800, 880], fw: 34 },
      { turn: [-200, 200], reach: [1, 570, 750], fw: 30 },
    ],
    green: { size: [24, 22], rough: 8 },
    features: [
      { kind: "ring", radius: 21, count: 10, r: [3, 4], ht: [12, 18], gaps: [[0, 900]] },
    ] },
  // two islands of fairway in the jungle, a full shot apart, trails between them, and a third shot to the green
  { id: "palms.islands", from: B1, pars: [5], envs: ["palms"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 690, 760], fw: [[0, 0], [350, 0], [370, 40], [1000, 40]], rough: [[0, 30], [350, 30], [370, 54], [1000, 54]] },
      { turn: [-250, 250], reach: [0, 660, 740], fw: [[0, 40], [450, 40], [470, 0], [580, 0], [600, 40], [1000, 40]], rough: [[0, 54], [450, 54], [470, 30], [580, 30], [600, 54], [1000, 54]] },
      { turn: [-250, 250], reach: [1, 460, 590], fw: 36 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "sand", at: [3, -16, 8], size: [8, 7] },
    ] },
  // along a beach, a lagoon to carry for the second
  { id: "palms.beach", from: B1, pars: [5], envs: ["palms"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 700, 780], fw: 36 },
      { turn: [-250, -100], reach: [0, 620, 700], fw: [[0, 34], [180, 34], [200, 0], [400, 0], [420, 34], [1000, 36]], rough: [[0, 48], [1000, 50]] },
      { turn: [100, 250], reach: [1, 470, 620], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [1, 300, 0], size: [50, 110] },
      { kind: "sand", on: [0, 500, 30], size: [200, 12], box: true },
      { kind: "sand", on: [2, 500, 28], size: [120, 10], box: true },
    ] },

  // ---------------------------------------------------------------- the park (terraced ground, big trees, benches)
  // across the boating pond
  { id: "park.pond", from: B1, pars: [3], envs: ["park"], hard: 1, mirror: true,
    legs: [{ reach: [1, 760, 920], fw: [[0, 0], [500, 0], [520, 28], [1000, 30]] }],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 360, 0], size: [66, 60] },
      { kind: "sand", at: [1, -14, -10], size: [8, 7] },
    ] },
  // the green on the next terrace up, bunkers in the bank
  { id: "park.terrace", from: B1, pars: [3], envs: ["park"], hard: 1, mirror: true,
    legs: [{ reach: [1, 800, 960], fw: 30 }],
    green: { size: [26, 24] },
    features: [
      { kind: "hill", at: [1, 0, 0], r: 40, flat: 22, z: 2.5 },
      { kind: "sand", at: [1, -20, -7], size: [8, 8] },
      { kind: "sand", at: [1, -21, 8], size: [8, 7] },
    ] },
  // round a big oak at the corner, or over it with a high one
  { id: "park.oak", from: B1, pars: [4], envs: ["park"], hard: 1, mirror: true,
    legs: [
      { reach: [0, 780, 880], fw: 36 },
      { turn: [450, 650], reach: [1, 650, 850], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", at: [1, -20, 30], count: 1, r: [9, 10], ht: [26, 30] },
      { kind: "trees", at: [1, -55, 48], size: [50, 30], count: 5, r: [6, 8], ht: [18, 24] },
      { kind: "sand", at: [2, -14, -10], size: [9, 7] },
    ] },
  // a bank at driver length: the flat above it, or the flat below
  { id: "park.bank", from: B1, pars: [4], envs: ["park"], hard: 1, mirror: true,
    legs: [
      { reach: [0, 940, 1040], fw: 36 },
      { turn: [-150, 150], len: [60, 95], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", at: [1, 60, 0], r: 70, flat: 45, z: 3 },
      { kind: "sand", at: [2, -15, 10], size: [8, 7] },
    ] },
  // between two avenues of cedars, straight and soft
  { id: "park.avenue", from: B1, pars: [4], envs: ["park"], hard: 1, mirror: true, woods: { keep: 350 },
    legs: [
      { reach: [0, 900, 1000], fw: 30, rough: 46 },
      { turn: [-80, 80], reach: [1, 650, 850], fw: 30, rough: 46 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "trees", on: [0, 500, 30], size: [220, 8], count: 12, r: [4, 5], ht: [16, 20] },
      { kind: "trees", on: [0, 500, -30], size: [220, 8], count: 12, r: [4, 5], ht: [16, 20] },
      { kind: "trees", on: [1, 450, 30], size: [120, 8], count: 7, r: [4, 5], ht: [16, 20] },
      { kind: "trees", on: [1, 450, -30], size: [120, 8], count: 7, r: [4, 5], ht: [16, 20] },
    ] },
  // across a stream twice, on soft ground that stops anything
  { id: "park.stream", from: B1, pars: [4], envs: ["park"], hard: 1, mirror: true,
    legs: [
      { reach: [0, 880, 980], fw: 34 },
      { turn: [-200, 200], reach: [1, 650, 850], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 450, 0], size: [5, 90], box: true, angle: 250 },
      { kind: "water", on: [1, 550, 0], size: [5, 80], box: true, angle: -300 },
      { kind: "sand", at: [2, -14, 9], size: [8, 7] },
    ] },
  // a par 5 downhill in terraces, each flat a landing spot
  { id: "park.terraces", from: B1, pars: [5], envs: ["park"], hard: 1, mirror: true,
    legs: [
      { reach: [0, 840, 920], fw: 38 },
      { turn: [-200, 200], reach: [0, 770, 860], fw: 36 },
      { turn: [-150, 150], len: [65, 90], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", at: [0, 0, 0], r: 70, flat: 40, z: 4 },
      { kind: "hill", at: [1, 0, 0], r: 70, flat: 40, z: 2 },
      { kind: "sand", at: [3, -16, -8], size: [8, 7] },
    ] },
  // a par 5 that curls round the pond: three shots along it, or one across
  { id: "park.curl", from: B1, pars: [5], envs: ["park"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 810, 880], fw: 36 },
      { turn: [350, 500], reach: [0, 710, 810], fw: 34 },
      { turn: [350, 500], reach: [1, 500, 690], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", at: [1, 60, 120], size: [120, 70] },
      { kind: "sand", at: [3, -16, 8], size: [8, 7] },
    ] },

  // ---------------------------------------------------------------- the mountain (the ground falls across every hole)
  // down to a green by a tarn
  { id: "alpine.tarn", from: B1, pars: [3], envs: ["alpine"], hard: 2, mirror: true,
    legs: [{ reach: [1, 820, 1000], fw: 26 }],
    green: { size: [26, 22], rough: 8 },
    features: [
      { kind: "hill", at: [0, 0, 0], r: 50, flat: 14, z: 8 },
      { kind: "water", at: [1, 6, 31], size: [36, 24] },
      { kind: "sand", at: [1, -14, -10], size: [8, 6] },
    ] },
  // up the hill: scree short, and a green you cannot see
  { id: "alpine.up", from: B1, pars: [3], envs: ["alpine"], hard: 2, mirror: true,
    legs: [{ reach: [1, 700, 860], fw: [[0, 0], [450, 0], [470, 24], [1000, 26]], rough: [[0, 0], [450, 0], [470, 40], [1000, 40]] }],
    green: { size: [24, 22] },
    features: [
      { kind: "hill", at: [1, 10, 0], r: 70, flat: 30, z: 7 },
    ] },
  // along a shoulder: the fall sends everything one way, into the scree
  { id: "alpine.shoulder", from: B1, pars: [4], envs: ["alpine"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 810, 900], fw: 30, rough: 40 },
      { turn: [-100, 100], reach: [1, 580, 760], fw: 28, rough: 40 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "hill", at: [0, 120, -62], r: 70, flat: 20, z: 9 },
      { kind: "hill", at: [1, 40, -62], r: 70, flat: 20, z: 8 },
      { kind: "sand", at: [2, -14, 8], size: [8, 6] },
    ] },
  // a dogleg up the valley, firs tight on the high side
  { id: "alpine.valley", from: B1, pars: [4], envs: ["alpine"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 790, 880], fw: 32 },
      { turn: [400, 600], reach: [1, 600, 780], fw: 30 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "trees", at: [1, -40, -46], size: [120, 40], count: 20, r: [2, 4], ht: [14, 22] },
      { kind: "hill", at: [2, 0, 0], r: 60, flat: 24, z: 5 },
    ] },
  // downhill with a bounce that runs a drive through the fairway
  { id: "alpine.down", from: B1, pars: [4], envs: ["alpine"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 850, 920], fw: [[0, 36], [840, 36], [870, 0], [1000, 0]], rough: [[0, 60], [840, 60], [870, 0], [1000, 0]] },
      { turn: [300, 450], reach: [1, 560, 730], fw: 32 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", at: [0, 0, 0], r: 60, flat: 20, z: 9 },
      { kind: "sand", at: [2, -14, -9], size: [8, 7] },
    ] },
  // over a rocky knoll to a green in a hollow behind it
  { id: "alpine.knoll", from: B1, pars: [4], envs: ["alpine"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 820, 910], fw: 34 },
      { turn: [-200, 200], reach: [1, 560, 740], fw: 32 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "hill", on: [1, 350, 0], r: 30, flat: 8, z: 5 },
      { kind: "hill", at: [2, 0, 0], r: 40, flat: 18, z: -3 },
    ] },
  // a par 5 climbing in two steps to a plateau green
  { id: "alpine.climb", from: B1, pars: [5], envs: ["alpine"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 740, 800], fw: 38 },
      { turn: [-200, 200], reach: [0, 660, 740], fw: 36 },
      { turn: [-150, 150], reach: [1, 450, 570], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", at: [1, 10, 0], r: 60, flat: 30, z: 4 },
      { kind: "hill", at: [2, 0, 0], r: 50, flat: 25, z: 4 },
      { kind: "hill", at: [3, 0, 0], r: 50, flat: 24, z: 6 },
    ] },
  // falling all the way, the green across a mountain stream
  { id: "alpine.fall", from: B1, pars: [5], envs: ["alpine"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 730, 790], fw: 38 },
      { turn: [-200, 200], reach: [0, 650, 730], fw: 36 },
      { turn: [-150, 150], reach: [1, 460, 600], fw: [[0, 34], [700, 34], [720, 0], [820, 0], [840, 30], [1000, 30]] },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "hill", at: [0, 0, 0], r: 80, flat: 40, z: 8 },
      { kind: "hill", at: [1, 0, 0], r: 70, flat: 30, z: 4 },
      { kind: "water", on: [2, 770, 0], size: [8, 90], box: true, angle: 150 },
    ] },

  // ---------------------------------------------------------------- the fens (flat, wet, windy; the off ground is reeds)
  // across a mere to a green among the reeds
  { id: "fens.mere", from: B1, pars: [3], envs: ["fens"], hard: 2, mirror: true,
    legs: [{ reach: [1, 780, 940], fw: [[0, 0], [560, 0], [580, 26], [1000, 28]], rough: [[0, 24], [200, 0], [560, 0], [580, 36], [1000, 36]] }],
    green: { size: [26, 24], rough: 8 },
    features: [
      { kind: "water", on: [0, 380, 0], size: [84, 90] },
    ] },
  // along a dyke with a ditch tight on one side
  { id: "fens.dyke", from: B1, pars: [3], envs: ["fens"], hard: 1, mirror: true,
    legs: [{ reach: [1, 800, 960], fw: 24, rough: 36 }],
    green: { size: [26, 22] },
    features: [
      { kind: "water", on: [0, 500, 20], size: [140, 5], box: true },
      { kind: "sand", at: [1, -14, -9], size: [8, 7] },
    ] },
  // a burn that crosses on the diagonal: the further right, the longer the carry
  { id: "fens.diagonal", from: B1, pars: [4], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 980], fw: 38 },
      { turn: [-100, 100], reach: [1, 650, 850], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 680, 0], size: [6, 110], box: true, angle: 500 },
      { kind: "sand", at: [2, -14, 10], size: [8, 7] },
    ] },
  // flat and open, with a pond at exactly a drive's length
  { id: "fens.pond", from: B1, pars: [4], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 920, 1000], fw: 40 },
      { turn: [-150, 150], reach: [1, 620, 810], fw: 36 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", at: [1, 0, 0], size: [40, 36] },
      { kind: "sand", at: [2, -15, -10], size: [8, 7] },
    ] },
  // between two ditches with reeds beyond them, 26 m of fairway
  { id: "fens.ditches", from: B1, pars: [4], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 880, 980], fw: 26, rough: 34 },
      { turn: [-100, 100], reach: [1, 650, 850], fw: 26, rough: 34 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "water", on: [0, 500, 19], size: [230, 4], box: true },
      { kind: "water", on: [0, 500, -19], size: [230, 4], box: true },
      { kind: "water", on: [1, 480, 19], size: [150, 4], box: true },
      { kind: "water", on: [1, 480, -19], size: [150, 4], box: true },
    ] },
  // a green half ringed by a mere, the wind deciding the club
  { id: "fens.half", from: B1, pars: [4], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 980], fw: 34 },
      { turn: [-200, 200], reach: [1, 640, 840], fw: 32 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "water", at: [2, 16, 30], size: [50, 26] },
      { kind: "water", at: [2, 34, 0], size: [26, 56] },
      { kind: "water", at: [2, 16, -30], size: [50, 26] },
    ] },
  // a par 5 across two burns
  { id: "fens.burns", from: B1, pars: [5], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 780, 870], fw: 38 },
      { turn: [-200, 200], reach: [0, 710, 800], fw: 36 },
      { turn: [-150, 150], reach: [1, 480, 650], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 600, 0], size: [6, 110], box: true, angle: 150 },
      { kind: "water", on: [2, 450, 0], size: [6, 100], box: true, angle: -200 },
      { kind: "sand", at: [3, -16, 9], size: [8, 7] },
    ] },
  // a par 5 along a drain: every bail-out is reeds
  { id: "fens.drain", from: B1, pars: [5], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 780, 870], fw: 30, rough: 38 },
      { turn: [-100, 100], reach: [0, 710, 800], fw: 30, rough: 38 },
      { turn: [-100, 100], reach: [1, 480, 650], fw: 30, rough: 38 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 500, 24], size: [240, 6], box: true },
      { kind: "water", on: [1, 500, 24], size: [220, 6], box: true },
      { kind: "water", on: [2, 450, 24], size: [140, 6], box: true },
      { kind: "sand", at: [3, -15, -9], size: [8, 7] },
    ] },
  // ---------------------------------------------------------------- the fens is the water place: eight more, every one wet
  // a tee on a jetty, water on three sides, to a green on the far bank
  { id: "fens.jetty", from: B1, pars: [3], envs: ["fens"], hard: 2, mirror: true,
    legs: [{ reach: [1, 750, 950], fw: [[0, 0], [420, 0], [440, 26], [1000, 28]], rough: [[0, 0], [420, 0], [440, 38], [1000, 38]] }],
    green: { size: [26, 24], rough: 8 },
    features: [
      { kind: "water", on: [0, 300, 0], size: [60, 80] },
      { kind: "water", at: [0, -2, 22], size: [34, 24] },
      { kind: "water", at: [0, -2, -22], size: [34, 24] },
    ] },
  // an island green: the fairway stops short, and water lies all round the green
  { id: "fens.island", from: B1, pars: [3], envs: ["fens"], hard: 3, mirror: true,
    legs: [{ reach: [1, 760, 920], fw: [[0, 28], [720, 28], [740, 0], [1000, 0]], rough: [[0, 40], [720, 40], [740, 0], [1000, 0]] }],
    green: { size: [24, 22], rough: 6 },
    features: [
      { kind: "water", at: [1, -30, 0], size: [30, 74] },
      { kind: "water", at: [1, 30, 0], size: [30, 74] },
      { kind: "water", at: [1, 0, 31], size: [76, 22] },
      { kind: "water", at: [1, 0, -31], size: [76, 22] },
      { kind: "water", at: [1, -26, 26], size: [30, 30] },
      { kind: "water", at: [1, -26, -26], size: [30, 30] },
      { kind: "water", at: [1, 26, 26], size: [30, 30] },
      { kind: "water", at: [1, 26, -26], size: [30, 30] },
    ] },
  // a causeway: the fairway runs between two meres with a few metres of reeds either side
  { id: "fens.causeway", from: B1, pars: [4], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 28, rough: 36 },
      { turn: [-120, 120], reach: [1, 550, 750], fw: 30, rough: 40 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 480, 44], size: [200, 50], box: true },
      { kind: "water", on: [0, 480, -44], size: [200, 50], box: true },
      { kind: "sand", at: [2, -14, 9], size: [8, 7] },
    ] },
  // a mere to carry from the tee, and another beside the green
  { id: "fens.meres", from: B1, pars: [4], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: [[0, 0], [380, 0], [400, 36], [1000, 36]], rough: [[0, 24], [380, 24], [400, 48], [1000, 48]] },
      { turn: [-150, 150], reach: [1, 550, 750], fw: 32 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 230, 0], size: [70, 90] },
      { kind: "water", at: [2, 6, 28], size: [50, 26] },
    ] },
  // a winding drain that the hole crosses twice on the slant
  { id: "fens.winding", from: B1, pars: [4], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 36 },
      { turn: [-200, 200], reach: [1, 550, 750], fw: 32 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 450, 0], size: [6, 120], box: true, angle: 400 },
      { kind: "water", on: [1, 500, 0], size: [6, 110], box: true, angle: -400 },
      { kind: "water", on: [0, 450, 50], size: [60, 6], box: true },
    ] },
  // pools in the fairway itself where a drive lands, dry ground between them
  { id: "fens.pools", from: B1, pars: [4], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 42 },
      { turn: [-150, 150], reach: [1, 550, 750], fw: 36 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 780, 12], size: [24, 16] },
      { kind: "water", on: [0, 920, -12], size: [22, 16] },
      { kind: "water", on: [1, 400, 10], size: [20, 14] },
      { kind: "sand", at: [2, -14, -9], size: [8, 7] },
    ] },
  // the drain crosses three times, once for every shot
  { id: "fens.thrice", from: B1, pars: [5], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 38 },
      { turn: [-200, 200], reach: [0, 700, 780], fw: 36 },
      { turn: [-150, 150], reach: [1, 450, 560], fw: 34 },
    ],
    green: { size: [28, 24] },
    features: [
      { kind: "water", on: [0, 380, 0], size: [6, 110], box: true, angle: 120 },
      { kind: "water", on: [1, 550, 0], size: [6, 110], box: true, angle: -150 },
      { kind: "water", on: [2, 600, 0], size: [6, 100], box: true, angle: 200 },
    ] },
  // a lake down the whole of one side, the green on its shore
  { id: "fens.lakeside", from: B1, pars: [5], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 36, rough: 44 },
      { turn: [-100, 100], reach: [0, 700, 780], fw: 34, rough: 44 },
      { turn: [-100, 100], reach: [1, 450, 560], fw: 32, rough: 42 },
    ],
    green: { size: [28, 24], rough: 8 },
    features: [
      { kind: "water", on: [0, 500, 50], size: [240, 60], box: true },
      { kind: "water", on: [1, 500, 48], size: [200, 56], box: true },
      { kind: "water", on: [2, 500, 44], size: [120, 50], box: true },
      { kind: "water", at: [3, 26, 10], size: [30, 50] },
    ] },
  // along a dyke with a burn winding tight on one side, out into the reeds at both ends
  { id: "fens.burnside", from: WET, pars: [3], envs: ["fens"], hard: 1, mirror: true,
    legs: [{ reach: [1, 800, 960], fw: 24, rough: 36 }],
    green: { size: [26, 22] },
    features: [
      { kind: "burn", on: [0, 500, 21], size: [300, 5], wind: 2 },
      { kind: "sand", at: [1, -14, -9], size: [8, 7] },
    ] },
  // between two burns with reeds beyond them, 26 m of fairway
  { id: "fens.runnels", from: WET, pars: [4], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 880, 980], fw: 26, rough: 34 },
      { turn: [-100, 100], reach: [1, 650, 850], fw: 26, rough: 34 },
    ],
    green: { size: [26, 22] },
    features: [
      { kind: "burn", on: [0, 500, 20], size: [330, 4], wind: 2 },
      { kind: "burn", on: [0, 500, -20], size: [330, 4], wind: 2 },
      { kind: "burn", on: [1, 400, 20], size: [200, 4], wind: 2 },
      { kind: "burn", on: [1, 400, -20], size: [200, 4], wind: 2 },
    ] },
  // an island green: the fairway stops short, and one mere lies all round the green
  { id: "fens.isle", from: WET, pars: [3], envs: ["fens"], hard: 3, mirror: true,
    legs: [{ reach: [1, 760, 920], fw: [[0, 28], [720, 28], [740, 0], [1000, 0]], rough: [[0, 40], [720, 40], [740, 0], [1000, 0]] }],
    green: { size: [24, 22], rough: 6 },
    features: [
      { kind: "moat", at: [1, 0, 0], size: [96, 104], island: [40, 38], lobes: 110 },
    ] },
  // a causeway: the fairway runs between two meres with a few metres of reeds either side
  { id: "fens.causey", from: WET, pars: [4], envs: ["fens"], hard: 3, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 28, rough: 36 },
      { turn: [-120, 120], reach: [1, 550, 750], fw: 30, rough: 40 },
    ],
    green: { size: [26, 24] },
    features: [
      { kind: "water", on: [0, 480, 50], size: [230, 60], lobes: 90 },
      { kind: "water", on: [0, 480, -50], size: [230, 60], lobes: 90 },
      { kind: "sand", at: [2, -14, 9], size: [8, 7] },
    ] },
  // a lake down the whole of one side, the green on its shore
  { id: "fens.lakeshore", from: WET, pars: [5], envs: ["fens"], hard: 2, mirror: true,
    legs: [
      { reach: [0, 880, 960], fw: 36, rough: 44 },
      { turn: [-100, 100], reach: [0, 700, 780], fw: 34, rough: 44 },
      { turn: [-100, 100], reach: [1, 450, 560], fw: 32, rough: 42 },
    ],
    green: { size: [28, 24], rough: 8 },
    features: [
      { kind: "water", on: [0, 560, 62], size: [300, 84], lobes: 80 },
      { kind: "water", on: [1, 500, 58], size: [260, 78], lobes: 80 },
      { kind: "water", on: [2, 560, 50], size: [170, 64], lobes: 80 },
    ] },
];
