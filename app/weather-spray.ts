import type { Season } from "./seasons";
import { createWaterTrails, drawWeatherPiece } from "./weather-art";

export type WeatherPoint = { x: number; y: number };

type SprayMotion = "drain" | "splash" | "sweep";

type Grain = WeatherPoint & {
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  variant: number;
  age: number;
  life: number;
  sideways: boolean;
};

export function createWeatherSpray(season: Season) {
  const grains: Grain[] = [];
  const rain = season === "summer";
  const leafy = season === "spring" || season === "autumn";

  return {
    scatter(x: number, y: number, amount: number, direction: number, variant = 0, motion: SprayMotion = "drain") {
      if (grains.length >= 165 || x < 0 || x > innerWidth || y < -10 || y > innerHeight) return;
      const splash = motion === "splash";
      const sideways = rain && motion === "sweep";
      const powder = season === "winter" && motion === "sweep";
      const sideWind = direction * (powder ? 50 + Math.random() * 125 : 95 + Math.random() * 220);
      const rainVx = sideways ? sideWind : (Math.random() - 0.5) * (splash ? 115 : 16);
      const rainVy = sideways ? (Math.random() - 0.5) * 7 : splash ? -20 - Math.random() * 55 : 95 + Math.random() * 85;
      grains.push({
        x, y, variant, sideways,
        vx: rain ? rainVx : sideWind + (Math.random() - 0.5) * 105,
        vy: rain ? rainVy
          : powder ? -18 - Math.random() * 58 : direction === 0 ? Math.random() * 34 : -38 - Math.random() * 130,
        radius: rain ? Math.min(2.2, 0.95 + amount * 0.24)
          : powder ? Math.min(2.6, 0.6 + amount * 0.23 + Math.random() * 0.85)
            : leafy ? amount : Math.min(3.9, 0.85 + amount * 0.28 + Math.random() * 1.35),
        angle: Math.random() * Math.PI,
        age: 0,
        life: sideways ? 0.24 + Math.random() * 0.16 : splash ? 0.2 : 0.38 + Math.random() * 0.4,
      });
    },
    paint(ctx: CanvasRenderingContext2D, dt: number) {
      const water = rain && grains.length ? createWaterTrails() : undefined;
      for (let i = grains.length - 1; i >= 0; i--) {
        const grain = grains[i];
        grain.age += dt;
        if (grain.age >= grain.life) {
          grains.splice(i, 1);
          continue;
        }
        grain.x += grain.vx * dt;
        grain.y += grain.vy * dt;
        if (grain.sideways) grain.vx *= Math.exp(-3.5 * dt);
        else grain.vy += (leafy ? 235 : 415) * dt;
        const opacity = Math.min(1, (1 - grain.age / grain.life) * 2);
        if (rain) {
          const angle = Math.atan2(grain.vx, grain.sideways ? grain.vy : Math.max(50, grain.vy));
          const length = grain.sideways ? Math.max(5, Math.abs(grain.vx) * 0.055)
            : Math.max(3, Math.min(21, grain.vy * 0.065));
          water?.add(grain.x, grain.y, Math.sin(angle) * length, Math.cos(angle) * length, grain.radius, opacity);
        } else {
          ctx.globalAlpha = opacity;
          drawWeatherPiece(ctx, season, grain.x, grain.y, grain.radius, grain.angle + grain.age * 8,
            grain.variant, 0.35 + 0.65 * Math.abs(Math.cos(grain.angle + grain.age * 5)));
        }
      }
      water?.paint(ctx);
      ctx.globalAlpha = 1;
      return grains.length > 0;
    },
    reset() {
      grains.length = 0;
    },
  };
}
