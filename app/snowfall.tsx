"use client";

import { useEffect, useRef } from "react";
import { createSnowSpray, type SnowPoint } from "./snow-spray";
import { measureSnowSurfaces, SNOW_SAMPLE, type SnowSurface } from "./snow-surfaces";

type Flake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  wind: number;
  phase: number;
  slidingPast?: string;
};

function addSnow(surface: SnowSurface, column: number, radius: number) {
  const reach = surface.kind === "text" ? 3 : 7;
  const depth = surface.kind === "text" ? 0.95 : 0.65;
  const base = surface.edge[column];
  for (let i = Math.max(0, column - reach); i <= Math.min(surface.cover.length - 1, column + reach); i++) {
    if (Math.abs(surface.edge[i] - base) <= (surface.kind === "text" ? 3 : 6)) {
      const falloff = 1 - Math.abs(i - column) / (reach + 1);
      surface.cover[i] = Math.min(surface.limit, surface.cover[i] + radius * depth * falloff);
    }
  }
}

function moveFlakes(flakes: Flake[], surfaces: SnowSurface[], width: number, height: number, dt: number) {
  const viewX = window.scrollX;
  const viewY = window.scrollY;

  for (let i = flakes.length - 1; i >= 0; i--) {
    const flake = flakes[i];
    const from = flake.y + viewY + flake.radius;
    flake.phase += dt * 2;
    flake.x += (flake.wind + Math.sin(flake.phase) * 9) * dt;
    flake.y += flake.speed * dt;
    const to = flake.y + viewY + flake.radius;

    let hit: SnowSurface | undefined;
    let hitColumn = 0;
    let hitY = Infinity;
    for (const surface of surfaces) {
      if (flake.slidingPast === surface.key) continue;
      const column = Math.floor((flake.x + viewX - surface.left) / SNOW_SAMPLE);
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
      if (hit.kind === "frame" && Math.abs(slope) > 2.1) {
        flake.slidingPast = hit.key;
        flake.wind = Math.sign(slope) * 42;
        flake.y = hitY - viewY - flake.radius;
      } else {
        addSnow(hit, hitColumn, flake.radius);
        flakes.splice(i, 1);
      }
    } else if (flake.y > height + 10 || flake.x < -35 || flake.x > width + 35) {
      flakes.splice(i, 1);
    }
  }
}

