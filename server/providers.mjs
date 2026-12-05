// Text adapters expose complete(input); image adapters expose generate(input).
// Keep credentials, model defaults, payload construction and parsing on the server.
export class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const specs = {
  xai: {
    base: "https://api.x.ai/v1",
    prefix: "XAI",
    text: "grok-4.7",
    image: "grok-imagine-image-2.0",
  },
  openai: {
    base: "https://api.openai.com/v1",
    prefix: "OPENAI",
    text: "gpt-4.1-mini",
    image: "gpt-image-1",
  },
  compatible: { prefix: "COMPAT", base: "", text: "", image: "" },
  mock: { prefix: "MOCK", base: "", text: "fixture", image: "fixture" },
};
export function configuration(
  env,
  kind,
  id = env[kind === "text" ? "TEXT_PROVIDER" : "IMAGE_PROVIDER"] || "xai",
) {
  if (!Object.hasOwn(specs, id))
    throw new ServiceError(400, "无法识别所选服务商");
  const spec = specs[id],
    p = spec.prefix,
    model = env[p + "_" + kind.toUpperCase() + "_MODEL"] || spec[kind];
  const base = id === "compatible" ? env.COMPAT_BASE_URL || "" : spec.base,
    key = env[p + "_API_KEY"] || "";
  const enabled =
    id === "mock"
      ? ["test", "development"].includes(env.NODE_ENV) &&
        env.ENABLE_MOCK === "true"
      : Boolean(key && model && base);
  return { id, model, base: base.replace(/\/$/, ""), key, enabled };
}
export function status(env) {
  const config = (kind, id) => {
    const { model, enabled } = configuration(env, kind, id);
    return { model, configured: enabled };
  };
  return {
    defaults: {
      text: env.TEXT_PROVIDER || "xai",
      image: env.IMAGE_PROVIDER || "xai",
    },
    providers: Object.fromEntries(
      Object.keys(specs).map((id) => [
        id,
        { text: config("text", id), image: config("image", id) },
      ]),
    ),
  };
}
async function request(cfg, endpoint, body, transport) {
  const headers = { Authorization: "Bearer " + cfg.key };
  if (body && !(body instanceof FormData))
    headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await transport(cfg.base + endpoint, {
      method: body ? "POST" : "GET",
      headers,
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
      signal: AbortSignal.timeout(90000),
      redirect: "error",
    });
    if (!res.ok) {
      const reason =
        {
          401: "凭证未通过验证",
          403: "账号没有所需权限",
          404: "服务地址或模型不可用",
          429: "额度不足或请求过于频繁",
        }[res.status] || "服务商暂时不可用";
      throw new ServiceError(502, reason + "（HTTP " + res.status + "）");
    }
    return await res.json();
  } catch (e) {
    if (e instanceof ServiceError) throw e;
    throw new ServiceError(
      502,
      e.name === "TimeoutError"
        ? "服务商响应超时，请稍后重试"
        : "无法读取服务商响应，请检查网络和配置",
    );
  }
}
function ensure(cfg) {
  if (!cfg.enabled)
    throw new ServiceError(
      503,
      "此能力尚未配置。可在 AI 设置查看所需的服务端环境变量。",
    );
}
export function textAdapter(cfg, transport = fetch) {
  return {
    async complete({ prompt, image }) {
      ensure(cfg);
      if (cfg.id === "mock")
        return "【开发测试样例】已收到请求；此文本来自 Mock。";
      let result;
      if (cfg.id === "compatible") {
        const content = image
          ? [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: image } },
            ]
          : prompt;
        const data = await request(
          cfg,
          "/chat/completions",
          { model: cfg.model, messages: [{ role: "user", content }] },
          transport,
        );
        result = data.choices?.[0]?.message?.content;
      } else {
        const content = [{ type: "input_text", text: prompt }];
        if (image) content.push({ type: "input_image", image_url: image });
        const data = await request(
          cfg,
          "/responses",
          {
            model: cfg.model,
            store: false,
            input: [{ role: "user", content }],
          },
          transport,
        );
        result = data.output
          ?.flatMap((item) => item.content || [])
          .filter((part) => part.type === "output_text")
          .map((part) => part.text)
          .join("\n");
      }
      if (typeof result !== "string" || !result.trim())
        throw new ServiceError(502, "服务商没有返回可用文本");
      return result;
    },
  };
}
export function imageAdapter(cfg, transport = fetch) {
  return {
    async generate({ prompt, image }) {
      ensure(cfg);
      if (cfg.id === "mock")
        return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABQ0lEQVR4nO2YsRHCMAxFjRpGYwUYhFrnmkFgBUajghoOEunrS5jDKnNn671cYslqbcaM/47N64P97nRvA8flenxilvbjIe0fBPS8zScB84p1k2oJNeZdFHhdXCWhjryLAv1wW92cHfpm/3cc5k+oUkKd8OafuEJCAXjXMZopoSC8uw5kSGgAHipkTAkNwsOVmCHBgA+1EhEJFny4F0IkmPCUZs4jwYandaMWiQx4aju9JJEFT78PWD8nFnzKhWYNjgmfdiP7BMmGTxPwnELDCSB1YBgB6w/LlJAK+EwJqXrzWRIS3cBzzmdISGQxUqTYEoIujFRYpoQgixjtAUtCvAuYvU0nSLgEMhqzHpQwC2R2lT0gAU+n2Y1ZByXM0+m1ZN+SkFHgUQnXdDobHslrnk5XwXvzwtPpiujM6fSMGTPakPEAcLDHUE/YumYAAAAASUVORK5CYII=";
      let body = { model: cfg.model, prompt, n: 1 };
      if (cfg.id === "xai") {
        body.response_format = "b64_json";
        if (image) body.image = { type: "image_url", url: image };
      } else if (image) {
        if (cfg.id === "compatible")
          throw new ServiceError(
            422,
            "兼容图像接口仅支持生成，请选择支持原图修改的服务商",
          );
        const form = new FormData();
        form.set("model", cfg.model);
        form.set("prompt", prompt);
        const [head, b64] = image.split(",");
        form.set(
          "image",
          new Blob([Buffer.from(b64, "base64")], { type: head.slice(5, -7) }),
          "source.png",
        );
        body = form;
      } else if (cfg.id === "compatible") body.response_format = "b64_json";
      const data = await request(
        cfg,
        image ? "/images/edits" : "/images/generations",
        body,
        transport,
      );
      const b64 = data.data?.[0]?.b64_json;
      if (typeof b64 !== "string" || b64.length > 20000000)
        throw new ServiceError(502, "服务商没有返回可用的图片数据");
      const bytes = Buffer.from(b64, "base64");
      const mime = bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? "png"
        : bytes[0] === 255 && bytes[1] === 216
          ? "jpeg"
          : bytes.toString("ascii", 8, 12) === "WEBP"
            ? "webp"
            : null;
      if (!mime) throw new ServiceError(502, "服务商返回的图片格式无效");
      return "data:image/" + mime + ";base64," + b64;
    },
  };
}
export async function probe(cfg, transport = fetch) {
  ensure(cfg);
  if (cfg.id === "mock") return "本地 Mock 已启用";
  const data = await request(cfg, "/models", undefined, transport);
  if (!Array.isArray(data.data))
    throw new ServiceError(502, "服务商未返回模型列表");
  return data.data.some((m) => m.id === cfg.model)
    ? "连接成功，模型列表包含所选模型"
    : "连接成功，模型列表未列出所选名称。调用权限以实际生成为准";
}
