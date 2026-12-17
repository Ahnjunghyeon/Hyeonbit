export type SnowPoint = { x: number; y: number };

type Grain = SnowPoint & {
  vx: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
};

export function createSnowSpray() {
  const grains: Grain[] = [];

  return {
    scatter(x: number, y: number, amount: number, direction: number) {
      if (grains.length >= 165 || x < 0 || x > innerWidth || y < 0 || y > innerHeight) return;
      grains.push({
        x, y,
        vx: direction * (95 + Math.random() * 220) + (Math.random() - 0.5) * 105,
        vy: direction === 0 ? Math.random() * 34 : -38 - Math.random() * 145,
        radius: Math.min(3.9, 0.85 + amount * 0.28 + Math.random() * 1.35),
        age: 0,
        life: 0.38 + Math.random() * 0.4,
      });
    },
    paint(ctx: CanvasRenderingContext2D, dt: number) {
      ctx.fillStyle = "#f2fbff";
      for (let i = grains.length - 1; i >= 0; i--) {
        const grain = grains[i];
        grain.age += dt;
        if (grain.age >= grain.life) {
          grains.splice(i, 1);
          continue;
        }
        grain.x += grain.vx * dt;
        grain.y += grain.vy * dt;
        grain.vy += 415 * dt;
        ctx.globalAlpha = Math.min(1, (1 - grain.age / grain.life) * 2);
        ctx.beginPath();
        ctx.arc(grain.x, grain.y, grain.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return grains.length > 0;
    },
    reset() {
      grains.length = 0;
    },
  };
}
