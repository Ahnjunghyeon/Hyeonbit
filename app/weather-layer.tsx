"use client";

import { useEffect, useRef } from "react";
import { createWeatherSpray, type WeatherPoint } from "./weather-spray";
import { measureWeatherSurfaces, SURFACE_SAMPLE, type RestingPiece, type WeatherSurface } from "./weather-surfaces";

import { drawRain, drawWeatherPiece } from "./weather-art";
import type { Season } from "./seasons";

const physics = {
  spring: { density: 33, speed: 34, variation: 42, size: 3.2, spread: 3.3, wind: 15, sway: 23, spin: 1.7 },
  summer: { density: 86, speed: 245, variation: 170, size: 0.8, spread: 0.9, wind: -82, sway: 5, spin: 0 },
  autumn: { density: 29, speed: 40, variation: 50, size: 4.6, spread: 3.5, wind: 23, sway: 25, spin: 2.3 },
  winter: { density: 96, speed: 58, variation: 60, size: 0.9, spread: 1.65, wind: 0, sway: 9, spin: 0 },
};

type Particle = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  wind: number;
  phase: number;
  angle: number;
  variant: number;
  slidingPast?: string;
};

function settle(surface: WeatherSurface, column: number, particle: Pick<Particle, "radius" | "angle" | "variant">, season: Season) {
  const { radius, variant } = particle;
  if (season === "spring" || season === "autumn") {
    const size = Math.min(radius, surface.kind === "text" ? surface.limit + 0.8 : 8);
    const neighbors = surface.pieces.filter((piece) => Math.abs(piece.column - column) < size);
    const limit = Math.ceil(surface.edge.length / (surface.kind === "text" ? 7 : 14));
    if (neighbors.length < 2 && surface.pieces.length < limit) {
      surface.pieces.push({ column, radius: size, angle: particle.angle * 0.76 + Math.PI / 3, variant });
    }
    return;
  }
  const rain = season === "summer";
  const reach = surface.kind === "text" ? 3 : rain ? 8 : 7;
  const limit = rain ? Math.min(surface.limit, 4.2) : surface.limit;
  const depth = surface.kind === "text" ? 0.95 : 0.65;
  const base = surface.edge[column];
  for (let i = Math.max(0, column - reach); i <= Math.min(surface.cover.length - 1, column + reach); i++) {
    if (Math.abs(surface.edge[i] - base) <= (surface.kind === "text" ? 3 : 6)) {
      const falloff = 1 - Math.abs(i - column) / (reach + 1);
      surface.cover[i] = Math.min(limit, surface.cover[i] + radius * depth * falloff);
    }
  }
}

function moveParticles(flakes: Particle[], surfaces: WeatherSurface[], width: number, height: number, dt: number, season: Season, spray: ReturnType<typeof createWeatherSpray>) {
  const motion = physics[season];
  const viewX = window.scrollX;
  const viewY = window.scrollY;

  for (let i = flakes.length - 1; i >= 0; i--) {
    const flake = flakes[i];
    const from = flake.y + viewY + flake.radius;
    flake.phase += dt * 2;
    flake.x += (flake.wind + Math.sin(flake.phase) * motion.sway) * dt;
    flake.y += flake.speed * dt;
    flake.angle += motion.spin * dt;
    const to = flake.y + viewY + flake.radius;

    let hit: WeatherSurface | undefined;
    let hitColumn = 0;
    let hitY = Infinity;
    for (const surface of surfaces) {
      if (flake.slidingPast === surface.key) continue;
      const column = Math.floor((flake.x + viewX - surface.left) / SURFACE_SAMPLE);
      if (column < 0 || column >= surface.edge.length) continue;
      const y = surface.top + surface.edge[column] - surface.cover[column];
      if (from <= y && to >= y && y < hitY) {
        hit = surface;
        hitColumn = column;
        hitY = y;
      }
    }

    if (hit) {
      const before = hit.edge[Math.max(0, hitColumn - 1)];
      const after = hit.edge[Math.min(hit.edge.length - 1, hitColumn + 1)];
      const slope = after - before;
      if (season !== "summer" && hit.kind === "frame" && Math.abs(slope) > 2.1) {
        flake.slidingPast = hit.key;
        flake.wind = Math.sign(slope) * 42;
        flake.y = hitY - viewY - flake.radius;
      } else {
        settle(hit, hitColumn, flake, season);
        if (season === "summer" && Math.random() < 0.13) {
          spray.scatter(flake.x, hitY - viewY, flake.radius, 0, 0, "splash");
        }
        flakes.splice(i, 1);
      }
    } else if (flake.y > height + 10 || flake.x < -35 || flake.x > width + 35) {
      flakes.splice(i, 1);
    }
  }
}

