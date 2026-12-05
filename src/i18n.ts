import { createContext, useContext, useState } from "react";

export type Locale = "en" | "zh-CN";
const storageKey = "canvaslab.language";
const english: Record<string, string> = {
  首页: "Home",
  设计工作台: "Studio",
  我的作品: "My designs",
  "AI 设置": "AI settings",
  主导航: "Main navigation",
  关闭提示: "Dismiss notification",
  "当前设计有未保存的修改，继续打开其他设计？":
    "Open another design and discard your unsaved changes?",
  作品已保存到本机: "Design saved to this browser",
  "PNG 已导出": "PNG exported",
  未命名设计: "Untitled design",
  经典帆布托特包: "Classic Tote",
  方形帆布托特包: "Box Tote",
  简约日常帆布包: "Everyday Tote",
  原色: "Natural",
  鼠尾草: "Sage",
  雾蓝: "Mist blue",
  杏粉: "Blush",
  薰衣草: "Lavender",
  炭灰: "Charcoal",
  花的形状: "In Bloom",
  西西里柠檬: "Sicilian Lemons",
  蓝色潮汐: "Blue Tide",
  橄榄枝: "Olive Branch",
  植物印记: "Botanical Study",
  西西里之夏: "Sicilian Summer",
  海岸线: "Coastline",
  "把灵感，": "Design a tote.",
  "背在身上。": "Make it yours.",
  "从一只素色帆布包开始。挑选包型，搭配印花与文字，设计属于你的日常单品。":
    "Start with a blank canvas tote. Choose a shape, layer artwork and type, and see how your print looks on fabric.",
  开始设计: "Start designing",
  "印花样本 /": "Print sample /",
  上一个样本: "Previous sample",
  下一个样本: "Next sample",
  从包型开始: "Choose a bag shape",
  "3 款基础模板": "3 bag templates",
  自由编辑: "Layer your design",
  "叠放图案、文字和自己的图片。": "Arrange patterns, text and your own images.",
  "AI 设计助手": "AI design assistant",
  "从一句描述出发，探索不同的印花方向。":
    "Explore print ideas from a short design brief.",
  商品预览: "Product preview",
  "查看布纹与印花合成效果，导出 PNG。":
    "Preview your print on fabric and export a PNG.",
  包型: "Bag",
  图案: "Patterns",
  文字: "Text",
  上传: "Upload",
  "AI 图案": "AI artwork",
  作品名称: "Design name",
  已保存到本机: "Saved in this browser",
  尚未保存: "Not saved",
  撤销: "Undo",
  恢复: "Redo",
  保存作品: "Save design",
  "导出 PNG": "Export PNG",
  基础包型: "Bag shape",
  包袋颜色: "Bag color",
  自定义颜色: "Custom color",
  印花素材: "Print library",
  添加文字: "Add text",
  文字内容: "Text content",
  添加文字图层: "Add text layer",
  上传图片: "Upload an image",
  "PNG、JPEG 或 WebP，单张最大 12 MB。":
    "PNG, JPEG or WebP, up to 12 MB per image.",
  选择本地图片: "Choose an image",
  上传本地图片: "Upload a local image",
  编辑: "Edit",
  预览: "Preview",
  商品合成预览: "Product preview",
  "虚线框为印花区域 · 拖动元素或控制点调整":
    "The dashed box marks the print area. Drag a layer or its handles to adjust it.",
  图层: "Layers",
  "添加图案、图片或文字后，在这里选择和调整图层。":
    "Add artwork, an image or text, then select a layer here to adjust it.",
  上移图层: "Move layer up",
  下移图层: "Move layer down",
  复制图层: "Duplicate layer",
  删除图层: "Delete layer",
  元素属性: "Layer properties",
  字体: "Font",
  "Georgia 衬线": "Georgia (serif)",
  "Arial 无衬线": "Arial (sans serif)",
  等宽: "Monospace",
  微软雅黑: "Microsoft YaHei",
  宋体: "SimSun",
  字号: "Font size",
  文字颜色: "Text color",
  坐标: "position",
  旋转角度: "Rotation (degrees)",
  缩放: "Scale",
  包袋正面样机: "Front view of your tote",
  作品缩略图: "Design thumbnail",
  无法读取浏览器作品库: "Could not read designs from this browser.",
  "保存在此浏览器中的包袋设计。": "Tote designs saved in this browser.",
  新建设计: "New design",
  重试: "Try again",
  "正在读取作品…": "Loading designs…",
  作品库还是空的: "No saved designs yet",
  "在工作台保存第一款包袋设计，就能在这里继续编辑。":
    "Save a design in the studio to find it here and edit it later.",
  继续编辑: "Continue editing",
  复制作品: "Duplicate design",
  删除作品: "Delete design",
  公开试用版: "Public demo",
  "在工作台选择包型、添加印花、保存作品和导出 PNG，均无需 API Key。作品保存在当前浏览器中。":
    "Choose a bag, add a print, save your design and export a PNG without an API key. Your designs stay in this browser.",
  "AI 生成与评审可在自托管版本中启用。":
    "AI generation and design review are available in the self-hosted edition.",
  查看部署说明: "View deployment guide",
  兼容服务商: "Compatible provider",
  "Mock · 开发测试": "Mock · development only",
  无法读取服务端配置: "Could not load the server configuration.",
  "AI 服务设置": "AI settings",
  "正在连接…": "Connecting…",
  "分别选择文本和图像服务。密钥由部署者在服务端的 .env 文件中配置，修改后重启服务。":
    "Choose providers for text and images separately. Set API keys in the server’s .env file and restart the server to apply changes.",
  "文本 AI": "Text AI",
  "图像 AI": "Image AI",
  "设计提案、作品评审与商品文案":
    "Design ideas, design reviews and product copy",
  "图案生成、风格变体与原图修改":
    "Artwork generation, style variations and image editing",
  服务商: "Provider",
  模型: "Model",
  未指定: "Unspecified",
  服务端配置: "Server configuration",
  "已配置，连接待测试": "Configured · connection untested",
  未配置: "Not configured",
  读取中: "Loading",
  配置变量: "Environment variable",
  测试连接: "Test connection",
  "开发测试样例 · Mock": "Development sample · Mock",
  任务: "Task",
  探索设计方向: "Explore design directions",
  "生成图案 / 风格变体": "Generate artwork or variations",
  修改所选图案: "Edit selected artwork",
  评审当前设计: "Review this design",
  生成商品文案: "Write product copy",
  设计需求: "Design brief",
  "例如，蓝黄配色的地中海窗景，搭配柠檬与橄榄枝…":
    "For example, a blue Mediterranean window with yellow lemons and olive branches…",
  "先在图层中选择一张图片或图案。": "Select an image or pattern layer first.",
  "此能力尚未配置。": "This feature has not been configured.",
  "查看 AI 设置": "View AI settings",
  "正在请求…": "Working…",
  提交请求: "Send request",
  服务商返回的图案: "Artwork from the provider",
  "Mock 测试图案": "Mock test artwork",
  添加到画布: "Add to canvas",
  包袋底图加载失败: "Could not load the bag template.",
  浏览器存储不可用: "Browser storage is unavailable.",
  找不到作品引用的图片: "An image used in this design could not be found.",
  "请使用 12 MB 以内的 PNG、JPEG 或 WebP 图片":
    "Choose a PNG, JPEG or WebP image no larger than 12 MB.",
  图片编码失败: "Could not encode the image.",
  "AI 服务暂时不可用": "The AI service is temporarily unavailable.",
  "本地 Mock 已启用": "Local mock provider enabled",
  "连接成功，模型列表包含所选模型":
    "Connected. The selected model appears in the provider’s model list.",
  "连接成功，模型列表未列出所选名称。调用权限以实际生成为准":
    "Connected. The selected model was not listed. Access must be verified with a generation request.",
  "服务商响应超时，请稍后重试": "The provider timed out. Please try again.",
  "无法读取服务商响应，请检查网络和配置":
    "Could not read the response. Check your connection and configuration.",
  "此能力尚未配置。可在 AI 设置查看所需的服务端环境变量。":
    "This feature is not configured. See AI settings for the required environment variables.",
  无法识别所选服务商: "Unknown provider.",
  凭证未通过验证: "The provider rejected the credentials",
  账号没有所需权限: "The account does not have the required permissions",
  服务地址或模型不可用: "The endpoint or model is unavailable",
  额度不足或请求过于频繁: "Quota exceeded or too many requests",
  服务商暂时不可用: "The provider is temporarily unavailable",
  服务商没有返回可用文本: "The provider did not return usable text.",
  "兼容图像接口仅支持生成，请选择支持原图修改的服务商":
    "This provider supports generation only. Choose an image editing provider.",
  服务商没有返回可用的图片数据:
    "The provider did not return usable image data.",
  服务商返回的图片格式无效: "The provider returned an invalid image format.",
  服务商未返回模型列表: "The provider did not return a model list.",
  "【开发测试样例】已收到请求；此文本来自 Mock。":
    "Development sample: the mock provider received the request.",
  请求格式无效: "Invalid request format.",
  请求内容无效或过长: "The request is invalid or too long.",
  服务商无效: "Invalid provider.",
  "请提供本地 PNG、JPEG 或 WebP 图片":
    "Provide a local PNG, JPEG or WebP image.",
  评审需要当前作品预览图: "A design preview is required for review.",
  请输入设计需求: "Enter a design brief.",
  接口不存在: "Endpoint not found.",
  "需要 POST 请求": "A POST request is required.",
  "需要 JSON 请求": "A JSON request is required.",
  仅接受同源请求: "Only same-origin requests are accepted.",
  "图片太大，请缩小后重试": "The image is too large. Resize it and try again.",
  "JSON 格式无效": "Invalid JSON.",
  服务暂时不可用: "The service is temporarily unavailable.",
  副本: "copy",
  "删除「{name}」？": "Delete “{name}”?",
};

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "en" || saved === "zh-CN") return saved;
  } catch {
    /* Storage is optional for the language switch. */
  }
  return import.meta.env.MODE === "demo" ? "en" : "zh-CN";
}

export function useLanguagePreference() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  function selectLocale(next: Locale) {
    setLocale(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* Keep the in-memory choice. */
    }
  }
  return { locale, selectLocale };
}

export const LocaleContext = createContext<Locale>("en");
export function useTranslation() {
  const locale = useContext(LocaleContext);
  function tr(label: string) {
    if (locale === "zh-CN") return label;
    if (Object.hasOwn(english, label)) return english[label];
    const httpError = /^(.*)（HTTP (\d{3})）$/.exec(label);
    if (httpError && Object.hasOwn(english, httpError[1])) {
      return english[httpError[1]] + " (HTTP " + httpError[2] + ")";
    }
    return label;
  }
  return { locale, tr };
}
