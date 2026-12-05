# CanvasLab

**[Try CanvasLab in your browser · 在线试用](https://mbfitb.github.io/CanvasLab/)**

The public demo opens in English on your first visit. Choose **Start designing**, pick a tote and a color, add artwork and text, then preview, save or export your design as a PNG. No account or API key is required. Choose **中文** or **English** in the header to switch at any time. The browser remembers your choice. The public demo includes the full manual design workflow. Grok generation and critique are available to configure in the self-hosted version.

I built CanvasLab for people who have an idea for a tote bag and want to see how it would look on fabric. The working MVP lets users choose from three bag shapes, arrange text and artwork in layers, preview the print, save and reopen a design, and export a 1600 × 1600 PNG. The editor works without an API key. I’ve implemented and tested the Grok adapter with simulated responses. With API access, my first live test will start with a brief for a blue Mediterranean window and yellow lemons. I’ll check whether Grok can turn it into distinct design directions, generate artwork that imports as an editable layer, and change the window color while preserving the lemons. Finally, I’ll send Grok the rendered bag and check whether its advice on print size and contrast matches what’s visible.

To run the studio locally, install Node.js 22.15 or later, run `npm ci` and `npm run dev`, then open [the local studio](http://127.0.0.1:4173).

公开试用站首次打开为英文，点击页首的 **中文** 即可切换，浏览器会记住选择。

CanvasLab 是本地优先的帆布包设计工作室。使用三款内置包型、四种印花素材、文字和自己的图片完成设计。无 AI 密钥即可使用完整编辑、作品管理、商品预览和 PNG 导出流程。

## 快速启动

需要 Node.js 22.15 或更高版本及 npm。在此目录运行：

```sh
npm ci
npm run dev
```

打开 [CanvasLab 本地工作室](http://127.0.0.1:4173)。按 Ctrl+C 停止。初次安装需要联网，运行手动编辑器时素材、字体回退和程序均来自本机。生产启动、主机绑定、模型配置和故障处理见 [部署文档](DEPLOYMENT.md)。

## 完成第一件作品

1. 从首页选择包型，或点击印花样本左下角的名称，以该样本开始。
2. 在工作台的「包型」面板调整包色。「图案」「文字」「上传」会向当前设计添加独立图层。
3. 在印花区拖动元素、角点和旋转手柄，或在右侧精确输入坐标和角度。图层列表从上到下对应显示顺序，可选中被遮挡的对象。可使用撤销和恢复，或按 Ctrl/Cmd+Z 与 Ctrl/Cmd+Shift+Z。
4. 切换「预览」查看印花在布纹上的合成效果。顶部名称可编辑。「保存作品」写入当前浏览器的 IndexedDB。
5. 从「我的作品」重开、复制或删除设计。「导出 PNG」下载 1600 × 1600 的商品效果图。

模板尺寸是通用样机的设计参考。导出的是商品展示图。实际生产中的色差、出血与印刷精度需要按具体供应商的打样流程校准。

## AI 使用

将 [.env.example](.env.example) 复制为 `.env`，选择对应服务商，填写服务端密钥和账号可用的模型名称，再重启服务。「AI 设置」显示配置状态，支持独立切换文本与图像服务商、测试模型列表连通性。用户在界面所选的服务商仅保存在当前浏览器。真实推理权限和费用由所选服务商决定。

- **设计提案**提取配色与布局，输出三个候选方向。继续填写修改要求时，会带上本次助手面板中上一条文本结果。
- **图案生成**可以接受新提示词或风格变体描述。使用「添加到画布」将结果持久化为可移动、缩放、旋转的图片图层。
- **修改所选图案**将所选图片或内置图案连同新要求提交给支持编辑的模型。用户可比较和保留两个版本。
- **作品评审**向模型发送当前合成预览和图层参数，要求从七个维度给出可执行的建议。商品文案可在任务菜单中独立生成。
- **Mock** 仅在明确启用的开发或测试环境使用，并标记样例来源。连接测试查询模型列表，不会触发付费生成。兼容服务商支持 Chat Completions 文本协议和返回 Base64 的图片生成协议。

## 架构与扩展

| 模块 | 职责 |
| --- | --- |
| `src/model.ts` | 版本化设计数据、包型和素材目录。图层中心坐标使用 300 × 300 的印花坐标系。 |
| `src/Stage.tsx`、`src/render.ts` | Fabric.js 选取与变换、布料着色和分条透视合成。预览与 PNG 导出复用同一渲染函数。 |
| `src/useDesign.ts` | 保留最多 60 步操作历史，存储逻辑独立于编辑器对象。 |
| `src/storage.ts` | IndexedDB 的 works 存储设计与缩略图，assets 存储图片 Blob。复制作品复用素材引用。 |
| `server/api.mjs` | 验证请求，组织各类设计任务，按能力选择服务。 |
| `server/providers.mjs` | 文本适配器提供 complete，图像适配器提供 generate。适配器负责服务商请求格式、错误映射和结果解析。 |
| `server/routes.mjs`、`server/index.mjs` | 同源 JSON API、请求大小限制、生产静态文件服务及开发中间件。 |

新增包型时，在 `public/assets` 放置 500 × 500 的透明正面图，向模板目录添加包型尺寸和像素印花矩形。将图片织物灰度保留在底图，可沿用着色逻辑。新增本地图案需在素材目录登记 ID 与显示名。新增 AI 服务商只需实现对应的服务端适配器、声明它的配置，并在设置页登记显示名称。

设计文档使用 schema version 1，保存模板 ID、包色、按堆叠顺序排列的图层，以及图片素材 ID。迁移到数据库时应一并迁移文档和全部被引用的素材。作品属于同一协议、主机和端口下的浏览器存储，清理站点数据会清除作品。

样机是为本项目生成的三款通用包袋图；印花 SVG 在项目中可编辑。[素材制作记录](public/assets/ASSETS.md)

## 检查与测试

```sh
npm test
npm run build
npm run test:e2e
```

单元测试使用受控的 HTTP 响应验证请求契约及降级。端到端测试启动端口 4397 的独立生产服务并显式清空真实服务商密钥，覆盖保存重开、画布拖动、导出、Mock 切换、故障和窄屏。运行前需要先完成构建。Windows 默认使用已安装的 Microsoft Edge。其他平台可运行 `npx playwright install chromium`。也可设置 `PLAYWRIGHT_CHANNEL=chrome` 使用本机 Chrome。

实际模型验证需要有效凭证。在设置页检查连接后，分别提交一个提案、一项图片生成和一次作品评审，以实际返回的文本或可解码的图片为准。
