import { useTranslation } from "./i18n";
import React, { useState, useRef, useEffect } from "react";
import {
  ShoppingBag,
  Shapes,
  Type,
  Upload,
  Sparkles,
  Layers3,
  Undo2,
  Redo2,
  Save,
  Download,
  Eye,
  MousePointer2,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  Image as ImageIcon,
  Plus,
} from "lucide-react";
import { Stage } from "./Stage";
import { Assistant, type useAI } from "./AI";
import {
  templates,
  templateOf,
  bagSrc,
  motifs,
  motifSrc,
  colors,
  makeLayer,
  type Design,
  type Layer,
} from "./model";
import { normalizeImage, saveAsset } from "./storage";
import type { useDesign } from "./useDesign";
type Props = {
  history: ReturnType<typeof useDesign>;
  ai: ReturnType<typeof useAI>;
  settings: () => void;
  save: () => Promise<void>;
  download: () => Promise<void>;
  saved: boolean;
  notify: (s: string) => void;
};
const tabs = [
  { key: "bag", name: "包型", Icon: ShoppingBag },
  { key: "motif", name: "图案", Icon: Shapes },
  { key: "text", name: "文字", Icon: Type },
  { key: "upload", name: "上传", Icon: Upload },
  { key: "ai", name: "AI", Icon: Sparkles },
];
function IconButton({
  title,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { title: string }) {
  return (
    <button
      type="button"
      className="icon-btn"
      title={title}
      aria-label={title}
      {...rest}
    >
      {children}
    </button>
  );
}
export function Studio({
  history,
  ai,
  settings,
  save,
  download,
  saved,
  notify,
}: Props) {
  const { tr } = useTranslation();
  const [h, dispatch] = history,
    doc = h.doc;
  const [tab, setTab] = useState("bag"),
    [sel, select] = useState<string | null>(null),
    [preview, setPreview] = useState(false),
    [words, setWords] = useState("Hello, Canvas!"),
    [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const selected = doc.layers.find((l) => l.id === sel);
  const t = templateOf(doc.template);
  const change = (fn: (d: Design) => Design) =>
    dispatch({ type: "change", fn: (d) => (d.id === doc.id ? fn(d) : d) });
  const patch = (id: string, p: Partial<Layer>) =>
    change((d) => ({
      ...d,
      layers: d.layers.map((l) => (l.id === id ? { ...l, ...p } : l)),
    }));
  function add(l: Layer) {
    change((d) => ({ ...d, layers: [...d.layers, l] }));
    select(l.id);
    setPreview(false);
  }
  async function importImage(file: Blob) {
    const id = await saveAsset(await normalizeImage(file));
    add(
      makeLayer("image", id, file instanceof File ? file.name : tr("AI 图案")),
    );
  }
  function remove() {
    if (!selected) return;
    change((d) => ({ ...d, layers: d.layers.filter((l) => l.id !== sel) }));
    select(null);
  }
  function duplicate() {
    if (selected)
      add({
        ...selected,
        id: crypto.randomUUID(),
        name: selected.name + " " + tr("副本"),
        x: selected.x + 10,
        y: selected.y + 10,
      });
  }
  function reorder(dir: number) {
    change((d) => {
      const to = d.layers.findIndex((l) => l.id === sel) + dir,
        from = to - dir;
      if (from < 0 || to < 0 || to >= d.layers.length) return d;
      const layers = [...d.layers];
      [layers[from], layers[to]] = [layers[to], layers[from]];
      return { ...d, layers };
    });
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable="true"]',
        )
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? "redo" : "undo" });
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
      }
      if (e.key === "Delete") remove();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const index = doc.layers.findIndex((l) => l.id === sel);
  return (
    <main className="studio">
      <header className="studio-bar">
        <div className="project-name">
          <input
            aria-label={tr("作品名称")}
            maxLength={80}
            value={doc.title}
            onChange={(e) => change((d) => ({ ...d, title: e.target.value }))}
          />
          <small>{saved ? tr("已保存到本机") : tr("尚未保存")}</small>
        </div>
        <div className="actions">
          <IconButton
            title={tr("撤销")}
            disabled={!h.past.length}
            onClick={() => dispatch({ type: "undo" })}
          >
            <Undo2 />
          </IconButton>
          <IconButton
            title={tr("恢复")}
            disabled={!h.future.length}
            onClick={() => dispatch({ type: "redo" })}
          >
            <Redo2 />
          </IconButton>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => run(save)}
          >
            <Save />
            {tr("保存作品")}
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={() => run(download)}
          >
            <Download />
            {tr("导出 PNG")}
          </button>
        </div>
      </header>
      <div className="work-grid">
        <aside className="tools-panel">
          <div className="tool-tabs">
            {tabs.map(({ key, name, Icon }) => (
              <button
                aria-pressed={tab === key}
                className={tab === key ? "active" : ""}
                key={key}
                onClick={() => setTab(key)}
              >
                <Icon />
                {tr(name)}
              </button>
            ))}
          </div>
          <div className="tool-body">
            {tab === "bag" && (
              <>
                <h3>{tr("基础包型")}</h3>
                <div className="bag-choices">
                  {templates.map((b) => (
                    <button
                      className={b.id === doc.template ? "picked" : ""}
                      key={b.id}
                      onClick={() => change((d) => ({ ...d, template: b.id }))}
                    >
                      <img src={bagSrc(b.id)} alt="" />
                      <span>
                        {tr(b.name)}
                        <small>{b.size}</small>
                      </span>
                      {b.id === doc.template && <Check size={14} />}
                    </button>
                  ))}
                </div>
                <h3>{tr("包袋颜色")}</h3>
                <div className="swatches">
                  {colors.map(([name, col]) => (
                    <button
                      title={tr(name)}
                      aria-label={tr(name)}
                      aria-pressed={col === doc.color}
                      className={col === doc.color ? "picked" : ""}
                      style={{ background: col }}
                      key={col}
                      onClick={() => change((d) => ({ ...d, color: col }))}
                    />
                  ))}
                </div>
                <label className="inline-label">
                  {tr("自定义颜色")}
                  <input
                    type="color"
                    value={doc.color}
                    onChange={(e) =>
                      change((d) => ({ ...d, color: e.target.value }))
                    }
                  />
                </label>
              </>
            )}
            {tab === "motif" && (
              <>
                <h3>{tr("印花素材")}</h3>
                <div className="motif-grid">
                  {motifs.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => add(makeLayer("motif", m.id, m.name))}
                    >
                      <img src={motifSrc(m.id)} alt="" />
                      {tr(m.name)}
                    </button>
                  ))}
                </div>
              </>
            )}
            {tab === "text" && (
              <>
                <h3>{tr("添加文字")}</h3>
                <label>
                  {tr("文字内容")}
                  <textarea
                    aria-label={tr("文字内容")}
                    value={words}
                    maxLength={160}
                    onChange={(e) => setWords(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  disabled={!words.trim()}
                  onClick={() => {
                    const l = makeLayer("text", words, words);
                    l.size = Math.min(
                      38,
                      Math.max(12, Math.floor(320 / words.length)),
                    );
                    add(l);
                  }}
                >
                  <Plus />
                  {tr("添加文字图层")}
                </button>
              </>
            )}
            {tab === "upload" && (
              <>
                <h3>{tr("上传图片")}</h3>
                <p>{tr("PNG、JPEG 或 WebP，单张最大 12 MB。")}</p>
                <button
                  className="upload-zone"
                  onClick={() => fileInput.current?.click()}
                >
                  <Upload />
                  {tr("选择本地图片")}
                </button>
              </>
            )}
            <input
              ref={fileInput}
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label={tr("上传本地图片")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void run(() => importImage(file));
              }}
            />
            {tab === "ai" && (
              <Assistant
                doc={doc}
                selected={selected}
                ai={ai}
                settings={settings}
                importImage={importImage}
              />
            )}
          </div>
        </aside>
        <section className="stage-shell">
          <div className="stage-head">
            <span>{t.en.toUpperCase()}</span>
            <div className="seg">
              <button aria-pressed={!preview} onClick={() => setPreview(false)}>
                <MousePointer2 />
                {tr("编辑")}
              </button>
              <button aria-pressed={preview} onClick={() => setPreview(true)}>
                <Eye />
                {tr("预览")}
              </button>
            </div>
          </div>
          <Stage
            doc={doc}
            selected={sel}
            onSelect={select}
            onMove={patch}
            preview={preview}
            onError={(e) => notify((e as Error).message)}
          />
          <footer>
            {preview
              ? tr("商品合成预览")
              : tr("虚线框为印花区域 · 拖动元素或控制点调整")}
            <span>{t.size}</span>
          </footer>
        </section>
        <aside className="layers-panel">
          <h3>
            <Layers3 />
            {tr("图层")} <small>{doc.layers.length}</small>
          </h3>
          {!doc.layers.length && (
            <p>{tr("添加图案、图片或文字后，在这里选择和调整图层。")}</p>
          )}
          <div className="layer-list">
            {[...doc.layers].reverse().map((l) => (
              <button
                className={sel === l.id ? "active" : ""}
                key={l.id}
                onClick={() => {
                  select(l.id);
                  setPreview(false);
                }}
              >
                {l.kind === "text" ? <Type /> : <ImageIcon />}
                <span>
                  {l.kind === "motif"
                    ? l.name
                        .split(" ")
                        .map((part) => tr(part === "copy" ? "副本" : part))
                        .join(" ")
                    : l.name}
                </span>
              </button>
            ))}
          </div>
          <div className="layer-actions">
            <IconButton
              title={tr("上移图层")}
              disabled={index < 0 || index === doc.layers.length - 1}
              onClick={() => reorder(1)}
            >
              <ChevronUp />
            </IconButton>
            <IconButton
              title={tr("下移图层")}
              disabled={index <= 0}
              onClick={() => reorder(-1)}
            >
              <ChevronDown />
            </IconButton>
            <IconButton
              title={tr("复制图层")}
              disabled={!selected}
              onClick={duplicate}
            >
              <Copy />
            </IconButton>
            <IconButton
              title={tr("删除图层")}
              disabled={!selected}
              onClick={remove}
            >
              <Trash2 />
            </IconButton>
          </div>
          {selected && (
            <section className="properties">
              <h3>{tr("元素属性")}</h3>
              {selected.kind === "text" && (
                <>
                  <label>
                    {tr("文字内容")}
                    <input
                      value={selected.value}
                      maxLength={160}
                      onChange={(e) =>
                        patch(selected.id, {
                          value: e.target.value,
                          name: e.target.value || tr("文字"),
                        })
                      }
                    />
                  </label>
                  <label>
                    {tr("字体")}
                    <select
                      value={selected.font}
                      onChange={(e) =>
                        patch(selected.id, { font: e.target.value })
                      }
                    >
                      {[
                        "Georgia",
                        "Arial",
                        "monospace",
                        "Microsoft YaHei",
                        "SimSun",
                      ].map((f, i) => (
                        <option value={f} key={f}>
                          {
                            [
                              tr("Georgia 衬线"),
                              tr("Arial 无衬线"),
                              tr("等宽"),
                              tr("微软雅黑"),
                              tr("宋体"),
                            ][i]
                          }
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tr("字号")}
                    <input
                      type="number"
                      min={6}
                      max={160}
                      value={selected.size}
                      onChange={(e) =>
                        patch(selected.id, {
                          size: Math.max(
                            6,
                            Math.min(160, Number(e.target.value)),
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="inline-label">
                    {tr("文字颜色")}
                    <input
                      type="color"
                      value={selected.color}
                      onChange={(e) =>
                        patch(selected.id, { color: e.target.value })
                      }
                    />
                  </label>
                </>
              )}
              <div className="coord-row">
                {(["x", "y"] as const).map((k) => (
                  <label key={k}>
                    {k.toUpperCase()} {tr("坐标")}
                    <input
                      type="number"
                      value={Math.round(selected[k])}
                      onChange={(e) =>
                        patch(selected.id, { [k]: Number(e.target.value) })
                      }
                    />
                  </label>
                ))}
              </div>
              <label>
                {tr("旋转角度")}
                <input
                  type="number"
                  value={Math.round(selected.angle)}
                  onChange={(e) =>
                    patch(selected.id, { angle: Number(e.target.value) % 360 })
                  }
                />
              </label>
              <label>
                {tr("缩放")} {Math.round(selected.scaleX * 100)}%
                <input
                  type="range"
                  min="0.1"
                  max="3"
                  step=".02"
                  value={selected.scaleX}
                  onChange={(e) =>
                    patch(selected.id, {
                      scaleX: Number(e.target.value),
                      scaleY:
                        (Number(e.target.value) * selected.scaleY) /
                        selected.scaleX,
                    })
                  }
                />
              </label>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
