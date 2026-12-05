import { useTranslation } from "./i18n";
import React, { useEffect, useState } from "react";
import { Plus, FolderOpen, Copy, Trash2 } from "lucide-react";
import { listWorks, removeWork, saveWork, type Work } from "./storage";
import { templateOf, type Design } from "./model";
function Thumb({ blob }: { blob: Blob }) {
  const { tr } = useTranslation();
  const [src, set] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    set(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return src ? <img src={src} alt={tr("作品缩略图")} /> : null;
}
export function Library({
  open,
  start,
  notify,
  onRemoved,
}: {
  open: (doc: Design) => void;
  start: () => void;
  notify: (s: string) => void;
  onRemoved: (id: string) => void;
}) {
  const { locale, tr } = useTranslation();
  const [items, set] = useState<Work[] | null>(null),
    [error, setError] = useState("");
  async function refresh() {
    try {
      set((await listWorks()).sort((a, b) => b.doc.updated - a.doc.updated));
      setError("");
    } catch {
      setError("无法读取浏览器作品库");
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function manage(w: Work, copy: boolean) {
    try {
      if (copy)
        await saveWork(
          {
            ...w.doc,
            id: crypto.randomUUID(),
            title: w.doc.title + " " + tr("副本"),
            updated: Date.now(),
          },
          w.thumb,
        );
      else {
        if (
          !window.confirm(
            tr("删除「{name}」？").replace("{name}", () => w.doc.title),
          )
        )
          return;
        await removeWork(w.id);
        onRemoved(w.id);
      }
      await refresh();
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <main className="page wrap">
      <div className="kicker">LOCAL COLLECTION</div>
      <div className="section-heading">
        <div>
          <h1>{tr("我的作品")}</h1>
          <p>{tr("保存在此浏览器中的包袋设计。")}</p>
        </div>
        <button className="primary" onClick={start}>
          <Plus />
          {tr("新建设计")}
        </button>
      </div>
      {error ? (
        <p role="alert">
          {tr(error)} <button onClick={refresh}>{tr("重试")}</button>
        </p>
      ) : items === null ? (
        <p>{tr("正在读取作品…")}</p>
      ) : items.length === 0 ? (
        <div className="empty">
          <FolderOpen />
          <h2>{tr("作品库还是空的")}</h2>
          <p>{tr("在工作台保存第一款包袋设计，就能在这里继续编辑。")}</p>
          <button className="secondary" onClick={start}>
            {tr("开始设计")}
          </button>
        </div>
      ) : (
        <div className="gallery">
          {items.map((w) => (
            <article key={w.id}>
              <button className="work-thumb" onClick={() => open(w.doc)}>
                <Thumb blob={w.thumb} />
              </button>
              <div className="work-meta">
                <h3>
                  <button onClick={() => open(w.doc)}>
                    {w.doc.title || tr("未命名设计")}
                  </button>
                </h3>
                <p>
                  {tr(templateOf(w.doc.template).name)} ·{" "}
                  {new Date(w.doc.updated).toLocaleDateString(locale)}
                </p>
                <div className="actions">
                  <button className="secondary" onClick={() => open(w.doc)}>
                    {tr("继续编辑")}
                  </button>
                  <button
                    className="icon-btn"
                    title={tr("复制作品")}
                    aria-label={tr("复制作品")}
                    onClick={() => manage(w, true)}
                  >
                    <Copy />
                  </button>
                  <button
                    className="icon-btn"
                    title={tr("删除作品")}
                    aria-label={tr("删除作品")}
                    onClick={() => manage(w, false)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
