import { FabricImage, FabricText, StaticCanvas } from "fabric";
import {
  bagSrc,
  colors,
  motifSrc,
  templateOf,
  type Layer,
  type Design,
} from "./model";
import { assetUrl } from "./storage";

const motifBitmaps = new Map<string, Promise<HTMLCanvasElement>>();

function motifBitmap(id: string) {
  let bitmap = motifBitmaps.get(id);
  if (!bitmap) {
    bitmap = (async () => {
      const image = new Image();
      image.src = motifSrc(id);
      await image.decode();
      const scale = 900 / Math.max(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    })().catch((error) => {
      motifBitmaps.delete(id);
      throw error;
    });
    motifBitmaps.set(id, bitmap);
  }
  return bitmap;
}

export async function layerObject(l: Layer) {
  const options = {
    left: l.x,
    top: l.y,
    angle: l.angle,
    originX: "center" as const,
    originY: "center" as const,
    cornerStyle: "circle" as const,
    cornerSize: 14,
    cornerColor: "#514597",
    transparentCorners: false,
    borderColor: "#514597",
    lockScalingFlip: true,
  };
  if (l.kind === "text")
    return new FabricText(l.value, {
      ...options,
      fontFamily: l.font,
      fontSize: l.size,
      fill: l.color,
      scaleX: l.scaleX,
      scaleY: l.scaleY,
    });
  const img =
    l.kind === "motif"
      ? new FabricImage(await motifBitmap(l.value))
      : await FabricImage.fromURL(await assetUrl(l.value));
  const base = 210 / Math.max(img.width, img.height);
  img.set({ ...options, scaleX: base * l.scaleX, scaleY: base * l.scaleY });
  return img;
}
function surface(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}
const originals = new Map<string, Promise<HTMLImageElement>>();
function loadBag(id: Design["template"]) {
  const url = bagSrc(id);
  if (!originals.has(url))
    originals.set(
      url,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
          originals.delete(url);
          reject(Error("包袋底图加载失败"));
        };
        img.src = url;
      }),
    );
  return originals.get(url)!;
}
const tinted = new Map<string, HTMLCanvasElement>();
export async function bagBase(d: Pick<Design, "color" | "template">) {
  const key = d.template + d.color;
  if (tinted.has(key)) return tinted.get(key)!;
  const c = surface(500),
    ctx = c.getContext("2d")!;
  ctx.drawImage(await loadBag(d.template), 0, 0, 500, 500);
  if (d.color !== colors[0][1]) {
    const pixels = ctx.getImageData(0, 0, 500, 500);
    const rgb = [1, 3, 5].map((i) => parseInt(d.color.slice(i, i + 2), 16));
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (!pixels.data[i + 3]) continue;
      const light =
        (pixels.data[i] * 0.3 +
          pixels.data[i + 1] * 0.59 +
          pixels.data[i + 2] * 0.11) /
        217;
      for (let j = 0; j < 3; j++) pixels.data[i + j] = rgb[j] * light;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  if (tinted.size > 24) tinted.clear();
  tinted.set(key, c);
  return c;
}
export async function renderProduct(doc: Design, size = 1200) {
  const out = surface(size),
    ctx = out.getContext("2d")!,
    ratio = size / 500;
  const t = templateOf(doc.template);
  ctx.scale(ratio, ratio);
  ctx.fillStyle = "#f3f1eb";
  ctx.fillRect(0, 0, 500, 500);
  const base = await bagBase(doc);
  ctx.save();
  ctx.shadowColor = "rgba(45,37,28,.20)";
  ctx.shadowBlur = 6 * ratio;
  ctx.shadowOffsetY = 3 * ratio;
  ctx.drawImage(base, 0, 0);
  ctx.restore();
  if (!doc.layers.length) return out;
  const art = new StaticCanvas(undefined, {
    width: 300,
    height: 300,
    enableRetinaScaling: false,
    renderOnAddRemove: false,
  });
  try {
    art.add(...(await Promise.all(doc.layers.map(layerObject))));
    const ink = art.toCanvasElement(3);
    ctx.globalAlpha = 0.95;
    // Rasterize each strip on integral output rows before blending the ink with cloth.
    // Blend once after warping to prevent seams between adjoining strips.
    const warp = document.createElement("canvas");
    warp.width = Math.ceil(t.w * ratio) + Math.ceil(3 * ratio);
    warp.height = Math.max(1, Math.round(t.h * ratio));
    const warpCtx = warp.getContext("2d")!;
    for (let row = 0; row < warp.height; row++) {
      const v = row / warp.height;
      const width = t.w * (1 - 0.025 * v);
      const dx = ((t.w - width) / 2 + Math.sin(v * Math.PI) * 1.3) * ratio;
      warpCtx.drawImage(
        ink,
        0,
        v * ink.height,
        ink.width,
        ink.height / warp.height,
        dx,
        row,
        width * ratio,
        1,
      );
    }
    // Use the original cloth luminance for the ink lighting, including white ink on dark bags.
    const shade = document.createElement("canvas");
    shade.width = warp.width;
    shade.height = warp.height;
    const shadeCtx = shade.getContext("2d")!;
    shadeCtx.drawImage(
      await loadBag(doc.template),
      t.x,
      t.y,
      warp.width / ratio,
      t.h,
      0,
      0,
      shade.width,
      shade.height,
    );
    const fabric = shadeCtx.getImageData(0, 0, shade.width, shade.height).data;
    const inkPixels = warpCtx.getImageData(0, 0, warp.width, warp.height);
    for (let p = 0; p < fabric.length; p += 4) {
      if (!inkPixels.data[p + 3]) continue;
      const light = Math.min(
        1.08,
        (fabric[p] * 0.3 + fabric[p + 1] * 0.59 + fabric[p + 2] * 0.11) / 217,
      );
      for (let channel = 0; channel < 3; channel++)
        inkPixels.data[p + channel] *= light;
      inkPixels.data[p + 3] *= fabric[p + 3] / 255;
    }
    warpCtx.putImageData(inkPixels, 0, 0);
    ctx.drawImage(warp, t.x, t.y, warp.width / ratio, t.h);
    return out;
  } finally {
    await art.dispose();
  }
}
