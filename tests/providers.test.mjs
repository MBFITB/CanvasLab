import test from "node:test";
import assert from "node:assert/strict";
import { runAction, status } from "../server/api.mjs";
import {
  configuration,
  textAdapter,
  imageAdapter,
} from "../server/providers.mjs";
const env = {
  XAI_API_KEY: "test-only-secret",
  OPENAI_API_KEY: "unit-test-only",
  COMPAT_API_KEY: "compatible-test",
  COMPAT_BASE_URL: "https://example.invalid/v1",
  COMPAT_TEXT_MODEL: "test-text",
  COMPAT_IMAGE_MODEL: "test-image",
};
const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=";
const source = "data:image/png;base64," + png;
function transport(data, inspect = () => {}) {
  return async (url, init) => {
    inspect(url, init);
    return Response.json(data);
  };
}
test("No keys: capabilities report unavailable and do not call a provider", async () => {
  assert.equal(status({}).providers.xai.image.configured, false);
  await assert.rejects(
    runAction({ action: "plan", prompt: "柠檬" }, {}, () => assert.fail()),
    (e) => e.status === 503,
  );
});
test("Status and failure messages omit secrets", async () => {
  assert.ok(!JSON.stringify(status(env)).includes(env.XAI_API_KEY));
  await assert.rejects(
    runAction(
      { action: "plan", prompt: "花" },
      env,
      async () => new Response(env.XAI_API_KEY, { status: 401 }),
    ),
    (e) => e.message.includes("401") && !e.message.includes(env.XAI_API_KEY),
  );
});
test("Design proposals request the selected language and preserve the brief", async () => {
  for (const [locale, expected] of [
    ["en", /in English/],
    ["zh-CN", /中文/],
  ]) {
    await runAction(
      { action: "plan", locale, prompt: "Sunday 周日" },
      env,
      transport(
        { output: [{ content: [{ type: "output_text", text: "OK" }] }] },
        (_url, init) => {
          const prompt = JSON.parse(init.body).input[0].content[0].text;
          assert.match(prompt, expected);
          assert.match(prompt, /Sunday 周日$/);
        },
      ),
    );
  }
});
test("Responses receives actual preview pixels for review", async () => {
  const result = await runAction(
    { action: "review", image: source },
    env,
    transport(
      { output: [{ content: [{ type: "output_text", text: "可读建议" }] }] },
      (url, init) => {
        assert.equal(url, "https://api.x.ai/v1/responses");
        assert.equal(
          JSON.parse(init.body).input[0].content[1].image_url,
          source,
        );
      },
    ),
  );
  assert.equal(result.text, "可读建议");
});
test("Text and image providers switch independently", async () => {
  const e = { ...env, TEXT_PROVIDER: "compatible", IMAGE_PROVIDER: "openai" };
  const r = await runAction(
    { action: "plan", prompt: "窗与柠檬" },
    e,
    transport({ choices: [{ message: { content: "方案" } }] }, (url, init) => {
      assert.ok(url.endsWith("/chat/completions"));
      assert.equal(JSON.parse(init.body).model, "test-text");
    }),
  );
  assert.equal(r.provider, "compatible");
  await runAction(
    { action: "image", prompt: "柠檬" },
    e,
    transport({ data: [{ b64_json: png }] }, (url, init) => {
      assert.ok(url.startsWith("https://api.openai.com"));
      assert.ok(!("response_format" in JSON.parse(init.body)));
    }),
  );
});
test("xAI image create and edit have distinct JSON contracts", async () => {
  const adapter = imageAdapter(
    configuration(env, "image", "xai"),
    transport({ data: [{ b64_json: png }] }, (url, init) => {
      const body = JSON.parse(init.body);
      assert.equal(body.response_format, "b64_json");
      if (body.image) {
        assert.ok(url.endsWith("/edits"));
        assert.equal(body.image.url, source);
      } else assert.ok(url.endsWith("/generations"));
    }),
  );
  assert.equal(await adapter.generate({ prompt: "one" }), source);
  assert.equal(
    await adapter.generate({ prompt: "two", image: source }),
    source,
  );
});
test("OpenAI image edits use multipart and its text interface parses Responses", async () => {
  await runAction(
    { action: "image", provider: "openai", prompt: "改色", image: source },
    env,
    transport({ data: [{ b64_json: png }] }, (_, init) => {
      assert.ok(init.body instanceof FormData);
      assert.ok(init.body.get("image") instanceof Blob);
    }),
  );
  const a = textAdapter(
    configuration(env, "text", "openai"),
    transport({ output: [{ content: [{ type: "output_text", text: "ok" }] }] }),
  );
  assert.equal(await a.complete({ prompt: "copy" }), "ok");
});
test("Upstream outage, timeout and malformed success have safe errors", async () => {
  for (const fetcher of [
    async () => new Response(null, { status: 503 }),
    async () => {
      throw new DOMException("deadline", "TimeoutError");
    },
    transport({ output: [] }),
  ])
    await assert.rejects(
      runAction({ action: "plan", prompt: "t" }, env, fetcher),
      (e) => e.status === 502,
    );
  await assert.rejects(
    runAction(
      { action: "image", prompt: "t" },
      env,
      transport({ data: [{ url: "https://example.invalid" }] }),
    ),
    (e) => e.status === 502,
  );
});
test("Mock requires explicitly enabled development or test environment", async () => {
  for (const NODE_ENV of ["production", undefined])
    await assert.rejects(
      runAction(
        { action: "plan", provider: "mock", prompt: "t" },
        { NODE_ENV, ENABLE_MOCK: "true" },
      ),
      (e) => e.status === 503,
    );
  const result = await runAction(
    { action: "plan", provider: "mock", prompt: "t" },
    { NODE_ENV: "test", ENABLE_MOCK: "true" },
  );
  assert.match(result.text, /Mock/);
});
test("Rejects invalid images, unknown providers and review without product pixels", async () => {
  for (const input of [
    { action: "review" },
    { action: "image", image: "https://example.invalid/a.png", prompt: "x" },
    { action: "plan", provider: "__proto__", prompt: "t" },
  ])
    await assert.rejects(runAction(input, env), (e) => e.status === 400);
});
test("Connection check verifies the upstream response", async () => {
  const result = await runAction(
    { action: "probe", kind: "text" },
    env,
    transport(
      { data: [{ id: configuration(env, "text").model }] },
      (url, init) => {
        assert.ok(url.endsWith("/models"));
        assert.equal(init.method, "GET");
      },
    ),
  );
  assert.match(result.text, /包含/);
});
