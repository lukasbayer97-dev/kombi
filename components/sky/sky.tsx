"use client";

import { useEffect, useRef } from "react";
import type { Season } from "@/lib/data/types";
import { WAVE } from "@/lib/motion";
import { COLORS_PER_SKY, hexToLab, matchSheets, SKIES, WAVES, type Ground } from "@/lib/skies";
import { FRAGMENT, MAX_SHEETS, VERTEX } from "./shader";

/** left, top, width, height · strength, soft edge, hour, fold · 5 colors with their height */
const VALUES = 8 + COLORS_PER_SKY * 4;
const STRENGTH = 4;
const SOFT = 5;
const HOUR = 6;

type Sheet = { season: Season; leaving: boolean; now: Float32Array; speed: Float32Array; /** Follows the goal, so that a sheet starts to move gently. */ lead: Float32Array; goal: Float32Array; wait: number };

/** Critically damped, so sheets glide into place without bouncing. */
const STIFFNESS = 34;
/** Seconds a sheet takes to get going. */
const EASE_IN = 0.13;
/** Skies that leave make room quickly. */
const STIFFNESS_LEAVING = 80;
/** How long a sky stays when a screen has no place for it yet, for example while the closet opens. */
const PATIENCE = 450;
const DRIFT_INTERVAL = 1000 / 24;
const TALLEST = 1800;

const PAINTS = Object.fromEntries(Object.entries(SKIES).map(([season, { colors }]) => [season, colors.flatMap(({ hex, at }) => [...hexToLab(hex), at])])) as Record<Season, number[]>;
const PAINTED = Object.fromEntries(Object.entries(WAVES).map(([ground, colors]) => [ground, new Float32Array(colors.flatMap(hexToLab))])) as Record<Ground, Float32Array>;

/** Paints the skies behind every page, at the places marked with SkySpot. */
export function Sky() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const paint = node && createPainter(node);
    // Without WebGL the marked places show a plain gradient, see globals.css.
    if (!node || !paint) return void (document.documentElement.toggleAttribute("data-plain-sky", true));
    document.documentElement.removeAttribute("data-plain-sky");

    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const sheets: Sheet[] = [];
    // A finger leaves no pointer behind that could point at something.
    const POINTED = matchMedia("(hover: hover)").matches ? ":hover, :focus-visible" : ":focus-visible";
    const chosen = () => document.querySelector<HTMLElement>("[data-wave]")?.dataset.wave as Ground | undefined;
    const start = chosen();
    /** Runs by the clock, because the page and the header are timed to it. */
    const wave = { ground: start, colors: Float32Array.from(PAINTED[start ?? "spring"]), level: start ? 1 : 0, from: 0, to: start ? 1 : 0, since: 0 };
    let frame = 0;
    let last = 0;
    let drawn = 0;
    let time = 0;
    let missing = 0;
    let slow = 0;
    let still = false;

    /** Sends the wave up or lets it sink. True while it moves. */
    function roll(now: number) {
      const ground = chosen();
      const to = ground ? 1 : 0;
      if (ground && ground !== wave.ground) {
        // The page still has the old color, so the new wave can rise over it.
        if (wave.level === 1) Object.assign(wave, { level: 0, to: 0 });
        wave.ground = ground;
        if (wave.level === 0) wave.colors.set(PAINTED[ground]);
      }
      // Changed halfway, the colors run into the new ones.
      if (wave.ground) PAINTED[wave.ground].forEach((value, i) => { wave.colors[i]! += (value - wave.colors[i]!) * 0.12; });
      if (to !== wave.to) Object.assign(wave, { from: wave.level, to, since: now });
      if (wave.level === wave.to) return false;
      const t = calm.matches ? 1 : Math.min(1, (now - wave.since) / (WAVE.whole * 1000));
      if (t === 1 && wave.ground) wave.colors.set(PAINTED[wave.ground]);
      wave.level = t === 1 ? to : wave.from + (to - wave.from) * t * t * (3 - 2 * t);
      return true;
    }

    function aim(now: number) {
      const spots = [...document.querySelectorAll<HTMLElement>("[data-sky]")].slice(0, MAX_SHEETS);
      if (spots.length === 0) {
        // The wave rolls over the skies, then they are gone.
        if (wave.level === 1) sheets.length = 0;
        if (wave.to === 1) return;
        missing ||= now;
        if (now - missing > PATIENCE) sheets.forEach(leave);
        return;
      }
      missing = 0;
      const top = node!.getBoundingClientRect();
      const matches = matchSheets(sheets, spots.map((spot) => spot.dataset.sky as Season));
      const kept = new Set(matches.map((i) => sheets[i]));
      sheets.forEach((sheet) => { if (!kept.has(sheet)) leave(sheet); });
      const placed = matches.map((i) => sheets[i]);
      spots.forEach((spot, i) => {
        const season = spot.dataset.sky as Season;
        const box = spot.getBoundingClientRect();
        // Greys out together with its link, see [data-dim] in globals.css.
        const link = spot.closest<HTMLElement>("[data-dim-item]");
        const dimmed = link && !link.matches(POINTED) && link.closest("[data-dim]")?.querySelector(`[data-dim-item]:is(${POINTED})`) ? 0.28 : 1;
        const goal = [box.left - top.left, box.top - top.top, box.width, box.height, Number(spot.dataset.strength) * dimmed, Number(spot.dataset.soft), Number(spot.dataset.hour), Number(spot.dataset.fold), ...PAINTS[season]];
        let sheet = placed[i];
        if (!sheet) {
          // A new sheet unrolls from its top edge.
          sheet = { season, leaving: false, now: Float32Array.from(goal), speed: new Float32Array(VALUES), lead: Float32Array.from(goal), goal: Float32Array.from(goal), wait: spots.length > 1 ? i * 0.09 : 0 };
          sheet.now[3] = 0;
          if (goal[SOFT]! > 1) sheet.now[STRENGTH] = 0;
          if (sheets.length >= MAX_SHEETS) sheets.splice(sheets.findIndex((old) => old.leaving), 1);
          sheets.push(sheet);
        }
        sheet.season = season;
        sheet.leaving = false;
        sheet.goal.set(goal);
      });
    }

    function leave(sheet: Sheet) {
      sheet.leaving = true;
      sheet.goal[STRENGTH] = 0;
      sheet.goal[SOFT] = 90; // dissolves into grain
      sheet.goal[HOUR] = 1;
    }

    /** Moves all sheets on. True while something still moves. */
    function move(seconds: number) {
      let moving = false;
      for (let i = sheets.length - 1; i >= 0; i--) {
        const { now, speed, lead, goal, leaving } = sheets[i]!;
        if (sheets[i]!.wait > 0 && !calm.matches) {
          sheets[i]!.wait -= seconds;
          moving = true;
          continue;
        }
        for (let v = 0; v < VALUES; v++) {
          if (calm.matches) {
            now[v] = lead[v] = goal[v]!;
            speed[v] = 0;
            continue;
          }
          const pull = leaving ? STIFFNESS_LEAVING : STIFFNESS;
          lead[v]! += (goal[v]! - lead[v]!) * (1 - Math.exp(-seconds / EASE_IN));
          const steps = 3;
          for (let n = 0; n < steps; n++) {
            speed[v]! += ((lead[v]! - now[v]!) * pull - speed[v]! * 2 * Math.sqrt(pull)) * (seconds / steps);
            now[v]! += speed[v]! * (seconds / steps);
          }
          const close = v < 4 || v === SOFT ? 0.3 : 0.002;
          if (Math.abs(goal[v]! - now[v]!) > close || Math.abs(speed[v]!) > close * 4) moving = true;
        }
        if (leaving && now[STRENGTH]! < 0.004) sheets.splice(i, 1);
      }
      return moving;
    }

    function tick(stamp: number) {
      frame = requestAnimationFrame(tick);
      // The skies unroll when the opening makes room for them.
      if (document.documentElement.dataset.splash === "on") return;
      const passed = last ? stamp - last : 16;
      last = stamp;
      const before = sheets.length;
      const rolling = roll(stamp);
      aim(stamp);
      const moving = move(Math.min(passed, 34) / 1000) || rolling;
      const drifting = !calm.matches && !still && sheets.length > 0 && stamp - drawn >= DRIFT_INTERVAL;
      const resized = paint!.fit(sheets);
      if (!moving && !drifting && !resized && before === 0 && sheets.length === 0) return;
      if (!moving && !drifting && !resized && !calm.matches && before === sheets.length) return;
      // A computer that cannot keep up gets a still sky, not a slow page.
      if (!moving && drawn) slow = stamp - drawn > 90 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 20) still = true;
      time += Math.min(stamp - drawn, 100) / 1000;
      drawn = stamp;
      paint!.draw(sheets, calm.matches ? 0 : time, wave);
    }

    frame = requestAnimationFrame(tick);
    const lost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      document.documentElement.toggleAttribute("data-plain-sky", true);
    };
    node.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("webglcontextlost", lost);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-clip">
      <canvas ref={canvas} className="absolute left-0 top-0" />
    </div>
  );
}

function createPainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("The sky could not be painted", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, "corner"), 2, gl.FLOAT, false, 0, 0);
  const place = (name: string) => gl.getUniformLocation(program, name);
  const at = { size: place("size"), density: place("density"), time: place("time"), rect: place("rect"), look: place("look"), colors: place("colors"), wave: place("wave"), waveColors: place("waveColors") };
  const rect = new Float32Array(MAX_SHEETS * 4);
  const look = new Float32Array(MAX_SHEETS * 4);
  const colors = new Float32Array(MAX_SHEETS * COLORS_PER_SKY * 4);
  let width = 0;
  let height = 0;
  let density = 0;

  return {
    /** Covers the window, or more where a sheet reaches further down the page. */
    fit(sheets: readonly Sheet[]) {
      const wide = document.documentElement.clientWidth;
      const tall = Math.min(TALLEST, Math.ceil(Math.max(innerHeight, ...sheets.map(({ goal }) => goal[1]! + goal[3]!))));
      const sharp = Math.min(devicePixelRatio || 1, 2);
      if (wide === width && tall === height && sharp === density) return false;
      [width, height, density] = [wide, tall, sharp];
      canvas.width = Math.round(wide * sharp);
      canvas.height = Math.round(tall * sharp);
      canvas.style.width = `${wide}px`;
      canvas.style.height = `${tall}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      return true;
    },
    draw(sheets: readonly Sheet[], time: number, wave: { level: number; colors: Float32Array }) {
      look.fill(0);
      sheets.slice(0, MAX_SHEETS).forEach(({ now }, i) => {
        rect.set(now.subarray(0, 4), i * 4);
        look.set(now.subarray(4, 8), i * 4);
        colors.set(now.subarray(8), i * COLORS_PER_SKY * 4);
      });
      gl.uniform2f(at.size, width, height);
      gl.uniform1f(at.density, density);
      gl.uniform1f(at.time, time);
      gl.uniform4fv(at.rect, rect);
      gl.uniform4fv(at.look, look);
      gl.uniform4fv(at.colors, colors);
      gl.uniform1f(at.wave, wave.level);
      gl.uniform3fv(at.waveColors, wave.colors);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
