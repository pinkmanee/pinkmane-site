// PINK HIGH: the drawings, in simple 2D pixels (every letter = one pixel, every letter has its colour under it).
// Change a letter = change a pixel.
export type Drawing = { rows: string[]; pal: Record<string, string> };

// PINKMANE with his spikes (B = his hair, D = the dark tips)
export const P_BODY = [
  ".....D...D.",
  ".D...B..BB.",
  "..B.BB.BB.D",
  "D.BBBBBBBB.",
  ".DBBBBBBB..",
  "..BBBBBBB..",
  "..BFFFFFB..",
  "..BFAFAFB..",
  "...FFFFFJJE",
  "...TTTTT...",
  "..FTTTTTF..",
  "...TTTTT...",
];
export const P_FRAMES = [
  [...P_BODY, "...A...A...", "...A...A..."],
  [...P_BODY, "...A..A....", "....A..A..."],
];

export const MOB_PICS: Record<string, Drawing> = {
  slime: { rows: ["........", "..GGGG..", ".GGGGGG.", "GGWGGWGG", "GGAGGAGG", "GGGGGGGG", "GGGGGGGG", ".G.GG.G."], pal: { G: "#4ad04a", W: "#fff", A: "#111" } },
  rat: { rows: ["........", "R.....R.", "RR...RR.", ".RRRRRR.", ".RARRAR.", ".RRRRRRP", "..RRRR.P", "..R..R.."], pal: { R: "#8a8a96", A: "#ff2a2a", P: "#ff9ac8" } },
  bird: { rows: ["........", "W......W", "WW....WW", ".WWBBWW.", "..BABA..", "..BYYB..", "...BB...", "........"], pal: { W: "#ffffff", B: "#ff9a1a", A: "#111", Y: "#ffd400" } },
  cloud: { rows: ["..CCCC..", ".CCCCCC.", "CCACCACC", "CCCCCCCC", ".CCCCCC.", "..L..L..", ".L..L...", "........"], pal: { C: "#b4bccc", A: "#ff2a2a", L: "#9fe8ff" } },
  eye: { rows: ["..WWWW..", ".WWWWWW.", "WWRRRRWW", "WWRAARWW", "WWRAARWW", "WWRRRRWW", ".WWWWWW.", "..WWWW.."], pal: { W: "#f2f2f2", R: "#ff2a2a", A: "#111" } },
  alien: { rows: ["..NNNN..", ".NNNNNN.", "NAANNAAN", "NAANNAAN", ".NNNNNN.", "..NNNN..", "...NN...", "..N..N.."], pal: { N: "#7dff6a", A: "#111" } },
  ufo: { rows: ["........", "...UU...", "..UWWU..", ".UUUUUU.", "UUYUUYUU", ".UUUUUU.", "........", "........"], pal: { U: "#b0b6c8", W: "#9fe8ff", Y: "#ffd400" } },
  skull: { rows: [".VVVVVV.", "VVVVVVVV", "VAAVVAAV", "VAAVVAAV", "VVVAAVVV", ".VVVVVV.", ".VAVAVV.", "........"], pal: { V: "#ff9af0", A: "#2a0730" } },
};

