import { createAudio, type AudioBus } from "@/game/audio";
import { buildSprites, type SpriteBook } from "@/game/sprites";

export const CAR_IDS = ["twin", "bones", "shark", "mud", "rod", "scorch", "hunter"] as const;
export type CarId = (typeof CAR_IDS)[number];
export const THEME_IDS = ["room", "kitchen", "garden"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

type CarStyle = {
  body: string;
  bodyDeep: string;
  dash: string;
  dashDeep: string;
  accent: string;
  rim: string;
  glow: string;
  boost: number;
  decay: number;
  cd: number;
};

const CARS: Record<CarId, CarStyle> = {
  twin: { body: "#ff6a2c", bodyDeep: "#e24e12", dash: "#ff8d4d", dashDeep: "#d4541c", accent: "#3aa0ff", rim: "#ffd056", glow: "#b7e4ff", boost: 7.2, decay: 4.2, cd: 1.15 },
  bones: { body: "#f4efe6", bodyDeep: "#d9cfc0", dash: "#efe6ff", dashDeep: "#cbb6ea", accent: "#b07cff", rim: "#fffdf8", glow: "#dcc6ff", boost: 6.2, decay: 4, cd: 1.2 },
  shark: { body: "#2b8fd0", bodyDeep: "#1c6eaa", dash: "#3aa0e0", dashDeep: "#1f6fa8", accent: "#d7f4ff", rim: "#ffd056", glow: "#9adcff", boost: 6.4, decay: 4, cd: 1.15 },
  mud: { body: "#c4844a", bodyDeep: "#8d5a2b", dash: "#b77743", dashDeep: "#7a4e28", accent: "#d7a36a", rim: "#5c4632", glow: "#e0b07a", boost: 5.6, decay: 3.6, cd: 1.25 },
  rod: { body: "#ef3d3d", bodyDeep: "#c81e1e", dash: "#ff5a4a", dashDeep: "#d6362c", accent: "#ffd056", rim: "#f4f4f4", glow: "#ffe7a0", boost: 6.8, decay: 4.1, cd: 1.15 },
  scorch: { body: "#ff7a1a", bodyDeep: "#e23b12", dash: "#ff6436", dashDeep: "#d84315", accent: "#ffd056", rim: "#2a2e35", glow: "#ffc27a", boost: 7, decay: 4.3, cd: 1.15 },
  hunter: { body: "#3cbe6e", bodyDeep: "#249456", dash: "#34a864", dashDeep: "#1f7d48", accent: "#e6ff9a", rim: "#1c2430", glow: "#c6f59a", boost: 9, decay: 8.5, cd: 0.9 },
};

const INK = "#1c2430";
const DRAW = 72;
const LAP = 500;
const Z_BASE = 0.9;
const Z_STEP = 0.17;

type Actor = {
  z: number;
  offset: number;
  kind: string;
  role: "decor" | "hit" | "star";
  react: number;
  cool: number;
  ahead: number;
};

type Sample = {
  idx: number;
  p1x: number;
  p1y: number;
  p1w: number;
  p1s: number;
  p2x: number;
  p2y: number;
  p2w: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  color: string;
  grav: number;
  shape: "dot" | "star";
};

type Sim = {
  z: number;
  speed: number;
  playerX: number;
  playerV: number;
  yaw: number;
  steer: number;
  steerVis: number;
  boost: number;
  turboCd: number;
  fx: number;
  hopT: number;
  bounce: number;
  wallCd: number;
  time: number;
  mode: "menu" | "race";
  car: CarId;
  theme: ThemeId;
  starShow: number;
  fullTimer: number;
  spawnAcc: number;
};

export type GameHandle = {
  setCar: (id: CarId) => void;
  setTrack: (id: ThemeId) => void;
  setMode: (mode: "menu" | "race") => void;
  setMuted: (muted: boolean) => void;
  calibrate: () => void;
  unlockAudio: () => void;
  turbo: () => void;
  ui: () => void;
  dispose: () => void;
};

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      setKeys: (codes: string[]) => void;
      setSteer?: (v: number) => void;
    };
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function rgbOf(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

function mix(a: string, b: string, t: number) {
  const A = rgbOf(a);
  const B = rgbOf(b);
  const u = clamp(t, 0, 1);
  return `rgb(${(A[0] + (B[0] - A[0]) * u) | 0},${(A[1] + (B[1] - A[1]) * u) | 0},${(A[2] + (B[2] - A[2]) * u) | 0})`;
}

function roundPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function trap(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  w1: number,
  x2: number,
  y2: number,
  w2: number,
) {
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1);
  ctx.lineTo(x1 + w1, y1);
  ctx.lineTo(x2 + w2, y2);
  ctx.lineTo(x2 - w2, y2);
  ctx.closePath();
}

function buildCurves() {
  const curves = new Array<number>(LAP);
  for (let i = 0; i < LAP; i++) curves[i] = Math.sin(i * 0.045) * 0.03 + Math.sin(i * 0.012 + 0.7) * 0.016;
  return curves;
}

