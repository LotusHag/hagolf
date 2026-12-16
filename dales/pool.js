// Dale's Daily: the pool of ready-made holes the nine is drawn from (library.js pool, engine.js drawPool), made and

// vetted by tests/daily_pool.mjs. Each hole is laid out from its entry alone: its place, par, pieces (src "pieces")

// or design (src a design's id), seed and hardness (level 0-4); fp is its fingerprint without the day (engine.js

// poolFp), which daily.test checks. Never edit a hole: retire it with `until` and add new ones with a later `from`

// (the first batch has none: it is live from rules.draw.from).

// Retired on 15 Dec 2026 (until: 20802, before any day they were drawn on): 116 holes. Those that engine 5 (from 20803)
// makes fail the vet (--revet 20803: a kinder cup, the chip help, the cliffs' stakes, the palms' bounce and jungle, the
// new ground), the fens' square moats, flat-banked meres and stopped ditches (fens.dyke, ditches, island, causeway and
// lakeside, replaced by the batch from 20804), and fens.5.thrice.00, whose water lay off level.
// Retired on 16 Dec 2026 (until: 20803): 20 holes engine 6 (from 20804) makes fail the vet (--revet 20804: the harder rough,
// the fringe, the cart paths and the luck at the cup); the 20 of the fens' batch from 20804 have their fingerprints under
// engine 6, which lays them out with a fringe.
export const POOL = [

  { id: "woods.3.000", place: "woods", par: 3, src: "pieces", seed: 2313623370, level: 0, pieces: ["tee.short.1","mid.water.carry.1","green.hollow.1"], fp: "0b90a740" },

  { id: "woods.3.001", place: "woods", par: 3, src: "pieces", seed: 3320105726, level: 1, pieces: ["tee.raised.short.1","mid.dip.1","green.raised.1"], fp: "02126a3a" },

  { id: "woods.3.002", place: "woods", par: 3, src: "pieces", seed: 2539513865, level: 1, pieces: ["tee.short.1","mid.dip.1","green.bunkers.1"], fp: "ea2b0568" },

  { id: "woods.3.003", place: "woods", par: 3, src: "pieces", seed: 3290888437, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.open.1"], fp: "a7c714c2" },

  { id: "woods.3.004", place: "woods", par: 3, src: "pieces", seed: 2701382603, level: 2, pieces: ["tee.raised.short.1","mid.river.cross.1","green.raised.1"], fp: "4ccd08a2" },

  { id: "woods.3.005", place: "woods", par: 3, src: "pieces", seed: 3923219313, level: 3, pieces: ["tee.short.1","mid.water.carry.1","green.water.1"], fp: "8bfaf453" },

  { id: "woods.3.006", place: "woods", par: 3, src: "pieces", seed: 3196475257, level: 4, pieces: ["tee.short.1","mid.water.carry.1","green.bunkers.1"], fp: "57a9ca1c" },

  { id: "woods.3.007", place: "woods", par: 3, src: "pieces", seed: 3149456271, level: 0, pieces: ["tee.raised.short.1","mid.river.cross.1","green.hollow.1"], fp: "8cd892b1" },

  { id: "woods.3.008", place: "woods", par: 3, src: "pieces", seed: 260110356, level: 1, pieces: ["tee.short.1","mid.river.cross.1","green.front.1"], fp: "0d2f99a9" },

  { id: "woods.3.009", place: "woods", par: 3, src: "pieces", seed: 3759430204, level: 1, pieces: ["tee.raised.short.1","mid.dip.1","green.hollow.1"], fp: "cf70d38e" },

  { id: "woods.3.010", place: "woods", par: 3, src: "pieces", seed: 305543300, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.front.1"], fp: "89922b18" },

  { id: "woods.3.011", place: "woods", par: 3, src: "pieces", seed: 2953651474, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.front.1"], fp: "c856e93a" },

  { id: "woods.3.012", place: "woods", par: 3, src: "pieces", seed: 2048735234, level: 3, pieces: ["tee.short.1","mid.river.cross.1","green.raised.1"], fp: "cd42a2ed" },

  { id: "woods.3.013", place: "woods", par: 3, src: "pieces", seed: 1258184587, level: 4, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], fp: "422f4036" },

  { id: "woods.3.014", place: "woods", par: 3, src: "pieces", seed: 262642967, level: 0, pieces: ["tee.short.1","mid.plain.short.1","green.hollow.1"], fp: "33c9b421" },

  { id: "woods.3.015", place: "woods", par: 3, src: "pieces", seed: 674328740, level: 1, pieces: ["tee.raised.short.1","mid.dip.1","green.open.1"], fp: "d9949daa" },

  { id: "woods.3.016", place: "woods", par: 3, src: "pieces", seed: 895448156, level: 1, pieces: ["tee.raised.short.1","mid.plain.short.1","green.open.1"], fp: "b03cf434" },

  { id: "woods.3.017", place: "woods", par: 3, src: "pieces", seed: 3838105270, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.raised.1"], fp: "7549e502" },

  { id: "woods.3.018", place: "woods", par: 3, src: "pieces", seed: 2566706172, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.raised.1"], fp: "1049d966" },

  { id: "woods.3.019", place: "woods", par: 3, src: "pieces", seed: 2402830402, level: 3, pieces: ["tee.short.1","mid.water.carry.1","green.bunkers.1"], fp: "8c0a45ee" },

  { id: "woods.4.000", place: "woods", par: 4, src: "pieces", seed: 4131875551, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.bunkers.right.1","green.open.1"], fp: "7feabe4b" },

  { id: "woods.4.001", place: "woods", par: 4, src: "pieces", seed: 2568367532, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.dogleg.right.1","green.raised.1"], fp: "8682c11f" },

  { id: "woods.4.002", place: "woods", par: 4, src: "pieces", seed: 3317481535, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.plain.long.1","green.bunkers.1"], fp: "c1946b4d" },

  { id: "woods.4.003", place: "woods", par: 4, src: "pieces", seed: 3489798073, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.dip.1","green.raised.1"], fp: "7c269dda" },

  { id: "woods.4.004", place: "woods", par: 4, src: "pieces", seed: 2380712767, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dip.1","green.front.1"], fp: "533b4184" },

  { id: "woods.4.006", place: "woods", par: 4, src: "pieces", seed: 1201629773, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.river.right.1","green.water.1"], fp: "fc880169" },

  { id: "woods.4.007", place: "woods", par: 4, src: "pieces", seed: 565632038, level: 0, pieces: ["tee.plain.1","mid.water.left.1","mid.plain.long.1","green.front.1"], fp: "07a54824" },

  { id: "woods.4.008", place: "woods", par: 4, src: "pieces", seed: 411084786, level: 1, pieces: ["tee.raised.1","mid.plain.long.1","mid.bunkers.left.1","green.bunkers.1"], fp: "3e2cdd17" },

  { id: "woods.4.009", place: "woods", par: 4, src: "pieces", seed: 1700600643, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.bunkers.right.1","green.bunkers.1"], fp: "4952502f" },

  { id: "woods.4.010", place: "woods", par: 4, src: "pieces", seed: 2205497460, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dip.1","green.front.1"], fp: "f61cc969" },

  { id: "woods.4.012", place: "woods", par: 4, src: "pieces", seed: 1235107198, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.dogleg.left.1","green.raised.1"], fp: "7c56c695" },

  { id: "woods.4.013", place: "woods", par: 4, src: "pieces", seed: 1624332379, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.river.left.1","green.water.1"], fp: "bfa33fc5" },

  { id: "woods.4.014", place: "woods", par: 4, src: "pieces", seed: 791160227, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.bunkers.left.1","green.open.1"], fp: "ef1c1bb9" },

  { id: "woods.4.015", place: "woods", par: 4, src: "pieces", seed: 603054817, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.river.cross.1","green.raised.1"], fp: "10021658" },

  { id: "woods.4.016", place: "woods", par: 4, src: "pieces", seed: 1204828138, level: 1, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.bunkers.left.1","green.bunkers.1"], fp: "aadfa51a" },

  { id: "woods.4.018", place: "woods", par: 4, src: "pieces", seed: 1386629508, level: 2, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.bunkers.right.1","green.raised.1"], fp: "07ba82cf" },

  { id: "woods.4.019", place: "woods", par: 4, src: "pieces", seed: 185650475, level: 3, pieces: ["tee.raised.1","mid.dogleg.right.1","mid.bunkers.left.1","green.front.1"], fp: "f9e02d87" },

  { id: "woods.4.020", place: "woods", par: 4, src: "pieces", seed: 353932242, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.dogleg.left.1","green.water.1"], fp: "6b55a735" },

  { id: "woods.4.021", place: "woods", par: 4, src: "pieces", seed: 330008783, level: 0, pieces: ["tee.raised.1","mid.dogleg.right.1","mid.bunkers.right.1","green.hollow.1"], fp: "b44e2db2" },

  { id: "woods.4.022", place: "woods", par: 4, src: "pieces", seed: 3337961392, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.water.left.1","green.front.1"], fp: "1e565eda" },

  { id: "woods.4.024", place: "woods", par: 4, src: "pieces", seed: 2064517669, level: 2, pieces: ["tee.raised.1","mid.water.left.1","mid.river.cross.1","green.front.1"], until: 20802, fp: "828ed020" },

  { id: "woods.4.025", place: "woods", par: 4, src: "pieces", seed: 1735839209, level: 2, pieces: ["tee.raised.1","mid.water.carry.1","mid.bunkers.right.1","green.raised.1"], fp: "e55a3bf6" },

  { id: "woods.4.026", place: "woods", par: 4, src: "pieces", seed: 1034347845, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.river.cross.1","green.front.1"], fp: "6cc88b31" },

  { id: "woods.4.027", place: "woods", par: 4, src: "pieces", seed: 244567368, level: 4, pieces: ["tee.plain.1","mid.river.cross.1","mid.dogleg.right.1","green.raised.1"], fp: "9dc9ca9e" },

  { id: "woods.4.028", place: "woods", par: 4, src: "pieces", seed: 888539636, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.dip.1","green.water.1"], fp: "7c2ba888" },

  { id: "woods.4.029", place: "woods", par: 4, src: "corner.1", seed: 821087051, level: 1, until: 20802, fp: "ffd48b9d" },

  { id: "woods.4.030", place: "woods", par: 4, src: "pieces", seed: 2842520172, level: 1, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.bunkers.right.1","green.bunkers.1"], fp: "85d2267b" },

  { id: "woods.4.031", place: "woods", par: 4, src: "pieces", seed: 2344042812, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dip.1","green.raised.1"], fp: "c711547f" },

  { id: "woods.4.032", place: "woods", par: 4, src: "pieces", seed: 516611848, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dip.1","green.bunkers.1"], fp: "16272596" },

  { id: "woods.4.033", place: "woods", par: 4, src: "pieces", seed: 625425619, level: 3, pieces: ["tee.plain.1","mid.water.left.1","mid.dip.1","green.front.1"], fp: "0d01430a" },

  { id: "woods.4.034", place: "woods", par: 4, src: "pieces", seed: 3487139523, level: 4, pieces: ["tee.raised.1","mid.dogleg.left.1","mid.dogleg.right.1","green.front.1"], fp: "d3b03229" },

  { id: "woods.4.036", place: "woods", par: 4, src: "pieces", seed: 2050403221, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.river.cross.1","green.bunkers.1"], fp: "f0061a93" },

  { id: "woods.4.037", place: "woods", par: 4, src: "pieces", seed: 1226949160, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.right.1","green.water.1"], fp: "d29a6d09" },

  { id: "woods.4.038", place: "woods", par: 4, src: "pieces", seed: 2803349936, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.water.left.1","green.front.1"], fp: "3a9ae61f" },

  { id: "woods.4.039", place: "woods", par: 4, src: "pieces", seed: 483629196, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.crest.1","green.raised.1"], fp: "fdf83745" },

  { id: "woods.4.040", place: "woods", par: 4, src: "pieces", seed: 4206495045, level: 3, pieces: ["tee.raised.1","mid.water.carry.1","mid.river.right.1","green.water.1"], fp: "285f3a7c" },

  { id: "woods.4.041", place: "woods", par: 4, src: "corner.1", seed: 77197397, level: 4, until: 20802, fp: "10db2494" },

  { id: "woods.4.042", place: "woods", par: 4, src: "pieces", seed: 3301234124, level: 0, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.crest.1","green.hollow.1"], fp: "2d0d3e06" },

  { id: "woods.4.043", place: "woods", par: 4, src: "pieces", seed: 1955224038, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","green.water.1"], fp: "76c32938" },

  { id: "woods.4.044", place: "woods", par: 4, src: "pieces", seed: 1692436037, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.dip.1","green.bunkers.1"], fp: "693a07b8" },

  { id: "woods.4.045", place: "woods", par: 4, src: "pieces", seed: 2567788379, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.water.carry.1","green.raised.1"], fp: "1405a065" },

  { id: "woods.4.046", place: "woods", par: 4, src: "pieces", seed: 2120816023, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dip.1","green.bunkers.1"], fp: "ee915cac" },

  { id: "woods.4.047", place: "woods", par: 4, src: "corner.1", seed: 2585484350, level: 3, fp: "8334f116" },

  { id: "woods.4.048", place: "woods", par: 4, src: "pieces", seed: 3095389134, level: 4, pieces: ["tee.plain.1","mid.water.left.1","mid.river.cross.1","green.water.1"], fp: "afd0b6ef" },

  { id: "woods.4.049", place: "woods", par: 4, src: "pieces", seed: 627013167, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.plain.long.1","green.hollow.1"], fp: "b1cf17e3" },

  { id: "woods.4.050", place: "woods", par: 4, src: "pieces", seed: 419611240, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.right.1","green.bunkers.1"], fp: "1702996c" },

  { id: "woods.4.051", place: "woods", par: 4, src: "pieces", seed: 3039481585, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.water.left.1","green.front.1"], fp: "1ef1b235" },

  { id: "woods.4.052", place: "woods", par: 4, src: "pieces", seed: 2387552983, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","green.bunkers.1"], fp: "99e65b71" },

  { id: "woods.4.053", place: "woods", par: 4, src: "corner.1", seed: 2666812675, level: 2, until: 20802, fp: "bc161e14" },

  { id: "woods.4.054", place: "woods", par: 4, src: "pieces", seed: 2777446968, level: 3, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.water.left.1","green.water.1"], fp: "c055e33d" },

  { id: "woods.5.000", place: "woods", par: 5, src: "pieces", seed: 1268968364, level: 0, pieces: ["tee.plain.1","mid.river.left.1","mid.dogleg.right.1","mid.plain.long.1","green.raised.1"], fp: "8d2cc372" },

  { id: "woods.5.002", place: "woods", par: 5, src: "pieces", seed: 3614186068, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.river.right.1","mid.water.left.1","green.raised.1"], fp: "efa95acc" },

  { id: "woods.5.003", place: "woods", par: 5, src: "pieces", seed: 1271972705, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.dogleg.left.1","mid.bunkers.left.1","green.front.1"], fp: "8e2db8c1" },

  { id: "woods.5.004", place: "woods", par: 5, src: "pieces", seed: 3192908945, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.river.cross.1","mid.dip.1","green.bunkers.1"], fp: "dd632b8c" },

  { id: "woods.5.005", place: "woods", par: 5, src: "pieces", seed: 1491494853, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","mid.river.right.1","green.raised.1"], fp: "41064f11" },

  { id: "woods.5.006", place: "woods", par: 5, src: "pieces", seed: 1722109633, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.dogleg.right.1","mid.river.left.1","green.raised.1"], fp: "fdf919bf" },

  { id: "woods.5.007", place: "woods", par: 5, src: "pieces", seed: 51436519, level: 0, pieces: ["tee.raised.1","mid.river.left.1","mid.plain.long.1","mid.plain.long.1","green.raised.1"], fp: "01efd39a" },

  { id: "woods.5.008", place: "woods", par: 5, src: "pieces", seed: 1800346357, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dip.1","mid.plain.long.1","green.raised.1"], fp: "a93547cc" },

  { id: "woods.5.009", place: "woods", par: 5, src: "pieces", seed: 1315600320, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.right.1","mid.dip.1","green.front.1"], fp: "5c09148d" },

  { id: "woods.5.010", place: "woods", par: 5, src: "pieces", seed: 2549960582, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.river.left.1","mid.dogleg.right.1","green.front.1"], fp: "db01a6ee" },

  { id: "woods.5.011", place: "woods", par: 5, src: "pieces", seed: 3528163594, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.bunkers.right.1","mid.bunkers.right.1","green.raised.1"], fp: "2be73542" },

  { id: "woods.5.012", place: "woods", par: 5, src: "pieces", seed: 1611396757, level: 3, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.crest.1","mid.river.left.1","green.front.1"], fp: "d8eba152" },

  { id: "woods.5.013", place: "woods", par: 5, src: "pieces", seed: 3663850438, level: 4, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.river.left.1","mid.water.left.1","green.raised.1"], fp: "b86f69b1" },

  { id: "woods.5.014", place: "woods", par: 5, src: "pieces", seed: 2301267902, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.plain.long.1","mid.crest.1","green.water.1"], fp: "1f4697d6" },

  { id: "woods.5.015", place: "woods", par: 5, src: "pieces", seed: 1925329717, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.right.1","mid.river.left.1","green.hollow.1"], fp: "2e75dcc3" },

  { id: "woods.5.016", place: "woods", par: 5, src: "pieces", seed: 2170960654, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.river.right.1","mid.water.left.1","green.water.1"], fp: "4e38cfce" },

  { id: "woods.5.017", place: "woods", par: 5, src: "pieces", seed: 1116589646, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.water.left.1","mid.water.left.1","green.raised.1"], fp: "bf09dc79" },

  { id: "woods.5.019", place: "woods", par: 5, src: "pieces", seed: 540254057, level: 3, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.bunkers.right.1","mid.water.left.1","green.front.1"], fp: "b1e29aac" },

  { id: "woods.5.020", place: "woods", par: 5, src: "pieces", seed: 2327879122, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.river.right.1","mid.river.right.1","green.hollow.1"], fp: "97ec9842" },

  { id: "woods.5.021", place: "woods", par: 5, src: "pieces", seed: 2930935091, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.crest.1","mid.dogleg.right.1","green.hollow.1"], fp: "cf0d3b79" },

  { id: "cliffs.3.000", place: "cliffs", par: 3, src: "pieces", seed: 1402078459, level: 0, pieces: ["cliffs.tee.short.r","cliffs.mid.crest.r","cliffs.green.bunkers.r"], fp: "3508f712" },

  { id: "cliffs.3.001", place: "cliffs", par: 3, src: "pieces", seed: 578212216, level: 1, pieces: ["cliffs.tee.short.r","cliffs.mid.crest.r","cliffs.green.bunkers.r"], fp: "40d568ee" },

  { id: "cliffs.3.002", place: "cliffs", par: 3, src: "pieces", seed: 4035426184, level: 1, pieces: ["cliffs.tee.short.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], fp: "117e6e6f" },

  { id: "cliffs.3.003", place: "cliffs", par: 3, src: "pieces", seed: 2456402886, level: 2, pieces: ["cliffs.tee.short.r","cliffs.mid.coast.r","cliffs.green.edge.r"], fp: "3c097755" },

  { id: "cliffs.3.004", place: "cliffs", par: 3, src: "pieces", seed: 2601616763, level: 2, pieces: ["cliffs.tee.short.l","cliffs.mid.crest.l","cliffs.green.edge.l"], fp: "822f3209" },

  { id: "cliffs.3.005", place: "cliffs", par: 3, src: "pieces", seed: 3962630987, level: 3, pieces: ["cliffs.tee.short.r","cliffs.mid.inlet.r","cliffs.green.bunkers.r"], fp: "1ec42d56" },

  { id: "cliffs.3.006", place: "cliffs", par: 3, src: "pieces", seed: 396651058, level: 4, pieces: ["cliffs.tee.short.l","cliffs.mid.inlet.l","cliffs.green.bunkers.l"], until: 20802, fp: "dc1855d2" },

  { id: "cliffs.3.007", place: "cliffs", par: 3, src: "pieces", seed: 4074093071, level: 0, pieces: ["cliffs.tee.short.l","cliffs.mid.crest.l","cliffs.green.edge.l"], fp: "041d5ac3" },

  { id: "cliffs.3.008", place: "cliffs", par: 3, src: "pieces", seed: 3088863715, level: 1, pieces: ["cliffs.tee.short.l","cliffs.mid.inlet.l","cliffs.green.bunkers.l"], fp: "0058ddba" },

  { id: "cliffs.3.010", place: "cliffs", par: 3, src: "pieces", seed: 1209420596, level: 2, pieces: ["cliffs.tee.short.r","cliffs.mid.crest.r","cliffs.green.edge.r"], fp: "579077d6" },

  { id: "cliffs.3.011", place: "cliffs", par: 3, src: "pieces", seed: 1145781940, level: 2, pieces: ["cliffs.tee.short.r","cliffs.mid.coast.r","cliffs.green.edge.r"], fp: "390d505c" },

  { id: "cliffs.3.012", place: "cliffs", par: 3, src: "pieces", seed: 2063904553, level: 3, pieces: ["cliffs.tee.short.r","cliffs.mid.inlet.r","cliffs.green.point.r"], fp: "958e5770" },

  { id: "cliffs.3.013", place: "cliffs", par: 3, src: "pieces", seed: 3599129278, level: 4, pieces: ["cliffs.tee.short.l","cliffs.mid.inlet.l","cliffs.green.point.l"], fp: "7884858b" },

  { id: "cliffs.3.014", place: "cliffs", par: 3, src: "pieces", seed: 2428263086, level: 0, pieces: ["cliffs.tee.short.l","cliffs.mid.crest.l","cliffs.green.bunkers.l"], fp: "a8d03a82" },

  { id: "cliffs.3.017", place: "cliffs", par: 3, src: "pieces", seed: 3921099442, level: 2, pieces: ["cliffs.tee.short.r","cliffs.mid.inlet.r","cliffs.green.edge.r"], fp: "24849b6e" },

  { id: "cliffs.3.020", place: "cliffs", par: 3, src: "pieces", seed: 4002724994, level: 4, pieces: ["cliffs.tee.short.r","cliffs.mid.inlet.r","cliffs.green.edge.r"], fp: "5fde2d2c" },

  { id: "cliffs.3.022", place: "cliffs", par: 3, src: "pieces", seed: 1364715930, level: 1, pieces: ["cliffs.tee.short.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], fp: "54b070a7" },

  { id: "cliffs.3.023", place: "cliffs", par: 3, src: "pieces", seed: 2456927972, level: 1, pieces: ["cliffs.tee.short.r","cliffs.mid.coast.r","cliffs.green.bunkers.r"], fp: "1317805a" },

  { id: "cliffs.3.025", place: "cliffs", par: 3, src: "pieces", seed: 952873388, level: 2, pieces: ["cliffs.tee.short.l","cliffs.mid.coast.l","cliffs.green.edge.l"], fp: "70023385" },

  { id: "cliffs.3.026", place: "cliffs", par: 3, src: "pieces", seed: 1340186038, level: 3, pieces: ["cliffs.tee.short.r","cliffs.mid.inlet.r","cliffs.green.bunkers.r"], fp: "dee38c28" },

  { id: "cliffs.4.000", place: "cliffs", par: 4, src: "pieces", seed: 1191628659, level: 0, pieces: ["cliffs.tee.top.r","cliffs.mid.crest.r","cliffs.mid.bunkers.r","cliffs.green.edge.r"], fp: "ca34dea6" },

  { id: "cliffs.4.001", place: "cliffs", par: 4, src: "pieces", seed: 1109825866, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.crest.l","cliffs.green.edge.l"], fp: "50d90794" },

  { id: "cliffs.4.002", place: "cliffs", par: 4, src: "pieces", seed: 2544148634, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.coast.r","cliffs.green.bunkers.r"], fp: "e8d2936a" },

  { id: "cliffs.4.003", place: "cliffs", par: 4, src: "pieces", seed: 843215784, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.inlet.l","cliffs.mid.coast.l","cliffs.green.edge.l"], fp: "87c116a9" },

  { id: "cliffs.4.004", place: "cliffs", par: 4, src: "pieces", seed: 121688946, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.crest.l","cliffs.green.edge.l"], fp: "3ff097bd" },

  { id: "cliffs.4.006", place: "cliffs", par: 4, src: "pieces", seed: 2642601521, level: 4, pieces: ["cliffs.tee.top.r","cliffs.mid.crest.r","cliffs.mid.crest.r","cliffs.green.point.r"], until: 20802, fp: "ac990359" },

  { id: "cliffs.4.007", place: "cliffs", par: 4, src: "pieces", seed: 85795310, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.crest.l","cliffs.green.bunkers.l"], fp: "1802dd01" },

  { id: "cliffs.4.008", place: "cliffs", par: 4, src: "pieces", seed: 686030111, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], until: 20803, fp: "c25080e0" },

  { id: "cliffs.4.009", place: "cliffs", par: 4, src: "pieces", seed: 38503057, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.coast.r","cliffs.mid.crest.r","cliffs.green.bunkers.r"], fp: "ef5bc59c" },

  { id: "cliffs.4.010", place: "cliffs", par: 4, src: "pieces", seed: 2862173130, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.inlet.l","cliffs.mid.pinch.l","cliffs.green.edge.l"], fp: "51dd3850" },

  { id: "cliffs.4.011", place: "cliffs", par: 4, src: "corner.1", seed: 2429545462, level: 2, until: 20802, fp: "3acab525" },

  { id: "cliffs.4.012", place: "cliffs", par: 4, src: "pieces", seed: 2688574110, level: 3, pieces: ["cliffs.tee.top.r","cliffs.mid.inlet.r","cliffs.mid.pinch.r","cliffs.green.edge.r"], fp: "9c7e2167" },

  { id: "cliffs.4.013", place: "cliffs", par: 4, src: "pieces", seed: 52724880, level: 4, pieces: ["cliffs.tee.top.l","cliffs.mid.inlet.l","cliffs.mid.pinch.l","cliffs.green.edge.l"], fp: "94f3f707" },

  { id: "cliffs.4.014", place: "cliffs", par: 4, src: "pieces", seed: 2498898732, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.pinch.l","cliffs.green.point.l"], fp: "41594797" },

  { id: "cliffs.4.015", place: "cliffs", par: 4, src: "pieces", seed: 513962104, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.coast.l","cliffs.mid.coast.l","cliffs.green.point.l"], fp: "8f01a2a5" },

  { id: "cliffs.4.016", place: "cliffs", par: 4, src: "pieces", seed: 761157321, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.bunkers.r","cliffs.green.bunkers.r"], fp: "df9c42a2" },

  { id: "cliffs.4.017", place: "cliffs", par: 4, src: "corner.1", seed: 2275615622, level: 2, fp: "0a120efa" },

  { id: "cliffs.4.018", place: "cliffs", par: 4, src: "pieces", seed: 3643969241, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.pinch.l","cliffs.mid.crest.l","cliffs.green.edge.l"], fp: "ecb12804" },

  { id: "cliffs.4.019", place: "cliffs", par: 4, src: "pieces", seed: 2595222292, level: 3, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.pinch.l","cliffs.green.point.l"], fp: "c0b3e881" },

  { id: "cliffs.4.020", place: "cliffs", par: 4, src: "pieces", seed: 4182754839, level: 4, pieces: ["cliffs.tee.top.l","cliffs.mid.inlet.l","cliffs.mid.pinch.l","cliffs.green.point.l"], fp: "dd320989" },

  { id: "cliffs.4.021", place: "cliffs", par: 4, src: "pieces", seed: 711914250, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.bunkers.l","cliffs.green.edge.l"], fp: "c83ef79a" },

  { id: "cliffs.4.022", place: "cliffs", par: 4, src: "pieces", seed: 167601146, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.crest.l","cliffs.green.bunkers.l"], fp: "044cfba0" },

  { id: "cliffs.4.023", place: "cliffs", par: 4, src: "corner.1", seed: 3529983495, level: 1, until: 20802, fp: "4311e592" },

  { id: "cliffs.4.024", place: "cliffs", par: 4, src: "pieces", seed: 3549498708, level: 2, pieces: ["cliffs.tee.top.r","cliffs.mid.coast.r","cliffs.mid.inlet.r","cliffs.green.edge.r"], until: 20802, fp: "ba70d341" },

  { id: "cliffs.4.025", place: "cliffs", par: 4, src: "pieces", seed: 4174711291, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.crest.l","cliffs.green.point.l"], fp: "8a26be6e" },

  { id: "cliffs.4.026", place: "cliffs", par: 4, src: "pieces", seed: 1847217255, level: 3, pieces: ["cliffs.tee.top.l","cliffs.mid.inlet.l","cliffs.mid.bunkers.l","cliffs.green.edge.l"], fp: "0585fb5b" },

  { id: "cliffs.4.027", place: "cliffs", par: 4, src: "pieces", seed: 2749842283, level: 4, pieces: ["cliffs.tee.top.r","cliffs.mid.crest.r","cliffs.mid.crest.r","cliffs.green.point.r"], fp: "6c86fe60" },

  { id: "cliffs.4.028", place: "cliffs", par: 4, src: "pieces", seed: 1661835724, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.bunkers.l","cliffs.green.bunkers.l"], fp: "94c2572d" },

  { id: "cliffs.4.029", place: "cliffs", par: 4, src: "corner.1", seed: 4021530399, level: 1, until: 20802, fp: "f738f9ec" },

  { id: "cliffs.4.030", place: "cliffs", par: 4, src: "pieces", seed: 975526584, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.coast.r","cliffs.mid.crest.r","cliffs.green.edge.r"], fp: "3288b255" },

  { id: "cliffs.4.031", place: "cliffs", par: 4, src: "pieces", seed: 4145411670, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.pinch.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], fp: "b3fc90b3" },

  { id: "cliffs.4.032", place: "cliffs", par: 4, src: "pieces", seed: 933821975, level: 2, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.bunkers.r","cliffs.green.bunkers.r"], fp: "1662de26" },

  { id: "cliffs.4.033", place: "cliffs", par: 4, src: "pieces", seed: 3006843180, level: 3, pieces: ["cliffs.tee.top.l","cliffs.mid.pinch.l","cliffs.mid.coast.l","cliffs.green.edge.l"], fp: "5c818214" },

  { id: "cliffs.4.034", place: "cliffs", par: 4, src: "pieces", seed: 993279886, level: 4, pieces: ["cliffs.tee.top.l","cliffs.mid.coast.l","cliffs.mid.pinch.l","cliffs.green.edge.l"], fp: "abf8433f" },

  { id: "cliffs.4.035", place: "cliffs", par: 4, src: "corner.1", seed: 3262759491, level: 0, fp: "e9525408" },

  { id: "cliffs.4.036", place: "cliffs", par: 4, src: "pieces", seed: 2885488242, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.inlet.r","cliffs.mid.bunkers.r","cliffs.green.bunkers.r"], fp: "5a8dfadb" },

  { id: "cliffs.4.037", place: "cliffs", par: 4, src: "pieces", seed: 545906681, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.pinch.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], fp: "01398dcf" },

  { id: "cliffs.4.038", place: "cliffs", par: 4, src: "pieces", seed: 2873361120, level: 2, pieces: ["cliffs.tee.top.r","cliffs.mid.inlet.r","cliffs.mid.coast.r","cliffs.green.edge.r"], fp: "d99835c3" },

  { id: "cliffs.4.039", place: "cliffs", par: 4, src: "pieces", seed: 3054946883, level: 2, pieces: ["cliffs.tee.top.r","cliffs.mid.inlet.r","cliffs.mid.bunkers.r","cliffs.green.bunkers.r"], fp: "d6081c8f" },

  { id: "cliffs.4.040", place: "cliffs", par: 4, src: "pieces", seed: 3495205263, level: 3, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.inlet.r","cliffs.green.point.r"], fp: "6a3afec7" },

  { id: "cliffs.4.042", place: "cliffs", par: 4, src: "pieces", seed: 35774622, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.coast.l","cliffs.mid.coast.l","cliffs.green.point.l"], fp: "9120d565" },

  { id: "cliffs.4.043", place: "cliffs", par: 4, src: "pieces", seed: 822074696, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], fp: "343fae84" },

  { id: "cliffs.4.044", place: "cliffs", par: 4, src: "pieces", seed: 3728182673, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.coast.l","cliffs.mid.bunkers.l","cliffs.green.bunkers.l"], fp: "db07f586" },

  { id: "cliffs.4.045", place: "cliffs", par: 4, src: "pieces", seed: 1106308489, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.bunkers.l","cliffs.green.bunkers.l"], fp: "c6284981" },

  { id: "cliffs.4.046", place: "cliffs", par: 4, src: "pieces", seed: 472517727, level: 2, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.pinch.r","cliffs.green.bunkers.r"], fp: "0f7e2fcc" },

  { id: "cliffs.4.047", place: "cliffs", par: 4, src: "corner.1", seed: 896807056, level: 3, until: 20802, fp: "7e31fe12" },

  { id: "cliffs.4.048", place: "cliffs", par: 4, src: "pieces", seed: 2756452042, level: 4, pieces: ["cliffs.tee.top.r","cliffs.mid.inlet.r","cliffs.mid.inlet.r","cliffs.green.point.r"], fp: "40bcf8a9" },

  { id: "cliffs.4.049", place: "cliffs", par: 4, src: "pieces", seed: 2552965393, level: 0, pieces: ["cliffs.tee.top.r","cliffs.mid.inlet.r","cliffs.mid.crest.r","cliffs.green.point.r"], until: 20802, fp: "1f771aa7" },

  { id: "cliffs.4.050", place: "cliffs", par: 4, src: "pieces", seed: 3185019320, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.pinch.l","cliffs.green.bunkers.l"], fp: "ac7755f4" },

  { id: "cliffs.4.051", place: "cliffs", par: 4, src: "pieces", seed: 2270048702, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.coast.r","cliffs.green.edge.r"], fp: "70ac9343" },

  { id: "cliffs.5.002", place: "cliffs", par: 5, src: "pieces", seed: 1305363362, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.coast.l","cliffs.mid.coast.l","cliffs.mid.crest.l","cliffs.green.bunkers.l"], until: 20802, fp: "4a871fa3" },

  { id: "cliffs.5.004", place: "cliffs", par: 5, src: "pieces", seed: 179844698, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.bunkers.l","cliffs.mid.coast.l","cliffs.green.edge.l"], until: 20802, fp: "55d7f545" },

  { id: "cliffs.5.005", place: "cliffs", par: 5, src: "pieces", seed: 127506855, level: 3, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.pinch.r","cliffs.mid.crest.r","cliffs.green.edge.r"], until: 20802, fp: "27a6807d" },

  { id: "cliffs.5.006", place: "cliffs", par: 5, src: "pieces", seed: 3181223056, level: 4, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.pinch.r","cliffs.mid.pinch.r","cliffs.green.point.r"], fp: "3f3b1d37" },

  { id: "cliffs.5.007", place: "cliffs", par: 5, src: "pieces", seed: 2052936210, level: 0, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.crest.r","cliffs.mid.crest.r","cliffs.green.edge.r"], fp: "d473a0e1" },

  { id: "cliffs.5.008", place: "cliffs", par: 5, src: "pieces", seed: 555462661, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.coast.r","cliffs.mid.coast.r","cliffs.green.bunkers.r"], fp: "6d153305" },

  { id: "cliffs.5.009", place: "cliffs", par: 5, src: "pieces", seed: 438988603, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.crest.r","cliffs.mid.bunkers.r","cliffs.mid.bunkers.r","cliffs.green.bunkers.r"], fp: "59ae9e53" },

  { id: "cliffs.5.010", place: "cliffs", par: 5, src: "pieces", seed: 2374948164, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.coast.l","cliffs.mid.crest.l","cliffs.mid.crest.l","cliffs.green.bunkers.l"], until: 20802, fp: "3921d8bf" },

  { id: "cliffs.5.013", place: "cliffs", par: 5, src: "pieces", seed: 978808707, level: 4, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.coast.l","cliffs.mid.pinch.l","cliffs.green.edge.l"], until: 20802, fp: "2b0d564f" },

  { id: "cliffs.5.014", place: "cliffs", par: 5, src: "pieces", seed: 2316612831, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.bunkers.l","cliffs.mid.bunkers.l","cliffs.green.point.l"], until: 20802, fp: "773b1d61" },

  { id: "cliffs.5.018", place: "cliffs", par: 5, src: "pieces", seed: 1212408382, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.pinch.l","cliffs.mid.crest.l","cliffs.green.edge.l"], fp: "4a0fcbca" },

  { id: "cliffs.5.019", place: "cliffs", par: 5, src: "pieces", seed: 615991597, level: 3, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.crest.r","cliffs.mid.bunkers.r","cliffs.green.edge.r"], until: 20802, fp: "2548e361" },

  { id: "cliffs.5.020", place: "cliffs", par: 5, src: "pieces", seed: 1270788589, level: 4, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.pinch.r","cliffs.mid.pinch.r","cliffs.green.point.r"], until: 20802, fp: "ce9774eb" },

  { id: "cliffs.5.021", place: "cliffs", par: 5, src: "pieces", seed: 1129780572, level: 0, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.coast.l","cliffs.mid.pinch.l","cliffs.green.bunkers.l"], fp: "0e9e1b28" },

  { id: "cliffs.5.022", place: "cliffs", par: 5, src: "pieces", seed: 3270653290, level: 1, pieces: ["cliffs.tee.top.l","cliffs.mid.bunkers.l","cliffs.mid.pinch.l","cliffs.mid.coast.l","cliffs.green.bunkers.l"], until: 20802, fp: "ed26684e" },

  { id: "cliffs.5.024", place: "cliffs", par: 5, src: "pieces", seed: 145763728, level: 2, pieces: ["cliffs.tee.top.l","cliffs.mid.crest.l","cliffs.mid.coast.l","cliffs.mid.pinch.l","cliffs.green.edge.l"], until: 20802, fp: "f822f68e" },

  { id: "cliffs.5.026", place: "cliffs", par: 5, src: "pieces", seed: 1969154561, level: 3, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.crest.r","cliffs.mid.coast.r","cliffs.green.edge.r"], until: 20802, fp: "03aa3c9d" },

  { id: "cliffs.5.027", place: "cliffs", par: 5, src: "pieces", seed: 507690101, level: 4, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.pinch.r","cliffs.mid.pinch.r","cliffs.green.point.r"], until: 20802, fp: "ecc6bb0d" },

  { id: "cliffs.5.029", place: "cliffs", par: 5, src: "pieces", seed: 1282225556, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.pinch.r","cliffs.mid.coast.r","cliffs.mid.pinch.r","cliffs.green.bunkers.r"], fp: "8eecdf75" },

  { id: "cliffs.5.030", place: "cliffs", par: 5, src: "pieces", seed: 2932088660, level: 1, pieces: ["cliffs.tee.top.r","cliffs.mid.bunkers.r","cliffs.mid.pinch.r","cliffs.mid.bunkers.r","cliffs.green.bunkers.r"], fp: "e0deb1f6" },

  { id: "desert.3.000", place: "desert", par: 3, src: "pieces", seed: 2665684470, level: 0, pieces: ["desert.tee.1","desert.mid.short","desert.green.oasis"], fp: "dcc06f48" },

  { id: "desert.3.001", place: "desert", par: 3, src: "pieces", seed: 46739635, level: 1, pieces: ["desert.tee.short","desert.mid.short","desert.green.open"], fp: "a1cba143" },

  { id: "desert.3.002", place: "desert", par: 3, src: "pieces", seed: 4289594733, level: 1, pieces: ["desert.tee.1","desert.mid.short","desert.green.mesa"], fp: "57a7f9f5" },

  { id: "desert.3.003", place: "desert", par: 3, src: "pieces", seed: 3928295948, level: 2, pieces: ["desert.tee.short","desert.mid.wash","desert.green.bunkers"], fp: "cde979d0" },

  { id: "desert.3.004", place: "desert", par: 3, src: "pieces", seed: 3933528275, level: 2, pieces: ["desert.tee.short","desert.mid.wash","desert.green.mesa"], fp: "04e53821" },

  { id: "desert.3.005", place: "desert", par: 3, src: "pieces", seed: 1144087881, level: 3, pieces: ["desert.tee.short","desert.mid.wash","desert.green.mesa"], fp: "b5d8fc06" },

  { id: "desert.3.007", place: "desert", par: 3, src: "pieces", seed: 1209762271, level: 0, pieces: ["desert.tee.1","desert.mid.short","desert.green.bunkers"], fp: "216ad4ba" },

  { id: "desert.3.010", place: "desert", par: 3, src: "pieces", seed: 3744344474, level: 2, pieces: ["desert.tee.short","desert.mid.wash","desert.green.bunkers"], fp: "d3fe4951" },

  { id: "desert.3.013", place: "desert", par: 3, src: "pieces", seed: 602528249, level: 4, pieces: ["desert.tee.short","desert.mid.wash","desert.green.oasis"], fp: "00b7cc75" },

  { id: "desert.3.014", place: "desert", par: 3, src: "pieces", seed: 2982058246, level: 0, pieces: ["desert.tee.1","desert.mid.short","desert.green.mesa"], fp: "4b1361ec" },

  { id: "desert.3.015", place: "desert", par: 3, src: "pieces", seed: 1355175433, level: 1, pieces: ["desert.tee.1","desert.mid.short","desert.green.open"], fp: "84bfaedb" },

  { id: "desert.3.017", place: "desert", par: 3, src: "pieces", seed: 1417448217, level: 2, pieces: ["desert.tee.short","desert.mid.short","desert.green.bunkers"], fp: "c52acbf8" },

  { id: "desert.3.021", place: "desert", par: 3, src: "pieces", seed: 2647923869, level: 0, pieces: ["desert.tee.short","desert.mid.short","desert.green.open"], fp: "a6f553d2" },

  { id: "desert.3.022", place: "desert", par: 3, src: "pieces", seed: 418023813, level: 1, pieces: ["desert.tee.1","desert.mid.short","desert.green.open"], fp: "13c2333e" },

  { id: "desert.3.026", place: "desert", par: 3, src: "pieces", seed: 870873206, level: 3, pieces: ["desert.tee.short","desert.mid.wash","desert.green.oasis"], fp: "2615c906" },

  { id: "desert.3.028", place: "desert", par: 3, src: "pieces", seed: 2519307366, level: 0, pieces: ["desert.tee.short","desert.mid.short","desert.green.mesa"], fp: "726ac960" },

  { id: "desert.3.030", place: "desert", par: 3, src: "pieces", seed: 2538640928, level: 1, pieces: ["desert.tee.1","desert.mid.short","desert.green.bunkers"], fp: "49a53b55" },

  { id: "desert.3.034", place: "desert", par: 3, src: "pieces", seed: 1050769546, level: 4, pieces: ["desert.tee.short","desert.mid.wash","desert.green.open"], fp: "c2214827" },

  { id: "desert.3.044", place: "desert", par: 3, src: "pieces", seed: 3537854339, level: 1, pieces: ["desert.tee.short","desert.mid.short","desert.green.bunkers"], fp: "83631612" },

  { id: "desert.3.047", place: "desert", par: 3, src: "pieces", seed: 3278628317, level: 3, pieces: ["desert.tee.short","desert.mid.short","desert.green.mesa"], fp: "e8db48b3" },

  { id: "desert.4.000", place: "desert", par: 4, src: "pieces", seed: 2857751029, level: 0, pieces: ["desert.tee.mesa","desert.mid.dogleg.right","desert.mid.dunes","desert.green.open"], until: 20802, fp: "4aff59ed" },

  { id: "desert.4.001", place: "desert", par: 4, src: "pieces", seed: 3697666023, level: 1, pieces: ["desert.tee.mesa","desert.mid.dogleg.right","desert.mid.plain","desert.green.open"], fp: "011f5e8f" },

  { id: "desert.4.002", place: "desert", par: 4, src: "pieces", seed: 726328695, level: 1, pieces: ["desert.tee.1","desert.mid.plain","desert.mid.dogleg.left","desert.green.open"], fp: "f73828bf" },

  { id: "desert.4.003", place: "desert", par: 4, src: "pieces", seed: 1634070600, level: 2, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dunes","desert.green.mesa"], fp: "2496645f" },

  { id: "desert.4.004", place: "desert", par: 4, src: "pieces", seed: 1755381216, level: 2, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dogleg.left","desert.green.open"], fp: "b9f04f3c" },

  { id: "desert.4.005", place: "desert", par: 4, src: "corner.1", seed: 1501819584, level: 3, fp: "d4467d95" },

  { id: "desert.4.006", place: "desert", par: 4, src: "pieces", seed: 3643343506, level: 4, pieces: ["desert.tee.mesa","desert.mid.dogleg.right","desert.mid.wash","desert.green.oasis"], fp: "3422ef29" },

  { id: "desert.4.007", place: "desert", par: 4, src: "pieces", seed: 1366020373, level: 0, pieces: ["desert.tee.1","desert.mid.plain","desert.mid.plain","desert.green.mesa"], fp: "4607ce06" },

  { id: "desert.4.008", place: "desert", par: 4, src: "pieces", seed: 1795955862, level: 1, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dunes","desert.green.open"], fp: "2d054ece" },

  { id: "desert.4.009", place: "desert", par: 4, src: "pieces", seed: 2013529018, level: 1, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.green.mesa"], fp: "1e213a82" },

  { id: "desert.4.010", place: "desert", par: 4, src: "pieces", seed: 4250758352, level: 2, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.oasis","desert.green.oasis"], fp: "e778985f" },

  { id: "desert.4.012", place: "desert", par: 4, src: "pieces", seed: 238736043, level: 3, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.dogleg.right","desert.green.mesa"], fp: "fc4a5765" },

  { id: "desert.4.013", place: "desert", par: 4, src: "pieces", seed: 274649515, level: 4, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.dogleg.left","desert.green.oasis"], fp: "d9f86616" },

  { id: "desert.4.014", place: "desert", par: 4, src: "pieces", seed: 3499816272, level: 0, pieces: ["desert.tee.mesa","desert.mid.plain","desert.mid.oasis","desert.green.open"], fp: "2ece4ed2" },

  { id: "desert.4.015", place: "desert", par: 4, src: "pieces", seed: 2695858362, level: 1, pieces: ["desert.tee.mesa","desert.mid.oasis","desert.mid.oasis","desert.green.bunkers"], fp: "ff72fe8c" },

  { id: "desert.4.016", place: "desert", par: 4, src: "pieces", seed: 1748800290, level: 1, pieces: ["desert.tee.mesa","desert.mid.wash","desert.mid.oasis","desert.green.bunkers"], fp: "e8772a98" },

  { id: "desert.4.017", place: "desert", par: 4, src: "corner.1", seed: 1253633408, level: 2, fp: "bc139b89" },

  { id: "desert.4.018", place: "desert", par: 4, src: "pieces", seed: 239572151, level: 2, pieces: ["desert.tee.mesa","desert.mid.dogleg.left","desert.mid.dogleg.right","desert.green.bunkers"], fp: "1c5f6d35" },

  { id: "desert.4.019", place: "desert", par: 4, src: "pieces", seed: 2986695585, level: 3, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.dunes","desert.green.mesa"], fp: "8e1c1995" },

  { id: "desert.4.020", place: "desert", par: 4, src: "pieces", seed: 2375810063, level: 4, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.dogleg.left","desert.green.oasis"], fp: "6b28e18c" },

  { id: "desert.4.021", place: "desert", par: 4, src: "pieces", seed: 2752912474, level: 0, pieces: ["desert.tee.mesa","desert.mid.dogleg.left","desert.mid.dogleg.right","desert.green.bunkers"], fp: "f72e45d9" },

  { id: "desert.4.022", place: "desert", par: 4, src: "pieces", seed: 592948948, level: 1, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.dogleg.right","desert.green.mesa"], fp: "db4f1216" },

  { id: "desert.4.023", place: "desert", par: 4, src: "corner.1", seed: 3987935854, level: 1, fp: "2901782f" },

  { id: "desert.4.024", place: "desert", par: 4, src: "pieces", seed: 2064582737, level: 2, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dogleg.right","desert.green.oasis"], fp: "6d23dec6" },

  { id: "desert.4.025", place: "desert", par: 4, src: "pieces", seed: 2731882532, level: 2, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.dunes","desert.green.bunkers"], fp: "1332c6b2" },

  { id: "desert.4.026", place: "desert", par: 4, src: "pieces", seed: 2606127071, level: 3, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.dogleg.right","desert.green.mesa"], fp: "74f4fbe1" },

  { id: "desert.4.027", place: "desert", par: 4, src: "pieces", seed: 39292087, level: 4, pieces: ["desert.tee.mesa","desert.mid.dunes","desert.mid.plain","desert.green.open"], fp: "9b13f509" },

  { id: "desert.4.028", place: "desert", par: 4, src: "pieces", seed: 2041090989, level: 0, pieces: ["desert.tee.mesa","desert.mid.plain","desert.mid.plain","desert.green.open"], fp: "b456a680" },

  { id: "desert.4.029", place: "desert", par: 4, src: "corner.1", seed: 1829504077, level: 1, fp: "390fbe01" },

  { id: "desert.4.030", place: "desert", par: 4, src: "pieces", seed: 2865860406, level: 1, pieces: ["desert.tee.mesa","desert.mid.dogleg.left","desert.mid.plain","desert.green.mesa"], fp: "c5252bbd" },

  { id: "desert.4.031", place: "desert", par: 4, src: "pieces", seed: 847565718, level: 2, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.green.bunkers"], fp: "b1b258a4" },

  { id: "desert.4.033", place: "desert", par: 4, src: "pieces", seed: 3530223628, level: 3, pieces: ["desert.tee.mesa","desert.mid.wash","desert.mid.plain","desert.green.mesa"], fp: "4239b8d7" },

  { id: "desert.4.034", place: "desert", par: 4, src: "pieces", seed: 3506210390, level: 4, pieces: ["desert.tee.mesa","desert.mid.oasis","desert.mid.oasis","desert.green.bunkers"], fp: "de178f69" },

  { id: "desert.4.035", place: "desert", par: 4, src: "corner.1", seed: 1594743382, level: 0, fp: "92bf07eb" },

  { id: "desert.4.036", place: "desert", par: 4, src: "pieces", seed: 1374549437, level: 1, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.plain","desert.green.bunkers"], fp: "dcd353bc" },

  { id: "desert.4.037", place: "desert", par: 4, src: "pieces", seed: 2865184312, level: 1, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.dogleg.right","desert.green.oasis"], fp: "49e47381" },

  { id: "desert.4.038", place: "desert", par: 4, src: "pieces", seed: 3223189774, level: 2, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.wash","desert.green.mesa"], fp: "3de37819" },

  { id: "desert.4.039", place: "desert", par: 4, src: "pieces", seed: 800951764, level: 2, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.dogleg.right","desert.green.bunkers"], fp: "7eef3ea9" },

  { id: "desert.4.040", place: "desert", par: 4, src: "pieces", seed: 3395769584, level: 3, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.green.mesa"], fp: "c4524d8e" },

  { id: "desert.4.041", place: "desert", par: 4, src: "corner.1", seed: 3504642884, level: 4, fp: "f4ec429d" },

  { id: "desert.4.042", place: "desert", par: 4, src: "pieces", seed: 2865357403, level: 0, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.dunes","desert.green.bunkers"], fp: "fcc91553" },

  { id: "desert.4.043", place: "desert", par: 4, src: "pieces", seed: 1124439787, level: 1, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.dogleg.right","desert.green.open"], fp: "37121977" },

  { id: "desert.4.044", place: "desert", par: 4, src: "pieces", seed: 1617196380, level: 1, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.dogleg.left","desert.green.bunkers"], fp: "52bf1845" },

  { id: "desert.4.045", place: "desert", par: 4, src: "pieces", seed: 837984107, level: 2, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.plain","desert.green.mesa"], fp: "cae97aa9" },

  { id: "desert.4.046", place: "desert", par: 4, src: "pieces", seed: 2070944045, level: 2, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.dunes","desert.green.bunkers"], fp: "4647d36c" },

  { id: "desert.4.047", place: "desert", par: 4, src: "corner.1", seed: 2212016268, level: 3, fp: "bd3f2846" },

  { id: "desert.4.048", place: "desert", par: 4, src: "pieces", seed: 1251385748, level: 4, pieces: ["desert.tee.mesa","desert.mid.oasis","desert.mid.dogleg.left","desert.green.oasis"], fp: "de845a94" },

  { id: "desert.4.049", place: "desert", par: 4, src: "pieces", seed: 3617661100, level: 0, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.plain","desert.green.bunkers"], fp: "e1d7a87f" },

  { id: "desert.4.050", place: "desert", par: 4, src: "pieces", seed: 3199056462, level: 1, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.wash","desert.green.mesa"], fp: "13124619" },

  { id: "desert.4.052", place: "desert", par: 4, src: "pieces", seed: 1445014222, level: 2, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.wash","desert.green.open"], fp: "a45c9026" },

  { id: "desert.5.000", place: "desert", par: 5, src: "pieces", seed: 429815783, level: 0, pieces: ["desert.tee.mesa","desert.mid.dunes","desert.mid.plain","desert.mid.dogleg.left","desert.green.open"], until: 20802, fp: "5baf43ec" },

  { id: "desert.5.005", place: "desert", par: 5, src: "pieces", seed: 1469260632, level: 3, pieces: ["desert.tee.mesa","desert.mid.dogleg.left","desert.mid.oasis","desert.mid.wash","desert.green.mesa"], until: 20802, fp: "b7e12441" },

  { id: "desert.5.006", place: "desert", par: 5, src: "pieces", seed: 2106884492, level: 4, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.green.mesa"], fp: "618c35df" },

  { id: "desert.5.009", place: "desert", par: 5, src: "pieces", seed: 4287290676, level: 1, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.dunes","desert.mid.dogleg.right","desert.green.bunkers"], fp: "0daf09d1" },

  { id: "desert.5.010", place: "desert", par: 5, src: "pieces", seed: 3779979177, level: 2, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.mid.oasis","desert.green.bunkers"], fp: "c3f77dcf" },

  { id: "desert.5.014", place: "desert", par: 5, src: "pieces", seed: 3027852082, level: 0, pieces: ["desert.tee.mesa","desert.mid.dogleg.right","desert.mid.plain","desert.mid.plain","desert.green.open"], fp: "2e6d2ac4" },

  { id: "desert.5.018", place: "desert", par: 5, src: "pieces", seed: 388997375, level: 2, pieces: ["desert.tee.1","desert.mid.wash","desert.mid.dunes","desert.mid.dogleg.left","desert.green.bunkers"], fp: "cee3a274" },

  { id: "desert.5.020", place: "desert", par: 5, src: "pieces", seed: 1796441347, level: 4, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.dogleg.left","desert.mid.oasis","desert.green.oasis"], fp: "a1effed7" },

  { id: "desert.5.021", place: "desert", par: 5, src: "pieces", seed: 2654320648, level: 0, pieces: ["desert.tee.1","desert.mid.dogleg.left","desert.mid.plain","desert.mid.dogleg.right","desert.green.open"], fp: "35224eac" },

  { id: "desert.5.025", place: "desert", par: 5, src: "pieces", seed: 1340432667, level: 2, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dunes","desert.mid.plain","desert.green.oasis"], until: 20803, fp: "5f2db1f9" },

  { id: "desert.5.028", place: "desert", par: 5, src: "pieces", seed: 121765217, level: 0, pieces: ["desert.tee.mesa","desert.mid.dogleg.left","desert.mid.plain","desert.mid.plain","desert.green.open"], until: 20802, fp: "60a9faa4" },

  { id: "desert.5.029", place: "desert", par: 5, src: "pieces", seed: 2570800016, level: 1, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.oasis","desert.mid.plain","desert.green.bunkers"], until: 20802, fp: "47b29782" },

  { id: "desert.5.030", place: "desert", par: 5, src: "pieces", seed: 2163352348, level: 1, pieces: ["desert.tee.1","desert.mid.plain","desert.mid.dogleg.right","desert.mid.wash","desert.green.open"], fp: "e8e26372" },

  { id: "desert.5.034", place: "desert", par: 5, src: "pieces", seed: 4228351722, level: 4, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.oasis","desert.mid.oasis","desert.green.oasis"], fp: "177e3f60" },

  { id: "desert.5.038", place: "desert", par: 5, src: "pieces", seed: 3866811780, level: 2, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.mid.wash","desert.green.bunkers"], fp: "71e3cf8c" },

  { id: "desert.5.040", place: "desert", par: 5, src: "pieces", seed: 659337641, level: 3, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.oasis","desert.mid.dogleg.left","desert.green.mesa"], fp: "f5c79f90" },

  { id: "desert.5.043", place: "desert", par: 5, src: "pieces", seed: 3110773217, level: 1, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.plain","desert.mid.oasis","desert.green.open"], fp: "1e9619eb" },

  { id: "desert.5.044", place: "desert", par: 5, src: "pieces", seed: 1833167886, level: 1, pieces: ["desert.tee.1","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.mid.dogleg.left","desert.green.bunkers"], fp: "84ce02c5" },

  { id: "desert.5.047", place: "desert", par: 5, src: "pieces", seed: 2982333963, level: 3, pieces: ["desert.tee.1","desert.mid.oasis","desert.mid.dogleg.right","desert.mid.dogleg.left","desert.green.bunkers"], until: 20802, fp: "833a445d" },

  { id: "desert.5.055", place: "desert", par: 5, src: "pieces", seed: 1302112929, level: 4, pieces: ["desert.tee.1","desert.mid.dunes","desert.mid.dogleg.right","desert.mid.plain","desert.green.mesa"], fp: "4f471a5a" },

  { id: "links.3.000", place: "links", par: 3, src: "pieces", seed: 2178554603, level: 0, pieces: ["tee.raised.short.1","mid.plain.short.1","green.open.1"], fp: "c70ce0dd" },

  { id: "links.3.001", place: "links", par: 3, src: "pieces", seed: 2564510867, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","green.bunkers.1"], fp: "c10e859e" },

  { id: "links.3.002", place: "links", par: 3, src: "pieces", seed: 164969700, level: 1, pieces: ["tee.short.1","desert.mid.wash","green.open.1"], fp: "22d7f2e3" },

  { id: "links.3.003", place: "links", par: 3, src: "pieces", seed: 1762831565, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.bunkers.1"], fp: "301d8ca7" },

  { id: "links.3.004", place: "links", par: 3, src: "pieces", seed: 2803269840, level: 2, pieces: ["tee.short.1","desert.mid.wash","green.bunkers.1"], fp: "cf0ec676" },

  { id: "links.3.005", place: "links", par: 3, src: "pieces", seed: 2599166256, level: 3, pieces: ["tee.short.1","desert.mid.wash","green.raised.1"], fp: "3c2b31c9" },

  { id: "links.3.007", place: "links", par: 3, src: "pieces", seed: 1409226559, level: 0, pieces: ["tee.raised.short.1","desert.mid.wash","green.hollow.1"], fp: "32cc8e2a" },

  { id: "links.3.008", place: "links", par: 3, src: "pieces", seed: 3683955622, level: 1, pieces: ["tee.raised.short.1","desert.mid.wash","green.raised.1"], fp: "9710a366" },

  { id: "links.3.009", place: "links", par: 3, src: "pieces", seed: 2995409938, level: 1, pieces: ["tee.short.1","mid.river.cross.1","green.water.1"], fp: "69efed3a" },

  { id: "links.3.010", place: "links", par: 3, src: "pieces", seed: 1973486154, level: 2, pieces: ["tee.short.1","mid.dip.1","green.front.1"], until: 20802, fp: "bff568f5" },

  { id: "links.3.011", place: "links", par: 3, src: "pieces", seed: 2718727893, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.front.1"], fp: "e64da83c" },

  { id: "links.3.012", place: "links", par: 3, src: "pieces", seed: 3826485683, level: 3, pieces: ["tee.raised.short.1","mid.river.cross.1","green.open.1"], fp: "1bc4660f" },

  { id: "links.3.013", place: "links", par: 3, src: "pieces", seed: 2601618522, level: 4, pieces: ["tee.raised.short.1","desert.mid.wash","green.raised.1"], fp: "93e40bcc" },

  { id: "links.3.014", place: "links", par: 3, src: "pieces", seed: 73870762, level: 0, pieces: ["tee.raised.short.1","mid.dip.1","green.hollow.1"], fp: "01a37905" },

  { id: "links.3.015", place: "links", par: 3, src: "pieces", seed: 1019705086, level: 1, pieces: ["tee.raised.short.1","desert.mid.wash","green.bunkers.1"], fp: "e8f307c6" },

  { id: "links.3.016", place: "links", par: 3, src: "pieces", seed: 186876398, level: 1, pieces: ["tee.short.1","desert.mid.wash","green.hollow.1"], fp: "6bc639ff" },

  { id: "links.3.017", place: "links", par: 3, src: "pieces", seed: 653427672, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.water.1"], fp: "311e6fb6" },

  { id: "links.3.018", place: "links", par: 3, src: "pieces", seed: 525713479, level: 2, pieces: ["tee.short.1","desert.mid.wash","green.raised.1"], fp: "13193661" },

  { id: "links.3.019", place: "links", par: 3, src: "pieces", seed: 293195084, level: 3, pieces: ["tee.raised.short.1","mid.water.carry.1","green.bunkers.1"], fp: "86359675" },

  { id: "links.3.020", place: "links", par: 3, src: "pieces", seed: 3910439127, level: 4, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], until: 20802, fp: "9bee5cb0" },

  { id: "links.4.000", place: "links", par: 4, src: "pieces", seed: 373801488, level: 0, pieces: ["tee.raised.1","mid.crest.1","mid.plain.long.1","green.open.1"], fp: "97dbc093" },

  { id: "links.4.001", place: "links", par: 4, src: "pieces", seed: 1421170329, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.left.1","green.front.1"], fp: "4be1a130" },

  { id: "links.4.002", place: "links", par: 4, src: "pieces", seed: 935403923, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.water.left.1","green.open.1"], fp: "bc002889" },

  { id: "links.4.003", place: "links", par: 4, src: "pieces", seed: 2922504406, level: 2, pieces: ["tee.raised.1","mid.water.left.1","mid.river.cross.1","green.front.1"], fp: "f29b321e" },

  { id: "links.4.004", place: "links", par: 4, src: "pieces", seed: 3393783581, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.water.carry.1","green.raised.1"], fp: "c6bb4255" },

  { id: "links.4.005", place: "links", par: 4, src: "pieces", seed: 370036355, level: 3, pieces: ["tee.plain.1","desert.mid.dunes","mid.water.left.1","green.raised.1"], until: 20802, fp: "3d163ceb" },

  { id: "links.4.006", place: "links", par: 4, src: "pieces", seed: 4275269613, level: 4, pieces: ["tee.plain.1","mid.water.carry.1","mid.bunkers.left.1","green.water.1"], fp: "18278c74" },

  { id: "links.4.007", place: "links", par: 4, src: "pieces", seed: 1186627289, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.bunkers.left.1","green.open.1"], fp: "a7aa8ce7" },

  { id: "links.4.008", place: "links", par: 4, src: "pieces", seed: 2095533990, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.river.cross.1","green.water.1"], until: 20802, fp: "5a9c277c" },

  { id: "links.4.009", place: "links", par: 4, src: "pieces", seed: 8447347, level: 1, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.bunkers.right.1","green.bunkers.1"], fp: "80c8fa55" },

  { id: "links.4.010", place: "links", par: 4, src: "pieces", seed: 574356243, level: 2, pieces: ["tee.plain.1","desert.mid.wash","desert.mid.wash","green.raised.1"], fp: "c93ded2c" },

  { id: "links.4.011", place: "links", par: 4, src: "pieces", seed: 3184763544, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.crest.1","green.raised.1"], fp: "fd9f200b" },

  { id: "links.4.012", place: "links", par: 4, src: "pieces", seed: 2412346961, level: 3, pieces: ["tee.raised.1","desert.mid.dunes","desert.mid.dunes","green.front.1"], until: 20802, fp: "e4229ff9" },

  { id: "links.4.013", place: "links", par: 4, src: "pieces", seed: 480823294, level: 4, pieces: ["tee.raised.1","mid.river.left.1","desert.mid.dunes","green.water.1"], until: 20802, fp: "b1aaa2d8" },

  { id: "links.4.014", place: "links", par: 4, src: "pieces", seed: 673571574, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.hollow.1"], fp: "fcf117fe" },

  { id: "links.4.015", place: "links", par: 4, src: "pieces", seed: 3183804713, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.bunkers.right.1","green.bunkers.1"], fp: "045119ec" },

  { id: "links.4.016", place: "links", par: 4, src: "pieces", seed: 4223753447, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.dip.1","green.hollow.1"], fp: "488a0143" },

  { id: "links.4.017", place: "links", par: 4, src: "pieces", seed: 2068970979, level: 2, pieces: ["tee.raised.1","mid.river.cross.1","mid.river.cross.1","green.raised.1"], fp: "2002c636" },

  { id: "links.4.018", place: "links", par: 4, src: "pieces", seed: 4044583492, level: 2, pieces: ["tee.plain.1","mid.crest.1","desert.mid.dunes","green.bunkers.1"], fp: "9530eae5" },

  { id: "links.4.019", place: "links", par: 4, src: "pieces", seed: 2627833040, level: 3, pieces: ["tee.plain.1","mid.water.left.1","desert.mid.dunes","green.front.1"], fp: "78db3173" },

  { id: "links.4.020", place: "links", par: 4, src: "pieces", seed: 2151441727, level: 4, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.river.left.1","green.water.1"], fp: "aef3ea54" },

  { id: "links.4.022", place: "links", par: 4, src: "pieces", seed: 1192599949, level: 1, pieces: ["tee.plain.1","desert.mid.dunes","mid.water.left.1","green.raised.1"], fp: "0d74c163" },

  { id: "links.4.023", place: "links", par: 4, src: "pieces", seed: 271022137, level: 1, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.bunkers.1"], fp: "e5d21819" },

  { id: "links.4.024", place: "links", par: 4, src: "pieces", seed: 1206041055, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.left.1","green.raised.1"], fp: "e00cd588" },

  { id: "links.4.025", place: "links", par: 4, src: "pieces", seed: 455563919, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.water.left.1","green.bunkers.1"], fp: "bb5757e0" },

  { id: "links.4.026", place: "links", par: 4, src: "pieces", seed: 2347597908, level: 3, pieces: ["tee.raised.1","mid.river.cross.1","mid.crest.1","green.raised.1"], fp: "301aeb86" },

  { id: "links.4.027", place: "links", par: 4, src: "pieces", seed: 2271902652, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.water.carry.1","green.water.1"], until: 20802, fp: "db79fd83" },

  { id: "links.4.028", place: "links", par: 4, src: "pieces", seed: 860182179, level: 0, pieces: ["tee.plain.1","mid.dip.1","mid.river.cross.1","green.bunkers.1"], fp: "0674b408" },

  { id: "links.4.029", place: "links", par: 4, src: "pieces", seed: 2130229112, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.crest.1","green.bunkers.1"], fp: "8b550405" },

  { id: "links.4.030", place: "links", par: 4, src: "pieces", seed: 3347753085, level: 1, pieces: ["tee.raised.1","mid.water.left.1","mid.crest.1","green.bunkers.1"], fp: "bac5c61a" },

  { id: "links.4.031", place: "links", par: 4, src: "pieces", seed: 224105940, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.water.carry.1","green.front.1"], fp: "ea103618" },

  { id: "links.4.032", place: "links", par: 4, src: "pieces", seed: 3511301237, level: 2, pieces: ["tee.plain.1","mid.dip.1","desert.mid.dunes","green.open.1"], fp: "f9c61bb0" },

  { id: "links.4.033", place: "links", par: 4, src: "pieces", seed: 1441603422, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","green.water.1"], fp: "63e85351" },

  { id: "links.4.034", place: "links", par: 4, src: "pieces", seed: 3079046634, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.river.right.1","green.bunkers.1"], fp: "b3393c5e" },

  { id: "links.4.035", place: "links", par: 4, src: "pieces", seed: 1964141102, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.hollow.1"], fp: "f67217a5" },

  { id: "links.4.036", place: "links", par: 4, src: "pieces", seed: 3732994380, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.plain.long.1","green.hollow.1"], fp: "e8853f5f" },

  { id: "links.4.037", place: "links", par: 4, src: "pieces", seed: 410853212, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","green.open.1"], fp: "bd9ae6ee" },

  { id: "links.4.038", place: "links", par: 4, src: "pieces", seed: 1875956758, level: 2, pieces: ["tee.plain.1","mid.river.left.1","desert.mid.dunes","green.bunkers.1"], fp: "984990f4" },

  { id: "links.4.039", place: "links", par: 4, src: "pieces", seed: 1955790274, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.river.cross.1","green.bunkers.1"], fp: "b2e007dd" },

  { id: "links.4.040", place: "links", par: 4, src: "pieces", seed: 958719566, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.carry.1","green.raised.1"], fp: "6e75898c" },

  { id: "links.4.041", place: "links", par: 4, src: "pieces", seed: 1047215861, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.plain.long.1","green.open.1"], until: 20802, fp: "cb7548f8" },

  { id: "links.4.042", place: "links", par: 4, src: "pieces", seed: 3991770250, level: 0, pieces: ["tee.raised.1","mid.river.right.1","desert.mid.dunes","green.bunkers.1"], fp: "ebbd0860" },

  { id: "links.4.043", place: "links", par: 4, src: "pieces", seed: 626034874, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.plain.long.1","green.bunkers.1"], fp: "1e29564b" },

  { id: "links.4.044", place: "links", par: 4, src: "pieces", seed: 2049041382, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.plain.long.1","green.bunkers.1"], fp: "d1c8f7c7" },

  { id: "links.4.045", place: "links", par: 4, src: "pieces", seed: 2018660615, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.river.cross.1","green.raised.1"], until: 20802, fp: "1b07527b" },

  { id: "links.4.046", place: "links", par: 4, src: "pieces", seed: 1432948913, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.dip.1","green.front.1"], fp: "bc0935c4" },

  { id: "links.4.047", place: "links", par: 4, src: "pieces", seed: 3650461123, level: 3, pieces: ["tee.plain.1","desert.mid.dunes","mid.crest.1","green.front.1"], fp: "aa8dd299" },

  { id: "links.4.049", place: "links", par: 4, src: "pieces", seed: 4077845918, level: 0, pieces: ["tee.raised.1","desert.mid.dunes","mid.dip.1","green.front.1"], fp: "e68a4951" },

  { id: "links.4.050", place: "links", par: 4, src: "pieces", seed: 3308362998, level: 1, pieces: ["tee.plain.1","desert.mid.dunes","mid.dip.1","green.bunkers.1"], fp: "ae5208ca" },

  { id: "links.4.051", place: "links", par: 4, src: "pieces", seed: 3653343296, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","green.open.1"], fp: "578faf6b" },

  { id: "links.5.000", place: "links", par: 5, src: "pieces", seed: 3027907412, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.bunkers.right.1","mid.bunkers.right.1","green.open.1"], until: 20802, fp: "1c749e2b" },

  { id: "links.5.001", place: "links", par: 5, src: "pieces", seed: 1200184352, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.dip.1","mid.bunkers.right.1","green.raised.1"], until: 20803, fp: "9e56a42b" },

  { id: "links.5.003", place: "links", par: 5, src: "pieces", seed: 481837401, level: 2, pieces: ["tee.plain.1","desert.mid.dunes","mid.bunkers.right.1","desert.mid.wash","green.bunkers.1"], fp: "0bbe0b24" },

  { id: "links.5.006", place: "links", par: 5, src: "pieces", seed: 867619330, level: 4, pieces: ["tee.raised.1","mid.river.cross.1","mid.river.left.1","mid.river.right.1","green.hollow.1"], fp: "e241655e" },

  { id: "links.5.009", place: "links", par: 5, src: "pieces", seed: 1461773088, level: 1, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.bunkers.left.1","mid.crest.1","green.bunkers.1"], fp: "105cb1d1" },

  { id: "links.5.010", place: "links", par: 5, src: "pieces", seed: 2657536569, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.left.1","mid.dip.1","green.front.1"], fp: "e5c07ded" },

  { id: "links.5.011", place: "links", par: 5, src: "pieces", seed: 2781724487, level: 2, pieces: ["tee.raised.1","mid.bunkers.right.1","desert.mid.dunes","desert.mid.dunes","green.raised.1"], fp: "f34243b1" },

  { id: "links.5.012", place: "links", par: 5, src: "pieces", seed: 3694052307, level: 3, pieces: ["tee.plain.1","mid.dip.1","mid.water.left.1","mid.water.left.1","green.front.1"], fp: "636ae664" },

  { id: "links.5.013", place: "links", par: 5, src: "pieces", seed: 3739022487, level: 4, pieces: ["tee.plain.1","desert.mid.dunes","mid.river.right.1","mid.water.left.1","green.water.1"], fp: "d0b8fbe9" },

  { id: "links.5.015", place: "links", par: 5, src: "pieces", seed: 2055713110, level: 1, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.plain.long.1","mid.river.cross.1","green.water.1"], fp: "845f36a2" },

  { id: "links.5.018", place: "links", par: 5, src: "pieces", seed: 3542910790, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.right.1","mid.bunkers.right.1","green.front.1"], fp: "537f5ce7" },

  { id: "links.5.019", place: "links", par: 5, src: "pieces", seed: 4151314143, level: 3, pieces: ["tee.plain.1","mid.dip.1","desert.mid.dunes","mid.bunkers.right.1","green.front.1"], fp: "43595808" },

  { id: "links.5.020", place: "links", par: 5, src: "pieces", seed: 3767136531, level: 4, pieces: ["tee.raised.1","mid.water.left.1","mid.river.left.1","mid.river.left.1","green.water.1"], until: 20802, fp: "7abf468d" },

  { id: "links.5.022", place: "links", par: 5, src: "pieces", seed: 424964335, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","desert.mid.wash","green.open.1"], fp: "eba87789" },

  { id: "links.5.023", place: "links", par: 5, src: "pieces", seed: 323940677, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.bunkers.left.1","mid.plain.long.1","green.front.1"], until: 20802, fp: "feb4538b" },

  { id: "links.5.024", place: "links", par: 5, src: "pieces", seed: 2098965324, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","mid.bunkers.left.1","green.front.1"], fp: "3b0848ff" },

  { id: "links.5.025", place: "links", par: 5, src: "pieces", seed: 2403816333, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","mid.dip.1","green.water.1"], until: 20802, fp: "13361f88" },

  { id: "links.5.026", place: "links", par: 5, src: "pieces", seed: 3144538054, level: 3, pieces: ["tee.plain.1","mid.water.left.1","desert.mid.wash","mid.water.left.1","green.water.1"], fp: "039a858c" },

  { id: "links.5.027", place: "links", par: 5, src: "pieces", seed: 993760054, level: 4, pieces: ["tee.raised.1","desert.mid.dunes","mid.dip.1","mid.river.left.1","green.bunkers.1"], fp: "8e92f289" },

  { id: "links.5.030", place: "links", par: 5, src: "pieces", seed: 1365109219, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.water.left.1","mid.bunkers.left.1","green.raised.1"], until: 20802, fp: "beeaf436" },

  { id: "frost.3.000", place: "frost", par: 3, src: "pieces", seed: 1485008374, level: 0, pieces: ["tee.raised.short.1","mid.dip.1","green.open.1"], fp: "e7c9c50b" },

  { id: "frost.3.001", place: "frost", par: 3, src: "pieces", seed: 3247769536, level: 1, pieces: ["tee.short.1","mid.water.carry.1","green.bunkers.1"], fp: "fa986bce" },

  { id: "frost.3.002", place: "frost", par: 3, src: "pieces", seed: 419080364, level: 1, pieces: ["tee.plain.1","mid.plain.short.1","green.front.1"], fp: "caa5cff1" },

  { id: "frost.3.003", place: "frost", par: 3, src: "pieces", seed: 1505783639, level: 2, pieces: ["tee.raised.short.1","mid.water.carry.1","green.bunkers.1"], fp: "50855236" },

  { id: "frost.3.004", place: "frost", par: 3, src: "pieces", seed: 3998506348, level: 2, pieces: ["tee.short.1","mid.dip.1","green.bunkers.1"], fp: "c63af96a" },

  { id: "frost.3.005", place: "frost", par: 3, src: "pieces", seed: 2956448080, level: 3, pieces: ["tee.short.1","mid.water.carry.1","green.raised.1"], fp: "adc32b9a" },

  { id: "frost.3.006", place: "frost", par: 3, src: "pieces", seed: 201039953, level: 4, pieces: ["tee.raised.short.1","mid.river.cross.1","green.raised.1"], fp: "905a7cea" },

  { id: "frost.3.007", place: "frost", par: 3, src: "pieces", seed: 1292074460, level: 0, pieces: ["tee.raised.short.1","mid.plain.short.1","green.bunkers.1"], fp: "b7b4aab3" },

  { id: "frost.3.008", place: "frost", par: 3, src: "pieces", seed: 3516297250, level: 1, pieces: ["tee.short.1","mid.river.cross.1","green.open.1"], fp: "9c009393" },

  { id: "frost.3.009", place: "frost", par: 3, src: "pieces", seed: 2293564051, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","green.bunkers.1"], fp: "32cb5973" },

  { id: "frost.3.010", place: "frost", par: 3, src: "pieces", seed: 2321290704, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.open.1"], fp: "797597a9" },

  { id: "frost.3.011", place: "frost", par: 3, src: "pieces", seed: 2360947757, level: 2, pieces: ["tee.short.1","mid.plain.short.1","green.raised.1"], fp: "41c21446" },

  { id: "frost.3.012", place: "frost", par: 3, src: "pieces", seed: 1589586887, level: 3, pieces: ["tee.short.1","mid.river.cross.1","green.raised.1"], until: 20802, fp: "4ca1c66a" },

  { id: "frost.3.014", place: "frost", par: 3, src: "pieces", seed: 3155127198, level: 0, pieces: ["tee.short.1","mid.plain.short.1","green.open.1"], fp: "fb86d896" },

  { id: "frost.3.015", place: "frost", par: 3, src: "pieces", seed: 1294213920, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","green.open.1"], fp: "f3155899" },

  { id: "frost.3.016", place: "frost", par: 3, src: "pieces", seed: 3884841780, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","green.bunkers.1"], fp: "8361dd80" },

  { id: "frost.3.017", place: "frost", par: 3, src: "pieces", seed: 927938524, level: 2, pieces: ["tee.short.1","mid.dip.1","green.bunkers.1"], fp: "e2f5b327" },

  { id: "frost.3.018", place: "frost", par: 3, src: "pieces", seed: 2583968350, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.bunkers.1"], fp: "3bbd7b2e" },

  { id: "frost.3.019", place: "frost", par: 3, src: "pieces", seed: 2081600447, level: 3, pieces: ["tee.short.1","mid.dip.1","green.front.1"], until: 20802, fp: "0db08068" },

  { id: "frost.3.021", place: "frost", par: 3, src: "pieces", seed: 3615145217, level: 0, pieces: ["tee.short.1","mid.water.carry.1","green.hollow.1"], fp: "8ec64066" },

  { id: "frost.4.000", place: "frost", par: 4, src: "pieces", seed: 4175928682, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.hollow.1"], fp: "c366d6c0" },

  { id: "frost.4.001", place: "frost", par: 4, src: "pieces", seed: 2119229203, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.crest.1","green.hollow.1"], fp: "c84cd11b" },

  { id: "frost.4.002", place: "frost", par: 4, src: "pieces", seed: 1375140293, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.carry.1","green.hollow.1"], fp: "5f4ba359" },

  { id: "frost.4.003", place: "frost", par: 4, src: "pieces", seed: 3815599733, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.crest.1","green.open.1"], fp: "f1ee2da0" },

  { id: "frost.4.004", place: "frost", par: 4, src: "pieces", seed: 1989144150, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","green.open.1"], until: 20803, fp: "b823ff17" },

  { id: "frost.4.005", place: "frost", par: 4, src: "pieces", seed: 3388402105, level: 3, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dogleg.right.1","green.raised.1"], fp: "dfcbb4e7" },

  { id: "frost.4.006", place: "frost", par: 4, src: "pieces", seed: 3918326416, level: 4, pieces: ["tee.raised.1","mid.dip.1","mid.river.right.1","green.bunkers.1"], fp: "cb7244d9" },

  { id: "frost.4.007", place: "frost", par: 4, src: "pieces", seed: 2771873867, level: 0, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.plain.long.1","green.hollow.1"], fp: "31d4b07c" },

  { id: "frost.4.008", place: "frost", par: 4, src: "pieces", seed: 2060111778, level: 1, pieces: ["tee.raised.1","mid.dip.1","mid.crest.1","green.bunkers.1"], until: 20802, fp: "bfeb14ec" },

  { id: "frost.4.009", place: "frost", par: 4, src: "pieces", seed: 3386039345, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","green.bunkers.1"], fp: "d4421a1b" },

  { id: "frost.4.011", place: "frost", par: 4, src: "pieces", seed: 3496833754, level: 2, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.water.left.1","green.raised.1"], fp: "526eed0b" },

  { id: "frost.4.014", place: "frost", par: 4, src: "pieces", seed: 3733241975, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.water.left.1","green.open.1"], until: 20803, fp: "ba26f996" },

  { id: "frost.4.015", place: "frost", par: 4, src: "pieces", seed: 3103033076, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.dogleg.right.1","green.front.1"], fp: "ed9e717a" },

  { id: "frost.4.016", place: "frost", par: 4, src: "pieces", seed: 3866767186, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.river.cross.1","green.bunkers.1"], until: 20802, fp: "64dd8c49" },

  { id: "frost.4.017", place: "frost", par: 4, src: "pieces", seed: 2675473354, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","green.front.1"], fp: "c22e3a85" },

  { id: "frost.4.018", place: "frost", par: 4, src: "pieces", seed: 1506611887, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","green.bunkers.1"], fp: "6bb0abed" },

  { id: "frost.4.020", place: "frost", par: 4, src: "pieces", seed: 1567743100, level: 4, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","green.hollow.1"], fp: "11cd3e15" },

  { id: "frost.4.021", place: "frost", par: 4, src: "pieces", seed: 3902766478, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.water.carry.1","green.hollow.1"], fp: "2400c1c1" },

  { id: "frost.4.022", place: "frost", par: 4, src: "pieces", seed: 2682092761, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.dogleg.right.1","green.raised.1"], fp: "a39dec61" },

  { id: "frost.4.023", place: "frost", par: 4, src: "pieces", seed: 1653044527, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.plain.long.1","green.bunkers.1"], fp: "cb73709d" },

  { id: "frost.4.024", place: "frost", par: 4, src: "pieces", seed: 887619660, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.crest.1","green.front.1"], fp: "c85970e4" },

  { id: "frost.4.025", place: "frost", par: 4, src: "pieces", seed: 1663539176, level: 2, pieces: ["tee.raised.1","mid.crest.1","mid.dogleg.left.1","green.raised.1"], fp: "0b21cf36" },

  { id: "frost.4.026", place: "frost", par: 4, src: "pieces", seed: 2675877263, level: 3, pieces: ["tee.plain.1","mid.water.left.1","mid.dogleg.left.1","green.raised.1"], fp: "39c175fb" },

  { id: "frost.4.028", place: "frost", par: 4, src: "pieces", seed: 3644541381, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.bunkers.right.1","green.bunkers.1"], fp: "c0bb0c04" },

  { id: "frost.4.029", place: "frost", par: 4, src: "pieces", seed: 2053401877, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.left.1","green.raised.1"], fp: "740f7c86" },

  { id: "frost.4.030", place: "frost", par: 4, src: "pieces", seed: 1499293579, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.bunkers.left.1","green.raised.1"], fp: "5995ad2a" },

  { id: "frost.4.031", place: "frost", par: 4, src: "pieces", seed: 3217819904, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.water.left.1","green.bunkers.1"], fp: "779618ea" },

  { id: "frost.4.032", place: "frost", par: 4, src: "pieces", seed: 4121725832, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.left.1","green.raised.1"], fp: "e72b5de7" },

  { id: "frost.4.033", place: "frost", par: 4, src: "pieces", seed: 420432598, level: 3, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.crest.1","green.front.1"], fp: "338d59f0" },

  { id: "frost.4.034", place: "frost", par: 4, src: "pieces", seed: 2939271994, level: 4, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","green.raised.1"], fp: "6bb6cafe" },

  { id: "frost.4.035", place: "frost", par: 4, src: "pieces", seed: 2400081449, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.river.cross.1","green.bunkers.1"], until: 20802, fp: "ac19d509" },

  { id: "frost.4.036", place: "frost", par: 4, src: "pieces", seed: 3318384913, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","green.raised.1"], fp: "19568970" },

  { id: "frost.4.037", place: "frost", par: 4, src: "pieces", seed: 674670035, level: 1, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.plain.long.1","green.hollow.1"], fp: "b53c5bd3" },

  { id: "frost.4.038", place: "frost", par: 4, src: "pieces", seed: 520661610, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.bunkers.right.1","green.front.1"], fp: "afa33beb" },

  { id: "frost.4.039", place: "frost", par: 4, src: "pieces", seed: 1825110935, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.crest.1","green.bunkers.1"], until: 20803, fp: "6772c069" },

  { id: "frost.4.040", place: "frost", par: 4, src: "pieces", seed: 3006855465, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.right.1","green.raised.1"], fp: "7b83539d" },

  { id: "frost.4.041", place: "frost", par: 4, src: "pieces", seed: 3350046916, level: 4, pieces: ["tee.plain.1","mid.water.carry.1","mid.dogleg.right.1","green.raised.1"], fp: "b2d0fd0f" },

  { id: "frost.4.043", place: "frost", par: 4, src: "pieces", seed: 978085699, level: 1, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.river.cross.1","green.front.1"], until: 20802, fp: "c87f1950" },

  { id: "frost.4.044", place: "frost", par: 4, src: "pieces", seed: 4284890334, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.dip.1","green.bunkers.1"], until: 20802, fp: "f013edb6" },

  { id: "frost.4.045", place: "frost", par: 4, src: "pieces", seed: 3234824662, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.river.cross.1","green.raised.1"], fp: "aa27619d" },

  { id: "frost.4.046", place: "frost", par: 4, src: "pieces", seed: 1292743815, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.left.1","green.front.1"], fp: "d6df51ca" },

  { id: "frost.4.047", place: "frost", par: 4, src: "pieces", seed: 106250836, level: 3, pieces: ["tee.plain.1","mid.dip.1","mid.crest.1","green.raised.1"], fp: "795801ca" },

  { id: "frost.4.048", place: "frost", par: 4, src: "pieces", seed: 1028221059, level: 4, pieces: ["tee.raised.1","mid.water.carry.1","mid.water.left.1","green.raised.1"], fp: "d2b4feac" },

  { id: "frost.4.049", place: "frost", par: 4, src: "pieces", seed: 1969398376, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.dogleg.left.1","green.open.1"], fp: "12a0eba3" },

  { id: "frost.4.050", place: "frost", par: 4, src: "pieces", seed: 3428764961, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.bunkers.left.1","green.bunkers.1"], fp: "dfb4a510" },

  { id: "frost.4.051", place: "frost", par: 4, src: "pieces", seed: 1062728518, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.crest.1","green.hollow.1"], fp: "26c20fa1" },

  { id: "frost.4.052", place: "frost", par: 4, src: "pieces", seed: 2192551599, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.left.1","green.hollow.1"], until: 20803, fp: "cd796244" },

  { id: "frost.4.053", place: "frost", par: 4, src: "pieces", seed: 2703900453, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.bunkers.left.1","green.front.1"], fp: "180e2070" },

  { id: "frost.4.056", place: "frost", par: 4, src: "pieces", seed: 1249902992, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.water.left.1","green.open.1"], fp: "5cc9cc39" },

  { id: "frost.4.057", place: "frost", par: 4, src: "pieces", seed: 2330262761, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.left.1","green.open.1"], fp: "6bb5b58e" },

  { id: "frost.5.003", place: "frost", par: 5, src: "pieces", seed: 902275033, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","mid.river.cross.1","green.raised.1"], fp: "eaba8d04" },

  { id: "frost.5.004", place: "frost", par: 5, src: "pieces", seed: 3858028262, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","mid.bunkers.left.1","green.raised.1"], until: 20802, fp: "5bc7b387" },

  { id: "frost.5.005", place: "frost", par: 5, src: "pieces", seed: 145313880, level: 3, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.river.cross.1","mid.dogleg.left.1","green.raised.1"], fp: "b14c5ca3" },

  { id: "frost.5.006", place: "frost", par: 5, src: "pieces", seed: 2392436622, level: 4, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.bunkers.right.1","mid.bunkers.left.1","green.hollow.1"], fp: "a2d60d8d" },

  { id: "frost.5.007", place: "frost", par: 5, src: "pieces", seed: 4183581999, level: 0, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.river.right.1","mid.plain.long.1","green.hollow.1"], until: 20803, fp: "22ea3920" },

  { id: "frost.5.009", place: "frost", par: 5, src: "pieces", seed: 2680057772, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.left.1","mid.bunkers.left.1","green.bunkers.1"], until: 20802, fp: "7c3061fe" },

  { id: "frost.5.010", place: "frost", par: 5, src: "pieces", seed: 380717121, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.bunkers.right.1","mid.bunkers.right.1","green.front.1"], fp: "3c430e03" },

  { id: "frost.5.011", place: "frost", par: 5, src: "pieces", seed: 1318301714, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.dip.1","mid.dogleg.right.1","green.open.1"], fp: "c1362c4d" },

  { id: "frost.5.012", place: "frost", par: 5, src: "pieces", seed: 3883628128, level: 3, pieces: ["tee.raised.1","mid.river.cross.1","mid.bunkers.right.1","mid.crest.1","green.front.1"], fp: "62453fe1" },

  { id: "frost.5.013", place: "frost", par: 5, src: "pieces", seed: 301093795, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.crest.1","mid.river.right.1","green.raised.1"], fp: "e2991c60" },

  { id: "frost.5.014", place: "frost", par: 5, src: "pieces", seed: 1349985703, level: 0, pieces: ["tee.raised.1","mid.crest.1","mid.plain.long.1","mid.plain.long.1","green.hollow.1"], fp: "543edaac" },

  { id: "frost.5.016", place: "frost", par: 5, src: "pieces", seed: 3584584692, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.river.cross.1","mid.plain.long.1","green.raised.1"], fp: "ad8b54c4" },

  { id: "frost.5.017", place: "frost", par: 5, src: "pieces", seed: 2075352769, level: 2, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.water.left.1","mid.dogleg.left.1","green.front.1"], fp: "545af534" },

  { id: "frost.5.018", place: "frost", par: 5, src: "pieces", seed: 2660561885, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.crest.1","mid.bunkers.right.1","green.hollow.1"], until: 20802, fp: "f103252c" },

  { id: "frost.5.019", place: "frost", par: 5, src: "pieces", seed: 865669400, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","mid.dip.1","green.raised.1"], fp: "0ac2f801" },

  { id: "frost.5.020", place: "frost", par: 5, src: "pieces", seed: 2737560374, level: 4, pieces: ["tee.raised.1","mid.dogleg.right.1","mid.plain.long.1","mid.river.left.1","green.front.1"], fp: "b0f566f0" },

  { id: "frost.5.022", place: "frost", par: 5, src: "pieces", seed: 2728097714, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","mid.dip.1","green.front.1"], fp: "0026edf8" },

  { id: "frost.5.023", place: "frost", par: 5, src: "pieces", seed: 1513919798, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.dogleg.left.1","mid.dogleg.right.1","green.bunkers.1"], fp: "409f0096" },

  { id: "frost.5.024", place: "frost", par: 5, src: "pieces", seed: 111662282, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.dip.1","mid.dogleg.right.1","green.hollow.1"], fp: "39188e7f" },

  { id: "frost.5.025", place: "frost", par: 5, src: "pieces", seed: 2426917350, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dogleg.right.1","mid.dogleg.left.1","green.bunkers.1"], fp: "4b7b43ed" },

  { id: "palms.3.000", place: "palms", par: 3, src: "pieces", seed: 36985648, level: 0, pieces: ["tee.raised.short.1","mid.plain.short.1","green.open.1"], fp: "ebb02c5f" },

  { id: "palms.3.001", place: "palms", par: 3, src: "pieces", seed: 2665341822, level: 1, pieces: ["tee.plain.1","mid.plain.short.1","green.open.1"], fp: "a6c809a8" },

  { id: "palms.3.002", place: "palms", par: 3, src: "pieces", seed: 3163811161, level: 1, pieces: ["tee.short.1","mid.plain.short.1","green.front.1"], fp: "a416a700" },

  { id: "palms.3.003", place: "palms", par: 3, src: "pieces", seed: 3379705816, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.raised.1"], fp: "5eb20785" },

  { id: "palms.3.004", place: "palms", par: 3, src: "pieces", seed: 254719130, level: 2, pieces: ["tee.short.1","mid.dip.1","green.raised.1"], fp: "ef742b71" },

  { id: "palms.3.005", place: "palms", par: 3, src: "pieces", seed: 1844878095, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","green.bunkers.1"], fp: "860a9a45" },

  { id: "palms.3.006", place: "palms", par: 3, src: "pieces", seed: 1072092316, level: 4, pieces: ["tee.raised.short.1","mid.river.cross.1","green.front.1"], until: 20803, fp: "8ef41639" },

  { id: "palms.3.007", place: "palms", par: 3, src: "pieces", seed: 2788973440, level: 0, pieces: ["tee.short.1","mid.plain.short.1","green.open.1"], fp: "55fdde6d" },

  { id: "palms.3.008", place: "palms", par: 3, src: "pieces", seed: 1653992031, level: 1, pieces: ["tee.short.1","mid.dip.1","green.bunkers.1"], fp: "786ffd24" },

  { id: "palms.3.009", place: "palms", par: 3, src: "pieces", seed: 1165262150, level: 1, pieces: ["tee.short.1","mid.plain.short.1","green.bunkers.1"], fp: "1c1c4d6f" },

  { id: "palms.3.010", place: "palms", par: 3, src: "pieces", seed: 3185290514, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.bunkers.1"], fp: "381193b8" },

  { id: "palms.3.011", place: "palms", par: 3, src: "pieces", seed: 3111602090, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.bunkers.1"], until: 20802, fp: "640c725d" },

  { id: "palms.3.012", place: "palms", par: 3, src: "pieces", seed: 1328105710, level: 3, pieces: ["tee.raised.short.1","mid.dip.1","green.bunkers.1"], until: 20802, fp: "75272d0e" },

  { id: "palms.3.013", place: "palms", par: 3, src: "pieces", seed: 75217055, level: 4, pieces: ["tee.raised.short.1","mid.water.carry.1","green.water.1"], fp: "76a56905" },

  { id: "palms.3.014", place: "palms", par: 3, src: "pieces", seed: 2386115446, level: 0, pieces: ["tee.plain.1","mid.plain.short.1","green.open.1"], fp: "c0ab3c02" },

  { id: "palms.3.015", place: "palms", par: 3, src: "pieces", seed: 2166003154, level: 1, pieces: ["tee.raised.short.1","mid.dip.1","green.front.1"], fp: "c60083b3" },

  { id: "palms.3.016", place: "palms", par: 3, src: "pieces", seed: 854170124, level: 1, pieces: ["tee.short.1","mid.dip.1","green.raised.1"], fp: "7c9ffa6b" },

  { id: "palms.3.017", place: "palms", par: 3, src: "pieces", seed: 4087428313, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.bunkers.1"], fp: "d01a69c1" },

  { id: "palms.3.019", place: "palms", par: 3, src: "pieces", seed: 451782517, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","green.front.1"], until: 20802, fp: "6524bd24" },

  { id: "palms.3.020", place: "palms", par: 3, src: "pieces", seed: 1424774842, level: 4, pieces: ["tee.plain.1","mid.plain.short.1","green.water.1"], until: 20802, fp: "710fa1ea" },

  { id: "palms.4.000", place: "palms", par: 4, src: "pieces", seed: 3875590925, level: 0, pieces: ["tee.raised.1","mid.dogleg.right.1","mid.dogleg.left.1","green.hollow.1"], fp: "a2635f83" },

  { id: "palms.4.001", place: "palms", par: 4, src: "pieces", seed: 466735852, level: 1, pieces: ["tee.raised.1","mid.river.cross.1","mid.bunkers.left.1","green.bunkers.1"], fp: "67036b43" },

  { id: "palms.4.002", place: "palms", par: 4, src: "pieces", seed: 1295270480, level: 1, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dip.1","green.open.1"], fp: "8752225a" },

  { id: "palms.4.003", place: "palms", par: 4, src: "pieces", seed: 855387475, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.water.carry.1","green.raised.1"], fp: "b50ce830" },

  { id: "palms.4.005", place: "palms", par: 4, src: "pieces", seed: 3262275828, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.crest.1","green.raised.1"], fp: "99cda30b" },

  { id: "palms.4.006", place: "palms", par: 4, src: "pieces", seed: 2406702073, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.river.left.1","green.front.1"], fp: "555df865" },

  { id: "palms.4.007", place: "palms", par: 4, src: "pieces", seed: 3388927867, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.open.1"], fp: "17078176" },

  { id: "palms.4.008", place: "palms", par: 4, src: "pieces", seed: 3421287711, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.dip.1","green.bunkers.1"], fp: "6777453f" },

  { id: "palms.4.009", place: "palms", par: 4, src: "pieces", seed: 3632859992, level: 1, pieces: ["tee.raised.1","mid.river.cross.1","mid.crest.1","green.bunkers.1"], fp: "de40fa38" },

  { id: "palms.4.010", place: "palms", par: 4, src: "pieces", seed: 1496913548, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.water.carry.1","green.water.1"], until: 20802, fp: "dac87595" },

  { id: "palms.4.013", place: "palms", par: 4, src: "pieces", seed: 312251482, level: 4, pieces: ["tee.raised.1","mid.dogleg.left.1","mid.bunkers.left.1","green.front.1"], until: 20802, fp: "a1edaad5" },

  { id: "palms.4.014", place: "palms", par: 4, src: "pieces", seed: 3820780389, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.plain.long.1","green.hollow.1"], fp: "34c90cf2" },

  { id: "palms.4.015", place: "palms", par: 4, src: "pieces", seed: 356692706, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.right.1","green.front.1"], fp: "7556640a" },

  { id: "palms.4.016", place: "palms", par: 4, src: "pieces", seed: 3946913348, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.left.1","green.bunkers.1"], fp: "3e611a6b" },

  { id: "palms.4.017", place: "palms", par: 4, src: "pieces", seed: 626920626, level: 2, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.bunkers.left.1","green.bunkers.1"], fp: "7eeb6135" },

  { id: "palms.4.018", place: "palms", par: 4, src: "pieces", seed: 197559279, level: 2, pieces: ["tee.plain.1","mid.plain.long.1","mid.water.left.1","green.raised.1"], fp: "4035f182" },

  { id: "palms.4.019", place: "palms", par: 4, src: "pieces", seed: 1552084754, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.river.right.1","green.bunkers.1"], fp: "19f53f09" },

  { id: "palms.4.020", place: "palms", par: 4, src: "pieces", seed: 1118463029, level: 4, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dogleg.right.1","green.raised.1"], fp: "92b8a119" },

  { id: "palms.4.022", place: "palms", par: 4, src: "pieces", seed: 1453297949, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.crest.1","green.bunkers.1"], fp: "8b2fa968" },

  { id: "palms.4.023", place: "palms", par: 4, src: "pieces", seed: 2658352964, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.water.left.1","green.front.1"], fp: "38d631b9" },

  { id: "palms.4.024", place: "palms", par: 4, src: "pieces", seed: 1102481550, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.water.left.1","green.bunkers.1"], until: 20802, fp: "0f7cb007" },

  { id: "palms.4.025", place: "palms", par: 4, src: "pieces", seed: 1829202250, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.water.carry.1","green.raised.1"], fp: "2cae5989" },

  { id: "palms.4.026", place: "palms", par: 4, src: "pieces", seed: 1744706547, level: 3, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.river.cross.1","green.raised.1"], until: 20802, fp: "a4c03552" },

  { id: "palms.4.027", place: "palms", par: 4, src: "pieces", seed: 3733940245, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.bunkers.right.1","green.raised.1"], fp: "ff075226" },

  { id: "palms.4.028", place: "palms", par: 4, src: "pieces", seed: 1040407494, level: 0, pieces: ["tee.raised.1","mid.water.carry.1","mid.bunkers.left.1","green.front.1"], fp: "13df9a53" },

  { id: "palms.4.029", place: "palms", par: 4, src: "pieces", seed: 3339003202, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.river.cross.1","green.bunkers.1"], fp: "5f3003d7" },

  { id: "palms.4.030", place: "palms", par: 4, src: "pieces", seed: 1751243102, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dogleg.right.1","green.open.1"], fp: "51ae5e20" },

  { id: "palms.4.031", place: "palms", par: 4, src: "pieces", seed: 1847553793, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.crest.1","green.raised.1"], fp: "c74cdf73" },

  { id: "palms.4.032", place: "palms", par: 4, src: "pieces", seed: 1693623286, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.river.cross.1","green.water.1"], fp: "b07b5630" },

  { id: "palms.4.033", place: "palms", par: 4, src: "pieces", seed: 193917987, level: 3, pieces: ["tee.plain.1","mid.river.left.1","mid.dogleg.left.1","green.front.1"], until: 20803, fp: "9de666c0" },

  { id: "palms.4.034", place: "palms", par: 4, src: "pieces", seed: 3386311432, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.river.right.1","green.water.1"], fp: "26274a7c" },

  { id: "palms.4.035", place: "palms", par: 4, src: "pieces", seed: 3495465610, level: 0, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.bunkers.left.1","green.raised.1"], fp: "90b632ea" },

  { id: "palms.4.036", place: "palms", par: 4, src: "pieces", seed: 1805225439, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.dip.1","green.water.1"], fp: "58393d7e" },

  { id: "palms.4.037", place: "palms", par: 4, src: "pieces", seed: 3439064082, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.dip.1","green.hollow.1"], fp: "ead08e12" },

  { id: "palms.4.038", place: "palms", par: 4, src: "pieces", seed: 1487287364, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.dip.1","green.front.1"], fp: "969c5893" },

  { id: "palms.4.039", place: "palms", par: 4, src: "pieces", seed: 1178056893, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.left.1","green.bunkers.1"], fp: "782183e8" },

  { id: "palms.4.040", place: "palms", par: 4, src: "pieces", seed: 3998180517, level: 3, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dip.1","green.raised.1"], fp: "830c6d97" },

  { id: "palms.4.042", place: "palms", par: 4, src: "pieces", seed: 1884098135, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.river.cross.1","green.open.1"], until: 20802, fp: "f8f529dd" },

  { id: "palms.4.043", place: "palms", par: 4, src: "pieces", seed: 2277290088, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","green.hollow.1"], fp: "5f08d532" },

  { id: "palms.4.044", place: "palms", par: 4, src: "pieces", seed: 3016449167, level: 1, pieces: ["tee.plain.1","mid.river.right.1","mid.dogleg.right.1","green.bunkers.1"], fp: "c976fa4c" },

  { id: "palms.4.045", place: "palms", par: 4, src: "pieces", seed: 2576890704, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.water.left.1","green.front.1"], fp: "d729c50b" },

  { id: "palms.4.046", place: "palms", par: 4, src: "pieces", seed: 2762248827, level: 2, pieces: ["tee.plain.1","mid.plain.long.1","mid.river.cross.1","green.front.1"], until: 20802, fp: "38564caf" },

  { id: "palms.4.047", place: "palms", par: 4, src: "pieces", seed: 1252107445, level: 3, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dogleg.left.1","green.raised.1"], until: 20802, fp: "243179d8" },

  { id: "palms.4.048", place: "palms", par: 4, src: "pieces", seed: 785884994, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.river.left.1","green.front.1"], fp: "cf49f1fc" },

  { id: "palms.4.049", place: "palms", par: 4, src: "pieces", seed: 3419567317, level: 0, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.plain.long.1","green.hollow.1"], fp: "1c707fac" },

  { id: "palms.4.050", place: "palms", par: 4, src: "pieces", seed: 3017029581, level: 1, pieces: ["tee.plain.1","mid.plain.long.1","mid.bunkers.right.1","green.bunkers.1"], fp: "8b5abdfc" },

  { id: "palms.4.051", place: "palms", par: 4, src: "pieces", seed: 1229329863, level: 1, pieces: ["tee.raised.1","mid.river.cross.1","mid.bunkers.left.1","green.bunkers.1"], fp: "6558e003" },

  { id: "palms.4.052", place: "palms", par: 4, src: "pieces", seed: 3575487825, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.carry.1","green.front.1"], fp: "7e0c7ce2" },

  { id: "palms.4.053", place: "palms", par: 4, src: "pieces", seed: 1432961086, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.plain.long.1","green.front.1"], fp: "62231a3d" },

  { id: "palms.4.054", place: "palms", par: 4, src: "pieces", seed: 2652724066, level: 3, pieces: ["tee.raised.1","mid.dip.1","mid.river.right.1","green.front.1"], fp: "340d8a43" },

  { id: "palms.5.001", place: "palms", par: 5, src: "pieces", seed: 2131229730, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.right.1","mid.dip.1","green.open.1"], fp: "3657da26" },

  { id: "palms.5.002", place: "palms", par: 5, src: "pieces", seed: 819539876, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.left.1","mid.bunkers.right.1","green.bunkers.1"], until: 20802, fp: "608f062d" },

  { id: "palms.5.003", place: "palms", par: 5, src: "pieces", seed: 3214420156, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.river.cross.1","mid.river.cross.1","green.bunkers.1"], until: 20802, fp: "66afd690" },

  { id: "palms.5.004", place: "palms", par: 5, src: "pieces", seed: 725723138, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.bunkers.left.1","mid.dip.1","green.bunkers.1"], fp: "654f5a2a" },

  { id: "palms.5.006", place: "palms", par: 5, src: "pieces", seed: 737687766, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.plain.long.1","mid.dip.1","green.water.1"], fp: "96927d4e" },

  { id: "palms.5.007", place: "palms", par: 5, src: "pieces", seed: 3807301305, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.bunkers.right.1","mid.dip.1","green.open.1"], until: 20802, fp: "8ff308c6" },

  { id: "palms.5.008", place: "palms", par: 5, src: "pieces", seed: 736247629, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.bunkers.left.1","mid.bunkers.left.1","green.open.1"], fp: "ac13c40c" },

  { id: "palms.5.009", place: "palms", par: 5, src: "pieces", seed: 975558005, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.river.right.1","mid.dogleg.right.1","green.bunkers.1"], until: 20802, fp: "ad74ec35" },

  { id: "palms.5.011", place: "palms", par: 5, src: "pieces", seed: 2560248226, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.water.left.1","mid.dogleg.left.1","green.front.1"], fp: "8072b52d" },

  { id: "palms.5.014", place: "palms", par: 5, src: "pieces", seed: 1478730934, level: 0, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.plain.long.1","mid.plain.long.1","green.front.1"], until: 20802, fp: "af11c496" },

  { id: "palms.5.015", place: "palms", par: 5, src: "pieces", seed: 2928002548, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","mid.bunkers.left.1","green.bunkers.1"], fp: "398de6df" },

  { id: "palms.5.016", place: "palms", par: 5, src: "pieces", seed: 3172932820, level: 1, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.bunkers.left.1","mid.crest.1","green.bunkers.1"], until: 20802, fp: "acb24bf5" },

  { id: "palms.5.017", place: "palms", par: 5, src: "pieces", seed: 3877304818, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.dogleg.right.1","mid.river.cross.1","green.bunkers.1"], until: 20802, fp: "064e0982" },

  { id: "palms.5.018", place: "palms", par: 5, src: "pieces", seed: 4023803505, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.bunkers.left.1","mid.bunkers.left.1","green.front.1"], fp: "fd53deb7" },

  { id: "palms.5.019", place: "palms", par: 5, src: "pieces", seed: 4293526862, level: 3, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.water.left.1","mid.bunkers.left.1","green.raised.1"], until: 20802, fp: "432e79cd" },

  { id: "palms.5.021", place: "palms", par: 5, src: "pieces", seed: 1346618456, level: 0, pieces: ["tee.raised.1","mid.dogleg.right.1","mid.bunkers.left.1","mid.dogleg.left.1","green.open.1"], until: 20802, fp: "661b7360" },

  { id: "palms.5.022", place: "palms", par: 5, src: "pieces", seed: 679379620, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.water.left.1","mid.bunkers.left.1","green.bunkers.1"], fp: "6e6f5854" },

  { id: "palms.5.023", place: "palms", par: 5, src: "pieces", seed: 1824878248, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.crest.1","mid.bunkers.right.1","green.hollow.1"], until: 20802, fp: "995c5d6d" },

  { id: "palms.5.024", place: "palms", par: 5, src: "pieces", seed: 1982421726, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.bunkers.left.1","mid.bunkers.right.1","green.front.1"], fp: "c7936d42" },

  { id: "palms.5.026", place: "palms", par: 5, src: "pieces", seed: 20087273, level: 3, pieces: ["tee.plain.1","mid.crest.1","mid.river.left.1","mid.dogleg.right.1","green.raised.1"], until: 20802, fp: "3ace399c" },

  { id: "park.3.000", place: "park", par: 3, src: "pieces", seed: 1314736944, level: 0, pieces: ["tee.short.1","mid.plain.short.1","green.bunkers.1"], fp: "9c1fd730" },

  { id: "park.3.001", place: "park", par: 3, src: "pieces", seed: 3586856778, level: 1, pieces: ["tee.short.1","mid.dip.1","green.front.1"], fp: "f9f25cb5" },

  { id: "park.3.002", place: "park", par: 3, src: "pieces", seed: 436119315, level: 1, pieces: ["tee.short.1","mid.dip.1","green.open.1"], fp: "495a36b1" },

  { id: "park.3.003", place: "park", par: 3, src: "pieces", seed: 4031716676, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.bunkers.1"], fp: "8510d132" },

  { id: "park.3.004", place: "park", par: 3, src: "pieces", seed: 1600771723, level: 2, pieces: ["tee.short.1","mid.dip.1","green.front.1"], fp: "e2af6bbc" },

  { id: "park.3.005", place: "park", par: 3, src: "pieces", seed: 2022831098, level: 3, pieces: ["tee.short.1","mid.river.cross.1","green.front.1"], fp: "4ea0a908" },

  { id: "park.3.006", place: "park", par: 3, src: "pieces", seed: 1563814601, level: 4, pieces: ["tee.raised.short.1","mid.dip.1","green.water.1"], fp: "de250cb7" },

  { id: "park.3.007", place: "park", par: 3, src: "pieces", seed: 3336261064, level: 0, pieces: ["tee.short.1","mid.plain.short.1","green.bunkers.1"], fp: "a90a3ccf" },

  { id: "park.3.008", place: "park", par: 3, src: "pieces", seed: 628829632, level: 1, pieces: ["tee.short.1","mid.river.cross.1","green.front.1"], fp: "dfaf38dc" },

  { id: "park.3.009", place: "park", par: 3, src: "pieces", seed: 3476874410, level: 1, pieces: ["tee.short.1","mid.dip.1","green.raised.1"], fp: "f3680379" },

  { id: "park.3.010", place: "park", par: 3, src: "pieces", seed: 4158965618, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.bunkers.1"], fp: "bd95f44e" },

  { id: "park.3.011", place: "park", par: 3, src: "pieces", seed: 3675731626, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.bunkers.1"], fp: "6cf6706c" },

  { id: "park.3.012", place: "park", par: 3, src: "pieces", seed: 3864238149, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","green.front.1"], fp: "5ed54581" },

  { id: "park.3.013", place: "park", par: 3, src: "pieces", seed: 4124826211, level: 4, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], fp: "4b4c8ecb" },

  { id: "park.3.014", place: "park", par: 3, src: "pieces", seed: 2650545825, level: 0, pieces: ["tee.raised.short.1","mid.water.carry.1","green.open.1"], fp: "0ca2a76a" },

  { id: "park.3.015", place: "park", par: 3, src: "pieces", seed: 3389499706, level: 1, pieces: ["tee.short.1","mid.water.carry.1","green.bunkers.1"], fp: "24d6768b" },

  { id: "park.3.016", place: "park", par: 3, src: "pieces", seed: 236139872, level: 1, pieces: ["tee.short.1","mid.plain.short.1","green.hollow.1"], fp: "11dd593b" },

  { id: "park.3.018", place: "park", par: 3, src: "pieces", seed: 4223924953, level: 2, pieces: ["tee.short.1","mid.dip.1","green.raised.1"], fp: "cf412488" },

  { id: "park.3.019", place: "park", par: 3, src: "pieces", seed: 2691318712, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], fp: "3ad1a431" },

  { id: "park.3.020", place: "park", par: 3, src: "pieces", seed: 3341733007, level: 4, pieces: ["tee.raised.short.1","mid.water.carry.1","green.raised.1"], fp: "d5a0f0a1" },

  { id: "park.4.000", place: "park", par: 4, src: "pieces", seed: 1638226866, level: 0, pieces: ["tee.raised.1","mid.river.cross.1","mid.plain.long.1","green.hollow.1"], fp: "9b6133ea" },

  { id: "park.4.001", place: "park", par: 4, src: "pieces", seed: 2479139270, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.river.right.1","green.open.1"], fp: "0522df49" },

  { id: "park.4.002", place: "park", par: 4, src: "pieces", seed: 1730376042, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.plain.long.1","green.bunkers.1"], fp: "dcc2908d" },

  { id: "park.4.003", place: "park", par: 4, src: "pieces", seed: 3486069528, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.bunkers.right.1","green.bunkers.1"], fp: "6d8fa963" },

  { id: "park.4.004", place: "park", par: 4, src: "pieces", seed: 1662264791, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.bunkers.right.1","green.bunkers.1"], fp: "88bc4dc5" },

  { id: "park.4.005", place: "park", par: 4, src: "pieces", seed: 783410596, level: 3, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.water.carry.1","green.front.1"], fp: "14a36127" },

  { id: "park.4.006", place: "park", par: 4, src: "pieces", seed: 3198063873, level: 4, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.river.left.1","green.raised.1"], fp: "a4e71a3c" },

  { id: "park.4.007", place: "park", par: 4, src: "pieces", seed: 2606205654, level: 0, pieces: ["tee.raised.1","mid.crest.1","mid.crest.1","green.bunkers.1"], fp: "5fa951ba" },

  { id: "park.4.008", place: "park", par: 4, src: "pieces", seed: 2416599915, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.plain.long.1","green.hollow.1"], fp: "9d41a32d" },

  { id: "park.4.009", place: "park", par: 4, src: "pieces", seed: 3402536661, level: 1, pieces: ["tee.raised.1","mid.bunkers.right.1","mid.bunkers.left.1","green.raised.1"], fp: "1e1022c1" },

  { id: "park.4.010", place: "park", par: 4, src: "pieces", seed: 2632491342, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.crest.1","green.raised.1"], fp: "1c91fe8a" },

  { id: "park.4.011", place: "park", par: 4, src: "pieces", seed: 3948068196, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.water.left.1","green.raised.1"], fp: "2eb57f31" },

  { id: "park.4.012", place: "park", par: 4, src: "pieces", seed: 2163213010, level: 3, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dogleg.left.1","green.raised.1"], fp: "c06be4c3" },

  { id: "park.4.014", place: "park", par: 4, src: "pieces", seed: 757476808, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.river.cross.1","green.hollow.1"], fp: "c763c340" },

  { id: "park.4.015", place: "park", par: 4, src: "pieces", seed: 2911201331, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dogleg.right.1","green.bunkers.1"], fp: "f983d7d3" },

  { id: "park.4.016", place: "park", par: 4, src: "pieces", seed: 2464077758, level: 1, pieces: ["tee.raised.1","mid.water.left.1","mid.dogleg.right.1","green.front.1"], fp: "3087378b" },

  { id: "park.4.017", place: "park", par: 4, src: "pieces", seed: 2020984196, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.dogleg.right.1","green.front.1"], fp: "a7b12f09" },

  { id: "park.4.018", place: "park", par: 4, src: "pieces", seed: 868316669, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dogleg.right.1","green.hollow.1"], fp: "0e8230c1" },

  { id: "park.4.019", place: "park", par: 4, src: "pieces", seed: 1526706159, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.crest.1","green.bunkers.1"], fp: "9773ac30" },

  { id: "park.4.020", place: "park", par: 4, src: "pieces", seed: 677274035, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.river.left.1","green.water.1"], fp: "28a62157" },

  { id: "park.4.021", place: "park", par: 4, src: "pieces", seed: 2449115265, level: 0, pieces: ["tee.raised.1","mid.river.cross.1","mid.plain.long.1","green.open.1"], fp: "a03fd9d2" },

  { id: "park.4.022", place: "park", par: 4, src: "pieces", seed: 2712347456, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","green.bunkers.1"], fp: "a927ce48" },

  { id: "park.4.023", place: "park", par: 4, src: "pieces", seed: 2112165451, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.crest.1","green.bunkers.1"], fp: "a05916ab" },

  { id: "park.4.024", place: "park", par: 4, src: "pieces", seed: 1156319401, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","green.front.1"], fp: "bd179700" },

  { id: "park.4.025", place: "park", par: 4, src: "pieces", seed: 735858507, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.dip.1","green.bunkers.1"], fp: "0ec633e5" },

  { id: "park.4.026", place: "park", par: 4, src: "pieces", seed: 1861524678, level: 3, pieces: ["tee.plain.1","mid.river.right.1","mid.dogleg.right.1","green.front.1"], fp: "d19fdcfa" },

  { id: "park.4.027", place: "park", par: 4, src: "pieces", seed: 1324875648, level: 4, pieces: ["tee.raised.1","mid.river.cross.1","mid.plain.long.1","green.front.1"], fp: "403ba856" },

  { id: "park.4.028", place: "park", par: 4, src: "pieces", seed: 617206336, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.bunkers.left.1","green.hollow.1"], fp: "70481740" },

  { id: "park.4.029", place: "park", par: 4, src: "pieces", seed: 2960048881, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.dip.1","green.bunkers.1"], fp: "39ddbf91" },

  { id: "park.4.030", place: "park", par: 4, src: "pieces", seed: 1837814046, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","green.front.1"], fp: "4c067c57" },

  { id: "park.4.031", place: "park", par: 4, src: "pieces", seed: 2137414228, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.left.1","green.front.1"], fp: "b38d83cc" },

  { id: "park.4.032", place: "park", par: 4, src: "pieces", seed: 4256059892, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.right.1","green.bunkers.1"], fp: "9985b583" },

  { id: "park.4.033", place: "park", par: 4, src: "pieces", seed: 1330546393, level: 3, pieces: ["tee.raised.1","mid.dogleg.left.1","mid.river.right.1","green.water.1"], fp: "4eaf7586" },

  { id: "park.4.034", place: "park", par: 4, src: "pieces", seed: 2011948155, level: 4, pieces: ["tee.plain.1","mid.river.left.1","mid.bunkers.left.1","green.front.1"], fp: "dc2a74a6" },

  { id: "park.4.035", place: "park", par: 4, src: "pieces", seed: 526527054, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.plain.long.1","green.open.1"], fp: "960b49ac" },

  { id: "park.4.036", place: "park", par: 4, src: "pieces", seed: 2294608078, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.water.left.1","green.bunkers.1"], fp: "ac80a02f" },

  { id: "park.4.037", place: "park", par: 4, src: "pieces", seed: 1232069802, level: 1, pieces: ["tee.raised.1","mid.river.cross.1","mid.water.left.1","green.bunkers.1"], fp: "6767cd8e" },

  { id: "park.4.038", place: "park", par: 4, src: "pieces", seed: 3177521404, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.water.left.1","green.raised.1"], fp: "49ed2f8d" },

  { id: "park.4.039", place: "park", par: 4, src: "pieces", seed: 1240925229, level: 2, pieces: ["tee.raised.1","mid.crest.1","mid.water.carry.1","green.open.1"], fp: "750171f5" },

  { id: "park.4.040", place: "park", par: 4, src: "pieces", seed: 2408444683, level: 3, pieces: ["tee.raised.1","mid.dogleg.right.1","mid.dogleg.left.1","green.front.1"], fp: "b3d80bde" },

  { id: "park.4.041", place: "park", par: 4, src: "pieces", seed: 2574052821, level: 4, pieces: ["tee.plain.1","mid.dip.1","mid.river.right.1","green.front.1"], fp: "3bfbc8ef" },

  { id: "park.4.042", place: "park", par: 4, src: "pieces", seed: 1735671560, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.bunkers.right.1","green.hollow.1"], fp: "0021caed" },

  { id: "park.4.043", place: "park", par: 4, src: "pieces", seed: 1687569987, level: 1, pieces: ["tee.raised.1","mid.river.left.1","mid.river.right.1","green.front.1"], fp: "11172eaf" },

  { id: "park.4.044", place: "park", par: 4, src: "pieces", seed: 3635827047, level: 1, pieces: ["tee.raised.1","mid.dogleg.left.1","mid.crest.1","green.hollow.1"], fp: "d4aeb9b1" },

  { id: "park.4.045", place: "park", par: 4, src: "pieces", seed: 821975801, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.water.left.1","green.raised.1"], fp: "e8fbf8d5" },

  { id: "park.4.046", place: "park", par: 4, src: "pieces", seed: 1239149946, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dogleg.right.1","green.raised.1"], fp: "a9b58b9e" },

  { id: "park.4.048", place: "park", par: 4, src: "pieces", seed: 2834582917, level: 4, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.water.left.1","green.water.1"], fp: "0a4949fb" },

  { id: "park.4.049", place: "park", par: 4, src: "pieces", seed: 4125826353, level: 0, pieces: ["tee.raised.1","mid.dogleg.left.1","mid.dip.1","green.open.1"], fp: "a0ca86e4" },

  { id: "park.4.050", place: "park", par: 4, src: "pieces", seed: 920190690, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.bunkers.left.1","green.open.1"], fp: "9c91b9fb" },

  { id: "park.4.051", place: "park", par: 4, src: "pieces", seed: 57982069, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.crest.1","green.hollow.1"], fp: "44720695" },

  { id: "park.5.000", place: "park", par: 5, src: "pieces", seed: 3212840507, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.bunkers.left.1","mid.dogleg.left.1","green.open.1"], until: 20802, fp: "5512becb" },

  { id: "park.5.001", place: "park", par: 5, src: "pieces", seed: 4045962419, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.dogleg.left.1","mid.plain.long.1","green.open.1"], fp: "dd050a1d" },

  { id: "park.5.002", place: "park", par: 5, src: "pieces", seed: 708609669, level: 1, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.crest.1","mid.crest.1","green.raised.1"], fp: "7c1f0173" },

  { id: "park.5.003", place: "park", par: 5, src: "pieces", seed: 765969175, level: 2, pieces: ["tee.raised.1","mid.crest.1","mid.bunkers.right.1","mid.river.cross.1","green.front.1"], fp: "9e64d161" },

  { id: "park.5.004", place: "park", par: 5, src: "pieces", seed: 163769649, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.crest.1","mid.dogleg.right.1","green.front.1"], fp: "aacbfeb8" },

  { id: "park.5.005", place: "park", par: 5, src: "pieces", seed: 3871532098, level: 3, pieces: ["tee.raised.1","mid.water.left.1","mid.river.cross.1","mid.river.left.1","green.front.1"], until: 20802, fp: "02700c03" },

  { id: "park.5.006", place: "park", par: 5, src: "pieces", seed: 1846395186, level: 4, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.right.1","mid.river.left.1","green.raised.1"], fp: "547f95f0" },

  { id: "park.5.007", place: "park", par: 5, src: "pieces", seed: 1411870503, level: 0, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dogleg.right.1","mid.water.left.1","green.hollow.1"], fp: "34dbf357" },

  { id: "park.5.008", place: "park", par: 5, src: "pieces", seed: 365650720, level: 1, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.river.cross.1","mid.bunkers.right.1","green.open.1"], fp: "d4d379d7" },

  { id: "park.5.009", place: "park", par: 5, src: "pieces", seed: 2659894380, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.left.1","mid.bunkers.left.1","green.bunkers.1"], fp: "a8656ee0" },

  { id: "park.5.010", place: "park", par: 5, src: "pieces", seed: 507693848, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.river.cross.1","mid.water.left.1","green.water.1"], fp: "2bfc94a7" },

  { id: "park.5.011", place: "park", par: 5, src: "pieces", seed: 1279003223, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dogleg.left.1","mid.dogleg.right.1","green.front.1"], fp: "283aae46" },

  { id: "park.5.013", place: "park", par: 5, src: "pieces", seed: 3781789786, level: 4, pieces: ["tee.raised.1","mid.water.left.1","mid.river.right.1","mid.river.right.1","green.bunkers.1"], fp: "c398981c" },

  { id: "park.5.014", place: "park", par: 5, src: "pieces", seed: 3527252860, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.dogleg.left.1","mid.plain.long.1","green.hollow.1"], fp: "dced6108" },

  { id: "park.5.015", place: "park", par: 5, src: "pieces", seed: 2829767031, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.right.1","mid.bunkers.right.1","green.open.1"], fp: "98c7cf36" },

  { id: "park.5.016", place: "park", par: 5, src: "pieces", seed: 3657412129, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.dogleg.left.1","mid.plain.long.1","green.raised.1"], fp: "f09a19e0" },

  { id: "park.5.017", place: "park", par: 5, src: "pieces", seed: 1281646567, level: 2, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.crest.1","mid.crest.1","green.raised.1"], fp: "fc337a27" },

  { id: "park.5.018", place: "park", par: 5, src: "pieces", seed: 830718346, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.bunkers.left.1","mid.river.cross.1","green.raised.1"], fp: "043646a6" },

  { id: "park.5.019", place: "park", par: 5, src: "pieces", seed: 752779932, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.dogleg.right.1","mid.crest.1","green.bunkers.1"], fp: "8c4cedda" },

  { id: "park.5.020", place: "park", par: 5, src: "pieces", seed: 283509202, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.crest.1","mid.river.cross.1","green.front.1"], fp: "8ec17651" },

  { id: "alpine.3.000", place: "alpine", par: 3, src: "pieces", seed: 1583629147, level: 0, pieces: ["tee.short.1","mid.plain.short.1","green.hollow.1"], fp: "5d4104c7" },

  { id: "alpine.3.001", place: "alpine", par: 3, src: "pieces", seed: 2419503868, level: 1, pieces: ["tee.short.1","mid.plain.short.1","green.water.1"], fp: "fbcb6fa6" },

  { id: "alpine.3.002", place: "alpine", par: 3, src: "pieces", seed: 398001498, level: 1, pieces: ["tee.short.1","mid.dip.1","green.hollow.1"], fp: "1c167533" },

  { id: "alpine.3.003", place: "alpine", par: 3, src: "pieces", seed: 976388658, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.raised.1"], fp: "5472e778" },

  { id: "alpine.3.004", place: "alpine", par: 3, src: "pieces", seed: 1771945151, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.front.1"], fp: "33b8af94" },

  { id: "alpine.3.005", place: "alpine", par: 3, src: "pieces", seed: 2001994480, level: 3, pieces: ["tee.short.1","mid.water.carry.1","green.front.1"], until: 20802, fp: "7269013f" },

  { id: "alpine.3.006", place: "alpine", par: 3, src: "pieces", seed: 3814019017, level: 4, pieces: ["tee.raised.short.1","mid.water.carry.1","green.water.1"], fp: "77f5ee04" },

  { id: "alpine.3.007", place: "alpine", par: 3, src: "pieces", seed: 3902311374, level: 0, pieces: ["tee.plain.1","mid.water.carry.1","green.open.1"], fp: "21342428" },

  { id: "alpine.3.008", place: "alpine", par: 3, src: "pieces", seed: 1697592332, level: 1, pieces: ["tee.short.1","mid.plain.short.1","green.bunkers.1"], fp: "b6ba96a6" },

  { id: "alpine.3.009", place: "alpine", par: 3, src: "pieces", seed: 1493822485, level: 1, pieces: ["tee.raised.short.1","mid.plain.short.1","green.hollow.1"], fp: "9769e903" },

  { id: "alpine.3.010", place: "alpine", par: 3, src: "pieces", seed: 1251800042, level: 2, pieces: ["tee.short.1","mid.plain.short.1","green.bunkers.1"], fp: "a7350a69" },

  { id: "alpine.3.011", place: "alpine", par: 3, src: "pieces", seed: 3490352782, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], fp: "c181c3e0" },

  { id: "alpine.3.012", place: "alpine", par: 3, src: "pieces", seed: 3503706149, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","green.front.1"], fp: "9ba2c042" },

  { id: "alpine.3.013", place: "alpine", par: 3, src: "pieces", seed: 1258704187, level: 4, pieces: ["tee.raised.short.1","mid.water.carry.1","green.water.1"], fp: "1fe35628" },

  { id: "alpine.3.014", place: "alpine", par: 3, src: "pieces", seed: 2143535520, level: 0, pieces: ["tee.raised.short.1","mid.river.cross.1","green.raised.1"], fp: "4822a789" },

  { id: "alpine.3.015", place: "alpine", par: 3, src: "pieces", seed: 815762131, level: 1, pieces: ["tee.short.1","mid.water.carry.1","green.front.1"], fp: "c8bd9fe6" },

  { id: "alpine.3.016", place: "alpine", par: 3, src: "pieces", seed: 2835911597, level: 1, pieces: ["tee.raised.short.1","mid.river.cross.1","green.bunkers.1"], fp: "2a1535c7" },

  { id: "alpine.3.017", place: "alpine", par: 3, src: "pieces", seed: 4200963504, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.hollow.1"], fp: "2750536b" },

  { id: "alpine.3.018", place: "alpine", par: 3, src: "pieces", seed: 1424279992, level: 2, pieces: ["tee.short.1","mid.river.cross.1","green.bunkers.1"], fp: "54ef46b1" },

  { id: "alpine.3.019", place: "alpine", par: 3, src: "pieces", seed: 3192294088, level: 3, pieces: ["tee.short.1","mid.river.cross.1","green.raised.1"], fp: "93b9bb55" },

  { id: "alpine.4.000", place: "alpine", par: 4, src: "pieces", seed: 3376460122, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.plain.long.1","green.hollow.1"], fp: "d42aee26" },

  { id: "alpine.4.001", place: "alpine", par: 4, src: "pieces", seed: 656275764, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.bunkers.left.1","green.hollow.1"], fp: "b962ed99" },

  { id: "alpine.4.002", place: "alpine", par: 4, src: "pieces", seed: 1002362197, level: 1, pieces: ["tee.raised.1","mid.plain.long.1","mid.dogleg.left.1","green.front.1"], fp: "53144be3" },

  { id: "alpine.4.004", place: "alpine", par: 4, src: "pieces", seed: 4129791412, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dogleg.left.1","green.front.1"], fp: "603ec48f" },

  { id: "alpine.4.005", place: "alpine", par: 4, src: "pieces", seed: 3189049298, level: 3, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.left.1","green.raised.1"], fp: "a5d25ba5" },

  { id: "alpine.4.006", place: "alpine", par: 4, src: "pieces", seed: 1325678401, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.river.cross.1","green.water.1"], fp: "6d315f48" },

  { id: "alpine.4.007", place: "alpine", par: 4, src: "pieces", seed: 4136927827, level: 0, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.plain.long.1","green.front.1"], fp: "92ebcf77" },

  { id: "alpine.4.008", place: "alpine", par: 4, src: "pieces", seed: 3333935001, level: 1, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.bunkers.right.1","green.bunkers.1"], fp: "075152b5" },

  { id: "alpine.4.009", place: "alpine", par: 4, src: "pieces", seed: 1076974383, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.bunkers.right.1","green.open.1"], fp: "be61f0b3" },

  { id: "alpine.4.010", place: "alpine", par: 4, src: "pieces", seed: 3564198700, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.left.1","green.raised.1"], fp: "3acbae52" },

  { id: "alpine.4.011", place: "alpine", par: 4, src: "pieces", seed: 2618461078, level: 2, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dip.1","green.raised.1"], fp: "bdbc168d" },

  { id: "alpine.4.012", place: "alpine", par: 4, src: "pieces", seed: 3660655230, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","green.front.1"], fp: "eddc9975" },

  { id: "alpine.4.013", place: "alpine", par: 4, src: "pieces", seed: 1567084800, level: 4, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.water.carry.1","green.water.1"], fp: "0ddc9cf0" },

  { id: "alpine.4.014", place: "alpine", par: 4, src: "pieces", seed: 860748872, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.bunkers.left.1","green.hollow.1"], fp: "2f9fad1d" },

  { id: "alpine.4.015", place: "alpine", par: 4, src: "pieces", seed: 2490699295, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.bunkers.left.1","green.bunkers.1"], fp: "b21ec7b2" },

  { id: "alpine.4.016", place: "alpine", par: 4, src: "pieces", seed: 94944529, level: 1, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.plain.long.1","green.open.1"], fp: "cec7755c" },

  { id: "alpine.4.017", place: "alpine", par: 4, src: "pieces", seed: 3470579677, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.dogleg.left.1","green.bunkers.1"], fp: "2c81aed6" },

  { id: "alpine.4.018", place: "alpine", par: 4, src: "pieces", seed: 766926700, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","green.front.1"], fp: "ab2792ee" },

  { id: "alpine.4.019", place: "alpine", par: 4, src: "pieces", seed: 1165350085, level: 3, pieces: ["tee.plain.1","mid.water.left.1","mid.dogleg.left.1","green.raised.1"], until: 20802, fp: "d52bf8bd" },

  { id: "alpine.4.020", place: "alpine", par: 4, src: "pieces", seed: 4121556474, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.bunkers.left.1","green.bunkers.1"], fp: "45ae1c24" },

  { id: "alpine.4.021", place: "alpine", par: 4, src: "pieces", seed: 337195624, level: 0, pieces: ["tee.raised.1","mid.dogleg.left.1","mid.river.left.1","green.open.1"], fp: "3c4668f1" },

  { id: "alpine.4.022", place: "alpine", par: 4, src: "pieces", seed: 2544216294, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.water.carry.1","green.water.1"], fp: "ad8350f7" },

  { id: "alpine.4.023", place: "alpine", par: 4, src: "pieces", seed: 2641883693, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.dip.1","green.open.1"], fp: "b2f2e96b" },

  { id: "alpine.4.024", place: "alpine", par: 4, src: "pieces", seed: 2048503786, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.left.1","green.raised.1"], fp: "c1cca268" },

  { id: "alpine.4.025", place: "alpine", par: 4, src: "pieces", seed: 2895967583, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.crest.1","green.raised.1"], fp: "735d3230" },

  { id: "alpine.4.027", place: "alpine", par: 4, src: "pieces", seed: 3605142915, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.river.right.1","green.bunkers.1"], fp: "d0a3bb60" },

  { id: "alpine.4.028", place: "alpine", par: 4, src: "pieces", seed: 725771381, level: 0, pieces: ["tee.plain.1","mid.river.cross.1","mid.crest.1","green.water.1"], fp: "52d5fe82" },

  { id: "alpine.4.029", place: "alpine", par: 4, src: "pieces", seed: 3015027409, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.dip.1","green.open.1"], fp: "64457560" },

  { id: "alpine.4.030", place: "alpine", par: 4, src: "pieces", seed: 3884768483, level: 1, pieces: ["tee.plain.1","mid.dogleg.left.1","mid.dip.1","green.raised.1"], fp: "17ff42e3" },

  { id: "alpine.4.031", place: "alpine", par: 4, src: "pieces", seed: 2966092658, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.crest.1","green.raised.1"], fp: "5ca7b74f" },

  { id: "alpine.4.032", place: "alpine", par: 4, src: "pieces", seed: 3223161982, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.bunkers.right.1","green.hollow.1"], fp: "78e0abc1" },

  { id: "alpine.4.033", place: "alpine", par: 4, src: "pieces", seed: 270976508, level: 3, pieces: ["tee.raised.1","mid.river.right.1","mid.water.carry.1","green.open.1"], fp: "1d4fae3d" },

  { id: "alpine.4.035", place: "alpine", par: 4, src: "pieces", seed: 468523394, level: 0, pieces: ["tee.plain.1","mid.water.carry.1","mid.plain.long.1","green.open.1"], fp: "024d8587" },

  { id: "alpine.4.036", place: "alpine", par: 4, src: "pieces", seed: 3799557596, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.river.left.1","green.bunkers.1"], fp: "7de0feaa" },

  { id: "alpine.4.037", place: "alpine", par: 4, src: "pieces", seed: 1603224167, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.river.cross.1","green.bunkers.1"], fp: "4785247a" },

  { id: "alpine.4.038", place: "alpine", par: 4, src: "pieces", seed: 794423478, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.dogleg.left.1","green.front.1"], fp: "5f6a80c5" },

  { id: "alpine.4.039", place: "alpine", par: 4, src: "pieces", seed: 1778196567, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.water.carry.1","green.open.1"], fp: "cfcc3671" },

  { id: "alpine.4.040", place: "alpine", par: 4, src: "pieces", seed: 874864763, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.dogleg.left.1","green.bunkers.1"], fp: "a99afb28" },

  { id: "alpine.4.041", place: "alpine", par: 4, src: "pieces", seed: 2828290970, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.river.right.1","green.water.1"], fp: "91c22ce8" },

  { id: "alpine.4.042", place: "alpine", par: 4, src: "pieces", seed: 1260344019, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.river.right.1","green.water.1"], fp: "6ca7151b" },

  { id: "alpine.4.043", place: "alpine", par: 4, src: "pieces", seed: 3535663831, level: 1, pieces: ["tee.raised.1","mid.bunkers.left.1","mid.dogleg.right.1","green.bunkers.1"], fp: "5434e688" },

  { id: "alpine.4.044", place: "alpine", par: 4, src: "pieces", seed: 1666419550, level: 1, pieces: ["tee.plain.1","mid.river.right.1","mid.bunkers.right.1","green.raised.1"], fp: "599a3a0e" },

  { id: "alpine.4.045", place: "alpine", par: 4, src: "pieces", seed: 3800940794, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.dogleg.left.1","green.water.1"], fp: "6c77158f" },

  { id: "alpine.4.046", place: "alpine", par: 4, src: "pieces", seed: 1776888, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.dogleg.right.1","green.raised.1"], fp: "f410aa12" },

  { id: "alpine.4.047", place: "alpine", par: 4, src: "pieces", seed: 2716627655, level: 3, pieces: ["tee.plain.1","mid.river.right.1","mid.dogleg.right.1","green.raised.1"], until: 20802, fp: "2ec747cf" },

  { id: "alpine.4.048", place: "alpine", par: 4, src: "pieces", seed: 657151654, level: 4, pieces: ["tee.raised.1","mid.dip.1","mid.dogleg.right.1","green.front.1"], fp: "e87d73e3" },

  { id: "alpine.4.049", place: "alpine", par: 4, src: "pieces", seed: 532987973, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.water.carry.1","green.hollow.1"], fp: "62c67c8b" },

  { id: "alpine.4.050", place: "alpine", par: 4, src: "pieces", seed: 3500157079, level: 1, pieces: ["tee.plain.1","mid.dip.1","mid.plain.long.1","green.open.1"], fp: "f4e6e02d" },

  { id: "alpine.4.051", place: "alpine", par: 4, src: "pieces", seed: 2840429318, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.river.cross.1","green.hollow.1"], fp: "54d55913" },

  { id: "alpine.4.052", place: "alpine", par: 4, src: "pieces", seed: 2705700545, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dogleg.left.1","green.hollow.1"], fp: "8102dee5" },

  { id: "alpine.5.002", place: "alpine", par: 5, src: "pieces", seed: 2027436931, level: 1, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.dip.1","mid.bunkers.right.1","green.raised.1"], fp: "8fbbc192" },

  { id: "alpine.5.005", place: "alpine", par: 5, src: "pieces", seed: 4162768233, level: 3, pieces: ["tee.plain.1","mid.river.left.1","mid.water.left.1","mid.dogleg.right.1","green.front.1"], fp: "f1b766c9" },

  { id: "alpine.5.006", place: "alpine", par: 5, src: "pieces", seed: 472019912, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.river.right.1","mid.dip.1","green.bunkers.1"], fp: "221e008e" },

  { id: "alpine.5.009", place: "alpine", par: 5, src: "pieces", seed: 3087179141, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.water.left.1","mid.bunkers.right.1","green.front.1"], until: 20802, fp: "b260231c" },

  { id: "alpine.5.011", place: "alpine", par: 5, src: "pieces", seed: 4008503479, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","mid.crest.1","green.water.1"], until: 20802, fp: "fd2a0e95" },

  { id: "alpine.5.012", place: "alpine", par: 5, src: "pieces", seed: 225247936, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.dip.1","mid.dogleg.left.1","green.hollow.1"], fp: "189eed8f" },

  { id: "alpine.5.017", place: "alpine", par: 5, src: "pieces", seed: 1536310253, level: 2, pieces: ["tee.plain.1","mid.bunkers.right.1","mid.water.left.1","mid.water.left.1","green.bunkers.1"], fp: "b2a2697a" },

  { id: "alpine.5.019", place: "alpine", par: 5, src: "pieces", seed: 3970752917, level: 3, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.river.cross.1","mid.dogleg.left.1","green.raised.1"], fp: "086c42b6" },

  { id: "alpine.5.020", place: "alpine", par: 5, src: "pieces", seed: 3874963394, level: 4, pieces: ["tee.plain.1","mid.river.left.1","mid.river.right.1","mid.river.right.1","green.raised.1"], fp: "62bd0dbf" },

  { id: "alpine.5.021", place: "alpine", par: 5, src: "pieces", seed: 2286521879, level: 0, pieces: ["tee.plain.1","mid.plain.long.1","mid.crest.1","mid.river.left.1","green.hollow.1"], fp: "10542d14" },

  { id: "alpine.5.023", place: "alpine", par: 5, src: "pieces", seed: 1820973244, level: 1, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.bunkers.right.1","mid.bunkers.right.1","green.water.1"], until: 20802, fp: "a164c7c3" },

  { id: "alpine.5.024", place: "alpine", par: 5, src: "pieces", seed: 2033483769, level: 2, pieces: ["tee.plain.1","mid.river.left.1","mid.river.cross.1","mid.dip.1","green.front.1"], fp: "da3a0e06" },

  { id: "alpine.5.025", place: "alpine", par: 5, src: "pieces", seed: 2980204681, level: 2, pieces: ["tee.plain.1","mid.crest.1","mid.dogleg.left.1","mid.dip.1","green.open.1"], until: 20802, fp: "132500c4" },

  { id: "alpine.5.026", place: "alpine", par: 5, src: "pieces", seed: 2136290569, level: 3, pieces: ["tee.plain.1","mid.dogleg.right.1","mid.dogleg.left.1","mid.bunkers.left.1","green.raised.1"], fp: "6bdfc833" },

  { id: "alpine.5.027", place: "alpine", par: 5, src: "pieces", seed: 524141973, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.river.left.1","mid.dip.1","green.front.1"], fp: "13923c93" },

  { id: "alpine.5.029", place: "alpine", par: 5, src: "pieces", seed: 1262677949, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.bunkers.left.1","mid.river.cross.1","green.raised.1"], fp: "fbc22320" },

  { id: "alpine.5.031", place: "alpine", par: 5, src: "pieces", seed: 3929901892, level: 2, pieces: ["tee.plain.1","mid.bunkers.left.1","mid.dip.1","mid.dogleg.left.1","green.hollow.1"], until: 20802, fp: "cad4ddd1" },

  { id: "alpine.5.032", place: "alpine", par: 5, src: "pieces", seed: 3695584589, level: 2, pieces: ["tee.raised.1","mid.crest.1","mid.water.left.1","mid.water.left.1","green.front.1"], fp: "1ea1aeec" },

  { id: "alpine.5.033", place: "alpine", par: 5, src: "pieces", seed: 2389590640, level: 3, pieces: ["tee.plain.1","mid.crest.1","mid.dogleg.left.1","mid.dogleg.right.1","green.water.1"], until: 20802, fp: "7fe86abf" },

  { id: "alpine.5.034", place: "alpine", par: 5, src: "pieces", seed: 3671501359, level: 4, pieces: ["tee.raised.1","mid.river.right.1","mid.river.left.1","mid.river.right.1","green.water.1"], fp: "94bb0c37" },

  { id: "fens.3.000", place: "fens", par: 3, src: "pieces", seed: 3363813567, level: 0, pieces: ["tee.plain.1","mid.plain.short.1","green.hollow.1"], fp: "b11c8039" },

  { id: "fens.3.001", place: "fens", par: 3, src: "pieces", seed: 379822390, level: 1, pieces: ["tee.short.1","mid.river.cross.1","green.water.1"], fp: "203ea09e" },

  { id: "fens.3.002", place: "fens", par: 3, src: "pieces", seed: 3756072582, level: 1, pieces: ["tee.short.1","mid.water.carry.1","green.open.1"], fp: "7f45a4e9" },

  { id: "fens.3.003", place: "fens", par: 3, src: "pieces", seed: 3819524540, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.water.1"], fp: "e3f98170" },

  { id: "fens.3.004", place: "fens", par: 3, src: "pieces", seed: 2592482122, level: 2, pieces: ["tee.short.1","mid.water.carry.1","green.water.1"], fp: "03b621b2" },

  { id: "fens.3.005", place: "fens", par: 3, src: "pieces", seed: 2793844928, level: 3, pieces: ["tee.raised.short.1","mid.river.cross.1","green.hollow.1"], fp: "1dee6488" },

  { id: "fens.3.006", place: "fens", par: 3, src: "pieces", seed: 2345148588, level: 4, pieces: ["tee.raised.short.1","mid.river.cross.1","green.water.1"], fp: "1b9d7d07" },

  { id: "fens.3.007", place: "fens", par: 3, src: "pieces", seed: 1320588800, level: 0, pieces: ["tee.short.1","mid.dip.1","green.open.1"], fp: "33808a52" },

  { id: "fens.3.008", place: "fens", par: 3, src: "pieces", seed: 22361946, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","green.hollow.1"], fp: "430a3781" },

  { id: "fens.3.009", place: "fens", par: 3, src: "pieces", seed: 1585173623, level: 1, pieces: ["tee.raised.short.1","mid.river.cross.1","green.water.1"], fp: "08ac1eef" },

  { id: "fens.3.010", place: "fens", par: 3, src: "pieces", seed: 274745350, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], fp: "db12e668" },

  { id: "fens.3.011", place: "fens", par: 3, src: "pieces", seed: 3356804199, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","green.water.1"], fp: "4ac1823c" },

  { id: "fens.3.014", place: "fens", par: 3, src: "pieces", seed: 3067104423, level: 0, pieces: ["tee.short.1","mid.water.carry.1","green.hollow.1"], fp: "0094fb9c" },

  { id: "fens.3.015", place: "fens", par: 3, src: "pieces", seed: 631183012, level: 1, pieces: ["tee.raised.short.1","mid.plain.short.1","green.hollow.1"], fp: "5a427e51" },

  { id: "fens.3.016", place: "fens", par: 3, src: "pieces", seed: 1555913748, level: 1, pieces: ["tee.short.1","mid.river.cross.1","green.hollow.1"], fp: "a7db1c7a" },

  { id: "fens.3.018", place: "fens", par: 3, src: "pieces", seed: 2918115665, level: 2, pieces: ["tee.raised.short.1","mid.water.carry.1","green.water.1"], fp: "9eba9cfc" },

  { id: "fens.3.019", place: "fens", par: 3, src: "pieces", seed: 3295216306, level: 3, pieces: ["tee.short.1","mid.river.cross.1","green.water.1"], fp: "9228bda0" },

  { id: "fens.3.020", place: "fens", par: 3, src: "pieces", seed: 3193712020, level: 4, pieces: ["tee.raised.short.1","mid.water.carry.1","green.water.1"], fp: "8b30f0a1" },

  { id: "fens.3.021", place: "fens", par: 3, src: "pieces", seed: 4281659267, level: 0, pieces: ["tee.short.1","mid.water.carry.1","green.hollow.1"], fp: "02da7dbc" },

  { id: "fens.3.023", place: "fens", par: 3, src: "pieces", seed: 2505558830, level: 1, pieces: ["tee.plain.1","mid.plain.short.1","green.open.1"], fp: "2d97ebae" },

  { id: "fens.4.000", place: "fens", par: 4, src: "pieces", seed: 2982686530, level: 0, pieces: ["tee.raised.1","mid.river.right.1","mid.crest.1","green.open.1"], fp: "ee7da667" },

  { id: "fens.4.001", place: "fens", par: 4, src: "pieces", seed: 2623267180, level: 1, pieces: ["tee.plain.1","mid.river.left.1","mid.dip.1","green.open.1"], fp: "358412ca" },

  { id: "fens.4.002", place: "fens", par: 4, src: "pieces", seed: 1122555458, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.water.carry.1","green.water.1"], fp: "61766199" },

  { id: "fens.4.003", place: "fens", par: 4, src: "pieces", seed: 2632817928, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.water.carry.1","green.water.1"], fp: "99d626ec" },

  { id: "fens.4.004", place: "fens", par: 4, src: "pieces", seed: 3195537007, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.water.left.1","green.water.1"], fp: "1b4c1040" },

  { id: "fens.4.005", place: "fens", par: 4, src: "pieces", seed: 1269458077, level: 3, pieces: ["tee.plain.1","mid.river.right.1","mid.river.left.1","green.water.1"], fp: "0798edad" },

  { id: "fens.4.006", place: "fens", par: 4, src: "pieces", seed: 3292872972, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.water.carry.1","green.water.1"], fp: "8c605f81" },

  { id: "fens.4.007", place: "fens", par: 4, src: "pieces", seed: 1788158572, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.dip.1","green.hollow.1"], fp: "474fa8a5" },

  { id: "fens.4.008", place: "fens", par: 4, src: "pieces", seed: 3808220318, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.crest.1","green.open.1"], fp: "cb3a0725" },

  { id: "fens.4.009", place: "fens", par: 4, src: "pieces", seed: 198282206, level: 1, pieces: ["tee.raised.1","mid.water.carry.1","mid.water.carry.1","green.hollow.1"], fp: "470a5804" },

  { id: "fens.4.011", place: "fens", par: 4, src: "pieces", seed: 3074122739, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.crest.1","green.hollow.1"], fp: "9622cc0b" },

  { id: "fens.4.012", place: "fens", par: 4, src: "pieces", seed: 3028789966, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.left.1","green.water.1"], fp: "68f29dec" },

  { id: "fens.4.013", place: "fens", par: 4, src: "pieces", seed: 581494249, level: 4, pieces: ["tee.plain.1","mid.river.left.1","mid.river.left.1","green.water.1"], until: 20802, fp: "14a0dec1" },

  { id: "fens.4.014", place: "fens", par: 4, src: "pieces", seed: 3671063222, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.river.cross.1","green.hollow.1"], fp: "583857c1" },

  { id: "fens.4.015", place: "fens", par: 4, src: "pieces", seed: 2495119668, level: 1, pieces: ["tee.plain.1","mid.water.left.1","mid.river.right.1","green.hollow.1"], fp: "b26eee5a" },

  { id: "fens.4.016", place: "fens", par: 4, src: "pieces", seed: 1971524022, level: 1, pieces: ["tee.raised.1","mid.river.cross.1","mid.crest.1","green.water.1"], fp: "b18b7681" },

  { id: "fens.4.017", place: "fens", par: 4, src: "pieces", seed: 532144744, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.crest.1","green.open.1"], fp: "3711d504" },

  { id: "fens.4.018", place: "fens", par: 4, src: "pieces", seed: 2758899647, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.dip.1","green.water.1"], fp: "6bbd96ac" },

  { id: "fens.4.019", place: "fens", par: 4, src: "pieces", seed: 1409279091, level: 3, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.carry.1","green.water.1"], fp: "0fc09984" },

  { id: "fens.4.020", place: "fens", par: 4, src: "pieces", seed: 3061189161, level: 4, pieces: ["tee.plain.1","mid.water.carry.1","mid.river.left.1","green.water.1"], fp: "c8ec131e" },

  { id: "fens.4.021", place: "fens", par: 4, src: "pieces", seed: 2593388958, level: 0, pieces: ["tee.plain.1","mid.dip.1","mid.water.left.1","green.water.1"], fp: "2642a2ce" },

  { id: "fens.4.022", place: "fens", par: 4, src: "pieces", seed: 3449278134, level: 1, pieces: ["tee.plain.1","mid.river.right.1","mid.river.left.1","green.water.1"], fp: "060b169e" },

  { id: "fens.4.023", place: "fens", par: 4, src: "pieces", seed: 542507583, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.left.1","green.hollow.1"], fp: "0eb2a6ae" },

  { id: "fens.4.025", place: "fens", par: 4, src: "pieces", seed: 2317774074, level: 2, pieces: ["tee.raised.1","mid.river.cross.1","mid.water.carry.1","green.hollow.1"], fp: "6f8c49d2" },

  { id: "fens.4.026", place: "fens", par: 4, src: "pieces", seed: 1460286498, level: 3, pieces: ["tee.plain.1","mid.water.left.1","mid.river.cross.1","green.water.1"], fp: "d86fa443" },

  { id: "fens.4.027", place: "fens", par: 4, src: "pieces", seed: 2691684197, level: 4, pieces: ["tee.plain.1","mid.river.right.1","mid.river.cross.1","green.water.1"], fp: "6327bba8" },

  { id: "fens.4.028", place: "fens", par: 4, src: "pieces", seed: 3624387142, level: 0, pieces: ["tee.raised.1","mid.river.right.1","mid.river.cross.1","green.water.1"], fp: "5863e356" },

  { id: "fens.4.029", place: "fens", par: 4, src: "pieces", seed: 1836111342, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","green.open.1"], fp: "c3169933" },

  { id: "fens.4.030", place: "fens", par: 4, src: "pieces", seed: 2188458593, level: 1, pieces: ["tee.raised.1","mid.water.carry.1","mid.water.left.1","green.water.1"], fp: "9bee7a1a" },

  { id: "fens.4.031", place: "fens", par: 4, src: "pieces", seed: 1534102572, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","green.water.1"], fp: "fb6bb8c5" },

  { id: "fens.4.032", place: "fens", par: 4, src: "pieces", seed: 3179582703, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","green.water.1"], fp: "33b9910c" },

  { id: "fens.4.033", place: "fens", par: 4, src: "pieces", seed: 3230629943, level: 3, pieces: ["tee.raised.1","mid.river.cross.1","mid.water.carry.1","green.water.1"], fp: "d5665088" },

  { id: "fens.4.034", place: "fens", par: 4, src: "pieces", seed: 2735726532, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.water.left.1","green.water.1"], fp: "e1c2894c" },

  { id: "fens.4.035", place: "fens", par: 4, src: "pieces", seed: 888907184, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.water.carry.1","green.hollow.1"], fp: "f3ac15ce" },

  { id: "fens.4.036", place: "fens", par: 4, src: "pieces", seed: 1440523824, level: 1, pieces: ["tee.plain.1","mid.river.cross.1","mid.dip.1","green.water.1"], fp: "3a9eaefa" },

  { id: "fens.4.037", place: "fens", par: 4, src: "pieces", seed: 1417518241, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.dip.1","green.open.1"], fp: "86670a0b" },

  { id: "fens.4.038", place: "fens", par: 4, src: "pieces", seed: 1588106911, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.left.1","green.water.1"], fp: "dd53ad0f" },

  { id: "fens.4.039", place: "fens", par: 4, src: "pieces", seed: 1613490924, level: 2, pieces: ["tee.raised.1","mid.river.cross.1","mid.crest.1","green.water.1"], fp: "e549d3d6" },

  { id: "fens.4.040", place: "fens", par: 4, src: "pieces", seed: 1007639953, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.carry.1","green.water.1"], until: 20802, fp: "1dbd8851" },

  { id: "fens.4.041", place: "fens", par: 4, src: "pieces", seed: 2087422441, level: 4, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","green.water.1"], fp: "38092d26" },

  { id: "fens.4.042", place: "fens", par: 4, src: "pieces", seed: 660589445, level: 0, pieces: ["tee.raised.1","mid.water.left.1","mid.water.carry.1","green.open.1"], fp: "fb1c8ab9" },

  { id: "fens.4.043", place: "fens", par: 4, src: "pieces", seed: 316163856, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.river.cross.1","green.hollow.1"], fp: "8a9fc2b5" },

  { id: "fens.4.044", place: "fens", par: 4, src: "pieces", seed: 1800571181, level: 1, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.open.1"], fp: "3ae8d323" },

  { id: "fens.4.045", place: "fens", par: 4, src: "pieces", seed: 183929050, level: 2, pieces: ["tee.plain.1","mid.water.carry.1","mid.water.carry.1","green.open.1"], fp: "76c613f8" },

  { id: "fens.4.046", place: "fens", par: 4, src: "pieces", seed: 1712934156, level: 2, pieces: ["tee.plain.1","mid.dip.1","mid.river.cross.1","green.open.1"], fp: "8f0e6ed2" },

  { id: "fens.4.047", place: "fens", par: 4, src: "pieces", seed: 1787486369, level: 3, pieces: ["tee.plain.1","mid.water.left.1","mid.river.left.1","green.water.1"], fp: "3908c058" },

  { id: "fens.4.048", place: "fens", par: 4, src: "pieces", seed: 390406441, level: 4, pieces: ["tee.plain.1","mid.water.left.1","mid.river.left.1","green.water.1"], fp: "a36eaa97" },

  { id: "fens.4.049", place: "fens", par: 4, src: "pieces", seed: 420145295, level: 0, pieces: ["tee.raised.1","mid.dip.1","mid.plain.long.1","green.open.1"], fp: "7513ef50" },

  { id: "fens.4.050", place: "fens", par: 4, src: "pieces", seed: 1146883428, level: 1, pieces: ["tee.raised.1","mid.crest.1","mid.water.left.1","green.water.1"], fp: "fe44e221" },

  { id: "fens.4.051", place: "fens", par: 4, src: "pieces", seed: 1743183019, level: 1, pieces: ["tee.plain.1","mid.water.carry.1","mid.dip.1","green.hollow.1"], fp: "89b19499" },

  { id: "fens.5.000", place: "fens", par: 5, src: "pieces", seed: 3247914877, level: 0, pieces: ["tee.plain.1","mid.crest.1","mid.plain.long.1","mid.crest.1","green.hollow.1"], fp: "eb4f6793" },

  { id: "fens.5.001", place: "fens", par: 5, src: "pieces", seed: 2835768230, level: 1, pieces: ["tee.raised.1","mid.river.cross.1","mid.plain.long.1","mid.plain.long.1","green.open.1"], fp: "0fe5a702" },

  { id: "fens.5.002", place: "fens", par: 5, src: "pieces", seed: 1572593268, level: 1, pieces: ["tee.raised.1","mid.water.left.1","mid.plain.long.1","mid.river.cross.1","green.open.1"], fp: "a88255fd" },

  { id: "fens.5.003", place: "fens", par: 5, src: "pieces", seed: 2288140886, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","mid.water.left.1","green.water.1"], fp: "d37308db" },

  { id: "fens.5.004", place: "fens", par: 5, src: "pieces", seed: 911548300, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.river.right.1","mid.water.left.1","green.water.1"], fp: "4c5b3598" },

  { id: "fens.5.005", place: "fens", par: 5, src: "pieces", seed: 1123583362, level: 3, pieces: ["tee.plain.1","mid.river.cross.1","mid.water.left.1","mid.river.left.1","green.water.1"], fp: "5aae681b" },

  { id: "fens.5.006", place: "fens", par: 5, src: "pieces", seed: 1448867982, level: 4, pieces: ["tee.raised.1","mid.river.left.1","mid.river.left.1","mid.river.left.1","green.water.1"], fp: "b2862e49" },

  { id: "fens.5.007", place: "fens", par: 5, src: "pieces", seed: 2756224630, level: 0, pieces: ["tee.raised.1","mid.river.right.1","mid.river.left.1","mid.river.left.1","green.open.1"], fp: "b79b5d5d" },

  { id: "fens.5.008", place: "fens", par: 5, src: "pieces", seed: 248719173, level: 1, pieces: ["tee.raised.1","mid.water.left.1","mid.water.left.1","mid.river.cross.1","green.water.1"], fp: "3ec7be78" },

  { id: "fens.5.011", place: "fens", par: 5, src: "pieces", seed: 1026144778, level: 2, pieces: ["tee.plain.1","mid.river.left.1","mid.water.left.1","mid.river.cross.1","green.water.1"], fp: "f5a0785d" },

  { id: "fens.5.012", place: "fens", par: 5, src: "pieces", seed: 1089822518, level: 3, pieces: ["tee.raised.1","mid.river.cross.1","mid.river.cross.1","mid.river.cross.1","green.water.1"], until: 20802, fp: "265b8cf8" },

  { id: "fens.5.013", place: "fens", par: 5, src: "pieces", seed: 3052149579, level: 4, pieces: ["tee.plain.1","mid.water.left.1","mid.river.right.1","mid.river.left.1","green.water.1"], fp: "f4026fc4" },

  { id: "fens.5.014", place: "fens", par: 5, src: "pieces", seed: 2123519381, level: 0, pieces: ["tee.raised.1","mid.plain.long.1","mid.river.right.1","mid.plain.long.1","green.water.1"], fp: "1f70cd81" },

  { id: "fens.5.016", place: "fens", par: 5, src: "pieces", seed: 2989065027, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.river.cross.1","mid.river.right.1","green.open.1"], fp: "5d7047d2" },

  { id: "fens.5.017", place: "fens", par: 5, src: "pieces", seed: 3007280587, level: 2, pieces: ["tee.plain.1","mid.river.left.1","mid.water.left.1","mid.water.left.1","green.open.1"], fp: "668c1ea5" },

  { id: "fens.5.018", place: "fens", par: 5, src: "pieces", seed: 1369586168, level: 2, pieces: ["tee.plain.1","mid.water.left.1","mid.water.left.1","mid.water.left.1","green.open.1"], fp: "a5dc2f5b" },

  { id: "fens.5.019", place: "fens", par: 5, src: "pieces", seed: 1883490589, level: 3, pieces: ["tee.raised.1","mid.water.left.1","mid.river.cross.1","mid.river.cross.1","green.water.1"], fp: "ee832c84" },

  { id: "fens.5.020", place: "fens", par: 5, src: "pieces", seed: 3959929068, level: 4, pieces: ["tee.plain.1","mid.water.left.1","mid.river.right.1","mid.river.left.1","green.water.1"], fp: "56770bf0" },

  { id: "fens.5.023", place: "fens", par: 5, src: "pieces", seed: 1291984526, level: 1, pieces: ["tee.plain.1","mid.crest.1","mid.water.left.1","mid.river.cross.1","green.water.1"], fp: "68bb65ea" },

  { id: "fens.5.024", place: "fens", par: 5, src: "pieces", seed: 1063631897, level: 2, pieces: ["tee.plain.1","mid.river.cross.1","mid.river.cross.1","mid.crest.1","green.hollow.1"], fp: "1a9c03e3" },

































































































































































































































































































  { id: "woods.3.pond.00", place: "woods", par: 3, src: "woods.pond", seed: 3913093332, level: 0, from: 20803, fp: "4dde4974" },
  { id: "woods.3.pond.01", place: "woods", par: 3, src: "woods.pond", seed: 1392375600, level: 1, from: 20803, fp: "d0630169" },
  { id: "woods.3.pond.02", place: "woods", par: 3, src: "woods.pond", seed: 3521306877, level: 1, from: 20803, fp: "05911b86" },
  { id: "woods.3.pond.03", place: "woods", par: 3, src: "woods.pond", seed: 3795898657, level: 2, from: 20803, fp: "4af31db2" },
  { id: "woods.3.chute.00", place: "woods", par: 3, src: "woods.chute", seed: 3097353001, level: 0, from: 20803, fp: "0d50a1c7" },
  { id: "woods.3.chute.01", place: "woods", par: 3, src: "woods.chute", seed: 766557010, level: 1, from: 20803, fp: "80bb5755" },
  { id: "woods.3.chute.02", place: "woods", par: 3, src: "woods.chute", seed: 2515234332, level: 1, from: 20803, fp: "67b109a8" },
  { id: "woods.3.chute.03", place: "woods", par: 3, src: "woods.chute", seed: 2158922600, level: 2, from: 20803, fp: "a0c3e684" },
  { id: "woods.4.bend.00", place: "woods", par: 4, src: "woods.bend", seed: 3564265819, level: 0, from: 20803, fp: "375eca7a" },
  { id: "woods.4.bend.01", place: "woods", par: 4, src: "woods.bend", seed: 3091640146, level: 1, from: 20803, fp: "f996f367" },
  { id: "woods.4.bend.02", place: "woods", par: 4, src: "woods.bend", seed: 1389923789, level: 1, from: 20803, fp: "c9fb9348" },
  { id: "woods.4.bend.03", place: "woods", par: 4, src: "woods.bend", seed: 427918634, level: 2, from: 20803, fp: "4e6a08a2" },
  { id: "woods.4.ess.00", place: "woods", par: 4, src: "woods.ess", seed: 4153574696, level: 0, from: 20803, fp: "f7f90b33" },
  { id: "woods.4.ess.01", place: "woods", par: 4, src: "woods.ess", seed: 3519655933, level: 1, from: 20803, fp: "32dfe0a4" },
  { id: "woods.4.ess.02", place: "woods", par: 4, src: "woods.ess", seed: 824187255, level: 1, from: 20803, fp: "0eb1f93c" },
  { id: "woods.4.ess.03", place: "woods", par: 4, src: "woods.ess", seed: 616014917, level: 2, from: 20803, fp: "c964c795" },
  { id: "woods.4.oak.00", place: "woods", par: 4, src: "woods.oak", seed: 3649043564, level: 0, from: 20803, fp: "f607bcce" },
  { id: "woods.4.oak.01", place: "woods", par: 4, src: "woods.oak", seed: 3493427698, level: 1, from: 20803, fp: "be0ebea6" },
  { id: "woods.4.oak.02", place: "woods", par: 4, src: "woods.oak", seed: 2093258158, level: 1, from: 20803, fp: "2b25d990" },
  { id: "woods.4.oak.03", place: "woods", par: 4, src: "woods.oak", seed: 2755279071, level: 2, from: 20803, fp: "514eacc7" },
  { id: "woods.4.stream.00", place: "woods", par: 4, src: "woods.stream", seed: 3768839063, level: 0, from: 20803, fp: "d6005486" },
  { id: "woods.4.stream.01", place: "woods", par: 4, src: "woods.stream", seed: 4107639746, level: 1, from: 20803, fp: "d45c49b7" },
  { id: "woods.4.stream.02", place: "woods", par: 4, src: "woods.stream", seed: 3364309009, level: 1, from: 20803, fp: "0cc233c6" },
  { id: "woods.4.stream.03", place: "woods", par: 4, src: "woods.stream", seed: 147914781, level: 2, from: 20803, fp: "be6dc04e" },
  { id: "woods.5.neck.00", place: "woods", par: 5, src: "woods.neck", seed: 484768550, level: 0, from: 20803, fp: "1b5a4c36" },
  { id: "woods.5.neck.01", place: "woods", par: 5, src: "woods.neck", seed: 3853141176, level: 1, from: 20803, fp: "e189f370" },
  { id: "woods.5.neck.02", place: "woods", par: 5, src: "woods.neck", seed: 3128151571, level: 1, from: 20803, fp: "86740bc3" },
  { id: "woods.5.neck.03", place: "woods", par: 5, src: "woods.neck", seed: 3680038257, level: 2, from: 20803, fp: "ff90f7b5" },
  { id: "woods.5.wall.00", place: "woods", par: 5, src: "woods.wall", seed: 1913866476, level: 0, from: 20803, fp: "2cbae111" },
  { id: "woods.5.wall.01", place: "woods", par: 5, src: "woods.wall", seed: 1966687848, level: 1, from: 20803, fp: "749e7f30" },
  { id: "woods.5.wall.02", place: "woods", par: 5, src: "woods.wall", seed: 1024834853, level: 1, from: 20803, fp: "570c18e6" },
  { id: "woods.5.wall.03", place: "woods", par: 5, src: "woods.wall", seed: 2061535068, level: 2, from: 20803, fp: "38d9de09" },
  { id: "cliffs.3.cove.00", place: "cliffs", par: 3, src: "cliffs.cove", seed: 3430004354, level: 0, from: 20803, fp: "e7b1bd4a" },
  { id: "cliffs.3.cove.01", place: "cliffs", par: 3, src: "cliffs.cove", seed: 3308115794, level: 1, from: 20803, fp: "6213a861" },
  { id: "cliffs.3.cove.02", place: "cliffs", par: 3, src: "cliffs.cove", seed: 1610656162, level: 1, from: 20803, until: 20803, fp: "237e35ac" },
  { id: "cliffs.3.cove.03", place: "cliffs", par: 3, src: "cliffs.cove", seed: 695699937, level: 2, from: 20803, fp: "b380e506" },
  { id: "cliffs.3.edge.00", place: "cliffs", par: 3, src: "cliffs.edge", seed: 1445322711, level: 0, from: 20803, fp: "258a3fc1" },
  { id: "cliffs.3.edge.01", place: "cliffs", par: 3, src: "cliffs.edge", seed: 2718231678, level: 1, from: 20803, fp: "40243118" },
  { id: "cliffs.3.edge.02", place: "cliffs", par: 3, src: "cliffs.edge", seed: 601139285, level: 1, from: 20803, fp: "bf5c5343" },
  { id: "cliffs.3.edge.03", place: "cliffs", par: 3, src: "cliffs.edge", seed: 44892866, level: 2, from: 20803, fp: "e38eded0" },
  { id: "cliffs.4.cape.00", place: "cliffs", par: 4, src: "cliffs.cape", seed: 2457154152, level: 0, from: 20803, fp: "cd53179e" },
  { id: "cliffs.4.cape.01", place: "cliffs", par: 4, src: "cliffs.cape", seed: 3662204283, level: 1, from: 20803, fp: "d46f3490" },
  { id: "cliffs.4.cape.02", place: "cliffs", par: 4, src: "cliffs.cape", seed: 2515861595, level: 1, from: 20803, fp: "e0a13515" },
  { id: "cliffs.4.cape.03", place: "cliffs", par: 4, src: "cliffs.cape", seed: 389765073, level: 2, from: 20803, fp: "40ff03db" },
  { id: "cliffs.4.inland.00", place: "cliffs", par: 4, src: "cliffs.inland", seed: 1000074336, level: 0, from: 20803, fp: "fa7442b6" },
  { id: "cliffs.4.inland.01", place: "cliffs", par: 4, src: "cliffs.inland", seed: 3732279516, level: 1, from: 20803, fp: "4439d97d" },
  { id: "cliffs.4.inland.02", place: "cliffs", par: 4, src: "cliffs.inland", seed: 1179861631, level: 1, from: 20803, fp: "717449f6" },
  { id: "cliffs.4.inland.03", place: "cliffs", par: 4, src: "cliffs.inland", seed: 1018614011, level: 2, from: 20803, until: 20803, fp: "9c86f4e2" },
  { id: "cliffs.4.blind.00", place: "cliffs", par: 4, src: "cliffs.blind", seed: 3076738905, level: 0, from: 20803, fp: "272403fa" },
  { id: "cliffs.4.blind.01", place: "cliffs", par: 4, src: "cliffs.blind", seed: 3785075325, level: 1, from: 20803, fp: "a459a374" },
  { id: "cliffs.4.blind.02", place: "cliffs", par: 4, src: "cliffs.blind", seed: 2821752529, level: 1, from: 20803, fp: "13822ab6" },
  { id: "cliffs.4.blind.03", place: "cliffs", par: 4, src: "cliffs.blind", seed: 1552516685, level: 2, from: 20803, fp: "c2cf9ec7" },
  { id: "cliffs.4.stakes.00", place: "cliffs", par: 4, src: "cliffs.stakes", seed: 965676459, level: 0, from: 20803, fp: "61033de9" },
  { id: "cliffs.4.stakes.01", place: "cliffs", par: 4, src: "cliffs.stakes", seed: 2814824940, level: 1, from: 20803, fp: "0d6415b4" },
  { id: "cliffs.4.stakes.02", place: "cliffs", par: 4, src: "cliffs.stakes", seed: 1514103807, level: 1, from: 20803, until: 20802, fp: "894bb48d" },
  { id: "cliffs.4.stakes.03", place: "cliffs", par: 4, src: "cliffs.stakes", seed: 3908764324, level: 2, from: 20803, fp: "43e4de0c" },
  { id: "cliffs.5.shore.00", place: "cliffs", par: 5, src: "cliffs.shore", seed: 228279838, level: 0, from: 20803, fp: "54161d5a" },
  { id: "cliffs.5.shore.01", place: "cliffs", par: 5, src: "cliffs.shore", seed: 663647306, level: 1, from: 20803, fp: "b7fe1675" },
  { id: "cliffs.5.shore.02", place: "cliffs", par: 5, src: "cliffs.shore", seed: 2795182310, level: 1, from: 20803, fp: "128e5542" },
  { id: "cliffs.5.shore.03", place: "cliffs", par: 5, src: "cliffs.shore", seed: 3271356524, level: 2, from: 20803, fp: "c93a294f" },
  { id: "cliffs.5.point.00", place: "cliffs", par: 5, src: "cliffs.point", seed: 3725406936, level: 0, from: 20803, fp: "66178c49" },
  { id: "cliffs.5.point.01", place: "cliffs", par: 5, src: "cliffs.point", seed: 1193517512, level: 1, from: 20803, fp: "d2ca93d6" },
  { id: "cliffs.5.point.02", place: "cliffs", par: 5, src: "cliffs.point", seed: 4159305642, level: 1, from: 20803, fp: "28d7238e" },
  { id: "cliffs.5.point.03", place: "cliffs", par: 5, src: "cliffs.point", seed: 3870039421, level: 2, from: 20803, fp: "5528755d" },
  { id: "desert.3.island.00", place: "desert", par: 3, src: "desert.island", seed: 2112218082, level: 0, from: 20803, fp: "c641611f" },
  { id: "desert.3.island.01", place: "desert", par: 3, src: "desert.island", seed: 3988707746, level: 1, from: 20803, fp: "e205bd23" },
  { id: "desert.3.island.02", place: "desert", par: 3, src: "desert.island", seed: 1370054707, level: 1, from: 20803, fp: "5950ff1f" },
  { id: "desert.3.island.03", place: "desert", par: 3, src: "desert.island", seed: 3087241647, level: 2, from: 20803, fp: "8c2b4c66" },
  { id: "desert.3.wash.00", place: "desert", par: 3, src: "desert.wash", seed: 2576856519, level: 0, from: 20803, fp: "35a08fa4" },
  { id: "desert.3.wash.01", place: "desert", par: 3, src: "desert.wash", seed: 1130322480, level: 1, from: 20803, fp: "0ebe715f" },
  { id: "desert.3.wash.02", place: "desert", par: 3, src: "desert.wash", seed: 266963569, level: 1, from: 20803, fp: "103513a9" },
  { id: "desert.3.wash.03", place: "desert", par: 3, src: "desert.wash", seed: 2848260495, level: 2, from: 20803, fp: "407f27a1" },
  { id: "desert.4.carry.00", place: "desert", par: 4, src: "desert.carry", seed: 2320008131, level: 0, from: 20803, fp: "e8d0d309" },
  { id: "desert.4.carry.01", place: "desert", par: 4, src: "desert.carry", seed: 3368316837, level: 1, from: 20803, fp: "b6eb9c5c" },
  { id: "desert.4.carry.02", place: "desert", par: 4, src: "desert.carry", seed: 2592230442, level: 1, from: 20803, fp: "11805059" },
  { id: "desert.4.carry.03", place: "desert", par: 4, src: "desert.carry", seed: 147453777, level: 2, from: 20803, fp: "f0fd04bf" },
  { id: "desert.4.rocks.00", place: "desert", par: 4, src: "desert.rocks", seed: 2284222255, level: 0, from: 20803, fp: "f0fc59e9" },
  { id: "desert.4.rocks.01", place: "desert", par: 4, src: "desert.rocks", seed: 3039214206, level: 1, from: 20803, fp: "a82bb4bb" },
  { id: "desert.4.rocks.02", place: "desert", par: 4, src: "desert.rocks", seed: 2712986264, level: 1, from: 20803, fp: "1e7c2cc7" },
  { id: "desert.4.rocks.03", place: "desert", par: 4, src: "desert.rocks", seed: 2257542762, level: 2, from: 20803, fp: "c88a06e8" },
  { id: "desert.4.run.00", place: "desert", par: 4, src: "desert.run", seed: 3150078733, level: 0, from: 20803, fp: "224cd560" },
  { id: "desert.4.run.01", place: "desert", par: 4, src: "desert.run", seed: 3736296635, level: 1, from: 20803, fp: "abdf8cfb" },
  { id: "desert.4.run.02", place: "desert", par: 4, src: "desert.run", seed: 2737497721, level: 1, from: 20803, fp: "66237454" },
  { id: "desert.4.run.03", place: "desert", par: 4, src: "desert.run", seed: 2747868698, level: 2, from: 20803, fp: "707af109" },
  { id: "desert.4.mesa.00", place: "desert", par: 4, src: "desert.mesa", seed: 2476801856, level: 0, from: 20803, fp: "d6c6f4dc" },
  { id: "desert.4.mesa.01", place: "desert", par: 4, src: "desert.mesa", seed: 346831949, level: 1, from: 20803, fp: "8afa9280" },
  { id: "desert.4.mesa.02", place: "desert", par: 4, src: "desert.mesa", seed: 1992813398, level: 1, from: 20803, fp: "b8611b40" },
  { id: "desert.4.mesa.03", place: "desert", par: 4, src: "desert.mesa", seed: 3957517962, level: 2, from: 20803, fp: "792269d5" },
  { id: "desert.5.long.00", place: "desert", par: 5, src: "desert.long", seed: 1361464247, level: 0, from: 20803, fp: "8eb0f1d0" },
  { id: "desert.5.long.01", place: "desert", par: 5, src: "desert.long", seed: 3389484662, level: 1, from: 20803, fp: "336ef51c" },
  { id: "desert.5.long.02", place: "desert", par: 5, src: "desert.long", seed: 4155474611, level: 1, from: 20803, fp: "e4b3eb01" },
  { id: "desert.5.long.03", place: "desert", par: 5, src: "desert.long", seed: 4095384005, level: 2, from: 20803, fp: "db5ba26d" },
  { id: "desert.5.zigzag.00", place: "desert", par: 5, src: "desert.zigzag", seed: 4220367512, level: 0, from: 20803, fp: "b2134f47" },
  { id: "desert.5.zigzag.01", place: "desert", par: 5, src: "desert.zigzag", seed: 607545581, level: 1, from: 20803, fp: "5f5ad7b9" },
  { id: "desert.5.zigzag.02", place: "desert", par: 5, src: "desert.zigzag", seed: 1829890492, level: 1, from: 20803, fp: "d82aaf10" },
  { id: "desert.5.zigzag.03", place: "desert", par: 5, src: "desert.zigzag", seed: 1543721818, level: 2, from: 20803, fp: "7bf736e0" },
  { id: "links.3.dell.00", place: "links", par: 3, src: "links.dell", seed: 639579798, level: 0, from: 20803, fp: "70e2dcf9" },
  { id: "links.3.dell.01", place: "links", par: 3, src: "links.dell", seed: 3490335059, level: 1, from: 20803, fp: "ed081665" },
  { id: "links.3.dell.02", place: "links", par: 3, src: "links.dell", seed: 2429698940, level: 1, from: 20803, fp: "0ec6f4bc" },
  { id: "links.3.dell.03", place: "links", par: 3, src: "links.dell", seed: 4023921017, level: 2, from: 20803, fp: "4d1bec22" },
  { id: "links.3.pots.00", place: "links", par: 3, src: "links.pots", seed: 1026943931, level: 0, from: 20803, fp: "0681f90a" },
  { id: "links.3.pots.01", place: "links", par: 3, src: "links.pots", seed: 1519354548, level: 1, from: 20803, fp: "4cbe68b4" },
  { id: "links.3.pots.02", place: "links", par: 3, src: "links.pots", seed: 4121092368, level: 1, from: 20803, fp: "0a3cc4d3" },
  { id: "links.3.pots.03", place: "links", par: 3, src: "links.pots", seed: 2691586916, level: 2, from: 20803, fp: "dbc1608e" },
  { id: "links.4.ridge.00", place: "links", par: 4, src: "links.ridge", seed: 2667656896, level: 0, from: 20803, fp: "c11d7f1f" },
  { id: "links.4.ridge.01", place: "links", par: 4, src: "links.ridge", seed: 3727514725, level: 1, from: 20803, fp: "b1b34eb3" },
  { id: "links.4.ridge.02", place: "links", par: 4, src: "links.ridge", seed: 1130283649, level: 1, from: 20803, fp: "e2b04776" },
  { id: "links.4.ridge.03", place: "links", par: 4, src: "links.ridge", seed: 1510008863, level: 2, from: 20803, fp: "40896c0b" },
  { id: "links.4.burn.00", place: "links", par: 4, src: "links.burn", seed: 3078877552, level: 0, from: 20803, fp: "42a9c273" },
  { id: "links.4.burn.01", place: "links", par: 4, src: "links.burn", seed: 3368503794, level: 1, from: 20803, fp: "0274631a" },
  { id: "links.4.burn.02", place: "links", par: 4, src: "links.burn", seed: 1109999027, level: 1, from: 20803, fp: "c37b1406" },
  { id: "links.4.burn.03", place: "links", par: 4, src: "links.burn", seed: 66086971, level: 2, from: 20803, fp: "b3326732" },
  { id: "links.4.sandhill.00", place: "links", par: 4, src: "links.sandhill", seed: 472186362, level: 0, from: 20803, fp: "1ef58be5" },
  { id: "links.4.sandhill.01", place: "links", par: 4, src: "links.sandhill", seed: 4005822219, level: 1, from: 20803, fp: "73cdd4f4" },
  { id: "links.4.sandhill.02", place: "links", par: 4, src: "links.sandhill", seed: 3304348715, level: 1, from: 20803, fp: "831b1a1e" },
  { id: "links.4.sandhill.03", place: "links", par: 4, src: "links.sandhill", seed: 3789491649, level: 2, from: 20803, fp: "3c56fd7b" },
  { id: "links.4.plateau.00", place: "links", par: 4, src: "links.plateau", seed: 418804244, level: 0, from: 20803, fp: "58d767ec" },
  { id: "links.4.plateau.01", place: "links", par: 4, src: "links.plateau", seed: 3209702373, level: 1, from: 20803, fp: "370eda20" },
  { id: "links.4.plateau.02", place: "links", par: 4, src: "links.plateau", seed: 709331277, level: 1, from: 20803, fp: "5fa6832c" },
  { id: "links.4.plateau.03", place: "links", par: 4, src: "links.plateau", seed: 270443669, level: 2, from: 20803, fp: "c53e77f1" },
  { id: "links.5.shore.00", place: "links", par: 5, src: "links.shore", seed: 1797151445, level: 0, from: 20803, fp: "33590f86" },
  { id: "links.5.shore.01", place: "links", par: 5, src: "links.shore", seed: 1298355322, level: 1, from: 20803, fp: "c8f3709a" },
  { id: "links.5.shore.02", place: "links", par: 5, src: "links.shore", seed: 1079177190, level: 1, from: 20803, fp: "54cb7439" },
  { id: "links.5.shore.03", place: "links", par: 5, src: "links.shore", seed: 1711053273, level: 2, from: 20803, fp: "8659e291" },
  { id: "links.5.twice.00", place: "links", par: 5, src: "links.twice", seed: 1737942261, level: 1, from: 20803, fp: "7f57f702" },
  { id: "links.5.twice.01", place: "links", par: 5, src: "links.twice", seed: 1394821848, level: 1, from: 20803, fp: "8d7ce038" },
  { id: "links.5.twice.02", place: "links", par: 5, src: "links.twice", seed: 570768378, level: 2, from: 20803, until: 20802, fp: "4a93152e" },
  { id: "links.5.twice.03", place: "links", par: 5, src: "links.twice", seed: 1827079124, level: 2, from: 20803, fp: "798ef0c7" },
  { id: "frost.3.soft.00", place: "frost", par: 3, src: "frost.soft", seed: 988765723, level: 1, from: 20803, fp: "af40f1fc" },
  { id: "frost.3.soft.01", place: "frost", par: 3, src: "frost.soft", seed: 3426478443, level: 1, from: 20803, fp: "c88ec8b9" },
  { id: "frost.3.soft.02", place: "frost", par: 3, src: "frost.soft", seed: 679900468, level: 2, from: 20803, fp: "34a048ff" },
  { id: "frost.3.soft.03", place: "frost", par: 3, src: "frost.soft", seed: 2688719405, level: 1, from: 20803, fp: "f4bf3e4e" },
  { id: "frost.3.pond.00", place: "frost", par: 3, src: "frost.pond", seed: 1556671750, level: 0, from: 20803, fp: "d6272b24" },
  { id: "frost.3.pond.01", place: "frost", par: 3, src: "frost.pond", seed: 211811215, level: 1, from: 20803, until: 20803, fp: "ae1f13b1" },
  { id: "frost.3.pond.02", place: "frost", par: 3, src: "frost.pond", seed: 427298877, level: 1, from: 20803, until: 20803, fp: "3bbf6641" },
  { id: "frost.3.pond.03", place: "frost", par: 3, src: "frost.pond", seed: 2785532011, level: 3, from: 20803, until: 20803, fp: "7768350c" },
  { id: "frost.4.bank.00", place: "frost", par: 4, src: "frost.bank", seed: 21493129, level: 0, from: 20803, fp: "b30ce55e" },
  { id: "frost.4.bank.01", place: "frost", par: 4, src: "frost.bank", seed: 3714176968, level: 1, from: 20803, fp: "dd43f956" },
  { id: "frost.4.bank.02", place: "frost", par: 4, src: "frost.bank", seed: 711331490, level: 1, from: 20803, fp: "bc8949ea" },
  { id: "frost.4.bank.03", place: "frost", par: 4, src: "frost.bank", seed: 634871496, level: 2, from: 20803, fp: "41eb65a6" },
  { id: "frost.4.inside.00", place: "frost", par: 4, src: "frost.inside", seed: 960346567, level: 0, from: 20803, fp: "146f9008" },
  { id: "frost.4.inside.01", place: "frost", par: 4, src: "frost.inside", seed: 1728690980, level: 1, from: 20803, fp: "ca00c848" },
  { id: "frost.4.inside.02", place: "frost", par: 4, src: "frost.inside", seed: 1122255510, level: 1, from: 20803, fp: "dc1e9826" },
  { id: "frost.4.inside.03", place: "frost", par: 4, src: "frost.inside", seed: 3377878238, level: 2, from: 20803, fp: "9683e1ba" },
  { id: "frost.4.lane.00", place: "frost", par: 4, src: "frost.lane", seed: 1598515291, level: 0, from: 20803, fp: "a9487451" },
  { id: "frost.4.lane.01", place: "frost", par: 4, src: "frost.lane", seed: 1047762953, level: 1, from: 20803, fp: "8ba4cc93" },
  { id: "frost.4.lane.02", place: "frost", par: 4, src: "frost.lane", seed: 4136901191, level: 1, from: 20803, fp: "7b816432" },
  { id: "frost.4.lane.03", place: "frost", par: 4, src: "frost.lane", seed: 2597613168, level: 2, from: 20803, fp: "6f9f3a34" },
  { id: "frost.4.fallaway.00", place: "frost", par: 4, src: "frost.fallaway", seed: 171039641, level: 0, from: 20803, fp: "18a67f62" },
  { id: "frost.4.fallaway.01", place: "frost", par: 4, src: "frost.fallaway", seed: 3774890128, level: 1, from: 20803, fp: "063a36f1" },
  { id: "frost.4.fallaway.02", place: "frost", par: 4, src: "frost.fallaway", seed: 1757929861, level: 1, from: 20803, fp: "ae45d43b" },
  { id: "frost.4.fallaway.03", place: "frost", par: 4, src: "frost.fallaway", seed: 1452666295, level: 2, from: 20803, fp: "a5499cc4" },
  { id: "frost.5.steps.00", place: "frost", par: 5, src: "frost.steps", seed: 1353877393, level: 1, from: 20803, fp: "3900a32c" },
  { id: "frost.5.steps.01", place: "frost", par: 5, src: "frost.steps", seed: 644580047, level: 1, from: 20803, fp: "b5d229be" },
  { id: "frost.5.steps.02", place: "frost", par: 5, src: "frost.steps", seed: 2346557564, level: 2, from: 20803, fp: "37555fc0" },
  { id: "frost.5.steps.03", place: "frost", par: 5, src: "frost.steps", seed: 3955211592, level: 2, from: 20803, fp: "a83b790b" },
  { id: "frost.5.lake.00", place: "frost", par: 5, src: "frost.lake", seed: 277573252, level: 0, from: 20803, fp: "f26c17c1" },
  { id: "frost.5.lake.01", place: "frost", par: 5, src: "frost.lake", seed: 848092385, level: 1, from: 20803, fp: "572e78b9" },
  { id: "frost.5.lake.02", place: "frost", par: 5, src: "frost.lake", seed: 477338999, level: 1, from: 20803, fp: "2ba28aa7" },
  { id: "frost.5.lake.03", place: "frost", par: 5, src: "frost.lake", seed: 3545066047, level: 2, from: 20803, fp: "2906e2d1" },
  { id: "palms.3.island.00", place: "palms", par: 3, src: "palms.island", seed: 3875650228, level: 0, from: 20803, fp: "aff98420" },
  { id: "palms.3.island.01", place: "palms", par: 3, src: "palms.island", seed: 4017082556, level: 1, from: 20803, fp: "45b15ec2" },
  { id: "palms.3.island.02", place: "palms", par: 3, src: "palms.island", seed: 2063651219, level: 1, from: 20803, fp: "efed1204" },
  { id: "palms.3.island.03", place: "palms", par: 3, src: "palms.island", seed: 1249801770, level: 2, from: 20803, until: 20803, fp: "61e2d3fd" },
  { id: "palms.3.wrap.00", place: "palms", par: 3, src: "palms.wrap", seed: 3899655850, level: 0, from: 20803, fp: "21e08bad" },
  { id: "palms.3.wrap.01", place: "palms", par: 3, src: "palms.wrap", seed: 659585973, level: 1, from: 20803, fp: "80992e73" },
  { id: "palms.3.wrap.02", place: "palms", par: 3, src: "palms.wrap", seed: 2662675420, level: 1, from: 20803, fp: "c4a25533" },
  { id: "palms.3.wrap.03", place: "palms", par: 3, src: "palms.wrap", seed: 992012337, level: 2, from: 20803, fp: "7a68cc82" },
  { id: "palms.4.carry.00", place: "palms", par: 4, src: "palms.carry", seed: 665802551, level: 0, from: 20803, fp: "7f9ae673" },
  { id: "palms.4.carry.01", place: "palms", par: 4, src: "palms.carry", seed: 3115934098, level: 1, from: 20803, fp: "511e9590" },
  { id: "palms.4.carry.02", place: "palms", par: 4, src: "palms.carry", seed: 593274032, level: 1, from: 20803, fp: "4f53c702" },
  { id: "palms.4.carry.03", place: "palms", par: 4, src: "palms.carry", seed: 1265912222, level: 2, from: 20803, fp: "f1f4aebf" },
  { id: "palms.4.shortcut.00", place: "palms", par: 4, src: "palms.shortcut", seed: 3416275947, level: 0, from: 20803, until: 20802, fp: "427c96c6" },
  { id: "palms.4.shortcut.01", place: "palms", par: 4, src: "palms.shortcut", seed: 3376756760, level: 1, from: 20803, fp: "7234133b" },
  { id: "palms.4.shortcut.02", place: "palms", par: 4, src: "palms.shortcut", seed: 1765888846, level: 1, from: 20803, fp: "bbd709ae" },
  { id: "palms.4.shortcut.03", place: "palms", par: 4, src: "palms.shortcut", seed: 3386259831, level: 2, from: 20803, fp: "2a89b663" },
  { id: "palms.4.lagoon.00", place: "palms", par: 4, src: "palms.lagoon", seed: 3943348353, level: 0, from: 20803, fp: "335ce50b" },
  { id: "palms.4.lagoon.01", place: "palms", par: 4, src: "palms.lagoon", seed: 1768162777, level: 1, from: 20803, fp: "573efb68" },
  { id: "palms.4.lagoon.02", place: "palms", par: 4, src: "palms.lagoon", seed: 148286860, level: 1, from: 20803, fp: "38b063a5" },
  { id: "palms.4.lagoon.03", place: "palms", par: 4, src: "palms.lagoon", seed: 1761485065, level: 2, from: 20803, fp: "8eee3331" },
  { id: "palms.4.grove.00", place: "palms", par: 4, src: "palms.grove", seed: 3896859779, level: 0, from: 20803, fp: "34f6a5a6" },
  { id: "palms.4.grove.01", place: "palms", par: 4, src: "palms.grove", seed: 481889139, level: 1, from: 20803, fp: "983f8959" },
  { id: "palms.4.grove.02", place: "palms", par: 4, src: "palms.grove", seed: 3928942117, level: 1, from: 20803, fp: "542a0b6e" },
  { id: "palms.4.grove.03", place: "palms", par: 4, src: "palms.grove", seed: 3974058866, level: 2, from: 20803, fp: "28aca84c" },
  { id: "palms.5.islands.00", place: "palms", par: 5, src: "palms.islands", seed: 3958405070, level: 0, from: 20803, until: 20803, fp: "cd7ffd29" },
  { id: "palms.5.islands.01", place: "palms", par: 5, src: "palms.islands", seed: 103151933, level: 1, from: 20803, fp: "474d9803" },
  { id: "palms.5.islands.02", place: "palms", par: 5, src: "palms.islands", seed: 4059831823, level: 2, from: 20803, fp: "82e0e35b" },
  { id: "palms.5.islands.03", place: "palms", par: 5, src: "palms.islands", seed: 4265816394, level: 2, from: 20803, fp: "ea8fe775" },
  { id: "palms.5.beach.00", place: "palms", par: 5, src: "palms.beach", seed: 1426391834, level: 0, from: 20803, fp: "454d8f17" },
  { id: "palms.5.beach.01", place: "palms", par: 5, src: "palms.beach", seed: 4247353895, level: 1, from: 20803, fp: "f0cbf953" },
  { id: "palms.5.beach.02", place: "palms", par: 5, src: "palms.beach", seed: 2084062880, level: 1, from: 20803, fp: "1a662b87" },
  { id: "palms.5.beach.03", place: "palms", par: 5, src: "palms.beach", seed: 2389343229, level: 2, from: 20803, fp: "b408ba73" },
  { id: "park.3.pond.00", place: "park", par: 3, src: "park.pond", seed: 692816385, level: 0, from: 20803, fp: "7900f4b0" },
  { id: "park.3.pond.01", place: "park", par: 3, src: "park.pond", seed: 1996224803, level: 1, from: 20803, fp: "9fea1bc9" },
  { id: "park.3.pond.02", place: "park", par: 3, src: "park.pond", seed: 3661125371, level: 1, from: 20803, fp: "96043d29" },
  { id: "park.3.pond.03", place: "park", par: 3, src: "park.pond", seed: 667374543, level: 2, from: 20803, fp: "32f4a470" },
  { id: "park.3.terrace.00", place: "park", par: 3, src: "park.terrace", seed: 3626827786, level: 0, from: 20803, fp: "3a7ab3e2" },
  { id: "park.3.terrace.01", place: "park", par: 3, src: "park.terrace", seed: 1360142776, level: 1, from: 20803, fp: "f3daa127" },
  { id: "park.3.terrace.02", place: "park", par: 3, src: "park.terrace", seed: 3346911736, level: 1, from: 20803, fp: "96ad88eb" },
  { id: "park.3.terrace.03", place: "park", par: 3, src: "park.terrace", seed: 741857813, level: 2, from: 20803, fp: "0949d0da" },
  { id: "park.4.oak.00", place: "park", par: 4, src: "park.oak", seed: 2795601030, level: 0, from: 20803, fp: "d3f2e65a" },
  { id: "park.4.oak.01", place: "park", par: 4, src: "park.oak", seed: 33428308, level: 1, from: 20803, fp: "48f974c7" },
  { id: "park.4.oak.02", place: "park", par: 4, src: "park.oak", seed: 639841987, level: 1, from: 20803, fp: "98106cca" },
  { id: "park.4.oak.03", place: "park", par: 4, src: "park.oak", seed: 1988913017, level: 2, from: 20803, fp: "2d3f8e70" },
  { id: "park.4.bank.00", place: "park", par: 4, src: "park.bank", seed: 3485022267, level: 0, from: 20803, fp: "3d2a3d57" },
  { id: "park.4.bank.01", place: "park", par: 4, src: "park.bank", seed: 2866783166, level: 1, from: 20803, fp: "c810bbd3" },
  { id: "park.4.bank.02", place: "park", par: 4, src: "park.bank", seed: 1336298804, level: 1, from: 20803, fp: "c4de02f3" },
  { id: "park.4.bank.03", place: "park", par: 4, src: "park.bank", seed: 1705890664, level: 2, from: 20803, fp: "c93c5f25" },
  { id: "park.4.avenue.00", place: "park", par: 4, src: "park.avenue", seed: 136409308, level: 0, from: 20803, fp: "15091b10" },
  { id: "park.4.avenue.01", place: "park", par: 4, src: "park.avenue", seed: 3661129692, level: 1, from: 20803, fp: "7e3de43a" },
  { id: "park.4.avenue.02", place: "park", par: 4, src: "park.avenue", seed: 2287223710, level: 1, from: 20803, fp: "5797e4b9" },
  { id: "park.4.avenue.03", place: "park", par: 4, src: "park.avenue", seed: 59898779, level: 2, from: 20803, fp: "cb9ffa18" },
  { id: "park.4.stream.00", place: "park", par: 4, src: "park.stream", seed: 3170752882, level: 0, from: 20803, fp: "78af4731" },
  { id: "park.4.stream.01", place: "park", par: 4, src: "park.stream", seed: 1431520508, level: 1, from: 20803, fp: "b9ff8d24" },
  { id: "park.4.stream.02", place: "park", par: 4, src: "park.stream", seed: 700597468, level: 1, from: 20803, fp: "df9fdc3e" },
  { id: "park.4.stream.03", place: "park", par: 4, src: "park.stream", seed: 1198296889, level: 2, from: 20803, fp: "a6b9e782" },
  { id: "park.5.terraces.00", place: "park", par: 5, src: "park.terraces", seed: 2746669733, level: 0, from: 20803, fp: "151097e0" },
  { id: "park.5.terraces.01", place: "park", par: 5, src: "park.terraces", seed: 377314600, level: 1, from: 20803, fp: "0cea38c3" },
  { id: "park.5.terraces.02", place: "park", par: 5, src: "park.terraces", seed: 3500768144, level: 1, from: 20803, fp: "749d00ab" },
  { id: "park.5.terraces.03", place: "park", par: 5, src: "park.terraces", seed: 3456561536, level: 2, from: 20803, fp: "4f451287" },
  { id: "park.5.curl.00", place: "park", par: 5, src: "park.curl", seed: 3977091003, level: 0, from: 20803, fp: "5abb511e" },
  { id: "park.5.curl.01", place: "park", par: 5, src: "park.curl", seed: 2502236789, level: 1, from: 20803, fp: "83d1632a" },
  { id: "park.5.curl.02", place: "park", par: 5, src: "park.curl", seed: 868609193, level: 1, from: 20803, fp: "2c7550a2" },
  { id: "park.5.curl.03", place: "park", par: 5, src: "park.curl", seed: 300378393, level: 2, from: 20803, fp: "8e6c6d23" },
  { id: "alpine.3.tarn.00", place: "alpine", par: 3, src: "alpine.tarn", seed: 2164774021, level: 0, from: 20803, fp: "6e22a987" },
  { id: "alpine.3.tarn.01", place: "alpine", par: 3, src: "alpine.tarn", seed: 2940292347, level: 1, from: 20803, fp: "b2a936f8" },
  { id: "alpine.3.tarn.02", place: "alpine", par: 3, src: "alpine.tarn", seed: 903623805, level: 1, from: 20803, fp: "95f608f9" },
  { id: "alpine.3.tarn.03", place: "alpine", par: 3, src: "alpine.tarn", seed: 1182760878, level: 2, from: 20803, fp: "6769597c" },
  { id: "alpine.3.up.00", place: "alpine", par: 3, src: "alpine.up", seed: 1156146139, level: 0, from: 20803, fp: "726fd2ef" },
  { id: "alpine.3.up.01", place: "alpine", par: 3, src: "alpine.up", seed: 956547470, level: 1, from: 20803, until: 20802, fp: "d49bbc66" },
  { id: "alpine.3.up.02", place: "alpine", par: 3, src: "alpine.up", seed: 2787881566, level: 1, from: 20803, fp: "a636e873" },
  { id: "alpine.3.up.03", place: "alpine", par: 3, src: "alpine.up", seed: 605123249, level: 2, from: 20803, fp: "31d3006c" },
  { id: "alpine.4.shoulder.00", place: "alpine", par: 4, src: "alpine.shoulder", seed: 3130093947, level: 0, from: 20803, fp: "a0f97ae2" },
  { id: "alpine.4.shoulder.01", place: "alpine", par: 4, src: "alpine.shoulder", seed: 1160009570, level: 1, from: 20803, fp: "b7f59667" },
  { id: "alpine.4.shoulder.02", place: "alpine", par: 4, src: "alpine.shoulder", seed: 4234448700, level: 1, from: 20803, fp: "d5ffc467" },
  { id: "alpine.4.shoulder.03", place: "alpine", par: 4, src: "alpine.shoulder", seed: 1984070581, level: 2, from: 20803, fp: "8fbd0945" },
  { id: "alpine.4.valley.00", place: "alpine", par: 4, src: "alpine.valley", seed: 2358440869, level: 0, from: 20803, fp: "d087dd8b" },
  { id: "alpine.4.valley.01", place: "alpine", par: 4, src: "alpine.valley", seed: 455570099, level: 1, from: 20803, fp: "74185f14" },
  { id: "alpine.4.valley.02", place: "alpine", par: 4, src: "alpine.valley", seed: 386517268, level: 1, from: 20803, until: 20803, fp: "035a3ad1" },
  { id: "alpine.4.valley.03", place: "alpine", par: 4, src: "alpine.valley", seed: 3326783404, level: 2, from: 20803, fp: "11e1f7c0" },
  { id: "alpine.4.down.00", place: "alpine", par: 4, src: "alpine.down", seed: 1208550905, level: 0, from: 20803, fp: "9f4b1f79" },
  { id: "alpine.4.down.01", place: "alpine", par: 4, src: "alpine.down", seed: 3054200508, level: 1, from: 20803, fp: "4cd12446" },
  { id: "alpine.4.down.02", place: "alpine", par: 4, src: "alpine.down", seed: 2078234144, level: 1, from: 20803, fp: "21bf606b" },
  { id: "alpine.4.down.03", place: "alpine", par: 4, src: "alpine.down", seed: 3369521541, level: 2, from: 20803, fp: "c98e0ca1" },
  { id: "alpine.4.knoll.00", place: "alpine", par: 4, src: "alpine.knoll", seed: 21161700, level: 0, from: 20803, fp: "a8a7aa95" },
  { id: "alpine.4.knoll.01", place: "alpine", par: 4, src: "alpine.knoll", seed: 2912412760, level: 1, from: 20803, fp: "37dc57da" },
  { id: "alpine.4.knoll.02", place: "alpine", par: 4, src: "alpine.knoll", seed: 2924644795, level: 1, from: 20803, fp: "d79f3c37" },
  { id: "alpine.4.knoll.03", place: "alpine", par: 4, src: "alpine.knoll", seed: 3852760440, level: 2, from: 20803, fp: "374be35f" },
  { id: "alpine.5.climb.00", place: "alpine", par: 5, src: "alpine.climb", seed: 2835123504, level: 0, from: 20803, fp: "ce16184e" },
  { id: "alpine.5.climb.01", place: "alpine", par: 5, src: "alpine.climb", seed: 1396366713, level: 1, from: 20803, fp: "a34e2232" },
  { id: "alpine.5.climb.02", place: "alpine", par: 5, src: "alpine.climb", seed: 322733690, level: 1, from: 20803, fp: "da81833e" },
  { id: "alpine.5.climb.03", place: "alpine", par: 5, src: "alpine.climb", seed: 1097931012, level: 2, from: 20803, fp: "527dda94" },
  { id: "alpine.5.fall.00", place: "alpine", par: 5, src: "alpine.fall", seed: 231193449, level: 0, from: 20803, fp: "828de110" },
  { id: "alpine.5.fall.01", place: "alpine", par: 5, src: "alpine.fall", seed: 3190885625, level: 1, from: 20803, fp: "5432dc56" },
  { id: "alpine.5.fall.02", place: "alpine", par: 5, src: "alpine.fall", seed: 3338353010, level: 1, from: 20803, fp: "36e1e35c" },
  { id: "alpine.5.fall.03", place: "alpine", par: 5, src: "alpine.fall", seed: 1001914828, level: 2, from: 20803, fp: "c7ad4d2a" },
  { id: "fens.3.mere.00", place: "fens", par: 3, src: "fens.mere", seed: 59444624, level: 0, from: 20803, fp: "f816fc0d" },
  { id: "fens.3.mere.01", place: "fens", par: 3, src: "fens.mere", seed: 2552096053, level: 1, from: 20803, fp: "c579cf19" },
  { id: "fens.3.mere.02", place: "fens", par: 3, src: "fens.mere", seed: 861775550, level: 1, from: 20803, until: 20803, fp: "2044f837" },
  { id: "fens.3.mere.03", place: "fens", par: 3, src: "fens.mere", seed: 817020385, level: 2, from: 20803, fp: "febfcf48" },
  { id: "fens.3.dyke.00", place: "fens", par: 3, src: "fens.dyke", seed: 2758196277, level: 0, from: 20803, until: 20802, fp: "b875a71d" },
  { id: "fens.3.dyke.01", place: "fens", par: 3, src: "fens.dyke", seed: 471191140, level: 1, from: 20803, until: 20802, fp: "fe0da068" },
  { id: "fens.3.dyke.02", place: "fens", par: 3, src: "fens.dyke", seed: 3840393899, level: 1, from: 20803, until: 20802, fp: "037eb661" },
  { id: "fens.3.dyke.03", place: "fens", par: 3, src: "fens.dyke", seed: 1565286988, level: 2, from: 20803, until: 20802, fp: "57569a6b" },
  { id: "fens.4.diagonal.00", place: "fens", par: 4, src: "fens.diagonal", seed: 3348198401, level: 0, from: 20803, fp: "97da0e38" },
  { id: "fens.4.diagonal.01", place: "fens", par: 4, src: "fens.diagonal", seed: 953189525, level: 1, from: 20803, fp: "ed3f9645" },
  { id: "fens.4.diagonal.02", place: "fens", par: 4, src: "fens.diagonal", seed: 1781902342, level: 1, from: 20803, fp: "fcd70c12" },
  { id: "fens.4.diagonal.03", place: "fens", par: 4, src: "fens.diagonal", seed: 2633821245, level: 2, from: 20803, fp: "7726fd2d" },
  { id: "fens.4.pond.00", place: "fens", par: 4, src: "fens.pond", seed: 989011297, level: 0, from: 20803, fp: "2d0b20e0" },
  { id: "fens.4.pond.01", place: "fens", par: 4, src: "fens.pond", seed: 418490003, level: 1, from: 20803, fp: "aea5b560" },
  { id: "fens.4.pond.02", place: "fens", par: 4, src: "fens.pond", seed: 4289073795, level: 1, from: 20803, fp: "89cc3c25" },
  { id: "fens.4.pond.03", place: "fens", par: 4, src: "fens.pond", seed: 4251074973, level: 2, from: 20803, fp: "a65042cd" },
  { id: "fens.4.ditches.00", place: "fens", par: 4, src: "fens.ditches", seed: 641522085, level: 0, from: 20803, until: 20802, fp: "953b14a8" },
  { id: "fens.4.ditches.01", place: "fens", par: 4, src: "fens.ditches", seed: 1126569522, level: 1, from: 20803, until: 20802, fp: "8e42f855" },
  { id: "fens.4.ditches.02", place: "fens", par: 4, src: "fens.ditches", seed: 1207325537, level: 1, from: 20803, until: 20802, fp: "ba9335b5" },
  { id: "fens.4.ditches.03", place: "fens", par: 4, src: "fens.ditches", seed: 4228856482, level: 2, from: 20803, until: 20802, fp: "c2079756" },
  { id: "fens.4.half.00", place: "fens", par: 4, src: "fens.half", seed: 2512658447, level: 0, from: 20803, fp: "9b7f350e" },
  { id: "fens.4.half.01", place: "fens", par: 4, src: "fens.half", seed: 2770189570, level: 1, from: 20803, fp: "c65fb327" },
  { id: "fens.4.half.02", place: "fens", par: 4, src: "fens.half", seed: 2055868463, level: 1, from: 20803, fp: "536cc3ce" },
  { id: "fens.4.half.03", place: "fens", par: 4, src: "fens.half", seed: 2656195416, level: 2, from: 20803, fp: "00f509d5" },
  { id: "fens.5.burns.00", place: "fens", par: 5, src: "fens.burns", seed: 2419052769, level: 0, from: 20803, fp: "78021265" },
  { id: "fens.5.burns.01", place: "fens", par: 5, src: "fens.burns", seed: 1790414617, level: 1, from: 20803, fp: "1affff27" },
  { id: "fens.5.burns.02", place: "fens", par: 5, src: "fens.burns", seed: 2382825205, level: 1, from: 20803, fp: "b7f3225d" },
  { id: "fens.5.burns.03", place: "fens", par: 5, src: "fens.burns", seed: 1720716983, level: 2, from: 20803, fp: "b1b33189" },
  { id: "fens.5.drain.00", place: "fens", par: 5, src: "fens.drain", seed: 3244021922, level: 0, from: 20803, fp: "b249a29a" },
  { id: "fens.5.drain.01", place: "fens", par: 5, src: "fens.drain", seed: 1442395247, level: 1, from: 20803, fp: "7643e816" },
  { id: "fens.5.drain.02", place: "fens", par: 5, src: "fens.drain", seed: 753142756, level: 1, from: 20803, fp: "90d5f67a" },
  { id: "fens.5.drain.03", place: "fens", par: 5, src: "fens.drain", seed: 2238806346, level: 2, from: 20803, fp: "4f151de8" },
  { id: "fens.3.jetty.00", place: "fens", par: 3, src: "fens.jetty", seed: 3616900946, level: 0, from: 20803, fp: "92c21411" },
  { id: "fens.3.jetty.01", place: "fens", par: 3, src: "fens.jetty", seed: 2465084220, level: 1, from: 20803, fp: "24290536" },
  { id: "fens.3.jetty.02", place: "fens", par: 3, src: "fens.jetty", seed: 404087227, level: 1, from: 20803, fp: "88e01278" },
  { id: "fens.3.jetty.03", place: "fens", par: 3, src: "fens.jetty", seed: 1921571455, level: 2, from: 20803, fp: "d9eb0649" },
  { id: "fens.3.island.00", place: "fens", par: 3, src: "fens.island", seed: 893922305, level: 0, from: 20803, until: 20802, fp: "84ebe37c" },
  { id: "fens.3.island.01", place: "fens", par: 3, src: "fens.island", seed: 2752665144, level: 1, from: 20803, until: 20802, fp: "f50661b8" },
  { id: "fens.3.island.02", place: "fens", par: 3, src: "fens.island", seed: 2426977381, level: 1, from: 20803, until: 20802, fp: "b0683a31" },
  { id: "fens.3.island.03", place: "fens", par: 3, src: "fens.island", seed: 1700713814, level: 2, from: 20803, until: 20802, fp: "585da476" },
  { id: "fens.4.causeway.00", place: "fens", par: 4, src: "fens.causeway", seed: 2552139882, level: 0, from: 20803, until: 20802, fp: "c1fb0e0c" },
  { id: "fens.4.causeway.01", place: "fens", par: 4, src: "fens.causeway", seed: 3819436048, level: 1, from: 20803, until: 20802, fp: "87aa77c5" },
  { id: "fens.4.causeway.02", place: "fens", par: 4, src: "fens.causeway", seed: 2905172851, level: 1, from: 20803, until: 20802, fp: "9cbdbb5f" },
  { id: "fens.4.causeway.03", place: "fens", par: 4, src: "fens.causeway", seed: 4060752138, level: 2, from: 20803, until: 20802, fp: "3486db95" },
  { id: "fens.4.meres.00", place: "fens", par: 4, src: "fens.meres", seed: 1045452045, level: 0, from: 20803, fp: "a77bad33" },
  { id: "fens.4.meres.01", place: "fens", par: 4, src: "fens.meres", seed: 1199995978, level: 1, from: 20803, fp: "50b0e991" },
  { id: "fens.4.meres.02", place: "fens", par: 4, src: "fens.meres", seed: 3795737833, level: 1, from: 20803, fp: "f8526c6d" },
  { id: "fens.4.meres.03", place: "fens", par: 4, src: "fens.meres", seed: 1548008229, level: 2, from: 20803, fp: "fecd7539" },
  { id: "fens.4.winding.00", place: "fens", par: 4, src: "fens.winding", seed: 2747357198, level: 0, from: 20803, fp: "92af48ea" },
  { id: "fens.4.winding.01", place: "fens", par: 4, src: "fens.winding", seed: 2693577456, level: 1, from: 20803, fp: "8069b91f" },
  { id: "fens.4.winding.02", place: "fens", par: 4, src: "fens.winding", seed: 2293669186, level: 1, from: 20803, fp: "dbb86cad" },
  { id: "fens.4.winding.03", place: "fens", par: 4, src: "fens.winding", seed: 2929408128, level: 2, from: 20803, fp: "96c327cd" },
  { id: "fens.4.pools.00", place: "fens", par: 4, src: "fens.pools", seed: 1710935204, level: 0, from: 20803, fp: "7fed9368" },
  { id: "fens.4.pools.01", place: "fens", par: 4, src: "fens.pools", seed: 2718094219, level: 1, from: 20803, fp: "644cb503" },
  { id: "fens.4.pools.02", place: "fens", par: 4, src: "fens.pools", seed: 2973332876, level: 1, from: 20803, fp: "70961f1c" },
  { id: "fens.4.pools.03", place: "fens", par: 4, src: "fens.pools", seed: 3788787003, level: 2, from: 20803, fp: "bb2e6533" },
  { id: "fens.5.thrice.00", place: "fens", par: 5, src: "fens.thrice", seed: 350973169, level: 0, from: 20803, until: 20802, fp: "fb010021" },
  { id: "fens.5.thrice.01", place: "fens", par: 5, src: "fens.thrice", seed: 3519483744, level: 1, from: 20803, fp: "2da2e0d7" },
  { id: "fens.5.thrice.02", place: "fens", par: 5, src: "fens.thrice", seed: 146999155, level: 1, from: 20803, fp: "8672ae61" },
  { id: "fens.5.thrice.03", place: "fens", par: 5, src: "fens.thrice", seed: 1887367544, level: 2, from: 20803, fp: "0c7b95eb" },
  { id: "fens.5.lakeside.00", place: "fens", par: 5, src: "fens.lakeside", seed: 3327334184, level: 0, from: 20803, until: 20802, fp: "e4ed1cc3" },
  { id: "fens.5.lakeside.01", place: "fens", par: 5, src: "fens.lakeside", seed: 3403600088, level: 1, from: 20803, until: 20802, fp: "90475d2b" },
  { id: "fens.5.lakeside.02", place: "fens", par: 5, src: "fens.lakeside", seed: 1745824805, level: 1, from: 20803, until: 20802, fp: "f78e1858" },
  { id: "fens.5.lakeside.03", place: "fens", par: 5, src: "fens.lakeside", seed: 2521307984, level: 2, from: 20803, until: 20802, fp: "f65b963f" },
  { id: "fens.3.burnside.00", place: "fens", par: 3, src: "fens.burnside", seed: 1685260996, level: 0, from: 20804, fp: "0eedd044" },
  { id: "fens.3.burnside.01", place: "fens", par: 3, src: "fens.burnside", seed: 4251567050, level: 1, from: 20804, fp: "c061c34a" },
  { id: "fens.3.burnside.02", place: "fens", par: 3, src: "fens.burnside", seed: 3648976701, level: 1, from: 20804, fp: "c2045d7e" },
  { id: "fens.3.burnside.03", place: "fens", par: 3, src: "fens.burnside", seed: 3184095134, level: 2, from: 20804, fp: "6614b5f8" },
  { id: "fens.4.runnels.00", place: "fens", par: 4, src: "fens.runnels", seed: 2777159202, level: 0, from: 20804, fp: "e8243768" },
  { id: "fens.4.runnels.01", place: "fens", par: 4, src: "fens.runnels", seed: 728428362, level: 1, from: 20804, fp: "173fadeb" },
  { id: "fens.4.runnels.02", place: "fens", par: 4, src: "fens.runnels", seed: 642239046, level: 1, from: 20804, fp: "074cfa60" },
  { id: "fens.4.runnels.03", place: "fens", par: 4, src: "fens.runnels", seed: 114140198, level: 2, from: 20804, fp: "e4fe940d" },
  { id: "fens.3.isle.00", place: "fens", par: 3, src: "fens.isle", seed: 3386361748, level: 0, from: 20804, fp: "8a2633cc" },
  { id: "fens.3.isle.01", place: "fens", par: 3, src: "fens.isle", seed: 389049662, level: 1, from: 20804, fp: "3ce93fed" },
  { id: "fens.3.isle.02", place: "fens", par: 3, src: "fens.isle", seed: 3627591330, level: 1, from: 20804, fp: "6d9d5e57" },
  { id: "fens.3.isle.03", place: "fens", par: 3, src: "fens.isle", seed: 3097267605, level: 2, from: 20804, fp: "cac52c21" },
  { id: "fens.4.causey.00", place: "fens", par: 4, src: "fens.causey", seed: 1130110278, level: 0, from: 20804, fp: "4e7bedd0" },
  { id: "fens.4.causey.01", place: "fens", par: 4, src: "fens.causey", seed: 2041262246, level: 1, from: 20804, fp: "dc2c14d8" },
  { id: "fens.4.causey.02", place: "fens", par: 4, src: "fens.causey", seed: 2507191494, level: 1, from: 20804, fp: "3a399a11" },
  { id: "fens.4.causey.03", place: "fens", par: 4, src: "fens.causey", seed: 3234409017, level: 2, from: 20804, fp: "b330f77a" },
  { id: "fens.5.lakeshore.00", place: "fens", par: 5, src: "fens.lakeshore", seed: 550975458, level: 0, from: 20804, fp: "29b3868a" },
  { id: "fens.5.lakeshore.01", place: "fens", par: 5, src: "fens.lakeshore", seed: 277853520, level: 1, from: 20804, until: 20803, fp: "703a0dfc" },
  { id: "fens.5.lakeshore.02", place: "fens", par: 5, src: "fens.lakeshore", seed: 3509509523, level: 1, from: 20804, fp: "641fbef0" },
  { id: "fens.5.lakeshore.03", place: "fens", par: 5, src: "fens.lakeshore", seed: 1298503989, level: 2, from: 20804, fp: "34495117" },
];

