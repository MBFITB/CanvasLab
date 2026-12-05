import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("No keys: design, drag, transform, preview, save, reopen, duplicate, export and delete", async ({
  page,
}, testInfo) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (process.env.CANVASLAB_DEMO_URL) {
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/api/"))
        errors.push("Unexpected API request: " + request.url());
    });
    page.on("response", (response) => {
      if (response.status() >= 400)
        errors.push(response.status() + " " + response.url());
    });
  }
  await page.goto("./");
  if (!process.env.CANVASLAB_DEMO_URL)
    await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.screenshot({ path: testInfo.outputPath("home.png") });
  await page
    .getByRole("button", { name: "Start designing", exact: true })
    .click();
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: /Box Tote/ }).click();
  await button("Sage").click();
  await page.getByLabel("Design name").fill("Weekend lemons");
  await button("Patterns").click();
  await button("Sicilian Lemons").click();
  await expect(page.getByLabel("X position")).toHaveValue("150");
  await expect
    .poll(() =>
      page.locator(".lower-canvas").evaluate((el) => {
        const px = el
          .getContext("2d")
          .getImageData(0, 0, el.width, el.height).data;
        let count = 0;
        for (let i = 0; i < px.length; i += 4)
          if (
            px[i] > 180 &&
            px[i + 1] > 100 &&
            px[i + 2] < 120 &&
            px[i + 3] > 200
          )
            count++;
        return count;
      }),
    )
    .toBeGreaterThan(100);
  const box = await page.locator(".upper-canvas").boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y - 12, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByLabel("X position")).not.toHaveValue("150");
  await page.getByLabel("Rotation (degrees)").fill("18");
  await button("Duplicate layer").click();
  await expect(page.locator(".layer-list")).toContainText(
    "Sicilian Lemons copy",
  );
  await button("Delete layer").click();
  await button("Undo").click();
  await expect(page.locator(".layer-list button")).toHaveCount(2);
  await button("Redo").click();
  await button("Preview").click();
  await expect
    .poll(() =>
      page.locator(".bag-base").evaluate((el) => {
        const px = el
          .getContext("2d")
          .getImageData(0, 0, el.width, el.height).data;
        let count = 0;
        for (let i = 0; i < px.length; i += 4)
          if (
            px[i] > 132 &&
            px[i + 1] > 100 &&
            px[i + 2] < 80 &&
            px[i] - px[i + 2] > 60
          )
            count++;
        return count;
      }),
    )
    .toBeGreaterThan(100);
  await button("Edit").click();
  await button("Text").click();
  await page.getByLabel("Text content", { exact: true }).first().fill("LEMON");
  await button("Add text layer").click();
  await button("Move layer down").click();
  await expect(page.locator(".layer-list button").last()).toContainText(
    "LEMON",
  );
  await button("Upload").click();
  await page
    .getByLabel("Upload a local image")
    .setInputFiles("public/assets/classic.webp");
  await expect(page.locator(".layer-list button")).toHaveCount(3);
  await button("Preview").click();
  await expect(page.locator(".stage-product")).toHaveClass(/composite/);
  await page.screenshot({ path: testInfo.outputPath("studio.png") });
  await button("Save design").click();
  await expect(
    page.getByText("Saved in this browser", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "My designs" }).click();
  await button("Continue editing").click();
  await expect(page.getByLabel("Design name")).toHaveValue("Weekend lemons");
  await expect(page.locator(".layer-list button")).toHaveCount(3);
  await expect(button("Sage")).toHaveAttribute("aria-pressed", "true");
  await page
    .locator(".layer-list")
    .getByRole("button", { name: "Sicilian Lemons" })
    .click();
  await expect(page.getByLabel("Rotation (degrees)")).toHaveValue("18");
  const pending = page.waitForEvent("download");
  await button("Export PNG").click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("Weekend lemons.png");
  const png = await readFile(await file.path());
  expect(png.readUInt32BE(16)).toBe(1600);
  expect(png.readUInt32BE(20)).toBe(1600);
  expect(png.length).toBeGreaterThan(30000);
  await page.getByRole("link", { name: "My designs" }).click();
  await button("Duplicate design").click();
  await expect(page.locator(".gallery article")).toHaveCount(2);
  page.once("dialog", async (d) => {
    expect(d.message()).toMatch(/^Delete “Weekend lemons( copy)?”\?$/);
    await d.accept();
  });
  await button("Delete design").first().click();
  await expect(page.locator(".gallery article")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("Language switch preserves artwork and remembers the choice on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  if (!process.env.CANVASLAB_DEMO_URL)
    await page.getByRole("button", { name: "Switch to English" }).click();
  await page
    .getByRole("button", { name: "Start designing", exact: true })
    .click();
  await page.getByLabel("Design name").fill("Sunday 周日");
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page
    .getByLabel("Text content", { exact: true })
    .first()
    .fill("Hello 世界");
  await page.getByRole("button", { name: "Add text layer" }).click();
  await page.getByRole("button", { name: "切换到中文" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page.getByLabel("作品名称")).toHaveValue("Sunday 周日");
  await expect(page.locator(".layer-list button")).toHaveText("Hello 世界");
  await page.getByRole("button", { name: "保存作品" }).click();
  await expect(page.getByText("已保存到本机", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await page.getByRole("link", { name: "我的作品" }).click();
  await page.getByRole("button", { name: "继续编辑" }).click();
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.getByLabel("Design name")).toHaveValue("Sunday 周日");
  await expect(page.locator(".layer-list button")).toHaveText("Hello 世界");
  await page.getByRole("link", { name: "AI settings" }).click();
  await expect(
    page.getByRole("heading", { name: "AI settings", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("Independent provider selection, explicit Mock, settings, and failure isolation", async ({
  page,
}) => {
  await page.goto("/#studio");
  await page.getByRole("button", { name: "AI", exact: true }).click();
  await expect(page.getByText(/此能力尚未配置/)).toBeVisible();
  await page.getByRole("button", { name: "查看 AI 设置" }).click();
  await page
    .locator(".panel")
    .first()
    .getByLabel("服务商")
    .selectOption("mock");
  await page.getByRole("button", { name: "测试连接" }).first().click();
  await expect(page.getByText("本地 Mock 已启用")).toBeVisible();
  await expect(page.locator(".panel").nth(1).getByLabel("服务商")).toHaveValue(
    "xai",
  );
  await page.getByRole("link", { name: "设计工作台" }).click();
  await page.getByRole("button", { name: "AI", exact: true }).click();
  await page.getByLabel("设计需求").fill("蓝色窗户");
  await page.getByRole("button", { name: "提交请求" }).click();
  await expect(page.locator(".answer")).toContainText("Mock");
  await page.route("**/api/ai", (r) =>
    r.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({ error: "服务商响应超时，请稍后重试" }),
    }),
  );
  await page.getByRole("button", { name: "提交请求" }).click();
  await expect(page.getByText("服务商响应超时，请稍后重试")).toBeVisible();
  await page.getByRole("button", { name: "图案", exact: true }).click();
  await page.getByRole("button", { name: "蓝色潮汐" }).click();
  await expect(page.locator(".layer-list")).toContainText("蓝色潮汐");
});
test("All templates load on mobile without horizontal scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".template-card")).toHaveCount(3);
  await page.locator(".template-card").last().click();
  await expect(page.getByRole("heading", { name: "基础包型" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
