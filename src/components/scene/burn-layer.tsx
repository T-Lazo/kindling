"use client";

import { useEffect, useRef } from "react";
import { stoke } from "@/lib/fire";
import { createProgram, NOISE } from "@/lib/gl";

const VERTEX = `
attribute vec2 aCorner;
uniform vec2 uView, uCenter, uSize;
uniform float uTurn;
varying vec2 vUv;
void main() {
  vUv = aCorner + 0.5;
  vec2 p = aCorner * uSize;
  p = vec2(p.x * cos(uTurn) - p.y * sin(uTurn), p.x * sin(uTurn) + p.y * cos(uTurn)) + uCenter;
  vec2 clip = p / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

// The paper chars, glows at the edge, then is gone, working up from the bottom.
const FRAGMENT = `
precision highp float;
uniform sampler2D uImage;
uniform float uBurn, uSeed;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 size = vec2(2.0, 3.0);
  vec2 q = abs(vUv - 0.5) * size - (size * 0.5 - 0.09);
  float mask = 1.0 - smoothstep(-0.01, 0.01, length(max(q, 0.0)) - 0.09);
  float paper = (1.0 - vUv.y) * 0.6 + fbm(vUv * vec2(5.0, 7.5) + uSeed) * 0.6;
  float left = paper - uBurn * 1.3;
  vec3 color = texture2D(uImage, vUv).rgb;
  color = mix(color, vec3(0.05, 0.03, 0.02), smoothstep(0.22, 0.03, left) * 0.93);
  vec3 ember = mix(vec3(0.93, 0.42, 0.12), vec3(1.0, 0.88, 0.6), smoothstep(0.035, 0.0, left));
  color = mix(color, ember, smoothstep(0.06, 0.0, left));
  float alpha = mask * smoothstep(-0.012, 0.0, left);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

type Poster = { image: HTMLImageElement; x: number; y: number; width: number; height: number; turn: number };
type Burn = Poster & { texture: WebGLTexture; started: number; seed: number; toX: number; toY: number; fed: boolean };

const DURATION = 950;
let ignite: ((poster: Poster) => void) | null = null;

/** Drops a poster into the campfire. Does nothing if WebGL is missing, so the film just disappears. */
export function burnPoster(poster: Poster) {
  if (ignite) ignite(poster);
  else stoke(0.8);
}

/** One canvas over the page that draws every poster currently on its way into the fire. */
export function BurnLayer() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const layer = createProgram(canvas, VERTEX, FRAGMENT);
    if (!layer) return;
    const { gl, uniform } = layer;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const burns: Burn[] = [];
    let frame = 0;

    const draw = (now: number) => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniform("uView"), window.innerWidth, window.innerHeight);
      for (let i = burns.length - 1; i >= 0; i--) {
        const burn = burns[i];
        const t = Math.max(0, now - burn.started) / DURATION;
        if (t >= 1) {
          gl.deleteTexture(burn.texture);
          burns.splice(i, 1);
          continue;
        }
        if (t > 0.5 && !burn.fed) {
          burn.fed = true;
          stoke(0.9);
        }
        const fall = t * t * (1.6 - 0.6 * t);
        const drift = 1 - (1 - t) ** 2;
        const scale = 1 - 0.62 * fall;
        gl.bindTexture(gl.TEXTURE_2D, burn.texture);
        gl.uniform2f(
          uniform("uCenter"),
          burn.x + (burn.toX - burn.x) * drift,
          burn.y + (burn.toY - burn.y) * fall,
        );
        gl.uniform2f(uniform("uSize"), burn.width * scale, burn.height * scale);
        gl.uniform1f(uniform("uTurn"), burn.turn * (1 - t) - 0.25 * t);
        gl.uniform1f(uniform("uBurn"), Math.max(0, t * 1.08 - 0.06));
        gl.uniform1f(uniform("uSeed"), burn.seed);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      frame = burns.length ? requestAnimationFrame(draw) : 0;
    };

    ignite = (poster) => {
      const pixels = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.round(window.innerWidth * pixels);
      const height = Math.round(window.innerHeight * pixels);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, poster.image);
      } catch {
        stoke(0.8);
        return;
      }
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const fire = document.getElementById("campfire")?.getBoundingClientRect();
      burns.push({
        ...poster,
        texture,
        started: performance.now(),
        seed: Math.random() * 20,
        toX: fire ? fire.left + fire.width / 2 : window.innerWidth / 2,
        toY: fire ? fire.bottom - 90 : window.innerHeight,
        fed: false,
      });
      cancelAnimationFrame(frame);
      draw(performance.now());
    };

    return () => {
      ignite = null;
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40 size-full" />;
}