function piecePoint(surface: WeatherSurface, piece: RestingPiece) {
  return {
    x: surface.left + (piece.column + 0.5) * SURFACE_SAMPLE,
    y: surface.top + surface.edge[piece.column] - piece.radius * 0.38,
  };
}

function drawCover(ctx: CanvasRenderingContext2D, surfaces: WeatherSurface[], viewX: number, viewY: number, season: Season) {
  if (season === "spring" || season === "autumn") {
    for (const surface of surfaces) {
      for (const piece of surface.pieces) {
        const { x, y } = piecePoint(surface, piece);
        drawWeatherPiece(ctx, season, x - viewX, y - viewY, piece.radius, piece.angle, piece.variant, 0.86);
      }
    }
    return;
  }

  const rain = season === "summer";
  ctx.fillStyle = rain ? "#879eaa50" : "#fcfeff";
  ctx.shadowColor = rain ? "#ffffffa8" : "#60889870";
  ctx.shadowBlur = rain ? 1.5 : 2.5;
  ctx.shadowOffsetY = 0.6;
  for (const surface of surfaces) {
    const { edge, cover } = surface;
    const left = surface.left - viewX;
    const top = surface.top - viewY;
    const x = (i: number) => left + (i + 0.5) * SURFACE_SAMPLE;

    ctx.beginPath();
    for (let start = 0; start < cover.length;) {
      if (cover[start] < 0.2) {
        start++;
        continue;
      }
      let end = start;
      while (end + 1 < cover.length && cover[end + 1] >= 0.2 && Math.abs(edge[end + 1] - edge[end]) < 5) end++;
      ctx.moveTo(x(start) - 1, top + edge[start]);
      for (let i = start; i <= end; i++) ctx.lineTo(x(i), top + edge[i] - cover[i]);
      ctx.lineTo(x(end) + 1, top + edge[end]);
      for (let i = end; i >= start; i--) ctx.lineTo(x(i), top + edge[i] + 0.65);
      ctx.closePath();
      start = end + 1;
    }
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function createWeatherScene(canvas: HTMLCanvasElement, root: HTMLElement, season: Season) {
  const context = canvas.getContext("2d");
  const maskContext = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context || !maskContext) return;
  const ctx = context;
  const mask = maskContext;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let frame = 0;
  let previousTime = 0;
  let flurryClock = 0;
  let flurryIndex = 0;
  let runoffClock = 0;
  let runoffIndex = 0;
  let dirty = true;
  let paintPending = true;
  let animating = false;
  let running = false;
  let suspended = false;
  let holdWeatherUntil = 0;
  type PointerSample = WeatherPoint & { time: number };
  let pointer: PointerSample | undefined;
  let pendingPointer: PointerSample | undefined;
  let destroyed = false;
  let stillWeather = false;
  let surfaces: WeatherSurface[] = [];
  let visible: WeatherSurface[] = [];
  let fallTargets: WeatherSurface[] = [];
  let scrolledX = -1;
  let scrolledY = -1;
  const flakes: Particle[] = [];
  const spray = createWeatherSpray(season);
  const preview = root.querySelector<HTMLElement>("#weather-preview-window");

  const settings = physics[season];
  const rain = season === "summer";
  const leafy = season === "spring" || season === "autumn";

  function addParticle(x: number, y: number) {
    flakes.push({
      x, y,
      radius: settings.size + Math.random() * settings.spread,
      speed: settings.speed + Math.random() * settings.variation,
      wind: settings.wind + (Math.random() - 0.5) * 24,
      phase: Math.random() * 6,
      angle: Math.random() * Math.PI * 2,
      variant: Math.floor(Math.random() * 4),
    });
  }

  function drainWater(surfacesInView: WeatherSurface[], dt: number) {
    runoffClock += dt;
    const sendDrop = runoffClock >= 0.15;
    if (sendDrop) runoffClock = 0;
    let wet = false;
    const scatterFrom = surfacesInView.length ? runoffIndex++ % surfacesInView.length : 0;
    for (let index = 0; index < surfacesInView.length; index++) {
      const surface = surfacesInView[index];
      let deepest = -1;
      for (let i = 0; i < surface.cover.length; i++) {
        const depth = surface.cover[i];
        if (depth <= 0) continue;
        surface.cover[i] = depth > 0.2 ? Math.max(0, depth - dt * 0.72) : 0;
        wet ||= surface.cover[i] > 0;
        if (depth > 0.75 && (deepest < 0 || depth > surface.cover[deepest])) deepest = i;
      }
      if (sendDrop && index === scatterFrom && deepest >= 0) {
        const depth = surface.cover[deepest];
        surface.cover[deepest] *= 0.35;
        spray.scatter(surface.left + deepest * SURFACE_SAMPLE - scrollX,
          surface.top + surface.edge[deepest] - scrollY, depth, 0);
      }
    }
    return wet;
  }

  function render(time: number) {
    frame = 0;
    const dt = previousTime ? Math.min(0.04, (time - previousTime) / 1000) : 0;
    previousTime = time;
    const remeasured = dirty;
    let paint = paintPending || remeasured;
    paintPending = false;
    if (remeasured) {
      dirty = false;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      surfaces = measureWeatherSurfaces(root, mask, surfaces);
      stillWeather = false;
    }

    const x = window.scrollX;
    const y = window.scrollY;
    if (remeasured || x !== scrolledX || y !== scrolledY) {
      scrolledX = x;
      scrolledY = y;
      paint = true;
      visible = surfaces.filter((surface) => surface.top >= y - 30 && surface.top <= y + height + 22);
      fallTargets = visible.flatMap((surface) => (
        surface.kind === "text" && surface.limit >= 4 ? [surface, surface, surface] : [surface]
      ));
    }
    if (pendingPointer) {
      if (!suspended && sweepAt(pendingPointer)) paint = true;
      pendingPointer = undefined;
    }
    if (!paint && !animating && (!running || motion.matches)) {
      previousTime = 0;
      return;
    }
    const falling = running && time >= holdWeatherUntil;
    if (falling && motion.matches && !stillWeather) {
      stillWeather = true;
      for (const surface of surfaces) {
        for (let column = 1; column < surface.edge.length - 1; column += leafy ? 19 : surface.kind === "text" ? 3 : 11) {
          if (Number.isFinite(surface.edge[column])) settle(surface, column, {
            radius: leafy ? settings.size : 1.8, angle: column * 0.7, variant: column % 4,
          }, season);
        }
      }
    }
    if (falling && !motion.matches) {
      const density = Math.round(settings.density * (width <= 700 ? 0.67 : 1));
      moveParticles(flakes, visible, width, height, dt, season, spray);
      if (flakes.length === 0) {
        for (let i = 0; i < density; i++) addParticle(Math.random() * width, Math.random() * height);
      } else if (flakes.length < density) {
        addParticle(Math.random() * width, -4);
      }
      flurryClock += dt;
      if (flurryClock >= 0.095 && visible.length && flakes.length < density + (leafy ? 12 : 36)) {
        flurryClock = 0;
        const surface = fallTargets[flurryIndex++ % fallTargets.length];
        const start = Math.floor(Math.random() * surface.edge.length);
        for (let offset = 0; offset < surface.edge.length; offset++) {
          const column = (start + offset) % surface.edge.length;
          if (!Number.isFinite(surface.edge[column])) continue;
          const startHeight = 32 + Math.random() * 60;
          const windOffset = settings.wind * startHeight / (settings.speed + settings.variation / 2);
          addParticle(surface.left - scrollX + (column + 0.5) * SURFACE_SAMPLE - windOffset, surface.top - y - startHeight);
          break;
        }
      }
    }

    const draining = rain && !motion.matches && !suspended && drainWater(visible, dt);
    ctx.clearRect(0, 0, width, height);
    drawCover(ctx, visible, window.scrollX, y, season);
    if (falling && !motion.matches) {
      if (season === "winter") {
        ctx.fillStyle = "#f9fdff";
        ctx.strokeStyle = "#6d98aa55";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (const flake of flakes) {
          ctx.moveTo(flake.x + flake.radius, flake.y);
          ctx.arc(flake.x, flake.y, flake.radius, 0, 2 * Math.PI);
        }
        ctx.fill();
        ctx.stroke();
      } else if (rain) {
        drawRain(ctx, flakes);
      } else {
        for (const flake of flakes) {
          drawWeatherPiece(ctx, season, flake.x, flake.y, flake.radius, flake.angle, flake.variant,
            0.22 + 0.78 * Math.abs(Math.cos(flake.phase)));
        }
      }
    }

    const hasSpray = !motion.matches && !suspended && spray.paint(ctx, dt);
    animating = draining || hasSpray || (running && (!motion.matches || time < holdWeatherUntil));
    if (animating) schedule();
    else previousTime = 0;
  }

  function clearSurface(surface: WeatherSurface, direction: number) {
    for (const piece of surface.pieces) {
      const { x, y } = piecePoint(surface, piece);
      if (!motion.matches) spray.scatter(x - scrollX, y - scrollY, piece.radius, direction, piece.variant);
    }
    surface.pieces.length = 0;
    for (let column = 0; column < surface.cover.length; column++) {
      const depth = surface.cover[column];
      if (depth < 0.2 || column % 3 !== 0 || motion.matches) continue;
      spray.scatter(
        surface.left + (column + 0.5) * SURFACE_SAMPLE - scrollX,
        surface.top + surface.edge[column] - depth / 2 - scrollY,
        depth, direction,
      );
    }
    surface.cover.fill(0);
  }

  function onPointerMove(event: PointerEvent) {
    if (suspended || event.pointerType === "touch") return;
    pendingPointer = { x: event.clientX + scrollX, y: event.clientY + scrollY, time: event.timeStamp };
    schedule();
  }

  function sweepAt(current: PointerSample) {
    const prior = pointer;
    pointer = current;
    const previous = prior && current.time - prior.time < 120 && Math.hypot(current.x - prior.x, current.y - prior.y) < 130
      ? prior : current;
    const dx = current.x - previous.x;
    const dy = current.y - previous.y;
    const distance = dx * dx + dy * dy;
    const radius = 11;
    const minX = Math.min(previous.x, current.x) - radius;
    const maxX = Math.max(previous.x, current.x) + radius;
    const inBrush = (x: number, y: number) => {
      const t = distance ? Math.min(1, Math.max(0, ((x - previous.x) * dx + (y - previous.y) * dy) / distance)) : 0;
      return Math.hypot(x - (previous.x + t * dx), y - (previous.y + t * dy)) <= radius;
    };
    const direction = dx < 0 ? -1 : 1;
    let swept = false;
    for (const surface of visible) {
      if (surface.top > Math.max(previous.y, current.y) + radius + surface.limit
        || surface.top + 64 < Math.min(previous.y, current.y) - radius) continue;
      for (let i = surface.pieces.length - 1; i >= 0; i--) {
        const piece = surface.pieces[i];
        const { x, y } = piecePoint(surface, piece);
        if (!inBrush(x, y)) continue;
        surface.pieces.splice(i, 1);
        swept = true;
        if (!motion.matches) spray.scatter(x - scrollX, y - scrollY, piece.radius, direction, piece.variant);
      }
      const start = Math.max(0, Math.floor((minX - surface.left) / SURFACE_SAMPLE));
      const end = Math.min(surface.cover.length - 1, Math.floor((maxX - surface.left) / SURFACE_SAMPLE));
      for (let column = start; column <= end; column++) {
        const depth = surface.cover[column];
        if (depth < 0.2) continue;
        const x = surface.left + (column + 0.5) * SURFACE_SAMPLE;
        const y = surface.top + surface.edge[column] - depth / 2;
        if (!inBrush(x, y)) continue;
        surface.cover[column] = 0;
        swept = true;
        if (!motion.matches && column % 2 === 0) spray.scatter(x - scrollX, y - scrollY, depth, direction, 0, "sweep");
      }
    }
    return swept;
  }

  function schedule() {
    if (!frame && !destroyed) frame = requestAnimationFrame(render);
  }

  function requestPaint() {
    paintPending = true;
    schedule();
  }

  function remeasure() {
    dirty = true;
    schedule();
  }

  const observer = new ResizeObserver(remeasure);
  observer.observe(root);
  for (const element of root.querySelectorAll("[data-weather-surface]")) observer.observe(element);
  const previewObserver = new MutationObserver(() => {
    const surface = surfaces.find((candidate) => candidate.key === preview?.id);
    if (preview?.dataset.closed === "true" && surface) clearSurface(surface, 0);
    remeasure();
  });
  if (preview) previewObserver.observe(preview, { attributes: true, attributeFilter: ["data-closed"] });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("resize", remeasure);
  window.addEventListener("scroll", schedule, { passive: true });
  motion.addEventListener("change", requestPaint);
  void document.fonts.ready.then(remeasure);

  return {
    run(active: boolean, obscured: boolean) {
      running = active && !obscured;
      suspended = obscured;
      previousTime = 0;
      requestPaint();
    },
    clear() {
      spray.reset();
      for (const surface of surfaces) clearSurface(surface, 1);
      flakes.length = 0;
      stillWeather = false;
      holdWeatherUntil = motion.matches ? 0 : performance.now() + 610;
      previousTime = 0;
      requestPaint();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      previewObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("scroll", schedule);
      motion.removeEventListener("change", requestPaint);
    },
  };
}

export function WeatherLayer({ season, running, suspended, revision }: {
  season: Season; running: boolean; suspended: boolean; revision: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderedRevision = useRef(revision);
  const scene = useRef<ReturnType<typeof createWeatherScene>>(undefined);

  useEffect(() => {
    const root = canvas.current?.closest<HTMLElement>(".play-site");
    if (!canvas.current || !root) return;
    scene.current = createWeatherScene(canvas.current, root, season);
    return () => scene.current?.destroy();
  }, [season]);

  useEffect(() => {
    scene.current?.run(running, suspended);
  }, [running, suspended]);

  useEffect(() => {
    if (renderedRevision.current === revision) return;
    renderedRevision.current = revision;
    scene.current?.clear();
  }, [revision]);

  return <canvas ref={canvas} className="play-weather-layer" data-suspended={suspended} aria-hidden="true" />;
}