function buildActors(theme: ThemeId): Actor[] {
  const decor =
    theme === "room"
      ? ["bed", "shelf", "lamp", "dino", "block0", "block1", "block2"]
      : theme === "kitchen"
        ? ["fridge", "table", "pot", "fruit", "shelf"]
        : ["tree", "bush", "flower", "tree", "bush"];
  const hits =
    theme === "room" ? ["trex", "pillow"] : theme === "kitchen" ? ["banana", "napkin"] : ["ball", "can"];
  const out: Actor[] = [];
  for (let i = 4; i < LAP; i++) {
    if (i % 2 === 0) {
      const side = i % 4 === 0 ? -1 : 1;
      out.push({
        z: i + 0.2,
        offset: side * (1.42 + (i % 4) * 0.08),
        kind: decor[i % decor.length]!,
        role: "decor",
        react: 0,
        cool: -1,
        ahead: 0,
      });
    }
    if (i % 27 === 14) {
      const lane = ((i / 27) | 0) % 3;
      out.push({
        z: i + 0.45,
        offset: (lane - 1) * 0.46,
        kind: hits[((i / 27) | 0) % hits.length]!,
        role: "hit",
        react: 0,
        cool: -1,
        ahead: 0,
      });
    }
    if (i % 18 === 7) {
      const lane = ((i / 18) | 0) % 3;
      out.push({
        z: i + 0.3,
        offset: (lane - 1) * 0.36,
        kind: "star",
        role: "star",
        react: 0,
        cool: -1,
        ahead: 0,
      });
    }
  }
  return out;
}

function wrapAhead(objZ: number, camZ: number) {
  let a = objZ - (camZ % LAP);
  if (a > LAP / 2) a -= LAP;
  if (a < -LAP / 2) a += LAP;
  return a;
}

function metrics(w: number, h: number) {
  const dashH = Math.min(Math.max(h * 0.34, 168), 300);
  const dashTop = h - dashH;
  const horizon = Math.min(h * 0.33, dashTop * 0.58);
  return { dashTop, horizon: Math.max(64, horizon) };
}

function shoulderHex(theme: ThemeId, alt: boolean) {
  if (theme === "room") return alt ? "#f3c1d8" : "#f8e1ec";
  if (theme === "kitchen") return alt ? "#f6e2c4" : "#e7cfae";
  return alt ? "#7dcf6a" : "#5bb86a";
}

