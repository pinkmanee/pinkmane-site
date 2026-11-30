// PINK LUDO: the rules and the board.
//
// Pure game logic (no drawing, no internet). The page and the online code both use this, and in an online game only the HOST
// runs it: everyone else just shows what the host sends.
//
// THE BOARD is the classic 15 x 15 cross. 52 squares go round the outside; every colour has its own 5-square home lane
// up to the middle.
//   A token's PROGRESS:  -1 = still in its base
//                        0 .. 50 = on the outside track (0 = its own start square)
//                        51 .. 55 = in its home lane
//                        56 = home (finished)
// You need the exact number to get home.
//
// THE RULES (the classic ones):
//   - roll a 6 to bring a token out of base
//   - a 6 gives you another roll; three 6s in a row and your turn is over
//   - land on someone else's token and it goes back to its base (and you roll again), except on a SAFE square
//     (every start square, and the leaf square 8 steps after each start)
//   - getting a token home also gives you another roll
//   - the first player with every token home wins

export const SEATS = 4;
export const HOME = 56; // progress of a finished token
export const TRACK = 52;
export const STARTS = [0, 13, 26, 39]; // where each seat's tokens come out on the track
export const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]); // start squares + leaf squares

// the colours, clockwise from the top left
export const COLORS = [
  { name: "PINK", main: "#ff46c8", light: "#ffa6e6", dark: "#a8148a" },
  { name: "LIME", main: "#6fdc34", light: "#c4ff96", dark: "#2f8a12" },
  { name: "GOLD", main: "#ffcc2e", light: "#fff0a0", dark: "#b07a06" },
  { name: "CYAN", main: "#36c4ff", light: "#b4ecff", dark: "#106c9c" },
];

// ---------------------------------------------------------------- where things are on the 15 x 15 grid ([row, col])
const run = (cells: [number, number][]) => cells;
const line = (r0: number, c0: number, dr: number, dc: number, n: number) => Array.from({ length: n }, (_, i) => [r0 + dr * i, c0 + dc * i] as [number, number]);
export const TRACK_CELLS: [number, number][] = run([
  ...line(6, 1, 0, 1, 5),
  ...line(5, 6, -1, 0, 6),
  [0, 7],
  ...line(0, 8, 1, 0, 6),
  ...line(6, 9, 0, 1, 6),
  [7, 14],
  ...line(8, 14, 0, -1, 6),
  ...line(9, 8, 1, 0, 6),
  [14, 7],
  ...line(14, 6, -1, 0, 6),
  ...line(8, 5, 0, -1, 6),
  [7, 0],
  [6, 0],
]);
export const LANE_CELLS: [number, number][][] = [
  line(7, 1, 0, 1, 5), // pink: left arm, going right
  line(1, 7, 1, 0, 5), // lime: top arm, going down
  line(7, 13, 0, -1, 5), // gold: right arm, going left
  line(13, 7, -1, 0, 5), // cyan: bottom arm, going up
];
// the four spots inside each base (in grid units, centres)
export const BASE_CORNERS: [number, number][] = [
  [0, 0],
  [0, 9],
  [9, 9],
  [9, 0],
];
export const BASE_SPOTS: [number, number][][] = BASE_CORNERS.map(([r0, c0]) =>
  [
    [1.95, 1.95],
    [1.95, 4.05],
    [4.05, 1.95],
    [4.05, 4.05],
  ].map(([r, c]) => [r0 + r, c0 + c] as [number, number]),
);
// where finished tokens sit (in the coloured triangle of the middle)
export const HOME_SPOTS: [number, number][] = [
  [7.5, 6.55],
  [6.55, 7.5],
  [7.5, 8.45],
  [8.45, 7.5],
];

export const trackIndex = (seat: number, p: number) => (STARTS[seat] + p) % TRACK;

