# ZGX — 给 Claude 的入口

`finfet/` 是单文件教学页，`index.html` 由 `src/` 打包生成，不要手改。

- 打包：在 `finfet/` 里 `npm ci`，再 `node build.mjs`。
- 自检：`node test/test_model.mjs`。改了模型、工艺换算或文案里的数字都要跑。
- `src/model.js` 是电学模型；`src/process.js` 是“设备参数 → 尺寸 → 电学”的唯一来源。
- `src/lessons.js` 是十道工序的文案、旋钮、猜题、证据标签、故障表。标签只用：公认 / 资料 / 推断 / 假设。标“资料”必须带来源链接。
- `src/shader.js` 是三维场景（有符号距离场，单位 nm）；加场景参数要同时改 `KEYS` 和 `src/flow.js`。`map()` 和 `mat()` 的几何判断要一致。
- `src/flow.js` 是每道工序的动画进度、机位、标注、粒子；`src/stage.js` 是渲染管线。
- 截图用 `index.html?manual=1#process` 和 `window.__fin`：`proc.go(步)`、`proc.u(0~1)`、`proc.set(参数, 值)`、`shot(采样数)`。
- 触屏上竖着滑曲线图只滚动页面，横着拖才改电压。
- 回答和页面文字用中文。bat 文件内容只写 ASCII，CRLF 换行，打开前先 `git pull --ff-only origin main`。
