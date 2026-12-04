"use client";

import { useEffect, useRef } from "react";
import { createWeatherSpray, type WeatherPoint } from "./weather-spray";
import { measureWeatherSurfaces, SURFACE_SAMPLE, type RestingPiece, type WeatherSurface } from "./weather-surfaces";

import { drawRain, drawWeatherPiece } from "./weather-art";
import type { Season } from "./seasons";
import { createSurfaceFlow } from "./rain-flow";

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
  volume?: number;
};

type RainLanding = (surface: WeatherSurface, column: number, volume: number) => void;

function settle(surface: WeatherSurface, column: number, particle: Pick<Particle, "radius" | "angle" | "variant" | "volume">, season: Season, onRainLanding?: RainLanding) {
  const { radius, variant } = particle;
  if (season === "spring" || season === "autumn") {
    const size = Math.min(radius, surface.kind === "text" ? surface.limit + 0.8 : 8);
    const limit = Math.min(120, Math.max(6, Math.ceil(surface.edge.length / (surface.kind === "text" ? 3 : 5))));
    if (surface.pieces.length >= limit) return;
    for (const offset of [0, -3, 3, -6, 6, -9, 9]) {
      const landing = column + offset;
      if (!Number.isFinite(surface.edge[landing]) || Math.abs(surface.edge[landing] - surface.edge[column]) > 4) continue;
      const layer = surface.pieces.filter((piece) => Math.abs(piece.column - landing) < size * 0.65).length;
      if (layer >= 5) continue;
      surface.pieces.push({ column: landing, radius: size, angle: particle.angle * 0.76 + Math.PI / 3, variant, layer });
      break;
    }
    return;
  }
  const rain = season === "summer";
  if (rain && particle.volume !== undefined) {
    if (surface.kind === "frame" && onRainLanding) onRainLanding(surface, column, particle.volume);
    else surface.cover[column] += particle.volume;
    return;
  }
  const reach = surface.kind === "text" ? (rain ? 1 : 3) : rain ? 8 : 7;
  const limit = rain ? 9 : surface.limit;
  const depth = surface.kind === "text" ? (rain ? 1.18 : 0.95) : 0.65;
  const base = surface.edge[column];
  for (let i = Math.max(0, column - reach); i <= Math.min(surface.cover.length - 1, column + reach); i++) {
    if (Math.abs(surface.edge[i] - base) <= (surface.kind === "text" ? 3 : 6)) {
      const falloff = 1 - Math.abs(i - column) / (reach + 1);
      const amount = Math.min(Math.max(0, limit - surface.cover[i]), radius * depth * falloff);
      if (rain && surface.kind === "frame" && onRainLanding && amount > 0) onRainLanding(surface, i, amount);
      else surface.cover[i] += amount;
    }
  }
}

function findRainContact(surface: WeatherSurface, fromX: number, toX: number, fromY: number, toY: number) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const first = Math.max(0, Math.floor((Math.min(fromX, toX) - surface.left) / SURFACE_SAMPLE));
  const last = Math.min(surface.edge.length - 1, Math.floor((Math.max(fromX, toX) - surface.left) / SURFACE_SAMPLE));
  let contact: { column: number; time: number; y: number } | undefined;

  for (let column = first; column <= last; column++) {
    const ledge = surface.top + surface.edge[column];
    if (!Number.isFinite(ledge)) continue;
    const waterline = ledge - Math.min(4, surface.cover[column]);
    const left = surface.left + column * SURFACE_SAMPLE;
    const right = left + SURFACE_SAMPLE;
    const enter = dx ? Math.max(0, (dx > 0 ? left - fromX : right - fromX) / dx) : 0;
    const exit = dx ? Math.min(1, (dx > 0 ? right - fromX : left - fromX) / dx) : 1;
    const time = Math.max(enter, dy ? (waterline - fromY) / dy : 0);
    // An approaching drop may already be inside water that rose during the previous frame.
    if (time > exit || fromY + enter * dy > ledge || toY < waterline) continue;
    if (!contact || time < contact.time) contact = { column, time, y: waterline };
  }
  return contact;
}

