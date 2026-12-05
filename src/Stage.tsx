import { useTranslation } from "./i18n";
import React, { useEffect, useRef, useState } from "react";
import { Canvas, type FabricObject } from "fabric";
import { templateOf, type Design, type Layer } from "./model";
import { bagBase, layerObject, renderProduct } from "./render";
type Props = {
  doc: Design;
  selected: string | null;
  preview: boolean;
  onSelect: (id: string | null) => void;
  onMove: (id: string, patch: Partial<Layer>) => void;
  onError: (e: unknown) => void;
};
export function Stage(props: Props) {
  const { tr } = useTranslation();
  const { doc, selected, preview } = props,
    t = templateOf(doc.template);
  const current = useRef(props);
  current.current = props;
  const canvas = useRef<HTMLCanvasElement>(null),
    base = useRef<HTMLCanvasElement>(null),
    api = useRef<Canvas | null>(null);
  const [ready, setReady] = useState(false);
  const ids = useRef(new Map<FabricObject, string>());
  const rebuilding = useRef(false);
  useEffect(() => {
    const c = new Canvas(canvas.current!, {
      width: 300,
      height: 300,
      selection: false,
      preserveObjectStacking: true,
      enableRetinaScaling: true,
    });
    api.current = c;
    const selection = () => {
      if (!rebuilding.current)
        current.current.onSelect(ids.current.get(c.getActiveObject()!) ?? null);
    };
    c.on("selection:created", selection);
    c.on("selection:updated", selection);
    c.on("selection:cleared", selection);
    c.on("object:modified", ({ target: o }) => {
      const id = ids.current.get(o);
      if (!id) return;
      const l = current.current.doc.layers.find((a) => a.id === id);
      if (!l) return;
      const unit = l.kind === "text" ? 1 : 210 / Math.max(o.width, o.height);
      current.current.onMove(id, {
        x: o.left,
        y: o.top,
        angle: o.angle,
        scaleX: o.scaleX / unit,
        scaleY: o.scaleY / unit,
      });
    });
    setReady(true);
    return () => {
      api.current = null;
      void c.dispose();
    };
  }, []);
  useEffect(() => {
    let active = true;
    const c = api.current;
    if (!ready || !c) return;
    Promise.all(doc.layers.map(layerObject))
      .then((objects) => {
        if (!active) return;
        rebuilding.current = true;
        c.discardActiveObject();
        c.remove(...c.getObjects());
        ids.current.clear();
        objects.forEach((o, i) => {
          c.add(o);
          ids.current.set(o, doc.layers[i].id);
          if (doc.layers[i].id === current.current.selected)
            c.setActiveObject(o);
        });
        c.requestRenderAll();
        rebuilding.current = false;
      })
      .catch((e) => {
        if (active) current.current.onError(e);
      });
    return () => {
      active = false;
    };
  }, [doc.layers, ready]);
  useEffect(() => {
    const c = api.current;
    if (!c) return;
    rebuilding.current = true;
    const object = c.getObjects().find((o) => ids.current.get(o) === selected);
    if (object) c.setActiveObject(object);
    else c.discardActiveObject();
    c.requestRenderAll();
    rebuilding.current = false;
  }, [selected]);
  useEffect(() => {
    let active = true;
    const job = preview ? renderProduct(doc, 900) : bagBase(doc);
    job
      .then((img) => {
        if (!active || !base.current) return;
        const b = base.current;
        b.width = b.height = img.width;
        b.getContext("2d")!.drawImage(img, 0, 0);
      })
      .catch((e) => {
        if (active) current.current.onError(e);
      });
    return () => {
      active = false;
    };
  }, [doc, preview]);
  return (
    <div className={"stage-product " + (preview ? "composite" : "")}>
      <canvas className="bag-base" ref={base} aria-label={tr("包袋正面样机")} />
      <div
        className="print-area"
        style={{
          left: t.x / 5 + "%",
          top: t.y / 5 + "%",
          width: t.w / 5 + "%",
          height: t.h / 5 + "%",
          visibility: preview ? "hidden" : "visible",
        }}
      >
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