// The centre of a token's square, in grid units (row, col). Tokens in base / home get their own spot.
export function cellOf(seat: number, p: number, tok: number): [number, number] {
  if (p < 0) {
    const [r, c] = BASE_SPOTS[seat][tok];
    return [r, c];
  }
  if (p >= HOME) return HOME_SPOTS[seat];
  if (p > 50) {
    const [r, c] = LANE_CELLS[seat][p - 51];
    return [r + 0.5, c + 0.5];
  }
  const [r, c] = TRACK_CELLS[trackIndex(seat, p)];
  return [r + 0.5, c + 0.5];
}

// ---------------------------------------------------------------- the game itself
export type SeatKind = "human" | "cpu" | "off";
export type Seat = { kind: SeatKind; id: string; name: string; left?: boolean };
export type Phase = "roll" | "move" | "over";
export type LastMove = { seat: number; tok: number; from: number; to: number; cap: { seat: number; tok: number; from: number }[]; n: number };

export type Game = {
  seats: Seat[];
  per: number; // tokens each (4 = classic, 2 = quick)
  tokens: number[][];
  turn: number;
  dice: number; // 0 = not rolled yet
  rolls: number; // how many dice rolls so far (so the page knows a new roll happened, even the same number)
  roller: number; // the seat that made the last roll (the page shows the number on that player's dice)
  sixes: number;
  phase: Phase;
  places: number[]; // seats in the order they finished
  last: LastMove | null;
  moves: number; // how many moves so far
  note: string; // a short line for the page ("THREE 6s · TURN OVER")
};

export const inGame = (g: Game, s: number) => g.seats[s].kind !== "off";
export const done = (g: Game, s: number) => g.tokens[s].every((p) => p >= HOME);

export function newGame(seats: Seat[], per: number): Game {
  const first = seats.findIndex((s) => s.kind !== "off");
  return {
    seats: seats.map((s) => ({ ...s })),
    per,
    tokens: seats.map(() => Array.from({ length: per }, () => -1)),
    turn: Math.max(0, first),
    dice: 0,
    rolls: 0,
    roller: Math.max(0, first),
    sixes: 0,
    phase: "roll",
    places: [],
    last: null,
    moves: 0,
    note: "",
  };
}

// which of this seat's tokens can move with this roll
export function movable(g: Game, seat: number, dice: number): number[] {
  const out: number[] = [];
  g.tokens[seat].forEach((p, t) => {
    if (p >= HOME) return;
    if (p < 0) {
      if (dice === 6) out.push(t);
      return;
    }
    if (p + dice <= HOME) out.push(t);
  });
  return out;
}

const clone = (g: Game): Game => ({ ...g, seats: g.seats.map((s) => ({ ...s })), tokens: g.tokens.map((a) => [...a]), places: [...g.places], last: g.last });

function nextSeat(g: Game, from: number): number {
  for (let i = 1; i <= SEATS; i++) {
    const s = (from + i) % SEATS;
    if (inGame(g, s) && !done(g, s)) return s;
  }
  return from;
}

function playersLeft(g: Game) {
  let n = 0;
  for (let s = 0; s < SEATS; s++) if (inGame(g, s) && !done(g, s)) n++;
  return n;
}

// roll the dice (r = the number, 1-6). Returns the new game.
export function roll(g0: Game, r: number): Game {
  const g = clone(g0);
  if (g.phase !== "roll") return g0;
  g.dice = r;
  g.rolls++;
  g.roller = g.turn;
  g.note = "";
  if (r === 6) g.sixes++;
  if (g.sixes >= 3) {
    g.note = "THREE 6s · TURN OVER";
    return endTurn(g, false);
  }
  if (movable(g, g.turn, r).length === 0) {
    g.note = "NO MOVE";
    return endTurn(g, false);
  }
  g.phase = "move";
  return g;
}

function endTurn(g: Game, again: boolean): Game {
  if (!again || done(g, g.turn)) {
    g.turn = nextSeat(g, g.turn);
    g.sixes = 0;
  }
  g.phase = "roll";
  return g;
}

