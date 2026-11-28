"use client";

// THE CAR ON THE TURNTABLE (the kart menu and the garage): your driver in your car, painted, slowly turning round.
// Drag it (mouse or finger) to spin it yourself; let go and it carries on turning.
import { useEffect, useRef } from "react";
import { paintedSheet } from "../../../game/kart/garage";

const FW = 96, FH = 100; // one picture of the sheet (16 views down, 9 pictures across)

export default function CarSpin({ look, scale = 2.4, flames = false }: { look: string; scale?: number; flames?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLCanvasElement | null>(null);
  const ang = useRef(8.5); // start looking at the front
  const drag = useRef<{ x: number; a: number; moved: boolean } | null>(null);
  const fl = useRef(flames);
  fl.current = flames;

  // paint the sheet for this look (the old one stays up until the new one is ready, so colours swap without a flicker)
  useEffect(() => {
    let dead = false;
    paintedSheet(look)
      .then((s) => {
        if (!dead && s) sheet.current = s;
      })
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, [look]);

  useEffect(() => {
    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!drag.current) ang.current += dt * 1.6;
      const c = ref.current, s = sheet.current;
      if (c && s) {
        const x = c.getContext("2d")!;
        x.clearRect(0, 0, FW, FH);
        x.imageSmoothingEnabled = false;
        const row = ((Math.floor(ang.current) % 16) + 16) % 16;
        // (the 9 pictures: steer left x3, straight x3, steer right x3; in each three: no flames, flames, big flames)
        const pic = fl.current ? 4 + (Math.floor(now / 110) % 2) : 3;
        x.drawImage(s, pic * FW, row * FH, FW, FH, 0, 0, FW, FH);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={{ position: "relative", width: FW * scale, height: FH * scale, margin: "0 auto" }}>
      {/* the turntable under the car */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "8%",
          right: "8%",
          bottom: 0,
          height: 22 * scale,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(255,70,200,0.45) 0%, rgba(60,232,240,0.18) 55%, rgba(0,0,0,0) 72%)",
          border: "2px solid rgba(255,70,200,0.5)",
        }}
      />
      <canvas
        ref={ref}
        width={FW}
        height={FH}
        aria-label="Your car (drag to spin it)"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", imageRendering: "pixelated", touchAction: "none", cursor: "grab" }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, a: ang.current, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          ang.current = d.a - (e.clientX - d.x) / (6 * scale);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
    </div>
  );
}
