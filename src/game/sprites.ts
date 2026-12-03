const INK = "#1c2430";

function make(draw: (ctx: CanvasRenderingContext2D, s: number) => void, s = 256) {
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  draw(ctx, s);
  return c;
}

function blob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  stroke = true,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
}

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  blob(ctx, x, y, r, r * 1.08, "#fffdf8");
  blob(ctx, x + r * 0.15, y + r * 0.05, r * 0.42, r * 0.42, INK);
  blob(ctx, x - r * 0.15, y - r * 0.22, r * 0.16, r * 0.16, "#fff", false);
}

function shine(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

export function buildSprites() {
  const bed = make((ctx) => {
    blob(ctx, 128, 168, 96, 46, "#f0b56a");
    blob(ctx, 128, 150, 78, 34, "#7ec8ff");
    blob(ctx, 78, 132, 28, 20, "#fff6e8");
    blob(ctx, 168, 128, 22, 16, "#ff8fb8");
    shine(ctx, 100, 140, 18, 8);
  });

  const shelf = make((ctx) => {
    ctx.fillStyle = "#e0a15a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(48, 70, 160, 22, 8);
    ctx.roundRect(48, 140, 160, 22, 8);
    ctx.fill();
    ctx.stroke();
    const books = ["#ff6a2c", "#3cbe6e", "#2b8fd0", "#ffd056", "#b07cff"];
    books.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(62 + i * 28, 86, 20, 52);
      ctx.strokeRect(62 + i * 28, 86, 20, 52);
    });
  });

  const lamp = make((ctx) => {
    blob(ctx, 128, 78, 54, 40, "#ffd056");
    ctx.fillStyle = "rgba(255,208,86,0.35)";
    ctx.beginPath();
    ctx.ellipse(128, 86, 90, 64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 112);
    ctx.lineTo(128, 190);
    ctx.stroke();
    blob(ctx, 128, 206, 36, 14, "#f0b56a");
  });

  const dino = make((ctx) => {
    blob(ctx, 116, 168, 62, 40, "#7dcf6a");
    blob(ctx, 176, 124, 40, 32, "#7dcf6a");
    blob(ctx, 70, 176, 28, 16, "#7dcf6a");
    eye(ctx, 190, 116, 10);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(186, 136, 12, 0.2, Math.PI - 0.2);
    ctx.stroke();
    blob(ctx, 108, 176, 26, 16, "#d9f5b8", false);
    blob(ctx, 150, 150, 8, 8, "#ffd056", false);
  });

  const trex = make((ctx) => {
    blob(ctx, 118, 170, 70, 48, "#3cbe6e");
    blob(ctx, 186, 112, 48, 40, "#3cbe6e");
    blob(ctx, 64, 168, 34, 18, "#3cbe6e");
    blob(ctx, 100, 214, 16, 22, "#2f9a58");
    blob(ctx, 146, 214, 16, 22, "#2f9a58");
    eye(ctx, 204, 102, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(198, 124, 16, 0.15, Math.PI - 0.2);
    ctx.stroke();
    blob(ctx, 112, 176, 32, 20, "#c8f0a4", false);
    blob(ctx, 150, 150, 10, 10, "#ffd056", false);
    blob(ctx, 92, 154, 8, 8, "#ff8fb8", false);
  });

  const pillow = make((ctx) => {
    blob(ctx, 128, 140, 86, 58, "#ff8fb8");
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 92);
    ctx.quadraticCurveTo(150, 140, 128, 188);
    ctx.stroke();
  });

  const fridge = make((ctx) => {
    ctx.fillStyle = "#f7fbff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(58, 36, 140, 190, 18);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(70, 120);
    ctx.lineTo(186, 120);
    ctx.stroke();
    ctx.strokeStyle = "#2b8fd0";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(168, 78);
    ctx.lineTo(168, 104);
    ctx.moveTo(168, 140);
    ctx.lineTo(168, 176);
    ctx.stroke();
  });

  const table = make((ctx) => {
    blob(ctx, 128, 96, 90, 22, "#f0b56a");
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(78, 110);
    ctx.lineTo(70, 210);
    ctx.moveTo(178, 110);
    ctx.lineTo(186, 210);
    ctx.stroke();
    blob(ctx, 128, 78, 16, 16, "#ff6a2c");
  });

  const pot = make((ctx) => {
    blob(ctx, 128, 96, 36, 28, "#3cbe6e");
    blob(ctx, 108, 110, 22, 16, "#2f9a58");
    blob(ctx, 150, 108, 20, 14, "#67c36a");
    ctx.fillStyle = "#ef4d4d";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(70, 130);
    ctx.lineTo(186, 130);
    ctx.lineTo(168, 210);
    ctx.lineTo(88, 210);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  const fruit = make((ctx) => {
    blob(ctx, 108, 150, 40, 40, "#ef4d4d");
    blob(ctx, 156, 142, 36, 36, "#ffb020");
    ctx.strokeStyle = "#2f9a58";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(108, 112);
    ctx.quadraticCurveTo(120, 96, 128, 112);
    ctx.stroke();
    shine(ctx, 92, 136, 10, 6);
  });

  const banana = make((ctx) => {
    ctx.strokeStyle = "#ffd056";
    ctx.lineWidth = 36;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(128, 150, 70, Math.PI * 0.15, Math.PI * 0.95);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 150, 70, Math.PI * 0.15, Math.PI * 0.95);
    ctx.stroke();
    blob(ctx, 196, 128, 12, 10, "#c4844a");
    eye(ctx, 120, 168, 7);
  });

  const napkin = make((ctx) => {
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(48, 70);
    ctx.quadraticCurveTo(128, 40, 208, 78);
    ctx.quadraticCurveTo(220, 150, 190, 200);
    ctx.quadraticCurveTo(128, 230, 64, 196);
    ctx.quadraticCurveTo(30, 140, 48, 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#d7e4f2";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(80, 110);
    ctx.quadraticCurveTo(128, 150, 176, 108);
    ctx.stroke();
  });

  const tree = make((ctx) => {
    ctx.strokeStyle = "#a56a3a";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(128, 150);
    ctx.lineTo(128, 230);
    ctx.stroke();
    blob(ctx, 128, 108, 70, 58, "#3cbe6e");
    blob(ctx, 86, 130, 40, 34, "#2f9a58");
    blob(ctx, 170, 128, 38, 32, "#67c36a");
    shine(ctx, 100, 86, 16, 8);
  });

  const bush = make((ctx) => {
    blob(ctx, 128, 150, 78, 52, "#3cbe6e");
    blob(ctx, 78, 160, 40, 36, "#2f9a58");
    blob(ctx, 180, 158, 42, 34, "#67c36a");
    blob(ctx, 128, 124, 18, 18, "#ff8fb8");
    blob(ctx, 92, 140, 10, 10, "#ffd056");
    blob(ctx, 164, 136, 10, 10, "#fff");
  });

  const flower = make((ctx) => {
    const colors = ["#ff8fb8", "#ffd056", "#fff", "#ff8fb8", "#b07cff"];
    colors.forEach((color, i) => {
      const a = (i / 5) * Math.PI * 2;
      blob(ctx, 128 + Math.cos(a) * 42, 118 + Math.sin(a) * 42, 24, 24, color);
    });
    blob(ctx, 128, 118, 18, 18, "#ffd056");
    ctx.strokeStyle = "#2f9a58";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(128, 150);
    ctx.lineTo(128, 230);
    ctx.stroke();
  });

  const ball = make((ctx) => {
    blob(ctx, 128, 128, 78, 78, "#ff6a2c");
    ctx.strokeStyle = "#fff6e8";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(128, 128, 78, -0.4, 0.9);
    ctx.stroke();
    shine(ctx, 96, 96, 18, 10);
  });

  const can = make((ctx) => {
    blob(ctx, 150, 120, 48, 36, "#2b8fd0");
    ctx.fillStyle = "#7ec8ff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(168, 100);
    ctx.lineTo(214, 70);
    ctx.lineTo(206, 112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(112, 118, 28, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    blob(ctx, 118, 168, 8, 8, "#ff8fb8");
  });

  const star = make((ctx) => {
    ctx.fillStyle = "#ffd056";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const b = a + Math.PI / 5;
      const r = 100;
      ctx.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
      ctx.lineTo(128 + Math.cos(b) * r * 0.42, 128 + Math.sin(b) * r * 0.42);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    shine(ctx, 108, 108, 14, 8);
  });

  const blocks = ["#ff6a2c", "#2b8fd0", "#ffd056"].map((color) =>
    make((ctx) => {
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(58, 78, 140, 120, 16);
      ctx.fill();
      ctx.stroke();
      shine(ctx, 96, 110, 22, 10);
    }),
  );

  return {
    bed,
    shelf,
    lamp,
    dino,
    trex,
    pillow,
    fridge,
    table,
    pot,
    fruit,
    banana,
    napkin,
    tree,
    bush,
    flower,
    ball,
    can,
    star,
    block0: blocks[0]!,
    block1: blocks[1]!,
    block2: blocks[2]!,
  };
}

export type SpriteBook = ReturnType<typeof buildSprites>;
