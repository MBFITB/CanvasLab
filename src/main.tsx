import {
  LocaleContext,
  useLanguagePreference,
  useTranslation,
  type Locale,
} from "./i18n";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  PanelsTopLeft,
  FolderOpen,
  Settings2,
  X,
  Languages,
} from "lucide-react";
import { Home } from "./Home";
import { Studio } from "./Studio";
import { Library } from "./Library";
import { Settings, useAI } from "./AI";
import {
  newDesign,
  makeLayer,
  motifs,
  type TemplateId,
  type Design,
} from "./model";
import { useDesign } from "./useDesign";
import { asBlob, saveWork } from "./storage";
import { renderProduct } from "./render";
import "./style.css";
const nav = [
  { id: "home", name: "首页", Icon: House },
  { id: "studio", name: "设计工作台", Icon: PanelsTopLeft },
  { id: "library", name: "我的作品", Icon: FolderOpen },
  { id: "settings", name: "AI 设置", Icon: Settings2 },
];
function route() {
  const id = location.hash.slice(1);
  return nav.some((n) => n.id === id) ? id : "home";
}
function App({ selectLocale }: { selectLocale: (next: Locale) => void }) {
  const { locale, tr } = useTranslation();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title =
      locale === "en"
        ? "CanvasLab · Tote Design Studio"
        : "CanvasLab · 包袋设计工作室";
  }, [locale]);
  const [page, setPage] = useState(route),
    [message, notify] = useState(""),
    [saved, setSaved] = useState<Design | null>(null),
    [initial, setInitial] = useState<Design | null>(null);
  const history = useDesign(tr("未命名设计")),
    [{ doc }, dispatch] = history,
    ai = useAI();
  const dirty =
    doc !== saved &&
    doc !== initial &&
    (initial !== null || history[0].past.length > 0);
  const live = useRef(doc);
  live.current = doc;
  useEffect(() => {
    const fn = () => {
      setPage(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 5500);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
  function go(id: string) {
    location.hash = id;
    setPage(id);
  }
  function replace(d: Design, existing: boolean) {
    if (
      dirty &&
      !window.confirm(tr("当前设计有未保存的修改，继续打开其他设计？"))
    )
      return;
    dispatch({ type: "open", doc: d });
    setInitial(d);
    setSaved(existing ? d : null);
    go("studio");
  }
  function start(id: TemplateId = "classic", motif?: string) {
    const d = newDesign(id, tr("未命名设计"));
    if (motif) {
      const m = motifs.find((x) => x.id === motif)!;
      d.layers = [makeLayer("motif", motif, m.name)];
      d.title = tr(m.name);
    }
    replace(d, false);
  }
  async function save() {
    const thumb = await asBlob(await renderProduct(doc, 420));
    await saveWork(doc, thumb);
    if (live.current.id === doc.id) setSaved(doc);
    notify("作品已保存到本机");
  }
  async function download() {
    const blob = await asBlob(await renderProduct(doc, 1600));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.download = (doc.title.trim() || "CanvasLab") + ".png";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
    notify("PNG 已导出");
  }
  return (
    <>
      <header className="global">
        <div className="wrap nav-inner">
          <a className="brand" href="#home">
            <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
            CanvasLab<span className="brand-dot">.</span>
          </a>
          <nav aria-label={tr("主导航")}>
            {nav.map(({ id, name, Icon }) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={page === id ? "page" : undefined}
              >
                <Icon />
                {tr(name)}
              </a>
            ))}
          </nav>
          <button
            type="button"
            className="language-switch"
            lang={locale === "en" ? "zh-CN" : "en"}
            aria-label={locale === "en" ? "切换到中文" : "Switch to English"}
            onClick={() => selectLocale(locale === "en" ? "zh-CN" : "en")}
          >
            <Languages size={16} />
            {locale === "en" ? "中文" : "English"}
          </button>
        </div>
      </header>
      {page === "home" && <Home start={start} library={() => go("library")} />}
      {page === "studio" && (
        <Studio
          key={doc.id}
          history={history}
          ai={ai}
          settings={() => go("settings")}
          saved={saved === doc}
          save={save}
          download={download}
          notify={notify}
        />
      )}
      {page === "library" && (
        <Library
          open={(d) => replace(d, true)}
          start={() => start()}
          notify={notify}
          onRemoved={(id) => {
            if (saved?.id === id) setSaved(null);
          }}
        />
      )}
      {page === "settings" && <Settings ai={ai} />}
      {message && (
        <div className="toast" role="status">
          {tr(message)}
          <button aria-label={tr("关闭提示")} onClick={() => notify("")}>
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
function LocalizedApp() {
  const { locale, selectLocale } = useLanguagePreference();
  return (
    <LocaleContext.Provider value={locale}>
      <App selectLocale={selectLocale} />
    </LocaleContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<LocalizedApp />);