function drawCover(ctx: CanvasRenderingContext2D, surfaces: SnowSurface[], viewX: number, viewY: number) {
  ctx.fillStyle = "#fcfeff";
  ctx.shadowColor = "#60889870";
  ctx.shadowBlur = 2.5;
  ctx.shadowOffsetY = 0.6;
  for (const surface of surfaces) {
    const { edge, cover } = surface;
    const left = surface.left - viewX;
    const top = surface.top - viewY;
    const x = (i: number) => left + (i + 0.5) * SNOW_SAMPLE;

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

function createSnowScene(canvas: HTMLCanvasElement, root: HTMLElement) {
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
  let running = false;
  let suspended = false;
  let holdSnowUntil = 0;
  let pointer: (SnowPoint & { time: number }) | undefined;
  let destroyed = false;
  let stillSnow = false;
  let surfaces: SnowSurface[] = [];
  const flakes: Flake[] = [];
  const spray = createSnowSpray();
  const preview = root.querySelector<HTMLElement>("#snow-preview-window");

  function addFlake(x: number, y: number) {
    flakes.push({
      x, y,
      radius: 0.9 + Math.random() * 1.65,
      speed: 58 + Math.random() * 60,
      wind: (Math.random() - 0.5) * 19,
      phase: Math.random() * 6,
    });
  }

  function render(time: number) {
    frame = 0;
    const dt = previousTime ? Math.min(0.04, (time - previousTime) / 1000) : 0;
    previousTime = time;
    if (dirty) {
      dirty = false;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      surfaces = measureSnowSurfaces(root, mask, surfaces);
      stillSnow = false;
    }

    const y = window.scrollY;
    const visible = surfaces.filter((surface) => surface.top >= y - 30 && surface.top <= y + height + 22);
    const snowing = running && time >= holdSnowUntil;
    if (snowing && motion.matches && !stillSnow) {
      stillSnow = true;
      for (const surface of surfaces) {
        for (let column = 1; column < surface.edge.length - 1; column += surface.kind === "text" ? 3 : 11) {
          if (Number.isFinite(surface.edge[column])) addSnow(surface, column, 1.8);
        }
      }
    }
    if (snowing && !motion.matches) {
      const density = width <= 700 ? 62 : 96;
      moveFlakes(flakes, visible, width, height, dt);
      if (flakes.length === 0) {
        for (let i = 0; i < density; i++) addFlake(Math.random() * width, Math.random() * height);
      } else if (flakes.length < density) {
        addFlake(Math.random() * width, -4);
      }
      flurryClock += dt;
      if (flurryClock >= 0.095 && visible.length && flakes.length < density + 42) {
        flurryClock = 0;
        const targets = visible.flatMap((surface) => (
          surface.kind === "text" && surface.limit >= 4 ? [surface, surface, surface] : [surface]
        ));
        const surface = targets[flurryIndex++ % targets.length];
        const start = Math.floor(Math.random() * surface.edge.length);
        for (let offset = 0; offset < surface.edge.length; offset++) {
          const column = (start + offset) % surface.edge.length;
          if (!Number.isFinite(surface.edge[column])) continue;
          addFlake(surface.left - scrollX + (column + 0.5) * SNOW_SAMPLE, surface.top - y - 32 - Math.random() * 60);
          break;
        }
      }
    }

    ctx.clearRect(0, 0, width, height);
    drawCover(ctx, visible, window.scrollX, y);
    if (snowing && !motion.matches) {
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
    }

    const hasSpray = !motion.matches && !suspended && spray.paint(ctx, dt);
    if (hasSpray || (running && (!motion.matches || time < holdSnowUntil))) schedule();
  }

  function clearSurface(surface: SnowSurface, direction: number) {
    for (let column = 0; column < surface.cover.length; column++) {
      const depth = surface.cover[column];
      if (depth < 0.2 || column % 3 !== 0 || motion.matches) continue;
      spray.scatter(
        surface.left + (column + 0.5) * SNOW_SAMPLE - scrollX,
        surface.top + surface.edge[column] - depth / 2 - scrollY,
        depth, direction,
      );
    }
    surface.cover.fill(0);
  }

  function onPointerMove(event: PointerEvent) {
    if (suspended || event.pointerType === "touch") return;
    const current = { x: event.clientX + scrollX, y: event.clientY + scrollY, time: event.timeStamp };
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
    let swept = false;
    for (const surface of surfaces) {
      if (surface.top > Math.max(previous.y, current.y) + radius + surface.limit
        || surface.top + 64 < Math.min(previous.y, current.y) - radius) continue;
      const start = Math.max(0, Math.floor((minX - surface.left) / SNOW_SAMPLE));
      const end = Math.min(surface.cover.length - 1, Math.floor((maxX - surface.left) / SNOW_SAMPLE));
      for (let column = start; column <= end; column++) {
        const depth = surface.cover[column];
        if (depth < 0.2) continue;
        const x = surface.left + (column + 0.5) * SNOW_SAMPLE;
        const y = surface.top + surface.edge[column] - depth / 2;
        const t = distance ? Math.min(1, Math.max(0, ((x - previous.x) * dx + (y - previous.y) * dy) / distance)) : 0;
        if (Math.hypot(x - (previous.x + t * dx), y - (previous.y + t * dy)) > radius) continue;
        surface.cover[column] = 0;
        swept = true;
        if (!motion.matches && column % 2 === 0) spray.scatter(x - scrollX, y - scrollY, depth, dx < 0 ? -1 : 1);
      }
    }
    if (swept) schedule();
  }

  function schedule() {
    if (!frame && !destroyed) frame = requestAnimationFrame(render);
  }

  function remeasure() {
    dirty = true;
    schedule();
  }

  const observer = new ResizeObserver(remeasure);
  observer.observe(root);
  for (const element of root.querySelectorAll("[data-snow-surface]")) observer.observe(element);
  const previewObserver = new MutationObserver(() => {
    const surface = surfaces.find((candidate) => candidate.key === preview?.id);
    if (preview?.dataset.closed === "true" && surface) clearSurface(surface, 0);
    remeasure();
  });
  if (preview) previewObserver.observe(preview, { attributes: true, attributeFilter: ["data-closed"] });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("resize", remeasure);
  window.addEventListener("scroll", schedule, { passive: true });
  motion.addEventListener("change", schedule);
  void document.fonts.ready.then(remeasure);

  return {
    run(active: boolean, obscured: boolean) {
      running = active && !obscured;
      suspended = obscured;
      previousTime = 0;
      schedule();
    },
    clear() {
      spray.reset();
      for (const surface of surfaces) clearSurface(surface, 1);
      flakes.length = 0;
      stillSnow = false;
      holdSnowUntil = motion.matches ? 0 : performance.now() + 610;
      previousTime = 0;
      schedule();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      previewObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("scroll", schedule);
      motion.removeEventListener("change", schedule);
    },
  };
}

export function Snowfall({ running, suspended, revision }: { running: boolean; suspended: boolean; revision: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderedRevision = useRef(revision);
  const scene = useRef<ReturnType<typeof createSnowScene>>(undefined);

  useEffect(() => {
    const root = canvas.current?.closest<HTMLElement>(".play-site");
    if (!canvas.current || !root) return;
    scene.current = createSnowScene(canvas.current, root);
    return () => scene.current?.destroy();
  }, []);

  useEffect(() => {
    scene.current?.run(running, suspended);
  }, [running, suspended]);

  useEffect(() => {
    if (renderedRevision.current === revision) return;
    renderedRevision.current = revision;
    scene.current?.clear();
  }, [revision]);

  return <canvas ref={canvas} className="play-snowfall" data-suspended={suspended} aria-hidden="true" />;
}
