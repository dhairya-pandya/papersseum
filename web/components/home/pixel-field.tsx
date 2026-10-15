"use client";

import { useEffect, useRef } from "react";
import { PLAYER_COLORS } from "@/lib/colors";

const CELL = 18; // px per cell
const FADE = 0.012; // intensity lost per frame
const SLOT_EVERY_MS = 1400; // the cursor's colour cycles through the five slots

// A faint grid behind the hero. Moving the pointer paints a fading trail of
// cells in the current slot colour, like steering a bot across the board.
// Static (no painting) with reduced motion; paused when offscreen.
export function PixelField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cols = 0;
    let rows = 0;
    let heat = new Float32Array(0);
    let tint = new Uint8Array(0);
    let raf = 0;
    let visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rgb = PLAYER_COLORS.map((hex) => {
      const n = parseInt(hex.slice(1), 16);
      return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
    });

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      cols = Math.ceil(r.width / CELL);
      rows = Math.ceil(r.height / CELL);
      heat = new Float32Array(cols * rows);
      tint = new Uint8Array(cols * rows);
    };

    let last: [number, number] | null = null;
    const paint = (cx: number, cy: number) => {
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return;
      const slot = Math.floor(performance.now() / SLOT_EVERY_MS) % rgb.length;
      const i = cy * cols + cx;
      heat[i] = 1;
      tint[i] = slot;
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const cx = Math.floor((e.clientX - r.left) / CELL);
      const cy = Math.floor((e.clientY - r.top) / CELL);
      // Fill the gap between samples so fast moves still leave an unbroken trail.
      if (last) {
        const steps = Math.max(Math.abs(cx - last[0]), Math.abs(cy - last[1]));
        for (let s = 1; s <= steps; s++) {
          paint(Math.round(last[0] + ((cx - last[0]) * s) / steps), Math.round(last[1] + ((cy - last[1]) * s) / steps));
        }
      } else paint(cx, cy);
      last = [cx, cy];
      if (!raf && visible) raf = requestAnimationFrame(tick);
    };
    const onLeave = () => (last = null);

    const tick = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cols * CELL, rows * CELL);
      let alive = false;
      for (let i = 0; i < heat.length; i++) {
        const h = heat[i];
        if (h <= 0) continue;
        alive = true;
        ctx.fillStyle = `rgba(${rgb[tint[i]]},${(h * 0.55).toFixed(3)})`;
        ctx.fillRect((i % cols) * CELL + 1, Math.floor(i / cols) * CELL + 1, CELL - 2, CELL - 2);
        heat[i] = h - FADE;
      }
      raf = alive && visible ? requestAnimationFrame(tick) : 0;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    const host = canvas.parentElement ?? canvas;
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
