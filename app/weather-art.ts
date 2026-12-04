import type { Season } from "./seasons";

const petalColors = ["#f5abc2", "#f8c3d3", "#eca1bb", "#f5d0dc"];
const leafColors = ["#d7833f", "#bc514b", "#dca044", "#a95742"];
let petal: Path2D | undefined;
let maple: Path2D | undefined;

type RainTrail = { x: number; y: number; radius: number; wind: number; speed: number };

const waterEdge = "#60778452";
const waterHighlight = "#ffffffb8";

function traceWater(path: Path2D, x: number, y: number, dx: number, dy: number, reflection: boolean) {
  const length = reflection ? 0.62 : 1;
  const offset = reflection ? -0.35 : 0;
  path.moveTo(x - dx * length + offset, y - dy * length);
  path.lineTo(x + offset, y);
}

function strokeWater(ctx: CanvasRenderingContext2D, body: Path2D, shine: Path2D, width: number) {
  ctx.lineCap = "round";
  ctx.strokeStyle = waterEdge;
  ctx.lineWidth = width;
  ctx.stroke(body);
  ctx.strokeStyle = waterHighlight;
  ctx.lineWidth = Math.max(0.48, width * 0.45);
  ctx.stroke(shine);
}

export function createWaterTrails() {
  const groups = new Map<number, { body: Path2D; shine: Path2D; width: number; opacity: number }>();

  return {
    add(x: number, y: number, dx: number, dy: number, radius: number, opacity = 1) {
      const thick = radius > 1.25;
      const alpha = Math.min(4, Math.max(1, Math.round(opacity * 4)));
      const key = alpha * 2 + Number(thick);
      let group = groups.get(key);
      if (!group) {
        group = { body: new Path2D(), shine: new Path2D(), width: thick ? 1.6 : 1, opacity: alpha / 4 };
        groups.set(key, group);
      }
      traceWater(group.body, x, y, dx, dy, false);
      traceWater(group.shine, x, y, dx, dy, true);
    },
    paint(ctx: CanvasRenderingContext2D) {
      for (const { body, shine, width, opacity } of groups.values()) {
        ctx.globalAlpha = opacity;
        strokeWater(ctx, body, shine, width);
      }
      ctx.globalAlpha = 1;
    },
  };
}

export function drawRain(ctx: CanvasRenderingContext2D, trails: RainTrail[]) {
  const water = createWaterTrails();
  for (const { x, y, radius, wind, speed } of trails) {
    water.add(x, y, wind * 0.048, speed * 0.048, radius);
  }
  water.paint(ctx);
}

export function drawWeatherPiece(
  ctx: CanvasRenderingContext2D, season: Exclude<Season, "summer">, x: number, y: number, radius: number,
  angle: number, variant: number, tilt = 1,
) {
  if (season === "winter") {
    ctx.fillStyle = "#f9fdff";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(radius * tilt, radius);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (season === "spring") {
    petal ??= new Path2D("M0 .94 C-.85 .64 -1.12 -.38 -.53 -.94 Q-.25 -.97 0 -.58 Q.22 -.98 .59 -.91 C1.11 -.36 .86 .59 0 .94 Z");
    ctx.fillStyle = petalColors[variant];
    ctx.fill(petal);
    ctx.strokeStyle = "#fff2f8b0";
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.moveTo(0, .77);
    ctx.quadraticCurveTo(.16, .13, -.04, -.54);
    ctx.stroke();
  } else {
    maple ??= new Path2D("M0 .83 L-.35 .76 -.28 .49 -.87 .49 -.78 .26 -1 -.13 -.56 .02 -.61 -.27 -.32 -.09 -.19 -.59 -.08 -.46 .04 -1 .25 -.43 .34 -.57 .44 -.12 .7 -.31 .66 -.05 1 -.1 .8 .29 .89 .46 .38 .48 .43 .73 .2 .71 .08 .84 Z");
    ctx.fillStyle = leafColors[variant];
    ctx.fill(maple);
    ctx.strokeStyle = "#783929aa";
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.moveTo(.05, .99);
    ctx.quadraticCurveTo(.13, .59, .06, -.79);
    ctx.moveTo(.13, .55);
    ctx.lineTo(-.62, .2);
    ctx.moveTo(.13, .52);
    ctx.lineTo(.66, .19);
    ctx.stroke();
  }
  ctx.restore();
}
