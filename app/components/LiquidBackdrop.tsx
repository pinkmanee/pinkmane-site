"use client";

// THE SITE'S BACKGROUND, for game pages: the same 3 pictures as the home page (public/bg/mode1.png, mode2.png, mode3.png),
// with the same slow liquid wiggle. Which one you picked is remembered together with the home page's MODE buttons.
//
//   <LiquidBackdrop mode={mode} />            the picture, behind everything
//   BACKDROP_MODES[mode].accent / .light      that picture's colours, to tint the page with
//   loadBackdropMode() / saveBackdropMode(n)  remember the choice

import { useEffect, useRef } from "react";

export const BACKDROP_MODES = [
  { label: "MODE 1", src: "/bg/mode1.png", accent: "#d63cc8", light: "#f6d3ee", rgb: "214, 60, 200" }, // purple / pink
  { label: "MODE 2", src: "/bg/mode2.png", accent: "#6fd13a", light: "#d7efbc", rgb: "111, 209, 58" }, // green
  { label: "MODE 3", src: "/bg/mode3.png", accent: "#ff4a36", light: "#f8d0ca", rgb: "255, 74, 54" }, // red
];
const KEY = "pinkmane-bgmode"; // the same key as the home page

export function loadBackdropMode(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return n >= 0 && n < BACKDROP_MODES.length ? n : 0;
  } catch {
    return 0;
  }
}
export function saveBackdropMode(n: number) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {}
}

const VERT = `
attribute vec2 pos;
varying vec2 uv;
void main() {
  uv = pos * 0.5 + 0.5;
  uv.y = 1.0 - uv.y;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;
// every row slides left / right on a slow wave, and the picture fills the screen (like background-size: cover)
const FRAG = `
precision mediump float;
varying vec2 uv;
uniform sampler2D img;
uniform vec2 res;
uniform vec2 imgSize;
uniform float t;
uniform float wiggle;
void main() {
  vec2 px = uv * res;
  vec2 off = vec2(sin(t * 1.6 + px.y * 0.023) * wiggle, sin(t * 1.1 + px.x * 0.017) * wiggle * 0.5);
  vec2 p = uv + off / res;
  float pad = 1.0 - 2.0 * (wiggle + 12.0) / res.x;
  p = (p - 0.5) * pad + 0.5;
  float rs = res.x / res.y;
  float ri = imgSize.x / imgSize.y;
  vec2 sc = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  vec2 tc = (p - 0.5) * sc + 0.5;
  gl_FragColor = vec4(texture2D(img, tc).rgb, 1.0);
}`;

export default function LiquidBackdrop({ mode, dim = 0.25 }: { mode: number; dim?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const src = BACKDROP_MODES[mode]?.src ?? BACKDROP_MODES[0].src;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the still picture stays
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .4s";
    wrap.appendChild(canvas);
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) {
      canvas.remove();
      return;
    }
    const compile = (type: number, code: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    let frame = 0;
    let gone = false;
    const stop = () => {
      gone = true;
      cancelAnimationFrame(frame);
      canvas.remove();
    };
    if (!vs || !fs || !prog) return stop;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return stop;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("res");
    const uT = u("t");
    const uW = u("wiggle");
    const uImg = u("imgSize");

    const image = new Image();
    image.onload = () => {
      if (gone) return;
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
      if (image.naturalWidth > max || image.naturalHeight > max) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.uniform2f(uImg, image.naturalWidth, image.naturalHeight);
      canvas.style.opacity = "1";
      const t0 = performance.now();
      const draw = (now: number) => {
        if (gone) return;
        frame = requestAnimationFrame(draw);
        if (document.hidden) return;
        // half resolution: it's a soft wobbly picture, and this keeps phones cool
        const w = Math.max(2, Math.round(wrap.clientWidth / 2));
        const h = Math.max(2, Math.round(wrap.clientHeight / 2));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uT, (now - t0) / 1000);
        gl.uniform1f(uW, 7);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      frame = requestAnimationFrame(draw);
    };
    image.src = src;
    return stop;
  }, [src]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundColor: "#0a0410", backgroundImage: `url('${src}')`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      {/* a soft dark veil so the game on top stays easy to read */}
      <div style={{ position: "absolute", inset: 0, zIndex: 1, background: `radial-gradient(ellipse at center, rgba(8,2,14,${dim + 0.2}), rgba(8,2,14,${dim}))` }} />
    </div>
  );
}
