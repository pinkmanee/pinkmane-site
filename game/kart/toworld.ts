// PINK KART -> PINKMANE WORLD's stage show: the STREAM lobby's code, and each race's top 2 (whose songs get played).
// It goes two ways at once, so the world gets it whichever device it's open on:
//  - to tabs of this same browser (BroadcastChannel), and
//  - over the internet, on the world's channel, as PINKMANE (only when you host the lobby as PINKMANE with your owner code).
import type { Wire } from "./net";

let wire: Wire | null = null;

export function setWorldWire(w: Wire | null) {
  if (wire && wire !== w) wire.close();
  wire = w;
}

export function toWorld(msg: Record<string, unknown>) {
  const m = { ...msg, at: Date.now() };
  try {
    const bc = new BroadcastChannel("pinkmane-show");
    bc.postMessage(m);
    bc.close();
  } catch {}
  try {
    wire?.send("kart", m);
  } catch {}
}
