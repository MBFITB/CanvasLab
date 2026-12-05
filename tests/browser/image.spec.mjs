import { test, expect } from "@playwright/test";
test("Mock image generation and editing import real decodable image layers with provenance", async ({
  page,
}) => {
  await page.goto("/#settings");
  await page.locator(".panel").last().getByLabel("服务商").selectOption("mock");
  await page.getByRole("link", { name: "设计工作台" }).click();
  await page.getByRole("button", { name: "AI", exact: true }).click();
  const task = page.getByLabel("任务");
  await task.selectOption("image");
  await page.getByLabel("设计需求").fill("双色图案");
  await page.getByRole("button", { name: "提交请求" }).click();
  await expect(page.locator(".generated")).toBeVisible();
  await page.getByRole("button", { name: "添加到画布" }).click();
  await expect(page.locator(".layer-list button")).toHaveText("Mock 测试图案");
  await task.selectOption("edit");
  await page.getByLabel("设计需求").fill("改为蓝色");
  const pending = page.waitForRequest(
    (r) => r.url().endsWith("/api/ai") && r.method() === "POST",
  );
  await page.getByRole("button", { name: "提交请求" }).click();
  expect((await pending).postDataJSON().image).toMatch(
    /^data:image\/png;base64,/,
  );
  await page.getByRole("button", { name: "添加到画布" }).click();
  await expect(page.locator(".layer-list button")).toHaveCount(2);
});
test("Production server serves only public UI and returns safe API errors", async ({
  request,
}) => {
  for (const path of ["/.env", "/server/providers.mjs", "/package.json"])
    expect((await request.get(path)).status()).toBe(404);
  const status = await (await request.get("/api/status")).json();
  expect(status.providers.xai.text.configured).toBe(false);
  expect(Object.keys(status.providers.xai.text).sort()).toEqual([
    "configured",
    "model",
  ]);
  const result = await request.post("/api/ai", {
    data: { action: "plan", prompt: "花", provider: "xai" },
  });
  expect(result.status()).toBe(503);
  expect((await result.json()).error).toContain("尚未配置");
});
