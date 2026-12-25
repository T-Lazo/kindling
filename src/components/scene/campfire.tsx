"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { onStoke } from "@/lib/fire";
import { createProgram, NOISE } from "@/lib/gl";

const VERTEX = `
attribute vec2 aCorner;
varying vec2 vUv;
void main() {
  vUv = aCorner + 0.5;
  gl_Position = vec4(aCorner * 2.0, 0.0, 1.0);
}`;

// Three tongues of flame, coloured in flat bands so the fire matches the cut-paper forest.
const FRAGMENT = `
precision highp float;
uniform float uTime;
uniform float uPower;
varying vec2 vUv;
${NOISE}
float tongue(vec2 p, float lean, float size, float seed) {
  float time = uTime + seed * 10.0;
  float y = p.y / size;
  float rise = fbm(vec2(p.x * 2.0 + seed, p.y * 2.4 - time * 1.2)) - 0.5;
  float x = p.x - lean * p.y + rise * (0.08 + 0.8 * y * size);
  float width = 0.52 * size * pow(max(1.0 - y, 0.0), 0.8) * smoothstep(-0.25, 0.2, y);
  float body = 1.0 - abs(x) / max(width, 0.0001);
  float torn = (fbm(vec2(p.x * 3.6 - seed, p.y * 3.0 - time * 1.8)) - 0.5) * 1.5 * y;
  return body - torn;
}
void main() {
  vec2 p = vec2((vUv.x - 0.5) * 1.9, vUv.y);
  float size = mix(0.42, 0.98, clamp(uPower, 0.0, 1.2));
  float heat = tongue(p, 0.0, size, 0.0);
  heat = max(heat, tongue(p - vec2(-0.26, 0.0), 0.14, size * 0.66, 1.7) * 0.9);
  heat = max(heat, tongue(p - vec2(0.27, 0.0), -0.14, size * 0.6, 3.1) * 0.9);
  float soft = 0.03;
  vec3 color = vec3(0.70, 0.21, 0.09);
  color = mix(color, vec3(0.90, 0.41, 0.13), smoothstep(0.22 - soft, 0.22 + soft, heat));
  color = mix(color, vec3(0.97, 0.65, 0.25), smoothstep(0.45 - soft, 0.45 + soft, heat));
  color = mix(color, vec3(1.0, 0.88, 0.62), smoothstep(0.70 - soft, 0.70 + soft, heat));
  float alpha = smoothstep(0.02, 0.08, heat);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

type Ember = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number };

/** Where each log lands. The first three are always there; the rest arrive as films are kept. */
const LOGS = [
  { x: 74, y: 88, turn: -13, length: 150 },
  { x: 136, y: 86, turn: 14, length: 152 },
  { x: 106, y: 98, turn: 0, length: 148 },
  { x: 92, y: 74, turn: 24, length: 124 },
  { x: 146, y: 74, turn: -27, length: 122 },
  { x: 116, y: 62, turn: -8, length: 104 },
  { x: 128, y: 52, turn: 18, length: 92 },
];

export const MAX_EXTRA_LOGS = LOGS.length - 3;

/** Burns brighter and gains a log for every film kept, up to a full stack. */
export function Campfire({ kept = 0, className }: { kept?: number; className?: string }) {
  const flame = useRef<HTMLCanvasElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const target = useRef(0.5);

  useEffect(() => {
    target.current = 0.5 + Math.min(kept, 8) * 0.05;
  }, [kept]);

  useEffect(() => {
    const canvas = flame.current!;
    const embers = sky.current!;
    // Held here because React clears the ref before the last frame has been cancelled.
    const glow = light.current!;
    const pixels = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * pixels;
    canvas.height = canvas.clientHeight * pixels;
    embers.width = embers.clientWidth * pixels;
    embers.height = embers.clientHeight * pixels;
    const fire = createProgram(canvas, VERTEX, FRAGMENT);
    const pen = embers.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bits: Ember[] = [];
    let heat = target.current;
    let flare = 0;
    let frame = 0;
    let last = performance.now();
    let owed = 0;

    const spark = (strong: boolean) => {
      bits.push({
        x: embers.clientWidth / 2 + (Math.random() - 0.5) * 90,
        y: embers.clientHeight - 110 - Math.random() * 40,
        vx: (Math.random() - 0.5) * (strong ? 90 : 26),
        vy: -(strong ? 130 : 60) - Math.random() * (strong ? 150 : 60),
        age: 0,
        life: 1.4 + Math.random() * 2.2,
        size: 0.8 + Math.random() * 1.5,
      });
    };

    const paint = (seconds: number, power: number) => {
      if (fire) {
        const { gl, uniform } = fire;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(uniform("uTime"), seconds);
        gl.uniform1f(uniform("uPower"), power);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      const flicker = Math.sin(seconds * 7.3) * 0.03 + Math.sin(seconds * 12.7) * 0.025;
      glow.style.opacity = String(Math.min(1, 0.5 + power * 0.4 + flicker));
    };

    const tick = (now: number) => {
      const passed = Math.min((now - last) / 1000, 0.05);
      last = now;
      flare *= Math.exp(-passed * 1.7);
      heat += (target.current - heat) * Math.min(1, passed * 2);
      const power = Math.min(1.15, heat + flare * 0.6);
      paint(now / 1000, power);

      owed += passed * (2 + power * 6);
      while (owed > 1) {
        spark(false);
        owed--;
      }
      pen.setTransform(pixels, 0, 0, pixels, 0, 0);
      pen.clearRect(0, 0, embers.clientWidth, embers.clientHeight);
      for (let i = bits.length - 1; i >= 0; i--) {
        const bit = bits[i];
        bit.age += passed;
        if (bit.age > bit.life) {
          bits.splice(i, 1);
          continue;
        }
        const left = 1 - bit.age / bit.life;
        bit.vx += Math.sin(now / 420 + bit.life * 9) * 34 * passed;
        bit.vy *= 1 - 0.35 * passed;
        bit.x += bit.vx * passed;
        bit.y += bit.vy * passed;
        pen.globalAlpha = Math.min(1, left * 1.6);
        pen.fillStyle = left > 0.6 ? "#ffd48a" : left > 0.3 ? "#f4953f" : "#c14a1c";
        pen.beginPath();
        pen.arc(bit.x, bit.y, bit.size * (0.5 + left * 0.5), 0, 7);
        pen.fill();
      }
      pen.globalAlpha = 1;
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => cancelAnimationFrame(frame);

    if (still) {
      paint(4, heat);
      return;
    }

    // Nobody is looking, so don't burn their battery.
    const watcher = new IntersectionObserver(([entry]) =>
      entry.isIntersecting && !document.hidden ? start() : stop(),
    );
    watcher.observe(root.current!);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    const quiet = onStoke((amount) => {
      flare = Math.min(1.2, flare + amount);
      for (let i = 0; i < 26 * amount; i++) spark(true);
    });
    return () => {
      stop();
      quiet();
      watcher.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const logs = LOGS.slice(0, 3 + Math.min(kept, MAX_EXTRA_LOGS));

  return (
    <div ref={root} aria-hidden className={cn("pointer-events-none relative h-[300px] w-[300px]", className)}>
      <div
        ref={light}
        className="absolute bottom-[-150px] left-1/2 h-[460px] w-[1100px] max-w-[100vw] -translate-x-1/2 opacity-70"
        style={{
          background:
            "radial-gradient(closest-side, rgb(244 149 63 / 0.3), rgb(226 124 40 / 0.12) 45%, transparent)",
        }}
      />
      <canvas ref={sky} className="absolute bottom-0 left-1/2 h-[620px] w-[520px] max-w-[100vw] -translate-x-1/2" />
      <canvas ref={flame} className="absolute bottom-[52px] left-1/2 h-[250px] w-[260px] -translate-x-1/2" />
      <svg viewBox="0 0 260 130" className="absolute bottom-0 left-1/2 h-[130px] w-[260px] -translate-x-1/2">
        <ellipse cx="130" cy="106" rx="112" ry="17" fill="#0a100f" />
        <AnimatePresence>
          {logs.map((log, i) => (
            <motion.g
              key={i}
              initial={i < 3 ? false : { opacity: 0, y: -90, rotate: 30 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", duration: 0.55, bounce: 0.28 }}
            >
              <g transform={`rotate(${log.turn} ${log.x + 24} ${log.y})`}>
                <rect x={log.x - log.length / 2 + 24} y={log.y - 9} width={log.length} height="18" rx="8" fill="#3a2417" />
                <path
                  d={`M${log.x - log.length / 2 + 38} ${log.y - 5}h${log.length * 0.5}M${log.x - 8} ${log.y + 3}h${log.length * 0.3}`}
                  stroke="#a8541f"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <ellipse cx={log.x + log.length / 2 + 20} cy={log.y} rx="6" ry="9" fill="#b98455" />
                <ellipse cx={log.x + log.length / 2 + 20} cy={log.y} rx="3" ry="5" fill="none" stroke="#7d5230" />
              </g>
            </motion.g>
          ))}
        </AnimatePresence>
        {[14, 46, 82, 122, 162, 200, 232].map((x, i) => (
          <ellipse
            key={x}
            cx={x + 6}
            cy={i === 0 || i === 6 ? 106 : 116}
            rx={17}
            ry={i % 2 ? 10 : 11.5}
            fill={i % 2 ? "#2b3936" : "#33433f"}
          />
        ))}
      </svg>
    </div>
  );
}