// move token `tok` of the seat whose turn it is
export function move(g0: Game, tok: number): Game {
  if (g0.phase !== "move" || !movable(g0, g0.turn, g0.dice).includes(tok)) return g0;
  const g = clone(g0);
  const s = g.turn;
  const from = g.tokens[s][tok];
  const to = from < 0 ? 0 : from + g.dice;
  g.tokens[s][tok] = to;
  const cap: LastMove["cap"] = [];
  // captures: only on the outside track, never on a safe square
  if (to <= 50) {
    const at = trackIndex(s, to);
    if (!SAFE.has(at)) {
      for (let o = 0; o < SEATS; o++) {
        if (o === s || !inGame(g, o)) continue;
        g.tokens[o].forEach((p, t) => {
          if (p >= 0 && p <= 50 && trackIndex(o, p) === at) {
            cap.push({ seat: o, tok: t, from: p });
            g.tokens[o][t] = -1;
          }
        });
      }
    }
  }
  g.moves++;
  g.last = { seat: s, tok, from, to, cap, n: g.moves };
  let again = g.dice === 6 || cap.length > 0 || to === HOME;
  if (to === HOME && done(g, s)) {
    g.places.push(s);
    again = false;
    // the game ends when the first player is done (the others are ranked by how far they got)
    g.phase = "over";
    for (const o of rankRest(g)) if (!g.places.includes(o)) g.places.push(o);
    g.note = `${g.seats[s].name} WINS`;
    return g;
  }
  if (playersLeft(g) <= 1) {
    g.phase = "over";
    return g;
  }
  g.note = cap.length ? "GOT ONE · ROLL AGAIN" : to === HOME ? "HOME · ROLL AGAIN" : g.dice === 6 ? "6 · ROLL AGAIN" : "";
  return endTurn(g, again);
}

// the seats still playing, best first (how far all their tokens got)
function rankRest(g: Game) {
  const left: number[] = [];
  for (let s = 0; s < SEATS; s++) if (inGame(g, s)) left.push(s);
  const score = (s: number) => g.tokens[s].reduce((a, p) => a + p + 1, 0);
  return left.sort((a, b) => score(b) - score(a));
}

// someone left in the middle of a game: a computer player takes over their colour
export function seatLeft(g0: Game, seat: number): Game {
  const g = clone(g0);
  g.seats[seat] = { ...g.seats[seat], kind: "cpu", left: true };
  return g;
}

// ---------------------------------------------------------------- the computer player
// Picks the best looking move: knock someone out > get home > come out of base > get away from danger > run the furthest token.
export function cpuPick(g: Game): number {
  const s = g.turn;
  const opts = movable(g, s, g.dice);
  if (!opts.length) return -1;
  // squares other players could hit next turn (1-6 steps in front of their tokens)
  const danger = new Set<number>();
  for (let o = 0; o < SEATS; o++) {
    if (o === s || !inGame(g, o)) continue;
    g.tokens[o].forEach((p) => {
      if (p < 0 || p > 50) return;
      for (let d = 1; d <= 6; d++) if (p + d <= 50) danger.add(trackIndex(o, p + d));
    });
  }
  let best = opts[0];
  let bestScore = -1e9;
  for (const t of opts) {
    const from = g.tokens[s][t];
    const to = from < 0 ? 0 : from + g.dice;
    let score = 0;
    if (to <= 50) {
      const at = trackIndex(s, to);
      if (!SAFE.has(at)) {
        for (let o = 0; o < SEATS; o++) {
          if (o === s || !inGame(g, o)) continue;
          g.tokens[o].forEach((p) => {
            if (p >= 0 && p <= 50 && trackIndex(o, p) === at) score += 100 + p; // knock out the ones that got far
          });
        }
      }
      if (SAFE.has(at)) score += 12;
      else if (danger.has(at)) score -= 30;
      if (from >= 0 && from <= 50 && danger.has(trackIndex(s, from)) && !SAFE.has(trackIndex(s, from))) score += 25; // run away
    }
    if (to === HOME) score += 60;
    else if (to > 50) score += 30;
    if (from < 0) score += 40;
    score += to * 0.3;
    score += Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
