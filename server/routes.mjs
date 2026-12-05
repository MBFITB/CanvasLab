import { runAction, status } from "./api.mjs";
import { ServiceError } from "./providers.mjs";
export async function handleApi(req, res, path) {
  const send = (code, data) => {
    res.writeHead(code, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(data));
  };
  try {
    if (path === "/api/status" && req.method === "GET")
      return send(200, status(process.env));
    if (path !== "/api/ai") throw new ServiceError(404, "接口不存在");
    if (req.method !== "POST") throw new ServiceError(405, "需要 POST 请求");
    if (!req.headers["content-type"]?.startsWith("application/json"))
      throw new ServiceError(415, "需要 JSON 请求");
    if (
      req.headers.origin &&
      new URL(req.headers.origin).host !== req.headers.host
    )
      throw new ServiceError(403, "仅接受同源请求");
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 12 * 1024 * 1024)
        throw new ServiceError(413, "图片太大，请缩小后重试");
      chunks.push(chunk);
    }
    let input;
    try {
      input = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      throw new ServiceError(400, "JSON 格式无效");
    }
    send(200, await runAction(input));
  } catch (e) {
    send(e instanceof ServiceError ? e.status : 500, {
      error: e instanceof ServiceError ? e.message : "服务暂时不可用",
    });
  }
}
