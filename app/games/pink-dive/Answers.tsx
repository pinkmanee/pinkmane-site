"use client";

// PINK DIVE / PINK MINE: "WHAT COULD I HAVE SAID?" (opens from the results).
// For each question of the game you just played: your answer, the ONE IN A MILLION answers, the DEEP CUTS, and (for the
// daily dive) what today's other divers really said, the rarest first: "ONLY YOU SAID THIS", "1 OF 14 DIVERS"...
// The lists come from game/dive (answersOf), what the others said from the server (app/api/dive, ?said=).

import { useEffect, useState } from "react";
import { TIERS, type Prompt } from "../../../game/dive/prompts";
import { answersOf } from "../../../game/dive/daily";

type Mine = { answer: string | null; tier: number };
type Said = { players: number; said: { a: string; n: number }[][] };
const FIRST = 8; // how many answers show before "+ MORE"

function Chips({ list, tier }: { list: string[]; tier: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? list.slice(0, 120) : list.slice(0, FIRST);
  return (
    <div className="pa-chips">
      {shown.map((a) => (
        <span key={a} className="pa-chip" style={{ borderColor: TIERS[tier].color }}>
          {a}
        </span>
      ))}
      {!all && list.length > FIRST && (
        <button className="pa-more" onClick={() => setAll(true)}>
          + {Math.min(120, list.length) - FIRST} MORE
        </button>
      )}
    </div>
  );
}

export default function Answers({ prompts, mine, dive, device, onClose }: { prompts: Prompt[]; mine: Mine[]; dive: number | null; device: string; onClose: () => void }) {
  const [open, setOpen] = useState(0); // which question is unfolded
  const [said, setSaid] = useState<Said | null>(null);
  useEffect(() => {
    if (dive === null) return; // (practice: there are no other divers)
    let gone = false;
    fetch(`/api/dive?dive=${dive}&said=${encodeURIComponent(device)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!gone && j && Array.isArray(j.said)) setSaid(j as Said);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [dive, device]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);

  return (
    <div className="pd-menu-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pd-panel pd-menu pd-shop" role="dialog" aria-label="The best answers">
        <h2 className="pd-menu-title">THE RAREST ANSWERS</h2>
        <div className="pd-menu-sub">tap a question to see what was hiding down there</div>
        {prompts.map((p, i) => {
          const me = mine[i];
          const on = open === i;
          const others = said?.said[i] ?? [];
          return (
            <div key={`${p.id}-${i}`} className={`pa-q ${on ? "pa-on" : ""}`}>
              <button className="pa-head" onClick={() => setOpen(on ? -1 : i)} aria-expanded={on}>
                <span className="pa-n">{i + 1}</span>
                <span className="pa-t">{p.q}</span>
                <span className="pa-me" style={{ color: me && me.tier >= 0 ? TIERS[me.tier].color : "rgba(255,255,255,0.4)" }}>
                  {me?.answer ?? "NO ANSWER"}
                </span>
              </button>
              {on && (
                <div className="pa-body">
                  <div className="pa-label" style={{ color: TIERS[4].color }}>
                    ★ {TIERS[4].name} · -1,000 m EACH
                  </div>
                  <Chips key={`m${p.id}`} list={answersOf(p, 4)} tier={4} />
                  <div className="pa-label" style={{ color: TIERS[3].color }}>
                    {TIERS[3].name} · -700 m EACH
                  </div>
                  <Chips key={`d${p.id}`} list={answersOf(p, 3)} tier={3} />
                  {others.length > 0 && said && (
                    <>
                      <div className="pa-label" style={{ color: "#9fe8ff" }}>
                        WHAT TODAY&apos;S {said.players} DIVER{said.players === 1 ? "" : "S"} SAID
                      </div>
                      {others.slice(0, 12).map((x) => {
                        const you = me?.answer === x.a;
                        return (
                          <div key={x.a} className={`pa-said ${you ? "pa-you" : ""}`}>
                            <span>{x.a}</span>
                            <span>{x.n === 1 ? (you ? "ONLY YOU ★" : "ONLY 1 DIVER ★") : `${x.n} DIVERS${you ? " (YOU TOO)" : ""}`}</span>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <button className="pd-btn" style={{ marginTop: 14 }} onClick={onClose}>
          CLOSE
        </button>
      </div>
      <style>{`
        .pa-q { margin-top: 8px; border: 2px solid rgba(255, 255, 255, 0.25); background: rgba(42, 20, 56, 0.6); text-align: left; }
        .pa-on { border-color: ${TIERS[4].color}; }
        .pa-head { display: flex; gap: 8px; align-items: baseline; width: 100%; padding: 10px 8px; font-family: inherit; font-size: 8px; line-height: 1.6; color: #fff; background: none; border: none; cursor: pointer; text-align: left; text-shadow: 1px 1px 0 #000; }
        .pa-n { color: #9fe8ff; }
        .pa-t { flex: 1.4; }
        .pa-me { flex: 1; text-align: right; }
        .pa-body { padding: 0 8px 12px; }
        .pa-label { margin: 10px 0 6px; font-size: 8px; }
        .pa-chips { display: flex; flex-wrap: wrap; gap: 5px; }
        .pa-chip { padding: 5px 7px; font-size: 8px; line-height: 1.4; color: #fff; background: #12041c; border: 1px solid; }
        .pa-more { font-family: inherit; font-size: 8px; padding: 5px 7px; color: #12041c; background: #ffd84a; border: none; cursor: pointer; }
        .pa-said { display: flex; justify-content: space-between; gap: 8px; padding: 5px 2px; font-size: 8px; line-height: 1.5; border-bottom: 1px dashed rgba(255, 255, 255, 0.18); }
        .pa-you { color: #ffd84a; }
      `}</style>
    </div>
  );
}
