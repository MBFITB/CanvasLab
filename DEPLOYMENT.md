# 部署 CanvasLab

## 公开试用站

GitHub Pages 从 `gh-pages` 分支的根目录提供静态网站。运行 `npm ci` 和 `npm run build:demo` 后，将 `dist-demo/` 内的文件作为该分支的新版本发布，保留根目录的 `.nojekyll`。这个构建使用相对素材路径，可部署在项目子目录。

公开版的设计、上传、保存和 PNG 导出均在浏览器内完成。AI 设置页提供自托管说明。可以把 `CANVASLAB_DEMO_URL` 设为带尾部斜杠的公网地址，再运行 `npm run test:e2e`，用独立浏览器会话复验线上设计流程。

## 单机运行

在项目目录安装依赖、构建并启动。Node.js 版本要求为 22.15 或以上。

```sh
npm ci
npm run build
npm start
```

默认地址为 http://127.0.0.1:4173。生产模式直接提供 dist 文件及同源 /api 接口，无需额外的前端服务器。部署包应包含 dist/、server/、package.json 及执行环境；生产服务器本身仅使用 Node 内置模块。开发时使用 npm run dev，前端修改后刷新页面，服务端代码和环境变量修改后重启进程。

## 环境变量

在项目根目录创建 .env（可复制 .env.example）或使用宿主机的环境变量。密钥留在服务端，避免将 .env 打包到静态目录。浏览器查询 /api/status 只获得模型名、服务商名与是否已配置。

| 变量 | 用途 |
| --- | --- |
| HOST、PORT | 监听地址与端口，默认 127.0.0.1 和 4173。 |
| TEXT_PROVIDER、IMAGE_PROVIDER | 分别设定文本和图像的默认服务商，默认 xai。可选 xai、openai、compatible、mock。 |
| XAI_API_KEY | xAI 服务端密钥。 |
| XAI_TEXT_MODEL、XAI_IMAGE_MODEL | xAI 模型。示例文件提供默认值，可按账号权限替换。 |
| OPENAI_API_KEY | OpenAI 服务端密钥。 |
| OPENAI_TEXT_MODEL、OPENAI_IMAGE_MODEL | 分别选择支持 Responses 和图像 API 的模型。评审需要支持图像输入的文本模型。 |
| COMPAT_BASE_URL | 受信任的兼容服务 API 根路径，包含版本前缀，例如 https://your-provider.example/v1。 |
| COMPAT_API_KEY、COMPAT_TEXT_MODEL、COMPAT_IMAGE_MODEL | 兼容服务的凭证与模型。单独配置所需能力即可。 |
| NODE_ENV、ENABLE_MOCK | 仅当 NODE_ENV 为 development 或 test 且 ENABLE_MOCK=true 才开放 Mock。生产环境使用 production。 |

例如使用 xAI 生成文字和图案时，将两个 PROVIDER 设为 xai，配置 XAI_API_KEY。只把 IMAGE_PROVIDER 改成 openai 并提供 OPENAI_API_KEY，即可分别使用两家服务。支持浏览器按能力覆盖默认选择。模型名称与权限以账号当前可用范围为准。

## 部署到服务器

在服务器本地验证 npm start 后，可由反向代理通过 HTTPS 转发至 Node。保留原始 Host 头，使同源检查能够匹配浏览器 Origin。容器内需要设置 HOST=0.0.0.0。手动设计可在无密钥部署上开放。带共享付费凭证的公开部署需要在代理或网关处配置使用者鉴权、请求配额与费用控制；此版本面向本地或有访问控制的部署。

作品存在使用者浏览器里，替换域名或者端口会产生新的存储空间。升级同一站点时保留稳定的 origin。图片会在上传时按最长边 1600 像素缩放。缩略图和作品数据随显式保存更新；导出的 PNG 独立下载到用户设备。

## 运行检查

- **手动流程**：清空三家服务商的密钥并重启，完成换色、图案、文字、预览、保存、刷新重开和导出。
- **配置状态**：GET /api/status。已配置表示服务端具备所需变量。设置页「测试连接」查询服务商的模型列表，实际生成成功需另行验证。
- **AI 失败**：401 通常表示凭证问题，403 表示权限问题，429 表示额度或频率限制。请求超时或上游数据无效时，助手中显示原因，编辑器仍可继续使用。兼容服务需要实现其声明的协议。
- **本地存储**：浏览器阻止 IndexedDB、存储额度耗尽等情况会在作品读取或保存处显示错误。需保留同一浏览器配置及站点数据，导出的 PNG 可以独立留存。

xAI 的图像编辑使用 JSON 中的原图地址字段；OpenAI 图像编辑使用 multipart。服务商返回的生成结果被解码并保存为本地素材。[xAI 图像编辑](https://docs.x.ai/developers/model-capabilities/images/editing) · [OpenAI 图像生成与编辑](https://platform.openai.com/docs/guides/image-generation)
