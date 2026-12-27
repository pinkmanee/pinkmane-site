"use client";

// PINKMANE WORLD on a web page: the world itself is game/world/world.js (the same one as the standalone file),
// and online goes through game/world/online.ts. Add ?local to the address to test online between two tabs
// (?local only works when you run the site on your own computer).
//
// THE DOOR: the world is closed for visitors and opens by itself while PINKMANE is live on Twitch (app/api/world/door.ts).
// Closed = this page shows the door screen instead of the world. PINKMANE gets in with the owner code (OWNER, bottom right
// of the door screen) or when logged in with PINKMANE's Discord. pinkmane.site/games/pink-world?door always shows the
// door screen, where you can also open the world by hand for a few hours and close it again.
import { Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { worldNet } from "../../../game/world/online";

// PINKMANE's own BEATS (only the beats, no songs): the world plays them in the background for everyone, in a mixed-up order.
// (beat: true = a beat. The stage only picks the songs when nobody finished the race.)
// To add one: put the mp3 in public/music/ and add a line here.
// sc: the song's SoundCloud page (players logged in with SoundCloud get a ♥ LIKE button while it plays).
const SONGS = [
  { title: "pinkmane random beat [cartman playing cart off a cart]", file: "/music/beat-6.mp3", beat: true },
  { title: "pinkmane random beat [jellycrystal]", file: "/music/beat-16.mp3", beat: true },
  { title: "pinkmane random beat [nightshade]", file: "/music/beat-12.mp3", beat: true },
  { title: "pinkmane random beat [skeleton trip]", file: "/music/beat-9.mp3", beat: true },
  { title: "pinkmane random beat [wicked kid]", file: "/music/beat-13.mp3", beat: true },
  { title: "pinkmane random beat [oggy spacesip]", file: "/music/beat-17.mp3", beat: true },
  { title: "pinkmane random beat [gotta dip]", file: "/music/beat-10.mp3", beat: true },
  { title: "pinkmane random beat [bumbu]", file: "/music/beat-11.mp3", beat: true },
  { title: "pinkmane random beat [bee attack]", file: "/music/beat-14.mp3", beat: true },
  { title: "pinkmane random beat [skate n create]", file: "/music/beat-15.mp3", beat: true },
  { title: "pinkmane random beat [ice cave]", file: "/sounds/song.mp3", beat: true },
  { title: "pinkmane random beat [bright colors]", file: "/music/beat-2.mp3", beat: true },
  { title: "pinkmane random beat [arcade decay]", file: "/music/beat-3.mp3", beat: true },
  { title: "pinkmane random beat [signature pickles]", file: "/music/beat-4.mp3", beat: true },
  { title: "pinkmane random beat [gabby chewing tobacco]", file: "/music/beat-5.mp3", beat: true },
  { title: "pinkmane random beat [lost keys]", file: "/music/beat-7.mp3", beat: true },
];

// YOUR VIDEOS AND VISUALS: no list to edit. Drop mp4s into public/videos (big screen, with sound) and public/visuals
// (top screen loops) and push: page.tsx finds them. You can also drag an mp4 straight onto the world (see the world's code).

// the world's blocky pixel font (everything in the world uses it, through the --pw-font setting)
const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--pw-font" });

type Clip = { title: string; file: string };
type DoorState = "checking" | "closed" | "open";
const TWITCH = "https://www.twitch.tv/pinkmanee";
const btn = { padding: "8px 10px", fontFamily: "var(--pw-font), monospace", fontSize: 13, color: "#ece6ff", background: "rgba(10,4,20,0.7)", border: "2px solid #ece6ff", textDecoration: "none", cursor: "pointer" } as const;

// remote: true = the iPad remote page (it only shows your control panel and asks for the owner code itself: no door)
export default function PinkWorld({ videos = [], visuals = [], remote = false }: { videos?: Clip[]; visuals?: Clip[]; remote?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [door, setDoor] = useState<DoorState>(remote ? "open" : "checking");
  const [isOpen, setIsOpen] = useState(false); // open for everyone right now?
  const [byHand, setByHand] = useState(false); // opened by hand?
  const [ownerOk, setOwnerOk] = useState(false); // the owner code was right (or PINKMANE's Discord)
  const [askCode, setAskCode] = useState(false);
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  // THE DOOR: ask the site whether the world is open
  useEffect(() => {
    if (remote) return;
    const q = new URLSearchParams(window.location.search);
    const home = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (q.has("local") && home) {
      setDoor("open"); // testing between two tabs on your own computer
      return;
    }
    const showDoor = q.has("door");
    let gone = false;
    const check = (first: boolean) => {
      fetch("/api/world/open")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (gone) return;
          const open = !!d && d.open === true;
          setIsOpen(open);
          if (d && d.owner === true) setOwnerOk(true);
          if (first) setDoor(!showDoor && d && (open || d.owner === true) ? "open" : "closed");
          else if (open && !showDoor) setDoor((was) => (was === "closed" ? "open" : was)); // PINKMANE went live: the door opens by itself
        })
        .catch(() => {
          if (!gone && first) setDoor("closed");
        });
    };
    check(true);
    const t = window.setInterval(() => check(false), 60000);
    return () => {
      gone = true;
      window.clearInterval(t);
    };
  }, [remote]);

  // the world itself starts once the door is open
  useEffect(() => {
    if (door !== "open") return;
    let world: { destroy(): void } | null = null;
    let dead = false;
    const home = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const local = home && new URLSearchParams(window.location.search).has("local");
    import("../../../game/world/world.js").then((m) => {
      if (!dead && box.current) world = m.startWorld(box.current, { net: worldNet(local), songs: SONGS, videos, visuals });
    });
    return () => {
      dead = true;
      world?.destroy();
    };
  }, [door]);

  // the owner code: check it, or flip the switch (set: "open" = open by hand, "auto" = only while live)
  const knock = (set?: "open" | "auto") => {
    if (busy) return;
    setBusy(true);
    setNote("");
    fetch("/api/world/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ owner: code, set }) })
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => null) }))
      .then(({ ok, d }) => {
        if (!ok || !d) {
          setNote((d && d.error) || "COULDN'T ASK THE SITE · TRY AGAIN");
          return;
        }
        setOwnerOk(true);
        setIsOpen(d.open === true);
        setByHand(d.hand === true);
        if (set === "open") setNote("OPEN FOR EVERYONE FOR 6 HOURS");
        if (set === "auto") setNote(d.open ? "BACK TO AUTOMATIC · YOU'RE LIVE, SO IT'S STILL OPEN" : "CLOSED · IT OPENS WHEN YOU GO LIVE");
      })
      .catch(() => setNote("COULDN'T ASK THE SITE · TRY AGAIN"))
      .finally(() => setBusy(false));
  };

  const backToGames = () => {
    try {
      sessionStorage.setItem("pinkmane-open-games", "1");
    } catch {}
  };

  return (
    <div className={pixel.variable} style={{ position: "fixed", inset: 0, background: "#000", overflow: "hidden", fontFamily: "var(--pw-font), monospace" }}>
      <div ref={box} style={{ position: "absolute", inset: 0 }} />

      {door === "closed" && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 20, textAlign: "center", color: "#ece6ff", background: "radial-gradient(circle at 50% 40%, #2a0a3c 0%, #0a0414 70%)" }}>
          <div style={{ fontSize: "clamp(22px, 6vw, 44px)", fontWeight: 700, color: "#ff5fd2", letterSpacing: 2 }}>PINKMANE WORLD</div>
          {isOpen ? (
            <div style={{ fontSize: "clamp(13px, 3.4vw, 18px)" }}>THE WORLD IS OPEN RIGHT NOW</div>
          ) : (
            <>
              <div style={{ fontSize: "clamp(13px, 3.4vw, 18px)" }}>THE WORLD IS CLOSED</div>
              <div style={{ fontSize: "clamp(11px, 2.8vw, 14px)", opacity: 0.8, maxWidth: 420 }}>IT OPENS WHEN PINKMANE IS LIVE ON TWITCH. THIS PAGE LETS YOU IN BY ITSELF WHEN THE STREAM STARTS.</div>
              <a href={TWITCH} target="_blank" rel="noopener noreferrer" style={{ ...btn, borderColor: "#ff5fd2", color: "#ff5fd2" }}>
                FOLLOW ON TWITCH
              </a>
            </>
          )}

          {ownerOk && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", marginTop: 6 }}>
              <button type="button" style={{ ...btn, borderColor: "#7dffb0", color: "#7dffb0" }} onClick={() => setDoor("open")}>
                ENTER THE WORLD
              </button>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                <button type="button" style={btn} disabled={busy} onClick={() => knock("open")}>
                  OPEN FOR EVERYONE (6 HOURS)
                </button>
                <button type="button" style={btn} disabled={busy} onClick={() => knock("auto")}>
                  ONLY WHILE I&apos;M LIVE
                </button>
              </div>
              {byHand && <div style={{ fontSize: 11, opacity: 0.7 }}>RIGHT NOW: OPENED BY HAND</div>}
            </div>
          )}

          {askCode && !ownerOk && (
            <form
              style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}
              onSubmit={(e) => {
                e.preventDefault();
                knock();
              }}
            >
              <input
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="OWNER CODE"
                autoFocus
                autoComplete="off"
                style={{ ...btn, cursor: "text", width: 180, outline: "none" }}
              />
              <button type="submit" style={btn} disabled={busy || !code}>
                OK
              </button>
            </form>
          )}
          {note && <div style={{ fontSize: 12, color: "#ffd35f" }}>{note}</div>}

          {!askCode && !ownerOk && (
            <button type="button" onClick={() => setAskCode(true)} style={{ position: "absolute", right: 12, bottom: 12, padding: "8px 10px", fontFamily: "var(--pw-font), monospace", fontSize: 11, color: "#ece6ff", opacity: 0.35, background: "none", border: "none", cursor: "pointer" }}>
              OWNER
            </button>
          )}
        </div>
      )}

      <Link href="/" onClick={backToGames} style={{ position: "absolute", left: 12, bottom: 12, ...btn }}>
        ← GAMES
      </Link>
    </div>
  );
}
