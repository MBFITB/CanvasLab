import { useTranslation } from "./i18n";
import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  PenTool,
  FolderOpen,
  Sparkles,
  Layers3,
  Image as ImageIcon,
} from "lucide-react";
import {
  templates,
  bagSrc,
  motifSrc,
  templateOf,
  type TemplateId,
} from "./model";
export function Sample({ id, motif }: { id: TemplateId; motif?: string }) {
  const { tr } = useTranslation();
  const t = templateOf(id);
  return (
    <div className="sample">
      <img className="sample-bag" src={bagSrc(id)} alt={tr(t.name)} />
      {motif && (
        <div
          className="sample-art"
          style={{
            left: t.x / 5 + "%",
            top: t.y / 5 + "%",
            width: t.w / 5 + "%",
            height: t.h / 5 + "%",
          }}
        >
          <img src={motifSrc(motif)} alt="" />
        </div>
      )}
    </div>
  );
}
const collection = [
  { motif: "bloom", label: "植物印记", color: "#d9d5ec", ink: "#52478c" },
  { motif: "citrus", label: "西西里之夏", color: "#e7e6c8", ink: "#546144" },
  { motif: "tide", label: "海岸线", color: "#d0e2eb", ink: "#456383" },
];
export function Home({
  start,
  library,
}: {
  start: (id: TemplateId, motif?: string) => void;
  library: () => void;
}) {
  const { locale, tr } = useTranslation();
  const [index, set] = useState(0);
  const t = templates[index],
    look = collection[index];
  return (
    <main className="home wrap">
      <section className="hero">
        <div className="hero-copy">
          <div className="kicker">
            <span className="rule" /> CANVAS DESIGN STUDIO
          </div>
          <h1>
            {tr("把灵感，")}
            <br />
            <span>{tr("背在身上。")}</span>
          </h1>
          <p>
            {tr(
              "从一只素色帆布包开始。挑选包型，搭配印花与文字，设计属于你的日常单品。",
            )}
          </p>
          <div className="actions">
            <button className="primary" onClick={() => start("classic")}>
              <PenTool size={17} />
              {tr("开始设计")}
              <ArrowRight size={17} />
            </button>
            <button className="secondary" onClick={library}>
              <FolderOpen size={17} />
              {tr("我的作品")}
            </button>
          </div>
        </div>
        <div
          className="hero-visual"
          style={{ backgroundColor: look.color, color: look.ink }}
        >
          <span className="visual-caption">
            {tr("印花样本 /")} {look.motif.toUpperCase()}
          </span>
          <span className="cross c1">+</span>
          <span className="cross c2">+</span>
          <span className="cross c3">+</span>
          <div className="hero-bag">
            <Sample id={t.id} motif={look.motif} />
          </div>
          <div className="visual-footer">
            <button
              className="look-title"
              onClick={() => start(t.id, look.motif)}
            >
              {tr(look.label)} <ArrowUpRight size={15} />
            </button>
            <div className="slide-controls">
              <button
                aria-label={tr("上一个样本")}
                onClick={() => set((index + 2) % 3)}
              >
                <ChevronLeft />
              </button>
              <span>0{index + 1} / 03</span>
              <button
                aria-label={tr("下一个样本")}
                onClick={() => set((index + 1) % 3)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className="template-section">
        <div className="section-heading">
          <div>
            <div className="kicker">TEMPLATE LIBRARY</div>
            <h2>{tr("从包型开始")}</h2>
          </div>
          <span className="muted">{tr("3 款基础模板")}</span>
        </div>
        <div className="template-grid">
          {templates.map((item, i) => (
            <button
              className="template-card"
              key={item.id}
              onClick={() => start(item.id)}
            >
              <div className={"card-art art-" + item.id}>
                <Sample id={item.id} />
                <span className="round-link">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <div className="card-label">
                <div>
                  {locale === "zh-CN" && <small>{item.en}</small>}
                  <h3>{tr(item.name)}</h3>
                </div>
                <span>{item.size}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
      <div className="features">
        {[
          [Layers3, tr("自由编辑"), tr("叠放图案、文字和自己的图片。")],
          [
            Sparkles,
            tr("AI 设计助手"),
            tr("从一句描述出发，探索不同的印花方向。"),
          ],
          [ImageIcon, tr("商品预览"), tr("查看布纹与印花合成效果，导出 PNG。")],
        ].map(([Icon, title, desc]) => {
          const I = Icon as typeof Layers3;
          return (
            <div key={String(title)}>
              <I />
              <section>
                <h3>{String(title)}</h3>
                <p>{String(desc)}</p>
              </section>
            </div>
          );
        })}
      </div>
    </main>
  );
}
