// PINKMANE WORLD online: the wire between players, on the same Ably setup as PINK KART (game/kart/net.ts).
//
// Going online asks the site for a pass (app/api/world/token). The site checks your name (the scoreboard's word filter,
// and PINKMANE needs your owner code) and puts the name inside the pass, so nobody can pretend to be someone else.
// Everyone in the same room is on one channel: world:PUBLIC (the public world) or world:ABCD (a room code).
//
// LOCAL TEST MODE (pinkmane.site/games/pink-world?local): the same thing between tabs of one browser, without Ably.

import { AblyWire, LocalWire, Pass, type Wire } from "../kart/net";
import { cleanMusicLink } from "../kart/links";

export type WorldLink = { clientId: string; name: string; room: string; wire: Wire };
type Ticket = { token: string; expires: number; clientId: string; name: string; room: string };

function playerId(): string {
  try {
    const old = sessionStorage.getItem("pw-id");
    if (old && /^[a-z0-9]{12}$/.test(old)) return old;
  } catch {}
  const id = Array.from({ length: 12 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");
  try {
    sessionStorage.setItem("pw-id", id);
  } catch {}
  return id;
}

export function worldNet(local: boolean) {
  return {
    // the stage's song links: SoundCloud, YouTube or Spotify only (the same rule as PINK KART's stream mode)
    cleanLink: (raw: string) => cleanMusicLink(raw),
    async connect(o: { name: string; room: string; owner?: string; sendOnly?: boolean }): Promise<WorldLink> {
      const id = playerId();
      if (local) {
        const name = o.name.toUpperCase().replace(/[^A-Z0-9 _.\-]/g, "").slice(0, 12) || "TESTER";
        const room = o.room || "PUBLIC", me = `${id}~${name}`;
        return { clientId: me, name, room, wire: new LocalWire(`world:${room}`, me) };
      }
      const ask = async (): Promise<Ticket> => {
        const r = await fetch("/api/world/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, name: o.name, room: o.room, owner: o.owner || undefined }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "COULDN'T CONNECT");
        return j as Ticket;
      };
      const t = await ask();
      const pass = new Pass(t.token, t.expires, async () => {
        const n = await ask();
        return { token: n.token, expires: n.expires };
      });
      return { clientId: t.clientId, name: t.name, room: t.room, wire: new AblyWire(`world:${t.room}`, t.clientId, pass, !o.sendOnly) };
    },
  };
}
