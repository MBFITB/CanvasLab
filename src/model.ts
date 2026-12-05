export const templates = [
  {
    id: "classic",
    name: "经典帆布托特包",
    en: "Classic Tote",
    size: "35 × 40 cm",
    w: 188,
    h: 190,
    x: 155,
    y: 272,
    background: "#ded9ef",
  },
  {
    id: "square",
    name: "方形帆布托特包",
    en: "Box Tote",
    size: "42 × 34 cm",
    w: 246,
    h: 177,
    x: 127,
    y: 269,
    background: "#e2e9d4",
  },
  {
    id: "daily",
    name: "简约日常帆布包",
    en: "Everyday Tote",
    size: "30 × 38 cm",
    w: 178,
    h: 186,
    x: 162,
    y: 276,
    background: "#f1dcce",
  },
] as const;
export type TemplateId = (typeof templates)[number]["id"];
export const colors = [
  ["原色", "#efe5d1"],
  ["鼠尾草", "#a6b899"],
  ["雾蓝", "#96aebe"],
  ["杏粉", "#d9a99f"],
  ["薰衣草", "#b6a6cd"],
  ["炭灰", "#51525a"],
] as const;
export const motifs = [
  { id: "bloom", name: "花的形状" },
  { id: "citrus", name: "西西里柠檬" },
  { id: "tide", name: "蓝色潮汐" },
  { id: "sprig", name: "橄榄枝" },
] as const;
export type Layer = {
  id: string;
  kind: "text" | "motif" | "image";
  name: string;
  value: string;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  angle: number;
  color: string;
  font: string;
  size: number;
};
export type Design = {
  version: 1;
  id: string;
  title: string;
  template: TemplateId;
  color: string;
  layers: Layer[];
  updated: number;
};
export function newDesign(
  template: TemplateId = "classic",
  title = "未命名设计",
): Design {
  return {
    version: 1,
    id: crypto.randomUUID(),
    title,
    template,
    color: colors[0][1],
    layers: [],
    updated: Date.now(),
  };
}
export function makeLayer(
  kind: Layer["kind"],
  value: string,
  name: string,
): Layer {
  return {
    id: crypto.randomUUID(),
    kind,
    value,
    name,
    x: 150,
    y: 150,
    angle: 0,
    scaleX: 1,
    scaleY: 1,
    color: "#433879",
    font: "Georgia",
    size: 42,
  };
}
export function templateOf(id: TemplateId) {
  return templates.find((t) => t.id === id) ?? templates[0];
}
export const bagSrc = (id: TemplateId) =>
  import.meta.env.BASE_URL + "assets/" + id + ".webp";
export const motifSrc = (id: string) =>
  import.meta.env.BASE_URL + "assets/" + id + ".svg";
