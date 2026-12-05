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
      if (response.status() >= 400) errors.push(response.status() + " " + response.url());
    });
  }
  await page.goto("./");
  await page.screenshot({ path: testInfo.outputPath("home.png") });
  await page.getByRole("button", { name: "开始设计", exact: true }).click();
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: /方形帆布托特包/ }).click();
  await button("鼠尾草").click();
  await page.getByLabel("作品名称").fill("周末的柠檬");
  await button("图案").click();
  await button("西西里柠檬").click();
  await expect(page.getByLabel("X 坐标")).toHaveValue("150");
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
  await expect(page.getByLabel("X 坐标")).not.toHaveValue("150");
  await page.getByLabel("旋转角度").fill("18");
  await button("复制图层").click();
  await button("删除图层").click();
  await button("撤销").click();
  await expect(page.locator(".layer-list button")).toHaveCount(2);
  await button("恢复").click();
  await button("预览").click();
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
  await button("编辑").click();
  await button("文字").click();
  await page.getByLabel("文字内容", { exact: true }).first().fill("LEMON");
  await button("添加文字图层").click();
  await button("下移图层").click();
  await expect(page.locator(".layer-list button").last()).toContainText(
    "LEMON",
  );
  await button("上传").click();
  await page
    .getByLabel("上传本地图片")
    .setInputFiles("public/assets/classic.webp");
  await expect(page.locator(".layer-list button")).toHaveCount(3);
  await button("预览").click();
  await expect(page.locator(".stage-product")).toHaveClass(/composite/);
  await page.screenshot({ path: testInfo.outputPath("studio.png") });
  await button("保存作品").click();
  await expect(page.getByText("已保存到本机", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "我的作品" }).click();
  await button("继续编辑").click();
  await expect(page.getByLabel("作品名称")).toHaveValue("周末的柠檬");
  await expect(page.locator(".layer-list button")).toHaveCount(3);
  await expect(button("鼠尾草")).toHaveAttribute("aria-pressed", "true");
  await page
    .locator(".layer-list")
    .getByRole("button", { name: "西西里柠檬" })
    .click();
  await expect(page.getByLabel("旋转角度")).toHaveValue("18");
  const pending = page.waitForEvent("download");
  await button("导出 PNG").click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("周末的柠檬.png");
  const png = await readFile(await file.path());
  expect(png.readUInt32BE(16)).toBe(1600);
  expect(png.readUInt32BE(20)).toBe(1600);
  expect(png.length).toBeGreaterThan(30000);
  await page.getByRole("link", { name: "我的作品" }).click();
  await button("复制作品").click();
  await expect(page.locator(".gallery article")).toHaveCount(2);
  page.once("dialog", (d) => d.accept());
  await button("删除作品").first().click();
  await expect(page.locator(".gallery article")).toHaveCount(1);
  expect(errors).toEqual([]);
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