function moveParticles(flakes: Particle[], surfaces: WeatherSurface[], width: number, height: number, dt: number, season: Season, onRainLanding?: RainLanding) {
  const motion = physics[season];
  const viewX = window.scrollX;
  const viewY = window.scrollY;

  for (let i = flakes.length - 1; i >= 0; i--) {
    const flake = flakes[i];
    const fromX = flake.x + viewX;
    const from = flake.y + viewY + flake.radius;
    flake.phase += dt * 2;
    const isRunoff = flake.volume !== undefined;
    const sway = isRunoff ? 0 : Math.sin(flake.phase) * motion.sway;
    flake.x += (flake.wind + sway) * dt;
    if (isRunoff) flake.speed = Math.min(420, flake.speed + 300 * dt);
    flake.y += flake.speed * dt;
    flake.angle += motion.spin * dt;
    const to = flake.y + viewY + flake.radius;

    let hit: WeatherSurface | undefined;
    let hitColumn = 0;
    let hitY = Infinity;
    let hitTime = Infinity;
    for (const surface of surfaces) {
      if (flake.slidingPast === surface.key) continue;
      if (season === "summer") {
        const contact = findRainContact(surface, fromX, flake.x + viewX, from, to);
        if (contact && contact.time < hitTime) {
          hit = surface;
          hitColumn = contact.column;
          hitY = contact.y;
          hitTime = contact.time;
        }
        continue;
      }
      const column = Math.floor((flake.x + viewX - surface.left) / SURFACE_SAMPLE);
      if (column < 0 || column >= surface.edge.length) continue;
      const y = surface.top + surface.edge[column] - Math.min(surface.limit, surface.cover[column]);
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
        settle(hit, hitColumn, flake, season, onRainLanding);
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
    y: surface.top + surface.edge[piece.column] - piece.radius * 0.38 - piece.layer * 1.15,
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
  ctx.fillStyle = rain ? "#829eaf2f" : "#fcfeff";
  ctx.shadowColor = rain ? "#b4d5e148" : "#60889870";
  ctx.shadowBlur = rain ? 0 : 2.5;
  ctx.shadowOffsetY = 0.6;
  for (const surface of surfaces) {
    const { edge, cover } = surface;
    const left = surface.left - viewX;
    const top = surface.top - viewY;
    const x = (i: number) => left + (i + 0.5) * SURFACE_SAMPLE;

    if (rain && surface.kind === "text") {
      const drops = new Path2D();
      const glints = new Path2D();
      for (let i = 0; i < cover.length; i++) {
        const depth = cover[i];
        if (depth < 0.38 || (cover[i - 1] ?? 0) >= depth || (cover[i + 1] ?? 0) > depth) continue;
        const radius = Math.min(2.7, 0.8 + depth * 0.64);
        const center = top + edge[i] - radius * 0.35;
        drops.moveTo(x(i) + radius, center);
        drops.ellipse(x(i), center, radius, radius * 0.79, 0, 0, Math.PI * 2);
        glints.moveTo(x(i) - radius * 0.55, center - radius * 0.16);
        glints.quadraticCurveTo(x(i) - radius * 0.24, center - radius * 0.69,
          x(i) + radius * 0.28, center - radius * 0.56);
      }
      ctx.fillStyle = "#7b9eac48";
      ctx.fill(drops);
      ctx.strokeStyle = "#ffffffd0";
      ctx.lineWidth = 0.75;
      ctx.stroke(glints);
      ctx.fillStyle = "#829eaf2f";
      continue;
    }

    const reflection = rain ? new Path2D() : null;
    const meniscus = rain ? new Path2D() : null;
    ctx.beginPath();
    for (let start = 0; start < cover.length;) {
      if (cover[start] < 0.2) {
        start++;
        continue;
      }
      let end = start;
      while (end + 1 < cover.length && cover[end + 1] >= 0.2 && Math.abs(edge[end + 1] - edge[end]) < 5) end++;
      ctx.moveTo(x(start) - 1, top + edge[start]);
      for (let i = start; i <= end; i++) {
        const depth = rain ? Math.min(4, cover[i]) : Math.min(cover[i], surface.limit);
        const level = top + edge[i] - depth;
        ctx.lineTo(x(i), level);
        if (i === start) reflection?.moveTo(x(i), level);
        else reflection?.lineTo(x(i), level);
      }
      ctx.lineTo(x(end) + 1, top + edge[end]);
      for (let i = end; i >= start; i--) {
        const base = top + edge[i] + 0.65;
        ctx.lineTo(x(i), base);
        if (i === end) meniscus?.moveTo(x(i), base);
        else meniscus?.lineTo(x(i), base);
      }
      ctx.closePath();
      start = end + 1;
    }
    ctx.fill();
    if (reflection && meniscus) {
      ctx.strokeStyle = "#52748648";
      ctx.lineWidth = 0.8;
      ctx.stroke(meniscus);
      ctx.strokeStyle = "#ffffffa8";
      ctx.lineWidth = 0.65;
      ctx.stroke(reflection);
    }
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
  const runoff: Particle[] = [];
  let waterFlows = new WeakMap<WeatherSurface, ReturnType<typeof createSurfaceFlow>>();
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

  function releaseRunoff(surface: WeatherSurface, column: number, depth: number) {
    if (runoff.length >= 48) return false;
    runoff.push({
      x: surface.left + (column + 0.5) * SURFACE_SAMPLE - scrolledX,
      y: surface.top + surface.edge[column] - scrolledY,
      radius: Math.min(2.4, 0.95 + depth), volume: depth,
      speed: 165 + Math.random() * 45,
      wind: 0, phase: 0, angle: 0, variant: 0, slidingPast: surface.key,
    });
    return true;
  }

  function flowFor(surface: WeatherSurface) {
    let flow = waterFlows.get(surface);
    if (!flow) {
      flow = createSurfaceFlow(surface);
      waterFlows.set(surface, flow);
    }
    return flow;
  }

  function landRain(surface: WeatherSurface, column: number, volume: number) {
    flowFor(surface).land(column, volume);
  }

  function moveSurfaceWater(surfacesInView: WeatherSurface[], dt: number) {
    let moving = false;
    for (const surface of surfacesInView) {
      if (flowFor(surface).step(dt, (column, volume) => releaseRunoff(surface, column, volume))) moving = true;
    }
    return moving;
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
      if (scrolledY >= 0) {
        for (const drop of runoff) {
          drop.x += scrolledX - x;
          drop.y += scrolledY - y;
        }
      }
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
      moveParticles(flakes, visible, width, height, dt, season, landRain);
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

    const flowing = rain && !motion.matches && !suspended;
    if (flowing && runoff.length) moveParticles(runoff, visible, width, height, dt, season, landRain);
    const draining = flowing && moveSurfaceWater(visible, dt);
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

    if (flowing && runoff.length) drawRain(ctx, runoff);

    const hasSpray = !motion.matches && !suspended && spray.paint(ctx, dt);
    animating = draining || (flowing && runoff.length > 0) || hasSpray || (running && (!motion.matches || time < holdWeatherUntil));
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
    const snow = season === "winter";
    const radius = snow ? 15 : 11;
    const minX = Math.min(previous.x, current.x) - radius;
    const maxX = Math.max(previous.x, current.x) + radius;
    const brushDistance = (x: number, y: number) => {
      const t = distance ? Math.min(1, Math.max(0, ((x - previous.x) * dx + (y - previous.y) * dy) / distance)) : 0;
      return Math.hypot(x - (previous.x + t * dx), y - (previous.y + t * dy));
    };
    const direction = dx < 0 ? -1 : 1;
    let swept = false;
    for (const surface of visible) {
      if (surface.top > Math.max(previous.y, current.y) + radius + surface.limit
        || surface.top + 64 < Math.min(previous.y, current.y) - radius) continue;
      for (let i = surface.pieces.length - 1; i >= 0; i--) {
        const piece = surface.pieces[i];
        const { x, y } = piecePoint(surface, piece);
        if (brushDistance(x, y) >= radius) continue;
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
        const contact = 1 - brushDistance(x, y) / radius;
        if (contact <= 0) continue;
        const pressure = Math.min(1, contact * 1.5);
        const removed = snow ? depth * pressure * pressure * (3 - 2 * pressure) : depth;
        if (removed < 0.02) continue;
        if (rain && !motion.matches) {
          if (Math.abs(dx) < 1) continue;
          flowFor(surface).push(column, direction * Math.min(470, 30 + Math.abs(dx) * 20) * contact);
          swept = true;
          continue;
        }
        surface.cover[column] = depth - removed < 0.2 ? 0 : depth - removed;
        swept = true;
        if (!rain && !motion.matches && column % 2 === 0 && removed > 0.16) {
          spray.scatter(x - scrollX, y - scrollY, removed, direction, 0, "sweep");
        }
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
      runoff.length = 0;
      waterFlows = new WeakMap();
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