function fogHex(theme: ThemeId) {
  if (theme === "room") return "#ffd7b0";
  if (theme === "kitchen") return "#f6e6cf";
  return "#d3f0ff";
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "rgba(255,255,255,0.86)";
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 26, y + 4, 24, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 24, y + 6, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, horizon: number, theme: ThemeId, time: number) {
  const skyTop = theme === "garden" ? "#8fd0ff" : theme === "kitchen" ? "#f8ead4" : "#ffd2a8";
  const skyBot = theme === "garden" ? "#e8f7ff" : theme === "kitchen" ? "#d9ebf8" : "#fff3e4";
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
  g.addColorStop(0, skyTop);
  g.addColorStop(1, skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (theme === "garden") {
    const sunR = Math.min(w, h) * 0.055;
    ctx.fillStyle = "rgba(255,208,86,0.28)";
    ctx.beginPath();
    ctx.arc(w * 0.8, horizon * 0.36, sunR * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd056";
    ctx.beginPath();
    ctx.arc(w * 0.8, horizon * 0.36, sunR, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) cloud(ctx, ((time * 14 + i * w * 0.38) % (w + 200)) - 80, horizon * (0.2 + i * 0.14));
    ctx.fillStyle = "#b7e89a";
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= w; x += 16) ctx.lineTo(x, horizon - 20 - Math.sin(x * 0.012) * 14 - Math.sin(x * 0.028 + 1) * 8);
    ctx.lineTo(w, horizon + 2);
    ctx.lineTo(0, horizon + 2);
    ctx.fill();
    return;
  }

  if (theme === "room") {
    ctx.fillStyle = "#f6c7a6";
    ctx.fillRect(0, horizon * 0.42, w, horizon);
    const ww = Math.min(200, w * 0.3);
    roundPath(ctx, w * 0.64, horizon * 0.12, ww, horizon * 0.4, 14);
    ctx.fillStyle = "#c5ebff";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#f0b56a";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.64 + ww / 2, horizon * 0.12);
    ctx.lineTo(w * 0.64 + ww / 2, horizon * 0.52);
    ctx.moveTo(w * 0.64, horizon * 0.32);
    ctx.lineTo(w * 0.64 + ww, horizon * 0.32);
    ctx.stroke();
    roundPath(ctx, w * 0.1, horizon * 0.18, Math.min(78, w * 0.16), horizon * 0.28, 10);
    ctx.fillStyle = "#ff8fb8";
    ctx.fill();
    roundPath(ctx, w * 0.28, horizon * 0.26, Math.min(64, w * 0.14), horizon * 0.24, 10);
    ctx.fillStyle = "#ffd056";
    ctx.fill();
    ctx.fillStyle = "rgba(255,208,86,0.4)";
    ctx.beginPath();
    ctx.arc(w * 0.16, horizon * 0.1, 26, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.fillStyle = "#f7efe6";
  ctx.fillRect(0, horizon * 0.38, w, horizon);
  for (let i = 0; i < 5; i++) {
    const cw = w / 5;
    ctx.fillStyle = i % 2 ? "#edd9b8" : "#e4cba6";
    roundPath(ctx, i * cw + 8, horizon * 0.06, cw - 16, horizon * 0.36, 10);
    ctx.fill();
  }
  ctx.fillStyle = "#d5e2ea";
  ctx.beginPath();
  ctx.arc(w * 0.32, horizon * 0.52, 16, 0, Math.PI * 2);
  ctx.arc(w * 0.4, horizon * 0.56, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff8fb8";
  ctx.beginPath();
  ctx.arc(w * 0.72, horizon * 0.28, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7dcf6a";
  ctx.beginPath();
  ctx.arc(w * 0.78, horizon * 0.3, 8, 0, Math.PI * 2);
  ctx.fill();
}

function gauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  value: number,
  face: string,
  needle: string,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.08);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.strokeStyle = "#5c6778";
  for (let i = 0; i <= 5; i++) {
    const a = Math.PI * 0.75 + (i / 5) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
    ctx.lineTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(value, 0, 1) * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
  ctx.strokeStyle = needle;
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = needle;
  ctx.fill();
}

function skull(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#fffaf3";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.08, r * 0.18, 0, Math.PI * 2);
  ctx.arc(x + r * 0.32, y - r * 0.08, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x - r * 0.36, y - r * 0.14, r * 0.06, 0, Math.PI * 2);
  ctx.arc(x + r * 0.28, y - r * 0.14, r * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.28, r * 0.28, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = "#ffb6cf";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.55, y + r * 0.05, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.55, y + r * 0.05, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
}

function flame(ctx: CanvasRenderingContext2D, x: number, y: number, hgt: number, color: string, core: string) {
  if (hgt < 6) return;
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y - hgt * 0.38, hgt * 0.26, hgt * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(x, y - hgt * 0.24, hgt * 0.12, hgt * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStarShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const b = a + Math.PI / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(b) * r * 0.45, y + Math.sin(b) * r * 0.45);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawCockpit(ctx: CanvasRenderingContext2D, w: number, h: number, sim: Sim) {
  const car = CARS[sim.car];
  const { dashTop } = metrics(w, h);
  const tilt = -sim.steerVis * 0.15;
  ctx.save();
  ctx.translate(w / 2, h * 0.62);
  ctx.rotate(tilt);
  ctx.translate(-w / 2, -h * 0.62);

  const pillar = Math.max(36, Math.min(w * 0.1, 120));
  const roof = Math.min(64, h * 0.08);
  const m = 100;
  ctx.fillStyle = car.bodyDeep;
  roundPath(ctx, -m, -m, pillar + m, h + m * 2, 22);
  ctx.fill();
  roundPath(ctx, w - pillar, -m, pillar + m, h + m * 2, 22);
  ctx.fill();
  ctx.fillStyle = car.body;
  roundPath(ctx, -m, -m, w + m * 2, roof + m, 16);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(pillar, roof * 0.35, w - pillar * 2, 7);

  const hood = ctx.createLinearGradient(0, dashTop - 40, 0, h);
  hood.addColorStop(0, car.body);
  hood.addColorStop(0.35, car.bodyDeep);
  hood.addColorStop(1, car.dashDeep);
  ctx.fillStyle = hood;
  ctx.beginPath();
  ctx.moveTo(-m, h + m);
  ctx.lineTo(-20, dashTop + 24);
  ctx.quadraticCurveTo(w / 2, dashTop - 28, w + 20, dashTop + 24);
  ctx.lineTo(w + m, h + m);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = car.dash;
  roundPath(ctx, pillar * 0.2, dashTop + 6, w - pillar * 0.4, h, 26);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = car.bodyDeep;
  ctx.stroke();

  const wheelR = Math.min(w * 0.19, (h - dashTop) * 0.46, 148);
  const wx = w * 0.5;
  const wy = dashTop + (h - dashTop) * 0.62;
  const speed01 = clamp((sim.speed + sim.boost * 0.35) / 18, 0, 1);
  const gr = Math.min(46, wheelR * 0.42);

  if (sim.car === "twin") {
    gauge(ctx, wx - wheelR * 0.95, wy - wheelR * 0.72, gr, speed01, "#fff6e8", car.accent);
    gauge(ctx, wx + wheelR * 0.95, wy - wheelR * 0.72, gr, clamp(speed01 * 0.92 + sim.fx * 0.2, 0, 1), "#fff6e8", "#ffd056");
  } else if (sim.car === "bones") {
    skull(ctx, wx, wy - wheelR * 0.78, gr * 1.15);
  } else if (sim.car === "hunter") {
    gauge(ctx, wx, wy - wheelR * 0.78, gr * 1.05, speed01, "#eaffc8", INK);
    ctx.strokeStyle = car.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx, wy - wheelR * 0.78 - gr * 0.45);
    ctx.lineTo(wx, wy - wheelR * 0.78 + gr * 0.45);
    ctx.moveTo(wx - gr * 0.45, wy - wheelR * 0.78);
    ctx.lineTo(wx + gr * 0.45, wy - wheelR * 0.78);
    ctx.stroke();
  } else {
    const face = sim.car === "shark" ? "#e7f7ff" : sim.car === "mud" ? "#f0d2ae" : "#fff6e8";
    gauge(ctx, wx, wy - wheelR * 0.8, gr * 1.05, speed01, face, sim.car === "scorch" ? "#ff6a2c" : car.bodyDeep);
  }

  if (sim.car === "shark") {
    ctx.fillStyle = car.accent;
    ctx.beginPath();
    ctx.moveTo(pillar + 8, dashTop + 18);
    ctx.lineTo(pillar + 36, dashTop - 16);
    ctx.lineTo(pillar + 54, dashTop + 22);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w - pillar - 8, dashTop + 18);
    ctx.lineTo(w - pillar - 36, dashTop - 16);
    ctx.lineTo(w - pillar - 54, dashTop + 22);
    ctx.fill();
  }

  if (sim.car === "mud") {
    ctx.fillStyle = "#6d4a2e";
    for (let i = 0; i < 5; i++) {
      const x = pillar + 30 + i * ((w - pillar * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(x, dashTop + 18 + (i % 2) * 6, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sim.car === "scorch") {
    for (let i = 0; i < 6; i++) {
      const x = w * 0.2 + i * w * 0.12;
      const hgt = 18 + Math.sin(sim.time * 2.2 + i) * 6;
      flame(ctx, x, dashTop + 8, hgt, "#ff7a1a", "#ffd056");
    }
  }

  if (sim.car === "rod") {
    drawStarShape(ctx, w * 0.78, dashTop + 46, 16, "#ffd056");
  }

  const bubbleW = Math.min(92, w * 0.22);
  const bx = w / 2;
  const by = dashTop + 28;
  roundPath(ctx, bx - bubbleW / 2, by - 11, bubbleW, 22, 11);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx - sim.steerVis * bubbleW * 0.32, by, 7, 0, Math.PI * 2);
  ctx.fillStyle = Math.abs(sim.steerVis) < 0.12 ? "#3cbe6e" : "#ffd056";
  ctx.fill();

  drawWheel(ctx, wx, wy, wheelR, -sim.steerVis * 1.15, car, sim.bounce);
  drawFx(ctx, w, h, sim, wy, wheelR);

  const mw = Math.min(130, w * 0.24);
  roundPath(ctx, w / 2 - mw / 2, roof + 6, mw, 34, 10);
  ctx.fillStyle = "#243140";
  ctx.fill();
  ctx.fillStyle = sim.theme === "garden" ? "#8fd0ff" : sim.theme === "kitchen" ? "#f6e6cf" : "#ffd7b0";
  ctx.fillRect(w / 2 - mw / 2 + 8, roof + 12, mw - 16, 20);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(w / 2 - mw / 2 + 10, roof + 14, 18, 6);

  ctx.restore();
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  car: CarStyle,
  bounce: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = 1 + Math.sin(clamp(bounce, 0, 1) * Math.PI) * 0.05;
  ctx.scale(s, 1 / s);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#232833";
  ctx.fill();
  ctx.lineWidth = r * 0.07;
  ctx.strokeStyle = "#12151b";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  ctx.fillStyle = car.rim;
  ctx.fill();
  ctx.strokeStyle = car.bodyDeep;
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
    ctx.lineTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = car.accent;
  ctx.fill();
  ctx.fillStyle = "#fff6e8";
  ctx.fillRect(-r * 0.07, -r * 0.96, r * 0.14, r * 0.22);
  ctx.restore();
}

function drawFx(ctx: CanvasRenderingContext2D, w: number, h: number, sim: Sim, wy: number, wheelR: number) {
  const fx = sim.fx;
  const t = sim.time;
  const car = sim.car;
  if (car === "twin" || fx > 0.02) {
    if (car === "twin") {
      for (const side of [-1, 1]) {
        const pulse = 0.82 + 0.18 * Math.sin(t * 4.5 + side);
        flame(ctx, w / 2 + side * wheelR * 1.5, h + 8, (26 + 120 * fx) * pulse, "#5eb6ff", "#e7f6ff");
      }
    }
  }
  if (car === "bones") {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.35 + i * 0.25) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - p) * (0.2 + fx * 0.55);
      ctx.fillStyle = "#d2b6ff";
      ctx.beginPath();
      ctx.ellipse(w / 2 + Math.sin(t * 1.4 + i) * 36, h - 10 - p * (50 + 90 * fx), 18 + p * 22, 14 + p * 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (car === "shark" && fx > 0.02) {
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.9 + i / 6) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - p) * fx * 0.85;
      ctx.fillStyle = "#bfe9ff";
      ctx.beginPath();
      ctx.ellipse(w / 2 + (i - 2.5) * 28, wy - p * (70 + 40 * fx), 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (car === "mud" && fx > 0.02) {
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.7 + i * 0.2) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - p) * (0.25 + fx * 0.6);
      ctx.fillStyle = "#8d5a2b";
      ctx.beginPath();
      ctx.ellipse(w / 2 + (i - 2) * 34, h - 16 - p * 50, 14 + p * 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (car === "rod" && fx > 0.02) {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.8 + i * 0.22) % 1;
      drawStarShape(ctx, w / 2 - 80 + i * 50, h - 30 - p * 70 * fx, 8 + fx * 8, `rgba(255,208,86,${(1 - p) * 0.9})`);
    }
  }
  if (car === "scorch") {
    const pulse = 0.85 + 0.15 * Math.sin(t * 3.4);
    flame(ctx, w / 2, h + 6, (34 + 130 * fx) * pulse, "#ff7a1a", "#ffe1a8");
    flame(ctx, w / 2 - wheelR, h - 4, (20 + 70 * fx) * pulse, "#ffb15a", "#fff0c8");
    flame(ctx, w / 2 + wheelR, h - 4, (20 + 70 * fx) * pulse, "#ffb15a", "#fff0c8");
  }
  if (car === "hunter" && fx > 0.02) {
    ctx.strokeStyle = "#e6ff9a";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < 3; i++) {
      const y = wy - wheelR * 0.2 - i * 26 - (1 - fx) * 10;
      ctx.save();
      ctx.globalAlpha = fx * (0.35 + i * 0.15);
      ctx.beginPath();
      ctx.moveTo(w / 2 - 28, y + 16);
      ctx.lineTo(w / 2, y);
      ctx.lineTo(w / 2 + 28, y + 16);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function screenAngle() {
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === "number") return angle;
  const legacy = (window as Window & { orientation?: number }).orientation;
  return typeof legacy === "number" ? legacy : 0;
}

export function createGame(
  canvas: HTMLCanvasElement,
  opts: {
    car: CarId;
    track: ThemeId;
    muted: boolean;
    turboEl: () => HTMLElement | null;
    onStars: (n: number, full: boolean) => void;
  },
): GameHandle {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas non disponibile");
  const ctx: CanvasRenderingContext2D = context;
  const audio: AudioBus = createAudio();
  audio.setMuted(opts.muted);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const book: SpriteBook = buildSprites();
  const curves = buildCurves();
  let actors = buildActors(opts.track);
  const samples: Sample[] = Array.from({ length: DRAW }, () => ({
    idx: 0,
    p1x: 0,
    p1y: 0,
    p1w: 0,
    p1s: 0,
    p2x: 0,
    p2y: 0,
    p2w: 0,
  }));
  const pool: Particle[] = [];
  const keys = new Set<string>();
  let probe: Set<string> | null = null;
  let forced: number | null = null;
  let gyroSteer = 0;
  let lastGyro = 0;
  let lastTilt: number | null = null;
  let neutral = 0;
  let haveNeutral = false;
  let pointerOn = false;
  let pointerId = -1;
  let pointerSteer = 0;
  let lastShow = -1;
  let lastFull = false;
  let viewW = 1;
  let viewH = 1;

  const sim: Sim = {
    z: 6,
    speed: 4.6,
    playerX: 0,
    playerV: 0,
    yaw: 0,
    steer: 0,
    steerVis: 0,
    boost: 0,
    turboCd: 0,
    fx: 0,
    hopT: -1,
    bounce: 0,
    wallCd: 0,
    time: 0,
    mode: "menu",
    car: opts.car,
    theme: opts.track,
    starShow: 0,
    fullTimer: 0,
    spawnAcc: 0,
  };

  function emitStars() {
    const full = sim.fullTimer > 0;
    if (sim.starShow !== lastShow || full !== lastFull) {
      lastShow = sim.starShow;
      lastFull = full;
      opts.onStars(sim.starShow, full);
    }
  }

  function burst(x: number, y: number, color: string, n: number, shape: "dot" | "star" = "dot") {
    const count = reduce ? Math.ceil(n / 2) : n;
    for (let i = 0; i < count; i++) {
      let slot = pool.find((p) => p.life <= 0);
      if (!slot) {
        if (pool.length > 64) return;
        slot = { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0.5, r: 8, color, grav: 40, shape: "dot" };
        pool.push(slot);
      }
      const a = Math.random() * Math.PI * 2;
      const s = 50 + Math.random() * 110;
      slot.x = x;
      slot.y = y;
      slot.vx = Math.cos(a) * s;
      slot.vy = Math.sin(a) * s - 30;
      slot.life = 0.45 + Math.random() * 0.25;
      slot.max = slot.life;
      slot.r = 6 + Math.random() * 8;
      slot.color = color;
      slot.grav = 40;
      slot.shape = shape;
    }
  }

  function readSteer() {
    if (forced != null) return clamp(forced, -1, 1);
    const ks = probe ?? keys;
    let key = 0;
    if (ks.has("KeyA") || ks.has("ArrowLeft")) key += 1;
    if (ks.has("KeyD") || ks.has("ArrowRight")) key -= 1;
    if (key !== 0) return clamp(key, -1, 1);
    const fresh = performance.now() - lastGyro < 800;
    if (fresh && Math.abs(gyroSteer) > 0.04) return gyroSteer;
    if (pointerOn) return pointerSteer;
    if (fresh) return gyroSteer;
    return 0;
  }

  function fireTurbo() {
    if (sim.mode !== "race") return;
    const car = CARS[sim.car];
    const charge = sim.turboCd <= 0 ? 1 : Math.max(0.3, 1 - sim.turboCd / car.cd);
    sim.boost = car.boost * (0.42 + 0.58 * Math.min(1, charge));
    sim.turboCd = car.cd;
    sim.fx = 1;
    if (sim.car === "mud") sim.hopT = 0;
    audio.turbo(sim.car);
    if (!reduce) {
      try {
        navigator.vibrate?.(10);
      } catch {
        /* no vibration */
      }
    }
    const color = CARS[sim.car].glow;
    burst(viewW * 0.5, viewH * 0.62, color, sim.car === "rod" ? 10 : 6, sim.car === "rod" ? "star" : "dot");
  }

  function update(dt: number) {
    sim.time += dt;
    const target = readSteer();
    sim.steer += (target - sim.steer) * (1 - Math.exp(-7 * dt));
    sim.steerVis += (sim.steer - sim.steerVis) * (1 - Math.exp(-6 * dt));
    sim.yaw += sim.steer * 1.7 * dt;

    if (sim.mode === "menu" && Math.abs(target) < 0.02) {
      const sway = Math.sin(sim.time * 0.32) * 0.14;
      sim.playerX += (sway - sim.playerX) * (1 - Math.exp(-1.4 * dt));
      sim.playerV = 0;
    } else {
      sim.playerV += -sim.steer * 2.7 * dt;
      sim.playerV *= Math.exp(-3.3 * dt);
      if (Math.abs(sim.playerX) > 0.7) sim.playerV -= Math.sign(sim.playerX) * 1.1 * dt;
      sim.playerX += sim.playerV * dt;
      sim.wallCd -= dt;
      const lim = 0.86;
      if (Math.abs(sim.playerX) > lim) {
        const side = Math.sign(sim.playerX);
        sim.playerX = side * lim;
        if (side * sim.playerV > 0 && sim.wallCd <= 0) {
          sim.playerV = -side * 1.2;
          sim.wallCd = 0.48;
          if (sim.mode === "race") {
            sim.speed *= 0.9;
            sim.bounce = 1;
            audio.boing();
            burst(viewW * 0.5 - side * 40, viewH * 0.48, "#ffd056", 8);
          }
        } else if (side * sim.playerV > 0) sim.playerV = 0;
      }
    }

    const cruise = sim.mode === "race" ? 10 : 4.6;
    const goal = cruise + sim.boost;
    sim.speed += (goal - sim.speed) * (1 - Math.exp(-1.55 * dt));
    sim.boost = Math.max(0, sim.boost - dt * CARS[sim.car].decay);
    sim.z += sim.speed * dt;
    sim.turboCd = Math.max(0, sim.turboCd - dt);
    sim.fx *= Math.exp(-1.15 * dt);
    if (sim.hopT >= 0) {
      sim.hopT += dt / 0.95;
      if (sim.hopT >= 1) sim.hopT = -1;
    }
    if (sim.bounce > 0) sim.bounce = Math.max(0, sim.bounce - dt * 2);
    if (sim.fullTimer > 0) {
      sim.fullTimer -= dt;
      if (sim.fullTimer <= 0) {
        sim.starShow = 0;
        emitStars();
      }
    }

    if (sim.mode === "race") {
      for (const a of actors) {
        if (a.react > 0) a.react = Math.max(0, a.react - dt * 1.15);
        if (a.role === "decor") continue;
        const ahead = wrapAhead(a.z, sim.z);
        if (ahead > 0.5 || ahead < -0.18) continue;
        const hitR = a.role === "star" ? 0.34 : 0.38;
        if (Math.abs(sim.playerX - a.offset) > hitR) continue;
        if (sim.z <= a.cool) continue;
        a.cool = sim.z + (a.role === "star" ? 18 : 12);
        a.react = 1;
        if (a.role === "star") {
          audio.chime();
          burst(viewW * (0.5 + a.offset * 0.2), viewH * 0.42, "#ffd056", 7, "star");
          if (sim.starShow < 5) sim.starShow += 1;
          if (sim.starShow >= 5) {
            sim.starShow = 5;
            sim.fullTimer = 1.2;
            audio.chime();
          }
          emitStars();
        } else {
          sim.speed *= 0.78;
          sim.bounce = 1;
          audio.boing();
          burst(viewW * (0.5 + (a.offset - sim.playerX) * 0.25), viewH * 0.46, "#fff6e8", 9);
        }
      }
    } else {
      for (const a of actors) if (a.react > 0) a.react = Math.max(0, a.react - dt);
    }

    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    audio.engine(sim.speed, sim.boost);
  }

  function spriteOf(kind: string) {
    if (kind in book) return book[kind as keyof SpriteBook];
    return book.ball;
  }

  function render() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const bw = Math.max(1, Math.round(rect.width * dpr));
    const bh = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;
    viewW = w;
    viewH = h;
    const hop = sim.hopT >= 0 ? Math.sin(clamp(sim.hopT, 0, 1) * Math.PI) : 0;
    const base = metrics(w, h);
    const horizon = base.horizon - hop * h * 0.055;
    drawBackdrop(ctx, w, h, horizon, sim.theme, sim.time);

    const frac = sim.z - Math.floor(sim.z);
    const baseI = Math.floor(sim.z);
    let cx = 0;
    let cdx = -(curves[((baseI % LAP) + LAP) % LAP] ?? 0) * frac;
    for (let n = 0; n < DRAW; n++) {
      const idx = (((baseI + n) % LAP) + LAP) % LAP;
      const z1 = Z_BASE + (n - frac) * Z_STEP;
      const z2 = Z_BASE + (n + 1 - frac) * Z_STEP;
      const x1 = cx;
      cx += cdx;
      cdx += curves[idx] ?? 0;
      const x2 = cx;
      const s = samples[n]!;
      const p1 = project(z1, x1, w, horizon);
      const p2 = project(z2, x2, w, horizon);
      s.idx = idx;
      s.p1x = p1.x;
      s.p1y = p1.y;
      s.p1w = p1.road;
      s.p1s = p1.scale;
      s.p2x = p2.x;
      s.p2y = p2.y;
      s.p2w = p2.road;
    }

    const fogC = fogHex(sim.theme);
    for (let n = DRAW - 1; n >= 0; n--) {
      const s = samples[n]!;
      if (s.p1y <= s.p2y + 0.5) continue;
      const fog = (n / DRAW) ** 1.35;
      const alt = s.idx % 2 === 0;
      ctx.fillStyle = mix(shoulderHex(sim.theme, alt), fogC, fog);
      ctx.fillRect(0, s.p2y, w, s.p1y - s.p2y + 1.5);
      ctx.fillStyle = mix(alt ? "#ffb24a" : "#ff7a2c", fogC, fog);
      trap(ctx, s.p1x, s.p1y, s.p1w * 1.22, s.p2x, s.p2y, s.p2w * 1.22);
      ctx.fill();
      ctx.fillStyle = mix(alt ? "#6d7b8d" : "#627180", fogC, fog);
      trap(ctx, s.p1x, s.p1y, s.p1w, s.p2x, s.p2y, s.p2w);
      ctx.fill();
      if (s.idx % 4 === 0) {
        ctx.fillStyle = mix("#fff6e8", fogC, fog * 0.85);
        trap(ctx, s.p1x, s.p1y, s.p1w * 0.045, s.p2x, s.p2y, s.p2w * 0.045);
        ctx.fill();
      }
    }

    for (const a of actors) a.ahead = wrapAhead(a.z, sim.z);
    actors.sort((a, b) => b.ahead - a.ahead);
    for (const a of actors) {
      if (a.ahead < -0.35 || a.ahead > DRAW - 3) continue;
      if (a.role === "star" && sim.z < a.cool && a.react <= 0) continue;
      const f = a.ahead + frac;
      if (f < 0 || f >= DRAW - 1) continue;
      const i0 = Math.floor(f);
      const u = f - i0;
      const s0 = samples[i0]!;
      const s1 = samples[i0 + 1]!;
      const x = s0.p1x + (s1.p1x - s0.p1x) * u;
      const y = s0.p1y + (s1.p1y - s0.p1y) * u;
      const road = s0.p1w + (s1.p1w - s0.p1w) * u;
      const scale = s0.p1s + (s1.p1s - s0.p1s) * u;
      const img = spriteOf(a.kind);
      let height = Math.min(h * 0.42, Math.max(16, scale * h * 1.45));
      if (a.kind === "star") height *= 0.55;
      const bob = a.role === "star" ? Math.sin(sim.time * 2 + a.z) * (6 + scale * 16) : 0;
      const react = a.react;
      const lift = Math.sin(react * Math.PI) * height * 0.65;
      const squash = 1 + Math.sin(react * Math.PI) * (a.kind === "pillow" || a.kind === "ball" ? 0.4 : 0.12);
      let rot = Math.sin(react * Math.PI) * 0.8 * (a.offset < 0 ? -1 : 1);
      if (a.kind === "ball") rot += sim.time * 0.7;
      if (a.kind === "banana") rot += -0.4;
      blit(ctx, img, x + a.offset * road, y - bob, height / squash, squash, rot, lift);
    }

    for (const p of pool) {
      if (p.life <= 0) continue;
      const alpha = clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.shape === "star") drawStarShape(ctx, p.x, p.y, p.r, p.color);
      else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, p.r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawCockpit(ctx, w, h, sim);

    const charge = sim.turboCd <= 0 ? 1 : 1 - sim.turboCd / CARS[sim.car].cd;
    const el = opts.turboEl();
    if (el) {
      el.style.setProperty("--p", charge.toFixed(3));
      el.classList.toggle("is-ready", charge > 0.98 && sim.mode === "race");
    }
  }

  function project(z: number, curveX: number, w: number, horizon: number) {
    const zz = Math.max(0.2, z);
    const scale = 0.78 / zz;
    return {
      x: w / 2 + (curveX - sim.playerX) * scale * w * 0.85,
      y: horizon + scale * viewH * 0.5,
      road: scale * w * 0.42,
      scale,
    };
  }

  function blit(
    context: CanvasRenderingContext2D,
    img: HTMLCanvasElement,
    x: number,
    footY: number,
    height: number,
    squashX: number,
    rot: number,
    lift: number,
  ) {
    const dh = height;
    const dw = height * (img.width / img.height) * squashX;
    context.save();
    context.translate(x, footY - lift);
    context.rotate(rot);
    context.fillStyle = "rgba(28,36,48,0.15)";
    context.beginPath();
    context.ellipse(0, 4, Math.max(6, dw * 0.28), Math.max(3, dh * 0.05), 0, 0, Math.PI * 2);
    context.fill();
    context.drawImage(img, -dw / 2, -dh, dw, dh);
    context.restore();
  }

  function resize() {
    render();
  }

  function onOrient(e: DeviceOrientationEvent) {
    const g = e.gamma;
    const b = e.beta;
    if (g == null && b == null) return;
    const angle = screenAngle();
    let tilt = g ?? 0;
    if (angle === 90) tilt = b ?? 0;
    else if (angle === -90 || angle === 270) tilt = -(b ?? 0);
    else if (angle === 180) tilt = -(g ?? 0);
    if (Number.isNaN(tilt)) return;
    lastTilt = tilt;
    lastGyro = performance.now();
    if (!haveNeutral) {
      neutral = tilt;
      haveNeutral = true;
    }
    let d = tilt - neutral;
    const dead = 5;
    const span = 22;
    if (Math.abs(d) < dead) d = 0;
    else d = Math.sign(d) * (Math.abs(d) - dead);
    gyroSteer = clamp(-d / span, -1, 1);
  }

  function steerFrom(clientX: number) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    if (Math.abs(nx) < 0.08) return 0;
    return clamp(-nx * 1.05, -1, 1);
  }

  function onPointerDown(e: PointerEvent) {
    if (e.target !== canvas) return;
    pointerOn = true;
    pointerId = e.pointerId;
    pointerSteer = steerFrom(e.clientX);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }
  function onPointerMove(e: PointerEvent) {
    if (!pointerOn || e.pointerId !== pointerId) return;
    pointerSteer = steerFrom(e.clientX);
  }
  function onPointerUp(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;
    pointerOn = false;
    pointerSteer = 0;
  }

  function onKeyDown(e: KeyboardEvent) {
    keys.add(e.code);
    if (e.repeat) return;
    if (sim.mode === "race" && (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "Space")) e.preventDefault();
    if (e.code === "Space") {
      audio.unlock();
      fireTurbo();
    }
  }
  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function onBlur() {
    keys.clear();
    pointerOn = false;
  }
  function onVis() {
    if (document.visibilityState === "visible") audio.unlock();
  }
  function onOrientChange() {
    haveNeutral = false;
  }
  function onContext(e: Event) {
    e.preventDefault();
  }

  window.addEventListener("deviceorientation", onOrient);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("orientationchange", onOrientChange);
  document.addEventListener("visibilitychange", onVis);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("contextmenu", onContext);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const controlsTest = {
    getYaw: () => sim.yaw,
    getSpeed: () => sim.speed,
    setKeys: (codes: string[]) => {
      probe = codes.length ? new Set(codes) : null;
    },
    setSteer: (v: number) => {
      forced = v;
    },
  };
  window.__controlsTest = controlsTest;

  let raf = 0;
  let last = performance.now();
  let acc = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    let steps = 0;
    while (acc >= 1 / 60 && steps < 5) {
      update(1 / 60);
      acc -= 1 / 60;
      steps++;
    }
    render();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    setCar(id) {
      sim.car = id;
    },
    setTrack(id) {
      sim.theme = id;
      actors = buildActors(id);
    },
    setMode(mode) {
      sim.mode = mode;
      if (mode === "race") {
        sim.starShow = 0;
        sim.fullTimer = 0;
        emitStars();
        if (lastTilt != null) {
          neutral = lastTilt;
          haveNeutral = true;
        }
      }
    },
    setMuted(muted) {
      audio.setMuted(muted);
    },
    calibrate() {
      if (lastTilt != null) {
        neutral = lastTilt;
        haveNeutral = true;
      } else haveNeutral = false;
      audio.unlock();
      audio.pop();
    },
    unlockAudio() {
      audio.unlock();
    },
    turbo() {
      audio.unlock();
      fireTurbo();
    },
    ui() {
      audio.unlock();
      audio.pop();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("deviceorientation", onOrient);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("orientationchange", onOrientChange);
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("contextmenu", onContext);
      if (window.__controlsTest === controlsTest) delete window.__controlsTest;
      audio.dispose();
    },
  };
}
