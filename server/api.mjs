import {
  configuration,
  status,
  textAdapter,
  imageAdapter,
  probe,
  ServiceError,
} from "./providers.mjs";
const chineseInstructions = {
  plan: "你是包袋印花设计师。提取风格、配色、图案和布局，给出三个不同方向。每个方向含配色 HEX、位置比例、图案生成提示词。用中文简洁作答。",
  review:
    "请看实际包袋预览图，结合图层数据评价色彩、构图、比例、层次、风格、印刷适用性、商品展示。逐项指出所见依据和可执行修改，区分需打样确认的细节。",
  copy: "根据作品撰写中文商品标题和简短详情文案，不虚构材料认证或生产指标。",
  image: "生成可用于帆布包印花的独立图案，只画印花内容。",
};
const englishInstructions = {
  plan: "Act as a tote print designer. Extract the style, palette, motifs and layout. Propose three distinct directions, each with hex colors, placement, relative size and an artwork prompt. Answer concisely in English.",
  review:
    "Inspect the tote preview and layer data. Review color, composition, scale, hierarchy, style, print suitability and merchandise presentation. Give specific visual evidence and actionable edits in English. Identify details that require a physical proof.",
  copy: "Write an English product title and short description based on this design. Do not invent material certifications or manufacturing specifications.",
  image:
    "Generate standalone artwork suitable for printing on a canvas tote. Show only the print design.",
};
export async function runAction(input, env = process.env, transport = fetch) {
  if (!input || typeof input !== "object")
    throw new ServiceError(400, "请求格式无效");
  const { action, provider, prompt = "", image, context = "" } = input;
  if (
    !["plan", "review", "copy", "image", "probe"].includes(action) ||
    typeof prompt !== "string" ||
    prompt.length > 8000 ||
    typeof context !== "string" ||
    context.length > 12000
  )
    throw new ServiceError(400, "请求内容无效或过长");
  if (provider !== undefined && typeof provider !== "string")
    throw new ServiceError(400, "服务商无效");
  if (
    image !== undefined &&
    (typeof image !== "string" ||
      !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(image))
  )
    throw new ServiceError(400, "请提供本地 PNG、JPEG 或 WebP 图片");
  const kind =
    action === "image" || (action === "probe" && input.kind === "image")
      ? "image"
      : "text";
  const cfg = configuration(env, kind, provider);
  if (action === "probe")
    return { text: await probe(cfg, transport), provider: cfg.id };
  if (action === "review" && !image)
    throw new ServiceError(400, "评审需要当前作品预览图");
  if (["image", "plan"].includes(action) && !prompt.trim())
    throw new ServiceError(400, "请输入设计需求");
  const instructions =
    input.locale === "en" ? englishInstructions : chineseInstructions;
  const task = {
    prompt: [instructions[action], context, prompt]
      .filter(Boolean)
      .join("\n\n"),
    image,
  };
  if (kind === "image")
    return {
      image: await imageAdapter(cfg, transport).generate(task),
      provider: cfg.id,
    };
  return {
    text: await textAdapter(cfg, transport).complete(task),
    provider: cfg.id,
  };
}
export { status };