// THE BOSSES (drawn twice as big, so their pixels are fatter). King Slime has a second picture: getting ready to jump
export const BOSS_PICS: Drawing[] = [
  {
    // KING SLIME
    rows: ["....Y..YY..Y....", "....YYYYYYYY....", "....YRYYYYRY....", "....GGGGGGGG....", "..GGGGGGGGGGGG..", ".GGLLGGGGGGGGGG.", ".GLGWWGGGGWWGGG.", "GGGGWAGGGGWAGGGG", "GGGGWAGGGGWAGGGG", "GGGGGGGGGGGGGGGG", "GGGGGAAAAAAGGGDG", "GGGGGGRRRRGGGGDG", "GGGGGGGGGGGGGDDG", ".GG.GGG.GGG.GGG."],
    pal: { G: "#4ad04a", D: "#2c9a44", L: "#c8ffb8", W: "#fff", A: "#111", R: "#ff4a6a", Y: "#ffd400" },
  },
  {
    // THUNDERHEAD
    rows: ["......CCCC......", "...CCCCCCCCC....", "..CLLCCCCCCCCC..", ".CLCCCCCCCCCCCC.", "CCCAACCCCCCAACCC", "CCCCAAACCAAACCCC", "CCCCRRCCCCRRCCCC", "CCCCCCCCCCCCCCCC", ".DCCCAAAAAACCCD.", "..DDDDDDDDDDDD..", "...YY...YY..YY..", "..YY...YY..YY...", "...YY...YY..YY..", "..Y....Y....Y..."],
    pal: { C: "#b4bccc", L: "#ffffff", D: "#7c869c", A: "#111", R: "#ff2a2a", Y: "#8cf4ff" },
  },
  {
    // THE ALL-SEER
    rows: ["......WWWW......", "...WWWWWWWWWW...", "..WWPWWWWWWPWW..", ".WWWPWRRRRWPWWW.", ".WWWWRRRRRRWWWW.", "WPPWRRRAARRRWPPW", "WWWWRRAAAARRWWWW", "WWWWRRAAWARRWWWW", "WPPWRRRAARRRWPPW", ".WWWWRRRRRRWWWW.", ".WWWPWRRRRWPWWW.", "..WWPWWWWWWPWW..", "...WWWWWWWWWW...", "......WWWW......"],
    pal: { W: "#f2f2f2", P: "#ff9aa8", R: "#ff2a2a", A: "#111" },
  },
  {
    // THE MOTHERSHIP
    rows: ["......WWWW......", "....WWNNNNWW....", "...WWNANNANWW...", "...WWNNNNNNWW...", "..UUUUUUUUUUUU..", ".UUUUUUUUUUUUUU.", "UUYYUUYYYYUUYYUU", "UUUUUUUUUUUUUUUU", "UDDDDDDDDDDDDDDU", "..DDDDDDDDDDDD..", "....RR.YY.RR....", ".......YY......."],
    pal: { U: "#b0b6c8", D: "#7a8098", W: "#9fe8ff", N: "#7dff6a", A: "#111", Y: "#ffd400", R: "#ff4a3a" },
  },
  {
    // THE BAD TRIP
    rows: ["...VVVVVVVVVV...", ".VVLLVVVVVVVVVV.", "VVLVVVVVVVVVVVVV", "VVAAAAVVVVAAAAVV", "VAACCAAVVAACCAAV", "VAACCAAVVAACCAAV", "VVAAAAVVVVAAAAVV", "VVVVVVVAAVVVVVVV", ".VVVVVVAAVVVVVV.", "..VVVVVVVVVVVV..", "..VAVVAVVAVVAV..", "..VAVVAVVAVVAV..", "...VV.VVVV.VV..."],
    pal: { V: "#ff9af0", L: "#ffe6fb", A: "#2a0730", C: "#5cf6ff" },
  },
];
export const KING_SQUAT: Drawing = {
  rows: ["................", "................", "....Y..YY..Y....", "....YYYYYYYY....", "....YRYYYYRY....", "...GGGGGGGGGG...", ".GGGGGGGGGGGGGG.", "GGLLWWGGGGWWGGGG", "GLGGWAGGGGWAGGGG", "GGGGWAGGGGWAGGGG", "GGGGGGGGGGGGGGDG", "GGGGGAAAAAAGGGDG", "GGGGGGGGGGGGGDDG", "GGG.GGGG.GGGG.GG"],
  pal: BOSS_PICS[0].pal,
};

// THE GIFTS a big one drops: a heart, the magnet, the bong
export const GIFT_PICS: Drawing[] = [
  { rows: [".RR.RR..", "RWRRRRR.", "RRRRRRR.", "RRRRRRR.", ".RRRRR..", "..RRR...", "...R....", "........"], pal: { R: "#ff4a6a", W: "#fff" } },
  { rows: [".PPPPP..", "PPPPPPP.", "PPP.PPP.", "PP...PP.", "PP...PP.", "PP...PP.", "WW...WW.", "WW...WW."], pal: { P: "#ff5fd2", W: "#fff" } },
  { rows: ["..GG....", "..GG....", "..GG..O.", "..GG.K..", ".GGGGK..", "GWWWWG..", "GWWWWG..", ".GGGG..."], pal: { G: "#b8fff3", W: "#4aa3ff", O: "#ff8c28", K: "#2e9e3a" } },
];
