import { useTranslation } from "./i18n";
import React, { useState, useEffect } from "react";
import { Sparkles, SlidersHorizontal } from "lucide-react";
import { renderProduct } from "./render";
import { templateOf, motifSrc, type Design, type Layer } from "./model";
import { assetUrl } from "./storage";
type Kind = "text" | "image";
const publicDemo = import.meta.env.MODE === "demo";
function DemoInfo() {
  const { tr } = useTranslation();

  return (
    <section>
      <h2>{tr("公开试用版")}</h2>
      <p>
        {tr(
          "在工作台选择包型、添加印花、保存作品和导出 PNG，均无需 API Key。作品保存在当前浏览器中。",
        )}
      </p>
      <p>
        {tr("AI 生成与评审可在自托管版本中启用。")}{" "}
        <a
          className="link"
          href="https://github.com/MBFITB/CanvasLab/blob/main/DEPLOYMENT.md"
        >
          {tr("查看部署说明")}
        </a>
      </p>
    </section>
  );
}
type Capability = { model: string; configured: boolean };
type Status = {
  defaults: Record<Kind, string>;
  providers: Record<string, Record<Kind, Capability>>;
};
const names: Record<string, string> = {
  xai: "xAI / Grok",
  openai: "OpenAI",
  compatible: "兼容服务商",
  mock: "Mock · 开发测试",
};
function preference(kind: Kind) {
  try {
    return localStorage.getItem("canvaslab.provider." + kind) || "";
  } catch {
    return "";
  }
}
async function call(body: object) {
  const r = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error || "AI 服务暂时不可用");
  return v;
}
export function useAI() {
  const [status, setStatus] = useState<Status | null>(null),
    [err, setErr] = useState("");
  const [pref, setPref] = useState({
    text: preference("text"),
    image: preference("image"),
  });
  const refresh = () => {
    if (publicDemo) return;
    fetch("/api/status")
      .then(async (r) => {
        if (!r.ok) throw Error();
        const s = await r.json();
        if (!s.providers) throw Error();
        setStatus(s);
        setErr("");
      })
      .catch(() => setErr("无法读取服务端配置"));
  };
  useEffect(refresh, []);
  const provider = (k: Kind) => pref[k] || status?.defaults[k] || "xai";
  function choose(k: Kind, v: string) {
    setPref((p) => ({ ...p, [k]: v }));
    try {
      localStorage.setItem("canvaslab.provider." + k, v);
    } catch {}
  }
  return { status, err, refresh, provider, choose };
}
type AI = ReturnType<typeof useAI>;
export function Settings({ ai }: { ai: AI }) {
  const { tr } = useTranslation();
  const [results, set] = useState<Record<string, string>>({});
  if (publicDemo)
    return (
      <main className="wrap page">
        <h1>{tr("AI 服务设置")}</h1>
        <DemoInfo />
      </main>
    );
  async function check(kind: Kind, id: string) {
    const key = kind + id;
    set((v) => ({ ...v, [key]: "正在连接…" }));
    try {
      const d = await call({ action: "probe", kind, provider: id });
      set((v) => ({ ...v, [key]: d.text }));
    } catch (e) {
      set((v) => ({ ...v, [key]: (e as Error).message }));
    }
  }
  return (
    <main className="wrap page">
      <div className="kicker">PROVIDER SETTINGS</div>
      <h1>{tr("AI 服务设置")}</h1>
      <p>
        {tr(
          "分别选择文本和图像服务。密钥由部署者在服务端的 .env 文件中配置，修改后重启服务。",
        )}
      </p>
      {ai.err && (
        <p role="alert">
          {tr(ai.err)} <button onClick={ai.refresh}>{tr("重试")}</button>
        </p>
      )}
      <div className="settings-grid">
        {(["text", "image"] as const).map((k) => {
          const id = ai.provider(k),
            info = ai.status?.providers[id]?.[k],
            key = k + id;
          return (
            <section className="panel" key={k}>
              <SlidersHorizontal />
              <h2>{k === "text" ? tr("文本 AI") : tr("图像 AI")}</h2>
              <p>
                {k === "text"
                  ? tr("设计提案、作品评审与商品文案")
                  : tr("图案生成、风格变体与原图修改")}
              </p>
              <label>
                {tr("服务商")}
                <select
                  value={id}
                  onChange={(e) => ai.choose(k, e.target.value)}
                >
                  {Object.entries(names).map(([v, n]) => (
                    <option key={v} value={v}>
                      {tr(n)}
                    </option>
                  ))}
                </select>
              </label>
              <dl>
                <dt>{tr("模型")}</dt>
                <dd>{info?.model || tr("未指定")}</dd>
                <dt>{tr("服务端配置")}</dt>
                <dd>
                  {info
                    ? info.configured
                      ? tr("已配置，连接待测试")
                      : tr("未配置")
                    : tr("读取中")}
                </dd>
                <dt>{tr("配置变量")}</dt>
                <dd>
                  <code>
                    {id === "mock"
                      ? "ENABLE_MOCK"
                      : (id === "compatible" ? "COMPAT" : id.toUpperCase()) +
                        "_API_KEY"}
                  </code>
                </dd>
              </dl>
              <button
                className="secondary"
                disabled={!info?.configured || results[key] === "正在连接…"}
                onClick={() => check(k, id)}
              >
                {tr("测试连接")}
              </button>
              {results[key] && <p role="status">{tr(results[key])}</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
async function sourceImage(l: Layer) {
  const src = l.kind === "image" ? await assetUrl(l.value) : motifSrc(l.value);
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return canvas.toDataURL("image/png");
}
export function Assistant({
  doc,
  selected,
  ai,
  settings,
  importImage,
}: {
  doc: Design;
  selected: Layer | undefined;
  ai: AI;
  settings: () => void;
  importImage: (file: Blob) => Promise<void>;
}) {
  const { locale, tr } = useTranslation();
  const [action, setAction] = useState("plan"),
    [prompt, setPrompt] = useState(""),
    [result, setResult] = useState(""),
    [picture, setPicture] = useState(""),
    [pictureProvider, setPictureProvider] = useState(""),
    [feedback, setFeedback] = useState(""),
    [busy, setBusy] = useState(false);
  const kind = action === "image" || action === "edit" ? "image" : "text",
    id = ai.provider(kind),
    configured = ai.status?.providers[id]?.[kind].configured;
  async function submit() {
    setBusy(true);
    setFeedback("");
    try {
      const image =
        action === "review"
          ? (await renderProduct(doc, 600)).toDataURL("image/jpeg", 0.85)
          : action === "edit" && selected
            ? await sourceImage(selected)
            : undefined;
      const context = JSON.stringify({
        template: tr(templateOf(doc.template).name),
        color: doc.color,
        layers: doc.layers.map(({ name, x, y, angle, scaleX, scaleY }) => ({
          name,
          x,
          y,
          angle,
          scaleX,
          scaleY,
        })),
        previous: result.slice(0, 3000),
      }).slice(0, 12000);
      const r = await call({
        action: action === "edit" ? "image" : action,
        prompt,
        image,
        context,
        locale,
        provider: id,
      });
      if (r.text) setResult(r.provider === "mock" ? tr(r.text) : r.text);
      if (r.image) {
        setPicture(r.image);
        setPictureProvider(r.provider);
      }
      if (r.provider === "mock") setFeedback("开发测试样例 · Mock");
    } catch (e) {
      setFeedback((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (publicDemo)
    return (
      <div className="assistant">
        <DemoInfo />
      </div>
    );
  return (
    <div className="assistant">
      <h3>
        <Sparkles size={17} /> {tr("AI 设计助手")}
      </h3>
      <label>
        {tr("任务")}
        <select value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="plan">{tr("探索设计方向")}</option>
          <option value="image">{tr("生成图案 / 风格变体")}</option>
          <option value="edit">{tr("修改所选图案")}</option>
          <option value="review">{tr("评审当前设计")}</option>
          <option value="copy">{tr("生成商品文案")}</option>
        </select>
      </label>
      <textarea
        aria-label={tr("设计需求")}
        placeholder={tr("例如，蓝黄配色的地中海窗景，搭配柠檬与橄榄枝…")}
        value={prompt}
        maxLength={8000}
        onChange={(e) => setPrompt(e.target.value)}
      />
      {action === "edit" && (!selected || selected.kind === "text") && (
        <p>{tr("先在图层中选择一张图片或图案。")}</p>
      )}
      {!configured && (
        <p className="notice">
          {tr(ai.err || "此能力尚未配置。")}{" "}
          <button className="link" onClick={settings}>
            {tr("查看 AI 设置")}
          </button>
        </p>
      )}
      <button
        className="primary"
        disabled={
          !configured ||
          busy ||
          (["plan", "image", "edit"].includes(action) && !prompt.trim()) ||
          (action === "edit" && (!selected || selected.kind === "text"))
        }
        onClick={submit}
      >
        {busy ? tr("正在请求…") : tr("提交请求")}
      </button>
      {feedback && <p role="status">{tr(feedback)}</p>}
      {result && <div className="answer">{result}</div>}
      {picture && (
        <>
          <img
            className="generated"
            src={picture}
            alt={tr("服务商返回的图案")}
          />
          <button
            className="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const blob = await (await fetch(picture)).blob();
                await importImage(
                  new File(
                    [blob],
                    pictureProvider === "mock"
                      ? tr("Mock 测试图案")
                      : tr("AI 图案"),
                    { type: blob.type },
                  ),
                );
                setPicture("");
              } catch (e) {
                setFeedback((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {tr("添加到画布")}
          </button>
        </>
      )}
    </div>
  );
}
