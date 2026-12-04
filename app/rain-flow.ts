import { SURFACE_SAMPLE, type WeatherSurface } from "./weather-surfaces";

type Spill = (column: number, volume: number) => boolean;

export function createSurfaceFlow(surface: WeatherSurface) {
  const { edge, cover } = surface;
  const first = new Int32Array(edge.length);
  const last = new Int32Array(edge.length);
  const velocity = new Float32Array(edge.length);
  const water = new Float32Array(edge.length);
  const momentum = new Float32Array(edge.length);
  const heldFor = new Float32Array(edge.length);
  const landed = new Float32Array(edge.length);
  const restTime = new Float32Array(edge.length);
  let dripTime = 0;
  for (let start = 0; start < edge.length;) {
    if (!Number.isFinite(edge[start])) {
      start++;
      continue;
    }
    let end = start;
    while (end + 1 < edge.length && Number.isFinite(edge[end + 1])) end++;
    first.fill(start, start, end + 1);
    last.fill(end, start, end + 1);
    start = end + 1;
  }

  return {
    land(column: number, volume: number) {
      cover[column] += volume;
      landed[column] += volume;
      restTime[column] = 0.65;
    },

    push(column: number, speed: number) {
      landed[column] = 0;
      restTime[column] = 0;
      velocity[column] = Math.max(-470, Math.min(470, velocity[column] * 0.3 + speed));
    },

    step(dt: number, spill: Spill) {
      if (!dt) return false;
      water.fill(0);
      momentum.fill(0);
      let moving = false;
      const friction = Math.exp(-0.9 * dt);
      const text = surface.kind === "text";
      const weight = 1.45;
      let heavyColumn = -1;
      for (let i = 0; text && i < cover.length; i++) {
        if (cover[i] < weight || Math.abs(velocity[i]) > 35) continue;
        if (heavyColumn < 0 || cover[i] > cover[heavyColumn]) heavyColumn = i;
      }
      dripTime = heavyColumn < 0 ? 0 : dripTime + dt;
      if (heavyColumn >= 0) {
        moving = true;
        if (dripTime >= 0.2) {
          const drop = cover[heavyColumn] * 0.72;
          if (spill(heavyColumn, drop)) {
            cover[heavyColumn] -= drop;
            dripTime = 0;
          }
        }
      }
      const deposit = (index: number, volume: number, speed: number) => {
        water[index] += volume;
        momentum[index] += volume * speed;
      };
      for (let column = 0; column < cover.length; column++) {
        if (landed[column] > 0) {
          restTime[column] -= dt;
          if (restTime[column] <= 0) landed[column] = 0;
          else {
            deposit(column, landed[column], 0);
            moving = true;
          }
        }
        let volume = cover[column] - landed[column];
        if (volume <= 0) {
          heldFor[column] = 0;
          continue;
        }
        if (column === heavyColumn && dripTime > 0) {
          deposit(column, volume, 0);
          continue;
        }
        const left = first[column];
        const right = last[column];
        const leftOpen = text || (left === 0 && !surface.blocksLeftRainRunoff);
        const rightOpen = text || right === edge.length - 1;
        let speed = velocity[column] * friction;

        // Rain on a flat ledge stays where it lands. Only the outer corner can start a spill.
        const cornerWidth = Math.min(5, Math.floor((right - left) / 2));
        const overflowDirection = leftOpen && column - left <= cornerWidth ? -1
          : rightOpen && right - column <= cornerWidth ? 1 : 0;
        if (!text && overflowDirection && volume > 3.15 && Math.abs(speed) < 12) {
          heldFor[column] += dt;
          if (heldFor[column] < 0.55) {
            deposit(column, volume, 0);
            moving = true;
            continue;
          }
          const retainedFilm = Math.min(0.85, volume * 0.25);
          deposit(column, retainedFilm, 0);
          volume -= retainedFilm;
          speed = overflowDirection * Math.min(240, 85 + (volume - 1.4) * 42);
        }
        if (Math.abs(speed) < 5) {
          deposit(column, volume, 0);
          continue;
        }

        const target = column + speed * dt / SURFACE_SAMPLE;
        const rim = speed < 0 ? left : right;
        if (target < left || target > right) {
          if (speed < 0 ? !leftOpen : !rightOpen) {
            deposit(rim, volume, 0);
            moving ||= column !== rim;
            continue;
          }
          const spillFraction = Math.min(0.8, Math.abs(target - rim) * 0.32);
          // On frames, incoming water must first join the pool at the rim.
          const excess = text ? volume : Math.max(0, Math.min(volume, cover[rim] - landed[rim] - 1.15));
          const amount = Math.min(volume, excess * spillFraction);
          const released = amount >= 0.28 && spill(rim, amount) ? amount : 0;
          deposit(rim, volume - released, Math.abs(speed) >= 17 ? speed : 0);
          moving ||= column !== rim || released > 0 || (amount >= 0.28 && Math.abs(speed) > 25);
        } else {
          const start = Math.floor(target);
          const share = target - start;
          deposit(start, volume * (1 - share), speed);
          if (share > 0) deposit(start + 1, volume * share, speed);
          moving = true;
        }
      }

      cover.set(water);
      for (let i = 0; i < velocity.length; i++) {
        const activeWater = water[i] - landed[i];
        if (activeWater <= 3.15) heldFor[i] = 0;
        velocity[i] = activeWater > 0.035 ? momentum[i] / activeWater : 0;
      }
      return moving;
    },
  };
}
