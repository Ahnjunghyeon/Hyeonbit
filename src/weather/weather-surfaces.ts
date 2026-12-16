export const SURFACE_SAMPLE = 2;

export type RestingPiece = { column: number; radius: number; angle: number; variant: number; layer: number };

export type WeatherSurface = {
  key: string;
  left: number;
  top: number;
  edge: Float32Array;
  cover: Float32Array;
  pieces: RestingPiece[];
  kind: "text" | "frame";
  blocksLeftRainRunoff?: boolean;
  limit: number;
};

function roundedEdge(element: HTMLElement, key: string): WeatherSurface {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const parseRadius = (value: string) => {
    const [x, y = x] = value.split(" ");
    return [
      Math.min(rect.width / 2, parseFloat(x) || 0),
      Math.min(rect.height / 2, parseFloat(y) || 0),
    ];
  };
  const [leftX, leftY] = parseRadius(style.borderTopLeftRadius);
  const [rightX, rightY] = parseRadius(style.borderTopRightRadius);
  const tab = element.querySelector<HTMLElement>(":scope > .play-window-tab")?.getBoundingClientRect();
  const edge = Float32Array.from({ length: Math.ceil(rect.width / SURFACE_SAMPLE) }, (_, index) => {
    const fromLeft = (index + 0.5) * SURFACE_SAMPLE;
    const x = rect.left + fromLeft;
    if (tab && x >= tab.left && x <= tab.right) return NaN;
    const fromRight = Math.max(0, rect.width - fromLeft);
    if (fromLeft < leftX) return cornerHeight(fromLeft, leftX, leftY);
    if (fromRight < rightX) return cornerHeight(fromRight, rightX, rightY);
    return 0;
  });
  return {
    key, edge, left: rect.left + scrollX, top: rect.top + scrollY,
    cover: new Float32Array(edge.length), pieces: [], kind: "frame", limit: 11,
    blocksLeftRainRunoff: element.classList.contains("play-window-tab"),
  };
}

function cornerHeight(distance: number, radiusX: number, radiusY: number) {
  return radiusY * (1 - Math.sqrt(1 - (1 - distance / radiusX) ** 2));
}

function glyphEdges(element: HTMLElement, key: string, mask: CanvasRenderingContext2D) {
  const node = element.firstChild;
  if (!(node instanceof Text)) return [];

  const style = getComputedStyle(element);
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const lines = new Map<number, { start: number; glyphs: { value: string; rect: DOMRect }[] }>();
  const range = document.createRange();
  let offset = 0;
  for (const value of node.data) {
    const start = offset;
    offset += value.length;
    if (!value.trim()) continue;
    range.setStart(node, start);
    range.setEnd(node, offset);
    const rect = range.getBoundingClientRect();
    const row = Math.round(rect.top);
    const line = lines.get(row) ?? { start, glyphs: [] };
    line.glyphs.push({ value, rect });
    lines.set(row, line);
  }

  return Array.from(lines.values(), ({ start, glyphs }): WeatherSurface => {
    const left = Math.floor(glyphs[0].rect.left) - 2;
    const right = Math.ceil(glyphs[glyphs.length - 1].rect.right) + 2;
    const top = Math.floor(glyphs[0].rect.top) - 2;
    mask.canvas.width = Math.max(1, right - left);
    mask.canvas.height = Math.ceil(glyphs[0].rect.height) + 4;
    mask.font = font;
    const transform = style.transform === "none" ? new DOMMatrixReadOnly() : new DOMMatrixReadOnly(style.transform);
    const scaleX = Math.hypot(transform.a, transform.b) || 1;
    const scaleY = Math.hypot(transform.c, transform.d) || 1;
    const { fontBoundingBoxAscent, fontBoundingBoxDescent } = mask.measureText("가");
    for (const { value, rect } of glyphs) {
      const baseline = (rect.height / scaleY + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2;
      mask.setTransform(scaleX, 0, 0, scaleY, rect.left - left, rect.top - top);
      mask.fillText(value, 0, baseline);
    }

    const { width, height } = mask.canvas;
    const pixels = mask.getImageData(0, 0, width, height).data;
    const edge = new Float32Array(Math.ceil(width / SURFACE_SAMPLE)).fill(NaN);
    for (let column = 0; column < edge.length; column++) {
      for (let y = 0; y < height; y++) {
        const x = column * SURFACE_SAMPLE;
        const alpha = pixels[(y * width + x) * 4 + 3];
        const nextAlpha = x + 1 < width ? pixels[(y * width + x + 1) * 4 + 3] : 0;
        if (Math.max(alpha, nextAlpha) > 110) {
          edge[column] = y;
          break;
        }
      }
    }
    return {
      key: `${key}:${start}`, left: left + scrollX, top: top + scrollY, edge,
      cover: new Float32Array(edge.length), pieces: [], kind: "text", limit: element.tagName === "H1" ? 4 : 2.3,
    };
  });
}

export function measureWeatherSurfaces(root: HTMLElement, mask: CanvasRenderingContext2D, previous: WeatherSurface[]) {
  const old = new Map(previous.map((surface) => [surface.key, surface]));
  const surfaces = Array.from(root.querySelectorAll<HTMLElement>("[data-weather-surface]"))
    .flatMap((element, index) => {
      if (element.dataset.closed === "true" || element.closest('[data-weather-hidden="true"], [hidden]') || !element.getClientRects().length) return [];
      const key = element.id || String(index);
      return element.dataset.weatherSurface === "text" ? glyphEdges(element, key, mask) : [roundedEdge(element, key)];
    });

  for (const surface of surfaces) {
    const prior = old.get(surface.key);
    if (!prior || (surface.kind === "text" && prior.edge.length !== surface.edge.length)) continue;
    for (const piece of prior.pieces) {
      const column = Math.min(surface.edge.length - 1, Math.floor(piece.column * surface.edge.length / prior.edge.length));
      if (Number.isFinite(surface.edge[column])) surface.pieces.push({ ...piece, column });
    }
    surface.cover.forEach((_, i) => {
      const oldIndex = Math.min(prior.edge.length - 1, Math.floor(i * prior.edge.length / surface.edge.length));
      if (Math.abs(surface.edge[i] - prior.edge[oldIndex]) <= (surface.kind === "text" ? 1 : 4)) {
        surface.cover[i] = prior.cover[oldIndex];
      }
    });
  }
  return surfaces;
}
